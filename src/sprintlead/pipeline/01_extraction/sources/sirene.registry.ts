import type { CompanyRecord, RawSirene } from "../../../types";

/** Données légales françaises : SIREN, NAF, forme, ancienneté, effectif. */
export function querySirene(records: CompanyRecord[]): RawSirene[] {
  return records.map((company) => ({
    placeId: company.placeId,
    companyId: company.id,
    siren: company.siren,
    siret: company.siret,
    naf: company.naf,
    nafLabel: company.nafLabel,
    legalForm: company.legalForm,
    createdYear: company.createdYear,
    employees: company.employees,
    trade: company.trade,
  }));
}
