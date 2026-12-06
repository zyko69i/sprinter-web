import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseAgencyReport } from "./agency-report.ts";

const baseReport = {
  agentId: "prospecting",
  kind: "prospect",
  title: "Prospects repérés",
  summary: "Deux entreprises correspondent aux critères vérifiés.",
  status: "verified",
  sources: [
    {
      url: "https://annuaire-entreprises.data.gouv.fr/",
      checkedAt: "2026-12-05T12:00:00.000Z",
      note: "Identité consultée.",
    },
  ],
  company: {
    name: "Atelier Test",
    city: "Lyon",
    siren: "123456789",
    website: "https://example.com/",
  },
};

describe("parseAgencyReport — identité de l'agent", () => {
  it("accepte un identifiant présent dans le registre", () => {
    const report = parseAgencyReport(baseReport, "report_20261206_01");
    assert.equal(report.agentId, "prospecting");
  });

  it("refuse un identifiant d'agent qui n'existe pas dans le registre", () => {
    assert.throws(
      () => parseAgencyReport({ ...baseReport, agentId: "invented-agent" }, "report_20261206_02"),
      /Agent non reconnu/,
    );
  });
});
