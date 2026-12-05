import { nafLabel } from "./catalog";
import { norm, related } from "./match";
import type { Playbook, SearchZone } from "./types";
import { postalRange, sameCity } from "./zone";

const UA = "Sprintlead/1.0 (https://github.com/zyko69i/sprinter-web)";

export type LegalUnit = {
  siren: string;
  name: string;
  naf: string;
  nafLabel: string;
  legalCode: string;
  created: string;
  employeesCode: string;
  address: string;
  city: string;
  postcode: string;
  siret: string;
  lat: number | null;
  lon: number | null;
  active: boolean;
};

export type OsmHit = {
  matched: boolean;
  phone: string | null;
  website: string | null;
  openingHours: string | null;
  hoursStale: boolean;
};

export type SiteHit = {
  checked: boolean;
  loadMs: number | null;
  hasContactForm: boolean | null;
  hasBooking: boolean | null;
  mobileScore: number | null;
  website: string | null;
};

type Est = {
  etat_administratif?: string;
  activite_principale?: string;
  libelle_commune?: string;
  code_postal?: string;
  adresse?: string | null;
  geo_adresse?: string | null;
  siret?: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  nom_commercial?: string | null;
};

type SireneRow = {
  siren?: string;
  nom_complet?: string;
  nom_raison_sociale?: string | null;
  activite_principale?: string;
  date_creation?: string | null;
  etat_administratif?: string;
  nature_juridique?: string | null;
  tranche_effectif_salarie?: string | null;
  statut_diffusion?: string | null;
  opposition_diffusion_commerciale?: boolean;
  siege?: Est;
  matching_etablissements?: Est[];
};

const STOP = new Set([
  "sarl", "sas", "sasu", "eurl", "sci", "ste", "societe", "entreprise", "france", "groupe", "services",
]);

export async function resolveZone(city: string, naf: string[], query: string): Promise<SearchZone> {
  const url = `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(city)}&type=municipality&limit=1`;
  const body = await getJson<{
    features?: {
      properties?: {
        city?: string;
        name?: string;
        citycode?: string;
        postcode?: string;
        depcode?: string;
        context?: string;
      };
    }[];
  }>(url);
  const props = body.features?.[0]?.properties;
  if (!props?.citycode) {
    throw new Error(`« ${city} » est introuvable dans la Base Adresse Nationale.`);
  }
  const cityLabel = props.city || props.name || city;
  const postcode = props.postcode ?? "";
  const depcode = props.depcode || postcode.slice(0, postcode.startsWith("97") ? 3 : 2);
  return {
    cityLabel,
    citycode: props.citycode,
    depcode,
    postals: postalRange(cityLabel, postcode),
    naf,
    query,
  };
}

export async function searchRegistry(zone: SearchZone, playbook: Playbook, target: string): Promise<LegalUnit[]> {
  const units: LegalUnit[] = [];
  for (const page of ["1", "2", "3", "4"]) {
    const rows = await searchSirene({
      activite_principale: zone.naf.join(","),
      code_postal: zone.postals.join(","),
      etat_administratif: "A",
      per_page: "25",
      page,
      limite_matching_etablissements: "8",
    });
    units.push(
      ...rows.map((row) => toUnit(row, zone)).filter((unit): unit is LegalUnit => unit != null),
    );
    if (rows.length < 25) break;
  }
  let matched = dedupeUnits(units).filter((unit) => relevant(unit, playbook, target, zone));
  if (matched.length < 10) {
    const extra = await searchSirene({
      q: target,
      departement: zone.depcode,
      etat_administratif: "A",
      per_page: "25",
      limite_matching_etablissements: "6",
    });
    const more = extra
      .map((row) => toUnit(row, zone))
      .filter((unit): unit is LegalUnit => unit != null)
      .filter((unit) => relevant(unit, playbook, target, zone));
    matched = dedupeUnits([...matched, ...more]);
  }
  return dedupeUnits(matched).sort(byLocalFit(zone)).slice(0, 100);
}

export async function lookupSiren(siren: string, zone: SearchZone): Promise<LegalUnit | null> {
  const scoped = await searchSirene({
    q: siren,
    per_page: "1",
    code_postal: zone.postals.join(","),
    limite_matching_etablissements: "8",
  });
  const rows = scoped.some((row) => row.siren === siren)
    ? scoped
    : await searchSirene({ q: siren, per_page: "1", limite_matching_etablissements: "8" });
  const row = rows.find((item) => item.siren === siren) ?? rows[0];
  if (!row || row.siren !== siren) return null;
  return toUnit(row, zone) ?? toUnitLoose(row);
}

export async function matchOsm(unit: LegalUnit, city: string, playbook: Playbook): Promise<OsmHit> {
  const empty: OsmHit = { matched: false, phone: null, website: null, openingHours: null, hoursStale: false };
  const q = `${unit.name} ${city}`;
  let rows: NominatimRow[] = [];
  try {
    rows = await getJson<NominatimRow[]>(
      `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
        q,
        format: "jsonv2",
        extratags: "1",
        addressdetails: "1",
        countrycodes: "fr",
        limit: "3",
      }).toString()}`,
      { "User-Agent": UA, Accept: "application/json" },
    );
  } catch {
    return empty;
  }
  const hit = rows.find((row) => osmAccepts(row, unit, city, playbook));
  if (!hit) return empty;
  const tags = hit.extratags ?? {};
  const website = cleanUrl(tags.website || tags["contact:website"] || tags.url || tags["contact:url"] || "");
  const phone = tags["contact:phone"] || tags.phone || null;
  const openingHours = tags.opening_hours || null;
  const checked = tags.check_date || "";
  const checkedAt = /^\d{4}-\d{2}-\d{2}$/.test(checked) ? new Date(`${checked}T00:00:00Z`) : null;
  const staleCutoff = Date.now() - 1000 * 60 * 60 * 24 * 30 * 18;
  return {
    matched: true,
    phone: phone || null,
    website,
    openingHours,
    hoursStale: Boolean(openingHours && checkedAt && checkedAt.getTime() < staleCutoff),
  };
}

export async function readSite(rawUrl: string | null): Promise<SiteHit> {
  const empty: SiteHit = {
    checked: false,
    loadMs: null,
    hasContactForm: null,
    hasBooking: null,
    mobileScore: null,
    website: rawUrl,
  };
  if (!rawUrl) return empty;
  const started = Date.now();
  try {
    const page = await fetchHtml(rawUrl);
    if (!page) return { ...empty, loadMs: Date.now() - started, website: rawUrl };
    const read = analyzeHtml(page.html);
    return {
      checked: true,
      loadMs: page.loadMs,
      hasContactForm: read.hasContactForm,
      hasBooking: read.hasBooking,
      mobileScore: read.mobileScore,
      website: page.finalUrl,
    };
  } catch {
    return { ...empty, loadMs: Date.now() - started };
  }
}

export function paceOsm(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, osmNext - now);
  osmNext = Math.max(osmNext, now) + 1100;
  return wait ? sleep(wait) : Promise.resolve();
}

let osmNext = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type NominatimRow = {
  name?: string;
  display_name?: string;
  extratags?: Record<string, string>;
  address?: { city?: string; town?: string; village?: string; municipality?: string };
};

function osmAccepts(row: NominatimRow, unit: LegalUnit, city: string, playbook: Playbook): boolean {
  const tags = row.extratags ?? {};
  const siret = (tags["ref:FR:SIRET"] || tags["ref:FR:SIREN"] || "").replace(/\s/g, "");
  if (siret && (siret === unit.siret || siret.startsWith(unit.siren))) return true;
  const place = row.address?.city || row.address?.town || row.address?.village || row.address?.municipality || "";
  if (place && !sameCity(place, city) && !norm(row.display_name ?? "").includes(norm(city))) return false;
  return distinctiveOverlap(unit.name, row.name || "", city, playbook);
}

function distinctiveOverlap(company: string, osmName: string, city: string, playbook: Playbook): boolean {
  const ignore = new Set(
    [city, ...playbook.aliases, ...playbook.trades, playbook.name]
      .flatMap((token) => norm(token).split(" "))
      .filter((token) => token.length > 2),
  );
  for (const token of STOP) ignore.add(token);
  const left = norm(company)
    .split(" ")
    .filter((token) => token.length > 3 && !ignore.has(token));
  const right = new Set(
    norm(osmName)
      .split(" ")
      .filter((token) => token.length > 3 && !ignore.has(token)),
  );
  if (left.length === 0 || right.size === 0) return false;
  return left.some((token) => right.has(token));
}

async function searchSirene(params: Record<string, string>): Promise<SireneRow[]> {
  const url = `https://recherche-entreprises.api.gouv.fr/search?${new URLSearchParams(params).toString()}`;
  const body = await getJson<{ results?: SireneRow[] }>(url);
  return body.results ?? [];
}

function toUnit(row: SireneRow, zone: SearchZone): LegalUnit | null {
  if (!row.siren || row.opposition_diffusion_commerciale) return null;
  if (row.statut_diffusion && row.statut_diffusion !== "O") return null;
  const est = pickEstablishment(row, zone);
  if (!est?.siret) return null;
  return unitFrom(row, est, row.etat_administratif !== "C" && est.etat_administratif !== "F", zone);
}

function toUnitLoose(row: SireneRow): LegalUnit | null {
  if (!row.siren || row.opposition_diffusion_commerciale) return null;
  const est = row.siege;
  if (!est?.siret) return null;
  return unitFrom(row, est, row.etat_administratif === "A" && est.etat_administratif !== "F");
}

function unitFrom(row: SireneRow, est: Est, active: boolean, zone?: SearchZone): LegalUnit | null {
  if (!row.siren || !est.siret) return null;
  const establishmentNaf = est.activite_principale || "";
  const companyNaf = row.activite_principale || "";
  const naf =
    (zone && zone.naf.includes(establishmentNaf) && establishmentNaf) ||
    (zone && zone.naf.includes(companyNaf) && companyNaf) ||
    establishmentNaf ||
    companyNaf;
  return {
    siren: row.siren,
    name: (row.nom_raison_sociale || row.nom_complet || "Société").replace(/\s+/g, " ").trim(),
    naf,
    nafLabel: nafLabel(naf),
    legalCode: row.nature_juridique ?? "",
    created: row.date_creation ?? "",
    employeesCode: row.tranche_effectif_salarie ?? "NN",
    address: est.geo_adresse || est.adresse || "Adresse non diffusée",
    city: est.libelle_commune || "",
    postcode: est.code_postal || "",
    siret: est.siret,
    lat: finite(est.latitude),
    lon: finite(est.longitude),
    active,
  };
}

function pickEstablishment(row: SireneRow, zone: SearchZone): Est | null {
  const list = [row.siege, ...(row.matching_etablissements ?? [])].filter((item): item is Est => Boolean(item));
  const open = list.filter((item) => item.etat_administratif === "A");
  const local = open.filter(
    (item) => sameCity(item.libelle_commune ?? "", zone.cityLabel) || zone.postals.includes(item.code_postal ?? ""),
  );
  if (local.length === 0) return null;
  return local.find((item) => zone.naf.includes(item.activite_principale ?? "")) ?? local[0] ?? null;
}

function relevant(unit: LegalUnit, playbook: Playbook, target: string, zone: SearchZone): boolean {
  if (!sameCity(unit.city, zone.cityLabel) && !zone.postals.includes(unit.postcode)) return false;
  if (zone.naf.includes(unit.naf)) return true;
  const tokens = [target, ...playbook.aliases, ...playbook.trades];
  return tokens.some((token) => related(token, unit.name) || norm(unit.name).includes(norm(token)));
}

function dedupeUnits(units: LegalUnit[]): LegalUnit[] {
  const seen = new Set<string>();
  const unique: LegalUnit[] = [];
  for (const unit of units) {
    if (seen.has(unit.siren)) continue;
    seen.add(unit.siren);
    unique.push(unit);
  }
  return unique;
}

function byLocalFit(zone: SearchZone) {
  const size = ["00", "01", "02", "03", "11", "12", "21", "22", "NN", "31", "32", "41", "42", "51", "52", "53"];
  return (a: LegalUnit, b: LegalUnit) => {
    const nafDelta = Number(zone.naf.includes(b.naf)) - Number(zone.naf.includes(a.naf));
    if (nafDelta !== 0) return nafDelta;
    return size.indexOf(a.employeesCode) - size.indexOf(b.employeesCode);
  };
}

function finite(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) ? number : null;
}

async function getJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": UA, ...headers },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Source indisponible (${response.status}).`);
  return (await response.json()) as T;
}

function cleanUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    if (!allowedUrl(url)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function allowedUrl(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return !host.includes(":");
  const a = Number(match[1]);
  const b = Number(match[2]);
  if (a === 10 || a === 127 || a === 0) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  return true;
}

async function fetchHtml(rawUrl: string): Promise<{ html: string; loadMs: number; finalUrl: string } | null> {
  let current = rawUrl;
  const started = Date.now();
  for (let hop = 0; hop < 3; hop += 1) {
    let url: URL;
    try {
      url = new URL(current);
    } catch {
      return null;
    }
    if (!allowedUrl(url)) return null;
    const response = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(4500),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) return null;
      current = new URL(location, url).toString();
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    const type = response.headers.get("content-type") ?? "";
    if (type && !/html|xml|text\/plain/i.test(type)) {
      await response.body?.cancel();
      return null;
    }
    const html = await readText(response, 280_000);
    return { html, loadMs: Date.now() - started, finalUrl: url.toString() };
  }
  return null;
}

async function readText(response: Response, max: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    const room = max - total;
    chunks.push(value.byteLength > room ? value.slice(0, room) : value);
    total += Math.min(value.byteLength, room);
    if (value.byteLength > room) {
      await reader.cancel();
      break;
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

function analyzeHtml(html: string): { hasContactForm: boolean; hasBooking: boolean; mobileScore: number } {
  const withoutNoise = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const hasContactForm = /<form[\s>]/i.test(withoutNoise) && /<(input|textarea|select)\b/i.test(withoutNoise);
  const hasBooking =
    /calendly|doctolib|planity|treatwell|simplybook|reservio|bookeo|resy|thefork|prendre rendez-vous|prendre rdv|réservation en ligne|reservation en ligne|réserver/i.test(
      withoutNoise,
    );
  const viewport = html.match(/<meta[^>]+name=["']viewport["'][^>]*>/i)?.[0] ?? "";
  let mobile = 15;
  if (viewport) mobile += 25;
  if (/width\s*=\s*device-width/i.test(viewport)) mobile += 30;
  if (/@media|srcset=|bootstrap|tailwind/i.test(html.slice(0, 80_000))) mobile += 20;
  return { hasContactForm, hasBooking, mobileScore: Math.min(100, mobile) };
}
