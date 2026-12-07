-- Entreprises pour le formulaire de recherche croisée
-- Stocké localement sur Parrot via PGlite (.pglite-data/)

create table if not exists companies (
  id text primary key default gen_random_uuid(),
  siren text unique,
  name text,
  address text,
  postal_code text,
  city text,
  phone text,
  latitude double precision,
  longitude double precision,
  has_website boolean default false,
  website_url text,
  needs_web_service boolean default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_companies_siren on companies(siren);
create index if not exists idx_companies_city on companies(city);
create index if not exists idx_companies_needs_web on companies(needs_web_service);