import { getPlaybook } from "../catalog";
import { collect } from "../pipeline/01_extraction/collector";
import { queryPlaces } from "../pipeline/01_extraction/sources/google_places.api";
import { querySirene } from "../pipeline/01_extraction/sources/sirene.registry";
import { scrapeSites } from "../pipeline/01_extraction/sources/official_sites.scraper";
import { rankOpportunities } from "../pipeline/03_scoring/priority_ranker";
import { nextRunIso } from "../monitoring/radar.scheduler";
import type { Mission, MissionRun, PipelineEvent } from "../types";
import { searchRegistry } from "./companies.engine";
import { buildOpportunity } from "./opportunity";

export type AgentResult = {
  run: MissionRun;
  nextRunAt: string;
};

/**
 * Orchestrateur. Un seul contexte de mission traverse extraction, signaux,
 * playbook, Twin, brouillons et radar. Rien ne part sans approval.gate.
 */
export function runMission(mission: Mission, now: string): AgentResult {
  const playbook = getPlaybook(mission.playbookId);
  const scoped = searchRegistry(mission);
  const places = queryPlaces(scoped);
  const legal = querySirene(scoped);
  const sites = scrapeSites(scoped);
  const merged = collect(places, legal, sites);
  const ranked = rankOpportunities(merged.map((company) => buildOpportunity(company, mission, now)));
  const signalCount = ranked.reduce((count, item) => count + item.signals.length, 0);
  const top = ranked[0];

  const events: PipelineEvent[] = [
    {
      step: 1,
      title: "Mission & contexte",
      detail: `Cible « ${mission.target} » à ${mission.city}. Offre verrouillée pour toute la chaîne. Playbook : ${playbook.name}.`,
    },
    {
      step: 2,
      title: "Extraction multi-sources",
      detail: `Requête « ${mission.target} à ${mission.city} ». Google Places ${places.length}, SIRENE ${legal.length}, sites ${sites.length}. Collector : ${merged.length} fiches unifiées.`,
    },
    {
      step: 3,
      title: "Signaux & confiance",
      detail:
        signalCount === 0
          ? "Aucun signal de besoin sur ce périmètre."
          : `${signalCount} signaux datés et sourcés. La confiance de source est séparée du score d'opportunité.`,
    },
    {
      step: 4,
      title: "Priorisation & Twin",
      detail: top
        ? `${ranked.length} opportunités. Tête de liste : ${top.company.name} (${top.score}/100). Twin ${top.twin.match} contre un match secteur de ${top.twin.sectorOnly}.`
        : "Rien à classer. Élargissez la ville ou le métier.",
    },
    {
      step: 5,
      title: "Approches, sans envoi",
      detail: top
        ? `Brouillons email, WhatsApp et appel pour ${ranked.length} fiches. Le gate bloque toute sortie tant qu'un humain n'a pas validé.`
        : "Pas de brouillon : aucune fiche dans le périmètre.",
    },
    {
      step: 6,
      title: "Radar armé",
      detail: `Prochain passage ${mission.frequency === "daily" ? "demain" : "dans 7 jours"}. Le radar relit les mêmes fiches, il n'envoie rien.`,
    },
  ];

  return {
    nextRunAt: nextRunIso(now, mission.frequency),
    run: {
      missionId: mission.id,
      ranAt: now,
      events,
      opportunities: ranked,
      extractedCount: merged.length,
      sourceCounts: {
        google_places: places.length,
        sirene: legal.length,
        official_site: sites.length,
      },
      radarHits: [],
    },
  };
}
