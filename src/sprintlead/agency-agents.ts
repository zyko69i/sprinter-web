export const AGENCY_AGENTS = [
  {
    id: "prospecting",
    name: "Prospection",
    specialty: "Recherche de nouvelles entreprises correspondant à la mission.",
    deliverables: ["entreprises candidates", "coordonnées publiques", "sources consultées"],
  },
  {
    id: "qualification",
    name: "Qualification",
    specialty: "Évalue l'adéquation des entreprises avec la cible et l'offre.",
    deliverables: ["critères de qualification", "score argumenté", "motifs d'exclusion"],
  },
  {
    id: "enrichment",
    name: "Enrichissement",
    specialty: "Complète les fiches avec des informations publiques vérifiables.",
    deliverables: ["site officiel", "activité", "contacts publics", "preuves"],
  },
  {
    id: "commercial",
    name: "Approche commerciale",
    specialty: "Prépare des approches personnalisées sans les envoyer.",
    deliverables: ["email", "message", "trame d'appel", "faits utilisés"],
  },
  {
    id: "radar",
    name: "Radar",
    specialty: "Surveille les changements et remonte les opportunités.",
    deliverables: ["changement détecté", "date", "source", "impact potentiel"],
  },
  {
    id: "quality-control",
    name: "Contrôle qualité",
    specialty: "Contrôle les sources, les doublons, les incohérences et les affirmations.",
    deliverables: ["anomalies", "éléments à confirmer", "validation qualité"],
  },
] as const;

export type AgencyAgentId = (typeof AGENCY_AGENTS)[number]["id"];

export function findAgencyAgent(id: string) {
  return AGENCY_AGENTS.find((agent) => agent.id === id) ?? null;
}

export function reportsForAgent<T extends { agentId: string }>(reports: T[], agentId: string): T[] {
  return reports.filter((report) => report.agentId === agentId);
}
