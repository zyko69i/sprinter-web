import { getPlaybook } from "../catalog";
import { applyConfidence } from "../pipeline/02_enrichment/confidence_scorer";
import { extractSignals } from "../pipeline/02_enrichment/signal_extractor";
import { scoreCompany } from "../pipeline/03_scoring/playbook.engine";
import { draftCall } from "../pipeline/04_generation/call_script.ai";
import { draftEmail } from "../pipeline/04_generation/draft_email.ai";
import { draftWhatsapp } from "../pipeline/04_generation/whatsapp_script.ai";
import type { CompanyRecord, Mission, ScoredOpportunity } from "../types";
import { matchTwin } from "./twin.engine";

export function buildOpportunity(company: CompanyRecord, mission: Mission, now: string): ScoredOpportunity {
  const playbook = getPlaybook(mission.playbookId);
  const signals = applyConfidence(extractSignals(company, now));
  const { score, breakdown } = scoreCompany(company, signals, mission, playbook);
  const twin = matchTwin(company, signals, mission, playbook);
  const ctx = { company, signals, mission, playbook };
  return {
    company,
    signals,
    score,
    playbookId: playbook.id,
    playbookName: playbook.name,
    breakdown,
    twin,
    drafts: {
      email: draftEmail(ctx),
      whatsapp: draftWhatsapp(ctx),
      call: draftCall(ctx),
    },
  };
}
