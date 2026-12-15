import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("const recognizedSoftwareBySpecialty=");
const end=source.indexOf("\n};",start)+3;
const registry=source.slice(start,end);
test("first six specialty program labels match the approved names",()=>{
 const expected={
  architecture:["AutoCAD","3ds Max","SketchUp","Revit","Rhino + Grasshopper","Archicad","Twinmotion / Enscape / D5"],
  "interior-design":["3ds Max + V-Ray","AutoCAD","SketchUp","Revit","Blender","Enscape","Twinmotion","Chief Architect"],
  "civil-structural":["AutoCAD","ETABS","SAP2000","Civil 3D","Revit","Tekla Structures","InfraWorks","Robot Structural Analysis"],
  landscape:["AutoCAD","SketchUp","3ds Max","ArcGIS","Lumion","Twinmotion","Land F/X","Vectorworks Landmark"],
  "graphic-design":["Photoshop","Illustrator","InDesign","CorelDRAW","Affinity Designer","Figma","Canva Pro"],
  "brand-identity":["Illustrator","Photoshop","CorelDRAW","Affinity Designer","Figma"]
 };
 for(const [key,names] of Object.entries(expected)){
  const match=registry.match(new RegExp('"'+key+'":\\[([^\\]]*)\\]'));
  assert.ok(match,"missing specialty "+key);
  for(const name of names)assert.ok(match[1].includes('"'+name+'"'),key+": "+name);
 }
 assert.doesNotMatch(registry,/Adobe Photoshop|Adobe Illustrator|Illustrator \\(أحدث\\)|QGIS \\(أحدث\\)/);
});
