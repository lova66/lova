import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../audit.html", import.meta.url), "utf8");
const script = await readFile(new URL("../audit.js", import.meta.url), "utf8");
const owner = await readFile(new URL("../owner.html", import.meta.url), "utf8");
const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("owner console links to the platform audit center", () => {
  assert.match(owner, /audit\.html/);
  assert.match(owner, /مراجعة المنصة/);
});

test("audit center exposes checks and report export without destructive controls", () => {
  assert.match(html, /id="runAudit"/);
  assert.match(html, /id="exportReport"/);
  assert.match(script, /checkAsset/);
  assert.match(script, /await import\("\.\/vendor\/supabase\.js"\)/);
  assert.doesNotMatch(script, /^import\s+.*vendor\/supabase\.js/m);
  assert.match(script, /checkOnline/);
  assert.match(script, /checkSupabase/);
  assert.match(script, /lova_specializations/);
  assert.ok(script.includes("auth/v1/settings"));
  assert.ok(script.includes("health/ready"));
  assert.doesNotMatch(script, /checkOffline|repairOfflineCache|repairOffline/);
  assert.match(script, /checkRuntime/);
  assert.match(script, /application\/json/);
  assert.doesNotMatch(script, /localStorage\.clear\(|caches\.delete\(/);
});

test("audit center requires owner authorization and second factor when configured", () => {
  assert.match(script, /api\/v1\/owner\/mfa-check/);
  assert.match(script, /currentLevel!=="aal2"/);
  assert.match(script, /owner_only/);
});

test("legacy service worker is retired and does not cache offline pages", () => {
  assert.match(worker, /registration\.unregister/);
  assert.doesNotMatch(worker, /addEventListener\("fetch"/);
});
