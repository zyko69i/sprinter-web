import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { SourceId } from "./types.ts";

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return format(date, "d MMM yyyy", { locale: fr });
}

export function sourceLabel(source: SourceId): string {
  if (source === "sirene") return "Registre";
  if (source === "adresse") return "Adresse";
  if (source === "openstreetmap") return "Carte";
  return "Site";
}

export function approvalKey(missionId: string, companyId: string, channel: string): string {
  return `${missionId}:${companyId}:${channel}`;
}

export function displayPhone(phone: string | null): string {
  return phone ?? "Téléphone non publié";
}

export function displaySite(website: string | null): string {
  if (!website) return "Aucun site publié dans les sources lues";
  try {
    return new URL(website).host;
  } catch {
    return website;
  }
}
