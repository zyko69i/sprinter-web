import type { CompanyRecord, RawSite } from "../../../types";

/** Signaux faibles lus sur le site officiel : formulaire, mobile, lenteur, rendez-vous. */
export function scrapeSites(records: CompanyRecord[]): RawSite[] {
  return records.map((company) => ({
    placeId: company.placeId,
    companyId: company.id,
    website: company.website,
    hasContactForm: company.hasContactForm,
    mobileScore: company.mobileScore,
    loadMs: company.loadMs,
    hasBooking: company.hasBooking,
    hoursStale: company.hoursStale,
    responseRate: company.responseRate,
  }));
}
