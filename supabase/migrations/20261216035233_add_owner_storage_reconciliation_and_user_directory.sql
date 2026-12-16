CREATE OR REPLACE FUNCTION public.get_lova_owner_dashboard()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'storage', 'pg_temp'
AS $function$
DECLARE
  v_users bigint;
  v_projects bigint;
  v_sessions bigint;
  v_storage_accounts bigint;
  v_used_bytes bigint;
  v_reserved_bytes bigint;
  v_capacity_bytes bigint;
  v_backup_reserved_bytes bigint;
  v_available_bytes bigint;
  v_db_bytes bigint;
  v_created_30d bigint;
  v_active_30d bigint;
  v_plans jsonb;
  v_provider_storage_bytes bigint;
  v_provider_object_count bigint;
  v_provider_buckets jsonb;
  v_stale_upload_sessions bigint;
  v_stale_reserved_bytes bigint;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.lova_owners o WHERE o.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'owner_only';
  END IF;

  IF coalesce(auth.jwt()->>'aal', '') <> 'aal2' THEN
    RAISE EXCEPTION 'mfa_required';
  END IF;

  SELECT count(*) INTO v_users FROM auth.users;
  SELECT count(*) INTO v_projects FROM public.lova_projects WHERE status <> 'deleted';
  SELECT count(*) INTO v_sessions FROM public.lova_runtime_sessions;
  SELECT count(*) INTO v_storage_accounts FROM public.storage_accounts;
  SELECT coalesce(sum(used_bytes),0), coalesce(sum(reserved_bytes),0)
    INTO v_used_bytes, v_reserved_bytes
    FROM public.storage_accounts;
  SELECT base_bytes + extra_bytes, backup_reserved_bytes
    INTO v_capacity_bytes, v_backup_reserved_bytes
    FROM public.storage_capacity_settings WHERE id = 1;
  v_available_bytes := greatest(0, coalesce(v_capacity_bytes,0) - v_used_bytes - v_reserved_bytes - coalesce(v_backup_reserved_bytes,0));
  SELECT pg_database_size(current_database()) INTO v_db_bytes;
  SELECT count(*) INTO v_created_30d FROM auth.users WHERE created_at >= now() - interval '30 days';
  SELECT count(*) INTO v_active_30d FROM auth.users WHERE last_sign_in_at >= now() - interval '30 days';
  SELECT coalesce(jsonb_object_agg(plan, total), '{}'::jsonb) INTO v_plans
    FROM (
      SELECT coalesce(plan,'free') AS plan, count(*) AS total
      FROM public.storage_accounts GROUP BY coalesce(plan,'free')
    ) p;

  SELECT
    coalesce(sum(CASE WHEN coalesce(o.metadata->>'size','') ~ '^[0-9]+$' THEN (o.metadata->>'size')::bigint ELSE 0 END),0),
    count(o.id)
  INTO v_provider_storage_bytes, v_provider_object_count
  FROM storage.objects o;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'bucket_id', bucket.id,
    'bucket_name', bucket.name,
    'is_public', bucket.public,
    'object_count', bucket.object_count,
    'bytes', bucket.bytes
  ) ORDER BY bucket.name), '[]'::jsonb)
  INTO v_provider_buckets
  FROM (
    SELECT b.id, b.name, b.public, count(o.id)::bigint AS object_count,
      coalesce(sum(CASE WHEN coalesce(o.metadata->>'size','') ~ '^[0-9]+$' THEN (o.metadata->>'size')::bigint ELSE 0 END),0)::bigint AS bytes
    FROM storage.buckets b
    LEFT JOIN storage.objects o ON o.bucket_id = b.id
    GROUP BY b.id, b.name, b.public
  ) bucket;

  SELECT count(*), coalesce(sum(reserved_bytes),0)
    INTO v_stale_upload_sessions, v_stale_reserved_bytes
    FROM public.storage_upload_sessions
    WHERE status = 'open' AND expires_at < now();

  RETURN jsonb_build_object(
    'registered_users', v_users,
    'new_users_30d', v_created_30d,
    'active_users_30d', v_active_30d,
    'cloud_projects', v_projects,
    'runtime_sessions', v_sessions,
    'storage_accounts', v_storage_accounts,
    'storage_used_bytes', v_used_bytes,
    'storage_reserved_bytes', v_reserved_bytes,
    'storage_capacity_bytes', v_capacity_bytes,
    'storage_backup_reserved_bytes', v_backup_reserved_bytes,
    'storage_available_bytes', v_available_bytes,
    'database_bytes', v_db_bytes,
    'accounts_by_plan', v_plans,
    'provider_storage_bytes', v_provider_storage_bytes,
    'provider_storage_object_count', v_provider_object_count,
    'provider_storage_by_bucket', v_provider_buckets,
    'stale_upload_sessions', v_stale_upload_sessions,
    'stale_reserved_bytes', v_stale_reserved_bytes,
    'generated_at', now()
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_lova_owner_users()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_items jsonb;
BEGIN
  IF auth.uid() IS NULL
    OR coalesce(auth.jwt()->>'aal', '') <> 'aal2'
    OR NOT EXISTS (SELECT 1 FROM public.lova_owners o WHERE o.user_id = auth.uid())
  THEN
    RAISE EXCEPTION 'owner_only';
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(users_row) ORDER BY users_row.created_at DESC), '[]'::jsonb)
    INTO v_items
  FROM (
    SELECT
      u.id,
      u.email,
      u.created_at,
      u.last_sign_in_at,
      coalesce(a.plan, 'free') AS plan,
      coalesce(a.status, 'not_initialized') AS storage_status,
      coalesce(a.used_bytes, 0)::bigint AS used_bytes,
      coalesce(a.reserved_bytes, 0)::bigint AS reserved_bytes,
      coalesce(a.quota_override_bytes, q.quota_bytes, 104857600)::bigint AS quota_bytes,
      (SELECT count(*) FROM public.lova_projects p WHERE p.user_id = u.id AND p.status <> 'deleted')::bigint AS project_count
    FROM auth.users u
    LEFT JOIN public.storage_accounts a ON a.user_id = u.id
    LEFT JOIN public.storage_quotas q ON q.plan = a.plan
    ORDER BY u.created_at DESC
    LIMIT 100
  ) users_row;

  RETURN jsonb_build_object('items', v_items, 'generated_at', now());
END;
$function$;

REVOKE ALL ON FUNCTION public.get_lova_owner_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_lova_owner_users() TO authenticated;
