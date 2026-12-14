import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureModel,addArchitectureElement,validateArchitectureModel} from "../architecture-engine.mjs";
import {addArchitectureBimRelationship,removeArchitectureBimRelationship,validateArchitectureBimRelationships,calculateArchitectureBimGraph} from "../architecture-bim.mjs";
function model(){
 let doc=createArchitectureModel({id:"bim-relations"});
 doc=addArchitectureElement(doc,{id:"wall-a",type:"wall",x:0,y:0,width:5,height:.2});
 doc=addArchitectureElement(doc,{id:"room-a",type:"room",x:0,y:0,width:5,height:4});
 doc=addArchitectureElement(doc,{id:"window-a",type:"window",x:1,y:0,width:1,height:.2,wallId:"wall-a"});
 return doc;
}
test("BIM relationships are persisted as typed links between existing model elements",()=>{
 const doc=addArchitectureBimRelationship(model(),{id:"rel-1",sourceId:"window-a",targetId:"room-a",type:"contained_in"});
 assert.equal(doc.data.relationships.length,1);
 assert.ok(Array.isArray(model().data.relationships),"new architecture models initialize BIM relationships");
 assert.equal(validateArchitectureBimRelationships(doc).valid,true);
 assert.equal(validateArchitectureModel(doc).valid,true);
 const graph=calculateArchitectureBimGraph(doc);
 assert.equal(graph.nodes.length,3);assert.equal(graph.edges.length,1);
});
test("BIM relationship rules reject invalid endpoints, self-links, and non-room containment targets",()=>{
 const doc=model();
 assert.throws(()=>addArchitectureBimRelationship(doc,{id:"x",sourceId:"wall-a",targetId:"wall-a",type:"connected_to"}),/different/);
 assert.throws(()=>addArchitectureBimRelationship(doc,{id:"x",sourceId:"window-a",targetId:"wall-a",type:"contained_in"}),/room/);
 assert.throws(()=>addArchitectureBimRelationship(doc,{id:"x",sourceId:"missing",targetId:"room-a",type:"references"}),/exist/);
});
test("BIM relationships reject duplicate links and can be removed without deleting model elements",()=>{
 let doc=addArchitectureBimRelationship(model(),{id:"rel-1",sourceId:"window-a",targetId:"room-a",type:"contained_in"});
 assert.throws(()=>addArchitectureBimRelationship(doc,{id:"rel-2",sourceId:"window-a",targetId:"room-a",type:"contained_in"}),/already exists/);
 doc=removeArchitectureBimRelationship(doc,"rel-1");
 assert.equal(doc.data.relationships.length,0);assert.equal(doc.data.elements.length,3);
 assert.equal(validateArchitectureBimRelationships(doc).valid,true);
});
test("BIM graph validation reports dangling and duplicate relationship records",()=>{
 const doc=model();doc.data.relationships=[{id:"a",sourceId:"wall-a",targetId:"missing",type:"connected_to"},{id:"a",sourceId:"wall-a",targetId:"wall-a",type:"connected_to"}];
 const result=validateArchitectureBimRelationships(doc);
 assert.equal(result.valid,false);assert.ok(result.errors.length>=3);
});

test("BIM validation rejects support relationships whose target is not structural",()=>{
 const doc=model();doc.data.relationships=[{id:"bad-support",sourceId:"window-a",targetId:"room-a",type:"supported_by",properties:{}}];
 const result=validateArchitectureBimRelationships(doc);
 assert.equal(result.valid,false);
 assert.ok(result.errors.some(message=>message.includes("not structural")));
});
