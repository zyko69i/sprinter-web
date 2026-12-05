create table if not exists sprint_orders (
  id text primary key,
  trade text not null,
  city text not null,
  offer text not null,
  created_at timestamptz not null default now()
);

create table if not exists sprint_returns (
  id text primary key,
  order_id text not null,
  author text not null,
  title text not null,
  body text not null,
  source text,
  created_at timestamptz not null default now()
);
