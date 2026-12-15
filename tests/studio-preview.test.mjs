import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html=await readFile(new URL("../studio-preview.html",import.meta.url),"utf8");
const css=await readFile(new URL("../studio-preview.css",import.meta.url),"utf8");
const js=await readFile(new URL("../studio-preview.js",import.meta.url),"utf8");
test("studio preview has all 24 specialties",()=>{assert.match(js,/const specialties=\[/);assert.equal((js.match(/\["[a-z-]+","[^"\n]+"\]/g)||[]).length>=24,true)});
test("studio preview exposes drawing, editing, saving and export controls",()=>{for(const id of ["drawingCanvas","saveBtn","exportBtn","undo","redo","elementWidth","elementHeight","layerList","specialtySelect"])assert.ok(html.includes(id),id)});
test("studio preview is responsive and uses LOVA palette",()=>{assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/--olive:#687747/);assert.match(css,/--orange:#e98235/);assert.match(css,/--cream:#f3eddf/)});
test("studio preview uses local persistence and safe SVG export",()=>{assert.match(js,/localStorage\.setItem/);assert.match(js,/XMLSerializer/);assert.match(js,/createObjectURL/)});
test("studio preview contains no legacy workspace file dependency",()=>{assert.doesNotMatch(html,/workspace\.html|workspace\.js|workspace-v2/);assert.match(html,/studio-preview\.js/)});

test("studio preview adapts to phone, tablet, desktop and orientation changes",()=>{
  assert.match(css,/@media \(max-width:760px\)/);
  assert.match(css,/@media \(min-width:761px\) and \(max-width:1100px\)/);
  assert.match(css,/orientation:landscape/);
  assert.match(js,/function updateAdaptiveLayout\(\)/);
  assert.match(js,/orientationchange/);
  assert.match(js,/visualViewport/);
});
test("mobile canvas fits the viewport without a forced desktop-width sheet",()=>{
  assert.match(css,/\.drawing-sheet\{width:100%;min-width:0;max-width:100%/);
  assert.doesNotMatch(css,/\.drawing-sheet\{[^}]*min-width:520px/);
  assert.match(html,/viewport-fit=cover/);
});
test("adaptive panel controls expose their state to assistive technology",()=>{
  assert.match(html,/aria-controls="leftPanel" aria-expanded="true"/);
  assert.match(html,/aria-controls="rightPanel" aria-expanded="true"/);
  assert.match(js,/setAttribute\("aria-expanded"/);
});
