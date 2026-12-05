import { COMPANIES, getPlaybook } from "../catalog";
import { cityFit, tradeFit } from "../match";
import type { CompanyRecord, Mission } from "../types";

/** Registre local : miroir hors-ligne de la base entreprises (dédupliquée par SIREN). */
export function listCompanies(): CompanyRecord[] {
  return dedupe(COMPANIES);
}

export function dedupe(companies: CompanyRecord[]): CompanyRecord[] {
  const seen = new Set<string>();
  const unique: CompanyRecord[] = [];
  for (const company of companies) {
    if (seen.has(company.siren)) continue;
    seen.add(company.siren);
    unique.push(company);
  }
  return unique;
}

export function searchRegistry(mission: Mission): CompanyRecord[] {
  const playbook = getPlaybook(mission.playbookId);
  return dedupe(COMPANIES).filter(
    (company) => tradeFit(company, mission, playbook) > 0 && cityFit(company.city, mission.city) > 0,
  );
}

export function findCompany(id: string): CompanyRecord | undefined {
  return COMPANIES.find((company) => company.id === id);
}
