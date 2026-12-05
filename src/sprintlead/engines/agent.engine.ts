import { getPlaybook } from "../catalog";
import { nextRunIso } from "../monitoring/radar.scheduler";
import type { Mission, MissionRun, PipelineEvent, ScoredOpportunity, SearchZone, SourceId } from "../types";

export type RunFacts = {
  mission: Mission;
  now: string;
  ranked: ScoredOpportunity[];
  sireneRead: number;
  located: number;
  osmMatched: number;
  sitesRead: number;
  zone: SearchZone;
};

/** Décrit la chaîne à partir des comptes réellement mesurés. N'invente aucun volume. */
export function composeRun(facts: RunFacts): MissionRun {
  const playbook = getPlaybook(facts.mission.playbookId);
  const signalCount = facts.ranked.reduce((count, item) => count + item.signals.length, 0);
  const top = facts.ranked[0];
  const events: PipelineEvent[] = [
    {
      step: 1,
      title: "Ce que vous avez demandé",
      detail: `Métier « ${facts.mission.target} » à ${facts.zone.cityLabel}. Offre utilisée pour toute la recherche. Activité : ${playbook.name}.`,
    },
    {
      step: 2,
      title: "Où les entreprises ont été trouvées",
      detail: `Le registre a renvoyé ${facts.sireneRead} entreprises actives dans le périmètre, ${facts.ranked.length} retenues. Adresses situées : ${facts.located}. Lieux sur la carte : ${facts.osmMatched}. Sites lus : ${facts.sitesRead}.`,
    },
    {
      step: 3,
      title: "Ce qui a été retenu",
      detail:
        signalCount === 0
          ? "Aucun indice de besoin sur les faits lus. Les avis ne sont pas inventés."
          : `${signalCount} indices, chacun tiré d'une source lue. Rien n'est inventé.`,
    },
    {
      step: 4,
      title: "Classement",
      detail: top
        ? `${facts.ranked.length} entreprises classées. En tête : ${top.company.name}.`
        : "Rien à classer. Élargissez la ville ou le métier : le registre n'a rien renvoyé d'actif dans ce périmètre.",
    },
    {
      step: 5,
      title: "Messages préparés",
      detail: top
        ? `Email, WhatsApp et appel pour ${facts.ranked.length} entreprises, à partir de ce qui a été lu. L'export attend votre validation.`
        : "Pas de message : aucune entreprise retenue.",
    },
    {
      step: 6,
      title: "Relecture prévue",
      detail: `Prochain passage ${facts.mission.frequency === "daily" ? "demain" : "dans 7 jours"}. Le suivi relira le registre et les sites. Il n'envoie rien.`,
    },
  ];

  const sourceCounts: Record<SourceId, number> = {
    sirene: facts.sireneRead,
    adresse: facts.located,
    openstreetmap: facts.osmMatched,
    official_site: facts.sitesRead,
  };

  return {
    missionId: facts.mission.id,
    ranAt: facts.now,
    events,
    opportunities: facts.ranked,
    extractedCount: facts.ranked.length,
    sourceCounts,
    radarHits: [],
    zone: facts.zone,
  };
}

export function scheduleNext(now: string, frequency: Mission["frequency"]): string {
  return nextRunIso(now, frequency);
}
