import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPlaybook } from "../catalog.ts";
import { matchTwin } from "./twin.engine.ts";
import type { CompanyRecord, Mission } from "../types.ts";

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

const mission = { city: "Lyon", target: "plombier" } as Mission;
const playbook = getPlaybook("plomberie");

describe("matchTwin — présence du site", () => {
  it("ne donne pas le bonus d'absence de site quand la recherche n'a pas été faite", () => {
    const unknown = matchTwin(company(), [], mission, playbook);
    const confirmedMissing = matchTwin(company({ osmMatched: true }), [], mission, playbook);
    assert.equal(confirmedMissing.match - unknown.match, 24);
    assert.match(unknown.reasons.join(" "), /présence du site inconnue/i);
  });
});
