import type { CompanyRecord, RawPlace } from "../../../types";

/**
 * Projection « Google Places » : géolocalisation, note, volume d'avis.
 * En production cette fonction appelle l'API. Ici elle lit le registre déjà cadré par la mission.
 */
export function queryPlaces(records: CompanyRecord[]): RawPlace[] {
  return records.map((company) => ({
    placeId: company.placeId,
    companyId: company.id,
    name: company.name,
    address: company.address,
    city: company.city,
    rating: company.rating,
    reviewCount: company.reviewCount,
    reviewDelta30d: company.reviewDelta30d,
    phone: company.phone,
    website: company.website,
  }));
}
