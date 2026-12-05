import { getSql } from "@/lib/db";
import type { ApprovalStatus, Mission, MissionRun, Workspace } from "./types";

function asIso(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return null;
}

function asObject<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}

export async function readWorkspace(): Promise<Workspace> {
  const sql = await getSql();
  const missions = await sql<{
    id: string;
    name: string;
    target: string;
    city: string;
    offer: string;
    playbook_id: string;
    frequency: "daily" | "weekly";
    created_at: unknown;
    last_run_at: unknown;
    next_run_at: unknown;
  }>`select id, name, target, city, offer, playbook_id, frequency, created_at, last_run_at, next_run_at
     from sprint_missions order by created_at desc`;
  const runs = await sql<{ mission_id: string; payload: unknown }>`select mission_id, payload from sprint_runs`;
  const approvals = await sql<{ key: string; status: ApprovalStatus }>`select key, status from sprint_approvals`;
  const edits = await sql<{ key: string; body: string }>`select key, body from sprint_edits`;
  const state = await sql<{ active_mission_id: string | null }>`select active_mission_id from sprint_state where id = 'default'`;

  const runMap: Record<string, MissionRun> = {};
  for (const row of runs) runMap[row.mission_id] = asObject<MissionRun>(row.payload);

  return {
    missions: missions.map((row) => ({
      id: row.id,
      name: row.name,
      target: row.target,
      city: row.city,
      offer: row.offer,
      playbookId: row.playbook_id,
      frequency: row.frequency,
      createdAt: asIso(row.created_at) ?? new Date(0).toISOString(),
      lastRunAt: asIso(row.last_run_at),
      nextRunAt: asIso(row.next_run_at),
    })),
    runs: runMap,
    activeMissionId: state[0]?.active_mission_id ?? missions[0]?.id ?? null,
    approvals: Object.fromEntries(approvals.map((row) => [row.key, row.status])),
    edits: Object.fromEntries(edits.map((row) => [row.key, row.body])),
  };
}

export async function saveMission(mission: Mission, run: MissionRun): Promise<void> {
  const sql = await getSql();
  await sql`insert into sprint_missions
    (id, name, target, city, offer, playbook_id, frequency, created_at, last_run_at, next_run_at)
    values (
      ${mission.id}, ${mission.name}, ${mission.target}, ${mission.city}, ${mission.offer},
      ${mission.playbookId}, ${mission.frequency}, ${mission.createdAt}, ${mission.lastRunAt}, ${mission.nextRunAt}
    )`;
  await sql`insert into sprint_runs (mission_id, payload) values (${mission.id}, ${JSON.stringify(run)}::jsonb)`;
  await sql`insert into sprint_state (id, active_mission_id) values ('default', ${mission.id})
    on conflict (id) do update set active_mission_id = excluded.active_mission_id`;
}

export async function replaceRun(missionId: string, run: MissionRun, lastRunAt: string, nextRunAt: string): Promise<void> {
  const sql = await getSql();
  await sql`update sprint_runs set payload = ${JSON.stringify(run)}::jsonb where mission_id = ${missionId}`;
  await sql`update sprint_missions set last_run_at = ${lastRunAt}, next_run_at = ${nextRunAt} where id = ${missionId}`;
}

export async function setActiveMission(id: string): Promise<void> {
  const sql = await getSql();
  await sql`insert into sprint_state (id, active_mission_id) values ('default', ${id})
    on conflict (id) do update set active_mission_id = excluded.active_mission_id`;
}

export async function setApproval(key: string, missionId: string, status: ApprovalStatus): Promise<void> {
  const sql = await getSql();
  await sql`insert into sprint_approvals (key, mission_id, status) values (${key}, ${missionId}, ${status})
    on conflict (key) do update set status = excluded.status, updated_at = now()`;
}

export async function setEdit(key: string, missionId: string, body: string): Promise<void> {
  const sql = await getSql();
  await sql`insert into sprint_edits (key, mission_id, body) values (${key}, ${missionId}, ${body})
    on conflict (key) do update set body = excluded.body, updated_at = now()`;
}

export async function saveExport(id: string, missionId: string, companyId: string, payload: unknown): Promise<void> {
  const sql = await getSql();
  await sql`insert into sprint_exports (id, mission_id, company_id, payload)
    values (${id}, ${missionId}, ${companyId}, ${JSON.stringify(payload)}::jsonb)`;
}
