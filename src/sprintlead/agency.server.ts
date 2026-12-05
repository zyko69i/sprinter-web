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
    const id = agencyReportId(body && typeof body === "object" ? (body as { id?: unknown }).id : undefined);
    const report = parseAgencyReport(body, id);
    const sql = await getSql();
    const existing = await sql<{ id: string }>`select id from sprint_agency_reports where id = ${report.id}`;
    if (existing.length > 0) return Response.json({ ok: true, id: report.id, duplicate: true });
    await sql`insert into sprint_agency_reports
      (id, agent_id, kind, title, summary, status, sources, company)
      values (
        ${report.id}, ${report.agentId}, ${report.kind}, ${report.title}, ${report.summary}, ${report.status},
        ${JSON.stringify(report.sources)}::jsonb, ${report.company ? JSON.stringify(report.company) : null}::jsonb
      )`;
    return Response.json({ ok: true, id: report.id }, { status: 201 });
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
    kind: AgencyReport["kind"];
    title: string;
    summary: string;
    status: AgencyReport["status"];
    sources: unknown;
    company: unknown;
    received_at: unknown;
  }>`select id, agent_id, kind, title, summary, status, sources, company, received_at
     from sprint_agency_reports order by received_at desc limit 50`;
  return rows.map((row) => ({
    id: row.id,
    agentId: row.agent_id,
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    status: row.status,
    sources: asObject<AgencySource[]>(row.sources),
    company: row.company == null ? null : asObject<AgencyCompany>(row.company),
    receivedAt: row.received_at instanceof Date ? row.received_at.toISOString() : String(row.received_at),
  }));
}
