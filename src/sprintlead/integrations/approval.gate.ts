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
      reason: "Approche refusée. Le gate bloque l'export et tout envoi.",
    };
  }
  return {
    allowed: false,
    reason: "En attente de validation. Le brouillon reste interne.",
  };
}
