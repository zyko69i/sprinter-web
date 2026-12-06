import assert from "node:assert/strict";
import test from "node:test";
import { AGENCY_AGENTS, findAgencyAgent, reportsForAgent } from "./agency-agents.ts";

test("the specialist roster has unique stable identifiers", () => {
  const ids = AGENCY_AGENTS.map((agent) => agent.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, [
    "prospecting",
    "qualification",
    "enrichment",
    "commercial",
    "radar",
    "quality-control",
  ]);
});

test("unknown agent identifiers are not presented as configured specialists", () => {
  assert.equal(findAgencyAgent("unknown-agent"), null);
});

test("reports can be grouped by specialist without changing the source collection", () => {
  const reports = [
    { id: "r1", agentId: "prospecting" },
    { id: "r2", agentId: "radar" },
    { id: "r3", agentId: "prospecting" },
  ];
  assert.deepEqual(reportsForAgent(reports, "prospecting").map((report) => report.id), ["r1", "r3"]);
  assert.equal(reports.length, 3);
});
