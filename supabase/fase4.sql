-- JOMA Fase 4 (foco, metas, hábitos, calendário). Pode rodar mais de uma vez.
create table if not exists goals(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null, description text,
  category text not null default 'pessoal' check (category in ('trabalho','estudos','pessoal')),
  due_date date,
  status text not null default 'ativa' check (status in ('ativa','concluida','cancelada')),
  created_at timestamptz not null default now(), completed_at timestamptz);
create table if not exists goal_steps(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  goal_id uuid not null references goals on delete cascade,
  text text not null, done boolean not null default false, position int not null default 0,
  created_at timestamptz not null default now());
create table if not exists focus_sessions(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  kind text not null default 'estudo' check (kind in ('estudo','trabalho','pessoal')),
  activity text, goal_text text, planned_min int,
  mode text not null default 'pomodoro' check (mode in ('pomodoro','continuo','custom')),
  subject_id uuid references subjects on delete set null,
  goal_id uuid references goals on delete set null,
  started_at timestamptz not null default now(), ended_at timestamptz,
  seconds int not null default 0, completed boolean not null default false);
create table if not exists habits(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null, target_per_week int not null default 7 check (target_per_week between 1 and 7),
  archived boolean not null default false, created_at timestamptz not null default now());
create table if not exists habit_logs(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  habit_id uuid not null references habits on delete cascade,
  day date not null, unique(habit_id, day));
create table if not exists events(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null, kind text not null default 'compromisso',
  starts_at timestamptz not null, ends_at timestamptz not null, notes text,
  created_at timestamptz not null default now(), check (ends_at > starts_at));
create index if not exists focus_owner on focus_sessions(owner_id, started_at desc);
create index if not exists events_owner on events(owner_id, starts_at);
create index if not exists logs_habit on habit_logs(habit_id, day);
alter table goals enable row level security; alter table goal_steps enable row level security;
alter table focus_sessions enable row level security; alter table habits enable row level security;
alter table habit_logs enable row level security; alter table events enable row level security;
drop policy if exists own_goals on goals; create policy own_goals on goals for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_steps on goal_steps; create policy own_steps on goal_steps for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_focus on focus_sessions; create policy own_focus on focus_sessions for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_habits on habits; create policy own_habits on habits for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_logs on habit_logs; create policy own_logs on habit_logs for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists own_events on events; create policy own_events on events for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
grant select, insert, update, delete on goals, goal_steps, focus_sessions, habits, habit_logs, events to authenticated;
