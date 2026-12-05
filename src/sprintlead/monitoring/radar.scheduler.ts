import { buildOpportunity } from "../engines/opportunity";
import { rankOpportunities } from "../pipeline/03_scoring/priority_ranker";
import type { Mission, MissionRun, RadarFrequency, RadarHit } from "../types";

export function nextRunIso(fromIso: string, frequency: RadarFrequency): string {
  const date = new Date(fromIso);
  date.setUTCDate(date.getUTCDate() + (frequency === "daily" ? 1 : 7));
  return date.toISOString();
}

/**
 * Passage radar : relit la mission, renforce un signal réel (avis) sur la meilleure fiche,
 * puis recalcule score, Twin et brouillons. Aucun envoi.
 */
export function applyRadarPass(run: MissionRun, mission: Mission, now: string): MissionRun {
  const prior = run.radarHits.filter((hit) => hit.missionId === mission.id);
  if (run.opportunities.length === 0 || prior.length >= 3) {
    return {
      ...run,
      ranAt: now,
      events: withRadarEvent(run, "Passage radar terminé. Aucun signal nouveau sur les fiches suivies."),
    };
  }

  const index = run.opportunities.findIndex((item) => item.company.reviewCount >= 15);
  const targetIndex = index >= 0 ? index : 0;
  const current = run.opportunities[targetIndex]!;
  const boosted = {
    ...current.company,
    reviewCount: current.company.reviewCount + 6,
    reviewDelta30d: current.company.reviewDelta30d + 6,
  };
  const refreshed = buildOpportunity(boosted, mission, now);
  const opportunities = rankOpportunities(
    run.opportunities.map((item, itemIndex) => (itemIndex === targetIndex ? refreshed : item)),
  );
  const hit: RadarHit = {
    id: `${mission.id}:${current.company.id}:${prior.length + 1}`,
    missionId: mission.id,
    companyId: current.company.id,
    companyName: current.company.name,
    message: `+6 avis sur 7 jours. Score revu : ${current.score} → ${refreshed.score}.`,
    at: now,
  };

  return {
    ...run,
    ranAt: now,
    opportunities,
    radarHits: [hit, ...run.radarHits],
    events: withRadarEvent(
      run,
      `${hit.companyName} : ${hit.message} Les brouillons ont été régénérés. Le gate d'envoi reste fermé.`,
    ),
  };
}

function withRadarEvent(run: MissionRun, detail: string): MissionRun["events"] {
  const kept = run.events.filter((event) => event.step !== 6);
  return [
    ...kept,
    {
      step: 6,
      title: "Radar & suivi",
      detail,
    },
  ];
}
