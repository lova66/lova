CREATE OR REPLACE FUNCTION public.get_lova_owner_users()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_items jsonb;
  v_totals jsonb;
BEGIN
  IF auth.uid() IS NULL
    OR coalesce(auth.jwt()->>'aal', '') <> 'aal2'
    OR NOT EXISTS (SELECT 1 FROM public.lova_owners o WHERE o.user_id = auth.uid())
  THEN
    RAISE EXCEPTION 'owner_only';
  END IF;

  SELECT jsonb_build_object(
    'quota_bytes', coalesce(sum(coalesce(a.quota_override_bytes, q.quota_bytes, 104857600)), 0)::bigint,
    'used_bytes', coalesce(sum(coalesce(a.used_bytes, 0)), 0)::bigint,
    'reserved_bytes', coalesce(sum(coalesce(a.reserved_bytes, 0)), 0)::bigint
  )
  INTO v_totals
  FROM auth.users u
  LEFT JOIN public.storage_accounts a ON a.user_id = u.id
  LEFT JOIN public.storage_quotas q ON q.plan = coalesce(a.plan, 'free');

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
    LEFT JOIN public.storage_quotas q ON q.plan = coalesce(a.plan, 'free')
    ORDER BY u.created_at DESC
    LIMIT 100
  ) users_row;

  RETURN jsonb_build_object('items', v_items, 'totals', v_totals, 'generated_at', now());
END;
$function$;

REVOKE ALL ON FUNCTION public.get_lova_owner_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_lova_owner_users() TO authenticated;
