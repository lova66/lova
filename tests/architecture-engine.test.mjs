import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureModel,addArchitectureElement,updateArchitectureElement,removeArchitectureElement,calculateRoomArea,validateArchitectureModel,snapCoordinate} from "../architecture-engine.mjs";

test("creates a level-based architecture model",()=>{
 const doc=createArchitectureModel({id:"arch-1",grid:0.5});
 assert.equal(doc.data.levels.length,1);
 assert.equal(doc.data.views[0].type,"plan");
 assert.equal(validateArchitectureModel(doc).valid,true);
});
test("adds snapped walls and room geometry",()=>{
 let doc=createArchitectureModel({id:"arch-2",grid:0.5});
 doc=addArchitectureElement(doc,{id:"w1",type:"wall",x:1.13,y:2.12,width:4.14,height:0.2});
 doc=addArchitectureElement(doc,{id:"r1",type:"room",x:0,y:0,width:4,height:3});
 assert.equal(doc.data.elements[0].x,1);
 assert.equal(doc.data.elements[0].width,4);
 assert.equal(calculateRoomArea(doc,"r1"),12);
});
test("updates and removes elements without mutating source",()=>{
 const original=createArchitectureModel({id:"arch-3",grid:0.1});
 const added=addArchitectureElement(original,{id:"door1",type:"door",x:0,y:0,width:0.9,height:2});
 const updated=updateArchitectureElement(added,"door1",{width:1});
 const removed=removeArchitectureElement(updated,"door1");
 assert.equal(original.data.elements.length,0);
 assert.equal(updated.data.elements[0].width,1);
 assert.equal(removed.data.elements.length,0);
});
test("rejects invalid geometry and duplicate identifiers",()=>{
 let doc=createArchitectureModel({id:"arch-4"});
 assert.throws(()=>addArchitectureElement(doc,{type:"wall",x:0,y:0,width:-2,height:0.2}));
 doc=addArchitectureElement(doc,{id:"same",type:"wall",x:0,y:0,width:2,height:0.2});
 assert.throws(()=>addArchitectureElement(doc,{id:"same",type:"column",x:0,y:0,width:0.3,height:0.3}));
});
test("snaps coordinates to the active grid",()=>assert.equal(snapCoordinate(1.24,0.5),1));
