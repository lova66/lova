import fs from "node:fs/promises";
import assert from "node:assert/strict";
const read=path=>fs.readFile(new URL("../"+path,import.meta.url),"utf8");
const [home,app,create,createJs,storage,workspace,workspaceJs,workspaceCss,sw,ownerHtml,ownerGuard,ownerSettings]=await Promise.all([
  read("index.html"),read("app.js"),read("create.html"),read("create.js"),read("storage.js"),
  read("workspace.html"),read("workspace.js"),read("workspace.css"),read("sw.js"),
  read("owner.html"),read("owner-preview-guard.js"),read("owner-workspace.js")
]);
assert.equal((app.match(/\{slug:"[^"]+"/g)||[]).length,24,"Home fallback must contain exactly 24 specialties.");
assert.equal((createJs.match(/\{slug:"[^"]+"/g)||[]).length,24,"Project creation fallback must contain exactly 24 specialties.");
assert.match(home,/href="\.\/workspace\.html"/,"Homepage must expose the unified workspace.");
assert.match(home,/href="\.\/workspace\.html">مساحة العمل</,"Homepage must provide a visible workspace action.");
assert.match(createJs,/workspace\.html\?id=/,"New projects must route into the workspace.");
assert.match(app,/workspace\.html\?id=/,"Saved project cards must route into the workspace.");
assert.match(workspace,/workspace\.css/);
assert.match(workspace,/workspace\.js/);
assert.match(workspace,/owner-preview-guard\.js/);
assert.match(workspaceJs,/function setupSpecialty/);
assert.match(ownerHtml,/owner-workspace\.js/);
assert.match(ownerGuard,/api\/v1\/owner\/mfa-check/);
assert.match(ownerSettings,/lova\.owner\.workspace\.settings/);
assert.ok(storage.includes("indexedDB.open"),"Local project storage must remain available.");
assert.ok((await read("specialty-tools.js")).length>100000,"Shared specialty tool engine must remain available.");
for(const path of ["studio-preview.html","studio-preview.js","studio-preview.css","workspace-v2.css","workspace-cloud-sync.mjs"]){
  await assert.rejects(fs.access(new URL("../"+path,import.meta.url)),path+" must be absent from the repository.");
}
for(const path of ["workspace.html","workspace.css","workspace.js","owner.html","owner.js","owner-workspace.js","owner-preview-guard.js"])assert.ok(sw.includes(path),path+" must be cached for offline shell access.");
console.log("LOVA validation passed: 24 specialties, unified workspace routing, owner access guard, local storage and offline shell.");
