create table if not exists sprint_agency_reports (
  id text primary key,
  agent_id text not null,
  kind text not null,
  title text not null,
  summary text not null,
  status text not null,
  sources jsonb not null,
  company jsonb,
  received_at timestamptz not null default now()
);
