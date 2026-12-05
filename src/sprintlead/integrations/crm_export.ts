import { approvalGate } from "./approval.gate";
import type { ApprovalStatus, Mission, ScoredOpportunity } from "../types";

export type CrmExport =
  | { ok: false; blockedBy: "approval.gate"; reason: string }
  | {
      ok: true;
      reason: string;
      record: {
        externalId: string;
        company: string;
        city: string;
        siren: string;
        siret: string;
        score: number;
        twin: number;
        mission: string;
        offer: string;
        signals: string[];
        emailSubject: string | null;
        emailBody: string | null;
        status: "qualified";
        sent: false;
      };
    };

export function exportToCrm(
  opportunity: ScoredOpportunity,
  mission: Mission,
  status: ApprovalStatus,
  email?: { subject: string | null; body: string },
): CrmExport {
  const gate = approvalGate(status);
  if (!gate.allowed) {
    return { ok: false, blockedBy: "approval.gate", reason: gate.reason };
  }
  return {
    ok: true,
    reason: gate.reason,
    record: {
      externalId: `${mission.id}:${opportunity.company.id}`,
      company: opportunity.company.name,
      city: opportunity.company.city,
      siren: opportunity.company.siren,
      siret: opportunity.company.siret,
      score: opportunity.score,
      twin: opportunity.twin.match,
      mission: mission.name,
      offer: mission.offer,
      signals: opportunity.signals.map((signal) => signal.label),
      emailSubject: email?.subject ?? opportunity.drafts.email.subject ?? null,
      emailBody: email?.body ?? opportunity.drafts.email.body,
      status: "qualified",
      sent: false,
    },
  };
}
