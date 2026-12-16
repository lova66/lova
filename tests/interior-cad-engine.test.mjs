import test from "node:test";
import assert from "node:assert/strict";
import {createInteriorCadDocument,validateInteriorCadDocument,addInteriorCadEntity,updateInteriorCadEntity,removeInteriorCadEntity,setInteriorCadLayer,setInteriorCadGrid,snapInteriorCadPoint,calculateInteriorCadDimension,renderInteriorCadSvg,exportInteriorCadDxf,importInteriorCadDxf,createInteriorCadFromDesign} from "../interior-cad-engine.mjs";
import {createInteriorModel,addInteriorObject,addInteriorRug} from "../interior-engine.mjs";
test("interior CAD creates a metric room plan and validates dimensions",()=>{const doc=createInteriorCadDocument({width:4.2,length:5.8});assert.equal(doc.units,"m");assert.equal(validateInteriorCadDocument(doc).valid,true);assert.throws(()=>createInteriorCadDocument({width:-1}),/Invalid interior CAD room dimensions/);assert.equal(doc.entities.filter(x=>x.layer==="walls").length,5)});
test("interior CAD supports editable furniture, doors, windows, dimensions and annotations",()=>{let doc=createInteriorCadDocument();doc=addInteriorCadEntity(doc,{id:"sofa",type:"rect",layer:"furniture",x:1,y:1,width:2,height:.9});doc=addInteriorCadEntity(doc,{id:"door",type:"door",layer:"openings",x:0,y:2,width:.9,height:0.1});doc=addInteriorCadEntity(doc,{id:"window",type:"window",layer:"openings",x:1,y:0,width:1.2,height:.1});doc=addInteriorCadEntity(doc,{id:"dim",type:"dimension",layer:"dimensions",x:0,y:0,x2:4,y2:0});doc=addInteriorCadEntity(doc,{id:"note",type:"text",layer:"annotations",x:1,y:1,text:"Living room"});assert.equal(validateInteriorCadDocument(doc).valid,true);assert.equal(calculateInteriorCadDimension({x:0,y:0},{x:3,y:4}).length,5);doc=updateInteriorCadEntity(doc,"sofa",{x:1.2});assert.equal(doc.entities.find(x=>x.id==="sofa").x,1.2);doc=removeInteriorCadEntity(doc,"sofa");assert.ok(!doc.entities.some(x=>x.id==="sofa"))});
test("interior CAD supports layers, visibility and grid snapping",()=>{let doc=createInteriorCadDocument();doc=setInteriorCadGrid(doc,{enabled:true,spacing:.25});assert.deepEqual(snapInteriorCadPoint(doc,.37,.62),{x:.25,y:.5});doc=setInteriorCadLayer(doc,"furniture",{visible:false,color:"#123456"});assert.equal(doc.layers.find(x=>x.id==="furniture").visible,false);assert.equal(doc.layers.find(x=>x.id==="furniture").color,"#123456")});
test("interior CAD renders an SVG plan and exports/imports DXF entities",()=>{let doc=createInteriorCadDocument();doc=addInteriorCadEntity(doc,{id:"table",type:"rect",layer:"furniture",x:1,y:1,width:1.5,height:.8});doc=addInteriorCadEntity(doc,{id:"door",type:"door",layer:"openings",x:0,y:2,width:.9,height:.1});const svg=renderInteriorCadSvg(doc);assert.match(svg,/<svg/);assert.match(svg,/LOVA Interior CAD plan/);const dxf=exportInteriorCadDxf(doc);assert.match(dxf,/SECTION/);const target=createInteriorCadDocument();const result=importInteriorCadDxf(target,dxf);assert.ok(result.imported>=8);assert.equal(validateInteriorCadDocument(target).valid,true);assert.throws(()=>importInteriorCadDxf(target,"bad"),/Unsupported DXF/)});
test("interior CAD imports a starting plan from an interior design model",()=>{let model=createInteriorModel({id:"room",roomWidth:5,roomLength:6});model=addInteriorObject(model,{id:"bed",type:"furniture",name:"Bed",x:1,y:1,width:2,depth:1.6,height:.6});model=addInteriorRug(model,{id:"rug",name:"Rug",x:1,y:3,width:2,depth:1.5});const cad=createInteriorCadFromDesign(model);assert.equal(cad.room.width,5);assert.ok(cad.entities.some(x=>x.id==="design-bed"));assert.ok(cad.entities.some(x=>x.id==="design-rug"))});

test("interior CAD rejects unsafe SVG colors and keeps failed edits atomic",()=>{
 const doc=createInteriorCadDocument();
 const before=structuredClone(doc);
 assert.throws(()=>addInteriorCadEntity(doc,{id:"unsafe-add",type:"rect",layer:"furniture",x:1,y:1,width:1,height:1,color:'"><script>'}),/entity color/i);
 assert.deepEqual(doc,before);
 const valid=addInteriorCadEntity(doc,{id:"safe-entity",type:"rect",layer:"furniture",x:1,y:1,width:1,height:1,color:"#123456"});
 const snapshot=structuredClone(valid);
 assert.throws(()=>updateInteriorCadEntity(valid,"safe-entity",{color:'"><script>'}),/invalid entity color/i);
 assert.deepEqual(valid,snapshot);
 assert.throws(()=>setInteriorCadLayer(valid,"furniture",{name:"Partially changed",color:"red"}),/Invalid layer color/i);
 assert.deepEqual(valid,snapshot);
 assert.doesNotMatch(renderInteriorCadSvg(valid),/<script>/i);
});

test("interior CAD entity creation is atomic when document validation fails",()=>{
 const doc=createInteriorCadDocument();
 const before=structuredClone(doc);
 assert.throws(()=>addInteriorCadEntity(doc,{id:"bad-type",type:"ellipse",layer:"furniture",x:1,y:1,width:1,height:1}),/Unsupported entity type/i);
 assert.deepEqual(doc,before);
 assert.throws(()=>addInteriorCadEntity(doc,{id:"negative-size",type:"rect",layer:"furniture",x:1,y:1,width:-1,height:1}),/dimensions cannot be negative/i);
 assert.deepEqual(doc,before);
 assert.throws(()=>addInteriorCadEntity(doc,{id:"bad-polyline",type:"polyline",layer:"furniture",x:1,y:1,points:[{x:0,y:0}]}),/Invalid polyline points/i);
 assert.deepEqual(doc,before);
});
