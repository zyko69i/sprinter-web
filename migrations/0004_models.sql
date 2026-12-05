create table if not exists sprint_models (
  id text primary key,
  label text not null,
  provider text not null,
  base_url text not null,
  model text not null,
  secret text not null,
  hint text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
