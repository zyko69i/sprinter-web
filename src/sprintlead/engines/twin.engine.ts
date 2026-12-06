import { getIcp, icpName } from "../catalog.ts";
import { cityFit, clampScore, tradeFit } from "../match.ts";
import type { CompanyRecord, IcpProfile, Mission, Playbook, Signal, TwinMatch } from "../types.ts";

const REFERENCE_YEAR = 2026;

/**
 * Twin compare la fiche à un profil idéal à partir de faits observés :
 * ancienneté SIRENE, trou de contact lu sur le site, horaires OSM.
 * Le volume d'avis n'entre dans le score que s'il a été mesuré.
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

  if (company.reviewCount == null) {
    match += 4;
    reasons.push("Aucun volume d'avis n'a été lu. Ce terme du profil idéal reste neutre, il n'est pas estimé.");
  } else if (company.reviewCount >= icp.minReviews) {
    match += 16;
  } else if (company.reviewCount >= 15) {
    match += 8;
  } else {
    match += 4;
  }

  if (icp.wantsFormGap) {
    if ((company.osmMatched && !company.website) || company.hasContactForm === false) {
      match += 28;
      reasons.push(
        company.website
          ? "Le site a été lu : pas de formulaire. Le besoin n'est pas le code NAF, c'est le chemin de contact."
          : "La fiche OpenStreetMap correspondant à l'établissement ne renseigne aucun site public.",
      );
    } else if (!company.website && !company.osmMatched) {
      match += 4;
      reasons.push("Présence du site inconnue : aucune fiche OpenStreetMap correspondante n'a été vérifiée.");
    } else if (company.hasContactForm == null) {
      match += 8;
      reasons.push("Le site annoncé n'a pas pu être lu. Le formulaire reste inconnu, donc peu scoré.");
    } else {
      match += 2;
      reasons.push("Un formulaire a été trouvé dans le HTML. Le trou de contact est faible.");
    }
  }

  if (icp.wantsBookingGap) {
    if (company.hasBooking === false) {
      match += 22;
      reasons.push("Le HTML ne contient pas de prise de rendez-vous, alors que l'offre de la mission porte là-dessus.");
    } else if (company.hasBooking == null) {
      match += 4;
    } else {
      match += 2;
    }
  }

  if (company.reviewDelta30d != null && company.reviewDelta30d >= 8) {
    match += 10;
    reasons.push(`+${company.reviewDelta30d} avis en 30 jours : variation réellement observée.`);
  }

  if (company.loadMs != null && company.loadMs >= 2500) match += 6;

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
  if (gap >= 25) return "Le métier correspond, mais ce n'est pas le profil que vous visez.";
  if (gap <= -8) return "Cette entreprise colle mieux à votre offre que le métier seul ne le laisse penser.";
  return "Le métier et le profil visé racontent la même chose.";
}

export type { IcpProfile };
