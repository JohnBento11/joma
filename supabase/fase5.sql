-- JOMA Fase 5 (automações, comentários, Spotify). Pode rodar mais de uma vez.
alter table tickets add column if not exists urgent boolean not null default false;
alter table tickets add column if not exists needs_review boolean not null default false;

create table if not exists automation_rules(
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces on delete cascade,
  created_by uuid references auth.users on delete set null,
  name text not null,
  trigger_kind text not null check (trigger_kind in ('ticket_due_within','ticket_stale','ticket_overdue')),
  trigger_value int,
  action_kind text not null check (action_kind in ('mark_urgent','mark_review','set_priority')),
  action_value text check (action_value is null or action_value in ('critica','alta','media','baixa')),
  active boolean not null default true,
  hits int not null default 0, last_run_at timestamptz,
  created_at timestamptz not null default now());
create table if not exists ticket_comments(
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets on delete cascade,
  user_id uuid references auth.users on delete set null,
  body text not null, created_at timestamptz not null default now());
create table if not exists user_settings(
  owner_id uuid primary key references auth.users on delete cascade,
  spotify_url text, updated_at timestamptz not null default now());

alter table automation_rules enable row level security;
alter table ticket_comments enable row level security;
alter table user_settings enable row level security;
drop policy if exists ar_all on automation_rules;
create policy ar_all on automation_rules for all to authenticated using (is_member(workspace_id)) with check (is_member(workspace_id));
drop policy if exists tc_sel on ticket_comments; drop policy if exists tc_ins on ticket_comments; drop policy if exists tc_del on ticket_comments;
create policy tc_sel on ticket_comments for select to authenticated using (ticket_ws_ok(ticket_id));
create policy tc_ins on ticket_comments for insert to authenticated with check (ticket_ws_ok(ticket_id) and user_id=auth.uid());
create policy tc_del on ticket_comments for delete to authenticated using (user_id=auth.uid());
drop policy if exists us_all on user_settings;
create policy us_all on user_settings for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
grant select, insert, update, delete on automation_rules to authenticated;
grant select, insert, delete on ticket_comments to authenticated;
grant select, insert, update, delete on user_settings to authenticated;

create or replace function tickets_before() returns trigger language plpgsql as $$
begin
  if (to_jsonb(new)-'urgent'-'needs_review'-'updated_at') is distinct from (to_jsonb(old)-'urgent'-'needs_review'-'updated_at') then
    new.updated_at = now();
  end if;
  if new.due_date is distinct from old.due_date then new.urgent = false; end if;
  if new.status = 'resolvido' and old.status <> 'resolvido' then new.resolved_at = now();
  elsif new.status <> 'resolvido' then new.resolved_at = null; end if;
  return new;
end $$;

create or replace function apply_rule(r automation_rules) returns int
language plpgsql security definer set search_path=public as $$
declare n int;
begin
  with cand as (
    select t.id from tickets t
    where t.workspace_id = r.workspace_id and t.status not in ('resolvido','cancelado')
      and case r.trigger_kind
        when 'ticket_due_within' then t.due_date is not null
          and ((t.due_date + 1)::timestamp at time zone 'America/Sao_Paulo') - now() <= make_interval(hours => coalesce(r.trigger_value,24))
        when 'ticket_stale' then t.updated_at < now() - make_interval(days => coalesce(r.trigger_value,3))
        when 'ticket_overdue' then t.due_date is not null and t.due_date < (now() at time zone 'America/Sao_Paulo')::date
        else false end
      and case r.action_kind
        when 'mark_urgent' then t.urgent = false
        when 'mark_review' then t.needs_review = false
        when 'set_priority' then t.priority <> coalesce(r.action_value,'alta')
        else false end
  ), upd as (
    update tickets t set
      urgent = case when r.action_kind='mark_urgent' then true else t.urgent end,
      needs_review = case when r.action_kind='mark_review' then true else t.needs_review end,
      priority = case when r.action_kind='set_priority' then coalesce(r.action_value,'alta') else t.priority end
    from cand where t.id = cand.id returning t.id
  ), ev as (
    insert into ticket_events(ticket_id,user_id,kind,detail) select id, null, 'automação', r.name from upd returning 1
  )
  select count(*) into n from upd;
  update automation_rules set hits = hits + n, last_run_at = now() where id = r.id;
  return n;
end $$;

create or replace function run_automations() returns int
language plpgsql security definer set search_path=public as $$
declare r automation_rules; total int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for r in select ar.* from automation_rules ar where ar.active
    and exists(select 1 from workspace_members m where m.workspace_id = ar.workspace_id and m.user_id = auth.uid())
  loop total := total + apply_rule(r); end loop;
  return total;
end $$;

create or replace function run_automations_all() returns int
language plpgsql security definer set search_path=public as $$
declare r automation_rules; total int := 0;
begin
  for r in select * from automation_rules where active loop total := total + apply_rule(r); end loop;
  return total;
end $$;

revoke all on function apply_rule(automation_rules) from public, anon, authenticated;
revoke all on function run_automations_all() from public, anon, authenticated;
revoke all on function run_automations() from public, anon;
grant execute on function run_automations() to authenticated;
