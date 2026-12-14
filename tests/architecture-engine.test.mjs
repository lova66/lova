import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureModel,addArchitectureElement,updateArchitectureElement,removeArchitectureElement,calculateRoomArea,validateArchitectureModel,snapCoordinate,addArchitectureLevel,updateArchitectureLevel,removeArchitectureLevel,duplicateArchitectureElement,calculateArchitectureSummary,migrateArchitectureLayers,updateArchitectureLayer,updateArchitectureSite,addArchitectureAxis,removeArchitectureAxis,calculateWallOpeningSegments,calculateArchitectureWallElevationPanels,snapArchitectureOpeningToWall,selectArchitectureFacadeElements,selectArchitectureSectionElements} from "../architecture-engine.mjs";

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

test("manages multiple levels and protects elements when removing a level",()=>{
 let doc=createArchitectureModel({id:"arch-levels"});
 doc=addArchitectureLevel(doc,{id:"upper",name:"الطابق الأول",elevation:3});
 doc=addArchitectureElement(doc,{id:"room-upper",type:"room",levelId:"upper",x:0,y:0,width:4,height:3});
 assert.throws(()=>removeArchitectureLevel(doc,"upper"));
 doc=removeArchitectureLevel(doc,"upper",{moveElementsTo:"level-1"});
 assert.equal(doc.data.levels.length,1);
 assert.equal(doc.data.elements[0].levelId,"level-1");
});
test("updates level metadata and rejects duplicate names",()=>{
 let doc=createArchitectureModel({id:"arch-level-meta"});
 doc=addArchitectureLevel(doc,{id:"upper",name:"الطابق الأول",elevation:3});
 doc=updateArchitectureLevel(doc,"upper",{name:"الميزانين",elevation:1.5});
 assert.equal(doc.data.levels[1].name,"الميزانين");
 assert.throws(()=>updateArchitectureLevel(doc,"upper",{name:"الطابق الأرضي"}));
});
test("duplicates elements and reports architectural quantities",()=>{
 let doc=createArchitectureModel({id:"arch-summary",grid:.1});
 doc=addArchitectureElement(doc,{id:"room-a",type:"room",x:0,y:0,width:4,height:3});
 doc=addArchitectureElement(doc,{id:"wall-a",type:"wall",x:0,y:0,width:4,height:.2});
 doc=duplicateArchitectureElement(doc,"wall-a");
 const result=calculateArchitectureSummary(doc);
 assert.equal(result.roomCount,1);
 assert.equal(result.roomArea,12);
 assert.equal(result.wallLength,8);
 assert.equal(result.elementCount,3);
});

test("supports dimension annotations and text notes as editable elements",()=>{
 let doc=createArchitectureModel({id:"arch-annotations",grid:.1});
 doc=addArchitectureElement(doc,{id:"dim-1",type:"dimension",x:0,y:0,width:4,height:.1,label:"4.00 m"});
 doc=addArchitectureElement(doc,{id:"note-1",type:"text",x:1,y:1,width:1,height:.1,label:"مدخل رئيسي"});
 assert.equal(validateArchitectureModel(doc).valid,true);
 doc=updateArchitectureElement(doc,"dim-1",{rotation:90});
 assert.equal(doc.data.elements.find(x=>x.id==="dim-1").rotation,90);
 assert.throws(()=>updateArchitectureElement(doc,"note-1",{levelId:"missing"}));
});
test("reports room perimeter and slab area with metric units",()=>{
 let doc=createArchitectureModel({id:"arch-quantities"});
 doc=addArchitectureElement(doc,{id:"room-1",type:"room",x:0,y:0,width:5,height:4});
 doc=addArchitectureElement(doc,{id:"slab-1",type:"slab",x:0,y:0,width:5,height:4});
 const summary=calculateArchitectureSummary(doc);
 assert.equal(summary.roomArea,20);
 assert.equal(summary.roomPerimeter,18);
 assert.equal(summary.slabArea,20);
});

test("migrates legacy architecture documents into editable layers",()=>{
 const legacy=createArchitectureModel({id:"arch-legacy"});
 delete legacy.data.layers;
 legacy.data.elements.push({id:"old-wall",type:"wall",levelId:"level-1",x:0,y:0,width:4,height:.2,rotation:0,properties:{},label:""});
 const migrated=migrateArchitectureLayers(legacy);
 assert.equal(migrated.data.layers.length,6);
 assert.deepEqual(migrated.data.site,{name:"",northAngle:0});
 assert.deepEqual(migrated.data.axes,[]);
 assert.equal(migrated.data.elements[0].layerId,"walls");
 assert.equal(migrated.data.elements[0].properties.zHeight,3);
 assert.equal(legacy.data.layers,undefined);
 assert.equal(validateArchitectureModel(migrated).valid,true);
});
test("layer visibility and locking metadata update without mutating source",()=>{
 let doc=createArchitectureModel({id:"arch-layers"});
 const updated=updateArchitectureLayer(doc,"walls",{visible:false,locked:true});
 assert.equal(updated.data.layers.find(layer=>layer.id==="walls").visible,false);
 assert.equal(updated.data.layers.find(layer=>layer.id==="walls").locked,true);
 assert.equal(doc.data.layers.find(layer=>layer.id==="walls").visible,true);
});
test("assigns elements to type-appropriate layers and rejects unknown layers",()=>{
 let doc=createArchitectureModel({id:"arch-layer-assignment"});
 doc=addArchitectureElement(doc,{id:"wall-layered",type:"wall",x:0,y:0,width:3,height:.2});
 assert.equal(doc.data.elements[0].layerId,"walls");
 assert.throws(()=>updateArchitectureElement(doc,"wall-layered",{layerId:"missing-layer"}));
});

test("prevents creating or editing elements on locked architecture layers",()=>{
 let doc=createArchitectureModel({id:"arch-locked-layer"});
 doc=updateArchitectureLayer(doc,"walls",{locked:true});
 assert.throws(()=>addArchitectureElement(doc,{id:"blocked-wall",type:"wall",x:0,y:0,width:3,height:.2}),/locked/i);
 let editable=createArchitectureModel({id:"arch-lock-existing"});
 editable=addArchitectureElement(editable,{id:"wall-before-lock",type:"wall",x:0,y:0,width:3,height:.2});
 editable=updateArchitectureLayer(editable,"walls",{locked:true});
 assert.throws(()=>updateArchitectureElement(editable,"wall-before-lock",{x:1}),/locked/i);
});

test("stores site north orientation and named snapped grid axes",()=>{
 let doc=createArchitectureModel({id:"arch-site-axes",grid:.5});
 doc=updateArchitectureSite(doc,{name:"موقع المشروع",northAngle:45});
 doc=addArchitectureAxis(doc,{id:"axis-a",name:"A",orientation:"x",position:2.24});
 assert.equal(doc.data.site.name,"موقع المشروع");
 assert.equal(doc.data.site.northAngle,45);
 assert.equal(doc.data.axes[0].position,2);
 assert.throws(()=>updateArchitectureSite(doc,{northAngle:360}));
 assert.throws(()=>addArchitectureAxis(doc,{id:"axis-b",name:"A",orientation:"y",position:3}));
 doc=removeArchitectureAxis(doc,"axis-a");
 assert.equal(doc.data.axes.length,0);
});

test("enforces target layer and level validity when creating architecture elements",()=>{
 const doc=createArchitectureModel({id:"arch-invalid-target"});
 assert.throws(()=>addArchitectureElement(doc,{id:"bad-layer",type:"wall",x:0,y:0,width:2,height:.2,layerId:"missing"}),/layer/i);
 assert.throws(()=>addArchitectureElement(doc,{id:"bad-level",type:"wall",x:0,y:0,width:2,height:.2,levelId:"missing"}),/level/i);
});
test("prevents moving or deleting architecture elements on locked target layers",()=>{
 let doc=createArchitectureModel({id:"arch-target-layer"});
 doc=addArchitectureElement(doc,{id:"wall-a",type:"wall",x:0,y:0,width:2,height:.2});
 doc=updateArchitectureLayer(doc,"structure",{locked:true});
 assert.throws(()=>updateArchitectureElement(doc,"wall-a",{layerId:"structure"}),/locked/i);
 doc=updateArchitectureLayer(doc,"walls",{locked:true});
 assert.throws(()=>removeArchitectureElement(doc,"wall-a"),/locked/i);
});

test("calculates vertical massing volume from editable element heights",()=>{
 let doc=createArchitectureModel({id:"arch-volume"});
 doc=addArchitectureElement(doc,{id:"wall-volume",type:"wall",x:0,y:0,width:4,height:.2,properties:{zHeight:3}});
 doc=addArchitectureElement(doc,{id:"column-volume",type:"column",x:5,y:0,width:.4,height:.4,properties:{zHeight:3.5}});
 const summary=calculateArchitectureSummary(doc);
 assert.ok(Math.abs(summary.approximateVolume-2.96)<1e-9);
 assert.equal(doc.data.elements[0].properties.zHeight,3);
});

test("wall opening segmentation creates real plan-view gaps for aligned doors and windows",()=>{
 const wall={id:"w1",type:"wall",levelId:"ground",x:0,y:2,width:10,height:.2};
 const door={id:"d1",type:"door",levelId:"ground",x:2,y:2.02,width:1,height:.1};
 const window={id:"win1",type:"window",levelId:"ground",x:6,y:2.02,width:2,height:.1};
 const otherLevel={id:"d2",type:"door",levelId:"upper",x:4,y:2.02,width:1,height:.1};
 assert.deepEqual(calculateWallOpeningSegments(wall,[door,window,otherLevel]),[[0,2],[3,6],[8,10]]);
});
test("wall opening segmentation clips and merges overlapping openings and supports vertical walls",()=>{
 const wall={id:"w2",type:"wall",levelId:"ground",x:3,y:0,width:.2,height:8};
 const a={id:"d1",type:"door",levelId:"ground",x:3.02,y:1,width:.1,height:2};
 const b={id:"win1",type:"window",levelId:"ground",x:3.01,y:2.5,width:.1,height:2};
 assert.deepEqual(calculateWallOpeningSegments(wall,[a,b]),[[0,1],[4.5,8]]);
});

test("rejects invalid vertical heights and migrates older imported elements",()=>{
 const doc=createArchitectureModel({id:"arch-invalid-height"});
 assert.throws(()=>addArchitectureElement(doc,{id:"bad-z",type:"wall",x:0,y:0,width:2,height:.2,properties:{zHeight:0}}),/height/i);
 const legacy=createArchitectureModel({id:"arch-old-height"});
 legacy.data.elements.push({id:"old",type:"door",levelId:"level-1",x:0,y:0,width:.9,height:.1,rotation:0,properties:{},label:""});
 const migrated=migrateArchitectureLayers(legacy);
 assert.equal(migrated.data.elements[0].properties.zHeight,2.1);
 assert.equal(validateArchitectureModel(legacy).valid,true);
});

test("supports editable window sill height for front elevations",()=>{
 let doc=createArchitectureModel({id:"arch-window-sill"});
 doc=addArchitectureElement(doc,{id:"window-sill",type:"window",x:0,y:0,width:1.2,height:.1});
 assert.equal(doc.data.elements[0].properties.sillHeight,.9);
 assert.throws(()=>updateArchitectureElement(doc,"window-sill",{properties:{...doc.data.elements[0].properties,sillHeight:-.1}}),/sill/i);
});

test("snaps doors and windows to horizontal and vertical walls",()=>{
 let doc=createArchitectureModel({id:"arch-opening-snap"});
 doc=addArchitectureElement(doc,{id:"wall-horizontal",type:"wall",x:0,y:2,width:6,height:.2});
 doc=addArchitectureElement(doc,{id:"wall-vertical",type:"wall",x:4,y:0,width:.2,height:6});
 const door=snapArchitectureOpeningToWall(doc,{type:"door",levelId:"level-1",x:2.4,y:2.3,width:1.2,height:.1});
 const horizontalWall=doc.data.elements.find(el=>el.id==="wall-horizontal");
 assert.deepEqual({x:door.x,y:door.y,width:door.width,height:door.height},{x:2.4,y:horizontalWall.y+horizontalWall.height/2-Math.min(horizontalWall.width,horizontalWall.height)/2,width:1.2,height:Math.min(horizontalWall.width,horizontalWall.height)});
 assert.equal(door.wallId,"wall-horizontal");
 const window=snapArchitectureOpeningToWall(doc,{type:"window",levelId:"level-1",x:4.4,y:2,width:.1,height:1.5});
 const verticalWall=doc.data.elements.find(el=>el.id==="wall-vertical");
 assert.deepEqual({x:window.x,y:window.y,width:window.width,height:window.height},{x:verticalWall.x+verticalWall.width/2-Math.min(verticalWall.width,verticalWall.height)/2,y:2,width:Math.min(verticalWall.width,verticalWall.height),height:1.5});
 assert.equal(window.wallId,"wall-vertical");
});
test("rejects detached architectural openings instead of leaving floating doors or windows",()=>{
 const doc=createArchitectureModel({id:"arch-opening-detached"});
 assert.throws(()=>snapArchitectureOpeningToWall(doc,{type:"door",levelId:"level-1",x:8,y:8,width:1,height:.1}),/جدار/);
});
test("does not clamp an opening onto a distant part of a nearby wall",()=>{
 let doc=createArchitectureModel({id:"arch-opening-outside-span"});
 doc=addArchitectureElement(doc,{id:"wall-short",type:"wall",x:0,y:2,width:4,height:.2});
 assert.throws(()=>snapArchitectureOpeningToWall(doc,{type:"door",levelId:"level-1",x:8,y:2,width:1,height:.1}),/جدار/);
});
test("selects visible facade elements by either X or Y projection plane",()=>{
 let doc=createArchitectureModel({id:"arch-facade-selector"});
 doc=addArchitectureElement(doc,{id:"wall-x",type:"wall",x:0,y:2,width:8,height:.2});
 doc=addArchitectureElement(doc,{id:"wall-y",type:"wall",x:4,y:0,width:.2,height:8});
 doc=addArchitectureElement(doc,{id:"hidden",type:"column",x:4,y:2,width:.3,height:.3});
 doc=updateArchitectureLayer(doc,"structure",{visible:false});
 assert.deepEqual(selectArchitectureFacadeElements(doc,"level-1","y",2).map(el=>el.id).sort(),["wall-x","wall-y"]);
 assert.deepEqual(selectArchitectureFacadeElements(doc,"level-1","x",4).map(el=>el.id).sort(),["wall-x","wall-y"]);
 assert.throws(()=>selectArchitectureFacadeElements(doc,"level-1","z",0),/facade/i);
});
test("facade selection accounts for rotated element extents",()=>{
 let doc=createArchitectureModel({id:"arch-rotated-facade"});
 doc=addArchitectureElement(doc,{id:"rotated-wall",type:"wall",x:0,y:0,width:4,height:.2,rotation:90});
 assert.deepEqual(selectArchitectureFacadeElements(doc,"level-1","y",1.9).map(el=>el.id),["rotated-wall"]);
 assert.deepEqual(selectArchitectureFacadeElements(doc,"level-1","y",2.3).map(el=>el.id),[]);
 assert.deepEqual(selectArchitectureFacadeElements(doc,"level-1","x",1.7).map(el=>el.id),[]);
});
test("selects section elements by vertical cut height and window sill",()=>{
 let doc=createArchitectureModel({id:"arch-section-selector"});
 doc=updateArchitectureLevel(doc,"level-1",{elevation:3});
 doc=addArchitectureElement(doc,{id:"wall-cut",type:"wall",x:0,y:0,width:5,height:.2,properties:{zHeight:3}});
 doc=addArchitectureElement(doc,{id:"door-cut",type:"door",x:1,y:0,width:1,height:.1,properties:{zHeight:2.1}});
 doc=addArchitectureElement(doc,{id:"window-cut",type:"window",x:3,y:0,width:1,height:.1,properties:{zHeight:1.2,sillHeight:.9}});
 assert.deepEqual(selectArchitectureSectionElements(doc,"level-1",1).map(el=>el.id).sort(),["door-cut","wall-cut","window-cut"]);
 assert.deepEqual(selectArchitectureSectionElements(doc,"level-1",2.5).map(el=>el.id),["wall-cut"]);
 assert.throws(()=>selectArchitectureSectionElements(doc,"level-1",-1),/height/i);
});

test("supports editable flat roof plate elements in the architecture model",()=>{
 const doc=createArchitectureModel({id:"roof-test"});
 const roof=addArchitectureElement(doc,{id:"roof-1",type:"roof",x:0,y:0,width:8,height:6,levelId:"level-1",properties:{zHeight:.25,material:"concrete"}});
 assert.equal(roof.data.elements[0].type,"roof");
 assert.equal(roof.data.elements[0].properties.zHeight,.25);
 assert.equal(validateArchitectureModel(roof).valid,true);
});


test("persists explicit BIM host-wall relationships for snapped openings",()=>{
 let doc=createArchitectureModel({id:"arch-bim-host"});
 doc=addArchitectureElement(doc,{id:"host-wall",type:"wall",x:0,y:2,width:6,height:.2});
 const snapped=snapArchitectureOpeningToWall(doc,{type:"door",levelId:"level-1",x:2,y:2.1,width:1,height:.1});
 doc=addArchitectureElement(doc,{id:"host-door",type:"door",levelId:"level-1",...snapped});
 assert.equal(doc.data.elements.find(item=>item.id==="host-door").wallId,"host-wall");
 assert.equal(validateArchitectureModel(doc).valid,true);
 assert.throws(()=>removeArchitectureElement(doc,"host-wall"),/hosts doors or windows/i);
 doc=updateArchitectureElement(doc,"host-door",{wallId:null});
 doc=removeArchitectureElement(doc,"host-wall");
 assert.equal(doc.data.elements.some(item=>item.id==="host-wall"),false);
});

test("rejects opening host references to missing, non-wall, or different-level elements",()=>{
 let doc=createArchitectureModel({id:"arch-bim-invalid-host"});
 doc=addArchitectureLevel(doc,{id:"upper",name:"Upper",elevation:3});
 doc=addArchitectureElement(doc,{id:"wall-ground",type:"wall",x:0,y:0,width:4,height:.2});
 doc=addArchitectureElement(doc,{id:"wall-upper",type:"wall",levelId:"upper",x:0,y:0,width:4,height:.2});
 assert.throws(()=>addArchitectureElement(doc,{id:"bad-host",type:"door",x:1,y:0,width:1,height:.1,wallId:"missing"}),/host/i);
 assert.throws(()=>addArchitectureElement(doc,{id:"bad-level-host",type:"door",levelId:"upper",x:1,y:0,width:1,height:.1,wallId:"wall-ground"}),/host/i);
});


test("wall segmentation respects explicit BIM host wall ids",()=>{
 const primary={id:"primary",type:"wall",levelId:"level-1",x:0,y:0,width:8,height:.2};
 const nearby={id:"nearby",type:"wall",levelId:"level-1",x:0,y:.35,width:8,height:.2};
 const opening={id:"door-hosted",type:"door",levelId:"level-1",x:2,y:0,width:1,height:.2,wallId:"primary"};
 assert.deepEqual(calculateWallOpeningSegments(primary,[opening]),[[0,2],[3,8]]);
 assert.deepEqual(calculateWallOpeningSegments(nearby,[opening]),[[0,8]]);
});

test("wall elevation panels leave real voids for explicitly hosted doors and windows",()=>{
 const wall={id:"wall-a",type:"wall",levelId:"g",x:0,y:0,width:6,height:.2,properties:{zHeight:3}};
 const openings=[
  {id:"door-a",type:"door",wallId:"wall-a",levelId:"g",x:1,y:0,width:1,height:.2,properties:{zHeight:2.1}},
  {id:"window-a",type:"window",wallId:"wall-a",levelId:"g",x:3,y:0,width:1.5,height:.2,properties:{zHeight:1.2,sillHeight:.9}},
  {id:"unhosted",type:"door",levelId:"g",x:4.8,y:0,width:.8,height:.2,properties:{zHeight:2}}
 ];
 const panels=calculateArchitectureWallElevationPanels(wall,openings);
 const covers=(x,z)=>panels.some(p=>x>p.start&&x<p.end&&z>p.bottom&&z<p.top);
 assert.equal(covers(1.5,1),false);
 assert.equal(covers(3.5,1.2),false);
 assert.equal(covers(3.5,.4),true);
 assert.equal(covers(3.5,2.5),true);
 assert.equal(covers(5.2,1),true);
 assert.equal(covers(.5,1),true);
});
test("wall elevation panels support vertical walls and ignore openings hosted elsewhere",()=>{
 const wall={id:"wall-v",type:"wall",levelId:"g",x:0,y:0,width:.2,height:5,properties:{zHeight:3}};
 const panels=calculateArchitectureWallElevationPanels(wall,[{type:"door",wallId:"other",levelId:"g",x:0,y:1,width:.2,height:1,properties:{zHeight:2}}]);
 assert.equal(panels.length,1);
 assert.deepEqual(panels[0],{start:0,end:5,bottom:0,top:3});
});

test("wall opening segmentation and snapping support rotated walls",()=>{
 let doc=createArchitectureModel({id:"arch-rotated-opening",grid:.01});
 doc=addArchitectureElement(doc,{id:"wall-45",type:"wall",x:0,y:0,width:6,height:.2,rotation:45});
 const wall=doc.data.elements[0],angle=Math.PI/4,cx=wall.x+wall.width/2,cy=wall.y+wall.height/2;
 const world=(x,y)=>({x:cx+(x-cx)*Math.cos(angle)-(y-cy)*Math.sin(angle),y:cy+(x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle)});
 const p=world(2.5,.05);
 const snapped=snapArchitectureOpeningToWall(doc,{type:"door",levelId:"level-1",x:p.x-.45,y:p.y-.08,width:.9,height:.16,rotation:45});
 assert.equal(snapped.wallId,"wall-45");
 assert.ok(Math.abs(snapped.rotation-45)<1e-9);
 doc=addArchitectureElement(doc,{id:"door-45",type:"door",levelId:"level-1",...snapped});
 assert.deepEqual(calculateWallOpeningSegments(wall,doc.data.elements.filter(item=>item.type==="door")),[[0,2.05],[2.95,6]].map(segment=>segment.map(v=>Number(v.toFixed(2)))));
});
test("rotated wall opening segmentation ignores openings away from its local wall band",()=>{
 const wall={id:"rot-wall",type:"wall",levelId:"g",x:0,y:0,width:5,height:.2,rotation:30};
 const center={x:2.5,y:.1},a=Math.PI/6;
 const point=(x,y)=>({x:center.x+(x-center.x)*Math.cos(a)-(y-center.y)*Math.sin(a),y:center.y+(x-center.x)*Math.sin(a)+(y-center.y)*Math.cos(a)});
 const near=point(1.5,.1),far=point(3,2);
 const openings=[{type:"door",levelId:"g",wallId:"rot-wall",x:near.x-.4,y:near.y-.05,width:.8,height:.1},{type:"window",levelId:"g",wallId:"rot-wall",x:far.x-.4,y:far.y-.05,width:.8,height:.1}];
 const segments=calculateWallOpeningSegments(wall,openings);
 assert.equal(segments.length,2);
 assert.ok(Math.abs(segments[0][1]-1.13)<.02);
});


test("wall elevation panels create correctly rotated openings on rotated host walls",()=>{
 const wall={id:"rotated-wall",type:"wall",levelId:"ground",x:0,y:2,width:6,height:.2,rotation:45,properties:{zHeight:3}};
 const angle=Math.PI/4,cx=3,cy=2.1,localX=2.5,localY=2.1,dx=localX-cx,dy=localY-cy;
 const center={x:cx+dx*Math.cos(angle)-dy*Math.sin(angle),y:cy+dx*Math.sin(angle)+dy*Math.cos(angle)};
 const door={id:"rotated-door",type:"door",levelId:"ground",wallId:wall.id,x:center.x-.5,y:center.y-.1,width:1,height:.2,rotation:45,properties:{zHeight:2.1}};
 const panels=calculateArchitectureWallElevationPanels(wall,[door]);
 assert.ok(panels.length>0);
 assert.equal(panels.some(panel=>(panel.start+panel.end)/2>2.49&&(panel.start+panel.end)/2<2.51&&panel.bottom<1&&panel.top>1),false);
 assert.ok(panels.some(panel=>(panel.start+panel.end)/2>2.49&&(panel.start+panel.end)/2<2.51&&panel.bottom>=2.1));
 assert.ok(panels.some(panel=>panel.start===0&&panel.end===2));
});
test("rotated wall elevation ignores openings outside the local wall thickness band",()=>{
 const wall={id:"rotated-wall-band",type:"wall",levelId:"ground",x:0,y:2,width:6,height:.2,rotation:45,properties:{zHeight:3}};
 const angle=Math.PI/4,cx=3,cy=2.1,localX=2.5,localY=3,dx=localX-cx,dy=localY-cy;
 const center={x:cx+dx*Math.cos(angle)-dy*Math.sin(angle),y:cy+dx*Math.sin(angle)+dy*Math.cos(angle)};
 const door={id:"away-door",type:"door",levelId:"ground",wallId:wall.id,x:center.x-.5,y:center.y-.1,width:1,height:.2,rotation:45,properties:{zHeight:2.1}};
 const panels=calculateArchitectureWallElevationPanels(wall,[door]);
 assert.ok(panels.some(panel=>panel.start===0&&panel.end===6&&panel.bottom===0&&panel.top===3));
});
