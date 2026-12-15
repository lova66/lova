import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ui=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
test("Blender has a distinct editor route and independent project snapshot",()=>{
 assert.match(ui,/editor\.kind==="blender"\)show3dsMaxStudio\("blender","Blender"\)/);
 assert.match(ui,/function show3dsMaxStudio\(editorId="max3d",profileName="3ds Max"\)/);
 assert.match(ui,/const prior=saved\(editorId\)/);
 assert.match(ui,/function saveScene\(\)\{modeling3dScene=scene;modeling3dSelectedId=objects\.value;save\(\)\}/);
});
test("Blender exposes face extrusion and inset as actual mesh-edit actions",()=>{
 for(const token of ["extrudeBlenderFace","insetBlenderFace","Extrude Face — بثق الوجه","Inset Face — إدخال الوجه","رقم الوجه (يبدأ من 0)"]) assert.ok(ui.includes(token),token);
 assert.match(ui,/if\(profileName==="Blender"\)/);
});
