import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
test("program switcher is available across every specialty, not architecture only",()=>{
  assert.match(source,/function enterProgramChrome\(editor,target\)/);
  assert.match(source,/specialtyEditors\(\)\.forEach\(item=>switchSelect\.append/);
  assert.match(source,/تبديل البرنامج/);
  assert.doesNotMatch(source,/if\(architectureIds\.has\(editor\.id\)/);
});
test("software reference list includes all 24 LOVA specialties",()=>{
  const keys=["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"];
  const start=source.indexOf("const recognizedSoftwareBySpecialty=");
  const end=source.indexOf("function ensureProgramSwitcherStyles",start);
  const catalog=source.slice(start,end);
  for(const key of keys)assert.ok(catalog.includes(key),key);
});
test("external software names are clearly marked as references, not embedded apps",()=>{
  assert.match(source,/أسماء البرامج الأصلية كما تُكتب رسمياً/);
  assert.match(source,/ليست دليلاً على دمجها أو تشغيلها داخل LOVA/);
  for(const name of ["AutoCAD","Autodesk Revit","SketchUp","FreeCAD","Inkscape","GIMP","KiCad","QGIS","Godot Engine","Kdenlive"])assert.ok(source.includes(name),name);
});
