create or replace function public.enforce_lova_project_limit()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_limit integer;
  v_count integer;
  v_user_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if new.user_id <> auth.uid() and not public.is_lova_owner() then
    raise exception 'project_owner_mismatch';
  end if;

  if tg_op = 'UPDATE' then
    if old.status <> 'deleted' or new.status = 'deleted' then
      return new;
    end if;
  end if;

  v_user_id := new.user_id;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select q.max_projects
    into v_limit
  from public.storage_accounts a
  join public.storage_quotas q on q.plan = a.plan
  where a.user_id = v_user_id;

  if v_limit is null then
    v_limit := 2;
  end if;

  select count(*)::integer
    into v_count
  from public.lova_projects p
  where p.user_id = v_user_id
    and p.status <> 'deleted';

  if v_count >= v_limit then
    raise exception 'project_limit_reached';
  end if;

  return new;
end;
$$;

drop trigger if exists lova_projects_enforce_limit on public.lova_projects;
create trigger lova_projects_enforce_limit
before insert or update of status on public.lova_projects
for each row execute function public.enforce_lova_project_limit();
