create table tickets(
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  workspace_id uuid not null references workspaces on delete cascade,
  created_by uuid references auth.users on delete set null,
  title text not null, description text, requester_name text, department text, equipment text, category text,
  assignee_id uuid references auth.users on delete set null,
  opened_at timestamptz not null default now(), due_date date, scheduled_date date,
  priority text not null default 'media' check (priority in ('critica','alta','media','baixa')),
  status text not null default 'novo' check (status in ('novo','pendente','em_andamento','aguardando_usuario','aguardando_terceiro','resolvido','cancelado')),
  notes text, attention text, impact text, dependencies text, next_action text,
  est_minutes int, spent_minutes int, resolved_at timestamptz, updated_at timestamptz not null default now());
create index on tickets(workspace_id,status,due_date);
create table ticket_events(id uuid primary key default gen_random_uuid(), ticket_id uuid not null references tickets on delete cascade, user_id uuid, kind text not null, detail text, created_at timestamptz not null default now());
create table ticket_checklist(id uuid primary key default gen_random_uuid(), ticket_id uuid not null references tickets on delete cascade, text text not null, done boolean not null default false, created_at timestamptz not null default now());
alter table tasks add column ticket_id uuid references tickets on delete set null, add column assignee_id uuid references auth.users on delete set null, add column description text;
alter table tickets enable row level security; alter table ticket_events enable row level security; alter table ticket_checklist enable row level security;
create function ticket_ws_ok(tid uuid) returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from tickets t where t.id=tid and is_member(t.workspace_id)) $$;
create policy tk_sel on tickets for select to authenticated using (is_member(workspace_id));
create policy tk_ins on tickets for insert to authenticated with check (is_member(workspace_id) and created_by=auth.uid());
create policy tk_upd on tickets for update to authenticated using (is_member(workspace_id));
create policy tk_del on tickets for delete to authenticated using (is_member(workspace_id));
create policy ev_sel on ticket_events for select to authenticated using (ticket_ws_ok(ticket_id));
create policy ck_sel on ticket_checklist for select to authenticated using (ticket_ws_ok(ticket_id));
create policy ck_ins on ticket_checklist for insert to authenticated with check (ticket_ws_ok(ticket_id));
create policy ck_upd on ticket_checklist for update to authenticated using (ticket_ws_ok(ticket_id));
create policy ck_del on ticket_checklist for delete to authenticated using (ticket_ws_ok(ticket_id));
create function tickets_before() returns trigger language plpgsql as $$
begin
  new.updated_at=now();
  if new.status='resolvido' and old.status<>'resolvido' then new.resolved_at=now();
  elsif new.status<>'resolvido' then new.resolved_at=null; end if;
  return new;
end $$;
create trigger tk_before before update on tickets for each row execute function tickets_before();
create function tickets_after() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'criado','Chamado aberto');
  else
    if new.status<>old.status then insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'status',old.status||' → '||new.status); end if;
    if new.priority<>old.priority then insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'prioridade',old.priority||' → '||new.priority); end if;
    if new.due_date is distinct from old.due_date then insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'prazo',coalesce(old.due_date::text,'sem prazo')||' → '||coalesce(new.due_date::text,'sem prazo')); end if;
    if new.assignee_id is distinct from old.assignee_id then insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'responsável',coalesce((select display_name from profiles where id=old.assignee_id),'ninguém')||' → '||coalesce((select display_name from profiles where id=new.assignee_id),'ninguém')); end if;
    if new.next_action is distinct from old.next_action then insert into ticket_events(ticket_id,user_id,kind,detail) values(new.id,auth.uid(),'próxima ação',coalesce(new.next_action,'removida')); end if;
  end if;
  return new;
end $$;
create trigger tk_after after insert or update on tickets for each row execute function tickets_after();
