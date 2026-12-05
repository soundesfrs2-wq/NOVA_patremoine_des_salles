-- R13 — Patrimoine et occupation des salles : schéma base de données
-- Projet Supabase : bphrzsofnmiborzrgjlz

create table if not exists app_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

drop policy if exists "app_state_select_all" on app_state;
create policy "app_state_select_all" on app_state
  for select using (true);

drop policy if exists "app_state_insert_all" on app_state;
create policy "app_state_insert_all" on app_state
  for insert with check (true);

drop policy if exists "app_state_update_all" on app_state;
create policy "app_state_update_all" on app_state
  for update using (true);

-- Utilisateurs demo du module R13 (authentification locale / mock)
create table if not exists users (
  id text primary key,
  email text not null unique,
  password text not null,
  nom text not null,
  profil text not null,
  faculte text not null default 'T',
  departement text,
  created_at timestamptz not null default now()
);

alter table users enable row level security;

drop policy if exists "users_select_all" on users;
create policy "users_select_all" on users
  for select using (true);

drop policy if exists "users_insert_all" on users;
create policy "users_insert_all" on users
  for insert with check (true);

drop policy if exists "users_update_all" on users;
create policy "users_update_all" on users
  for update using (true);
