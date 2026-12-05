import type { CompanyRecord, Signal, SignalKind, SourceId } from "../../types";

const COPY: Record<SignalKind, { label: string; source: SourceId }> = {
  slow_site: { label: "Site lent", source: "official_site" },
  no_contact_form: { label: "Pas de formulaire", source: "official_site" },
  review_spike: { label: "Pic d'avis", source: "google_places" },
  weak_mobile: { label: "Mobile fragile", source: "official_site" },
  stale_hours: { label: "Horaires incertains", source: "google_places" },
  no_booking: { label: "Pas de prise de rendez-vous", source: "official_site" },
  low_response: { label: "Réponse faible", source: "official_site" },
  thin_web_presence: { label: "Présence web mince", source: "official_site" },
  recent_creation: { label: "Société récente", source: "sirene" },
  rating_gap: { label: "Note sous pression", source: "google_places" },
};

const REFERENCE_YEAR = 2026;

function push(
  list: Signal[],
  company: CompanyRecord,
  kind: SignalKind,
  detail: string,
  confidence: number,
  observedAt: string,
) {
  const meta = COPY[kind];
  list.push({
    id: `${company.id}:${kind}`,
    kind,
    label: meta.label,
    detail,
    source: meta.source,
    observedAt,
    confidence,
  });
}

/** Détecte les signaux de besoin. La confiance brute est ajustée ensuite par le scorer. */
export function extractSignals(company: CompanyRecord, observedAt: string): Signal[] {
  const signals: Signal[] = [];

  if (!company.website) {
    push(
      signals,
      company,
      "thin_web_presence",
      "Aucune vitrine web reliée à la fiche. Les avis arrivent, le prospect n'a nulle part où continuer.",
      0.97,
      observedAt,
    );
  } else {
    if (company.loadMs >= 2500) {
      push(
        signals,
        company,
        "slow_site",
        `Le site met ${Math.round(company.loadMs / 100) / 10} s à répondre. Au-delà de 2,5 s, une partie des appels mobiles décroche.`,
        0.9,
        observedAt,
      );
    }
    if (!company.hasContactForm) {
      push(
        signals,
        company,
        "no_contact_form",
        "Le site ne propose pas de formulaire. Le seul chemin reste le téléphone.",
        0.93,
        observedAt,
      );
    }
    if (company.mobileScore < 55) {
      push(
        signals,
        company,
        "weak_mobile",
        `Score mobile ${company.mobileScore}/100. La fiche Google est consultée au téléphone, le site ne suit pas.`,
        0.84,
        observedAt,
      );
    }
  }

  if (!company.hasBooking) {
    push(
      signals,
      company,
      "no_booking",
      "Pas de prise de rendez-vous en ligne. L'offre de la mission porte exactement sur ce trou.",
      0.88,
      observedAt,
    );
  }

  if (company.hoursStale) {
    push(
      signals,
      company,
      "stale_hours",
      "Les horaires publics se contredisent ou ne sont plus tenus à jour.",
      0.8,
      observedAt,
    );
  }

  if (company.reviewDelta30d >= 8) {
    push(
      signals,
      company,
      "review_spike",
      `+${company.reviewDelta30d} avis sur 30 jours (${company.reviewCount} au total, note ${company.rating.toFixed(1)}). La demande est chaude.`,
      0.86,
      observedAt,
    );
  }

  if (company.responseRate < 0.45) {
    push(
      signals,
      company,
      "low_response",
      `Taux de réponse observé ${Math.round(company.responseRate * 100)} %. Les sollicitations restent sans suite.`,
      0.74,
      observedAt,
    );
  }

  if (REFERENCE_YEAR - company.createdYear <= 3) {
    push(
      signals,
      company,
      "recent_creation",
      `Immatriculée en ${company.createdYear}. La structure cherche encore son canal d'acquisition.`,
      0.99,
      observedAt,
    );
  }

  if (company.rating < 4 && company.reviewCount >= 40) {
    push(
      signals,
      company,
      "rating_gap",
      `Note ${company.rating.toFixed(1)} sur ${company.reviewCount} avis. Le volume est là, la réputation décroche.`,
      0.9,
      observedAt,
    );
  }

  return signals;
}
