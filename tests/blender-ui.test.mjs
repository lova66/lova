import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ui=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
test("Blender has a distinct editor route and independent project snapshot",()=>{
 assert.ok(ui.includes('editor.kind==="blender")show3dsMaxStudio("blender","Blender")'));
 assert.ok(ui.includes('function show3dsMaxStudio(editorId="max3d",profileName="3ds Max")'));
 assert.ok(ui.includes("const prior=saved(editorId)"));
 assert.match(ui,/function saveScene\(\)\{modeling3dScene=scene;modeling3dSelectedId=objects\.value;save\(\);?\}/);
});
test("Blender exposes face extrusion and inset as actual mesh-edit actions",()=>{
 for(const token of ["extrudeBlenderFace","insetBlenderFace","Extrude Face — بثق الوجه","Inset Face — إدخال الوجه","رقم الوجه (يبدأ من 0)"]) assert.ok(ui.includes(token),token);
 assert.ok(ui.includes('if(profileName==="Blender")'));
});

test("Blender exposes triangulation and merge-by-distance as connected mesh operations",()=>{
 for(const token of ["triangulateBlenderMesh","mergeBlenderVertices","Triangulate — تقسيم الأوجه","Merge by Distance — دمج الرؤوس المتقاربة"]) assert.ok(ui.includes(token),token);
});
