import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const expected = [
  "architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity",
  "software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering",
  "electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design",
  "photography","arts-drawing","film-production","education","game-development","business-marketing",
  "transport-automotive","geography-urban-planning"
];

test("one unified workspace shell exists and references its own assets", () => {
  const html = read("workspace.html");
  assert.match(html, /workspace\.css/);
  assert.match(html, /workspace\.js/);
  assert.match(html, /id="specialty"/);
  assert.match(html, /id="program"/);
  assert.match(html, /id="switchProgram"/);
  assert.match(html, /id="activityToggle"/);
  assert.match(html, /id="tools"/);
  assert.match(html, /id="mode"/);
  assert.match(html, /id="canvas"/);
  assert.equal(existsSync(new URL("../studio-preview.html", import.meta.url)), false);
  assert.equal(existsSync(new URL("../studio-preview.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../studio-preview.css", import.meta.url)), false);
});

test("all 24 approved specialties have a dedicated workspace profile", () => {
  const js = read("workspace.js");
  const actual = [...js.matchAll(/^\["([^"]+)",/gm)].map((match) => match[1]);
  assert.deepEqual(actual, expected);
});

test("specialty switching updates tools, modes, units and resources", () => {
  const js = read("workspace.js");
  for (const token of ["function setupSpecialty", 'current[5].forEach', 'current[6].map', 'current[7].map', 'current[3]']) {
    assert.ok(js.includes(token), "missing specialty configuration behavior: " + token);
  }
});

test("workspace provides local save, undo/redo and SVG import/export", () => {
  const js = read("workspace.js");
  for (const token of ["LOVAStorage.saveProject", "function exportSvg", 'addEventListener("click"', 'future.push', 'DOMParser']) {
    assert.ok(js.includes(token), "missing editing capability: " + token);
  }
});

test("new projects and project cards route to the unified workspace", () => {
  assert.match(read("create.js"), /workspace\.html\?id=/);
  assert.match(read("app.js"), /workspace\.html\?id=/);
});

test("offline shell caches the workspace assets", () => {
  const sw = read("sw.js");
  for (const path of ["workspace.html","workspace.css","workspace.js"]) assert.ok(sw.includes(path));
});

test("program switcher offers specialty-specific choices and resets on specialty change", () => {
  const js = read("workspace.js");
  assert.match(js, /const programsBySpecialty=/);
  assert.match(js, /activeProgram="";setupSpecialty/);
  assert.match(js, /recordActivity\("تم تبديل البرنامج إلى "/);
  assert.match(js, /project\.program=activeProgram/);
});

test("workspace activity center stores a bounded local activity log", () => {
  const js = read("workspace.js");
  assert.match(js, /lova\.workspace\.activity/);
  assert.match(js, /entries\.slice\(0,30\)/);
  assert.match(js, /function renderActivity/);
});


test("workspace supports authenticated cloud save and restore", () => {
  const workspace = read("workspace.js");
  const cloud = read("cloud-projects.mjs");
  const app = read("app.js");
  assert.match(workspace, /saveCloudProject/);
  assert.match(workspace, /getCloudProject/);
  assert.match(workspace, /حُفظ محلياً وسحابياً/);
  assert.match(cloud, /\.from\("lova_projects"\)/);
  assert.match(cloud, /user_id: session\.user\.id/);
  assert.match(cloud, /workspace_state:/);
  assert.match(cloud, /uploadMedia\(file, session\)/);
  assert.match(cloud, /deleteMedia\(file\)/);
  assert.match(cloud, /readProjectFile/);
  assert.match(cloud, /export async function deleteCloudProject/);
  assert.match(cloud, /filePath\.startsWith\(prefix\)/);
  assert.match(cloud, /\.eq\("user_id", session\.user\.id\)/);
  assert.match(app, /listCloudProjects/);
  assert.match(app, /deleteCloudProject/);
  assert.match(app, /حذف المشروع وملفه السحابي/);
  assert.match(app, /محفوظ سحابياً/);
});

test("workspace, cloud projects and media client share one Supabase publishable key", () => {
  const sources = ["workspace.js", "cloud-projects.mjs", "media-client.mjs"].map(read);
  const keys = sources.map(source => source.match(/SUPABASE_KEY\s*=\s*"([^"]+)"/)?.[1]);
  assert.ok(keys.every(Boolean), "each Supabase client must declare its publishable key");
  assert.equal(new Set(keys).size, 1, "all workspace modules must use the same Supabase publishable key");
});


test("all LOVA entry points use the same valid Supabase publishable key", () => {
  const sources = ["account.js", "catalog-service.mjs", "workspace.js", "cloud-projects.mjs", "media-client.mjs", "owner.js", "audit.js"].map(read);
  const keys = sources.map(source => source.match(/(?:SUPABASE_PUBLISHABLE_KEY|SUPABASE_KEY)\s*=\s*"([^"]+)"/)?.[1]);
  assert.ok(keys.every(Boolean), "each entry point must declare its Supabase publishable key");
  assert.equal(new Set(keys).size, 1, "all LOVA entry points must use the same Supabase publishable key");
  assert.ok(keys[0].startsWith("sb_publishable_"), "the shared key must be a Supabase publishable key");
  assert.equal(keys[0], "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG", "the shared key must exactly match the active Supabase project key");
});


test("project save is local-first, Supabase-authorized, then stored in ImageKit and indexed in Supabase", () => {
  const workspace = read("workspace.js");
  const cloud = read("cloud-projects.mjs");
  const media = read("media-client.mjs");
  const saveStart = workspace.indexOf("async function save()");
  const saveEnd = workspace.indexOf("function exportSvg", saveStart);
  const saveBlock = workspace.slice(saveStart, saveEnd);
  const localSave = saveBlock.indexOf("await window.LOVAStorage.saveProject(project)");
  const localFallback = saveBlock.indexOf("localStorage.setItem(");
  const cloudSave = saveBlock.indexOf("saveCloudProject(project)");
  assert.ok(localSave >= 0 && localFallback > localSave);
  assert.ok(saveBlock.indexOf("return;") < cloudSave, "local-save failure must stop cloud upload");
  assert.ok(cloudSave > localFallback, "cloud upload must begin only after local save");
  const imageKitUpload = cloud.indexOf("uploadMedia(file, session)");
  const metadataTable = cloud.indexOf('.from("lova_projects")', imageKitUpload);
  const metadataWrite = cloud.indexOf(".upsert(row)");
  assert.ok(imageKitUpload >= 0 && metadataTable > imageKitUpload && metadataWrite > metadataTable);
  assert.ok(media.indexOf('request("/api/v1/media/auth"') < media.indexOf("https://upload.imagekit.io/api/v1/files/upload"));
  assert.ok(media.includes('form.append("folder",folder)'));
  assert.ok(media.includes('"/lova/"+session.user.id'));
});
