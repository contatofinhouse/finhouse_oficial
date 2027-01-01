-- Migração do snapshot diário de leilões (Vercel Blob -> Supabase Postgres)
-- Execute no SQL Editor do projeto Supabase.

create table if not exists public.auction_snapshots (
  uf text primary key,
  version integer not null default 11,
  timestamp bigint not null,
  updated_at text not null,
  count integer not null default 0,
  lots jsonb not null default '[]'::jsonb,
  updated_at_ts timestamptz not null default now()
);

alter table public.auction_snapshots enable row level security;

-- Leitura pública: os lotes exibidos no site e no sitemap são dados públicos
drop policy if exists "auction_snapshots_public_read" on public.auction_snapshots;
create policy "auction_snapshots_public_read"
  on public.auction_snapshots
  for select
  using (true);

-- Escrita apenas via SUPABASE_SERVICE_ROLE_KEY (service_role ignora RLS)
