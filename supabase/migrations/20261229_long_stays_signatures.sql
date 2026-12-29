-- ============================================================================
-- finHouse Long Stays Manager - Assinatura Eletronica Propria (R$ 0/mes)
-- Base legal: MP nº 2.200-2/2001 (art. 10, § 2º) e Lei nº 14.063/2020
-- ============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.ls_signature_envelopes (
  id uuid primary key default gen_random_uuid(),
  organization_id text not null default 'org-jl',
  lease_id text,
  title text not null,
  contract_text text not null,
  contract_pdf_data_url text,
  contract_pdf_filename text,
  document_sha256 text not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  created_by_name text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.ls_signature_signers (
  id uuid primary key default gen_random_uuid(),
  envelope_id uuid not null references public.ls_signature_envelopes(id) on delete cascade,
  role text not null check (role in ('locatario', 'locador', 'fiador', 'testemunha')),
  name text not null,
  cpf text not null,
  email text not null,
  phone text,
  sign_token text unique not null,
  status text not null default 'pending' check (status in ('pending', 'signed')),
  otp_code_hash text,
  otp_expires_at timestamptz,
  otp_verified_at timestamptz,
  signature_type text check (signature_type in ('drawn', 'typed')),
  signature_image_data text,
  signed_ip text,
  signed_user_agent text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ls_signature_audit_logs (
  id uuid primary key default gen_random_uuid(),
  envelope_id uuid not null references public.ls_signature_envelopes(id) on delete cascade,
  signer_id uuid references public.ls_signature_signers(id) on delete set null,
  event_type text not null,
  actor_label text not null,
  ip_address text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.ls_signature_envelopes enable row level security;
alter table public.ls_signature_signers enable row level security;
alter table public.ls_signature_audit_logs enable row level security;
