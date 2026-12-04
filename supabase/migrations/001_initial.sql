create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text unique not null,
  email text not null,
  display_name text,
  role text not null default 'charbonneur' check (role in ('charbonneur','admin')),
  birth_date date,
  country text,
  onboarding_status text not null default 'incomplete',
  zero_euro_mode boolean not null default false,
  consent_rgpd_at timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists questions (
  id text primary key,
  section text not null,
  label text not null,
  type text not null,
  sort_order integer not null,
  is_active boolean not null default true,
  show_if jsonb not null default '{}'::jsonb
);

create table if not exists question_options (
  id text primary key,
  question_id text not null references questions(id) on delete cascade,
  label text not null,
  value text not null,
  sort_order integer not null
);

create table if not exists user_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  question_id text not null references questions(id) on delete cascade,
  option_id text references question_options(id) on delete cascade,
  value_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique(user_id, question_id, option_id)
);

create table if not exists companies (id text primary key, name text not null, slug text unique not null);

create table if not exists campaigns (
  id text primary key,
  slug text unique not null,
  nom text not null,
  entreprise text not null,
  categorie text not null,
  accroche text,
  description text,
  gain_brut_eur numeric,
  gain_net_eur numeric,
  gain_parrain_eur numeric,
  mise_de_depart_eur numeric,
  mise_recuperable text,
  montant_recuperable_eur numeric,
  frais_eventuels_eur numeric default 0,
  depenses_requises_eur numeric default 0,
  delai_de_blocage_jours integer,
  delai_estime_jours_min integer,
  delai_estime_jours_max integer,
  delai_versement_jours_min integer,
  delai_versement_jours_max integer,
  duree_active_minutes integer,
  difficulte integer,
  score_facilite integer,
  appareils jsonb default '[]'::jsonb,
  pays_eligibles jsonb default '["BE"]'::jsonb,
  age_min integer default 18,
  foyer_exclu boolean default false,
  lien_affiliation text,
  code_parrainage text,
  logo_url text,
  statut_publication text not null default 'brouillon',
  date_debut timestamptz,
  date_fin timestamptz,
  motif_de_fin text,
  derniere_verification_offre timestamptz,
  version integer not null default 1,
  quota_parrain_max integer,
  quota_utilise integer not null default 0,
  fenetre_parrain text,
  fiabilite_donnees text,
  points_a_confirmer jsonb default '[]'::jsonb,
  sources jsonb default '[]'::jsonb,
  regles_programme_verifiees boolean default false,
  verified_conditions_at timestamptz,
  devise_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists campaign_scenarios (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references campaigns(id) on delete cascade,
  nom text,
  gain numeric,
  condition text,
  validite text,
  source jsonb
);

create table if not exists campaign_steps (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references campaigns(id) on delete cascade,
  sort_order integer not null,
  titre text not null,
  description text,
  astuce text,
  avertissement text,
  image_url text
);

create table if not exists eligibility_rules (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references campaigns(id) on delete cascade,
  question_id text references questions(id),
  option_id text references question_options(id),
  type text not null check (type in ('exclude','include','threshold')),
  operator text,
  value jsonb,
  logic text not null default 'AND'
);

create table if not exists campaign_reliability (
  campaign_id text primary key references campaigns(id) on delete cascade,
  withdrawal_tested boolean not null default false,
  tested_at timestamptz,
  amount_withdrawn text,
  withdrawal_threshold text,
  payment_methods jsonb default '[]'::jsonb,
  payout_delay_observed text,
  external_rating text,
  verification_status text not null default 'Non vérifié'
);

create table if not exists campaign_versions (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references campaigns(id) on delete cascade,
  snapshot_json jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists user_existing_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  company_id text not null references companies(id) on delete cascade,
  source text not null,
  created_at timestamptz not null default now(),
  unique(user_id, company_id)
);

create table if not exists user_goals (user_id uuid primary key references profiles(id) on delete cascade, target_amount numeric);

create table if not exists user_campaign_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  status text not null,
  current_step integer default 1,
  started_at timestamptz,
  expected_payout_date timestamptz,
  paid_at timestamptz,
  amount_received numeric,
  proof_url text,
  note text,
  hidden boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(user_id,campaign_id)
);

create table if not exists locked_funds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  campaign_id text references campaigns(id) on delete set null,
  amount numeric not null,
  release_date date,
  released boolean not null default false
);

create table if not exists plan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  phase text,
  sort_order integer,
  score numeric,
  hidden boolean not null default false,
  unique(user_id,campaign_id)
);

create table if not exists clicks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text,
  message text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists app_settings (
  key text primary key,
  value_json jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  target text,
  details_json jsonb,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table questions enable row level security;
alter table question_options enable row level security;
alter table user_answers enable row level security;
alter table companies enable row level security;
alter table campaigns enable row level security;
alter table campaign_scenarios enable row level security;
alter table campaign_steps enable row level security;
alter table eligibility_rules enable row level security;
alter table campaign_reliability enable row level security;
alter table campaign_versions enable row level security;
alter table user_existing_accounts enable row level security;
alter table user_goals enable row level security;
alter table user_campaign_status enable row level security;
alter table locked_funds enable row level security;
alter table plan_items enable row level security;
alter table clicks enable row level security;
alter table notifications enable row level security;
alter table app_settings enable row level security;
alter table audit_log enable row level security;
