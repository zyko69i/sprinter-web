create table if not exists sprint_state (
  id text primary key,
  active_mission_id text
);

create table if not exists sprint_missions (
  id text primary key,
  name text not null,
  target text not null,
  city text not null,
  offer text not null,
  playbook_id text not null,
  frequency text not null,
  created_at timestamptz not null,
  last_run_at timestamptz,
  next_run_at timestamptz
);

create table if not exists sprint_runs (
  mission_id text primary key references sprint_missions (id) on delete cascade,
  payload jsonb not null
);

create table if not exists sprint_approvals (
  key text primary key,
  mission_id text not null,
  status text not null,
  updated_at timestamptz not null default now()
);

create table if not exists sprint_edits (
  key text primary key,
  mission_id text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

create table if not exists sprint_exports (
  id text primary key,
  mission_id text not null,
  company_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
