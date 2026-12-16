import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../audit.html", import.meta.url), "utf8");
const script = await readFile(new URL("../audit.js", import.meta.url), "utf8");
const owner = await readFile(new URL("../owner.html", import.meta.url), "utf8");
const ownerScript = await readFile(new URL("../owner.js", import.meta.url), "utf8");
const ownerStyles = await readFile(new URL("../owner.css", import.meta.url), "utf8");
const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("owner console links to audit and loads its dedicated responsive stylesheet and script", () => {
  assert.match(owner, /audit\.html/);
  assert.match(owner, /مراجعة المنصة/);
  assert.match(owner, /owner\.css/);
  assert.match(owner, /owner\.js/);
  assert.match(owner, /id="overview"/);
  assert.match(owner, /id="plans"/);
  assert.match(owner, /id="infrastructure"/);
  assert.match(ownerStyles, /@media\(max-width:760px\)/);
  assert.match(ownerStyles, /owner-kpi-grid/);
});

test("owner MFA setup stores the newly enrolled factor id and uses the configured publishable key", () => {
  assert.match(ownerScript, /pendingFactorId=factor\.id/);
  assert.doesNotMatch(ownerScript, /pendingFactorId=unverified\.id/);
  assert.match(ownerScript, /sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG/);
  assert.match(ownerScript, /renderPlans/);
  assert.match(ownerScript, /renderStorage/);
});

test("audit center exposes checks and report export without destructive controls", () => {
  assert.match(html, /id="runAudit"/);
  assert.match(html, /id="exportReport"/);
  assert.match(script, /checkAsset/);
  assert.match(script, /await import\("\.\/vendor\/supabase\.js"\)/);
  assert.doesNotMatch(script, /^import\s+.*vendor\/supabase\.js/m);
  assert.match(script, /checkStorage/);
  assert.match(script, /checkSupabase/);
  assert.match(script, /lova_specializations/);
  assert.ok(script.includes("auth/v1/settings"));
  assert.ok(script.includes("health/ready"));
  assert.match(script, /checkOffline/);
  assert.match(script, /checkRuntime/);
  assert.match(script, /application\/json/);
  assert.doesNotMatch(script, /localStorage\.clear\(|caches\.delete\(/);
});

test("audit center requires owner authorization and second factor when configured", () => {
  assert.match(script, /api\/v1\/owner\/mfa-check/);
  assert.match(script, /currentLevel!=="aal2"/);
  assert.match(script, /owner_only/);
});

test("service worker pre-caches the owner console and audit center assets", () => {
  for (const asset of ["owner.html", "owner.js", "owner.css", "audit.html", "audit.js"]) {
    assert.ok(worker.includes("./" + asset), "missing offline shell asset: " + asset);
  }
});

test("owner storage visualization uses the configured platform capacity, not used-plus-reserved as a false 100 percent", () => {
  assert.match(ownerScript, /storage_capacity_bytes/);
  assert.match(ownerScript, /storage_backup_reserved_bytes/);
  assert.match(ownerScript, /storage_available_bytes/);
  assert.match(ownerScript, /used\/capacity\*100/);
  assert.match(ownerScript, /السعة الإجمالية غير مهيأة/);
});
