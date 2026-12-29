-- ============================================================================
-- finHouse Long Stays Manager - Arquitetura Multi-Tenant (SaaS Imobiliario)
-- Parceiro Inicial: JL Gestao Imobiliaria (Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Organizacoes (Imobiliarias Parceiras / Tenants)
create table if not exists public.ls_organizations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  legal_name text not null,
  cnpj text,
  creci text,
  email text,
  phone text,
  logo_url text,
  default_admin_fee_pct numeric(5,2) not null default 10.00,
  late_fine_pct numeric(5,2) not null default 10.00,
  monthly_interest_pct numeric(5,2) not null default 1.00,
  asaas_wallet_id text,
  plan_tier text not null default 'partner_founder',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Membros da Organizacao (Multi-Tenant RBAC)
create table if not exists public.ls_organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  user_email text not null,
  role text not null default 'admin',
  created_at timestamptz not null default now(),
  unique(organization_id, user_email)
);

-- 3. Proprietarios e SPEs (Subcontas para Split de Repasse Asaas)
create table if not exists public.ls_owners (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  name text not null,
  person_type text not null check (person_type in ('PF', 'PJ')),
  document text not null,
  email text,
  phone text,
  pix_key text,
  bank_info text,
  admin_fee_pct numeric(5,2) not null default 10.00,
  asaas_account_id text,
  asaas_wallet_id text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Imoveis Captados para Long Stay
create table if not exists public.ls_properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  owner_id uuid references public.ls_owners(id) on delete set null,
  title text not null,
  property_type text not null default 'Apartamento',
  address text not null,
  complement text,
  neighborhood text not null,
  city text not null default 'São Paulo',
  state text not null default 'SP',
  cep text,
  area_m2 numeric(10,2),
  bedrooms int default 1,
  parking_spots int default 0,
  target_rent numeric(12,2) not null default 0,
  condominium_amount numeric(12,2) not null default 0,
  iptu_amount numeric(12,2) not null default 0,
  occupancy_status text not null default 'occupied',
  created_at timestamptz not null default now()
);

-- 5. Analises de Ficha e Antecedentes (BigDataCorp + Assertiva/Quod - 13 Paginas)
create table if not exists public.ls_credit_analyses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  property_id uuid references public.ls_properties(id) on delete set null,
  verification_code uuid not null default gen_random_uuid(),
  cpf text not null,
  candidate_name text not null,
  declared_income numeric(12,2),
  target_rent numeric(12,2),
  score int not null,
  score_band text not null,
  risk_label text not null,
  decision_status text not null default 'pending_review',
  provider_mode text not null default 'homologation',
  report_payload jsonb not null,
  issued_by text not null,
  created_at timestamptz not null default now()
);

-- 6. Contratos de Locacao (Leases)
create table if not exists public.ls_leases (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  property_id uuid references public.ls_properties(id) on delete set null,
  owner_id uuid references public.ls_owners(id) on delete set null,
  credit_analysis_id uuid references public.ls_credit_analyses(id) on delete set null,
  tenant_name text not null,
  tenant_cpf text not null,
  tenant_email text,
  tenant_phone text,
  property_address text not null,
  rent_amount numeric(12,2) not null,
  condominium_amount numeric(12,2) not null default 0,
  iptu_amount numeric(12,2) not null default 0,
  fire_insurance_amount numeric(12,2) not null default 0,
  admin_fee_pct numeric(5,2) not null default 10.00,
  due_day int not null default 10,
  readjustment_index text not null default 'IPCA',
  start_date date not null,
  end_date date not null,
  next_readjustment_date date not null,
  guarantee_type text not null default 'Seguro Fiança',
  guarantee_details text,
  fire_insurance_policy text,
  fire_insurance_expires_at date,
  billing_status text not null default 'em_dia',
  contract_notes text,
  zapsign_doc_token text,
  zapsign_sign_url text,
  signature_status text not null default 'signed',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Cobrancas Mensais (Asaas Boleto Hibrido + PIX + Split)
create table if not exists public.ls_charges (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  lease_id uuid not null references public.ls_leases(id) on delete cascade,
  competence text not null,
  due_date date not null,
  rent_amount numeric(12,2) not null,
  condominium_amount numeric(12,2) not null default 0,
  iptu_amount numeric(12,2) not null default 0,
  extra_amount numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  fine_interest_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null,
  status text not null default 'pending',
  payment_method text default 'BOLETO_PIX',
  asaas_payment_id text,
  invoice_url text,
  pix_copy_paste text,
  paid_at timestamptz,
  serasa_negativated boolean not null default false,
  notary_protested boolean not null default false,
  protest_protocol text,
  created_at timestamptz not null default now()
);

-- 8. Repasses aos Proprietarios / SPEs
create table if not exists public.ls_payouts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  charge_id uuid references public.ls_charges(id) on delete set null,
  lease_id uuid references public.ls_leases(id) on delete set null,
  owner_id uuid references public.ls_owners(id) on delete set null,
  competence text not null,
  gross_amount numeric(12,2) not null,
  admin_fee_amount numeric(12,2) not null,
  retained_expenses numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null,
  status text not null default 'scheduled',
  asaas_transfer_id text,
  scheduled_date date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- 9. Antecipacoes de Aluguel
create table if not exists public.ls_anticipations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.ls_organizations(id) on delete cascade,
  lease_id uuid not null references public.ls_leases(id) on delete cascade,
  owner_name text not null,
  months_requested int not null,
  gross_total numeric(12,2) not null,
  monthly_discount_pct numeric(5,2) not null default 1.79,
  net_payout numeric(12,2) not null,
  status text not null default 'under_review',
  created_at timestamptz not null default now()
);

-- RLS Policies basicas por organizacao
alter table public.ls_organizations enable row level security;
alter table public.ls_organization_members enable row level security;
alter table public.ls_owners enable row level security;
alter table public.ls_properties enable row level security;
alter table public.ls_credit_analyses enable row level security;
alter table public.ls_leases enable row level security;
alter table public.ls_charges enable row level security;
alter table public.ls_payouts enable row level security;
alter table public.ls_anticipations enable row level security;

-- Seed Inicial: JL Gestao Imobiliaria
insert into public.ls_organizations (
  slug,
  name,
  legal_name,
  cnpj,
  creci,
  email,
  phone,
  default_admin_fee_pct,
  plan_tier
) values (
  'jl-gestao',
  'JL Gestão Imobiliária',
  'Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda',
  '48.912.340/0001-82',
  'CRECI-SP 42.810-J',
  'phfmarcondes@gmail.com',
  '(11) 95584-2951',
  10.00,
  'partner_founder'
) on conflict (slug) do nothing;
