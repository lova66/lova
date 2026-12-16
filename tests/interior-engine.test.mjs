import test from "node:test";
import assert from "node:assert/strict";
import { createInteriorModel, addInteriorObject, addInteriorKitchenRun, addInteriorBathroomSet, configureInteriorCeilingLayout, configureInteriorFloorLayout, calculateInteriorFlooringTakeoff, calculateInteriorRugTakeoff, calculateInteriorLightingPlan, addInteriorRug, addInteriorLight, updateInteriorItem, updateInteriorRoom, buildInteriorIsometricScene, calculateInteriorAreas, calculateInteriorEstimate, updateInteriorEstimateRates, migrateInteriorModel, validateInteriorModel, interiorItemFitsRoom, createInteriorHistory, analyzeInteriorClearances } from "../interior-engine.mjs";

test("creates a measured interior project with editable material and lighting data", () => {
 const doc=createInteriorModel({id:"int-1",roomWidth:4,roomLength:5});
 assert.equal(doc.data.domainSchema,"lova.interior-model");
 assert.equal(doc.data.materials.length,3);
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

test("floor layout validates installation geometry and calculates tile quantities, boxes and grout joints",()=>{
 let doc=createInteriorModel({id:"floor-takeoff",roomWidth:4,roomLength:5});
 doc=configureInteriorFloorLayout(doc,{installation:"diagonal",tileWidth:.5,tileLength:.5,jointWidth:.004,orientation:45,wastePercent:12,piecesPerBox:8});
 const q=calculateInteriorFlooringTakeoff(doc);
 assert.equal(q.area,20);assert.equal(q.tileArea,.25);assert.equal(q.installation,"diagonal");assert.equal(q.pieces,90);assert.equal(q.boxes,12);assert.ok(q.estimatedGroutJointLength>0);
 assert.equal(doc.data.materials.find(x=>x.kind==="floor").layout.orientation,45);
 assert.throws(()=>configureInteriorFloorLayout(doc,{installation:"spiral"}),/installation pattern/i);
 assert.throws(()=>configureInteriorFloorLayout(doc,{tileWidth:0}),/dimensions/i);
 assert.throws(()=>configureInteriorFloorLayout(doc,{wastePercent:51}),/waste/i);
 assert.throws(()=>configureInteriorFloorLayout(doc,{piecesPerBox:0}),/pieces per box/i);
});

test("lighting plan calculates fixture count, illuminance and electrical load with validated inputs",()=>{
 const doc=createInteriorModel({id:"lighting-plan",roomWidth:4,roomLength:5});
 const withLights=addInteriorLight(doc,{id:"existing-light",type:"ceiling",intensity:.8});
 const q=calculateInteriorLightingPlan(withLights,{targetLux:300,lumensPerFixture:2400,utilization:.65,maintenance:.8,powerPerFixture:24});
 assert.equal(q.area,20);assert.ok(Math.abs(q.requiredLumens-11538.461538461539)<1e-8);assert.equal(q.requiredFixtures,5);
 assert.equal(q.existingFixtures,withLights.data.lights.length);assert.equal(q.additionalFixtures,Math.max(0,5-withLights.data.lights.length));assert.equal(q.totalPowerWatts,120);
 assert.ok(q.achievedLux>=300);
 assert.throws(()=>calculateInteriorLightingPlan(doc,{targetLux:20}),/illuminance/i);
 assert.throws(()=>calculateInteriorLightingPlan(doc,{utilization:0}),/Utilization/i);
 assert.throws(()=>calculateInteriorLightingPlan(doc,{maintenance:1.2}),/Maintenance/i);
 assert.throws(()=>calculateInteriorLightingPlan(doc,{powerPerFixture:-1}),/power/i);
});

test("rug and moquette takeoff calculates roll strips, seams, edging and carpet tile boxes",()=>{
 const doc=createInteriorModel({id:"rug-takeoff",roomWidth:5,roomLength:6});
 const withRugs=addInteriorRug(doc,{id:"rug-a",name:"Area rug",x:0,y:0,width:2,depth:3,pattern:"woven"});
 const q=calculateInteriorRugTakeoff(withRugs,{rollWidth:4,rollWastePercent:10,tileWidth:.5,tileLength:.5,tileWastePercent:8,tilesPerBox:20});
 assert.equal(q.roomArea,30);assert.equal(q.lanes,2);assert.equal(q.rollLinearMeters,12);assert.equal(q.seamLength,6);
 assert.equal(q.rugArea,6);assert.equal(q.rugPieces,1);assert.equal(q.rugPerimeters,10);
 assert.equal(q.tilePieces,130);assert.equal(q.tileBoxes,7);
 assert.throws(()=>calculateInteriorRugTakeoff(doc,{rollWidth:.5}),/Roll width/i);
 assert.throws(()=>calculateInteriorRugTakeoff(doc,{tilesPerBox:0}),/Tiles per box/i);
 assert.throws(()=>calculateInteriorRugTakeoff(doc,{tileWastePercent:51}),/Tile waste/i);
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


test("interior edit history supports undo, redo, branch replacement and immutable snapshots",()=>{
 const initial=createInteriorModel({id:"int-history",roomWidth:5,roomLength:6});
 const history=createInteriorHistory(initial,4);
 const first=updateInteriorItem(initial,"materials","material-floor-default",{color:"#abcdef"});
 assert.equal(history.push(first),true);
 assert.equal(history.canUndo,true);
 const second=updateInteriorItem(first,"materials","material-wall-default",{color:"#123456"});
 history.push(second);
 assert.equal(history.canRedo,false);
 const undone=history.undo();
 assert.equal(undone.data.materials.find(x=>x.id==="material-wall-default").color,"#eee9df");
 assert.equal(history.canRedo,true);
 const redone=history.redo();
 assert.equal(redone.data.materials.find(x=>x.id==="material-wall-default").color,"#123456");
 redone.data.room.width=999;
 assert.equal(history.current().data.room.width,5);
 history.undo();
 const branch=updateInteriorItem(history.current(),"materials","material-wall-default",{color:"#fedcba"});
 history.push(branch);
 assert.equal(history.canRedo,false);
 assert.throws(()=>createInteriorHistory(initial,1),/History limit/);
});

test("rug and moquette material, weave, pile and edge finish are editable and validated",()=>{
 let doc=createInteriorModel({id:"interior-moquette"});
 doc=addInteriorRug(doc,{id:"moquette-1",name:"موكيت غرفة",x:.5,y:.5,width:2,depth:3,material:"moquette",pattern:"carpet-tile",edgeStyle:"serged",pileHeight:1.2,patternAngle:45,repeat:2});
 const rug=doc.data.rugs[0];assert.equal(rug.material,"moquette");assert.equal(rug.pattern,"carpet-tile");assert.equal(rug.edgeStyle,"serged");assert.equal(rug.pileHeight,1.2);
 doc=updateInteriorItem(doc,"rugs",rug.id,{material:"sisal",pattern:"sisal",edgeStyle:"fringe",pileHeight:2.1});
 assert.equal(doc.data.rugs[0].material,"sisal");assert.equal(doc.data.rugs[0].edgeStyle,"fringe");assert.throws(()=>addInteriorRug(doc,{name:"Bad",x:0,y:0,width:1,depth:1,material:"unknown"}),/Unsupported rug material/);
 assert.throws(()=>updateInteriorItem(doc,"rugs",rug.id,{edgeStyle:"glued"}),/Unsupported rug edge style/);assert.throws(()=>updateInteriorItem(doc,"rugs",rug.id,{pileHeight:8}),/pile height/);
});


test("room dimensions and wall height update atomically without stranding placed elements",()=>{
 let doc=createInteriorModel({id:"interior-room-dimensions",roomWidth:5,roomLength:6});
 doc=addInteriorObject(doc,{id:"kitchen-island",type:"furniture",name:"جزيرة مطبخ",x:1,y:1,width:1.8,depth:.9});
 const updated=updateInteriorRoom(doc,{width:6,length:7,wallHeight:3.2});
 assert.equal(updated.data.room.width,6);assert.equal(updated.data.room.length,7);assert.equal(updated.data.room.wallHeight,3.2);
 assert.equal(doc.data.room.width,5,"the source model remains unchanged");
 assert.throws(()=>updateInteriorRoom(updated,{width:1,length:1}),/outside its boundaries/);
 assert.throws(()=>updateInteriorRoom(updated,{wallHeight:0}),/wall height/);
 assert.throws(()=>updateInteriorRoom(updated,{wallHeight:21}),/20 m/);
});


test("interior lights can be added, positioned, colored, adjusted and removed through the model API",()=>{
 let doc=createInteriorModel({id:"interior-lighting",roomWidth:5,roomLength:6});
 doc=addInteriorLight(doc,{id:"pendant-1",type:"pendant",name:"تعليقة فوق الجزيرة",x:2.5,y:2,z:2.6,intensity:1.1,color:"#f2d38a"});
 assert.equal(doc.data.lights.length,2);assert.equal(doc.data.lights[1].type,"pendant");
 doc=updateInteriorItem(doc,"lights","pendant-1",{intensity:.45,x:1.5,color:"#ffffff"});
 assert.equal(doc.data.lights[1].intensity,.45);assert.equal(doc.data.lights[1].x,1.5);assert.equal(doc.data.lights[1].color,"#ffffff");
 assert.throws(()=>addInteriorLight(doc,{type:"laser",x:1,y:1,z:2}),/Unsupported interior light type/);
 assert.throws(()=>updateInteriorItem(doc,"lights","pendant-1",{intensity:3}),/Light intensity/);
 assert.throws(()=>updateInteriorItem(doc,"lights","pendant-1",{x:9}),/Light intensity or position/);
});


test("isometric interior scene contains room walls, floor, rugs and raised furniture faces",()=>{
 let doc=createInteriorModel({id:"interior-isometric",roomWidth:5,roomLength:6});
 doc=addInteriorObject(doc,{id:"cabinet-iso",type:"furniture",name:"خزانة",x:1,y:1,width:1,depth:.5,height:2.1});
 doc=addInteriorRug(doc,{id:"rug-iso",name:"سجادة",x:2,y:2,width:1.5,depth:2,rotation:30});
 const scene=buildInteriorIsometricScene(doc);assert.equal(scene.projection,"isometric");assert.equal(scene.room.height,2.8);
 assert.ok(scene.faces.some(x=>x.kind==="floor"));assert.ok(scene.faces.some(x=>x.kind==="wall"));assert.ok(scene.faces.some(x=>x.kind==="rug"&&x.id==="rug-iso"));const rotatedRug=scene.faces.find(x=>x.kind==="rug"&&x.id==="rug-iso");assert.notEqual(rotatedRug.points[0].x,rotatedRug.points[1].x);assert.equal(scene.faces.filter(x=>x.id==="cabinet-iso").length,3);
 const top=scene.faces.find(x=>x.kind==="object-top");assert.ok(top.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});


test("generates a modular kitchen run with contiguous, in-room units and rejects overflow",()=>{
 const doc=createInteriorModel({id:"interior-kitchen-run",roomWidth:5,roomLength:4});
 const kitchen=addInteriorKitchenRun(doc);
 assert.equal(kitchen.data.objects.length,5);
 assert.equal(kitchen.data.objects[0].x,0);
 assert.equal(kitchen.data.objects[1].x,.75);
 assert.equal(kitchen.data.objects[4].x,3.15);
 assert.ok(kitchen.data.objects.every(item=>item.properties.zone==="kitchen"));
 assert.equal(doc.data.objects.length,0,"source project remains unchanged");
 assert.throws(()=>addInteriorKitchenRun(createInteriorModel({id:"small-kitchen",roomWidth:2,roomLength:2})),/inside the room|fit inside/i);
 assert.throws(()=>addInteriorKitchenRun(doc,{modules:[{name:"Bad",width:0}]}),/width and type/i);
});

test("generates an editable bathroom fixture set and rejects collisions or room overflow",()=>{
 const doc=createInteriorModel({id:"interior-bathroom",roomWidth:5,roomLength:4});
 const bathroom=addInteriorBathroomSet(doc);
 assert.equal(bathroom.data.objects.length,4);
 assert.deepEqual(bathroom.data.objects.map(item=>item.properties.zone),["bathroom","bathroom","bathroom","bathroom"]);
 assert.equal(bathroom.data.objects[0].name,"خزانة مغسلة");
 assert.equal(bathroom.data.objects[2].name,"منطقة دش وحاجز");
 assert.equal(doc.data.objects.length,0,"source project remains unchanged");
 assert.throws(()=>addInteriorBathroomSet(createInteriorModel({id:"small-bathroom",roomWidth:3,roomLength:2})),/fit inside the room|outside the room/i);
 assert.throws(()=>addInteriorBathroomSet(doc,{fixtures:[{name:"تجهيز غير صالح",x:0,y:0,width:0,depth:1}]}),/dimensions or type/i);
});

test("ceiling finishes and cost estimates use measured room quantities and editable rates",()=>{
 let doc=createInteriorModel({id:"interior-cost",roomWidth:4,roomLength:5});
 assert.equal(doc.data.materials.find(x=>x.kind==="ceiling").pattern,"gypsum");
 doc=updateInteriorItem(doc,"materials","material-ceiling-default",{pattern:"coffered",color:"#eeeeee",repeat:2});
 doc=updateInteriorEstimateRates(doc,{currency:"GBP",rates:{floor:10,wall:5,ceiling:7,rug:12,labor:2},wastePercent:10,taxPercent:20});
 const estimate=calculateInteriorEstimate(doc);assert.equal(estimate.currency,"GBP");assert.equal(estimate.areas.floorArea,20);assert.equal(estimate.areas.ceilingArea,20);assert.equal(estimate.areas.wallArea,50.4);
 assert.equal(estimate.breakdown.floor,200);assert.equal(estimate.breakdown.ceiling,140);assert.equal(estimate.breakdown.waste,59.2);assert.equal(estimate.breakdown.subtotal,832);assert.equal(estimate.breakdown.tax,166.4);assert.equal(estimate.total,998.4);
 assert.throws(()=>updateInteriorEstimateRates(doc,{rates:{floor:-1}}),/non-negative/);
 assert.throws(()=>updateInteriorEstimateRates(doc,{wastePercent:101}),/between 0 and 100/);
 assert.throws(()=>updateInteriorEstimateRates(doc,{taxPercent:-1}),/between 0 and 100/);
 assert.throws(()=>updateInteriorItem(doc,"materials","material-ceiling-default",{pattern:"unsupported"}),/Unsupported ceiling pattern/);
});


test("configures validated gypsum ceiling layouts and renders their levels in isometric view",()=>{
 const doc=createInteriorModel({id:"interior-gypsum",roomWidth:5,roomLength:4});
 const configured=configureInteriorCeilingLayout(doc,{shape:"double",coveWidth:.2,drop:.15,levels:2,ledChannel:true,detailColor:"#d9c8a8"});
 assert.deepEqual(configured.data.materials.find(x=>x.kind==="ceiling").layout,{shape:"double",coveWidth:.2,drop:.15,levels:2,ledChannel:true,detailColor:"#d9c8a8"});
 assert.equal(doc.data.materials.find(x=>x.kind==="ceiling").layout,undefined,"source project remains unchanged");
 const scene=buildInteriorIsometricScene(configured,{showCeiling:true});
 assert.ok(scene.faces.some(face=>face.id==="ceiling-cove-0"));
 assert.ok(scene.faces.some(face=>face.id==="ceiling-floating-panel"));
 assert.ok(scene.faces.some(face=>face.id==="ceiling-inner-panel"));
 assert.equal(buildInteriorIsometricScene(configured).faces.some(face=>face.kind==="ceiling-detail"),false);
 assert.throws(()=>configureInteriorCeilingLayout(doc,{shape:"unknown"}),/Unsupported ceiling layout/);
 assert.throws(()=>configureInteriorCeilingLayout(createInteriorModel({id:"small-ceiling-room",roomWidth:1.5,roomLength:1.5}),{coveWidth:.8}),/too large/);
 assert.throws(()=>configureInteriorCeilingLayout(doc,{drop:.8}),/between 0.02 and 0.5/);
 assert.throws(()=>configureInteriorCeilingLayout(doc,{levels:4}),/between 1 and 3/);
});

test("legacy interior projects migrate missing ceiling material, wall height and estimate settings",()=>{
 let doc=createInteriorModel({id:"interior-legacy"});doc.data.materials=doc.data.materials.filter(x=>x.kind!=="ceiling");delete doc.data.estimates;delete doc.data.room.wallHeight;
 const migrated=migrateInteriorModel(doc);assert.ok(migrated.data.materials.some(x=>x.kind==="ceiling"));assert.equal(migrated.data.room.wallHeight,2.8);assert.equal(migrated.data.estimates.currency,"USD");assert.equal(migrated.data.estimates.rates.ceiling,0);assert.equal(doc.data.materials.length,2);
});


test("isometric scene can display the selected ceiling finish as a translucent overhead plane",()=>{
 const doc=createInteriorModel({id:"interior-iso-ceiling"});const hidden=buildInteriorIsometricScene(doc);const visible=buildInteriorIsometricScene(doc,{showCeiling:true});
 assert.equal(hidden.faces.some(face=>face.kind==="ceiling"),false);const ceiling=visible.faces.find(face=>face.kind==="ceiling");assert.ok(ceiling);assert.equal(ceiling.fill,"#f3f0e8");assert.equal(ceiling.points.length,4);
});

test("interior clearance analysis detects rotated furniture collisions but permits edge contact and furniture on rugs",()=>{
 let doc=createInteriorModel({id:"interior-clearance",roomWidth:6,roomLength:6});
 doc=addInteriorObject(doc,{id:"sofa-a",type:"furniture",name:"أريكة",x:1,y:1,width:2,depth:1,rotation:0});
 doc=addInteriorObject(doc,{id:"table-b",type:"furniture",name:"طاولة",x:2,y:1.25,width:1,depth:1,rotation:0});
 doc=addInteriorRug(doc,{id:"rug-clearance",name:"سجادة",x:0.5,y:0.5,width:3,depth:3});
 const report=analyzeInteriorClearances(doc);
 assert.equal(report.valid,false);assert.equal(report.checkedItems,2);assert.equal(report.collisionCount,1);
 assert.equal(report.collisions[0].first.id,"sofa-a");assert.equal(report.collisions[0].second.id,"table-b");
 assert.ok(report.collisions[0].penetrationDepth>0);
 let separated=createInteriorModel({id:"interior-clearance-touch",roomWidth:6,roomLength:6});
 separated=addInteriorObject(separated,{id:"left",type:"furniture",x:1,y:1,width:1,depth:1});
 separated=addInteriorObject(separated,{id:"right",type:"furniture",x:2,y:1,width:1,depth:1});
 assert.equal(analyzeInteriorClearances(separated).valid,true);
 assert.throws(()=>analyzeInteriorClearances(separated,-1),/tolerance/);
});


test("interior updates reject unsupported object and material types without changing the source",()=>{
 const initial=createInteriorModel({id:"interior-update-validation"});
 const withObject=addInteriorObject(initial,{id:"validation-sofa",type:"furniture",name:"Sofa",x:1,y:1,width:1,depth:1});
 const beforeObject=structuredClone(withObject);
 assert.throws(()=>updateInteriorItem(withObject,"objects","validation-sofa",{type:"unknown"}),/Unsupported interior object type/i);
 assert.deepEqual(withObject,beforeObject);
 const beforeMaterial=structuredClone(initial);
 assert.throws(()=>updateInteriorItem(initial,"materials","material-floor-default",{kind:"unknown"}),/Unsupported interior material kind/i);
 assert.throws(()=>updateInteriorItem(initial,"materials","material-floor-default",{kind:"wall"}),/kind cannot be changed/i);
 assert.deepEqual(initial,beforeMaterial);
 assert.throws(()=>updateInteriorItem(initial,"materials","material-floor-default",{color:"url(javascript:alert(1))"}),/six-digit hex color/i);
 assert.deepEqual(initial,beforeMaterial);
});
