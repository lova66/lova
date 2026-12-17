import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("workspace follows the approved three-zone professional layout", () => {
  const html=read("workspace.html"), css=read("workspace.css");
  assert.match(html,/<main class="layout app-editor-layout">[\\s\\S]*class="panel left"[\\s\\S]*class="center"[\\s\\S]*class="panel right"/);
  assert.match(html,/id="treeItems"/);
  assert.match(html,/id="tools"/);
  assert.match(html,/id="inspector"/);
  assert.match(html,/id="mode"/);
  assert.match(html,/id="canvas"/);
  assert.match(css,/grid-template-columns:260px minmax\\(320px,1fr\\) 292px/);
  assert.match(css,/--olive:#596744/);
  assert.match(css,/--beige:#e9dfc9/);
  assert.match(css,/--orange:#d98a43/);
  assert.match(css,/@media\\(max-width:520px\\)/);
  assert.match(html,/class="ribbon-actions"/);
  assert.match(css,/\\.app-editor-ribbon \\.ribbon-actions\\s*\\{[^}]*flex-direction:row;flex-wrap:nowrap/s);
});

test("workspace preserves editing and project recovery hooks", () => {
  const html=read("workspace.html"), js=read("workspace.js");
  for(const id of ["save","export","newDoc","importSvg","exportJson","undo","redo","delete","gridToggle","zoomFit","activityToggle","specialty","program","switchProgram","mode","stroke","lineWidth"]) assert.ok(html.includes('id="'+id+'"'),"missing "+id);
  for(const token of ["async function save()","function exportSvg()","async function exportProjectFile","function setupSpecialty(slug)","LOVAStorage.saveProject(currentProject)","function recordActivity","buildDxf()","buildSvg()","buildPngBlob()"]) assert.ok(js.includes(token),"missing "+token);
});
