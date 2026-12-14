-- Agent execution tables for multi-agent orchestration
-- Each agent works independently and writes results to local PGlite on Parrot

create table if not exists agent_executions (
  id text primary key default gen_random_uuid(),
  agent_name text not null,
  agent_type text not null check (agent_type in ('siren_search', 'web_check', 'geolocation', 'web_need_detection', 'tailscale_monitor')),
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  summary text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists agent_results (
  id text primary key default gen_random_uuid(),
  execution_id text not null references agent_executions(id) on delete cascade,
  agent_name text not null,
  result_type text not null,
  result_data jsonb not null default '{}',
  confidence text check (confidence in ('high', 'medium', 'low')),
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_executions_agent_type on agent_executions(agent_type);
create index if not exists idx_agent_executions_status on agent_executions(status);
create index if not exists idx_agent_results_execution_id on agent_results(execution_id);
create index if not exists idx_agent_results_agent_name on agent_results(agent_name);

-- Seed initial agent definitions
insert into agent_executions (agent_name, agent_type, status, summary, details)
values
  ('Agent Recherche SIREN', 'siren_search', 'pending', 'En attente de déclenchement', '{"description": "Recherche entreprises par SIREN, adresse, téléphone ou ville"}'),
  ('Agent Vérification Web', 'web_check', 'pending', 'En attente de déclenchement', '{"description": "Vérifie si chaque entreprise a un site web"}'),
  ('Agent Géolocalisation', 'geolocation', 'pending', 'En attente de déclenchement', '{"description": "Géolocalise les adresses des entreprises"}'),
  ('Agent Détection Besoin Web', 'web_need_detection', 'pending', 'En attente de déclenchement', '{"description": "Détecte les entreprises qui ont besoin d\'un service web"}'),
  ('Agent Surveillance Tailscale', 'tailscale_monitor', 'pending', 'En attente de déclenchement', '{"description": "Surveille l\'état des appareils Tailscale"}')
on conflict do nothing;