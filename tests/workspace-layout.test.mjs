import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("workspace follows the approved three-zone professional layout", () => {
  const html=read("workspace.html"), css=read("workspace.css");
  const mainAt=html.indexOf('<main class="layout app-editor-layout">');
  const leftAt=html.indexOf('class="panel left"',mainAt);
  const centerAt=html.indexOf('class="center"',leftAt);
  const rightAt=html.indexOf('class="panel right"',centerAt);
  assert.ok(mainAt>=0 && leftAt>mainAt && centerAt>leftAt && rightAt>centerAt, "workspace zones must be left, center, right");
  for (const id of ["treeItems","tools","inspector","mode","canvas","ribbon-actions"]) assert.ok(html.includes(id), "missing "+id);
  assert.ok(css.includes("grid-template-columns:260px minmax(320px,1fr) 292px"));
  assert.ok(css.includes("--olive:#596744"));
  assert.ok(css.includes("--beige:#e9dfc9"));
  assert.ok(css.includes("--orange:#d98a43"));
  assert.ok(css.includes(".app-editor-ribbon .ribbon-actions"));
  assert.ok(css.includes("flex-direction:row;flex-wrap:nowrap"));
  assert.ok(css.includes("@media(max-width:520px)"));
});

test("workspace preserves editing and project recovery hooks", () => {
  const html=read("workspace.html"), js=read("workspace.js");
  for(const id of ["save","export","newDoc","importSvg","exportJson","undo","redo","delete","gridToggle","zoomFit","activityToggle","specialty","program","switchProgram","mode","stroke","lineWidth"]) assert.ok(html.includes('id="'+id+'"'),"missing "+id);
  for(const token of ["async function save()","function exportSvg()","async function exportProjectFile","function setupSpecialty(slug)","LOVAStorage.saveProject(currentProject)","function recordActivity","buildDxf()","buildSvg()","buildPngBlob()"]) assert.ok(js.includes(token),"missing "+token);
});

test("mobile workspace panels are controlled by accessible toolbar buttons", () => {
  const html=read("workspace.html"), js=read("workspace.js"), css=read("workspace.css");
  assert.ok(html.includes('id="workspaceMobileToolbar"'));
  assert.ok(html.includes('data-workspace-panel="workspaceLeftPanel"'));
  assert.ok(html.includes('data-workspace-panel="workspaceRightPanel"'));
  assert.ok(html.includes('id="workspaceLeftPanel"') && html.includes('id="workspaceRightPanel"'));
  assert.match(js, /data-workspace-panel/);
  assert.match(js, /aria-expanded/);
  assert.match(js, /Escape/);
  assert.match(css, /\.app-editor-layout>\.panel\.left\.is-open/);
  assert.match(css, /\.app-editor-layout>\.panel\.right\.is-open/);
});

test("workspace uses the approved light olive workbench skin after legacy styles", () => {
  const css=read("workspace.css");
  const light=css.lastIndexOf(":root{color-scheme:light");
  const dark=css.lastIndexOf("color-scheme:dark");
  assert.ok(light>dark, "final workspace theme must restore the approved light palette");
  assert.match(css.slice(light), /--olive:#596744/);
  assert.match(css.slice(light), /--beige:#e9dfc9/);
  assert.match(css.slice(light), /--orange:#d98a43/);
  assert.match(css.slice(light), /background-color:#e8e4d9/);
});
