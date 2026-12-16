-- Harden SECURITY DEFINER search paths and reject expired storage upload reservations.
alter function public.begin_lova_project_upload(uuid, text, bigint, text)
  set search_path = public, pg_temp;
alter function public.begin_upload(uuid, text, bigint, text, uuid)
  set search_path = public, pg_temp;
alter function public.cancel_lova_project_upload(uuid)
  set search_path = public, pg_temp;
alter function public.ensure_my_storage_account()
  set search_path = public, pg_temp;
alter function public.provision_storage_account(uuid)
  set search_path = public, pg_temp;
alter function public.is_lova_owner()
  set search_path = public, pg_temp;
alter function public.my_account_id()
  set search_path = public, pg_temp;
alter function public.complete_upload(uuid, text)
  set search_path = public, storage, pg_temp;

create or replace function public.complete_upload(p_object_id uuid, p_checksum text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, storage, pg_temp
as $function$
declare
  v_uid uuid := auth.uid();
  v_acc storage_accounts%rowtype;
  v_o storage_objects%rowtype;
  v_s storage_upload_sessions%rowtype;
  v_actual bigint;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select * into v_acc
  from storage_accounts
  where user_id = v_uid
  for update;

  if not found then raise exception 'no_storage_account'; end if;

  select * into v_o
  from storage_objects
  where id = p_object_id and account_id = v_acc.id
  for update;

  if not found then raise exception 'object_not_found'; end if;
  if v_o.status <> 'pending' then raise exception 'object_not_pending'; end if;

  select * into v_s
  from storage_upload_sessions
  where object_id = p_object_id and account_id = v_acc.id and status = 'open'
  for update;

  if not found then raise exception 'no_open_session'; end if;

  if v_s.expires_at is not null and v_s.expires_at <= now() then
    update storage_upload_sessions set status = 'failed' where id = v_s.id;
    update storage_accounts
      set reserved_bytes = greatest(0, reserved_bytes - v_s.reserved_bytes)
      where id = v_acc.id;
    update storage_objects
      set status = 'rejected', updated_at = now()
      where id = v_o.id and account_id = v_acc.id;
    insert into storage_audit_logs(actor, account_id, action, details)
      values (v_uid, v_acc.id, 'upload_rejected_expired',
        jsonb_build_object('object', v_o.id, 'session', v_s.id));
    return jsonb_build_object('ok', false, 'error', 'upload_session_expired');
  end if;

  select (metadata->>'size')::bigint
    into v_actual
    from storage.objects
    where bucket_id = 'lova-cloud' and name = v_o.storage_key;

  if v_actual is null then raise exception 'file_not_uploaded'; end if;

  if v_actual > v_s.reserved_bytes then
    update storage_objects set status = 'rejected', updated_at = now() where id = v_o.id;
    update storage_upload_sessions set status = 'failed' where id = v_s.id;
    update storage_accounts
      set reserved_bytes = greatest(0, reserved_bytes - v_s.reserved_bytes)
      where id = v_acc.id;
    insert into storage_audit_logs(actor, account_id, action, details)
      values (v_uid, v_acc.id, 'upload_rejected_size',
        jsonb_build_object('object', v_o.id, 'declared', v_s.reserved_bytes, 'actual', v_actual));
    return jsonb_build_object('ok', false, 'error', 'size_exceeds_reservation');
  end if;

  update storage_objects
    set status = 'active', size_bytes = v_actual, checksum_sha256 = p_checksum, updated_at = now()
    where id = v_o.id;
  update storage_upload_sessions set status = 'completed' where id = v_s.id;
  update storage_accounts
    set used_bytes = used_bytes + v_actual,
        reserved_bytes = greatest(0, reserved_bytes - v_s.reserved_bytes)
    where id = v_acc.id;
  insert into storage_usage_ledger(account_id, delta_bytes, reason, object_id)
    values (v_acc.id, v_actual, 'upload', v_o.id);

  return jsonb_build_object('ok', true, 'size', v_actual);
end
$function$;
