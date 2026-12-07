-- OpenClaw Agent / Webmaster database tables
-- Stored locally on Parrot via PGlite file-backed data dir (.pglite-data/)

create table if not exists agent_state (
  id text primary key default 'singleton',
  role text not null default 'webmaster',
  status text not null default 'active',
  last_thought_at timestamptz,
  uptime_started_at timestamptz not null default now(),
  config jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists webmaster_config (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

create table if not exists automation_logs (
  id text primary key default gen_random_uuid(),
  run_id text not null,
  status text not null,
  timestamp timestamptz not null default now(),
  details jsonb not null default '{}'
);

create table if not exists agent_thoughts (
  id text primary key default gen_random_uuid(),
  type text not null check (type in ('decision','observation','action','reflection')),
  content text not null,
  timestamp timestamptz not null default now()
);

insert into agent_state (id, role, status, config)
values ('singleton', 'webmaster', 'active', '{"chef_d_orchestre": true, "auto_deploy": true, "tailscale_watch": true}')
on conflict (id) do nothing;

insert into webmaster_config (key, value, description)
values
  ('db_location', '"/home/moha/.openclaw/workspace/sprinter-web/.pglite-data"', 'Local PGlite data directory on Parrot'),
  ('db_backend', '"pglite"', 'Embedded Postgres WASM, file-backed'),
  ('webmaster_route', '"/nucleus"', 'Agent webmaster interface route'),
  ('auto_sync_interval', '900', 'Seconds between auto-sync checks (15 min)')
on conflict (key) do nothing;