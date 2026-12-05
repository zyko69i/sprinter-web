import type { CompanyRecord, Signal, SignalKind, SourceId } from "../../types";

const COPY: Record<SignalKind, { label: string; source: SourceId }> = {
  slow_site: { label: "Site lent", source: "official_site" },
  no_contact_form: { label: "Pas de formulaire", source: "official_site" },
  review_spike: { label: "Pic d'avis", source: "openstreetmap" },
  weak_mobile: { label: "Mobile fragile", source: "official_site" },
  stale_hours: { label: "Horaires anciens", source: "openstreetmap" },
  no_booking: { label: "Pas de prise de rendez-vous", source: "official_site" },
  low_response: { label: "Réponse faible", source: "official_site" },
  thin_web_presence: { label: "Présence web mince", source: "official_site" },
  recent_creation: { label: "Société récente", source: "sirene" },
  rating_gap: { label: "Note sous pression", source: "openstreetmap" },
};

const REFERENCE_YEAR = 2026;

function push(
  list: Signal[],
  company: CompanyRecord,
  kind: SignalKind,
  detail: string,
  confidence: number,
  observedAt: string,
  source?: SourceId,
) {
  const meta = COPY[kind];
  list.push({
    id: `${company.id}:${kind}`,
    kind,
    label: meta.label,
    detail,
    source: source ?? meta.source,
    observedAt,
    confidence,
  });
}

/** N'émet un signal que si le fait a été lu. Pas d'avis, pas de taux de réponse inventé. */
export function extractSignals(company: CompanyRecord, observedAt: string): Signal[] {
  const signals: Signal[] = [];

  if (!company.website) {
    push(
      signals,
      company,
      "thin_web_presence",
      company.osmMatched
        ? "L'établissement est connu sur la carte, mais aucun site n'est publié. Aucun site n'a été inventé."
        : "Aucun site n'est publié dans les sources lues.",
      company.osmMatched ? 0.72 : 0.58,
      observedAt,
      "openstreetmap",
    );
  } else if (!company.siteChecked) {
    push(
      signals,
      company,
      "thin_web_presence",
      `Une URL est publiée (${company.website}) mais la page n'a pas répondu. Le contenu n'est donc pas scoré.`,
      0.64,
      observedAt,
    );
  } else {
    if (company.loadMs != null && company.loadMs >= 2500) {
      push(
        signals,
        company,
        "slow_site",
        `Le site a mis ${Math.round(company.loadMs / 100) / 10} s à répondre lors de la lecture.`,
        0.92,
        observedAt,
      );
    }
    if (company.hasContactForm === false) {
      push(
        signals,
        company,
        "no_contact_form",
        "La page lue ne contient pas de formulaire. Le téléphone reste le moyen de contact visible.",
        0.9,
        observedAt,
      );
    }
    if (company.mobileScore != null && company.mobileScore < 55) {
      push(
        signals,
        company,
        "weak_mobile",
        "La page se lit mal sur un téléphone.",
        0.8,
        observedAt,
      );
    }
    if (company.hasBooking === false) {
      push(
        signals,
        company,
        "no_booking",
        "Aucun module de rendez-vous reconnu dans la page (Doctolib, Planity, Calendly, formulaire de réservation).",
        0.86,
        observedAt,
      );
    }
  }

  if (company.hoursStale) {
    push(
      signals,
      company,
      "stale_hours",
      company.openingHours
        ? `Horaires publiés « ${company.openingHours} », non vérifiés depuis plus de 18 mois.`
        : "Les horaires publics ne sont plus tenus à jour.",
      0.84,
      observedAt,
    );
  }

  if (company.reviewDelta30d != null && company.reviewDelta30d >= 8 && company.reviewCount != null) {
    push(
      signals,
      company,
      "review_spike",
      `+${company.reviewDelta30d} avis sur 30 jours (${company.reviewCount} au total).`,
      0.86,
      observedAt,
    );
  }

  if (company.responseRate != null && company.responseRate < 0.45) {
    push(
      signals,
      company,
      "low_response",
      `Taux de réponse observé ${Math.round(company.responseRate * 100)} %.`,
      0.74,
      observedAt,
    );
  }

  if (REFERENCE_YEAR - company.createdYear <= 3 && company.createdYear > 1900) {
    push(
      signals,
      company,
      "recent_creation",
      `Immatriculée en ${company.createdYear}.`,
      0.99,
      observedAt,
    );
  }

  if (company.rating != null && company.reviewCount != null && company.rating < 4 && company.reviewCount >= 40) {
    push(
      signals,
      company,
      "rating_gap",
      `Note ${company.rating.toFixed(1)} sur ${company.reviewCount} avis.`,
      0.9,
      observedAt,
    );
  }

  return signals;
}
