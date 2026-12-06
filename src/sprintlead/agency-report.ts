export const AGENCY_KINDS = ["market", "prospect", "audit", "product", "offer", "alert", "technical"] as const;

export type AgencyKind = (typeof AGENCY_KINDS)[number];

export type AgencyStatus = "verified" | "hypothesis";

export type AgencySource = {
  url: string;
  checkedAt: string;
  note?: string;
};

export type AgencyCompany = {
  name: string;
  city?: string;
  siren?: string;
  website?: string;
};

export type AgencyReport = {
  id: string;
  agentId: string;
  sourceAgentId?: string;
  kind: AgencyKind;
  title: string;
  summary: string;
  status: AgencyStatus;
  sources: AgencySource[];
  company: AgencyCompany | null;
  receivedAt: string;
};

const KIND_LABEL: Record<AgencyKind, string> = {
  market: "Étude",
  prospect: "Entreprise",
  audit: "Audit",
  product: "Produit",
  offer: "Offre",
  alert: "Alerte",
  technical: "Réalisation",
};

export function agencyKindLabel(kind: AgencyKind): string {
  return KIND_LABEL[kind];
}

function clean(value: unknown, max: number, label: string): string {
  if (typeof value !== "string") throw new Error(`${label} est nécessaire.`);
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) throw new Error(`${label} est nécessaire.`);
  if (text.length > max) throw new Error(`${label} est trop long.`);
  return text;
}

function sourceUrl(value: unknown): string {
  if (typeof value !== "string") throw new Error("Chaque source doit avoir une adresse.");
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Adresse de source invalide.");
  }
  if (url.username || url.password) throw new Error("Adresse de source invalide.");
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("La source doit être une adresse web.");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1") {
    throw new Error("La source doit être une adresse publique.");
  }
  return url.toString();
}

function checkedAt(value: unknown): string {
  if (typeof value !== "string") throw new Error("Chaque source doit avoir une date.");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Date de source invalide.");
  if (date.getTime() > Date.now() + 24 * 60 * 60 * 1000) throw new Error("La date de source est dans le futur.");
  if (date.getFullYear() < 1990) throw new Error("Date de source invalide.");
  return date.toISOString();
}

function companyOf(value: unknown): AgencyCompany | null {
  if (value == null) return null;
  if (typeof value !== "object") throw new Error("Entreprise illisible.");
  const record = value as Record<string, unknown>;
  const name = clean(record.name, 160, "Le nom de l'entreprise");
  const company: AgencyCompany = { name };
  if (record.city != null) company.city = clean(record.city, 80, "La ville");
  if (record.siren != null) {
    const siren = clean(record.siren, 9, "Le SIREN");
    if (!/^\d{9}$/.test(siren)) throw new Error("SIREN invalide.");
    company.siren = siren;
  }
  if (record.website != null) company.website = sourceUrl(record.website);
  return company;
}

export function parseAgencyReport(input: unknown, id: string): Omit<AgencyReport, "receivedAt"> {
  if (!input || typeof input !== "object") throw new Error("Envoi illisible.");
  const record = input as Record<string, unknown>;
  if (!AGENCY_KINDS.includes(record.kind as AgencyKind)) throw new Error("Type d'apport inconnu.");
  const status = record.status === "verified" || record.status === "hypothesis" ? record.status : null;
  if (!status) throw new Error("Indiquez si c'est vérifié ou une hypothèse.");
  if (!Array.isArray(record.sources) || record.sources.length === 0) {
    throw new Error("Une source et une date sont obligatoires.");
  }
  if (record.sources.length > 8) throw new Error("Huit sources au plus.");
  const sources = record.sources.map((source) => {
    if (!source || typeof source !== "object") throw new Error("Source illisible.");
    const item = source as Record<string, unknown>;
    const parsed: AgencySource = { url: sourceUrl(item.url), checkedAt: checkedAt(item.checkedAt) };
    if (item.note != null) parsed.note = clean(item.note, 200, "La note de source");
    return parsed;
  });
  const agentId = clean(record.agentId, 40, "L'agent");
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(agentId)) throw new Error("Nom d'agent invalide.");
  const sourceAgentId = record.sourceAgentId == null ? undefined : clean(record.sourceAgentId, 80, "L'identifiant OpenClaw");
  if (sourceAgentId && !/^[a-z0-9][a-z0-9_.-]*$/i.test(sourceAgentId)) throw new Error("Identifiant OpenClaw invalide.");
  return {
    id,
    agentId,
    ...(sourceAgentId ? { sourceAgentId } : {}),
    kind: record.kind as AgencyKind,
    title: clean(record.title, 160, "Le titre"),
    summary: clean(record.summary, 2000, "Le résumé"),
    status,
    sources,
    company: companyOf(record.company),
  };
}

export function agencyReportId(value: unknown): string {
  if (value == null || value === "") return `ag_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(value)) throw new Error("Identifiant d'apport invalide.");
  return value;
}
