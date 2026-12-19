import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("owner console exposes protected cloud storage management navigation", () => {
  const html = read("owner.html");
  for (const section of ["overview","users","projects","storage","settings","monitoring","security"]) {
    assert.match(html, new RegExp('data-view-target="' + section + '"'));
    assert.match(html, new RegExp('data-view="' + section + '"'));
  }
  for (const id of ["refreshCloudStorage","ownerStorageUsed","ownerStorageReserved","ownerStorageAvailable","ownerStorageActual","ownerStorageBuckets","ownerStorageProviders","ownerStaleUploads"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing storage UI element " + id);
  }
});

test("owner dashboard renders cloud quota ledger and actual Supabase bucket measurements separately", () => {
  const js = read("owner.js");
  for (const field of ["storage_used_bytes","storage_reserved_bytes","storage_available_bytes","storage_capacity_bytes","provider_storage_bytes","provider_storage_object_count","provider_storage_by_bucket","stale_upload_sessions","stale_reserved_bytes"]) {
    assert.ok(js.includes("data." + field), "missing owner storage metric " + field);
  }
  assert.match(js, /function renderStorageLedger/);
  assert.match(js, /function renderBuckets/);
  assert.match(js, /لا يُضاف إلى سجل الحصة/);
});

test("owner storage provider status uses authenticated server endpoint and never reports configuration as tested", () => {
  const js = read("owner.js");
  assert.match(js, /api\/v1\/storage\/status/);
  assert.match(js, /function renderStorageProviders/);
  assert.match(js, /اختبار رفع وقراءة حي/);
  assert.match(js, /function connectOwnerStorage/);
  assert.match(js, /provider\.connected/);
  assert.match(js, /provider\.configured/);
});

test("owner cloud storage UI preserves provider separation and zero-budget safety", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.match(html, /لا تُجمع السعات/);
  assert.match(html, /اختبارات الرفع الاختيارية/);
  assert.match(html, /لا يوجد نقل تلقائي/);
  assert.doesNotMatch(js, /testStorageProvider\(|smoke-test/);
  assert.doesNotMatch(js, /supabase\.storage\.from\([^)]*\)\.remove|deleteConnectedStorageFile|storage\/[^ ]*\/delete/);
});

test("owner dashboard access remains server-verified and loads account directory", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.match(js, /owner\/access-check/);
  assert.match(js, /supabase\.rpc\("get_lova_owner_users"\)/);
  assert.match(js, /await Promise\.all\(\[loadUsers\(\),loadStorageProviders\(session\)\]\)/);
  assert.ok(html.includes('id="userRows"'));
  assert.ok(html.includes('id="projectTotal"'));
});

test("owner monitoring tower runs authenticated live diagnostics and reports results", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  for (const id of ["runMonitoring","monitorChecks","monitorPassed","monitorFailed","monitorLastRun","monitorOverall","monitorDiagnostic","monitorLog"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing monitoring control " + id);
  }
  assert.match(js, /async function runPlatformMonitoring/);
  assert.match(js, /health\/live/);
  assert.match(js, /api\/v1\/apps/);
  assert.match(js, /renderMonitorChecks/);
  assert.match(html, /Supabase هو المنسّق التقني وليس نموذج ذكاء اصطناعي/);
});

test("new project assets use private Supabase Storage while deletion stays fail-closed", () => {
 const client=read("media-client.mjs"), sync=read("cloud-sync.mjs"), edge=read("supabase/functions/lova-api/index.ts");
 assert.match(client,/getStorageProviderReport/);
 assert.match(client,/storage\/status/);
 assert.match(sync,/supabase\.storage\.from\("lova-cloud"\)\.upload/);
 assert.match(sync,/begin_lova_project_upload/);
 assert.match(sync,/complete_upload/);
 assert.match(client,/الحذف السحابي مؤجل/);
 assert.doesNotMatch(edge,/\/api\/v1\/media\/(auth|delete)/);
});

test("database remediation migrations cover all flagged foreign keys and deny direct access", () => {
  const indexes = read("supabase/migrations/20261216063000_add_missing_foreign_key_indexes.sql");
  const deny = read("supabase/migrations/20261216064000_document_deny_client_access_internal_tables.sql");
  const expectedIndexes = ["lova_project_files_project_id_fk_idx","lova_project_tasks_user_id_fk_idx","lova_projects_specialization_slug_fk_idx","lova_runtime_sessions_project_id_fk_idx","lova_tools_specialization_slug_fk_idx","storage_accounts_plan_fk_idx","storage_folders_parent_id_fk_idx","storage_objects_folder_id_fk_idx","storage_objects_project_id_fk_idx","storage_projects_account_id_fk_idx","storage_upload_sessions_account_id_fk_idx","storage_upload_sessions_object_id_fk_idx","storage_usage_ledger_account_id_fk_idx","university_projects_author_id_fk_idx"];
  for (const name of expectedIndexes) assert.ok(indexes.includes(name), "missing index " + name);
  assert.match(deny, /lova_owners_deny_client_access/);
  assert.match(deny, /lova_runtime_sessions_deny_client_access/);
  assert.equal((deny.match(/using \(false\)/gi) || []).length, 2);
  assert.equal((deny.match(/with check \(false\)/gi) || []).length, 2);
});
