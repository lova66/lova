import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("Creative Studio B loads its independent layout layer without replacing the editor",()=>{
 const html=read("workspace.html");
 assert.match(html,/workspace-studio\.css/);
 assert.match(html,/workspace-layout\.mjs/);
 assert.match(html,/id="workspaceLeftPanel"/);
 assert.match(html,/id="workspaceRightPanel"/);
 assert.match(html,/id="canvas"/);
 assert.ok(existsSync(new URL("../workspace-studio.css",import.meta.url)));
 assert.ok(existsSync(new URL("../workspace-layout.mjs",import.meta.url)));
});

test("dockable panels, split preview and resize controls are implemented",()=>{
 const js=read("workspace-layout.mjs"),css=read("workspace-studio.css");
 for(const token of ["studio-floating-panel","studio-dock-zones","pointermove","dragstart","studio-split-active","studioPersonalLayouts","studioSaveLayout","studioToggleLeft","studioToggleRight","toolPrefs","syncPreview"]) assert.ok(js.includes(token),"missing "+token);
 for(const token of [".studio-floating-panel",".studio-resize-handle",".studio-split-preview","grid-template-areas:\"mobile\"","@media(max-width:820px)"]) assert.ok(css.includes(token),"missing "+token);
});

test("workspace layout preferences are separate from project storage",()=>{
 const js=read("workspace-layout.mjs");
 assert.match(js,/lova\.studio\.layouts\.v1/);
 assert.doesNotMatch(js,/LOVAStorage\.saveProject|deleteProject|fetch\(/);
});
