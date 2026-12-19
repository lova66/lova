import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("LOVA requires an active internet connection and does not register offline workers", async () => {
  const source = await readFile(new URL("../pwa.js", import.meta.url), "utf8");
  assert.match(source, /تتطلب LOVA اتصالاً نشطاً/);
  assert.match(source, /لا يوجد وضع عمل دون اتصال/);
  assert.match(source, /getRegistrations\(\)/);
  assert.match(source, /unregister\(\)/);
  assert.match(source, /caches\.delete/);
  assert.doesNotMatch(source, /serviceWorker\.register/);
});

test("legacy service worker has no cache-first or offline fetch fallback", async () => {
  const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(source, /self\.registration\.unregister/);
  assert.match(source, /Intentionally no fetch handler/);
  assert.doesNotMatch(source, /addEventListener\("fetch"/);
  assert.match(source, /caches\.delete/);
});

test("online catalog client connects to Supabase and keeps no offline catalog fallback", async () => {
  const source = await readFile(new URL("../catalog-service.mjs", import.meta.url), "utf8");
  assert.match(source, /leagipruoiurxmmfjnli\.supabase\.co/);
  assert.match(source, /createClient/);
  assert.doesNotMatch(source, /FALLBACK_SPECIALTIES|offline-catalog/);
});

test("project creation, workspace editing, and project library use cloud storage as the source of truth", async () => {
  const create = await readFile(new URL("../create.js", import.meta.url), "utf8");
  const workspace = await readFile(new URL("../workspace.js", import.meta.url), "utf8");
  const library = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(create, /saveCloudProject\(project\)/);
  assert.match(create, /listCloudProjects\(\)/);
  assert.doesNotMatch(create, /LOVAStorage\.saveProject/);
  assert.match(workspace, /getCloudProject\(projectId\)/);
  assert.match(workspace, /saveCloudProject\(currentProject\)/);
  assert.doesNotMatch(workspace, /LOVAStorage\.saveProject/);
  assert.match(library, /listCloudProjects\(\)/);
  assert.match(library, /saveCloudProject\(/);
  assert.doesNotMatch(library, /LOVAStorage\.getProjects/);
});
