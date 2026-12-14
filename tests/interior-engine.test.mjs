import test from "node:test";
import assert from "node:assert/strict";
import { createInteriorModel, addInteriorObject, addInteriorRug, updateInteriorItem, calculateInteriorAreas, validateInteriorModel, interiorItemFitsRoom } from "../interior-engine.mjs";

test("creates a measured interior project with editable material and lighting data", () => {
 const doc=createInteriorModel({id:"int-1",roomWidth:4,roomLength:5});
 assert.equal(doc.data.domainSchema,"lova.interior-model");
 assert.equal(doc.data.materials.length,2);
 assert.equal(validateInteriorModel(doc).valid,true);
});
test("places furniture and calculates its floor footprint", () => {
 let doc=createInteriorModel({id:"int-2",roomWidth:5,roomLength:6});
 doc=addInteriorObject(doc,{id:"sofa",type:"furniture",name:"أريكة",x:0.5,y:1,width:2,depth:0.9});
 assert.equal(calculateInteriorAreas(doc).furnitureFootprint,1.8);
 assert.equal(calculateInteriorAreas(doc).floorArea,30);
});
test("rugs are editable geometry with pattern repeat and border", () => {
 let doc=createInteriorModel({id:"int-3",roomWidth:5,roomLength:6});
 doc=addInteriorRug(doc,{id:"rug-a",name:"سجادة الصالون",x:1,y:2,width:2,depth:3,pattern:"geometric",repeat:4,borderWidth:0.08});
 doc=updateInteriorItem(doc,"rugs","rug-a",{color:"#687747",width:2.5});
 assert.equal(doc.data.rugs[0].color,"#687747");
 assert.equal(calculateInteriorAreas(doc).rugArea,7.5);
});
test("rug pattern direction and physical rotation are editable and validated",()=>{
 let doc=createInteriorModel({id:"int-rug-direction",roomWidth:5,roomLength:6});
 doc=addInteriorRug(doc,{id:"rug-direction",name:"Rug",x:1,y:1,width:2,depth:3,pattern:"stripes",patternAngle:45,rotation:90});
 assert.equal(doc.data.rugs[0].patternAngle,45);assert.equal(doc.data.rugs[0].rotation,90);
 doc=updateInteriorItem(doc,"rugs","rug-direction",{patternAngle:135,rotation:180});
 assert.equal(doc.data.rugs[0].patternAngle,135);assert.equal(doc.data.rugs[0].rotation,180);
 assert.throws(()=>addInteriorRug(doc,{name:"Bad angle",x:0,y:0,width:1,depth:1,patternAngle:361}),/pattern angle/i);
 assert.throws(()=>updateInteriorItem(doc,"rugs","rug-direction",{patternAngle:-1}),/pattern angle/i);
 assert.throws(()=>addInteriorRug(doc,{name:"Bad rotation",x:0,y:0,width:1,depth:1,rotation:361}),/physical rotation/i);
 assert.throws(()=>updateInteriorItem(doc,"rugs","rug-direction",{rotation:-1}),/physical rotation/i);
});
test("rejects furniture or rugs outside the room", () => {
 const doc=createInteriorModel({id:"int-4",roomWidth:4,roomLength:4});
 assert.throws(()=>addInteriorObject(doc,{type:"furniture",x:3,y:3,width:2,depth:2}));
 assert.throws(()=>addInteriorRug(doc,{name:"كبيرة",x:0,y:0,width:5,depth:2}));
});

test("accepts only rug patterns supported by the actual SVG renderer",()=>{
 const doc=createInteriorModel({id:"int-patterns",roomWidth:5,roomLength:6});
 assert.throws(()=>addInteriorRug(doc,{name:"Bad pattern",x:0,y:0,width:1,depth:1,pattern:"noise"}),/Unsupported rug pattern/);
 const valid=addInteriorRug(doc,{id:"rug-pattern",name:"Pattern",x:0,y:0,width:1,depth:1,pattern:"dots"});
 assert.equal(valid.data.rugs[0].pattern,"dots");
 assert.throws(()=>updateInteriorItem(valid,"rugs","rug-pattern",{pattern:"unknown"}),/Unsupported rug pattern/);
});

test("floor material patterns are editable and reject unsupported patterns or invalid repeat density",()=>{
 let doc=createInteriorModel({id:"int-floor-patterns"});
 const floor=doc.data.materials.find(item=>item.kind==="floor");
 doc=updateInteriorItem(doc,"materials",floor.id,{pattern:"herringbone",repeat:2.5,color:"#bba98c"});
 assert.equal(doc.data.materials.find(item=>item.kind==="floor").pattern,"herringbone");
 assert.equal(doc.data.materials.find(item=>item.kind==="floor").repeat,2.5);
 assert.throws(()=>updateInteriorItem(doc,"materials",floor.id,{pattern:"noise"}),/Unsupported floor pattern/);
 assert.throws(()=>updateInteriorItem(doc,"materials",floor.id,{repeat:0}),/Floor pattern repeat/);
});

test("rotated furniture and rugs must fit the room by their actual rotated footprints",()=>{
 const doc=createInteriorModel({id:"int-rotated-fit",roomWidth:5,roomLength:6});
 const rug=addInteriorRug(doc,{id:"rug-rotated",name:"سجادة",x:1,y:2,width:2,depth:1,rotation:45,patternAngle:30});
 assert.equal(rug.data.rugs[0].rotation,45);
 assert.equal(interiorItemFitsRoom(rug.data.rugs[0],rug.data.room),true);
 assert.throws(()=>addInteriorRug(doc,{name:"خارج الحدود",x:0,y:0,width:2,depth:1,rotation:45}),/rotated footprint/i);
 assert.throws(()=>addInteriorObject(doc,{type:"furniture",x:0,y:0,width:2,depth:1,rotation:45}),/rotated footprint/i);
 assert.throws(()=>updateInteriorItem(rug,"rugs","rug-rotated",{x:0,y:0}),/rotated footprint/i);
});

test("wall material patterns are editable and reject unsupported patterns or invalid repeat density",()=>{
 let doc=createInteriorModel({id:"int-wall-patterns"});
 const wall=doc.data.materials.find(item=>item.kind==="wall");
 doc=updateInteriorItem(doc,"materials",wall.id,{pattern:"stone",repeat:3,color:"#d5cbb9"});
 assert.equal(doc.data.materials.find(item=>item.kind==="wall").pattern,"stone");
 assert.equal(doc.data.materials.find(item=>item.kind==="wall").repeat,3);
 assert.throws(()=>updateInteriorItem(doc,"materials",wall.id,{pattern:"noise"}),/Unsupported wall pattern/);
 assert.throws(()=>updateInteriorItem(doc,"materials",wall.id,{repeat:0}),/Wall pattern repeat/);
});
