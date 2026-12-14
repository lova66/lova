import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureSolid,validateArchitectureSolid,moveArchitectureSolidVertex,translateArchitectureSolid,calculateArchitectureSolidMetrics} from "../architecture-mesh.mjs";
const wall={id:"wall-a",type:"wall",x:1,y:2,width:5,height:.2,rotation:0,properties:{zHeight:3}};
test("creates a closed editable prism from architectural element dimensions",()=>{const solid=createArchitectureSolid(wall,1);assert.equal(solid.vertices.length,8);assert.equal(solid.faces.length,6);assert.equal(validateArchitectureSolid(solid).valid,true);const m=calculateArchitectureSolidMetrics(solid);assert.ok(Math.abs(m.volume-3)<1e-9);assert.ok(m.surfaceArea>0);});
test("solid geometry honors rotation and level elevation",()=>{const solid=createArchitectureSolid({...wall,rotation:90},2);assert.ok(solid.vertices.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>=2));});
test("vertex edits are returned as new validated geometry",()=>{const solid=createArchitectureSolid(wall);const next=moveArchitectureSolidVertex(solid,6,{x:6,y:2.2,z:3.5});assert.notEqual(next,solid);assert.equal(solid.vertices[6].z,3);assert.equal(next.vertices[6].z,3.5);assert.equal(validateArchitectureSolid(next).valid,true);});
test("rejects invalid indices, non-finite edits, and degenerate faces",()=>{const solid=createArchitectureSolid(wall);assert.throws(()=>moveArchitectureSolidVertex(solid,99,{x:0,y:0,z:0}),/index/i);assert.throws(()=>moveArchitectureSolidVertex(solid,0,{x:NaN,y:0,z:0}),/finite/i);assert.throws(()=>moveArchitectureSolidVertex(solid,0,{...solid.vertices[1]}),/invalid|degenerate/i);});
test("translation preserves dimensions and moves every vertex",()=>{const solid=createArchitectureSolid(wall);const moved=translateArchitectureSolid(solid,{x:2,y:-1,z:4});assert.equal(moved.vertices[0].x,solid.vertices[0].x+2);assert.ok(Math.abs(calculateArchitectureSolidMetrics(moved).volume-3)<1e-9);});

test("directional lighting responds to face orientation and validates controls",async()=>{
 const {calculateArchitectureFaceLighting}=await import("../architecture-mesh.mjs");
 const face=[{x:0,y:0,z:0},{x:1,y:0,z:0},{x:1,y:1,z:0}];
 const light=calculateArchitectureFaceLighting(face,{azimuth:0,elevation:45,ambient:.2});
 assert.ok(light>=.2&&light<=1);
 assert.throws(()=>calculateArchitectureFaceLighting(face,{elevation:100}),/lighting settings/);
});

test("wall mesh contains real door and window voids with correct remaining volume",async()=>{
 const {createArchitectureWallSolidWithOpenings}=await import("../architecture-mesh.mjs");
 const wall={id:"w",type:"wall",levelId:"g",x:0,y:0,width:6,height:.2,rotation:0,properties:{zHeight:3}};
 const openings=[
  {id:"d",type:"door",levelId:"g",x:1,y:.05,width:1,height:.1,properties:{zHeight:2.1}},
  {id:"win",type:"window",levelId:"g",x:3,y:.05,width:1,height:.1,properties:{sillHeight:.9,zHeight:1.2}}
 ];
 const mesh=createArchitectureWallSolidWithOpenings(wall,openings,0);
 assert.equal(validateArchitectureSolid(mesh).valid,true);
 assert.deepEqual(mesh.openingsApplied,["d","win"]);
 const metrics=calculateArchitectureSolidMetrics(mesh);
 assert.ok(Math.abs(metrics.volume-(6*.2*3-.2*(2.1+1.2)))<1e-8);
 assert.ok(mesh.faces.length>6);
});
test("wall opening mesh respects rotated wall and rotated hosted opening footprints",async()=>{
 const {createArchitectureWallSolidWithOpenings}=await import("../architecture-mesh.mjs");
 const angle=Math.PI/4,cx=3,cy=2.1,localX=2.5,localY=.1,dx=localX-cx,dy=localY-.1;
 const center={x:cx+dx*Math.cos(angle)-dy*Math.sin(angle),y:cy+dx*Math.sin(angle)+dy*Math.cos(angle)};
 const wall={id:"rw",type:"wall",levelId:"g",x:0,y:2,width:6,height:.2,rotation:45,properties:{zHeight:3}};
 const door={id:"rd",type:"door",levelId:"g",x:center.x-.5,y:center.y-.05,width:1,height:.1,rotation:45,properties:{zHeight:2.1}};
 const mesh=createArchitectureWallSolidWithOpenings(wall,[door],1);
 assert.equal(validateArchitectureSolid(mesh).valid,true);
 assert.deepEqual(mesh.openingsApplied,["rd"]);
 assert.ok(Math.abs(calculateArchitectureSolidMetrics(mesh).volume-(6*.2*3-.2*2.1))<1e-8);
});
test("wall mesh ignores openings outside wall thickness or on another level",async()=>{
 const {createArchitectureWallSolidWithOpenings}=await import("../architecture-mesh.mjs");
 const wall={id:"w",type:"wall",levelId:"g",x:0,y:0,width:6,height:.2,properties:{zHeight:3}};
 const openings=[
  {id:"far",type:"door",levelId:"g",x:1,y:2,width:1,height:.1,properties:{zHeight:2.1}},
  {id:"other-level",type:"door",levelId:"l2",x:3,y:.05,width:1,height:.1,properties:{zHeight:2.1}}
 ];
 const mesh=createArchitectureWallSolidWithOpenings(wall,openings);
 assert.deepEqual(mesh.openingsApplied,[]);
 assert.ok(Math.abs(calculateArchitectureSolidMetrics(mesh).volume-3.6)<1e-8);
});
