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
  assert.doesNotMatch(source, /mfa_required|aal2|owner\/mfa-check/);
  assert.match(source, /\/api\/v1\/media\/auth/);
  assert.match(source, /\/api\/v1\/owner\/imagekit-usage/);
  assert.match(source, /api\.imagekit\.io\/v1\/accounts\/usage/);
  assert.match(source, /IMAGEKIT_PRIVATE_KEY/);
  assert.doesNotMatch(source, /if \(route === "\/api\/v1\/owner\/mfa-check"[\s\S]{0,450}await ownerDashboard\(req\)/);
});

test("owner storage SQL is owner and AAL2 protected and separates provider object bytes", () => {
  const sql = read("supabase/migrations/20261216035233_add_owner_storage_reconciliation_and_user_directory.sql");
  for (const token of ["provider_storage_bytes","provider_storage_by_bucket","stale_upload_sessions","get_lova_owner_users","auth.jwt()->>'aal'","REVOKE ALL ON FUNCTION public.get_lova_owner_users() FROM PUBLIC, anon"]) {
    assert.ok(sql.includes(token), "missing secure storage metric " + token);
  }
});


test("owner storage counter ticks every second and accepts confirmed ImageKit deltas only", () => {
  const html = read("owner.html");
  const js = read("owner.js");
  for (const id of ["imageKitConfirmedUsed","imageKitLastDelta","imageKitSampleAge","imageKitTickState","imageKitRealtimeStatus","imageKitLastEvent"]) assert.ok(html.includes(`id="${id}"`), "missing live counter field " + id);
  assert.match(js, /setInterval\(renderStorageSecondTick,1000\)/);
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
