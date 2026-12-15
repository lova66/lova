import test from "node:test";
import assert from "node:assert/strict";
import {createSketchUpModel,validateSketchUpModel,createSketchUpFace,pushPullSketchUpFace,moveSketchUpEntity,setSketchUpMaterial,groupSketchUpEntities,makeSketchUpComponent,findSketchUpSnapPoint,measureSketchUpDistance,moveSketchUpVertex,moveSketchUpEdge,moveSketchUpFace,offsetSketchUpFace,followMeSketchUpFace,explodeSketchUpGroup,duplicateSketchUpEntity,setSketchUpMaterialProperties,addSketchUpDimension,updateSketchUpCamera,setSketchUpCameraPreset,saveSketchUpScene,activateSketchUpScene,exportSketchUpObj,importSketchUpObj,exportSketchUpStl,renderSketchUpSvg,addSketchUpPrism,addInteriorSketchUpRoom,addInteriorSketchUpFurniture,cutInteriorSketchUpWallOpening,addInteriorOpeningAssembly,validateInteriorFurniturePlacement,applyInteriorFinish,addInteriorFurnitureDetails,INTERIOR_FINISH_LIBRARY,rotateSketchUpEntityZ,alignSketchUpEntities,measureSketchUpEntityGap,moveInteriorFurnitureAssembly,addInteriorDecorItem,addSketchUpLight,updateSketchUpLight,removeSketchUpLight,distributeInteriorCeilingLights} from "../sketchup-engine.mjs";
test("SketchUp creates a measured face and Push/Pull extrudes real mesh geometry",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"floor",width:4,depth:3});assert.equal(m.entities[0].vertices.length,4);m=pushPullSketchUpFace(m,"floor",2.8);assert.equal(m.entities[0].vertices.length,8);assert.equal(m.entities[0].faces.length,6);assert.equal(validateSketchUpModel(m).valid,true);});
test("SketchUp validates dimensions, ids and Push/Pull distance",()=>{let m=createSketchUpModel();assert.throws(()=>createSketchUpFace(m,{width:0}),/valid/);m=createSketchUpFace(m,{id:"a"});assert.throws(()=>createSketchUpFace(m,{id:"a"}),/Duplicate/);assert.throws(()=>pushPullSketchUpFace(m,"a",0),/non-zero/);});
test("SketchUp move and paint bucket update the selected entity",()=>{let m=pushPullSketchUpFace(createSketchUpFace(createSketchUpModel(),{id:"a"}),"a",1);m=moveSketchUpEntity(m,"a",{x:2,z:1});m=setSketchUpMaterial(m,"a","#cc8844");assert.equal(m.entities[0].transform.x,2);assert.equal(m.entities[0].material.color,"#cc8844");});
test("SketchUp groups multiple entities and creates independent component copies",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"a"});m=createSketchUpFace(m,{id:"b",origin:{x:5,y:0,z:0}});m=groupSketchUpEntities(m,["a","b"],{id:"g"});assert.equal(m.entities.length,1);assert.equal(m.entities[0].members.length,2);m=makeSketchUpComponent(m,"g",{componentId:"g-copy"});assert.equal(m.entities.length,2);assert.equal(m.entities[1].type,"component");});
test("SketchUp inference snapping and tape measure return geometric results",()=>{const snap=findSketchUpSnapPoint([{x:1,y:2,z:0}],{x:1.1,y:2,z:0},.2);assert.equal(snap.kind,"endpoint");assert.equal(measureSketchUpDistance({x:0,y:0,z:0},{x:3,y:4,z:0}),5);assert.equal(findSketchUpSnapPoint([],{x:0,y:0,z:0},.1),null);});
test("SketchUp scenes preserve camera, export OBJ and render SVG",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"a"});m=pushPullSketchUpFace(m,"a",2);m=updateSketchUpCamera(m,{orbitX:42,orbitY:60,zoom:1.4});m=saveSketchUpScene(m,{id:"iso",name:"منظور"});m=updateSketchUpCamera(m,{zoom:2});m=activateSketchUpScene(m,"iso");assert.equal(m.camera.zoom,1.4);assert.match(exportSketchUpObj(m),/^# LOVA SketchUp model OBJ/);assert.match(renderSketchUpSvg(m),/<polygon/);assert.equal(validateSketchUpModel(m).valid,true);});

test("SketchUp stage 2 edits vertices, edges and faces while preserving mesh validity",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"edit"});m=moveSketchUpVertex(m,"edit",0,{z:1});assert.equal(m.entities[0].vertices[0].z,1);m=moveSketchUpEdge(m,"edit",0,1,{y:2});assert.equal(m.entities[0].vertices[1].y,2);m=moveSketchUpFace(m,"edit",0,{x:1});assert.equal(m.entities[0].vertices[2].x,5);assert.equal(validateSketchUpModel(m).valid,true);assert.throws(()=>moveSketchUpVertex(m,"edit",99,{x:1}),/valid vertex/);});
test("SketchUp stage 3 creates planar offsets and Follow Me swept solids",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"profile",width:2,depth:2});m=offsetSketchUpFace(m,"profile",0,.25);assert.equal(m.entities[0].faces.length,2);assert.equal(m.entities[0].vertices.length,8);let f=createSketchUpModel();f=createSketchUpFace(f,{id:"profile",width:1,depth:1});f=followMeSketchUpFace(f,"profile",[{x:0,y:0,z:0},{x:0,y:0,z:3},{x:2,y:0,z:3}]);assert.equal(f.entities[0].type,"group");assert.equal(f.entities[0].vertices.length,12);assert.equal(f.entities[0].faces.length,10);assert.equal(validateSketchUpModel(f).valid,true);assert.throws(()=>followMeSketchUpFace(f,"profile",[]),/path/);});
test("SketchUp stage 4 preserves group members, explodes groups and duplicates entities",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"a"});m=createSketchUpFace(m,{id:"b",origin:{x:5,y:0,z:0}});m=groupSketchUpEntities(m,["a","b"],{id:"g"});assert.equal(m.entities[0].children.length,2);m=explodeSketchUpGroup(m,"g");assert.deepEqual(m.entities.map(e=>e.id),["a","b"]);m=duplicateSketchUpEntity(m,"a",{newId:"a-copy",offset:{x:3}});assert.equal(m.entities.length,3);assert.equal(m.entities[2].transform.x,3);assert.equal(validateSketchUpModel(m).valid,true);});
test("SketchUp stage 5 applies material properties and persistent dimension annotations",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"a"});m=setSketchUpMaterialProperties(m,"a",{name:"خشب",color:"#987654",roughness:.8,metalness:.1});assert.equal(m.entities[0].material.name,"خشب");assert.equal(m.entities[0].material.roughness,.8);m=addSketchUpDimension(m,{x:0,y:0,z:0},{x:3,y:4,z:0},{id:"dim-1",label:"5 m"});assert.equal(m.dimensions[0].value,5);assert.equal(validateSketchUpModel(m).valid,true);assert.throws(()=>setSketchUpMaterialProperties(m,"a",{roughness:2}),/ranges/);});


test("SketchUp stage 6 camera presets update valid views and preserve saved scene recall",()=>{let m=createSketchUpModel();m=createSketchUpFace(m,{id:"a"});m=setSketchUpCameraPreset(m,"top");assert.equal(m.camera.orbitX,0);m=saveSketchUpScene(m,{id:"top-view",name:"منظر علوي"});m=setSketchUpCameraPreset(m,"right");assert.equal(m.camera.orbitY,90);m=activateSketchUpScene(m,"top-view");assert.equal(m.camera.orbitX,0);assert.equal(m.camera.orbitY,0);assert.throws(()=>setSketchUpCameraPreset(m,"unknown"),/Unknown/);assert.equal(validateSketchUpModel(m).valid,true);});
test("SketchUp stage 7 imports grouped OBJ geometry including negative indices and exports triangulated STL",()=>{let m=createSketchUpModel();const obj="# sample\no Wall\nv 0 0 0\nv 2 0 0\nv 2 2 0\nv 0 2 0\nf -4 -3 -2 -1\n";const result=importSketchUpObj(m,obj);m=result.model;assert.equal(result.importedEntities,1);assert.equal(result.vertexCount,4);assert.equal(m.entities[0].faces[0].length,4);const stl=exportSketchUpStl(m,{name:"Wall"});assert.match(stl,/solid Wall/);assert.equal((stl.match(/facet normal/g)||[]).length,2);assert.match(exportSketchUpObj(m),/f 1 2 3 4/);assert.equal(validateSketchUpModel(m).valid,true);});
test("SketchUp OBJ import rejects invalid indices, empty files and oversized payloads",()=>{const m=createSketchUpModel();assert.throws(()=>importSketchUpObj(m,""),/empty/);assert.throws(()=>importSketchUpObj(m,"v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 9"),/missing vertex/);assert.throws(()=>importSketchUpObj(m,"v 0 0 0",{maxBytes:2}),/10 MB/);});

test("Interior SketchUp creates a validated room shell with four walls and optional ceiling",()=>{
 let m=createSketchUpModel();
 m=addInteriorSketchUpRoom(m,{width:5,depth:4,height:2.8,includeCeiling:true});
 assert.equal(m.entities.length,6);
 assert.equal(m.entities.filter(e=>e.name.startsWith("جدار")).length,4);
 assert.equal(validateSketchUpModel(m).valid,true);
 assert.throws(()=>addInteriorSketchUpRoom(createSketchUpModel(),{width:0}),/invalid/i);
});
test("Interior SketchUp inserts editable furniture solids with separate top geometry",()=>{
 let m=createSketchUpModel();
 m=addInteriorSketchUpFurniture(m,{kind:"sofa",x:1,y:1});
 assert.equal(m.entities.length,2);
 assert.equal(m.entities[0].type,"group");
 assert.equal(m.entities[0].name,"أريكة — مجسم");
 assert.equal(validateSketchUpModel(m).valid,true);
 assert.throws(()=>addInteriorSketchUpFurniture(m,{kind:"unknown"}),/Unsupported/);
});
test("SketchUp prism helper validates dimensions and builds closed extruded geometry",()=>{
 const m=addSketchUpPrism(createSketchUpModel(),{id:"cabinet",width:.8,depth:.5,height:2});
 assert.equal(m.entities[0].vertices.length,8);
 assert.equal(m.entities[0].faces.length,6);
 assert.equal(validateSketchUpModel(m).valid,true);
});

test("Interior SketchUp cuts real door and window openings by rebuilding wall geometry",()=>{
 let m=addInteriorSketchUpRoom(createSketchUpModel(),{width:5,depth:4,height:2.8,wallThickness:.15});
 const north=m.entities.find(e=>e.id.startsWith("interior-wall-north-"));
 const door=cutInteriorSketchUpWallOpening(m,north.id,{type:"door",offset:1,width:.9,height:2.1});
 assert.equal(door.model.entities.some(e=>e.id===north.id),false);
 assert.equal(door.opening.segments.length,3);
 const doorParts=door.model.entities.filter(e=>door.opening.segments.includes(e.id));
 assert.equal(doorParts.length,3);
 const centerX=1+.45,centerY=.075,centerZ=1;
 const coversPoint=e=>{const xs=e.vertices.map(p=>p.x+e.transform.x),ys=e.vertices.map(p=>p.y+e.transform.y),zs=e.vertices.map(p=>p.z+e.transform.z);return Math.min(...xs)<=centerX&&Math.max(...xs)>=centerX&&Math.min(...ys)<=centerY&&Math.max(...ys)>=centerY&&Math.min(...zs)<=centerZ&&Math.max(...zs)>=centerZ;};
 assert.equal(doorParts.some(coversPoint),false,"the doorway center must remain empty geometry");
 const south=door.model.entities.find(e=>e.id.startsWith("interior-wall-south-"));
 const window=cutInteriorSketchUpWallOpening(door.model,south.id,{type:"window",offset:1.2,width:1.4,height:1.1,sillHeight:.9});
 assert.equal(window.opening.segments.length,4);
 assert.equal(window.model.entities.some(e=>e.id===south.id),false);
 assert.equal(validateSketchUpModel(window.model).valid,true);
 const east=window.model.entities.find(e=>e.id.startsWith("interior-wall-east-"));
 assert.throws(()=>cutInteriorSketchUpWallOpening(window.model,east.id,{type:"door",offset:0,width:9,height:2}),/تتجاوز/);
});

test("Interior SketchUp rejects furniture overlap with walls, other furniture and room bounds",()=>{
 let m=addInteriorSketchUpRoom(createSketchUpModel(),{width:5,depth:4,height:2.8,wallThickness:.15});
 assert.equal(validateInteriorFurniturePlacement(m,{kind:"sofa",x:1,y:1}).valid,true);
 m=addInteriorSketchUpFurniture(m,{kind:"sofa",x:1,y:1});
 assert.throws(()=>addInteriorSketchUpFurniture(m,{kind:"table",x:1.5,y:1.2}),/يتداخل مع قطعة أثاث/);
 assert.throws(()=>addInteriorSketchUpFurniture(m,{kind:"sofa",x:.05,y:1}),/يتداخل مع أحد الجدران/);
 assert.throws(()=>addInteriorSketchUpFurniture(m,{kind:"sofa",x:4,y:2}),/تتجاوز حدود أرضية الغرفة|يتداخل مع أحد الجدران/);
 const placed=addInteriorSketchUpFurniture(m,{kind:"bed",x:2.5,y:2.2});
 assert.equal(validateSketchUpModel(placed).valid,true);
});

test("Interior finish library applies only compatible floor, wall and furniture materials",()=>{
 let m=addInteriorSketchUpRoom(createSketchUpModel(),{width:5,depth:4,height:2.8});
 const floor=m.entities.find(e=>e.id.startsWith("interior-room-floor-"));
 const wall=m.entities.find(e=>e.name.startsWith("جدار"));
 m=applyInteriorFinish(m,floor.id,"marble-floor");
 assert.equal(m.entities.find(e=>e.id===floor.id).material.name,"رخام عاجي");
 m=applyInteriorFinish(m,wall.id,"olive-wall");
 assert.equal(m.entities.find(e=>e.id===wall.id).material.color,"#858766");
 m=addInteriorSketchUpFurniture(m,{kind:"sofa",x:1,y:1});
 const sofa=m.entities.find(e=>e.id.startsWith("interior-furniture-sofa-"));
 m=applyInteriorFinish(m,sofa.id,"fabric-sand");
 assert.equal(m.entities.find(e=>e.id===sofa.id).material.name,"قماش رملي");
 assert.throws(()=>applyInteriorFinish(m,wall.id,"marble-floor"),/غير مناسبة/);
 const decor=addInteriorDecorItem(m,{kind:"bookshelf",x:1,y:1,z:0,width:1,depth:.3,height:2});
 const bookPart=decor.entities.find(e=>e.id.includes("-shelf-"));
 const finishedDecor=applyInteriorFinish(decor,bookPart.id,"natural-oak");
 assert.equal(finishedDecor.entities.find(e=>e.id===bookPart.id).material.name,"خشب بلوط");
 assert.notEqual(finishedDecor.entities.find(e=>e.id===bookPart.id).material.color,bookPart.material.color);
 assert.equal(Object.keys(INTERIOR_FINISH_LIBRARY).length,12);
 assert.equal(validateSketchUpModel(m).valid,true);
});
test("Interior furniture details create independently editable sofa, bed, table and cabinet components",()=>{
 for(const kind of ["sofa","bed","table","cabinet"]){
  let m=addInteriorSketchUpRoom(createSketchUpModel(),{width:8,depth:7,height:3});
  const positions={sofa:{x:1,y:1},bed:{x:3,y:1},table:{x:1,y:4},cabinet:{x:5.5,y:4}};
  m=addInteriorSketchUpFurniture(m,{kind,...positions[kind]});
  const base=m.entities.find(e=>e.id.startsWith("interior-furniture-"+kind+"-")&&!e.id.includes("-top-"));
  const count=m.entities.length;
  m=addInteriorFurnitureDetails(m,base.id,kind);
  assert.ok(m.entities.length>count,kind+" should add detailed components");
  assert.ok(m.entities.some(e=>e.id.startsWith(base.id+"-")),kind+" component ids");
  assert.equal(validateSketchUpModel(m).valid,true);
 }
});

test("Interior furniture rotation preserves its center and validates angles",()=>{
 let m=addInteriorSketchUpFurniture(createSketchUpModel(),{kind:"sofa",x:1,y:1});
 const item=m.entities.find(e=>e.id.startsWith("interior-furniture-sofa-"));
 const center=()=>{const e=m.entities.find(x=>x.id===item.id),xs=e.vertices.map(p=>p.x+e.transform.x),ys=e.vertices.map(p=>p.y+e.transform.y);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];};
 const before=center();m=rotateSketchUpEntityZ(m,item.id,90);const after=center();
 assert.ok(Math.abs(before[0]-after[0])<1e-8);assert.ok(Math.abs(before[1]-after[1])<1e-8);
 assert.equal(validateSketchUpModel(m).valid,true);
 assert.throws(()=>rotateSketchUpEntityZ(m,item.id,Infinity),/finite/);
});
test("Interior furniture alignment and gap measurement use world-space bounds",()=>{
 let m=addInteriorSketchUpFurniture(createSketchUpModel(),{kind:"sofa",x:1,y:1});
 m=addInteriorSketchUpFurniture(m,{kind:"table",x:4,y:1});
 const sofa=m.entities.find(e=>e.id.startsWith("interior-furniture-sofa-")),table=m.entities.find(e=>e.id.startsWith("interior-furniture-table-"));
 const gap=measureSketchUpEntityGap(m,sofa.id,table.id,"x");
 assert.ok(gap>0);
 m=alignSketchUpEntities(m,table.id,sofa.id,{axis:"y",edge:"center"});
 const moved=m.entities.find(e=>e.id===table.id);
 const cy=e=>(Math.min(...e.vertices.map(p=>p.y+e.transform.y))+Math.max(...e.vertices.map(p=>p.y+e.transform.y)))/2;
 assert.ok(Math.abs(cy(moved)-cy(m.entities.find(e=>e.id===sofa.id)))<1e-8);
 assert.ok(measureSketchUpEntityGap(m,sofa.id,table.id,"y")<=0);
 assert.throws(()=>alignSketchUpEntities(m,sofa.id,sofa.id),/مختلفين/);
});

test("Interior furniture edge alignment closes a measured gap without changing the reference",()=>{
 let m=addInteriorSketchUpFurniture(createSketchUpModel(),{kind:"sofa",x:1,y:1});
 m=addInteriorSketchUpFurniture(m,{kind:"table",x:4,y:1});
 const sofa=m.entities.find(e=>e.id.startsWith("interior-furniture-sofa-")),table=m.entities.find(e=>e.id.startsWith("interior-furniture-table-"));
 const before=measureSketchUpEntityGap(m,sofa.id,table.id,"x");
 assert.ok(before>0);
 m=alignSketchUpEntities(m,table.id,sofa.id,{axis:"x",sourceEdge:"min",targetEdge:"max"});
 const after=measureSketchUpEntityGap(m,sofa.id,table.id,"x");
 assert.ok(Math.abs(after)<1e-8);
 assert.equal(validateSketchUpModel(m).valid,true);
});

test("Interior furniture assembly moves every component and rejects walls, overlap and room-bound violations",()=>{
 let m=addInteriorSketchUpRoom(createSketchUpModel(),{width:8,depth:7,height:3});
 m=addInteriorSketchUpFurniture(m,{kind:"sofa",x:1,y:1});
 const sofa=m.entities.find(e=>/^interior-furniture-sofa-\d+$/.test(e.id)),sofaId=sofa.id;
 m=addInteriorFurnitureDetails(m,sofaId,"sofa");
 m=addInteriorSketchUpFurniture(m,{kind:"table",x:5,y:1});
 const relatedBefore=m.entities.filter(e=>e.id===sofaId||e.id.startsWith(sofaId+"-")||e.id===sofaId.replace(/-(\d+)$/,"-top-$1"));
 const moved=moveInteriorFurnitureAssembly(m,sofaId,{x:2.5,y:2,z:.04});
 for(const before of relatedBefore){const after=moved.entities.find(e=>e.id===before.id);assert.ok(Math.abs(after.transform.x-before.transform.x-1.5)<1e-8);assert.ok(Math.abs(after.transform.y-before.transform.y-1)<1e-8);}
 assert.throws(()=>moveInteriorFurnitureAssembly(moved,sofaId,{x:4.5,y:1,z:.04}),/يتداخل مع قطعة أخرى/);
 assert.throws(()=>moveInteriorFurnitureAssembly(moved,sofaId,{x:6.5,y:1,z:.04}),/يتجاوز حدود أرضية الغرفة/);
 assert.equal(validateSketchUpModel(moved).valid,true);
});

test("Interior decor creates editable rug curtain TV stand and bookshelf geometry",()=>{
 const room=addInteriorSketchUpRoom(createSketchUpModel(),{width:8,depth:7,height:3});
 const rug=addInteriorDecorItem(room,{kind:"rug",x:1,y:1,z:.02,width:2.4,depth:1.8,height:.025,color:"#334455"});
 const rugEntity=rug.entities.find(e=>e.id.startsWith("interior-decor-rug-"));
 assert.ok(rugEntity);assert.equal(rugEntity.material.color,"#334455");
 assert.ok(Math.abs(Math.max(...rugEntity.vertices.map(v=>v.x+ rugEntity.transform.x))-3.4)<1e-8);
 const curtain=addInteriorDecorItem(rug,{kind:"curtain",x:2,y:.2,z:0,width:1.8,depth:.03,height:2.4,color:"#eeeeee"});
 assert.ok(curtain.entities.some(e=>e.id.startsWith("interior-decor-curtain-")));
 const tv=addInteriorDecorItem(curtain,{kind:"tvStand",x:4,y:1,z:.02,width:1.8,depth:.45,height:.65});
 assert.equal(tv.entities.filter(e=>e.id.startsWith("interior-decor-tvStand-")).length,8);
 assert.ok(tv.entities.some(e=>e.id.endsWith("-screen")));
 const shelf=addInteriorDecorItem(tv,{kind:"bookshelf",x:6,y:1,z:.02,width:1,depth:.3,height:2});
 assert.equal(shelf.entities.filter(e=>e.id.startsWith("interior-decor-bookshelf-")).length,11);
 assert.equal(shelf.entities.filter(e=>e.id.includes("-shelf-")).length,4);
 assert.equal(shelf.entities.filter(e=>e.id.includes("-book-")).length,6);
 assert.equal(curtain.entities.filter(e=>e.id.startsWith("interior-decor-curtain-")).length,12);
 assert.ok(curtain.entities.some(e=>e.id.endsWith("-rod")));
 assert.ok(curtain.entities.some(e=>e.id.includes("-pleat-")));
 assert.equal(validateSketchUpModel(shelf).valid,true);
});
test("Interior decor validates type dimensions color and room bounds",()=>{
 const room=addInteriorSketchUpRoom(createSketchUpModel(),{width:5,depth:4,height:3});
 assert.throws(()=>addInteriorDecorItem(room,{kind:"unknown"}),/غير مدعوم/);
 assert.throws(()=>addInteriorDecorItem(room,{kind:"rug",width:0}),/أبعاد أو لون/);
 assert.throws(()=>addInteriorDecorItem(room,{kind:"rug",x:4.5,y:1,width:1,depth:1}),/يتجاوز حدود الغرفة/);
 assert.throws(()=>addInteriorDecorItem(room,{kind:"curtain",color:"red"}),/أبعاد أو لون/);
});

test("SketchUp scene lights validate, persist as model data, update and delete independently",()=>{
 let model=createSketchUpModel();
 model=addSketchUpLight(model,{id:"ceiling-light",type:"point",name:"ضوء السقف",x:2,y:2,z:2.7,color:"#ffcc88",intensity:2.5,range:6});
 assert.equal(model.lights.length,1);
 assert.equal(model.lights[0].color,"#ffcc88");
 assert.equal(validateSketchUpModel(model).valid,true);
 const svg=renderSketchUpSvg(model);
 assert.match(svg,/data-light-id="ceiling-light"/);
 let scene=createSketchUpModel();
 scene=pushPullSketchUpFace(createSketchUpFace(scene,{id:"lit-wall",width:2,depth:2}),"lit-wall",2);
 const unlit=renderSketchUpSvg(scene);
 scene=addSketchUpLight(scene,{id:"surface-test",type:"point",x:1,y:1,z:3,color:"#ffffff",intensity:8,range:20});
 const lit=renderSketchUpSvg(scene);
 const base=[...unlit.matchAll(/fill="(#[0-9a-f]{6})" data-base-color=/gi)].map(match=>match[1]);
 const illuminated=[...lit.matchAll(/fill="(#[0-9a-f]{6})" data-base-color=/gi)].map(match=>match[1]);
 assert.ok(base.length>0&&illuminated.length===base.length&&illuminated.some((color,index)=>color!==base[index]),"nearby light should change at least one correctly oriented rendered surface");

 model=updateSketchUpLight(model,"ceiling-light",{type:"spot",color:"#88aaff",intensity:3});
 assert.equal(model.lights[0].type,"spot");
 assert.equal(model.lights[0].color,"#88aaff");
 assert.throws(()=>updateSketchUpLight(model,"ceiling-light",{intensity:11}),/غير صالحة/);
 assert.throws(()=>updateSketchUpLight(model,"ceiling-light",{directionX:0,directionY:0,directionZ:0}),/غير صالحة/);
 assert.throws(()=>updateSketchUpLight(model,"ceiling-light",{coneAngle:90}),/غير صالحة/);
 model=updateSketchUpLight(model,"ceiling-light",{directionX:1,directionY:0,directionZ:-1,coneAngle:24});
 assert.equal(model.lights[0].directionX,1);
 assert.equal(model.lights[0].coneAngle,24);
 assert.match(renderSketchUpSvg(model),/data-light-cone="ceiling-light"/);


 assert.throws(()=>addSketchUpLight(model,{color:"orange"}),/غير صالحة/);
 model=removeSketchUpLight(model,"ceiling-light");
 assert.equal(model.lights.length,0);
 assert.throws(()=>removeSketchUpLight(model,"missing"),/غير موجود/);
 assert.equal(validateSketchUpModel(model).valid,true);
});

test("Spotlight cone direction changes illumination only when aimed toward a surface",()=>{
 const colors=svg=>[...svg.matchAll(/fill="(#[0-9a-f]{6})" data-base-color=/gi)].map(match=>match[1]);
 let model=pushPullSketchUpFace(createSketchUpFace(createSketchUpModel(),{id:"spot-wall",width:2,depth:2}),"spot-wall",2);
 const baseline=colors(renderSketchUpSvg(model));
 model=addSketchUpLight(model,{id:"spot",type:"spot",x:1,y:1,z:4,color:"#ffffff",intensity:10,range:20,directionZ:1,coneAngle:30});
 const away=colors(renderSketchUpSvg(model));
 model=updateSketchUpLight(model,"spot",{directionZ:-1});
 const toward=colors(renderSketchUpSvg(model));
 assert.deepEqual(away,baseline,"spotlight aimed away should not illuminate the upper face");
 assert.ok(toward.some((color,index)=>color!==baseline[index]),"spotlight aimed at the upper face should alter its material preview");
});

test("Saved SketchUp views preserve and restore their independent lighting setup",()=>{
 let model=createSketchUpModel();
 model=addSketchUpLight(model,{id:"saved-spot",type:"spot",x:1,y:2,z:3,color:"#f0d090",intensity:4,range:8,directionZ:-1,coneAngle:28});
 model=saveSketchUpScene(model,{id:"evening-room",name:"مشهد المساء"});
 model=updateSketchUpLight(model,"saved-spot",{intensity:1,color:"#ffffff"});
 assert.equal(model.lights[0].intensity,1);
 model=activateSketchUpScene(model,"evening-room");
 assert.equal(model.lights[0].intensity,4);
 assert.equal(model.lights[0].color,"#f0d090");
 assert.equal(model.lights[0].coneAngle,28);
 assert.equal(validateSketchUpModel(model).valid,true);
});

test("Interior ceiling lighting distributes a validated grid across room bounds",()=>{
 const room=addInteriorSketchUpRoom(createSketchUpModel(),{width:6,depth:4,height:3});
 const model=distributeInteriorCeilingLights(room,{rows:2,columns:3,margin:.5,type:"spot",color:"#ffe0a0",intensity:3,range:7});
 assert.equal(model.lights.length,6);
 assert.ok(model.lights.every(light=>light.type==="spot"&&light.color==="#ffe0a0"&&light.z>2.5&&light.z<3));
 assert.equal(new Set(model.lights.map(light=>light.id)).size,6);
 assert.equal(validateSketchUpModel(model).valid,true);
 assert.throws(()=>distributeInteriorCeilingLights(room,{rows:0}),/غير صالحة/);
 assert.throws(()=>distributeInteriorCeilingLights(room,{rows:2,columns:2,margin:4}),/الهامش/);
});

test("Interior door and window openings accept editable frames, leaves, handles and glazing",()=>{
 let model=addInteriorSketchUpRoom(createSketchUpModel(),{width:6,depth:5,height:3});
 const north=model.entities.find(e=>e.id.startsWith("interior-wall-north-"));
 const door=cutInteriorSketchUpWallOpening(model,north.id,{type:"door",offset:1,width:1,height:2.2});
 const doorAssembly=addInteriorOpeningAssembly(door.model,door.opening,{frameColor:"#76513b",leafColor:"#bd9563"});
 assert.equal(doorAssembly.parts.length,5);
 assert.ok(doorAssembly.model.entities.some(e=>e.id.endsWith("door-leaf")));
 assert.ok(doorAssembly.model.entities.some(e=>e.id.endsWith("door-handle")));
 assert.equal(validateSketchUpModel(doorAssembly.model).valid,true);
 const south=door.model.entities.find(e=>e.id.startsWith("interior-wall-south-"));
 const window=cutInteriorSketchUpWallOpening(door.model,south.id,{type:"window",offset:1.5,width:1.4,height:1.2,sillHeight:.9});
 const windowAssembly=addInteriorOpeningAssembly(window.model,window.opening,{glassColor:"#91c9df"});
 assert.equal(windowAssembly.parts.length,6);
 assert.ok(windowAssembly.model.entities.some(e=>e.id.endsWith("window-glass")));
 assert.ok(windowAssembly.model.entities.some(e=>e.id.endsWith("window-mullion")));
 assert.equal(validateSketchUpModel(windowAssembly.model).valid,true);
 assert.throws(()=>addInteriorOpeningAssembly(door.model,{...door.opening,width:0}),/سماكة/);
 assert.throws(()=>addInteriorOpeningAssembly(door.model,door.opening,{frameColor:"red"}),/لون/);
});
