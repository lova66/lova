import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FALLBACK_SPECIALTIES } from "../offline-catalog.mjs";
import { listSpecializations, listTools } from "../catalog-service.mjs";

test("offline specialty catalog preserves the exact 24 approved fields", () => {
  assert.equal(FALLBACK_SPECIALTIES.length, 24);
  assert.equal(new Set(FALLBACK_SPECIALTIES.map(item => item.slug)).size, 24);
  assert.ok(FALLBACK_SPECIALTIES.every(item => item.slug && item.name_ar && item.name_en));
  assert.equal(FALLBACK_SPECIALTIES.some(item => /law|political/i.test(item.slug + " " + item.name_en)), false);
});

test("catalog falls back safely when Supabase endpoints are unreachable", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError("network unavailable"); };
  try {
    const rows = await listSpecializations();
    assert.equal(rows.length, 24);
    assert.deepEqual(await listTools(), []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("offline service worker precaches the first-visit app shell and never caches cross-origin API responses", async () => {
  const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  for (const asset of ["./index.html", "./create.html", "./storage.js", "./app.js", "./create.js", "./offline-catalog.mjs", "./backup-utils.mjs", "./embedded-assistant.mjs", "./embedded-assistant.css", "./workspace-assistant.mjs", "./specialty-tools.js", "./workspace-program-loader.mjs", "./environment-energy-engine.mjs"]) {
    assert.ok(source.includes(asset), "missing offline shell asset: " + asset);
  }
  assert.match(source, /url\.origin !== self\.location\.origin/);
  assert.match(source, /request\.mode === "navigate"/);
  assert.ok(source.includes("./vendor/supabase.js"));
  for (const modulePath of ["account.js", "owner.js", "catalog-service.mjs"]) {
    const moduleSource = await readFile(new URL("../" + modulePath, import.meta.url), "utf8");
    assert.doesNotMatch(moduleSource, /https:\/\/esm\.sh\/@supabase/);
    assert.match(moduleSource, /vendor\/supabase\.js/);
  }
  for (const page of ["index.html", "create.html"]) {
    const html = await readFile(new URL("../" + page, import.meta.url), "utf8");
    assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
    assert.match(html, /manifest\.webmanifest/);
    assert.match(html, /pwa\.js/);
  }
});

test("offline shell keeps optional services from blocking installation and serves cached pages first", async () => {
  const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(source, /CORE_SHELL/);
  const core = source.split("const CORE_SHELL = [")[1]?.split("];")[0] || "";
  assert.ok(core.includes("./account.html"), "account page must be cached for offline navigation");
  for (const asset of ["./specialties.html","./projects.html","./brand-refresh.css","./site-redesign.css","./design-system.css","./account-create-redesign.css","./owner-redesign.css","./workspace-studio.css","./workspace-layout.mjs","./specialty-tools.js","./lova-interface-system.css"]) {
    assert.ok(core.includes(asset), "missing offline design/page asset: " + asset);
  }
  assert.match(source, /lova-offline-shell-v20/);
  assert.ok(core.includes("./backup-utils.mjs"), "backup module must be cached because app.js imports it");
  assert.match(source, /OPTIONAL_SHELL/);
  assert.match(source, /Promise\.allSettled\(OPTIONAL_SHELL/);
  assert.match(source, /const cached = await caches\.match\(request\)/);
  assert.match(source, /if \(cached\) \{/);
  assert.match(source, /event\.waitUntil\(refreshRequest\(request\)\)/);
  assert.match(source, /Never cache cross-origin responses/);
  assert.match(source, /url\.origin !== self\.location\.origin/);
});


test("PWA clients reload once when a fresh service worker takes control", async () => {
  const source = await readFile(new URL("../pwa.js", import.meta.url), "utf8");
  assert.match(source, /addEventListener\("controllerchange"/);
  assert.match(source, /refreshingAfterUpdate/);
  assert.match(source, /window\.location\.reload\(\)/);
  assert.match(source, /updateViaCache:\s*"none"/);
  assert.match(source, /registration\.update\(\)/);
});
