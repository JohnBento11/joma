-- Enterprise readiness. Apply after fase5.sql, in a reviewed staging project first.
begin;
-- Never auto-enroll new internet signups in the existing corporate tenant.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,display_name) values(new.id,split_part(new.email,'@',1)) on conflict(id) do nothing;
  return new;
end $$;
create or replace function public.my_workspace() returns uuid language sql stable security definer set search_path=public as $$
 select workspace_id from public.workspace_members where user_id=auth.uid() order by workspace_id limit 1
$$;
revoke all on function public.my_workspace() from public,anon;
grant execute on function public.my_workspace() to authenticated;
create or replace function public.is_workspace_manager(ws uuid) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.workspace_members where workspace_id=ws and user_id=auth.uid() and role in ('admin','manager'))
$$;
revoke all on function public.is_workspace_manager(uuid) from public,anon;
grant execute on function public.is_workspace_manager(uuid) to authenticated;
drop policy if exists p_sel on public.profiles;
create policy p_sel on public.profiles for select to authenticated using (id=auth.uid() or exists(select 1 from public.workspace_members m where m.user_id=profiles.id and public.is_member(m.workspace_id)));
-- Keep audit events independent of ticket deletion; do not log free-text sensitive content.
create table if not exists public.enterprise_audit (
 id bigint generated always as identity primary key, workspace_id uuid not null,
 actor_id uuid, entity text not null, entity_id uuid not null,
 operation text not null check(operation in ('INSERT','UPDATE','DELETE')),
 old_values jsonb, new_values jsonb, occurred_at timestamptz not null default clock_timestamp()
);
create index if not exists enterprise_audit_ws_date on public.enterprise_audit(workspace_id,occurred_at desc,id desc);
alter table public.enterprise_audit enable row level security;
revoke all on public.enterprise_audit from public,anon,authenticated;
grant select on public.enterprise_audit to authenticated;
drop policy if exists enterprise_audit_read on public.enterprise_audit;
create policy enterprise_audit_read on public.enterprise_audit for select to authenticated using(public.is_workspace_manager(workspace_id));
create or replace function public.enterprise_record_audit() returns trigger language plpgsql security definer set search_path=public as $$
declare before_row jsonb; after_row jsonb; ws uuid; entity uuid;
begin
 if tg_op<>'INSERT' then before_row=to_jsonb(old); end if;
 if tg_op<>'DELETE' then after_row=to_jsonb(new); end if;
 if tg_table_name='tasks' and coalesce(after_row->>'scope',before_row->>'scope')<>'corp' then return null; end if;
 ws=coalesce(after_row->>'workspace_id',before_row->>'workspace_id')::uuid;
 entity=coalesce(after_row->>'id',before_row->>'id')::uuid;
 if ws is null then return null; end if;
 if tg_op='UPDATE' and before_row->>'workspace_id' is distinct from after_row->>'workspace_id' then
  raise exception 'Workspace change is prohibited';
 end if;
 -- Retain only operational metadata; never copy descriptions, names or comments.
 if before_row is not null then select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into before_row from jsonb_each(before_row) where key in ('number','status','priority','due_date','scheduled_date','assignee_id','resolved_at','done_at','spent_minutes','urgent','needs_review','owner_id','ticket_id','manual_minutes','joma_minutes','validated_risk','prevented_delay'); end if;
 if after_row is not null then select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into after_row from jsonb_each(after_row) where key in ('number','status','priority','due_date','scheduled_date','assignee_id','resolved_at','done_at','spent_minutes','urgent','needs_review','owner_id','ticket_id','manual_minutes','joma_minutes','validated_risk','prevented_delay'); end if;
 insert into public.enterprise_audit(workspace_id,actor_id,entity,entity_id,operation,old_values,new_values) values(ws,auth.uid(),tg_table_name,entity,tg_op,before_row,after_row);
 return null;
end $$;
revoke all on function public.enterprise_record_audit() from public,anon,authenticated;
drop trigger if exists enterprise_audit_tickets on public.tickets;
create trigger enterprise_audit_tickets after insert or update or delete on public.tickets for each row execute function public.enterprise_record_audit();
drop trigger if exists enterprise_audit_tasks on public.tasks;
create trigger enterprise_audit_tasks after insert or update or delete on public.tasks for each row execute function public.enterprise_record_audit();
-- Protect tenant boundaries on update, including tasks moving from corp to personal.
create or replace function public.enterprise_guard_scope() returns trigger language plpgsql set search_path=public as $$
begin
 if new.workspace_id is distinct from old.workspace_id then raise exception 'Workspace change is prohibited'; end if;
 if tg_table_name='tasks' then
  if new.scope is distinct from old.scope or new.owner_id is distinct from old.owner_id then raise exception 'Scope/owner change is prohibited'; end if;
 end if;
 return new;
end $$;
drop trigger if exists enterprise_scope_tickets on public.tickets;
create trigger enterprise_scope_tickets before update on public.tickets for each row execute function public.enterprise_guard_scope();
drop trigger if exists enterprise_scope_tasks on public.tasks;
create trigger enterprise_scope_tasks before update on public.tasks for each row execute function public.enterprise_guard_scope();
create table if not exists public.enterprise_pilot(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,
 owner_id uuid not null default auth.uid(),created_at timestamptz not null default now(),
 manual_minutes int not null check(manual_minutes between 1 and 1440),
 joma_minutes int not null check(joma_minutes between 0 and 1440),
 validated_risk boolean not null default false,prevented_delay boolean not null default false,
 check(not prevented_delay or validated_risk)
);
alter table public.enterprise_pilot enable row level security;
revoke all on public.enterprise_pilot from public,anon,authenticated;
grant select,insert on public.enterprise_pilot to authenticated;
drop policy if exists pilot_read on public.enterprise_pilot;
create policy pilot_read on public.enterprise_pilot for select to authenticated using(public.is_workspace_manager(workspace_id));
drop policy if exists pilot_insert on public.enterprise_pilot;
create policy pilot_insert on public.enterprise_pilot for insert to authenticated with check(public.is_workspace_manager(workspace_id) and owner_id=auth.uid());
drop trigger if exists enterprise_audit_pilot on public.enterprise_pilot;
create trigger enterprise_audit_pilot after insert or update or delete on public.enterprise_pilot for each row execute function public.enterprise_record_audit();
-- Audit direct changes on child records without retaining comment/checklist text.
create or replace function public.enterprise_record_child_audit() returns trigger language plpgsql security definer set search_path=public as $$
declare b jsonb; a jsonb; ws uuid; tid uuid; entity uuid;
begin
 if tg_op<>'INSERT' then b=to_jsonb(old); end if;
 if tg_op<>'DELETE' then a=to_jsonb(new); end if;
 tid=coalesce(a->>'ticket_id',b->>'ticket_id')::uuid;
 entity=coalesce(a->>'id',b->>'id')::uuid;
 select workspace_id into ws from public.tickets where id=tid;
 if ws is null then return null; end if;
 if b is not null then b=jsonb_build_object('ticket_id',tid,'done',b->'done'); end if;
 if a is not null then a=jsonb_build_object('ticket_id',tid,'done',a->'done'); end if;
 insert into public.enterprise_audit(workspace_id,actor_id,entity,entity_id,operation,old_values,new_values) values(ws,auth.uid(),tg_table_name,entity,tg_op,b,a);
 return null;
end $$;
revoke all on function public.enterprise_record_child_audit() from public,anon,authenticated;
drop trigger if exists enterprise_audit_comments on public.ticket_comments;
create trigger enterprise_audit_comments after insert or update or delete on public.ticket_comments for each row execute function public.enterprise_record_child_audit();
drop trigger if exists enterprise_audit_checklist on public.ticket_checklist;
create trigger enterprise_audit_checklist after insert or update or delete on public.ticket_checklist for each row execute function public.enterprise_record_child_audit();
commit;
