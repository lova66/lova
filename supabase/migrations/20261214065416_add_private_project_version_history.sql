create table if not exists public.lova_project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.lova_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version_no integer not null check (version_no > 0),
  project_name text not null,
  workspace_state jsonb not null,
  source_updated_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (project_id, version_no)
);

create index if not exists lova_project_versions_owner_project_created_idx
  on public.lova_project_versions(user_id, project_id, created_at desc);

alter table public.lova_project_versions enable row level security;
revoke all on table public.lova_project_versions from public, anon, authenticated;
grant select on table public.lova_project_versions to authenticated;

drop policy if exists lova_project_versions_select_own on public.lova_project_versions;
create policy lova_project_versions_select_own
  on public.lova_project_versions for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.capture_lova_project_version()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_version integer;
begin
  if old.workspace_state is not distinct from new.workspace_state then
    return new;
  end if;

  select coalesce(max(version_no), 0) + 1
    into v_version
    from public.lova_project_versions
    where project_id = old.id;

  insert into public.lova_project_versions (
    project_id, user_id, version_no, project_name,
    workspace_state, source_updated_at
  ) values (
    old.id, old.user_id, v_version, old.name,
    old.workspace_state, old.updated_at
  );

  delete from public.lova_project_versions
    where project_id = old.id
      and id not in (
        select id
        from public.lova_project_versions
        where project_id = old.id
        order by version_no desc
        limit 20
      );

  return new;
end;
$function$;

alter function public.capture_lova_project_version() set search_path = public, pg_temp;
revoke all on function public.capture_lova_project_version() from public, anon, authenticated;

drop trigger if exists lova_projects_capture_version on public.lova_projects;
create trigger lova_projects_capture_version
  before update of workspace_state on public.lova_projects
  for each row
  when (old.workspace_state is distinct from new.workspace_state)
  execute function public.capture_lova_project_version();

comment on table public.lova_project_versions is
  'Private per-user snapshots of previous project workspace states. Keeps the latest 20 versions per project; no collaboration or shared editing.';
