import { timingSafeEqual } from "node:crypto";
import { getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { agencyReportId, parseAgencyReport, type AgencyCompany, type AgencyReport, type AgencySource } from "./agency-report";

const MAX_BODY = 20_000;

function sameSecret(given: string, expected: string): boolean {
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function intakeArmed(): boolean {
  return Boolean(env("AGENCY_INTAKE_SECRET"));
}

function bearer(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  return match?.[1] ?? "";
}

function asObject<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}

export async function saveAgencyReports(input: unknown[]): Promise<{ saved: number; agentIds: string[] }> {
  if (!Array.isArray(input) || input.length === 0 || input.length > 12) {
    throw new Error("Le lot de rapports doit contenir entre 1 et 12 rapports.");
  }
  const sql = await getSql();
  let saved = 0;
  const agentIds = new Set<string>();
  for (const raw of input) {
    const id = agencyReportId(raw && typeof raw === "object" ? (raw as { id?: unknown }).id : undefined);
    const report = parseAgencyReport(raw, id);
    agentIds.add(report.agentId);
    const existing = await sql<{ id: string }>`select id from sprint_agency_reports where id = ${report.id}`;
    if (existing.length > 0) continue;
    await sql`insert into sprint_agency_reports
      (id, agent_id, source_agent_id, kind, title, summary, status, sources, company)
      values (
        ${report.id}, ${report.agentId}, ${report.sourceAgentId ?? null}, ${report.kind}, ${report.title}, ${report.summary}, ${report.status},
        ${JSON.stringify(report.sources)}::jsonb, ${report.company ? JSON.stringify(report.company) : null}::jsonb
      )`;
    saved += 1;
  }
  return { saved, agentIds: [...agentIds] };
}

export async function receiveAgencyReport(request: Request): Promise<Response> {
  const secret = env("AGENCY_INTAKE_SECRET");
  if (!secret) {
    return Response.json(
      { ok: false, error: "Réception non armée. Le secret d'hébergement manque." },
      { status: 503 },
    );
  }
  if (!sameSecret(bearer(request), secret)) {
    return Response.json({ ok: false, error: "Secret refusé." }, { status: 401 });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY) {
    return Response.json({ ok: false, error: "Envoi trop volumineux." }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, error: "JSON invalide." }, { status: 400 });
  }
  try {
    const record = body && typeof body === "object" ? body as Record<string, unknown> : {};
    const id = agencyReportId(record.id);
    const result = await saveAgencyReports([{ ...record, id }]);
    return Response.json({ ok: true, id, duplicate: result.saved === 0 }, { status: result.saved ? 201 : 200 });
  } catch (reason) {
    const message = reason instanceof Error ? reason.message : "Envoi refusé.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function listReports(): Promise<AgencyReport[]> {
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    agent_id: string;
    source_agent_id: string | null;
    kind: AgencyReport["kind"];
    title: string;
    summary: string;
    status: AgencyReport["status"];
    sources: unknown;
    company: unknown;
    received_at: unknown;
  }>`select id, agent_id, source_agent_id, kind, title, summary, status, sources, company, received_at
     from sprint_agency_reports order by received_at desc limit 50`;
  return rows.map((row) => ({
    id: row.id,
    agentId: row.agent_id,
    ...(row.source_agent_id ? { sourceAgentId: row.source_agent_id } : {}),
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    status: row.status,
    sources: asObject<AgencySource[]>(row.sources),
    company: row.company == null ? null : asObject<AgencyCompany>(row.company),
    receivedAt: row.received_at instanceof Date ? row.received_at.toISOString() : String(row.received_at),
  }));
}
