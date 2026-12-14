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
