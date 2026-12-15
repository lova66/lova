import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, css, redesign, tools, workspace] = await Promise.all([
  readFile(new URL("../workspace.html", import.meta.url), "utf8"),
  readFile(new URL("../workspace.css", import.meta.url), "utf8"),
  readFile(new URL("../workspace-redesign.css", import.meta.url), "utf8"),
  readFile(new URL("../specialty-tools.js", import.meta.url), "utf8"),
  readFile(new URL("../workspace.js", import.meta.url), "utf8")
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
  assert.match(css, /grid-template-areas:"topbar topbar topbar" "specialties specialties specialties" "inspector canvas tools"/);
  assert.match(css, /@media\(max-width:650px\)/);
});


test("program switcher stays in the top ribbon above the central editing viewport", () => {
  const topbarStart = html.indexOf('class="workspace-topbar"');
  const topbarEnd = html.indexOf('</details>', topbarStart);
  const topbar = html.slice(topbarStart, topbarEnd);
  const center = html.slice(html.indexOf('<section class="work-main"'), html.indexOf('<aside class="workspace-inspector"'));
  const projectRail = html.slice(html.indexOf('class="work-sidebar"'), html.indexOf('</aside>', html.indexOf('class="work-sidebar"')));
  assert.ok(topbar.indexOf('class="workspace-switcher"') >= 0);
  assert.ok(topbar.indexOf('class="workspace-program-switcher"') >= 0);
  assert.match(projectRail, /ملفات المشروع والتنقل/);
  assert.match(html, /class="workspace-bottom-bar"/);
  assert.doesNotMatch(center, /workspace-switcher|mode-tool-panel|image-tools|specialty-tools-panel|workspace-commandbar/);
  assert.match(redesign, /\.workspace-program-switcher/);
});


test("Model A keeps only the live canvas and collapsible bottom bar in the center", () => {
  const start = html.indexOf('<section class="work-main">');
  const end = html.indexOf('<aside class="workspace-inspector"', start);
  const center = html.slice(start, end);
  assert.match(center, /class="canvas-shell"[\s\S]*id="drawingCanvas"/);
  assert.match(center, /id="decor3dViewport"/);
  assert.match(center, /class="workspace-bottom-bar"/);
  assert.doesNotMatch(center, /work-title-row|workspace-switcher|mode-tool-panel|image-tools|specialty-tools-panel|workspace-commandbar/);
  assert.equal((html.match(/id="drawingCanvas"/g) || []).length, 1);
  assert.equal((html.match(/id="decor3dViewport"/g) || []).length, 1);
  assert.equal((html.match(/id="projectNotes"/g) || []).length, 1);
});
test("Model A keeps both side rails independently collapsible and program switcher in the top ribbon", () => {
  const topbarStart = html.indexOf('class="workspace-topbar"');
  const topbarEnd = html.indexOf('</details>', topbarStart);
  const topbar = html.slice(topbarStart, topbarEnd);
  assert.match(html, /class="workspace-rail-fold" open/);
  assert.ok(topbar.indexOf('class="workspace-program-switcher"') >= 0);
  assert.match(redesign, /\.workspace-program-switcher/);
  assert.match(css, /\.workbench:has\(\.workspace-inspector \.workspace-rail-fold:not\(\[open\]\)\)/);
});


test("laptop IDE layout uses the requested 1920px and 1366px side rail widths", () => {
  assert.match(css, /grid-template-columns:340px minmax\(0,1fr\) 340px/);
  assert.match(css, /grid-template-columns:260px minmax\(0,1fr\) 260px/);
  assert.match(html, /class="workspace-specialty-tabs"/);
  assert.match(html, /id="workspaceCursorX"/);
  assert.match(html, /id="workspaceCursorY"/);
});


test("device detection adapts workspace profile on load, resize and orientation changes", () => {
  assert.match(workspace, /function detectAndAdaptWorkspace\(\)/);
  assert.match(workspace, /navigator\.maxTouchPoints/);
  assert.match(workspace, /matchMedia\("\(pointer: coarse\)"\)/);
  assert.match(workspace, /dataset\.device=device/);
  assert.match(workspace, /dataset\.orientation=orientation/);
  assert.match(workspace, /addEventListener\("resize"/);
  assert.match(workspace, /addEventListener\("orientationchange"/);
  assert.match(workspace, /addEventListener\("pageshow"/);
  assert.match(workspace, /LOVADeviceProfile/);
});


test("final responsive override keeps tools left, canvas centered and project files right on laptop, then stacks rails on touch layouts", () => {
  assert.match(redesign, /grid-template-areas:"topbar topbar topbar" "specialties specialties specialties" "tools canvas files"/);
  assert.ok(redesign.includes(".workbench>.work-sidebar{grid-area:files"));
  assert.ok(redesign.includes(".workbench>.workspace-inspector{grid-area:tools"));
  assert.match(redesign, /grid-template-areas:"topbar" "specialties" "tools" "files" "canvas"/);
});


test("workspace assets use a fresh cache key after responsive layout corrections", () => {
  assert.ok(html.includes("workspace.css?v=20261215-ide-1920-v8"));
  assert.ok(html.includes("workspace.js?v=20261215-ide-1920-v8"));
  assert.ok(html.includes("workspace=ide-1920-v8"));
});


test("approved laptop workspace dimensions preserve the existing editors and project rails", () => {
  assert.ok(html.includes("workspace-redesign.css?v=20261215-laptop-layout-v5"));
  assert.match(redesign, /height:56px;min-height:56px;max-height:56px/);
  assert.match(redesign, /grid-template-rows:44px 40px minmax\(0,1fr\)/);
  assert.match(redesign, /grid-template-columns:340px minmax\(0,1fr\) 340px/);
  assert.match(redesign, /grid-template-columns:260px minmax\(0,1fr\) 260px/);
  assert.match(redesign, /height:32px;min-height:32px;max-height:32px/);
  assert.match(redesign, /background-size:20px 20px,20px 20px,100px 100px,100px 100px/);
  assert.match(redesign, /grid-template-areas:"topbar topbar topbar" "specialties specialties specialties" "tools canvas files"/);
  assert.match(html, /id="drawingCanvas"/);
  assert.match(html, /id="integratedEditorStage"/);
  assert.match(html, /id="projectTaskList"/);
  assert.match(html, /id="projectFileList"/);
});
