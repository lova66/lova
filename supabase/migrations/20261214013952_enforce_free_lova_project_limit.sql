
update public.storage_quotas set max_projects=2, updated_at=now() where plan='free';

create or replace function public.enforce_lova_project_limit()
returns trigger
language plpgsql
security invoker
set search_path = 'public'
as $function$
declare
  v_limit integer;
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if new.user_id <> auth.uid() and not public.is_lova_owner() then
    raise exception 'project_owner_mismatch';
  end if;
  select q.max_projects into v_limit
  from public.storage_accounts a
  join public.storage_quotas q on q.plan = a.plan
  where a.user_id = new.user_id;
  if v_limit is not null then
    select count(*) into v_count
    from public.lova_projects p
    where p.user_id = new.user_id and p.status <> 'deleted';
    if v_count >= v_limit then
      raise exception 'project_limit_reached';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists lova_projects_enforce_limit on public.lova_projects;
create trigger lova_projects_enforce_limit
before insert on public.lova_projects
for each row execute function public.enforce_lova_project_limit();
