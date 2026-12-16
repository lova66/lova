import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("owner console has the complete management navigation", () => {
  const html = read("owner.html");
  for (const section of ["overview","users","storage","projects","settings","monitoring","security"]) {
    assert.match(html, new RegExp('data-view-target="' + section + '"'));
    assert.match(html, new RegExp('data-view="' + section + '"'));
  }
  for (const id of ["imageKitUsed","imageKitQuota","imageKitRemaining","imageKitBandwidth","imageKitMeter","imageKitStatus","providerStorageUsage","providerObjectCount","bucketRows","staleUploadWarning","userRows","saveStorageSettings","autoExpandSetting","monthlySpendCapSetting","ownerStatus"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing owner dashboard control " + id);
  }
});

test("owner dashboard reads verified storage metrics and account directory", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  for (const token of ["provider_storage_bytes","provider_storage_by_bucket","provider_storage_object_count","stale_upload_sessions","stale_reserved_bytes",'supabase.rpc("get_lova_owner_users")']) {
    assert.ok(js.includes(token), "missing live dashboard integration " + token);
  }
  assert.doesNotMatch(js, /AAL2|aal2|auth\.mfa|mfaForm|mfa-check/);
  assert.match(js, /owner\/access-check/);
  assert.match(js, /textContent/);
  assert.match(js, /setInterval\(refreshLiveStorage,15000\)/);
  assert.match(html, /الحجم الرئيسي المستخدم فعلياً/);
  assert.match(html, /آخر تغيير مؤكد/);
  assert.match(js, /startStoragePolling\(\)/);
  assert.match(js, /updateAccountQuotaMeter\(\)/);
  assert.ok(html.includes('id="accountQuotaTotal"'));
  assert.ok(html.includes('id="accountQuotaUsed"'));
  assert.ok(html.includes('id="accountQuotaReserved"'));
  assert.match(js, /accountQuotaTotals\?\.quota_bytes/);
  assert.match(js, /await loadUsers\(\)/);
  assert.match(js, /refreshImageKitUsage\(\)/);
  assert.match(js, /api\/v1\/owner\/imagekit-usage/);
  assert.match(js, /renderImageKitUsage/);
  assert.ok(html.includes('id="accountQuotaRemaining"'));
  assert.ok(html.includes('id="storageLiveStatus"'));
  assert.ok(js.includes('$("providerObjectCount")'));
});

test("owner storage settings are validated and saved only on explicit action", () => {
  const js = read("owner.js");
  assert.match(js, /async function saveStorageSettings/);
  assert.match(js, /fileMb>quotaMb/);
  assert.match(js, /warn>=evalPct/);
  assert.match(js, /monthly_spend_cap_usd/);
  assert.match(js, /auto_expand/);
  assert.match(js, /addEventListener\("click",saveStorageSettings\)/);
});

test("tracked Edge Function source matches deployed owner and ImageKit routes", () => {
  const source = read("supabase/functions/lova-api/index.ts");
  assert.match(source, /async function ownerMembership/);
  assert.match(source, /const owner = await ownerMembership\(req\)/);
  assert.match(source, /owner\/access-check/);
  assert.doesNotMatch(source, /mfa_required|aal2/);
  assert.match(source, /\/api\/v1\/media\/auth/);
  assert.match(source, /\/api\/v1\/owner\/imagekit-usage/);
  assert.match(source, /api\.imagekit\.io\/v1\/accounts\/usage/);
  assert.match(source, /IMAGEKIT_PRIVATE_KEY/);
  assert.doesNotMatch(source, /if \(route === "\/api\/v1\/owner\/mfa-check"[\s\S]{0,450}await ownerDashboard\(req\)/);
});

test("owner storage access keeps owner membership checks without requiring AAL2", () => {
  const sql = read("supabase/migrations/20261216080000_remove_aal2_requirement_from_lova_owner_console.sql");
  for (const token of ["get_lova_owner_dashboard","get_lova_owner_users","public.lova_owners","is_lova_owner_aal2"]) {
    assert.ok(sql.includes(token), "missing owner-only access protection " + token);
  }
  assert.doesNotMatch(sql, /RAISE EXCEPTION 'mfa_required'/);
});


test("owner storage counter ticks every second and accepts confirmed ImageKit deltas only", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  for (const id of ["imageKitConfirmedUsed","imageKitLastDelta","imageKitTickState","imageKitRealtimeStatus","imageKitLastEvent"]) assert.ok(html.includes(`id="${id}"`), "missing live counter field " + id);
  assert.match(js, /function renderImageKitCounter/);
  assert.doesNotMatch(js, /imageKitSampleAge|renderStorageSecondTick/);
  assert.match(js, /lova:imagekit-storage-change/);
  assert.match(js, /detail\.confirmed!==true/);
  assert.match(js, /imageKitPendingDeltaBytes\+=delta/);
  assert.match(js, /setInterval\(refreshLiveStorage,15000\)/);
});

test("ImageKit media integration is authenticated and ownership checked", () => {
 const client=read("media-client.mjs"), edge=read("supabase/functions/lova-api/index.ts"), workspace=read("workspace.html");
 assert.match(client,/\/api\/v1\/media\/auth/);assert.match(client,/\/api\/v1\/media\/delete/);
 assert.match(edge,/details\.filePath !== expectedPath/);assert.match(edge,/\/lova\/" \+ user\.id \+ "\//);
 assert.match(workspace,/id="assetUpload"/);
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

 
test("digital storage display ticks its age every second without fabricating storage growth", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  assert.match(html, /owner-digital-screen/);
  assert.match(html, /id="imageKitConfirmedUsed" class="owner-digital-value"/);
  assert.match(js, /Date\.now\(\)-imageKitLastSampleAt/);
  assert.match(js, /setInterval\(renderImageKitCounter,1000\)/);
  assert.match(js, /setInterval\(refreshLiveStorage,15000\)/);
  assert.match(js, /detail\.confirmed!==true/);
});


test("ImageKit usage permission errors are explained without exposing secrets", () => {
  const edge = read("supabase/functions/lova-api/index.ts");
  const owner = read("owner.js");
  assert.match(edge, /IMAGEKIT_USAGE_PRIVATE_KEY/);
  assert.match(edge, /imagekit_usage_permission_required/);
  assert.match(edge, /Media Management > Read/);
  assert.match(edge, /provider_message/);
  assert.match(edge, /providerMessage/);
  assert.match(edge, /replaceAll\(usagePrivateKey, "\[redacted\]"\)/);
  assert.match(edge, /provider_request_id/);
  assert.match(owner, /Usage Analytics/);
  assert.match(owner, /IMAGEKIT_USAGE_PRIVATE_KEY/);
  assert.match(owner, /لم يتم تحديث العداد/);
  assert.doesNotMatch(edge, /console\.error\([^)]*privateKey/);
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
