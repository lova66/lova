import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const expected = [
  "20261211213006_lova_cloud_phase1_schema.sql",
  "20261211213024_lova_cloud_phase1_functions.sql",
  "20261212203239_lova_core_workspace_and_specializations.sql",
  "20261212211247_connect_lova_project_uploads_to_quota_storage.sql",
  "20261212222239_allow_lova_owner_to_review_private_project_files.sql",
  "20261214013543_align_lova_specializations_and_api_grants.sql",
  "20261214013952_enforce_free_lova_project_limit.sql",
  "20261214042413_remove_legacy_fixed_email_owner_bootstrap.sql",
  "20261214050810_create_lova_runtime_sessions.sql",
  "20261214053347_harden_upload_sessions_and_definer_search_paths.sql",
  "20261214053503_deduplicate_owner_rls_policies.sql",
  "20261214053613_harden_storage_signup_trigger_search_path.sql",
  "20261214053656_restrict_internal_upload_reservation_rpc.sql",
  "20261214062259_make_project_quota_atomic.sql",
  "20261214062625_add_owner_dashboard_metrics.sql",
  "20261214065416_add_private_project_version_history.sql",
  "20261214065613_skip_incomplete_project_version_snapshots.sql",
  "20261214070331_raise_free_project_file_limit_to_50mb.sql",
  "20261214153656_grant_anon_execute_lova_owner_check.sql",
  "20261216000038_revoke_anon_lova_owner_check.sql",
  "20261216001048_split_public_catalog_rls_from_owner_check.sql",
  "20261216011002_revoke_unsafe_authenticated_table_privileges.sql",
  "20261216011554_require_aal2_for_owner_dashboard_metrics.sql",
  "20261216011933_require_aal2_for_owner_rls_policies.sql",
  "20261216012220_add_verified_capacity_metrics_to_owner_dashboard.sql"
].sort();

test("repository migration filenames exactly match the recorded Supabase history", async () => {
  const actual = (await readdir(new URL("../supabase/migrations/", import.meta.url)))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  assert.deepEqual(actual, expected);
});

test("specialty tools table is created before the first catalog seed references it", async () => {
  const migration = await readFile(
    new URL("../supabase/migrations/20261214013543_align_lova_specializations_and_api_grants.sql", import.meta.url),
    "utf8"
  );
  const createAt = migration.indexOf("create table if not exists public.lova_specialty_tools");
  const seedAt = migration.indexOf("insert into public.lova_specialty_tools");
  assert.ok(createAt >= 0, "migration creates the missing specialty tools table");
  assert.ok(seedAt > createAt, "catalog seed runs only after table creation");
  assert.match(migration, /alter table public\.lova_specialty_tools enable row level security/i);
  assert.match(migration, /grant select on table public\.lova_specialty_tools to anon, authenticated/i);
});

test("restored task and university project tables exist before their later RLS migrations", async () => {
  const migration = await readFile(
    new URL("../supabase/migrations/20261214013543_align_lova_specializations_and_api_grants.sql", import.meta.url),
    "utf8"
  );
  const tasksCreateAt = migration.indexOf("create table if not exists public.lova_project_tasks");
  const tasksRevokeAt = migration.indexOf("public.lova_project_tasks from anon");
  const universityCreateAt = migration.indexOf("create table if not exists public.university_projects");
  assert.ok(tasksCreateAt >= 0 && tasksRevokeAt > tasksCreateAt);
  assert.ok(universityCreateAt > tasksCreateAt);
  assert.match(migration, /alter table public\.lova_project_tasks enable row level security/i);
  assert.match(migration, /alter table public\.university_projects enable row level security/i);
  assert.match(migration, /grant select on table public\.university_projects to anon/i);
  assert.match(migration, /lova_tasks_update_own/);
});
