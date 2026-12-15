import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, css, tools] = await Promise.all([
  readFile(new URL("../workspace.html", import.meta.url), "utf8"),
  readFile(new URL("../workspace.css", import.meta.url), "utf8"),
  readFile(new URL("../specialty-tools.js", import.meta.url), "utf8")
]);

test("shared workspace exposes one functional command bar with unique history controls", () => {
  assert.match(html, /class="workspace-commandbar"/);
  assert.equal((html.match(/id="undoCanvas"/g) || []).length, 1);
  assert.equal((html.match(/id="redoCanvas"/g) || []).length, 1);
  assert.match(html, /id="undoCanvas"[^>]*disabled/);
  assert.match(html, /id="redoCanvas"[^>]*disabled/);
});

test("workspace keeps project navigation, specialty modes and a central editing viewport", () => {
  assert.match(html, /class="work-sidebar"/);
  assert.match(html, /class="workspace-switcher"/);
  assert.match(html, /class="canvas-shell"/);
  assert.match(html, /id="integratedEditorStage"/);
  assert.match(html, /id="specialtyToolsGrid"/);
  assert.match(tools, /function enterProgramChrome/);
});

test("workspace frame has ordered collapsible groups and responsive mobile layout", () => {
  assert.match(css, /\.work-sidebar details>summary/);
  assert.match(css, /\.workspace-commandbar/);
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(css, /grid-template-columns:minmax\(218px,248px\) minmax\(0,1fr\)/);
});

test("workspace styling preserves the olive, beige and orange design system", () => {
  assert.match(css, /#687747/);
  assert.match(css, /#f1ecdf/);
  assert.match(css, /#d27a36/);
});


test("unified workspace includes a visible home route and dedicated contextual inspector", () => {
  assert.match(html, /class="workspace-home-link"[^>]*href="\.\/index\.html"/);
  assert.match(html, /العودة إلى الرئيسية/);
  assert.match(html, /class="workspace-inspector"/);
  assert.match(html, /id="inspectorProjectName"/);
  assert.match(html, /id="inspectorSaveState"/);
  assert.equal((html.match(/id="brushColor"/g) || []).length, 1);
  assert.equal((html.match(/id="brushSize"/g) || []).length, 1);
  assert.match(css, /grid-template-areas:"tools canvas inspector"/);
  assert.match(css, /@media\(max-width:650px\)/);
});


test("program switcher and drawing tools live in the right rail, not the central editing viewport", () => {
  const right = html.slice(html.indexOf('class="workspace-inspector"'), html.indexOf('</aside>', html.indexOf('class="workspace-inspector"')));
  const center = html.slice(html.indexOf('<section class="work-main"'), html.indexOf('<aside class="workspace-inspector"'));
  assert.ok(right.indexOf('class="workspace-switcher"') < right.indexOf('class="draw-tool-drawer"'));
  assert.match(html, /class="workspace-topbar"/);
  assert.match(html, /class="workspace-bottom-bar"/);
  assert.doesNotMatch(center, /workspace-switcher|mode-tool-panel|image-tools|specialty-tools-panel|workspace-commandbar/);
  assert.match(css, /grid-template-areas:"topbar topbar topbar" "tools canvas inspector"/);
});
