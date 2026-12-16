create function public.provision_storage_account(p_user uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare v_acc uuid;
begin
  insert into storage_accounts (user_id) values (p_user) on conflict (user_id) do nothing;
  select id into v_acc from storage_accounts where user_id = p_user;
  insert into storage_folders (account_id, name, system_key)
  select v_acc, f.n, f.k from (values
    ('ملفاتي','my_files'),('مستنداتي','documents'),('صوري وتصاميمي','images_designs'),
    ('الفيديو والصوت','media'),('مشاريعي','projects'),('مواقع الويب','websites'),
    ('التطبيقات والبرمجيات','apps'),('الأكواد البرمجية','code'),('قواعد بيانات مشاريعي','project_dbs'),
    ('ملفات الذكاء الاصطناعي','ai_files'),('نتائج الذكاء الاصطناعي','ai_outputs'),('الأرشيفات','archives'),
    ('النسخ والإصدارات','versions'),('الملفات المشتركة','shared'),('سلة المحذوفات','trash')
  ) as f(n, k)
  on conflict (account_id, system_key) where system_key is not null do nothing;
  return v_acc;
end $$;

create function public.on_auth_user_created_storage() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.provision_storage_account(new.id); return new; end $$;

create trigger trg_storage_provision after insert on auth.users for each row execute function public.on_auth_user_created_storage();

create function public.ensure_my_storage_account() returns uuid language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return public.provision_storage_account(auth.uid());
end $$;

create function public.begin_upload(p_folder_id uuid, p_name text, p_size bigint, p_content_type text default null, p_project_id uuid default null)
returns table(out_object_id uuid, out_session_id uuid, out_storage_key text)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_acc storage_accounts%rowtype; v_cap storage_capacity_settings%rowtype;
  v_quota bigint; v_max bigint; v_total bigint; v_obj uuid := gen_random_uuid(); v_ver uuid := gen_random_uuid();
  v_key text; v_ses uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_size is null or p_size <= 0 then raise exception 'invalid_size'; end if;
  select * into v_cap from storage_capacity_settings where id = 1 for update;
  select * into v_acc from storage_accounts where user_id = v_uid for update;
  if not found then raise exception 'no_storage_account'; end if;
  if v_acc.status <> 'active' then raise exception 'account_suspended'; end if;
  if not exists (select 1 from storage_folders where id = p_folder_id and account_id = v_acc.id and deleted_at is null) then raise exception 'folder_not_found'; end if;
  if p_project_id is not null and not exists (select 1 from storage_projects where id = p_project_id and account_id = v_acc.id) then raise exception 'project_not_found'; end if;
  select coalesce(v_acc.quota_override_bytes, q.quota_bytes), q.max_file_bytes into v_quota, v_max from storage_quotas q where q.plan = v_acc.plan;
  if v_max is not null and p_size > v_max then raise exception 'file_too_large'; end if;
  if v_acc.used_bytes + v_acc.reserved_bytes + p_size > v_quota then raise exception 'user_quota_exceeded'; end if;
  select coalesce(sum(used_bytes + reserved_bytes), 0) into v_total from storage_accounts;
  if v_total + p_size > (v_cap.base_bytes + v_cap.extra_bytes - v_cap.backup_reserved_bytes) then raise exception 'platform_capacity_exceeded'; end if;
  v_key := 'tenant/lova/user/' || v_uid || '/project/' || coalesce(p_project_id::text, 'none') || '/object/' || v_obj || '/version/' || v_ver;
  insert into storage_objects (id, account_id, folder_id, project_id, name, ext, content_type, size_bytes, storage_key)
  values (v_obj, v_acc.id, p_folder_id, p_project_id, left(p_name, 255), nullif(lower(substring(p_name from '\.([^.]+)$')), ''), p_content_type, p_size, v_key);
  insert into storage_upload_sessions (account_id, object_id, reserved_bytes, expires_at) values (v_acc.id, v_obj, p_size, now() + interval '2 hours') returning id into v_ses;
  update storage_accounts set reserved_bytes = reserved_bytes + p_size where id = v_acc.id;
  return query select v_obj, v_ses, v_key;
end $$;

create function public.complete_upload(p_object_id uuid, p_checksum text default null) returns jsonb language plpgsql security definer set search_path = public, storage as $$
declare v_uid uuid := auth.uid(); v_acc storage_accounts%rowtype; v_o storage_objects%rowtype; v_s storage_upload_sessions%rowtype; v_actual bigint;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  select * into v_acc from storage_accounts where user_id = v_uid for update;
  select * into v_o from storage_objects where id = p_object_id and account_id = v_acc.id for update;
  if not found then raise exception 'object_not_found'; end if;
  if v_o.status <> 'pending' then raise exception 'object_not_pending'; end if;
  select * into v_s from storage_upload_sessions where object_id = p_object_id and status = 'open' for update;
  if not found then raise exception 'no_open_session'; end if;
  select (metadata->>'size')::bigint into v_actual from storage.objects where bucket_id = 'lova-cloud' and name = v_o.storage_key;
  if v_actual is null then raise exception 'file_not_uploaded'; end if;
  if v_actual > v_s.reserved_bytes then
    update storage_objects set status = 'rejected', updated_at = now() where id = v_o.id;
    update storage_upload_sessions set status = 'failed' where id = v_s.id;
    update storage_accounts set reserved_bytes = greatest(0, reserved_bytes - v_s.reserved_bytes) where id = v_acc.id;
    insert into storage_audit_logs (actor, account_id, action, details) values (v_uid, v_acc.id, 'upload_rejected_size', jsonb_build_object('object', v_o.id, 'declared', v_s.reserved_bytes, 'actual', v_actual));
    return jsonb_build_object('ok', false, 'error', 'size_exceeds_reservation');
  end if;
  update storage_objects set status = 'active', size_bytes = v_actual, checksum_sha256 = p_checksum, updated_at = now() where id = v_o.id;
  update storage_upload_sessions set status = 'completed' where id = v_s.id;
  update storage_accounts set used_bytes = used_bytes + v_actual, reserved_bytes = greatest(0, reserved_bytes - v_s.reserved_bytes) where id = v_acc.id;
  insert into storage_usage_ledger (account_id, delta_bytes, reason, object_id) values (v_acc.id, v_actual, 'upload', v_o.id);
  return jsonb_build_object('ok', true, 'size', v_actual);
end $$;

revoke execute on function public.provision_storage_account(uuid) from public, anon, authenticated;
revoke execute on function public.on_auth_user_created_storage() from public, anon, authenticated;
revoke execute on function public.ensure_my_storage_account() from public, anon;
revoke execute on function public.begin_upload(uuid, text, bigint, text, uuid) from public, anon;
revoke execute on function public.complete_upload(uuid, text) from public, anon;
grant execute on function public.ensure_my_storage_account() to authenticated;
grant execute on function public.begin_upload(uuid, text, bigint, text, uuid) to authenticated;
grant execute on function public.complete_upload(uuid, text) to authenticated;

create policy lova_cloud_insert_own_pending on storage.objects for insert to authenticated
with check (bucket_id = 'lova-cloud' and exists (select 1 from public.storage_objects o join public.storage_accounts a on a.id = o.account_id where o.storage_key = storage.objects.name and a.user_id = (select auth.uid()) and o.status = 'pending'));
create policy lova_cloud_select_own on storage.objects for select to authenticated
using (bucket_id = 'lova-cloud' and exists (select 1 from public.storage_objects o join public.storage_accounts a on a.id = o.account_id where o.storage_key = storage.objects.name and a.user_id = (select auth.uid()) and o.status in ('pending','active')));