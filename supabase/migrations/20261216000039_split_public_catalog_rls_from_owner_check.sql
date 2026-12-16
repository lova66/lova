DROP POLICY IF EXISTS lova_specializations_read ON public.lova_specializations;
CREATE POLICY lova_specializations_read_public
  ON public.lova_specializations FOR SELECT TO anon
  USING (is_active);
CREATE POLICY lova_specializations_read_authenticated
  ON public.lova_specializations FOR SELECT TO authenticated
  USING (is_active OR (SELECT public.is_lova_owner()));

DROP POLICY IF EXISTS lova_tools_read ON public.lova_tools;
CREATE POLICY lova_tools_read_public
  ON public.lova_tools FOR SELECT TO anon
  USING (status = 'available');
CREATE POLICY lova_tools_read_authenticated
  ON public.lova_tools FOR SELECT TO authenticated
  USING (status = 'available' OR (SELECT public.is_lova_owner()));

DROP POLICY IF EXISTS university_projects_public_read ON public.university_projects;
CREATE POLICY university_projects_anon_read
  ON public.university_projects FOR SELECT TO anon
  USING (status = 'published' AND visibility = 'public');
CREATE POLICY university_projects_authenticated_read
  ON public.university_projects FOR SELECT TO authenticated
  USING (
    (status = 'published' AND visibility = 'public')
    OR author_id = (SELECT auth.uid())
    OR (SELECT public.is_lova_owner())
  );

COMMENT ON FUNCTION public.is_lova_owner() IS
  'Returns only whether the current authenticated subject is a LOVA owner. It is intentionally not executable by anon; public read policies must not call this function.';
