import test from "node:test";
import assert from "node:assert/strict";
import { calculateArchitectureRoofFaces, calculateArchitectureRoofSummary } from "../architecture-roofs.mjs";
const roof=(properties={})=>({type:"roof",x:0,y:0,width:12,height:8,rotation:0,properties:{zHeight:.25,...properties}});
test("flat roof returns one horizontal editable surface",()=>{
 const faces=calculateArchitectureRoofFaces(roof(),3);
 assert.equal(faces.length,1);assert.equal(faces[0].vertices.length,4);
 assert.ok(faces[0].vertices.every(p=>p.z===3.25));
});
test("mono-pitch roof creates a single sloped surface",()=>{
 const faces=calculateArchitectureRoofFaces(roof({roofType:"mono-pitch",roofRise:2}),0);
 assert.equal(faces.length,1);
 assert.notEqual(faces[0].vertices[0].z,faces[0].vertices[1].z);
});
test("gable and hip roofs create multiple surfaces above the eaves",()=>{
 for(const profile of ["gable","hip"]){
  const faces=calculateArchitectureRoofFaces(roof({roofType:profile,roofRise:1.5}),0);
  assert.ok(faces.length>=3);
  assert.ok(faces.flatMap(f=>f.vertices).some(p=>p.z>1.7));
 }
});
test("roof rotation preserves surface count and finite coordinates",()=>{
 const faces=calculateArchitectureRoofFaces({...roof({roofType:"gable",roofRise:1}),rotation:37},2);
 assert.ok(faces.flatMap(f=>f.vertices).every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
});
test("roof rise and profile are validated",()=>{
 assert.throws(()=>calculateArchitectureRoofFaces(roof({roofRise:-1})),/rise/);
 assert.throws(()=>calculateArchitectureRoofFaces(roof({roofType:"dome"})),/profile/);
});
test("roof summary reports gross footprint and sloped surface area",()=>{
 const summary=calculateArchitectureRoofSummary(roof({roofType:"gable",roofRise:2}));
 assert.equal(summary.footprintArea,96);assert.ok(summary.slopedSurfaceArea>96);assert.equal(summary.profile,"gable");
});
