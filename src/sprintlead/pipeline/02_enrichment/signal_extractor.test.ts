import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractSignals } from "./signal_extractor.ts";
import type { CompanyRecord } from "../../types.ts";

function company(overrides: Partial<CompanyRecord> = {}): CompanyRecord {
  return {
    id: "co_123456789", name: "Entreprise test", trade: "plomberie", city: "Lyon", address: "Lyon",
    siren: "123456789", siret: "12345678900012", naf: "43.22A", nafLabel: "Travaux d'installation",
    legalForm: "Société", createdYear: 2010, employees: "1 à 2 salariés", rating: null, reviewCount: null,
    reviewDelta30d: null, website: null, phone: null, hasContactForm: null, mobileScore: null, loadMs: null,
    hasBooking: null, hoursStale: false, openingHours: null, responseRate: null, placeId: "12345678900012",
    registryActive: true, siteChecked: false, osmMatched: false, latitude: null, longitude: null, ...overrides,
  };
}

describe("extractSignals — présence du site", () => {
  it("ne transforme pas une recherche de site non effectuée en absence de site", () => {
    const signals = extractSignals(company(), "2026-12-06T00:00:00.000Z");
    assert.equal(signals.some((signal) => signal.kind === "thin_web_presence"), false);
  });

  it("signale l'absence de site renseigné sur une fiche OSM correspondante", () => {
    const signals = extractSignals(company({ osmMatched: true }), "2026-12-06T00:00:00.000Z");
    const signal = signals.find((item) => item.kind === "thin_web_presence");
    assert.ok(signal);
    assert.match(signal.detail, /fiche OpenStreetMap correspondant/i);
  });
});
