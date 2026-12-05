import { dedupe } from "../../engines/companies.engine";
import type { CompanyRecord, RawPlace, RawSirene, RawSite } from "../../types";

/** Fusionne Places + SIRENE + site en une fiche unique. Une source manquante écarte la fiche. */
export function collect(places: RawPlace[], legal: RawSirene[], sites: RawSite[]): CompanyRecord[] {
  const merged: CompanyRecord[] = [];
  for (const place of places) {
    const sirene = legal.find((row) => row.placeId === place.placeId);
    const site = sites.find((row) => row.placeId === place.placeId);
    if (!sirene || !site) continue;
    merged.push({
      id: sirene.companyId,
      name: place.name,
      trade: sirene.trade,
      city: place.city,
      address: place.address,
      siren: sirene.siren,
      siret: sirene.siret,
      naf: sirene.naf,
      nafLabel: sirene.nafLabel,
      legalForm: sirene.legalForm,
      createdYear: sirene.createdYear,
      employees: sirene.employees,
      rating: place.rating,
      reviewCount: place.reviewCount,
      reviewDelta30d: place.reviewDelta30d,
      website: site.website,
      phone: place.phone,
      hasContactForm: site.hasContactForm,
      mobileScore: site.mobileScore,
      loadMs: site.loadMs,
      hasBooking: site.hasBooking,
      hoursStale: site.hoursStale,
      responseRate: site.responseRate,
      placeId: place.placeId,
    });
  }
  return dedupe(merged);
}
