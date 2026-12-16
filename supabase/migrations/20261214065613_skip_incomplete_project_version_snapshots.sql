create or replace function public.capture_lova_project_version()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_version integer;
begin
  if old.workspace_state is not distinct from new.workspace_state then return new; end if;
  -- The first upload creates a temporary pending row before the full project is written.
  -- Never preserve that incomplete placeholder as a restorable version.
  if coalesce(old.workspace_state->>'pending','false')='true'
     or (old.workspace_state->>'version'='2' and not (old.workspace_state ? 'project')) then
    return new;
  end if;

  select coalesce(max(version_no),0)+1 into v_version
    from public.lova_project_versions where project_id=old.id;
  insert into public.lova_project_versions (
    project_id,user_id,version_no,project_name,workspace_state,source_updated_at
  ) values (old.id,old.user_id,v_version,old.name,old.workspace_state,old.updated_at);
  delete from public.lova_project_versions
    where project_id=old.id and id not in (
      select id from public.lova_project_versions
      where project_id=old.id order by version_no desc limit 20
    );
  return new;
end;
$function$;
alter function public.capture_lova_project_version() set search_path = public, pg_temp;
revoke all on function public.capture_lova_project_version() from public, anon, authenticated;