import fs from "node:fs/promises";
import assert from "node:assert/strict";

const read = path => fs.readFile(new URL("../" + path, import.meta.url), "utf8");
const [
  home, app, create, createJs, workspace, workspaceJs, sw, pwa,
  ownerHtml, ownerGuard, ownerSettings, catalog, cloudProjects
] = await Promise.all([
  read("index.html"), read("app.js"), read("create.html"), read("create.js"),
  read("workspace.html"), read("workspace.js"), read("sw.js"), read("pwa.js"),
  read("owner.html"), read("owner-preview-guard.js"), read("owner-workspace.js"),
  read("catalog-service.mjs"), read("cloud-projects.mjs")
]);

// The current approved architecture is cloud-first: the active 24-specialty
// catalog and project records are loaded from Supabase, with no offline catalog
// or local project-storage fallback.
assert.match(catalog, /from\("lova_specializations"\)/);
assert.match(catalog, /rows\.length !== 24/);
assert.doesNotMatch(catalog, /FALLBACK_SPECIALTIES|offline-catalog/);
assert.match(app, /listSpecializations\(\)/);
assert.match(app, /listCloudProjects\(\)/);
assert.match(createJs, /listSpecializations\(\)/);
assert.match(createJs, /saveCloudProject\(project\)/);
assert.match(cloudProjects, /export async function saveCloudProject/);
assert.match(cloudProjects, /export async function getCloudProject/);
assert.match(cloudProjects, /export async function listCloudProjects/);
assert.doesNotMatch(app, /LOVAStorage\.getProjects|LOVAStorage\.saveProject/);
assert.doesNotMatch(createJs, /LOVAStorage\.saveProject/);
assert.doesNotMatch(workspaceJs, /LOVAStorage\.saveProject/);

assert.match(home, /href="\.\/workspace\.html"/, "Homepage must expose the unified workspace.");
assert.match(home, /href="\.\/workspace\.html">مساحة العمل</, "Homepage must provide a visible workspace action.");
assert.match(createJs, /workspace\.html\?id=/, "New projects must route into the workspace.");
assert.match(app, /workspace\.html\?id=/, "Saved project cards must route into the workspace.");
assert.match(workspace, /workspace\.css/);
assert.match(workspace, /workspace\.js/);
assert.match(workspace, /owner-preview-guard\.js/);
assert.match(workspaceJs, /function setupSpecialty/);
assert.match(ownerHtml, /owner-workspace\.js/);
assert.match(ownerGuard, /api\/v1\/owner\/mfa-check/);
assert.match(ownerSettings, /lova\.owner\.workspace\.settings/);

// Legacy service workers are explicitly retired. No offline cache or fetch
// fallback may intercept the cloud-first app.
assert.match(pwa, /getRegistrations\(\)/);
assert.match(pwa, /unregister\(\)/);
assert.doesNotMatch(pwa, /serviceWorker\.register/);
assert.match(sw, /self\.registration\.unregister/);
assert.match(sw, /Intentionally no fetch handler/);
assert.doesNotMatch(sw, /addEventListener\("fetch"/);

assert.ok((await read("specialty-tools.js")).length > 100000, "Shared specialty tool engine must remain available.");
for (const path of [
  "studio-preview.html", "studio-preview.js", "studio-preview.css",
  "workspace-v2.css", "workspace-cloud-sync.mjs"
]) {
  await assert.rejects(fs.access(new URL("../" + path, import.meta.url)), path + " must be absent from the repository.");
}

console.log("LOVA validation passed: 24 cloud specialties, Supabase project storage, unified workspace routing, owner access guard, and retired offline workers.");
