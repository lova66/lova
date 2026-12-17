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


test("workspace supports device-local save and portable project export", () => {
  const workspace = read("workspace.js");
  assert.match(workspace, /await window\.LOVAStorage\.saveProject\(project\)/);
  assert.match(workspace, /function exportProjectFile\(\)/);
  assert.match(workspace, /\.lova\.json/);
  assert.doesNotMatch(workspace, /saveCloudProject|getCloudProject|uploadMedia|deleteMedia|ImageKit/);
});

test("workspace does not require a cloud project client", () => {
  const workspace = read("workspace.js");
  assert.doesNotMatch(workspace, /SUPABASE_KEY|createClient|cloud-projects|media-client/);
});

test("remaining account and admin entry points use the active Supabase publishable key", () => {
  const sources = ["account.js", "catalog-service.mjs", "owner.js", "audit.js"].map(read);
  const keys = sources.map(source => source.match(/(?:SUPABASE_PUBLISHABLE_KEY|SUPABASE_KEY)\\s*=\\s*"([^"]+)"/)?.[1]);
  assert.ok(keys.every(Boolean), "each account/admin entry point must declare its publishable key");
  assert.equal(new Set(keys).size, 1, "account/admin entry points must use the same project key");
  assert.ok(keys[0].startsWith("sb_publishable_"));
});

test("project save is device-only and stops cleanly when local save fails", () => {
  const workspace = read("workspace.js");
  const saveStart = workspace.indexOf("async function save()");
  const saveEnd = workspace.indexOf("function exportSvg", saveStart);
  const saveBlock = workspace.slice(saveStart, saveEnd);
  assert.ok(saveBlock.includes("await window.LOVAStorage.saveProject(project)"));
  assert.ok(saveBlock.includes("localStorage.setItem("));
  assert.doesNotMatch(saveBlock, /saveCloudProject|fetch\(|supabase|ImageKit|Tigris|Yeap/);
  assert.match(saveBlock, /تعذر الحفظ على هذا الجهاز/);
});

mport test from "node:test";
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


test("workspace supports device-local save and portable project export", () => {
  const workspace = read("workspace.js");
  assert.match(workspace, /await window\.LOVAStorage\.saveProject\(project\)/);
  assert.match(workspace, /function exportProjectFile\(\)/);
  assert.match(workspace, /\.lova\.json/);
  assert.doesNotMatch(workspace, /saveCloudProject|getCloudProject|uploadMedia|deleteMedia|ImageKit/);
});

test("workspace does not require a cloud project client", () => {
  const workspace = read("workspace.js");
  assert.doesNotMatch(workspace, /SUPABASE_KEY|createClient|cloud-projects|media-client/);
});

test("remaining account and admin entry points use the active Supabase publishable key", () => {
  const sources = ["account.js", "catalog-service.mjs", "owner.js", "audit.js"].map(read);
  const keys = sources.map(source => source.match(/(?:SUPABASE_PUBLISHABLE_KEY|SUPABASE_KEY)\\s*=\\s*"([^"]+)"/)?.[1]);
  assert.ok(keys.every(Boolean), "each account/admin entry point must declare its publishable key");
  assert.equal(new Set(keys).size, 1, "account/admin entry points must use the same project key");
  assert.ok(keys[0].startsWith("sb_publishable_"));
});

test("project save remains local-first and blocks cloud sync until Tigris or Yeap is verified", () => {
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
  const providerGate = media.indexOf("الحفظ السحابي متوقف مؤقتاً");
  const uploadCall = cloud.indexOf("uploadMedia(file, session)");
  const metadataWrite = cloud.indexOf(".upsert(row,");
  assert.ok(providerGate >= 0, "cloud upload must remain blocked until a provider is verified");
  assert.ok(uploadCall >= 0 && metadataWrite > uploadCall, "metadata must not be written before the provider upload succeeds");
  assert.doesNotMatch(media, /upload\.imagekit\.io/);
});


// Storage provider rollout CI trigger: validate the new provider verification gate.
