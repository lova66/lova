import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const html=await readFile(new URL("../studio-preview.html",import.meta.url),"utf8");
const css=await readFile(new URL("../studio-preview.css",import.meta.url),"utf8");
const js=await readFile(new URL("../studio-preview.js",import.meta.url),"utf8");
test("studio has a real program switcher beside the tools",()=>{
 assert.match(html,/id="programSelect"/);
 assert.match(html,/تبديل البرنامج/);
 assert.match(js,/function renderProgramCatalog\(\)/);
 assert.match(js,/addEventListener\("change",\(\)=>\{if\(\$\("programSelect"\)\.value==="cad2d"/);
});
test("switcher only enables a program actually implemented in this preview",()=>{
 assert.match(js,/available:true/);
 assert.match(js,/قيد الربط بهذه المعاينة/);
 assert.match(js,/لن نعرض أدوات غير عاملة/);
});
test("software references use original names and cover all 24 specialties",()=>{
 const keys=["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"];
 const start=js.indexOf("const softwareBySpecialty=");
 const end=js.indexOf("const previewPrograms=",start);
 const catalog=js.slice(start,end);
 for(const key of keys)assert.ok(catalog.includes(key),key);
 for(const name of ["AutoCAD","Revit","SketchUp","3ds Max","Adobe Photoshop","Adobe Illustrator","KiCad","QGIS","Godot","DaVinci Resolve"])assert.ok(catalog.includes(name),name);
 assert.match(html,/id="softwareNames"/);
});
test("program controls and software reference adapt to narrow screens",()=>{
 assert.match(css,/\.program-switcher/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/min-height:40px/);
});
