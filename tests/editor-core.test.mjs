import test from "node:test";
import assert from "node:assert/strict";
import {createDocument,validateDocument,applyOperation,undoDocument,redoDocument,serializeDocument,deserializeDocument} from "../editor-core.mjs";

test("creates and validates a native specialty document",()=>{
 const doc=createDocument({id:"p1",specialty:"architecture",data:{walls:[]}});
 assert.equal(validateDocument(doc).valid,true);
 assert.equal(doc.schema,"lova.editor-document");
});
test("applies set operations and supports undo/redo",()=>{
 let doc=createDocument({id:"p1",specialty:"interior-design"});
 doc=applyOperation(doc,{type:"set",path:"room.width",value:4.5});
 assert.equal(doc.data.room.width,4.5);
 doc=undoDocument(doc); assert.equal(doc.data.room.width,undefined);
 doc=redoDocument(doc); assert.equal(doc.data.room.width,4.5);
});
test("supports ordered insert/remove and undo",()=>{
 let doc=createDocument({id:"p1",specialty:"graphic-design",data:{layers:["background"]}});
 doc=applyOperation(doc,{type:"insert",path:"layers",index:1,value:"logo"});
 assert.deepEqual(doc.data.layers,["background","logo"]);
 doc=undoDocument(doc); assert.deepEqual(doc.data.layers,["background"]);
 doc=applyOperation(doc,{type:"remove",path:"layers",index:0});
 assert.deepEqual(doc.data.layers,[]);
 doc=undoDocument(doc); assert.deepEqual(doc.data.layers,["background"]);
});
test("rejects reserved paths and invalid documents",()=>{
 const doc=createDocument({id:"p1",specialty:"science"});
 assert.throws(()=>applyOperation(doc,{type:"set",path:"history.undo",value:[]}));
 assert.equal(validateDocument({}).valid,false);
});
test("round-trips editable data without transient undo stacks",()=>{
 let doc=createDocument({id:"p1",specialty:"mechanical-engineering",data:{parts:[{name:"shaft",diameter:12}]}});
 doc=applyOperation(doc,{type:"set",path:"parts.0.length",value:120});
 const restored=deserializeDocument(serializeDocument(doc));
 assert.equal(restored.data.parts[0].length,120);
 assert.deepEqual(restored.history,{undo:[],redo:[]});
});

test("shared autosave persists a serialized document and reports saved state",async()=>{
 const states=[],writes=[];
 const {createAutosave}=await import("../editor-core.mjs");
 const autosave=createAutosave({delay:5,save:async value=>writes.push(JSON.parse(value)),onState:state=>states.push(state)});
 const doc=createDocument({id:"autosave-1",specialty:"architecture",data:{walls:[{id:"w1"}]}});
 autosave.schedule(doc);
 await new Promise(resolve=>setTimeout(resolve,25));
 assert.equal(writes.length,1);
 assert.equal(writes[0].data.walls[0].id,"w1");
 assert.deepEqual(states,["pending","saved"]);
 autosave.cancel();
});
test("shared autosave flushes immediately and surfaces storage failures",async()=>{
 const {createAutosave}=await import("../editor-core.mjs");
 const states=[],doc=createDocument({id:"autosave-2",specialty:"graphic-design"});
 const ok=createAutosave({save:async()=>{},onState:state=>states.push(state)});
 assert.equal(await ok.flush(doc),true);
 assert.deepEqual(states,["saving","saved"]);
 const failed=createAutosave({save:async()=>{throw new Error("storage offline")},onState:(state,error)=>states.push([state,error?.message])});
 await assert.rejects(failed.flush(doc),/storage offline/);
 assert.deepEqual(states.at(-1),["error","storage offline"]);
});


test("rejects prototype-polluting paths without mutating document or global objects",()=>{
 const doc=createDocument({id:"prototype-guard",specialty:"graphic-design",data:{safe:{value:1}}});
 const before=structuredClone(doc);
 for(const path of ["__proto__.polluted","safe.__proto__.polluted","constructor.prototype.polluted","safe.constructor.prototype.polluted","prototype.polluted"]){
  assert.throws(()=>applyOperation(doc,{type:"set",path,value:true}),/forbidden prototype property/i);
  assert.deepEqual(doc,before);
 }
 assert.equal(Object.prototype.polluted,undefined);
});
