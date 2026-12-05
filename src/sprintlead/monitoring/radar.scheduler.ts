import { rankOpportunities } from "../pipeline/03_scoring/priority_ranker";
import type { Mission, MissionRun, RadarFrequency, RadarHit, ScoredOpportunity } from "../types";

export function nextRunIso(fromIso: string, frequency: RadarFrequency): string {
  const date = new Date(fromIso);
  date.setUTCDate(date.getUTCDate() + (frequency === "daily" ? 1 : 7));
  return date.toISOString();
}

function hit(mission: Mission, companyId: string, companyName: string, message: string, now: string, salt: string): RadarHit {
  return {
    id: `${mission.id}:${companyId}:${salt}`,
    missionId: mission.id,
    companyId,
    companyName,
    message,
    at: now,
  };
}

/**
 * Compare deux lectures réelles des mêmes fiches. Ne crée pas d'avis.
 * Les fiches absentes de la nouvelle lecture sont conservées.
 */
export function mergeRadar(
  previous: MissionRun,
  refreshed: ScoredOpportunity[],
  mission: Mission,
  now: string,
): MissionRun {
  const hits: RadarHit[] = [];
  const seen = new Set<string>();

  refreshed.forEach((next, index) => {
    seen.add(next.company.id);
    const prev = previous.opportunities.find((item) => item.company.id === next.company.id);
    if (!prev) {
      hits.push(
        hit(
          mission,
          next.company.id,
          next.company.name,
          `Nouvelle entreprise active au registre.`,
          now,
          `new-${index}`,
        ),
      );
      return;
    }
    const changes: string[] = [];
    if (prev.company.registryActive && !next.company.registryActive) {
      changes.push("plus active au registre");
    }
    if ((prev.company.website ?? "") !== (next.company.website ?? "")) {
      changes.push(`site ${prev.company.website ?? "absent"} → ${next.company.website ?? "absent"}`);
    }
    if ((prev.company.phone ?? "") !== (next.company.phone ?? "")) {
      changes.push("téléphone publié modifié");
    }
    if (prev.company.hasContactForm !== next.company.hasContactForm && next.company.siteChecked) {
      changes.push(next.company.hasContactForm ? "un formulaire est apparu" : "le formulaire n'est plus dans la page");
    }
    if (prev.company.hasBooking !== next.company.hasBooking && next.company.siteChecked) {
      changes.push(next.company.hasBooking ? "une prise de rendez-vous est apparue" : "la prise de rendez-vous a disparu");
    }
    if (prev.company.employees !== next.company.employees) {
      changes.push(`effectif ${prev.company.employees} → ${next.company.employees}`);
    }
    if (prev.company.loadMs != null && next.company.loadMs != null && Math.abs(prev.company.loadMs - next.company.loadMs) >= 800) {
      changes.push(`temps de réponse ${prev.company.loadMs} ms → ${next.company.loadMs} ms`);
    }
    const prevKinds = new Set(prev.signals.map((signal) => signal.kind));
    const added = next.signals.filter((signal) => !prevKinds.has(signal.kind));
    if (added.length > 0) changes.push(`nouveaux indices : ${added.map((signal) => signal.label).join(", ")}`);
    if (Math.abs(prev.score - next.score) >= 4) changes.push("le classement a changé");
    if (changes.length > 0) {
      hits.push(hit(mission, next.company.id, next.company.name, changes.join(" · "), now, `chg-${index}`));
    }
  });

  const kept = previous.opportunities.filter((item) => !seen.has(item.company.id));
  if (hits.length === 0) {
    hits.push(
      hit(
        mission,
        "registre",
        "Registre",
        "Les entreprises suivies ont été relues. Rien n'a changé.",
        now,
        "quiet",
      ),
    );
  }

  const opportunities = rankOpportunities([...refreshed, ...kept]);
  const detail = hits.map((item) => `${item.companyName} : ${item.message}`).join(" ");

  return {
    ...previous,
    ranAt: now,
    opportunities,
    radarHits: [...hits, ...previous.radarHits].slice(0, 30),
    events: [
      ...previous.events.filter((event) => event.step !== 6),
      {
        step: 6,
        title: "Relecture",
        detail: `${detail} Les messages des entreprises relues ont été préparés à nouveau. Rien n'est envoyé.`,
      },
    ],
  };
}
