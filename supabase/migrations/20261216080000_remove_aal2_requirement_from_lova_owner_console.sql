DO $migration$
DECLARE v_definition text;
BEGIN
  SELECT pg_get_functiondef('public.get_lova_owner_dashboard()'::regprocedure) INTO v_definition;
  v_definition := replace(v_definition,E'\n  IF coalesce(auth.jwt()->>''aal'', '''') <> ''aal2'' THEN\n    RAISE EXCEPTION ''mfa_required'';\n  END IF;\n',E'\n');
  IF position('aal2' in v_definition)>0 THEN RAISE EXCEPTION 'Unexpected AAL2 check remains in get_lova_owner_dashboard'; END IF;
  EXECUTE v_definition;
  SELECT pg_get_functiondef('public.get_lova_owner_users()'::regprocedure) INTO v_definition;
  v_definition := replace(v_definition,'OR coalesce(auth.jwt()->>''aal'', '''') <> ''aal2''','');
  IF position('aal2' in v_definition)>0 THEN RAISE EXCEPTION 'Unexpected AAL2 check remains in get_lova_owner_users'; END IF;
  EXECUTE v_definition;
END;
$migration$;
CREATE OR REPLACE FUNCTION public.is_lova_owner_aal2()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public','auth','pg_temp'
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.lova_owners o WHERE o.user_id=auth.uid());
$function$;
