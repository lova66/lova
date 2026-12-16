create or replace function public.begin_lova_project_upload(
  p_project_id uuid,
  p_name text,
  p_size bigint,
  p_content_type text default null
)
returns table(out_object_id uuid, out_session_id uuid, out_storage_key text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_account uuid;
  v_folder uuid;
  v_storage_project uuid;
  v_project_name text;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select name into v_project_name
  from public.lova_projects
  where id = p_project_id and user_id = v_uid and status <> 'deleted';

  if v_project_name is null then
    raise exception 'project_not_found';
  end if;

  v_account := public.ensure_my_storage_account();

  select id into v_folder
  from public.storage_folders
  where account_id = v_account and system_key = 'my_files' and deleted_at is null
  limit 1;

  if v_folder is null then
    raise exception 'storage_folder_not_found';
  end if;

  select id into v_storage_project
  from public.storage_projects
  where account_id = v_account and external_ref = p_project_id::text
  limit 1;

  if v_storage_project is null then
    insert into public.storage_projects(account_id, name, external_ref)
    values (v_account, left(v_project_name, 120), p_project_id::text)
    returning id into v_storage_project;
  end if;

  return query
  select * from public.begin_upload(v_folder, p_name, p_size, p_content_type, v_storage_project);
end;
$$;

revoke all on function public.begin_lova_project_upload(uuid,text,bigint,text) from public, anon;
grant execute on function public.begin_lova_project_upload(uuid,text,bigint,text) to authenticated;

create or replace function public.cancel_lova_project_upload(p_object_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_account uuid;
  v_session public.storage_upload_sessions%rowtype;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select id into v_account
  from public.storage_accounts
  where user_id = v_uid
  for update;

  if v_account is null then raise exception 'no_storage_account'; end if;

  select * into v_session
  from public.storage_upload_sessions
  where object_id = p_object_id and account_id = v_account and status = 'open'
  for update;

  if not found then return false; end if;

  update public.storage_upload_sessions set status = 'failed' where id = v_session.id;
  update public.storage_accounts
  set reserved_bytes = greatest(0, reserved_bytes - v_session.reserved_bytes)
  where id = v_account;
  update public.storage_objects
  set status = 'rejected', updated_at = now()
  where id = p_object_id and account_id = v_account and status = 'pending';

  return true;
end;
$$;

revoke all on function public.cancel_lova_project_upload(uuid) from public, anon;
grant execute on function public.cancel_lova_project_upload(uuid) to authenticated;