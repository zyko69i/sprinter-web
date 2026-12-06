import type { CompanyRecord, Mission, Playbook } from "./types.ts";

export function norm(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function related(a: string, b: string): boolean {
  const x = norm(a).replace(/\s/g, "");
  const y = norm(b).replace(/\s/g, "");
  if (!x || !y) return false;
  if (x.length < 4 || y.length < 4) return x === y;
  if (x.includes(y) || y.includes(x)) return true;
  return x.slice(0, 5) === y.slice(0, 5);
}

const METROS: string[][] = [
  ["lyon", "villeurbanne", "caluire", "venissieux", "bron"],
  ["paris", "boulogne", "saint denis", "montreuil"],
];

export function cityFit(companyCity: string, missionCity: string): number {
  const city = norm(companyCity);
  const mission = norm(missionCity);
  if (!mission || !city) return 0;
  if (city.includes(mission) || mission.includes(city)) return 1;
  for (const group of METROS) {
    const missionIn = group.some((token) => mission.includes(token));
    const cityIn = group.some((token) => city.includes(token));
    if (missionIn && cityIn) return 0.82;
  }
  return 0;
}

export function tradeFit(company: CompanyRecord, mission: Mission, playbook: Playbook): number {
  const target = norm(mission.target);
  const trade = norm(company.trade);
  if (!target || !trade) return 0;
  const tokens = [playbook.id, playbook.name, ...playbook.trades, ...playbook.aliases];
  const targetInPlaybook = tokens.some((token) => related(token, target));
  const companyInPlaybook = tokens.some((token) => related(token, trade));
  if (related(trade, target)) return 1;
  if (targetInPlaybook && companyInPlaybook) return 0.85;
  return 0;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
