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
