import test from "node:test";
import assert from "node:assert/strict";
import {solvePlanarTruss} from "../civil-structural-engine.mjs";
const singleBar=()=>({nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true},{id:"B",x:5,y:0,supportY:true,fxKN:100}],members:[{id:"AB",startNodeId:"A",endNodeId:"B",areaMm2:1000,elasticModulusGPa:200}]});
test("2D truss solver calculates axial extension, force and stress for a restrained bar",()=>{
 const r=solvePlanarTruss(singleBar()),m=r.memberForces[0],b=r.nodalDisplacements.find(x=>x.nodeId==="B");
 assert.ok(Math.abs(m.axialForceKN-100)<1e-8);assert.ok(Math.abs(m.stressMPa-100)<1e-8);assert.ok(Math.abs(b.dxMm-2.5)<1e-8);assert.equal(m.state,"tension");
});
test("2D truss solver returns support reactions and equilibrium residual",()=>{
 const r=solvePlanarTruss(singleBar()),a=r.reactions.find(x=>x.nodeId==="A");
 assert.ok(Math.abs(a.rxKN+100)<1e-8);assert.ok(Math.abs(r.equilibriumResidualKN.x)<1e-8);
});
test("2D truss solver rejects unstable, disconnected and invalid models",()=>{
 const unstable={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true},{id:"B",x:5,y:0}],members:[{id:"AB",startNodeId:"A",endNodeId:"B"}]};
 assert.throws(()=>solvePlanarTruss(unstable),/singular/);
 assert.throws(()=>solvePlanarTruss({nodes:[],members:[]}),/at least two nodes/);
 const invalid=singleBar();invalid.members[0].areaMm2=0;assert.throws(()=>solvePlanarTruss(invalid),/positive and finite/);
});
test("2D truss solver supports angled members and compression state",()=>{
 const model={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true},{id:"B",x:4,y:0,supportY:true},{id:"C",x:2,y:3,fyKN:-50}],members:[{id:"AB",startNodeId:"A",endNodeId:"B"},{id:"AC",startNodeId:"A",endNodeId:"C"},{id:"BC",startNodeId:"B",endNodeId:"C"}]};
 const r=solvePlanarTruss(model);assert.equal(r.memberForces.length,3);assert.ok(r.memberForces.every(x=>Number.isFinite(x.axialForceKN)));assert.ok(r.memberForces.some(x=>x.state==="compression"));assert.ok(r.maxDisplacementMm>0);assert.ok(Math.abs(r.equilibriumResidualKN.x)<1e-8);assert.ok(Math.abs(r.equilibriumResidualKN.y)<1e-8);
});
