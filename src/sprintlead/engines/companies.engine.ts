import type { CompanyRecord } from "../types";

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
