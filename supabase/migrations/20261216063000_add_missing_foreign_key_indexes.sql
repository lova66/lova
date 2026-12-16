-- Add covering indexes for foreign keys flagged by the Supabase performance advisor.
-- Non-unique indexes only; no row data or constraints are changed.
create index if not exists lova_project_files_project_id_fk_idx
  on public.lova_project_files (project_id);
create index if not exists lova_project_tasks_user_id_fk_idx
  on public.lova_project_tasks (user_id);
create index if not exists lova_projects_specialization_slug_fk_idx
  on public.lova_projects (specialization_slug);
create index if not exists lova_runtime_sessions_project_id_fk_idx
  on public.lova_runtime_sessions (project_id);
create index if not exists lova_tools_specialization_slug_fk_idx
  on public.lova_tools (specialization_slug);
create index if not exists storage_accounts_plan_fk_idx
  on public.storage_accounts (plan);
create index if not exists storage_folders_parent_id_fk_idx
  on public.storage_folders (parent_id);
create index if not exists storage_objects_folder_id_fk_idx
  on public.storage_objects (folder_id);
create index if not exists storage_objects_project_id_fk_idx
  on public.storage_objects (project_id);
create index if not exists storage_projects_account_id_fk_idx
  on public.storage_projects (account_id);
create index if not exists storage_upload_sessions_account_id_fk_idx
  on public.storage_upload_sessions (account_id);
create index if not exists storage_upload_sessions_object_id_fk_idx
  on public.storage_upload_sessions (object_id);
create index if not exists storage_usage_ledger_account_id_fk_idx
  on public.storage_usage_ledger (account_id);
create index if not exists university_projects_author_id_fk_idx
  on public.university_projects (author_id);
