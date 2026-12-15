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
  assert.match(html, /workspace-v2\\.css\\?v=20261215-fresh-shell-v1/);
  assert.doesNotMatch(html, /workspace-redesign\\.css/);
  assert.match(html, /class="app-page lova-workspace-v2"/);
});

test("workspace keeps the live project engine and every required control target", () => {
  const htmlIds = new Set([...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]));
  const jsIds = [...workspace.matchAll(/getElementById\\(["']([^"']+)["']\\)/g)].map(match => match[1]);
  for (const id of jsIds) assert.ok(htmlIds.has(id), "missing workspace control target: " + id);
  assert.match(html, /id="drawingCanvas"/);
  assert.match(html, /id="integratedEditorStage"/);
  assert.match(html, /id="specialtyToolsGrid"/);
  assert.match(tools, /function enterProgramChrome/);
});

test("desktop workspace uses three functional columns and a centered editor viewport", () => {
  assert.match(css, /grid-template-columns:minmax\\(285px,clamp\\(285px,19vw,350px\\)\\) minmax\\(0,1fr\\) minmax\\(300px,clamp\\(300px,20vw,370px\\)\\)/);
  assert.match(css, /grid-template-areas:"topbar topbar topbar" "specialties specialties specialties" "sidebar main inspector"/);
  assert.match(css, /\\.canvas-shell\\{/);
  assert.match(css, /\\.workspace-program-switcher\\{/);
});

test("mobile workspace becomes a scrollable single-column workbench", () => {
  assert.match(css, /@media\\(max-width:760px\\)/);
  assert.match(css, /\\.workbench\\{display:flex!important;flex-direction:column/);
  assert.match(css, /\\.canvas-shell\\{min-height:52vh/);
});

test("new shell preserves the LOVA olive, beige and orange palette", () => {
  assert.match(css, /--lova-olive:#687747/);
  assert.match(css, /--lova-beige:#f2ecdf/);
  assert.match(css, /--lova-orange:#df7d35/);
});

test("old redesign stylesheet is no longer loaded and project controls remain present", () => {
  assert.doesNotMatch(html, /workspace-redesign\\.css/);
  for (const id of ["exportProject","exportCanvas","projectNotes","projectFileInput","refreshVersions","undoCanvas","redoCanvas"]) {
    assert.equal((html.match(new RegExp('id="' + id + '"',"g")) || []).length, 1);
  }
});
