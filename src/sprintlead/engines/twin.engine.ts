import { getIcp, icpName } from "../catalog";
import { cityFit, clampScore, tradeFit } from "../match";
import type { CompanyRecord, IcpProfile, Mission, Playbook, Signal, TwinMatch } from "../types";

const REFERENCE_YEAR = 2026;

/**
 * Twin ne matche pas un secteur. Il compare la fiche à un profil de client idéal :
 * ancienneté, volume d'avis, et surtout le trou qui correspond à l'offre.
 */
export function matchTwin(
  company: CompanyRecord,
  signals: Signal[],
  mission: Mission,
  playbook: Playbook,
): TwinMatch {
  const icp = getIcp(playbook.icpId);
  const years = REFERENCE_YEAR - company.createdYear;
  let match = 0;
  const reasons: string[] = [];

  if (years >= icp.minYears) match += 18;
  else if (years >= 4) match += 10;
  else match += 6;

  if (company.reviewCount >= icp.minReviews) match += 16;
  else if (company.reviewCount >= 15) match += 8;
  else match += 4;

  if (icp.wantsFormGap) {
    if (!company.website || !company.hasContactForm) {
      match += 28;
      reasons.push(
        company.website
          ? "Le site existe, mais sans formulaire : le besoin n'est pas le métier, c'est le chemin de contact."
          : "Pas de site. Le secteur dirait « plombier ». Twin lit une vitrine absente.",
      );
    } else {
      match += 2;
      reasons.push("Le contact est déjà outillé. Le trou digital est faible, malgré le bon code NAF.");
    }
  }

  if (icp.wantsBookingGap) {
    if (!company.hasBooking) {
      match += 22;
      reasons.push("Aucune prise de rendez-vous en ligne, alors que l'offre de la mission porte là-dessus.");
    } else {
      match += 2;
    }
  }

  if (company.reviewDelta30d >= 8) {
    match += 10;
    reasons.push(
      `+${company.reviewDelta30d} avis en 30 jours : la demande est chaude, le canal ne suit pas.`,
    );
  }

  if (company.loadMs >= 2500) match += 6;

  if (signals.some((signal) => signal.kind === "rating_gap")) {
    match += 8;
    reasons.push("La note décroche sous le volume d'avis. Le sujet est la réputation, pas le secteur.");
  }

  if (reasons.length === 0) reasons.push(icp.summary);

  const sectorOnly = clampScore(
    70 * tradeFit(company, mission, playbook) + 20 * cityFit(company.city, mission.city),
  );

  return {
    icpId: icp.id,
    icpName: icpName(icp.id),
    match: clampScore(match),
    sectorOnly,
    reasons: reasons.slice(0, 3),
  };
}

export function twinVerdict(match: TwinMatch): string {
  const gap = match.sectorOnly - match.match;
  if (gap >= 25) return "Le secteur survend cette fiche";
  if (gap <= -8) return "Twin voit un besoin que le secteur sous-estime";
  return "Twin confirme la lecture secteur";
}

export type { IcpProfile };
