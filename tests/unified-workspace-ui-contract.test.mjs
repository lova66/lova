import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, css, tools, workspace] = await Promise.all([
  readFile(new URL("../workspace.html", import.meta.url), "utf8"),
  readFile(new URL("../workspace-v2.css", import.meta.url), "utf8"),
  readFile(new URL("../specialty-tools.js", import.meta.url), "utf8"),
  readFile(new URL("../workspace.js", import.meta.url), "utf8")
]);

test("fresh workspace shell replaces the previous redesign stylesheet", () => {
  assert.ok(html.includes("workspace-v2.css?v=20261215-top-tools-switcher-v2"));
  assert.ok(!html.includes("workspace-redesign.css"));
  assert.ok(html.includes('class="app-page lova-workspace-v2"'));
});

test("workspace keeps the live project engine and every required control target", () => {
  const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const jsIds = [...workspace.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map(match => match[1]);
  for (const id of jsIds) assert.ok(htmlIds.has(id), "missing workspace control target: " + id);
  assert.ok(html.includes('id="drawingCanvas"'));
  assert.ok(html.includes('id="integratedEditorStage"'));
  assert.ok(html.includes('id="specialtyToolsGrid"'));
  assert.ok(tools.includes("function enterProgramChrome"));
});

test("desktop workspace uses three functional columns and a centered editor viewport", () => {
  assert.ok(css.includes("grid-template-columns:minmax(285px,clamp(285px,19vw,350px)) minmax(0,1fr) minmax(300px,clamp(300px,20vw,370px))"));
  assert.ok(css.includes('grid-template-areas:"topbar topbar topbar" "specialties specialties specialties" "sidebar main inspector"'));
  assert.ok(css.includes(".canvas-shell{"));
  assert.ok(css.includes(".workspace-program-switcher{"));
  assert.ok(html.indexOf("workspace-file-group") < html.indexOf("workspace-program-switcher"));
  assert.ok(html.indexOf("workspace-program-switcher") < html.indexOf("draw-tool-drawer"));
  assert.ok(css.includes(".draw-tool-drawer-body .tool-palette-grid{display:flex;"));
});

test("mobile workspace becomes a scrollable single-column workbench", () => {
  assert.ok(css.includes("@media(max-width:760px)"));
  assert.ok(css.includes(".workbench{display:flex!important;flex-direction:column"));
  assert.ok(css.includes(".canvas-shell{min-height:52vh"));
});

test("new shell preserves the LOVA olive, beige and orange palette", () => {
  assert.ok(css.includes("--lova-olive:#687747"));
  assert.ok(css.includes("--lova-beige:#f2ecdf"));
  assert.ok(css.includes("--lova-orange:#df7d35"));
});

test("old redesign stylesheet is no longer loaded and project controls remain present", () => {
  assert.ok(!html.includes("workspace-redesign.css"));
  for (const id of ["exportProject","exportCanvas","projectNotes","projectFileInput","refreshVersions","undoCanvas","redoCanvas"]) {
    assert.equal((html.match(new RegExp('id="' + id + '"',"g")) || []).length, 1);
  }
});
