create or replace function public.get_lova_owner_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_users bigint;
  v_projects bigint;
  v_sessions bigint;
  v_storage_accounts bigint;
  v_used_bytes bigint;
  v_reserved_bytes bigint;
  v_db_bytes bigint;
  v_created_30d bigint;
  v_active_30d bigint;
  v_plans jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from public.lova_owners o where o.user_id = auth.uid()
  ) then
    raise exception 'owner_only';
  end if;

  select count(*) into v_users from auth.users;
  select count(*) into v_projects from public.lova_projects where status <> 'deleted';
  select count(*) into v_sessions from public.lova_runtime_sessions;
  select count(*) into v_storage_accounts from public.storage_accounts;
  select coalesce(sum(used_bytes),0), coalesce(sum(reserved_bytes),0)
    into v_used_bytes, v_reserved_bytes
    from public.storage_accounts;
  select pg_database_size(current_database()) into v_db_bytes;
  select count(*) into v_created_30d from auth.users where created_at >= now() - interval '30 days';
  select count(*) into v_active_30d from auth.users where last_sign_in_at >= now() - interval '30 days';
  select coalesce(jsonb_object_agg(plan, total), '{}'::jsonb) into v_plans
    from (
      select coalesce(plan,'free') as plan, count(*) as total
      from public.storage_accounts group by coalesce(plan,'free')
    ) p;

  return jsonb_build_object(
    'registered_users', v_users,
    'new_users_30d', v_created_30d,
    'active_users_30d', v_active_30d,
    'cloud_projects', v_projects,
    'runtime_sessions', v_sessions,
    'storage_accounts', v_storage_accounts,
    'storage_used_bytes', v_used_bytes,
    'storage_reserved_bytes', v_reserved_bytes,
    'database_bytes', v_db_bytes,
    'accounts_by_plan', v_plans,
    'generated_at', now()
  );
end;
$$;

revoke all on function public.get_lova_owner_dashboard() from public, anon;
grant execute on function public.get_lova_owner_dashboard() to authenticated;
