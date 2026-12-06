import { effectifLabel, getPlaybook, legalForm, nafCodes } from "./catalog";
import { composeRun } from "./engines/agent.engine";
import { buildOpportunity } from "./engines/opportunity";
import { lookupSiren, matchOsm, paceOsm, readSite, resolveZone, searchRegistry } from "./http.server";
import type { LegalUnit, OsmHit, SiteHit } from "./http.server";
import { proposeText } from "./models.server";
import { mergeRadar, nextRunIso } from "./monitoring/radar.scheduler";
import { rankOpportunities } from "./pipeline/03_scoring/priority_ranker";
import type { CompanyRecord, Mission, MissionRun, RadarHit, SaleKit, ScoredOpportunity } from "./types";

const EMPTY_OSM: OsmHit = { matched: false, phone: null, website: null, openingHours: null, hoursStale: false };
const EMPTY_SITE: SiteHit = {
  checked: false,
  loadMs: null,
  hasContactForm: null,
  hasBooking: null,
  mobileScore: null,
  website: null,
};

export async function executeMission(mission: Mission, now: string): Promise<{ run: MissionRun; nextRunAt: string }> {
  const playbook = getPlaybook(mission.playbookId);
  const zone = await resolveZone(mission.city, nafCodes(mission.playbookId), mission.target);
  const units = await searchRegistry(zone, playbook, mission.target);
  const made = await enrichAll(units, mission, zone.cityLabel, now, false);
  const ranked = rankOpportunities(made.opportunities);
  const run = composeRun({
    mission,
    now,
    ranked,
    sireneRead: units.length,
    located: made.located,
    osmMatched: made.osmMatched,
    sitesRead: made.sitesRead,
    zone,
  });
  return { run, nextRunAt: nextRunIso(now, mission.frequency) };
}

export async function rereadMission(mission: Mission, previous: MissionRun, now: string): Promise<MissionRun> {
  const playbook = getPlaybook(mission.playbookId);
  const zone = previous.zone;
  const freshUnits = await searchRegistry(zone, playbook, mission.target);
  const known = new Set(previous.opportunities.map((item) => item.company.siren));
  const legals = await Promise.all(
    previous.opportunities.map((current) => lookupSiren(current.company.siren, zone)),
  );
  const sites = await mapPool(previous.opportunities, 3, (current) =>
    current.company.website ? readSite(current.company.website) : Promise.resolve(EMPTY_SITE),
  );
  const registryUnconfirmed = legals.filter((legal) => legal == null).length;
  const sitesUnreadable = sites.filter((site, index) =>
    Boolean(previous.opportunities[index]?.company.website) && !site?.checked,
  ).length;
  const refreshed = previous.opportunities.map((current, index) => {
    const legal = legals[index];
    const trade = legal ? tradeFor(legal, playbook.id, playbook.trades[0] ?? current.company.trade) : current.company.trade;
    const base = legal ? companyFrom(legal, trade, current.company) : current.company;
    const company = applyObservations(base, null, sites[index] ?? EMPTY_SITE, current.company);
    return buildOpportunity(company, mission, now);
  });
  const newcomers = freshUnits.filter((unit) => !known.has(unit.siren)).slice(0, 2);
  const extra = await enrichAll(newcomers, mission, zone.cityLabel, now, true);
  const merged = mergeRadar(previous, [...refreshed, ...extra.opportunities], mission, now);
  const warnings: string[] = [];
  if (registryUnconfirmed > 0) {
    warnings.push(`${registryUnconfirmed} fiche(s) n'ont pas été retrouvées dans le registre ; leur statut reste à confirmer.`);
  }
  if (sitesUnreadable > 0) {
    warnings.push(`${sitesUnreadable} site(s) n'ont pas pu être relus ; les observations précédentes sont conservées.`);
  }
  if (warnings.length === 0) return merged;

  const warningHit: RadarHit = {
    id: `${mission.id}:recheck:${now}`,
    missionId: mission.id,
    companyId: "registre",
    companyName: "Contrôle incomplet",
    message: warnings.join(" "),
    at: now,
  };
  const radarHits = merged.radarHits.filter(
    (hit) => !(hit.companyId === "registre" && hit.message === "Les entreprises suivies ont été relues. Rien n'a changé."),
  );
  return {
    ...merged,
    radarHits: [warningHit, ...radarHits].slice(0, 30),
    events: [
      ...merged.events.filter((event) => event.step !== 6),
      {
        step: 6,
        title: "Relecture partielle",
        detail: `${warnings.join(" ")} Les données précédentes ont été conservées. Rien n'est envoyé.`,
      },
    ],
  };
}

export async function prepareChosen(
  mission: Mission,
  run: MissionRun,
  companyIds: string[],
  now: string,
): Promise<MissionRun> {
  const playbook = getPlaybook(mission.playbookId);
  const chosen = run.opportunities.filter((item) => companyIds.includes(item.company.id));
  const updated = new Map<string, ScoredOpportunity>();
  for (const item of chosen) {
    const unit = legalFrom(item.company);
    await paceOsm();
    const osm = await matchOsm(unit, mission.city, playbook).catch(() => EMPTY_OSM);
    const site = await readSite(osm.website);
    const company = applyObservations(item.company, osm, site, item.company);
    const next = buildOpportunity(company, mission, now);
    next.sale = saleKit(company, mission, now, osm.matched);
    const proposed = await proposeText(
      `${next.sale.pitch}\nPages proposées : ${next.sale.pages.join(", ")}.`,
    ).catch(() => null);
    if (proposed?.ok) next.sale = { ...next.sale, pitch: proposed.text };
    updated.set(item.company.id, next);
  }
  return {
    ...run,
    ranAt: now,
    opportunities: run.opportunities.map((item) => updated.get(item.company.id) ?? item),
  };
}

export function saleKit(company: CompanyRecord, mission: Mission, now: string, mapMatched: boolean): SaleKit {
  const websiteFound = Boolean(company.website);
  const pages = websiteFound
    ? company.hasContactForm
      ? ["Reprise du site existant", "Page plus claire"]
      : ["Page de contact", "Prise de rendez-vous"]
    : ["Accueil", "Prestations", "Secteur", "Contact"];
  const query = [company.name, company.address, company.city].filter(Boolean).join(" ");
  const place = mapMatched
    ? "Un lieu public correspondant a été trouvé sur OpenStreetMap."
    : "Le lien carte ouvre une recherche Google Maps. Ce n'est pas une fiche Google vérifiée.";
  const site = websiteFound
    ? `Un site public a été trouvé : ${company.website}.`
    : mapMatched
      ? "La fiche OpenStreetMap correspondante ne renseigne aucun site public."
      : "Aucun rapprochement OpenStreetMap confirmé : la présence d'un site reste inconnue.";
  const form =
    company.siteChecked && company.hasContactForm === false
      ? " La page lue n'a pas de formulaire."
      : company.siteChecked && company.hasContactForm
        ? " La page lue a un formulaire."
        : "";
  return {
    preparedAt: now,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    websiteFound,
    pages,
    pitch: `${company.name}, SIRET ${company.siret}, ${company.city}. ${place} ${site}${form} Conception proposée : ${pages.join(", ")}. Offre : ${mission.offer}`,
  };
}

async function enrichAll(units: LegalUnit[], mission: Mission, city: string, now: string, deep: boolean) {
  const playbook = getPlaybook(mission.playbookId);
  if (!deep) {
    const opportunities = units.map((unit) => {
      const company = companyFrom(unit, tradeFor(unit, playbook.id, playbook.trades[0] ?? unit.nafLabel), null);
      return buildOpportunity(company, mission, now);
    });
    return {
      opportunities,
      located: units.filter((unit) => unit.lat != null && unit.lon != null).length,
      osmMatched: 0,
      sitesRead: 0,
    };
  }
  const osmHits: OsmHit[] = [];
  for (const unit of units) {
    await paceOsm();
    osmHits.push(await matchOsm(unit, city, playbook).catch(() => EMPTY_OSM));
  }
  const sites = await mapPool(units, 3, (unit, index) => readSite(osmHits[index]?.website ?? null));
  const opportunities: ScoredOpportunity[] = units.map((unit, index) => {
    const company = applyObservations(
      companyFrom(unit, tradeFor(unit, playbook.id, playbook.trades[0] ?? unit.nafLabel), null),
      osmHits[index] ?? EMPTY_OSM,
      sites[index] ?? EMPTY_SITE,
      null,
    );
    return buildOpportunity(company, mission, now);
  });
  return {
    opportunities,
    located: units.filter((unit) => unit.lat != null && unit.lon != null).length,
    osmMatched: osmHits.filter((hit) => hit.matched).length,
    sitesRead: sites.filter((hit) => hit?.checked).length,
  };
}

function legalFrom(company: CompanyRecord): LegalUnit {
  return {
    siren: company.siren,
    name: company.name,
    naf: company.naf,
    nafLabel: company.nafLabel,
    legalCode: "",
    created: company.createdYear ? `${company.createdYear}-01-01` : "",
    employeesCode: "",
    address: company.address,
    city: company.city,
    postcode: "",
    siret: company.siret,
    lat: company.latitude,
    lon: company.longitude,
    active: company.registryActive,
  };
}

function tradeFor(unit: LegalUnit, playbookId: string, fallback: string): string {
  return nafCodes(playbookId).includes(unit.naf) ? fallback : unit.nafLabel;
}

function companyFrom(unit: LegalUnit, trade: string, previous: CompanyRecord | null): CompanyRecord {
  const year = Number(unit.created.slice(0, 4));
  return {
    id: `co_${unit.siren}`,
    name: unit.name,
    trade,
    city: unit.city || previous?.city || "",
    address: unit.address,
    siren: unit.siren,
    siret: unit.siret,
    naf: unit.naf || previous?.naf || "",
    nafLabel: unit.nafLabel || previous?.nafLabel || "",
    legalForm: legalForm(unit.legalCode),
    createdYear: Number.isFinite(year) && year > 1800 ? year : (previous?.createdYear ?? 0),
    employees: effectifLabel(unit.employeesCode),
    rating: null,
    reviewCount: null,
    reviewDelta30d: null,
    website: previous?.website ?? null,
    phone: previous?.phone ?? null,
    hasContactForm: null,
    mobileScore: null,
    loadMs: null,
    hasBooking: null,
    hoursStale: previous?.hoursStale ?? false,
    openingHours: previous?.openingHours ?? null,
    responseRate: null,
    placeId: unit.siret,
    registryActive: unit.active,
    siteChecked: false,
    osmMatched: previous?.osmMatched ?? false,
    latitude: unit.lat,
    longitude: unit.lon,
  };
}

function applyObservations(
  company: CompanyRecord,
  osm: OsmHit | null,
  site: SiteHit,
  previous: CompanyRecord | null,
): CompanyRecord {
  const checked = site.checked;
  return {
    ...company,
    website: (checked ? site.website : null) || osm?.website || previous?.website || company.website,
    phone: osm?.phone || previous?.phone || company.phone,
    hasContactForm: checked ? site.hasContactForm : (previous?.hasContactForm ?? null),
    hasBooking: checked ? site.hasBooking : (previous?.hasBooking ?? null),
    mobileScore: checked ? site.mobileScore : (previous?.mobileScore ?? null),
    loadMs: checked ? site.loadMs : (previous?.loadMs ?? null),
    siteChecked: checked || Boolean(previous?.siteChecked),
    osmMatched: osm ? osm.matched : company.osmMatched,
    openingHours: osm?.openingHours ?? company.openingHours,
    hoursStale: osm ? osm.hoursStale : company.hoursStale,
  };
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await fn(items[index]!, index);
    }
  }
  const workers = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return out;
}
