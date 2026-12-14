import test from "node:test";
import assert from "node:assert/strict";
import { calculateArchitectureOpeningSchedule, calculateArchitectureRoomFinishSchedule } from "../architecture-schedules.mjs";

const model={data:{
 levels:[{id:"g",name:"Ground",elevation:1.2}],
 elements:[
  {id:"d1",type:"door",levelId:"g",width:0.9,height:0.1,properties:{zHeight:2.1}},
  {id:"w1",type:"window",levelId:"g",width:1.5,height:0.1,properties:{zHeight:1.2,sillHeight:0.9}},
  {id:"r1",type:"room",levelId:"g",label:"Living",width:4,height:3,properties:{finishFloor:"porcelain",finishWall:"paint",finishCeiling:"gypsum",finishWallHeight:2.8}}
 ]
}};
test("opening schedule derives head elevations and opening areas",()=>{
 const rows=calculateArchitectureOpeningSchedule(model);
 assert.equal(rows.length,2);
 assert.equal(rows[0].headElevation,3.3);
 assert.equal(rows[0].area,1.89);
 assert.equal(rows[1].headElevation,3.3);
 assert.equal(rows[1].area,1.8);
});
test("room finish schedule calculates floor, ceiling, and wall finish areas",()=>{
 const [room]=calculateArchitectureRoomFinishSchedule(model);
 assert.equal(room.floorFinish,"بورسلان");
 assert.equal(room.wallFinish,"دهان");
 assert.equal(room.ceilingFinish,"جبس بورد");
 assert.equal(room.perimeter,14);
 assert.equal(room.floorArea,12);
 assert.equal(room.ceilingArea,12);
 assert.equal(room.wallFinishArea,39.2);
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
