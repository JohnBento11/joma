-- Rode no SQL Editor. Pode rodar mais de uma vez.
create or replace function my_workspace() returns uuid
language plpgsql security definer set search_path=public as $$
declare ws uuid;
begin
  if auth.uid() is null then return null; end if;
  select workspace_id into ws from workspace_members where user_id=auth.uid() limit 1;
  if ws is null then
    select id into ws from workspaces order by created_at limit 1;
    if ws is null then
      insert into workspaces(name) values('JOMA') returning id into ws;
      insert into workspace_members(workspace_id,user_id,role) values(ws,auth.uid(),'admin');
    else
      insert into workspace_members(workspace_id,user_id,role) values(ws,auth.uid(),'member') on conflict do nothing;
    end if;
  end if;
  return ws;
end $$;
grant execute on function my_workspace() to authenticated;
