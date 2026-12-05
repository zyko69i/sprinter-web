create table if not exists sprint_chat (
  id text primary key,
  brain text not null,
  role text not null,
  body text not null,
  created_at timestamptz not null default now()
);
