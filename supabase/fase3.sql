-- JOMA Fase 3 (ambiente pessoal). Pode rodar mais de uma vez.
create table if not exists subjects(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  parent_id uuid references subjects on delete set null,
  name text not null, kind text not null default 'materia', description text,
  created_at timestamptz not null default now());
create table if not exists pages(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  subject_id uuid not null references subjects on delete cascade,
  title text not null default 'Sem título', content text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists books(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null, author text, total_pages int, current_page int not null default 0,
  status text not null default 'quero_ler' check (status in ('quero_ler','lendo','lido')),
  notes text, started_at date, finished_at date, created_at timestamptz not null default now());
create table if not exists notes(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  subject_id uuid references subjects on delete set null,
  body text not null default '', color text not null default 'stone', pinned boolean not null default false,
  tags text[] not null default '{}', x int not null default 16, y int not null default 16,
  w int not null default 260, h int not null default 220,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists pages_subject on pages(subject_id, updated_at desc);
create index if not exists notes_owner on notes(owner_id, pinned);
alter table subjects enable row level security; alter table pages enable row level security;
alter table books enable row level security; alter table notes enable row level security;
drop policy if exists own_subjects on subjects; create policy own_subjects on subjects for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_pages on pages; create policy own_pages on pages for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_books on books; create policy own_books on books for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_notes on notes; create policy own_notes on notes for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
grant select, insert, update, delete on subjects, pages, books, notes to authenticated;
