-- One private workspace per person. Row Level Security is the authority; the app only relays requests.

create schema if not exists private;

-- Who may use this deployment. Add addresses by hand; they never belong in Git.
create table private.allowed_members (
  email text primary key check (email = lower(email))
);
alter table private.allowed_members enable row level security;
revoke all on private.allowed_members from public, anon, authenticated;

create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join private.allowed_members m on m.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  )
$$;
revoke all on function private.is_member() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member() to authenticated;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  -- Rises by one on every save, so a stale tab cannot overwrite newer work.
  revision bigint not null default 1,
  last_save_id uuid not null,
  details jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_records (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  collection text not null check (collection in (
    'profiles', 'items', 'handoffs', 'models', 'roles', 'servers', 'grants', 'factories',
    'runs', 'approvals', 'outputs', 'traces', 'notifications', 'emailPreviews'
  )),
  record_id text not null check (char_length(record_id) between 1 and 200),
  data jsonb not null check (data ->> 'id' = record_id),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, collection, record_id)
);

alter table public.workspaces enable row level security;
alter table public.workspace_records enable row level security;
revoke all on public.workspaces, public.workspace_records from public, anon, authenticated;
grant select, insert, update on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_records to authenticated;

create policy "Members read their workspace" on public.workspaces
  for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_member()));
create policy "Members create their workspace" on public.workspaces
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_member()));
create policy "Members update their workspace" on public.workspaces
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_member()))
  with check (owner_id = (select auth.uid()) and (select private.is_member()));

-- The subquery is itself filtered by the policies above.
create policy "Members manage records in their workspace" on public.workspace_records
  for all to authenticated
  using (workspace_id in (select id from public.workspaces))
  with check (workspace_id in (select id from public.workspaces));

create function public.load_workspace() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'member', private.is_member(),
    'workspace', (
      select jsonb_build_object(
        'revision', w.revision,
        'details', w.details,
        'records', coalesce((
          select jsonb_agg(jsonb_build_object('collection', r.collection, 'data', r.data)
            order by r.collection, r.record_id)
          from public.workspace_records r where r.workspace_id = w.id
        ), '[]'::jsonb)
      )
      from public.workspaces w where w.owner_id = (select auth.uid())
    )
  )
$$;

-- Applies one save completely or not at all, and returns the new revision.
-- PTxyz codes become that HTTP status in the Supabase data API.
create function public.save_workspace(
  p_revision bigint, p_save_id uuid, p_details jsonb, p_upserts jsonb, p_removes jsonb
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  v_workspace public.workspaces;
begin
  if not private.is_member() then
    raise exception 'This account is not a member.' using errcode = 'PT403';
  end if;

  if p_revision = 0 then
    insert into public.workspaces (last_save_id, details) values (p_save_id, p_details)
    on conflict (owner_id) do nothing
    returning * into v_workspace;
  else
    update public.workspaces
    set revision = revision + 1, last_save_id = p_save_id, details = p_details, updated_at = now()
    where owner_id = (select auth.uid()) and revision = p_revision
    returning * into v_workspace;
  end if;

  if v_workspace.id is null then
    -- The same save arriving twice means the first answer was lost, not that work collided.
    select * into v_workspace from public.workspaces
    where owner_id = (select auth.uid()) and last_save_id = p_save_id;
    if v_workspace.id is not null then
      return v_workspace.revision;
    end if;
    raise exception 'The workspace changed elsewhere.' using errcode = 'PT409';
  end if;

  delete from public.workspace_records r
  using jsonb_to_recordset(p_removes) as gone (collection text, id text)
  where r.workspace_id = v_workspace.id
    and r.collection = gone.collection and r.record_id = gone.id;

  insert into public.workspace_records (workspace_id, collection, record_id, data)
  select v_workspace.id, u.collection, u.data ->> 'id', u.data
  from jsonb_to_recordset(p_upserts) as u (collection text, data jsonb)
  on conflict (workspace_id, collection, record_id)
  do update set data = excluded.data, updated_at = now();

  return v_workspace.revision;
end
$$;

revoke all on function public.load_workspace() from public, anon;
revoke all on function public.save_workspace(bigint, uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.load_workspace() to authenticated;
grant execute on function public.save_workspace(bigint, uuid, jsonb, jsonb, jsonb) to authenticated;
