create table profiles(id uuid primary key references auth.users on delete cascade, display_name text, created_at timestamptz default now());
create table workspaces(id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz default now());
create table workspace_members(workspace_id uuid references workspaces on delete cascade, user_id uuid references auth.users on delete cascade, role text not null default 'member' check (role in ('admin','manager','member')), primary key(workspace_id,user_id));
create table tasks(id uuid primary key default gen_random_uuid(), scope text not null check (scope in ('corp','pessoal')), owner_id uuid not null references auth.users on delete cascade, workspace_id uuid references workspaces on delete cascade, title text not null, due_date date, priority text not null default 'media', status text not null default 'aberta' check (status in ('aberta','concluida')), done_at timestamptz, created_at timestamptz default now(), check (scope<>'corp' or workspace_id is not null));
create index on tasks(scope,owner_id,status,due_date);
alter table profiles enable row level security; alter table workspaces enable row level security; alter table workspace_members enable row level security; alter table tasks enable row level security;
create function is_member(ws uuid) returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from workspace_members where workspace_id=ws and user_id=auth.uid()) $$;
create policy p_sel on profiles for select to authenticated using (true);
create policy p_upd on profiles for update to authenticated using (id=auth.uid());
create policy w_sel on workspaces for select to authenticated using (is_member(id));
create policy m_sel on workspace_members for select to authenticated using (is_member(workspace_id));
create policy t_sel on tasks for select to authenticated using ((scope='pessoal' and owner_id=auth.uid()) or (scope='corp' and is_member(workspace_id)));
create policy t_ins on tasks for insert to authenticated with check (owner_id=auth.uid() and ((scope='pessoal') or (scope='corp' and is_member(workspace_id))));
create policy t_upd on tasks for update to authenticated using ((scope='pessoal' and owner_id=auth.uid()) or (scope='corp' and is_member(workspace_id)));
create policy t_del on tasks for delete to authenticated using ((scope='pessoal' and owner_id=auth.uid()) or (scope='corp' and is_member(workspace_id)));
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare ws uuid; r text:='member';
begin
  insert into profiles(id,display_name) values(new.id,split_part(new.email,'@',1));
  select id into ws from workspaces order by created_at limit 1;
  if ws is null then insert into workspaces(name) values('JOMA') returning id into ws; r:='admin'; end if;
  insert into workspace_members(workspace_id,user_id,role) values(ws,new.id,r);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
