CREATE OR REPLACE FUNCTION public.is_lova_owner_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND coalesce(auth.jwt()->>'aal', '') = 'aal2'
    AND EXISTS (
      SELECT 1 FROM public.lova_owners o WHERE o.user_id = auth.uid()
    );
$function$;

REVOKE ALL ON FUNCTION public.is_lova_owner_aal2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_lova_owner_aal2() TO authenticated;

DROP POLICY IF EXISTS lova_activity_read ON public.lova_activity;
CREATE POLICY lova_activity_read ON public.lova_activity
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS lova_files_delete ON public.lova_project_files;
CREATE POLICY lova_files_delete ON public.lova_project_files
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_files_read ON public.lova_project_files;
CREATE POLICY lova_files_read ON public.lova_project_files
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS lova_projects_owner_delete ON public.lova_projects;
CREATE POLICY lova_projects_owner_delete ON public.lova_projects
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_projects_owner_read ON public.lova_projects;
CREATE POLICY lova_projects_owner_read ON public.lova_projects
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_projects_owner_update ON public.lova_projects;
CREATE POLICY lova_projects_owner_update ON public.lova_projects
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()))
  WITH CHECK (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS lova_specializations_owner_delete ON public.lova_specializations;
CREATE POLICY lova_specializations_owner_delete ON public.lova_specializations
  FOR DELETE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_specializations_owner_insert ON public.lova_specializations;
CREATE POLICY lova_specializations_owner_insert ON public.lova_specializations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_specializations_owner_update ON public.lova_specializations;
CREATE POLICY lova_specializations_owner_update ON public.lova_specializations
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()))
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_specializations_read_authenticated ON public.lova_specializations;
CREATE POLICY lova_specializations_read_authenticated ON public.lova_specializations
  FOR SELECT TO authenticated
  USING (is_active OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS lova_specialty_tools_owner_delete ON public.lova_specialty_tools;
CREATE POLICY lova_specialty_tools_owner_delete ON public.lova_specialty_tools
  FOR DELETE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_specialty_tools_owner_insert ON public.lova_specialty_tools;
CREATE POLICY lova_specialty_tools_owner_insert ON public.lova_specialty_tools
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_specialty_tools_owner_update ON public.lova_specialty_tools;
CREATE POLICY lova_specialty_tools_owner_update ON public.lova_specialty_tools
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()))
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS lova_tools_owner_delete ON public.lova_tools;
CREATE POLICY lova_tools_owner_delete ON public.lova_tools
  FOR DELETE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_tools_owner_insert ON public.lova_tools;
CREATE POLICY lova_tools_owner_insert ON public.lova_tools
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_tools_owner_update ON public.lova_tools;
CREATE POLICY lova_tools_owner_update ON public.lova_tools
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()))
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS lova_tools_read_authenticated ON public.lova_tools;
CREATE POLICY lova_tools_read_authenticated ON public.lova_tools
  FOR SELECT TO authenticated
  USING (status = 'available' OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS acc_read ON public.storage_accounts;
CREATE POLICY acc_read ON public.storage_accounts
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS audit_owner_read ON public.storage_audit_logs;
CREATE POLICY audit_owner_read ON public.storage_audit_logs
  FOR SELECT TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS cap_owner_all ON public.storage_capacity_settings;
CREATE POLICY cap_owner_all ON public.storage_capacity_settings
  FOR ALL TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()))
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS quotas_owner_delete ON public.storage_quotas;
CREATE POLICY quotas_owner_delete ON public.storage_quotas
  FOR DELETE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS quotas_owner_insert ON public.storage_quotas;
CREATE POLICY quotas_owner_insert ON public.storage_quotas
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS quotas_owner_update ON public.storage_quotas;
CREATE POLICY quotas_owner_update ON public.storage_quotas
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()))
  WITH CHECK ((SELECT public.is_lova_owner_aal2()));

DROP POLICY IF EXISTS university_projects_authenticated_read ON public.university_projects;
CREATE POLICY university_projects_authenticated_read ON public.university_projects
  FOR SELECT TO authenticated
  USING (
    (status = 'published' AND visibility = 'public')
    OR author_id = (SELECT auth.uid())
    OR (SELECT public.is_lova_owner_aal2())
  );
DROP POLICY IF EXISTS university_projects_insert_own_or_owner ON public.university_projects;
CREATE POLICY university_projects_insert_own_or_owner ON public.university_projects
  FOR INSERT TO authenticated
  WITH CHECK (
    ((SELECT auth.uid()) = author_id AND status = 'pending')
    OR (SELECT public.is_lova_owner_aal2())
  );
DROP POLICY IF EXISTS university_projects_owner_delete ON public.university_projects;
CREATE POLICY university_projects_owner_delete ON public.university_projects
  FOR DELETE TO authenticated
  USING ((SELECT public.is_lova_owner_aal2()));
DROP POLICY IF EXISTS university_projects_update_own_pending_or_owner ON public.university_projects;
CREATE POLICY university_projects_update_own_pending_or_owner ON public.university_projects
  FOR UPDATE TO authenticated
  USING (
    ((SELECT auth.uid()) = author_id AND status = 'pending')
    OR (SELECT public.is_lova_owner_aal2())
  )
  WITH CHECK (
    ((SELECT auth.uid()) = author_id AND status = 'pending')
    OR (SELECT public.is_lova_owner_aal2())
  );

DROP POLICY IF EXISTS university_project_files_owner_read ON storage.objects;
CREATE POLICY university_project_files_owner_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'lova-university-projects'
    AND (SELECT public.is_lova_owner_aal2())
  );