import { getSql } from "@/lib/db";
import { NAF_BY_PLAYBOOK, PLAYBOOKS, getPlaybook } from "./catalog";
import { matchOsm, paceOsm, resolveZone, searchRegistry } from "./http.server";
import { askBrain } from "./models.server";

const UA = "Sprintlead/1.0 (https://github.com/zyko69i/sprinter-web)";

export type ChantierReturn = {
  author: string;
  title: string;
  body: string;
  source: string | null;
};

export type ChantierBoard = {
  id: string;
  trade: string;
  city: string;
  offer: string;
  createdAt: string;
  returns: ChantierReturn[];
};

type Place = { name: string; postcode: string; citycode: string; depcode: string };

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": UA },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

async function officialPlace(city: string): Promise<Place> {
  const body = await getJson<{
    features?: { properties?: { name?: string; postcode?: string; citycode?: string; depcode?: string } }[];
  }>(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(city)}&type=municipality&limit=1`);
  const place = body.features?.[0]?.properties;
  if (!place?.name || !place.citycode) throw new Error("Cette ville n'est pas dans la Base Adresse Nationale.");
  return {
    name: place.name,
    postcode: place.postcode ?? "",
    citycode: place.citycode,
    depcode: place.depcode ?? "",
  };
}

function nafFor(trade: string): string[] {
  const key = trade.toLowerCase();
  const found = PLAYBOOKS.find(
    (item) =>
      item.name.toLowerCase() === key ||
      item.aliases.some((alias) => alias === key) ||
      item.trades.some((token) => token === key),
  );
  return found ? (NAF_BY_PLAYBOOK[found.id] ?? []) : [];
}

async function registry(trade: string, place: Place): Promise<{
  kept: string;
  removed: string;
  unknown: string;
  keptCount: number;
  removedCount: number;
  unknownCount: number;
}> {
  const naf = nafFor(trade);
  if (naf.length === 0) {
    return {
      kept: "Ce métier n'est pas dans la liste. Choisissez-le dans le menu.",
      removed: "Aucun croisement.",
      unknown: "Aucun croisement.",
      keptCount: 0,
      removedCount: 0,
      unknownCount: 0,
    };
  }
  const entry = PLAYBOOKS.find((item) =>
    item.name.toLowerCase() === trade.toLowerCase() ||
    item.aliases.some((alias) => alias === trade.toLowerCase()) ||
    item.trades.some((token) => token === trade.toLowerCase()),
  );
  if (!entry) {
    return {
      kept: "Ce métier n'est pas dans la liste. Choisissez-le dans le menu.",
      removed: "Aucun croisement.",
      unknown: "Aucun croisement.",
      keptCount: 0,
      removedCount: 0,
      unknownCount: 0,
    };
  }

  const playbook = getPlaybook(entry.id);
  const zone = await resolveZone(place.name, naf, trade);
  const units = (await searchRegistry(zone, playbook, trade)).slice(0, 8);
  const kept: string[] = [];
  const removed: string[] = [];
  const unknown: string[] = [];

  for (const unit of units) {
    await paceOsm();
    const osm = await matchOsm(unit, place.name, playbook).catch(() => null);
    const line = `${unit.name} — ${unit.siret} — ${unit.naf} — ${unit.address}`;
    if (!osm?.matched) {
      unknown.push(`${line} — site non vérifié : rapprochement OSM non confirmé.`);
    } else if (osm.website) {
      removed.push(`${unit.name} — ${osm.website}`);
    } else {
      kept.push(`${line} — aucun site renseigné sur la fiche OSM.`);
    }
  }

  return {
    kept: kept.length ? kept.join("\n") : "Aucune fiche OSM correspondante sans site renseigné.",
    removed: removed.length ? removed.join("\n") : "Aucune entreprise retirée sur la base d'un site OSM trouvé.",
    unknown: unknown.length ? unknown.join("\n") : "Aucun cas non vérifié.",
    keptCount: kept.length,
    removedCount: removed.length,
    unknownCount: unknown.length,
  };
}

async function notices(place: Place): Promise<string> {
  const where = `ville="${place.name.replaceAll('"', "")}"`;
  const params = new URLSearchParams({
    where,
    order_by: "dateparution desc",
    limit: "5",
  });
  const body = await getJson<{
    results?: { dateparution?: string; familleavis_lib?: string; commercant?: string; registre?: string[] }[];
  }>(
    `https://bodacc-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/annonces-commerciales/records?${params}`,
  );
  const lines = (body.results ?? []).slice(0, 5).map((row) => {
    const siren = row.registre?.[0] ?? "sans numéro";
    return `${row.dateparution ?? "date absente"} — ${row.familleavis_lib ?? "avis"} — ${row.commercant ?? "nom absent"} — ${siren}`;
  });
  if (lines.length === 0) return "Aucune annonce récente pour cette commune.";
  return lines.join("\n");
}

const BRIEF =
  "Tu es le cerveau de Sprintlead. Tu parles français, en phrases courtes. Tu n'inventes ni entreprise, ni site, ni chiffre. Les ouvriers lisent seulement le registre SIRENE, la Base Adresse Nationale, OpenStreetMap et le BODACC. Ils distinguent les fiches OSM sans site renseigné des entreprises dont le site reste non vérifié. Chaque fait doit rester attaché à sa source. Tu ne dis pas qu'un message a été envoyé.";

const QUESTIONS = {
  offer: "Qu'est-ce que vous vendez ?",
  trade: "Pour quel métier ? Un seul, dans la liste.",
  city: "Dans quelle ville ?",
} as const;

export async function phraseQuestion(step: keyof typeof QUESTIONS, known: string): Promise<string> {
  const ask = QUESTIONS[step];
  const order = `Déjà connu : ${known || "rien"}. Pose seulement cette question, sans ajouter d'entreprise : ${ask}`;
  const spoken = (await askBrain("agnes", BRIEF, order)) ?? (await askBrain("nvidia", BRIEF, order));
  const clean = spoken?.replace(/\s+/g, " ").trim() ?? "";
  if (!clean || clean.length > 240) return ask;
  return clean;
}

function dated() {
  return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export async function latestChantier(): Promise<ChantierBoard | null> {
  const sql = await getSql();
  const orders = await sql<{ id: string; trade: string; city: string; offer: string; created_at: string }>`
    select id, trade, city, offer, created_at from sprint_orders order by created_at desc limit 1`;
  const order = orders[0];
  if (!order) return null;
  const returns = await sql<{ author: string; title: string; body: string; source: string | null }>`
    select author, title, body, source from sprint_returns where order_id = ${order.id} order by created_at`;
  return {
    id: order.id,
    trade: order.trade,
    city: order.city,
    offer: order.offer,
    createdAt: order.created_at,
    returns: returns.map((row) => ({ author: row.author, title: row.title, body: row.body, source: row.source })),
  };
}

export async function runChantier(input: { trade: string; city: string; offer: string }): Promise<ChantierBoard> {
  const trade = input.trade.replace(/\s+/g, " ").trim();
  const city = input.city.replace(/\s+/g, " ").trim();
  const offer = input.offer.replace(/\s+/g, " ").trim();
  if (trade.length < 2 || city.length < 2 || offer.length < 2) throw new Error("Remplissez le métier, la ville et l'offre.");
  const place = await officialPlace(city);
  const day = dated();
  const crossed = await registry(trade, place).catch(() => ({
    kept: "Le registre n'a pas répondu.",
    removed: "Le croisement des sites n'a pas abouti.",
    unknown: "Le rapprochement OpenStreetMap n'a pas abouti : les sites restent inconnus.",
    keptCount: 0,
    removedCount: 0,
    unknownCount: 0,
  }));
  const announced = await notices(place).catch(() => "Le BODACC n'a pas répondu.");
  const notes = [
    `Demande : ${trade} à ${place.name}. Offre : ${offer}.`,
    `Adresse officielle : ${place.name}, code commune ${place.citycode}, département ${place.depcode}.`,
    `Fiches OSM sans site renseigné :\n${crossed.kept}`,
    `Retirées, un site existe déjà :\n${crossed.removed}`,
    `Sites non vérifiés :\n${crossed.unknown}`,
    `Annonces :\n${announced}`,
  ].join("\n\n");
  const brainOrder = BRIEF;
  const [agnes, nvidia] = await Promise.all([
    askBrain("agnes", `${brainOrder} Tu rappelles la demande, puis tu cites au plus trois entreprises avec leur SIRET, telles quelles.`, notes),
    askBrain("nvidia", `${brainOrder} Tu dis ce que les sources officielles contiennent, et ce qu'elles ne contiennent pas.`, notes),
  ]);
  const nexus = [
    `${trade} à ${place.name}.`,
    `Offre : ${offer}.`,
    `${crossed.keptCount} fiche(s) OSM sans site renseigné. ${crossed.removedCount} entreprise(s) avec un site trouvé. ${crossed.unknownCount} site(s) non vérifié(s).`,
    "Les ouvriers ont croisé le registre, l'adresse et OpenStreetMap. Les cerveaux composent seulement à partir de ça.",
    agnes ? "Agnès a composé à partir de ces notes." : "",
    nvidia ? "NVIDIA a composé à partir de ces notes." : "",
    "Rien n'a été inventé. Rien n'a été envoyé.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const rows: ChantierReturn[] = [
    { author: "nexus", title: "Rapport", body: nexus, source: null },
    ...(agnes ? [{ author: "agnes", title: "Agnès", body: agnes, source: "Clé Agnès" }] : []),
    ...(nvidia ? [{ author: "nvidia", title: "NVIDIA", body: nvidia, source: "Clé NVIDIA" }] : []),
    {
      author: "adresse",
      title: "Adresse",
      body: `${place.name}, code commune ${place.citycode}, département ${place.depcode}. Consultée le ${day}.`,
      source: "https://api-adresse.data.gouv.fr",
    },
    { author: "registre", title: "Sans site renseigné sur fiche OSM", body: crossed.kept, source: "https://recherche-entreprises.api.gouv.fr" },
    { author: "site", title: "Sites déjà en ligne", body: crossed.removed, source: "https://www.openstreetmap.org" },
    { author: "incertain", title: "Sites non vérifiés", body: crossed.unknown, source: "https://www.openstreetmap.org" },
    { author: "annonces", title: "Annonces", body: announced, source: "https://www.bodacc.fr" },
  ];
  const sql = await getSql();
  const id = `ch_${crypto.randomUUID().slice(0, 8)}`;
  await sql`insert into sprint_orders (id, trade, city, offer) values (${id}, ${trade}, ${place.name}, ${offer})`;
  for (const row of rows) {
    const rid = `rt_${crypto.randomUUID().slice(0, 8)}`;
    await sql`insert into sprint_returns (id, order_id, author, title, body, source)
      values (${rid}, ${id}, ${row.author}, ${row.title}, ${row.body}, ${row.source})`;
  }
  const board = await latestChantier();
  if (!board) throw new Error("Le rapport n'a pas été enregistré.");
  return board;
}
