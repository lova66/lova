import test from "node:test";
import assert from "node:assert/strict";
import {createModelingScene,addModelingObject,updateModelingObject,transformModelingObject,getModelingWorldVertices,calculateModelingMetrics,validateModelingScene,exportModelingObj,applyModelingModifier,resetModelingModifiers} from "../modeling-3d-engine.mjs";
test("3ds Max scene creates editable box, sphere and cylinder meshes",()=>{let s=createModelingScene();for(const primitive of ["box","sphere","cylinder"])s=addModelingObject(s,{id:primitive,primitive});assert.equal(validateModelingScene(s).valid,true);assert.equal(s.objects.length,3);assert.ok(s.objects.every(o=>o.vertices.length>=8&&o.faces.length>=6));});
test("box mesh metrics are exact before and after non-uniform scaling",()=>{let s=addModelingObject(createModelingScene(),{id:"box",primitive:"box",dimensions:{width:2,height:3,depth:4}});let m=calculateModelingMetrics(s.objects[0]);assert.equal(m.volume,24);assert.equal(m.surfaceArea,52);s=transformModelingObject(s,"box",{sx:2,sy:1,sz:0.5});m=calculateModelingMetrics(s.objects[0]);assert.equal(m.volume,24);assert.equal(m.surfaceArea,56);});
test("object transforms apply scale, Euler rotation and translation to world vertices",()=>{let s=addModelingObject(createModelingScene(),{id:"box"});s=transformModelingObject(s,"box",{sx:2,rz:90,x:4,y:3,z:2});const p=getModelingWorldVertices(s.objects[0])[0];assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z));assert.equal(s.objects[0].transform.rz,90);});
test("material and object properties validate before update",()=>{let s=addModelingObject(createModelingScene(),{id:"box"});s=updateModelingObject(s,"box",{name:"Main body",color:"#ff8800",roughness:.2});assert.equal(s.objects[0].material.color,"#ff8800");assert.throws(()=>updateModelingObject(s,"box",{color:"red"}),/hex/);assert.throws(()=>updateModelingObject(s,"box",{roughness:2}),/between/);});
test("OBJ export includes world-space vertices and faces for all scene objects",()=>{let s=addModelingObject(createModelingScene(),{id:"one"});s=addModelingObject(s,{id:"two",primitive:"cylinder"});const obj=exportModelingObj(s);assert.match(obj,/^# LOVA 3D scene OBJ/);assert.match(obj,/o one/);assert.match(obj,/o two/);assert.match(obj,/usemtl/);assert.match(obj,/^f /m);});
test("invalid primitive dimensions, duplicate ids and missing object transforms are rejected",()=>{let s=createModelingScene();assert.throws(()=>addModelingObject(s,{primitive:"box",dimensions:{width:0}}),/positive/);s=addModelingObject(s,{id:"one"});assert.throws(()=>addModelingObject(s,{id:"one"}),/Duplicate/);assert.throws(()=>transformModelingObject(s,"missing",{x:1}),/not found/);const bad=structuredClone(s);bad.objects[0].transform.sx=0;assert.equal(validateModelingScene(bad).valid,false);});

test("modifier stack applies taper and twist to actual mesh vertices",()=>{let s=addModelingObject(createModelingScene(),{id:"body",primitive:"box",dimensions:{width:2,height:4,depth:2}});const base=structuredClone(s.objects[0].vertices);s=applyModelingModifier(s,"body",{type:"taper",amount:.5});assert.equal(s.objects[0].modifierStack.length,1);assert.ok(s.objects[0].vertices.some((p,i)=>p.x!==base[i].x||p.y!==base[i].y));s=applyModelingModifier(s,"body",{type:"twist",amount:35});assert.equal(s.objects[0].modifierStack.length,2);assert.equal(validateModelingScene(s).valid,true);assert.ok(Number.isFinite(calculateModelingMetrics(s.objects[0]).surfaceArea));});
test("subdivide increases mesh topology and reset restores original geometry",()=>{let s=addModelingObject(createModelingScene(),{id:"body",primitive:"box"});const before={vertices:s.objects[0].vertices.length,faces:s.objects[0].faces.length};s=applyModelingModifier(s,"body",{type:"subdivide"});assert.ok(s.objects[0].vertices.length>before.vertices);assert.ok(s.objects[0].faces.length>before.faces);assert.equal(validateModelingScene(s).valid,true);s=resetModelingModifiers(s,"body");assert.equal(s.objects[0].vertices.length,before.vertices);assert.equal(s.objects[0].faces.length,before.faces);assert.deepEqual(s.objects[0].modifierStack,[]);});
test("modifier inputs reject invalid ranges and missing object ids",()=>{const s=addModelingObject(createModelingScene(),{id:"body"});assert.throws(()=>applyModelingModifier(s,"body",{type:"taper",amount:2}),/between/);assert.throws(()=>applyModelingModifier(s,"missing",{type:"twist",amount:20}),/not found/);assert.throws(()=>applyModelingModifier(s,"body",{type:"unknown"}),/Unsupported/);});

test("materials validate metalness and lighting and camera settings persist",async()=>{
 const {updateModelingMaterial,updateModelingLighting,updateModelingCamera}=await import("../modeling-3d-engine.mjs");
 let s=addModelingObject(createModelingScene(),{id:"body"});
 s=updateModelingMaterial(s,"body",{metalness:.8,roughness:.2,color:"#aabbcc"});
 assert.equal(s.objects[0].material.metalness,.8);
 assert.throws(()=>updateModelingMaterial(s,"body",{metalness:2}),/between/);
 s=updateModelingLighting(s,{type:"directional",intensity:1.5,x:-2,y:-1,z:3});
 s=updateModelingCamera(s,{projection:"perspective",x:4,y:-6,z:5,zoom:1.2});
 assert.equal(s.lighting.intensity,1.5);assert.equal(s.camera.projection,"perspective");
 assert.throws(()=>updateModelingCamera(s,{zoom:20}),/camera/);
});
test("timeline keyframes interpolate transforms without mutating source scene",async()=>{
 const {setModelingKeyframe,evaluateModelingTimeline}=await import("../modeling-3d-engine.mjs");
 let s=addModelingObject(createModelingScene(),{id:"animated"});
 s=setModelingKeyframe(s,"animated",0,{x:0,y:0,z:0,sx:1,sy:1,sz:1});
 s=setModelingKeyframe(s,"animated",20,{x:10,y:4,z:2,sx:2,sy:2,sz:2});
 const middle=evaluateModelingTimeline(s,10);
 assert.equal(middle.objects[0].transform.x,5);assert.equal(middle.objects[0].transform.y,2);
 assert.equal(s.objects[0].transform.x,0);
});
test("OBJ import validates topology and SVG renderer returns a shaded vector scene",async()=>{
 const {importModelingObj,renderModelingSceneSvg}=await import("../modeling-3d-engine.mjs");
 const source="o Cube\nv -1 -1 -1\nv 1 -1 -1\nv 1 1 -1\nv -1 1 -1\nv -1 -1 1\nv 1 -1 1\nv 1 1 1\nv -1 1 1\nf 1 4 3 2\nf 5 6 7 8\nf 1 2 6 5\nf 2 3 7 6\nf 3 4 8 7\nf 4 1 5 8";
 const s=importModelingObj(source,{id:"cube"});assert.equal(validateModelingScene(s).valid,true);
 const svg=renderModelingSceneSvg(s,{width:800,height:600});assert.match(svg,/<svg/);assert.match(svg,/<polygon/);
 assert.throws(()=>importModelingObj("v 0 0 0"),/at least four/);
});

test("ambient light color and perspective camera affect SVG render output",async()=>{
 const {updateModelingLighting,updateModelingCamera,renderModelingSceneSvg}=await import("../modeling-3d-engine.mjs");
 let s=addModelingObject(createModelingScene(),{id:"rendered"});
 const base=renderModelingSceneSvg(s,{width:800,height:600});
 s=updateModelingLighting(s,{type:"ambient",intensity:2,color:"#ffccaa"});
 const lit=renderModelingSceneSvg(s,{width:800,height:600});
 assert.notEqual(lit,base);
 s=updateModelingCamera(s,{projection:"perspective",x:4,y:-5,z:7,zoom:1});
 const perspective=renderModelingSceneSvg(s,{width:800,height:600});
 assert.notEqual(perspective,lit);
});

test("mesh resolution controls increase sphere and cylinder topology while preserving valid geometry",()=>{
 let scene=createModelingScene();
 scene=addModelingObject(scene,{id:"sphere-low",primitive:"sphere",segments:8});
 scene=addModelingObject(scene,{id:"sphere-high",primitive:"sphere",segments:48});
 scene=addModelingObject(scene,{id:"cylinder-low",primitive:"cylinder",segments:8});
 scene=addModelingObject(scene,{id:"cylinder-high",primitive:"cylinder",segments:48});
 assert.equal(validateModelingScene(scene).valid,true);
 const byId=id=>scene.objects.find(o=>o.id===id);
 assert.ok(byId("sphere-high").vertices.length>byId("sphere-low").vertices.length);
 assert.ok(byId("cylinder-high").faces.length>byId("cylinder-low").faces.length);
 assert.throws(()=>addModelingObject(scene,{id:"bad-resolution",primitive:"sphere",segments:7}),/segment count/);
});
