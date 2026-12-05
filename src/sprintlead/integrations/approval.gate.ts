import type { ApprovalStatus } from "../types";

export type GateDecision = {
  allowed: boolean;
  reason: string;
};

/** Aucune sortie CRM tant qu'un humain n'a pas validé. L'IA prépare, elle n'envoie pas. */
export function approvalGate(status: ApprovalStatus): GateDecision {
  if (status === "approved") {
    return {
      allowed: true,
      reason: "Validation enregistrée. L'export CRM est ouvert. Aucun message n'est envoyé automatiquement.",
    };
  }
  if (status === "rejected") {
    return {
      allowed: false,
      reason: "Message refusé. L'export reste fermé. Rien n'est envoyé.",
    };
  }
  return {
    allowed: false,
    reason: "Validez l'email pour exporter la fiche. Rien n'est envoyé.",
  };
}
