import type { ScoredOpportunity } from "../../types";

export function rankOpportunities(opportunities: ScoredOpportunity[]): ScoredOpportunity[] {
  return [...opportunities].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.twin.match !== a.twin.match) return b.twin.match - a.twin.match;
    return a.company.name.localeCompare(b.company.name, "fr");
  });
}
