import fs from "node:fs/promises";
import assert from "node:assert/strict";
const read=path=>fs.readFile(new URL("../"+path,import.meta.url),"utf8");
const [home,app,create,createJs,storage]=await Promise.all([
  read("index.html"),read("app.js"),read("create.html"),read("create.js"),read("storage.js")
]);
assert.equal((app.match(/\{slug:"[^"]+"/g)||[]).length,24,"Home fallback must contain exactly 24 specialties.");
assert.equal((createJs.match(/\{slug:"[^"]+"/g)||[]).length,24,"Project creation fallback must contain exactly 24 specialties.");
assert.ok(!/(?:workspace\.html|workspace-v2\.css|workspace\.js|workspace-cloud-sync\.mjs)/i.test([home,app,create,createJs].join("\n")),"Retired workspace assets must not be referenced.");
assert.ok(!/مساحة العمل|مساحة عمل|بيئة العمل|لوحة العمل/i.test([home,create].join("\n")),"Retired workspace wording must not appear in live pages.");
assert.ok(createJs.includes('location.href="./index.html#myProjects"'),"Saving a project must return to the project list.");
assert.ok(storage.includes("indexedDB.open"),"Local project storage must remain available.");
assert.ok((await read("specialty-tools.js")).length>100000,"Shared specialty tool engine must remain available.");
for(const path of ["workspace.html","workspace-v2.css","workspace.js","workspace-cloud-sync.mjs","docs/WORKSPACE_DESIGN_24.md"]){
  await assert.rejects(fs.access(new URL("../"+path,import.meta.url)),path+" must be absent from the repository.");
}
console.log("LOVA platform validation passed: 24 specialties, local project storage, no workspace interface or routes.");
