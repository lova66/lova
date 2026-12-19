import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("owner console exposes management navigation without cloud storage controls", () => {
  const html = read("owner.html");
  for (const section of ["overview","users","projects","settings","monitoring","security"]) {
    assert.match(html, new RegExp('data-view-target="' + section + '"'));
    assert.match(html, new RegExp('data-view="' + section + '"'));
  }
  assert.doesNotMatch(html, /data-view-target="storage"|data-view="storage"|Supabase Storage|ImageKit|Tigris|Yeap|التخزين السحابي/);
});

test("owner dashboard reads account and project metrics without storage management", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.match(js, /supabase\.rpc\("get_lova_owner_users"\)/);
  assert.match(js, /data\.registered_users/);
  assert.match(js, /data\.cloud_projects/);
  assert.match(js, /owner\/access-check/);
  assert.match(js, /await loadUsers\(\)/);
  assert.ok(html.includes('id="userRows"'));
  assert.ok(html.includes('id="projectTotal"'));
  assert.doesNotMatch(html + js, /ImageKit|Tigris|Yeap|provider_storage_bytes|storage_quotas|storage_capacity_settings|refreshLiveStorage/);
});

test("owner console does not expose storage quota or provider controls", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.doesNotMatch(html, /saveStorageSettings|quotaMb|imageKitUsed|providerStorageUsage|data-view="storage"/);
  assert.doesNotMatch(js, /saveStorageSettings|loadStorageSettings|storage_quotas|storage_capacity_settings/);
});

test("tracked Edge Function exposes provider diagnostics and disables ImageKit routes", () => {
  const source = read("supabase/functions/lova-api/index.ts");
  assert.match(source, /async function ownerMembership/);
  assert.match(source, /const owner = await ownerMembership\(req\)/);
  assert.match(source, /owner\/access-check/);
  assert.doesNotMatch(source, /mfa_required|aal2/);
  assert.match(source, /\/api\/v1\/storage\/status/);
  assert.match(source, /TIGRIS_ACCESS_KEY_ID/);
  assert.match(source, /YEAP_ACCESS_KEY_ID/);
  assert.doesNotMatch(source, /\/api\/v1\/media\/(auth|delete)/);
});

test("owner storage access keeps owner membership checks without requiring AAL2", () => {
  const sql = read("supabase/migrations/20261216080000_remove_aal2_requirement_from_lova_owner_console.sql");
  for (const token of ["get_lova_owner_dashboard","get_lova_owner_users","public.lova_owners","is_lova_owner_aal2"]) {
    assert.ok(sql.includes(token), "missing owner-only access protection " + token);
  }
  assert.doesNotMatch(sql, /RAISE EXCEPTION 'mfa_required'/);
});


test("owner console does not display provider counters or cloud storage activity", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.doesNotMatch(html, /imageKitConfirmedUsed|imageKitLastDelta|imageKitTickState|imageKitRealtimeStatus/);
  assert.doesNotMatch(js, /renderImageKitCounter|lova:imagekit-storage-change|refreshLiveStorage/);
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

test("owner monitoring tower runs authenticated live diagnostics and reports results", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  for (const id of ["runMonitoring","monitorChecks","monitorPassed","monitorFailed","monitorLastRun","monitorOverall","monitorDiagnostic","monitorLog"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing monitoring control " + id);
  }
  assert.match(js, /async function runPlatformMonitoring/);
  assert.match(js, /health\/live/);
  assert.match(js, /api\/v1\/apps/);
  assert.match(js, /api\.github\.com\/repos\/zyndawd63-ops\/lova\/actions\/runs/);
  assert.match(js, /renderMonitorChecks/);
  assert.match(js, /addEventListener\("click",runPlatformMonitoring\)/);
  assert.match(html, /Supabase هو المنسّق التقني وليس نموذج ذكاء اصطناعي/);
});

 
test("owner console does not render a digital storage display", () => {
  assert.doesNotMatch(read("owner.html"), /owner-digital-screen|imageKitConfirmedUsed/);
  assert.doesNotMatch(read("owner.js"), /renderImageKitCounter|imageKitLastSampleAt/);
});


test("owner dashboard is decoupled from external storage provider diagnostics", () => {
  const owner = read("owner.js");
  const html = read("owner.html");
  assert.doesNotMatch(owner + html, /Tigris|Yeap|ImageKit|storage\/status/);
});


test("database remediation migrations cover all flagged foreign keys and deny direct access", () => {
  const indexes = read("supabase/migrations/20261216063000_add_missing_foreign_key_indexes.sql");
  const deny = read("supabase/migrations/20261216064000_document_deny_client_access_internal_tables.sql");
  const expectedIndexes = [
    "lova_project_files_project_id_fk_idx",
    "lova_project_tasks_user_id_fk_idx",
    "lova_projects_specialization_slug_fk_idx",
    "lova_runtime_sessions_project_id_fk_idx",
    "lova_tools_specialization_slug_fk_idx",
    "storage_accounts_plan_fk_idx",
    "storage_folders_parent_id_fk_idx",
    "storage_objects_folder_id_fk_idx",
    "storage_objects_project_id_fk_idx",
    "storage_projects_account_id_fk_idx",
    "storage_upload_sessions_account_id_fk_idx",
    "storage_upload_sessions_object_id_fk_idx",
    "storage_usage_ledger_account_id_fk_idx",
    "university_projects_author_id_fk_idx"
  ];
  for (const name of expectedIndexes) assert.ok(indexes.includes(name), "missing index " + name);
  assert.match(deny, /lova_owners_deny_client_access/);
  assert.match(deny, /lova_runtime_sessions_deny_client_access/);
  assert.equal((deny.match(/using \(false\)/gi) || []).length, 2);
  assert.equal((deny.match(/with check \(false\)/gi) || []).length, 2);
});
