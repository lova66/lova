import test from "node:test";
import assert from "node:assert/strict";
import {solvePlanarTruss} from "../civil-structural-engine.mjs";
import {solvePlanarFrame} from "../civil-frame-engine.mjs";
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

test("2D frame solver calculates cantilever reactions and downward deflection",()=>{
 const model={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true,supportRz:true},{id:"B",x:4,y:0,fyKN:-10}],members:[{id:"AB",startNodeId:"A",endNodeId:"B",areaMm2:10000,inertiaMm4:800000000,elasticModulusGPa:200}]};
 const result=solvePlanarFrame(model),reaction=result.reactions.find(item=>item.nodeId==="A"),tip=result.nodalDisplacements.find(item=>item.nodeId==="B");
 assert.ok(Math.abs(reaction.ryKN-10)<1e-8);
 assert.ok(Math.abs(reaction.mzKNm-40)<1e-8);
 assert.ok(tip.dyMm<0);
 assert.ok(tip.rotationRad<0);
 assert.ok(Math.abs(result.equilibriumResidualKN.y)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.momentKNm)<1e-8);
 assert.ok(Math.abs(result.memberEndForces[0].momentStartKNm-40)<1e-8);
});
test("2D frame solver handles a simply supported beam with uniform distributed load",()=>{
 const model={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true},{id:"B",x:6,y:0,supportY:true}],members:[{id:"AB",startNodeId:"A",endNodeId:"B",uniformLoadKNPerM:-10}]};
 const result=solvePlanarFrame(model);
 assert.ok(Math.abs(result.reactions.find(item=>item.nodeId==="A").ryKN-30)<1e-8);
 assert.ok(Math.abs(result.reactions.find(item=>item.nodeId==="B").ryKN-30)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.y)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.momentKNm)<1e-8);
 assert.ok(Math.abs(result.memberEndForces[0].momentStartKNm)<1e-8);
 assert.ok(Math.abs(result.memberEndForces[0].momentEndKNm)<1e-8);
 assert.ok(result.memberEndForces.every(item=>Object.values(item).filter(value=>typeof value==="number").every(Number.isFinite)));
});
test("2D frame solver rejects unstable and malformed frame models",()=>{
 const unstable={nodes:[{id:"A",x:0,y:0},{id:"B",x:4,y:0}],members:[{id:"AB",startNodeId:"A",endNodeId:"B"}]};
 assert.throws(()=>solvePlanarFrame(unstable),/support restraint/i);
 const singular={nodes:[{id:"A",x:0,y:0,supportX:true},{id:"B",x:4,y:0}],members:[{id:"AB",startNodeId:"A",endNodeId:"B"}]};
 assert.throws(()=>solvePlanarFrame(singular),/singular/i);
 const invalid={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true,supportRz:true},{id:"B",x:4,y:0}],members:[{id:"AB",startNodeId:"A",endNodeId:"B",inertiaMm4:0}]};
 assert.throws(()=>solvePlanarFrame(invalid),/Second moment of area/);
});

test("2D frame solver bounds model size before matrix allocation",()=>{
 const nodes=Array.from({length:61},(_,index)=>({id:"N"+index,x:index,y:0,supportX:index===0,supportY:index===0,supportRz:index===0}));
 const members=nodes.slice(1).map((node,index)=>({id:"M"+index,startNodeId:nodes[index].id,endNodeId:node.id}));
 assert.throws(()=>solvePlanarFrame({nodes,members}),/60 nodes and 120 members/);
});


test("2D frame solver preserves global equilibrium for an inclined cantilever",()=>{
 const model={nodes:[
  {id:"A",x:0,y:0,supportX:true,supportY:true,supportRz:true},
  {id:"B",x:3,y:4,fyKN:-10}
 ],members:[{id:"inclined-AB",startNodeId:"A",endNodeId:"B",areaMm2:12000,inertiaMm4:900000000,elasticModulusGPa:200}]};
 const result=solvePlanarFrame(model);
 const reaction=result.reactions.find(item=>item.nodeId==="A");
 assert.ok(Math.abs(reaction.rxKN)<1e-8);
 assert.ok(Math.abs(reaction.ryKN-10)<1e-8);
 assert.ok(Math.abs(reaction.mzKNm-30)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.x)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.y)<1e-8);
 assert.ok(Math.abs(result.equilibriumResidualKN.momentKNm)<1e-8);
 assert.ok(result.nodalDisplacements.every(item=>Number.isFinite(item.dxMm)&&Number.isFinite(item.dyMm)));
});

test("2D frame solver rejects duplicate member identifiers and invalid section properties",()=>{
 const base={nodes:[{id:"A",x:0,y:0,supportX:true,supportY:true,supportRz:true},{id:"B",x:4,y:0,supportY:true}],members:[{id:"AB",startNodeId:"A",endNodeId:"B"}]};
 assert.throws(()=>solvePlanarFrame({...base,members:[...base.members,{...base.members[0]}]}),/Member IDs must be unique/i);
 assert.throws(()=>solvePlanarFrame({...base,members:[{...base.members[0],areaMm2:0}]}),/Member area/i);
 assert.throws(()=>solvePlanarFrame({...base,members:[{...base.members[0],uniformLoadKNPerM:Infinity}]}),/uniform load must be finite/i);
});
