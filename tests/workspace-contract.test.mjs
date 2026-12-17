import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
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
  for (const id of ["specialty","program","switchProgram","activityToggle","tools","mode","canvas","save","export"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing workspace control " + id);
  }
  assert.doesNotMatch(html, /id="saveMethod"|assetUpload|ImageKit|Cloud|سحابي/);
  assert.equal(existsSync(new URL("../studio-preview.html", import.meta.url)), false);
  assert.equal(existsSync(new URL("../studio-preview.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../studio-preview.css", import.meta.url)), false);
});

test("all 24 approved specialties have a dedicated workspace profile", () => {
  const js = read("workspace.js");
  const actual = [...js.matchAll(/^\["([^"]+)",/gm)].map(match => match[1]);
  assert.deepEqual(actual, expected);
});

test("specialty switching updates tools, modes, units and resources", () => {
  const js = read("workspace.js");
  for (const token of ["function setupSpecialty", "current[5].forEach", "current[6].map", "current[7].map", "current[3]"]) {
    assert.ok(js.includes(token), "missing specialty configuration behavior: " + token);
  }
});

test("workspace provides specialty-specific open-format export, undo/redo and SVG import/export", () => {
  const js = read("workspace.js");
  for (const token of ["async function save()", "LOVAStorage.saveProject(currentProject)", "async function exportProjectFile", "FORMAT_PROFILES", "extension:\"dxf\"", "extension:\"svg\"", "extension:\"png\"", "buildDxf()", "buildSvg()", "buildPngBlob()", "future.push", "DOMParser"]) {
    assert.ok(js.includes(token), "missing local editing capability: " + token);
  }
  assert.doesNotMatch(js, /saveCloudProject|getCloudProject|uploadMedia|deleteMedia|ImageKit|supabase/);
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

test("projects retain an editable recovery copy and export a discipline-appropriate interoperable format", () => {
  const workspace = read("workspace.js");
  const saveStart = workspace.indexOf("async function save()");
  const saveEnd = workspace.indexOf("function exportSvg", saveStart);
  const saveBlock = workspace.slice(saveStart, saveEnd);
  assert.ok(saveBlock.includes("await window.LOVAStorage.saveProject(currentProject)"));
  assert.ok(saveBlock.includes("await exportProjectFile({quiet:true})"));
  assert.ok(saveBlock.includes("async function exportProjectFile"));
  assert.doesNotMatch(saveBlock, /saveCloudProject|fetch\(|supabase|ImageKit|Tigris|Yeap|saveMethod/);
});


test("CAD ribbon commands remain horizontally grouped and do not wrap into vertical stacks", () => {
  const html = read("workspace.html");
  const css = read("workspace.css");
  assert.match(html, /class="ribbon-actions"/);
  assert.match(css, /\.app-editor-ribbon \.ribbon-actions\s*\{[^}]*flex-direction:row;flex-wrap:nowrap/s);
  assert.match(css, /\.app-editor-ribbon \.ribbon-group\s*\{[^}]*flex-wrap:nowrap/s);
});
