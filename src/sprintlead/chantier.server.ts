import { getSql } from "@/lib/db";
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

async function registry(trade: string, place: Place): Promise<string> {
  const params = new URLSearchParams({
    q: trade,
    code_commune: place.citycode,
    etat_administratif: "A",
    per_page: "8",
  });
  const body = await getJson<{
    results?: {
      nom_complet?: string;
      activite_principale?: string;
      siege?: { siret?: string; adresse?: string; code_postal?: string; etat_administratif?: string };
    }[];
  }>(`https://recherche-entreprises.api.gouv.fr/search?${params}`);
  const lines = (body.results ?? [])
    .filter((row) => row.siege?.etat_administratif !== "F" && row.nom_complet && row.siege?.siret)
    .slice(0, 8)
    .map((row) => `${row.nom_complet} — ${row.siege?.siret} — ${row.activite_principale ?? "activité non précisée"} — ${row.siege?.adresse ?? place.name}`);
  if (lines.length === 0) return "Aucune entreprise active pour cette demande dans le registre.";
  return lines.join("\n");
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
  const [listed, announced] = await Promise.all([
    registry(trade, place).catch(() => "Le registre n'a pas répondu."),
    notices(place).catch(() => "Le BODACC n'a pas répondu."),
  ]);
  const notes = [
    `Demande : ${trade} à ${place.name}. Offre : ${offer}.`,
    `Adresse officielle : ${place.name}, code commune ${place.citycode}, département ${place.depcode}.`,
    `Registre :\n${listed}`,
    `Annonces :\n${announced}`,
  ].join("\n\n");
  const brainOrder = "Tu composes en français, en phrases courtes et calmes. Tu n'utilises que les notes. Tu n'inventes ni entreprise, ni site, ni chiffre. Tu ne dis pas qu'un message a été envoyé.";
  const [agnes, nvidia] = await Promise.all([
    askBrain("agnes", `${brainOrder} Tu rappelles la demande, puis tu cites au plus trois entreprises avec leur SIRET, telles quelles.`, notes),
    askBrain("nvidia", `${brainOrder} Tu dis ce que les sources officielles contiennent, et ce qu'elles ne contiennent pas.`, notes),
  ]);
  const nexus = [
    `${trade} à ${place.name}.`,
    `Offre confiée : ${offer}.`,
    "J'ai envoyé Adresse, Registre et Annonces sur des sources officielles, consultées ce jour.",
    agnes ? "Agnès a composé à partir de ces notes." : "Agnès n'était pas connectée.",
    nvidia ? "NVIDIA a composé à partir de ces notes." : "NVIDIA n'était pas connecté.",
    "Rien n'a été inventé. Rien n'a été envoyé.",
  ].join("\n\n");
  const rows: ChantierReturn[] = [
    { author: "nexus", title: "Rapport", body: nexus, source: null },
    { author: "agnes", title: "Agnès", body: agnes ?? "Pas connectée.", source: agnes ? "Clé Agnès" : null },
    { author: "nvidia", title: "NVIDIA", body: nvidia ?? "Pas connecté.", source: nvidia ? "Clé NVIDIA" : null },
    {
      author: "adresse",
      title: "Adresse",
      body: `${place.name}, code commune ${place.citycode}, département ${place.depcode}. Consultée le ${day}.`,
      source: "https://api-adresse.data.gouv.fr",
    },
    { author: "registre", title: "Registre", body: listed, source: "https://recherche-entreprises.api.gouv.fr" },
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
