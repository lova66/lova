import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const [tools,css]=await Promise.all([
 readFile(new URL("../specialty-tools.js",import.meta.url),"utf8"),
 readFile(new URL("../workspace.css",import.meta.url),"utf8")
]);

test("shared studio shell is applied to the first four calculator workbenches",()=>{
 for(const key of ["civil","mechanical","electrical","agriculture"]){
  assert.ok(tools.includes('class:"lova-studio-fields '+key+'-studio-fields"'),key+" fields use shared shell");
  assert.ok(tools.includes('class:"lova-studio-results '+key+'-studio-results"'),key+" results use shared shell");
 }
});

test("shared shell defines responsive controls, focus and consistent result layout",()=>{
 assert.match(css,/\.lova-studio-fields\{display:grid/);
 assert.match(css,/\.lova-studio-fields input[^\{]*\{[^}]*min-height:40px/);
 assert.match(css,/\.lova-studio-fields input:focus/);
 assert.match(css,/\.lova-studio-results\{display:grid/);
 assert.match(css,/@media\(max-width:640px\)\{\.lova-studio-fields\{grid-template-columns:1fr\}/);
});

test("every specialty editor keeps shared save and export actions in its common header",()=>{
 assert.match(tools,/function header\(title,desc\)/);
 assert.match(tools,/btn\("حفظ الآن",\(\)=>\{saveNow\(\)\}\)/);
 assert.match(tools,/btn\("تصدير بيانات الأداة JSON",exportWorkspaceSnapshot\)/);
});
