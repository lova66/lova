import test from "node:test";
import assert from "node:assert/strict";
import {calculatePbrFaceNormal,shadePbrColor} from "../photoreal-render-engine.mjs";
test("PBR normal calculation returns a normalized face normal",()=>{
 const n=calculatePbrFaceNormal([{x:0,y:0,z:0},{x:2,y:0,z:0},{x:0,y:3,z:0}]);
 assert.deepEqual(n,[0,0,1]);
});
test("PBR shading returns a valid display color and responds to roughness and metalness",()=>{
 const args=["#b58a54",[0,0,1],[.3,.4,.86],[0,0,1],.4,0];
 const matte=shadePbrColor(...args,.95,0),metal=shadePbrColor(...args,.12,.95);
 assert.match(matte,/^#[0-9a-f]{6}$/i);
 assert.match(metal,/^#[0-9a-f]{6}$/i);
 assert.notEqual(matte,metal);
});
test("PBR shading validates base colors and clamps invalid material ranges safely",()=>{
 assert.throws(()=>shadePbrColor("brown",[0,0,1],[0,0,1],[0,0,1]),/six-digit hex/);
 assert.match(shadePbrColor("#ffffff",[0,0,1],[0,0,1],[0,0,1],.4,0,-10,5),/^#[0-9a-f]{6}$/i);
});
