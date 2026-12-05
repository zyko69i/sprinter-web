import { cityFit, clampScore, tradeFit } from "../../match";
import type { CompanyRecord, Mission, Playbook, ScoreLine, Signal } from "../../types";

const TRADE_POINTS = 22;
const CITY_POINTS = 8;

export function scoreCompany(
  company: CompanyRecord,
  signals: Signal[],
  mission: Mission,
  playbook: Playbook,
): { score: number; breakdown: ScoreLine[] } {
  const breakdown: ScoreLine[] = [
    {
      label: "Correspondance métier",
      points: Math.round(TRADE_POINTS * tradeFit(company, mission, playbook)),
    },
    {
      label: "Ancrage géographique",
      points: Math.round(CITY_POINTS * cityFit(company.city, mission.city)),
    },
  ];

  for (const signal of signals) {
    const weight = playbook.weights[signal.kind] ?? 6;
    const points = Math.round(weight * signal.confidence);
    if (points > 0) breakdown.push({ label: signal.label, points });
  }

  if (company.reviewDelta30d != null && company.reviewDelta30d >= 8) {
    const intensity = Math.min(8, Math.round((company.reviewDelta30d - 8) / 3));
    if (intensity > 0) breakdown.push({ label: "Intensité du pic d'avis", points: intensity });
  }

  if (!company.registryActive) {
    breakdown.push({ label: "Unité radiée", points: 0 });
  }

  const score = clampScore(breakdown.reduce((sum, line) => sum + line.points, 0));
  return { score, breakdown };
}
