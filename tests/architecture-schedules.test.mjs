import test from "node:test";
import assert from "node:assert/strict";
import { calculateArchitectureOpeningSchedule, calculateArchitectureRoomFinishSchedule, calculateArchitectureStructuralSchedule, calculateArchitectureBimElementSchedule, analyzeArchitectureModel } from "../architecture-schedules.mjs";

const model={data:{
 levels:[{id:"g",name:"Ground",elevation:1.2}],
 elements:[
  {id:"d1",type:"door",levelId:"g",x:1,y:0,width:0.9,height:0.1,properties:{zHeight:2.1}},
  {id:"w1",type:"window",levelId:"g",x:2,y:0,width:1.5,height:0.1,properties:{zHeight:1.2,sillHeight:0.9}},
  {id:"r1",type:"room",levelId:"g",label:"Living",x:0,y:0,width:4,height:3,properties:{finishFloor:"porcelain",finishWall:"paint",finishCeiling:"gypsum",finishWallHeight:2.8}}
 ]
}};
test("opening schedule derives head elevations and opening areas",()=>{
 const rows=calculateArchitectureOpeningSchedule(model);
 assert.equal(rows.length,2);
 assert.equal(rows[0].headElevation,3.3);
 assert.ok(Math.abs(rows[0].area-1.89)<1e-9);
 assert.equal(rows[1].headElevation,3.3);
 assert.ok(Math.abs(rows[1].area-1.8)<1e-9);
});
test("room finish schedule calculates floor, ceiling, and wall finish areas",()=>{
 const [room]=calculateArchitectureRoomFinishSchedule(model);
 assert.equal(room.floorFinish,"بورسلان");
 assert.equal(room.wallFinish,"دهان");
 assert.equal(room.ceilingFinish,"جبس بورد");
 assert.equal(room.perimeter,14);
 assert.equal(room.floorArea,12);
 assert.equal(room.ceilingArea,12);
 assert.ok(Math.abs(room.wallFinishArea-39.2)<1e-9);
});
test("room finish schedule deducts hosted doors and windows on perimeter walls",()=>{
 const hosted=structuredClone(model);
 hosted.data.elements.push(
  {id:"north-wall",type:"wall",levelId:"g",x:0,y:0,width:4,height:.2,properties:{zHeight:3}},
  {id:"south-wall",type:"wall",levelId:"g",x:0,y:2.9,width:4,height:.2,properties:{zHeight:3}},
  {id:"door-hosted",type:"door",levelId:"g",wallId:"north-wall",x:1,y:.05,width:1,height:.1,properties:{zHeight:2.1}},
  {id:"window-hosted",type:"window",levelId:"g",wallId:"south-wall",x:2,y:2.95,width:1.5,height:.1,properties:{zHeight:1.2,sillHeight:.9}}
 );
 const [room]=calculateArchitectureRoomFinishSchedule(hosted);
 assert.ok(Math.abs(room.grossWallFinishArea-39.2)<1e-9);
 assert.equal(room.openingDeductionCount,2);
 assert.ok(Math.abs(room.openingDeductionArea-3.9)<1e-9);
 assert.ok(Math.abs(room.wallFinishArea-35.3)<1e-9);
});
test("room finish schedule does not deduct openings on unrelated walls",()=>{
 const remote=structuredClone(model);
 remote.data.elements.push(
  {id:"remote-wall",type:"wall",levelId:"g",x:20,y:20,width:4,height:.2,properties:{zHeight:3}},
  {id:"remote-door",type:"door",levelId:"g",wallId:"remote-wall",x:21,y:20,width:1,height:.1,properties:{zHeight:2.1}}
 );
 const [room]=calculateArchitectureRoomFinishSchedule(remote);
 assert.equal(room.openingDeductionCount,0);
 assert.ok(Math.abs(room.wallFinishArea-room.grossWallFinishArea)<1e-9);
});
test("room finish schedule rejects impossible wall finish heights",()=>{
 const invalid=structuredClone(model);
 invalid.data.elements[2].properties.finishWallHeight=21;
 assert.throws(()=>calculateArchitectureRoomFinishSchedule(invalid),/cannot exceed 20/);
});
test("opening schedule rejects negative window sill heights",()=>{
 const invalid=structuredClone(model);
 invalid.data.elements[1].properties.sillHeight=-0.1;
 assert.throws(()=>calculateArchitectureOpeningSchedule(invalid),/non-negative/);
});

test("structural schedule reports element dimensions and envelope quantities",()=>{
 const rows=calculateArchitectureStructuralSchedule(model);
 assert.equal(rows.length,0);
 const structural=structuredClone(model);
 structural.data.elements.push({id:"c1",type:"column",levelId:"g",width:.4,height:.4,properties:{zHeight:3}});
 const [column]=calculateArchitectureStructuralSchedule(structural);
 assert.ok(Math.abs(column.footprintArea-.16)<1e-9);
 assert.equal(Number(column.envelopeVolume.toFixed(3)),.48);
  assert.equal(column.levelId,"g");
});
test("structural schedule rejects zero-height structural elements",()=>{
 const invalid=structuredClone(model);
 invalid.data.elements.push({id:"b1",type:"beam",levelId:"g",width:3,height:.25,properties:{zHeight:0}});
 assert.throws(()=>calculateArchitectureStructuralSchedule(invalid),/must be positive/);
});

test("model diagnostics flag unhosted openings and missing room finishes",()=>{
 const incomplete=structuredClone(model);
 incomplete.data.elements[2].properties.finishFloor="";
 const warnings=analyzeArchitectureModel(incomplete);
 assert.ok(warnings.some(item=>item.code==="opening_without_wall"));
 assert.ok(warnings.some(item=>item.code==="room_finishes_incomplete"));
});
test("model diagnostics detect overlapping rooms and openings taller than their host wall",()=>{
 const checked=structuredClone(model);
 checked.data.elements.push(
  {id:"wall1",type:"wall",levelId:"g",x:0,y:0,width:4,height:.2,properties:{zHeight:2}},
  {id:"r2",type:"room",levelId:"g",x:2,y:1,width:3,height:2,properties:{}}
 );
 const warnings=analyzeArchitectureModel(checked);
 assert.ok(warnings.some(item=>item.code==="overlapping_rooms"));
 assert.ok(warnings.some(item=>item.code==="opening_exceeds_wall_height"));
});


test("opening schedule exposes the real BIM host wall identity",()=>{
 const hosted=structuredClone(model);
 hosted.data.elements.push({id:"host-wall",type:"wall",levelId:"g",x:0,y:0,width:5,height:.2,properties:{zHeight:3},label:"واجهة شمالية"});
 hosted.data.elements[0].wallId="host-wall";
 const door=calculateArchitectureOpeningSchedule(hosted).find(row=>row.id==="d1");
 assert.equal(door.hostWallId,"host-wall");
 assert.equal(door.hostWallLabel,"واجهة شمالية");
});

test("structural schedule reports roof profile and sloped surface area",()=>{
 const roofModel={data:{levels:[{id:"g",name:"Ground",elevation:0}],elements:[{id:"roof",type:"roof",levelId:"g",x:0,y:0,width:12,height:8,properties:{zHeight:.25,roofType:"gable",roofRise:2}}]}};
 const [row]=calculateArchitectureStructuralSchedule(roofModel);
 assert.equal(row.roofProfile,"gable");assert.equal(row.roofRise,2);assert.equal(row.roofFaceCount,2);assert.ok(row.roofSurfaceArea>row.footprintArea);
});

test("model diagnostics detect openings extending beyond their explicit BIM host",()=>{
 const checked=structuredClone(model);
 checked.data.elements.push({id:"short-wall",type:"wall",levelId:"g",x:0,y:0,width:2,height:.2,properties:{zHeight:3}});
 checked.data.elements[0].wallId="short-wall";
 checked.data.elements[0].x=1.5;
 const warnings=analyzeArchitectureModel(checked);
 assert.ok(warnings.some(item=>item.code==="opening_outside_explicit_host"&&item.relatedElementId==="short-wall"));
});

test("BIM element schedule exposes stable element IDs and incoming/outgoing relationship links",()=>{
 const linked=structuredClone(model);
 linked.data.relationships=[
  {id:"r1",sourceId:"d1",targetId:"r1",type:"contained_in"},
  {id:"r2",sourceId:"d1",targetId:"w1",type:"connected_to"}
 ];
 const rows=calculateArchitectureBimElementSchedule(linked);
 const door=rows.find(row=>row.elementId==="d1");
 const room=rows.find(row=>row.elementId==="r1");
 assert.equal(door.relationshipCount,2);
  assert.equal(door.levelId,"g");
 assert.equal(door.outgoingCount,2);
 assert.equal(door.connectedElementIds,"r1; w1");
 assert.equal(room.incomingCount,1);
 assert.equal(room.relationshipTypes,"contained_in");
});

test("rotated solid spatial conflicts use oriented footprints and vertical overlap",async()=>{
 const checked={data:{levels:[{id:"g",name:"Ground",elevation:0}],elements:[
  {id:"column",type:"column",levelId:"g",x:0,y:0,width:.5,height:.5,rotation:0,properties:{zHeight:3}},
  {id:"beam",type:"beam",levelId:"g",x:.2,y:-1,width:.25,height:2,rotation:0,properties:{zHeight:.4}},
  {id:"separate",type:"slab",levelId:"g",x:5,y:5,width:1,height:1,properties:{zHeight:.2}}
 ]}};
 const conflicts=(await import("../architecture-schedules.mjs")).calculateArchitectureSpatialConflicts(checked);
 assert.equal(conflicts.length,1);
 assert.equal(conflicts[0].elementId,"column");
 assert.equal(conflicts[0].relatedElementId,"beam");
});
test("spatial conflict checker ignores solids separated vertically and on other levels",async()=>{
 const checked={data:{levels:[{id:"g",name:"Ground",elevation:0},{id:"l1",name:"First",elevation:4}],elements:[
  {id:"a",type:"column",levelId:"g",x:0,y:0,width:1,height:1,properties:{zHeight:2}},
  {id:"b",type:"beam",levelId:"g",x:0,y:0,width:1,height:1,properties:{zHeight:1,baseOffset:3}},
  {id:"c",type:"slab",levelId:"l1",x:0,y:0,width:1,height:1,properties:{zHeight:.2}}
 ]}};
 const conflicts=(await import("../architecture-schedules.mjs")).calculateArchitectureSpatialConflicts(checked);
 assert.equal(conflicts.length,0);
});


test("rotated hosted openings are recognized by BIM quality checks without axis-aligned false warnings",()=>{
 const checked={data:{levels:[{id:"g",name:"Ground",elevation:0}],elements:[]}};
 const angle=Math.PI/4,cx=3,cy=2.1,localX=2.5,localY=2.1,dx=localX-cx,dy=localY-cy;
 const center={x:cx+dx*Math.cos(angle)-dy*Math.sin(angle),y:cy+dx*Math.sin(angle)+dy*Math.cos(angle)};
 checked.data.elements.push(
  {id:"rot-wall",type:"wall",levelId:"g",x:0,y:2,width:6,height:.2,rotation:45,properties:{zHeight:3}},
  {id:"rot-door",type:"door",levelId:"g",x:center.x-.5,y:center.y-.1,width:1,height:.2,rotation:45,wallId:"rot-wall",properties:{zHeight:2.1}}
 );
 const warnings=analyzeArchitectureModel(checked);
 assert.equal(warnings.some(item=>item.elementId==="rot-door"&&["opening_without_wall","opening_outside_explicit_host","rotated_host_preview_limited"].includes(item.code)),false);
});
test("rotated hosted opening outside the wall local footprint is flagged",()=>{
 const checked={data:{levels:[{id:"g",name:"Ground",elevation:0}],elements:[
  {id:"rot-wall",type:"wall",levelId:"g",x:0,y:2,width:6,height:.2,rotation:45,properties:{zHeight:3}},
  {id:"far-door",type:"door",levelId:"g",x:5,y:5,width:1,height:.2,rotation:45,wallId:"rot-wall",properties:{zHeight:2.1}}
 ]}};
 const warnings=analyzeArchitectureModel(checked);
 assert.ok(warnings.some(item=>item.code==="opening_outside_explicit_host"&&item.relatedElementId==="rot-wall"));
});
test("rotated room overlap diagnostics use oriented footprints rather than unrotated boxes",()=>{
 const checked={data:{levels:[{id:"g",name:"Ground",elevation:0}],elements:[
  {id:"room-a",type:"room",levelId:"g",x:0,y:0,width:4,height:1,rotation:45,properties:{finishFloor:"tile",finishWall:"paint",finishCeiling:"gypsum"}},
  {id:"room-b",type:"room",levelId:"g",x:0,y:2,width:4,height:1,rotation:45,properties:{finishFloor:"tile",finishWall:"paint",finishCeiling:"gypsum"}}
 ]}};
 const warnings=analyzeArchitectureModel(checked);
 assert.equal(warnings.some(item=>item.code==="overlapping_rooms"),false);
});
