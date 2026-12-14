-- Remove redundant permissive RLS policies without changing intended owner/user visibility.
drop policy if exists lova_specializations_owner on public.lova_specializations;
create policy lova_specializations_owner_insert on public.lova_specializations
  for insert to authenticated with check ((select public.is_lova_owner()));
create policy lova_specializations_owner_update on public.lova_specializations
  for update to authenticated using ((select public.is_lova_owner()))
  with check ((select public.is_lova_owner()));
create policy lova_specializations_owner_delete on public.lova_specializations
  for delete to authenticated using ((select public.is_lova_owner()));

drop policy if exists lova_specialty_tools_owner_manage on public.lova_specialty_tools;
create policy lova_specialty_tools_owner_insert on public.lova_specialty_tools
  for insert to authenticated with check ((select public.is_lova_owner()));
create policy lova_specialty_tools_owner_update on public.lova_specialty_tools
  for update to authenticated using ((select public.is_lova_owner()))
  with check ((select public.is_lova_owner()));
create policy lova_specialty_tools_owner_delete on public.lova_specialty_tools
  for delete to authenticated using ((select public.is_lova_owner()));

drop policy if exists lova_tools_owner on public.lova_tools;
create policy lova_tools_owner_insert on public.lova_tools
  for insert to authenticated with check ((select public.is_lova_owner()));
create policy lova_tools_owner_update on public.lova_tools
  for update to authenticated using ((select public.is_lova_owner()))
  with check ((select public.is_lova_owner()));
create policy lova_tools_owner_delete on public.lova_tools
  for delete to authenticated using ((select public.is_lova_owner()));

drop policy if exists quotas_owner_write on public.storage_quotas;
create policy quotas_owner_insert on public.storage_quotas
  for insert to authenticated with check ((select public.is_lova_owner()));
create policy quotas_owner_update on public.storage_quotas
  for update to authenticated using ((select public.is_lova_owner()))
  with check ((select public.is_lova_owner()));
create policy quotas_owner_delete on public.storage_quotas
  for delete to authenticated using ((select public.is_lova_owner()));

drop policy if exists university_projects_owner_manage on public.university_projects;
drop policy if exists university_projects_insert_own on public.university_projects;
create policy university_projects_insert_own_or_owner on public.university_projects
  for insert to authenticated
  with check ((((select auth.uid()) = author_id) and status = 'pending') or (select public.is_lova_owner()));

drop policy if exists university_projects_update_own_pending on public.university_projects;
create policy university_projects_update_own_pending_or_owner on public.university_projects
  for update to authenticated
  using ((((select auth.uid()) = author_id) and status = 'pending') or (select public.is_lova_owner()))
  with check ((((select auth.uid()) = author_id) and status = 'pending') or (select public.is_lova_owner()));

create policy university_projects_owner_delete on public.university_projects
  for delete to authenticated using ((select public.is_lova_owner()));
