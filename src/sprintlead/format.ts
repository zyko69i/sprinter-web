import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { SourceId } from "./types";

export function formatWhen(iso: string): string {
  return format(new Date(iso), "d MMM yyyy", { locale: fr });
}

export function sourceLabel(source: SourceId): string {
  if (source === "google_places") return "Google Places";
  if (source === "sirene") return "SIRENE";
  return "Site officiel";
}

export function approvalKey(companyId: string, channel: string): string {
  return `${companyId}:${channel}`;
}
