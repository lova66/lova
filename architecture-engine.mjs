import { createDocument, validateDocument } from "./editor-core.mjs";

export const ARCHITECTURE_SCHEMA = "lova.architecture-model";
export const ARCHITECTURE_ELEMENT_TYPES = Object.freeze(["wall","door","window","column","room","slab","roof","beam","stair","dimension","text"]);
export const ARCHITECTURE_LAYERS = Object.freeze([
 {id:"walls",name:"الجدران",visible:true,locked:false},
 {id:"openings",name:"الأبواب والنوافذ",visible:true,locked:false},
 {id:"spaces",name:"الغرف والمساحات",visible:true,locked:false},
 {id:"structure",name:"العناصر الإنشائية",visible:true,locked:false},
 {id:"dimensions",name:"الأبعاد",visible:true,locked:false},
 {id:"annotations",name:"التسميات",visible:true,locked:false}
]);
export const ARCHITECTURE_DEFAULT_HEIGHTS = Object.freeze({wall:3,door:2.1,window:1.2,column:3,slab:0.2,roof:0.25,beam:0.4,stair:1.5,room:0.02,dimension:0.01,text:0.01});
const defaultHeight = type => ARCHITECTURE_DEFAULT_HEIGHTS[type] ?? 1;
const layerForType = type => ({wall:"walls",door:"openings",window:"openings",room:"spaces",column:"structure",slab:"structure",roof:"structure",beam:"structure",stair:"structure",dimension:"dimensions",text:"annotations"})[type] || "annotations";
export function migrateArchitectureLayers(doc) {
 ensureArchitecture(doc);
 const next=clone(doc);
 if(!Array.isArray(next.data.layers))next.data.layers=clone(ARCHITECTURE_LAYERS);
 if(!next.data.site)next.data.site={name:"",northAngle:0};
 if(!Array.isArray(next.data.axes))next.data.axes=[];
 for(const element of next.data.elements){if(!element.layerId)element.layerId=layerForType(element.type);if(!element.properties||typeof element.properties!=="object"||Array.isArray(element.properties))element.properties={};if(!finite(element.properties.zHeight)||element.properties.zHeight<=0)element.properties.zHeight=defaultHeight(element.type);if(element.type==="window"&&(!finite(element.properties.sillHeight)||element.properties.sillHeight<0))element.properties.sillHeight=.9;if(typeof element.label!=="string")element.label="";}
 return next;
}
export function updateArchitectureLayer(doc,id,patch) {
 const next=migrateArchitectureLayers(doc),layer=next.data.layers.find(item=>item.id===id);
 if(!layer)throw new Error("Architecture layer not found.");
 if(patch.name!==undefined){if(typeof patch.name!=="string"||!patch.name.trim())throw new TypeError("Layer name is required.");layer.name=patch.name.trim()}
 if(patch.visible!==undefined)layer.visible=Boolean(patch.visible);
 if(patch.locked!==undefined)layer.locked=Boolean(patch.locked);
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}
const finite = n => Number.isFinite(n);
const clone = v => structuredClone(v);

export function createArchitectureModel({ id, title = "مخطط معماري", units = "m", grid = 0.1 } = {}) {
  if (!id) throw new TypeError("Architecture project id is required.");
  if (!finite(grid) || grid <= 0) throw new RangeError("Grid spacing must be positive.");
  const document = createDocument({
    id, specialty: "architecture", title, units,
    data: {
      domainSchema: ARCHITECTURE_SCHEMA, grid, layers: clone(ARCHITECTURE_LAYERS), site: {name:"", northAngle:0}, axes: [],
      levels: [{ id: "level-1", name: "الطابق الأرضي", elevation: 0 }],
      elements: [], relationships: [], views: [{ id: "plan-ground", type: "plan", levelId: "level-1", name: "المسقط الأرضي" }]
    }
  });
  return document;
}

function ensureArchitecture(doc) {
  const valid = validateDocument(doc);
  if (!valid.valid) throw new TypeError(valid.errors.join(" "));
  if (doc.specialty !== "architecture" || doc.data.domainSchema !== ARCHITECTURE_SCHEMA)
    throw new TypeError("Not a LOVA Architecture Studio document.");
}

export function addArchitectureLevel(doc, { id, name, elevation } = {}) {
  ensureArchitecture(doc);
  const next=clone(doc), levelId=id||"level-"+(next.data.levels.length+1);
  if(next.data.levels.some(level=>level.id===levelId))throw new Error("Duplicate architecture level id.");
  if(next.data.levels.some(level=>level.name===name?.trim()))throw new Error("Architecture level names must be unique.");
  if(typeof name!=="string"||!name.trim()||!finite(elevation))throw new TypeError("Level name and finite elevation are required.");
  next.data.levels.push({id:levelId,name:name.trim(),elevation});
  next.data.views.push({id:"plan-"+levelId,type:"plan",levelId,name:"مسقط "+name.trim()});
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function updateArchitectureLevel(doc,id,patch) {
  ensureArchitecture(doc);
  const next=clone(doc),level=next.data.levels.find(item=>item.id===id);
  if(!level)throw new Error("Architecture level not found.");
  const merged={...level,...clone(patch),id};
  if(typeof merged.name!=="string"||!merged.name.trim()||!finite(merged.elevation))throw new TypeError("Invalid architecture level properties.");
  if(next.data.levels.some(item=>item.id!==id&&item.name===merged.name))throw new Error("Architecture level names must be unique.");
  level.name=merged.name.trim();level.elevation=merged.elevation;next.data.views.forEach(view=>{if(view.levelId===id)view.name="مسقط "+level.name});
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function removeArchitectureLevel(doc,id,{moveElementsTo}={}) {
  ensureArchitecture(doc);
  const next=clone(doc);
  if(next.data.levels.length<=1)throw new Error("The last architecture level cannot be removed.");
  const target=next.data.levels.find(level=>level.id===moveElementsTo);
  if(next.data.elements.some(element=>element.levelId===id)&&!target)throw new Error("Choose a destination level before removing a level that contains elements.");
  if(moveElementsTo===id)throw new Error("Destination level must be different.");
  next.data.elements.forEach(element=>{if(element.levelId===id)element.levelId=moveElementsTo});
  next.data.levels=next.data.levels.filter(level=>level.id!==id);
  next.data.views=next.data.views.filter(view=>view.levelId!==id);
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function updateArchitectureSite(doc,patch) {
 const next=clone(migrateArchitectureLayers(doc));
 const site={...next.data.site,...clone(patch)};
 if(typeof site.name!=="string")throw new TypeError("Site name must be text.");
 if(!finite(site.northAngle)||site.northAngle<0||site.northAngle>=360)throw new RangeError("North angle must be between 0 and 359 degrees.");
 next.data.site=site;next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function addArchitectureAxis(doc,{id,name,orientation,position}={}) {
 const next=clone(migrateArchitectureLayers(doc));
 if(!id||next.data.axes.some(axis=>axis.id===id))throw new Error("Axis id must be unique.");
 if(typeof name!=="string"||!name.trim()||!["x","y"].includes(orientation)||!finite(position))throw new TypeError("Axis requires a name, x/y orientation, and finite metric position.");
 if(next.data.axes.some(axis=>axis.name===name.trim()))throw new Error("Axis names must be unique.");
 next.data.axes.push({id,name:name.trim(),orientation,position:snapCoordinate(position,next.data.grid)});
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function removeArchitectureAxis(doc,id) {
 const next=clone(migrateArchitectureLayers(doc)),before=next.data.axes.length;
 next.data.axes=next.data.axes.filter(axis=>axis.id!==id);
 if(next.data.axes.length===before)throw new Error("Architecture axis not found.");
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function snapCoordinate(value, grid) {
  if (!finite(value) || !finite(grid) || grid <= 0) throw new RangeError("Invalid coordinate or grid.");
  return Math.round(value / grid) * grid;
}

export function addArchitectureElement(doc, element) {
  ensureArchitecture(doc);
  if (!element || !ARCHITECTURE_ELEMENT_TYPES.includes(element.type))
    throw new TypeError("Unsupported architecture element.");
  const { x, y, width, height } = element;
  if (![x, y, width, height].every(finite) || width <= 0 || height <= 0)
    throw new RangeError("Element geometry must use finite coordinates and positive dimensions.");
  const grid = doc.data.grid;
  const selectedLayerId=element.layerId||layerForType(element.type),selectedLayer=doc.data.layers?.find(layer=>layer.id===selectedLayerId),selectedLevelId=element.levelId||doc.data.levels[0].id;
  if(!selectedLayer)throw new Error("Architecture layer does not exist.");
  if(selectedLayer.locked)throw new Error("Architecture layer is locked.");
  if(!doc.data.levels.some(level=>level.id===selectedLevelId))throw new Error("Architecture level does not exist.");
  const properties={zHeight:defaultHeight(element.type),...(element.type==="window"?{sillHeight:.9}:{}),...clone(element.properties||{})};
  if(!finite(properties.zHeight)||properties.zHeight<=0)throw new RangeError("Element 3D height must be positive.");
  const hostWallId=element.type==="door"||element.type==="window"?element.wallId||null:null;
  if(hostWallId){const host=doc.data.elements.find(item=>item.id===hostWallId);if(!host||host.type!=="wall"||host.levelId!==selectedLevelId)throw new Error("Opening host must be a wall on the same level.");}
  const normalized = {
    id: element.id || globalThis.crypto?.randomUUID?.() || "element-" + (doc.data.elements.length + 1),
    type: element.type,
    ...(hostWallId?{wallId:hostWallId}:{}),
    layerId: selectedLayerId,
    levelId: selectedLevelId,
    x: finite(element.rotation)&&element.rotation!==0?x:snapCoordinate(x,grid), y: finite(element.rotation)&&element.rotation!==0?y:snapCoordinate(y,grid),
    width: Math.max(grid, snapCoordinate(width, grid)), height: Math.max(grid, snapCoordinate(height, grid)),
    rotation: finite(element.rotation) ? element.rotation : 0,
    properties,
    label: typeof element.label==="string"?element.label:""
  };
  if (normalized.width <= 0 || normalized.height <= 0) throw new RangeError("Element is smaller than the active grid.");
  const next = clone(doc);
  if (next.data.elements.some(item => item.id === normalized.id)) throw new Error("Duplicate architecture element id.");
  next.data.elements.push(normalized);
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

export function updateArchitectureElement(doc, id, patch) {
  ensureArchitecture(doc);
  const next = clone(doc), index = next.data.elements.findIndex(item => item.id === id);
  if (index < 0) throw new Error("Architecture element not found.");
  const current = next.data.elements[index], merged = { ...current, ...clone(patch), id: current.id };
  const currentLayer=next.data.layers?.find(layer=>layer.id===current.layerId),targetLayer=next.data.layers?.find(layer=>layer.id===merged.layerId);
  if(currentLayer?.locked)throw new Error("Architecture layer is locked.");
  if(!targetLayer)throw new Error("Target architecture layer does not exist.");
  if(targetLayer.locked)throw new Error("Target architecture layer is locked.");
  for (const key of ["x", "y", "width", "height"]) if (!finite(merged[key])) throw new TypeError("Invalid geometry field: " + key);
  if (merged.width <= 0 || merged.height <= 0) throw new RangeError("Element dimensions must be positive.");
  if(!ARCHITECTURE_ELEMENT_TYPES.includes(merged.type))throw new TypeError("Unsupported architecture element type.");
  if(!doc.data.levels.some(level=>level.id===merged.levelId))throw new Error("Element level does not exist.");
  if(Array.isArray(doc.data.layers)&&!doc.data.layers.some(layer=>layer.id===merged.layerId))throw new Error("Element layer does not exist.");
  if(!finite(merged.rotation))throw new TypeError("Element rotation must be finite.");
  if(!merged.properties||typeof merged.properties!=="object"||Array.isArray(merged.properties))throw new TypeError("Element properties must be an object.");
  if(!finite(merged.properties.zHeight)||merged.properties.zHeight<=0)throw new RangeError("Element 3D height must be positive.");
  if(merged.type==="window"&&(!finite(merged.properties.sillHeight)||merged.properties.sillHeight<0))throw new RangeError("Window sill height must be zero or greater.");
  if(typeof merged.label!=="string")throw new TypeError("Element label must be text.");
  if(merged.type==="door"||merged.type==="window"){if(merged.wallId){const host=next.data.elements.find(item=>item.id===merged.wallId);if(!host||host.type!=="wall"||host.levelId!==merged.levelId)throw new Error("Opening host must be a wall on the same level.");}}else delete merged.wallId;
  for (const key of ["x", "y", "width", "height"]) merged[key] = snapCoordinate(merged[key], next.data.grid);
  next.data.elements[index] = merged;
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

export function removeArchitectureElement(doc, id) {
  ensureArchitecture(doc);
  const item=doc.data.elements.find(element=>element.id===id);
  if(!item)throw new Error("Architecture element not found.");
  const layer=doc.data.layers?.find(entry=>entry.id===item.layerId);
  if(layer?.locked)throw new Error("Architecture layer is locked.");
  if(item.type==="wall"&&doc.data.elements.some(entry=>entry.wallId===id))throw new Error("This wall hosts doors or windows. Reassign or remove its hosted openings first.");
  const next = clone(doc), before = next.data.elements.length;
  next.data.elements = next.data.elements.filter(item => item.id !== id);
  if(Array.isArray(next.data.relationships))next.data.relationships=next.data.relationships.filter(link=>link.sourceId!==id&&link.targetId!==id);
  if (next.data.elements.length === before) throw new Error("Architecture element not found.");
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

function wallLocalPoint(wall,point){
 const angle=-(wall.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=wall.x+wall.width/2,cy=wall.y+wall.height/2,dx=point.x-cx,dy=point.y-cy;
 return {x:cx+dx*c-dy*s,y:cy+dx*s+dy*c};
}
function wallWorldPoint(wall,point){
 const angle=(wall.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=wall.x+wall.width/2,cy=wall.y+wall.height/2,dx=point.x-cx,dy=point.y-cy;
 return {x:cx+dx*c-dy*s,y:cy+dx*s+dy*c};
}
function projectedOpeningOnWall(wall,opening){
 const angle=(opening.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=opening.x+opening.width/2,cy=opening.y+opening.height/2;
 const points=[[-opening.width/2,-opening.height/2],[opening.width/2,-opening.height/2],[opening.width/2,opening.height/2],[-opening.width/2,opening.height/2]].map(([x,y])=>wallLocalPoint(wall,{x:cx+x*c-y*s,y:cy+x*s+y*c}));
 return {minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};
}
export function calculateWallOpeningSegments(wall, openings, tolerance=0.15) {
 if(!wall||wall.type!=="wall"||![wall.x,wall.y,wall.width,wall.height,wall.rotation||0].every(finite)||wall.width<=0||wall.height<=0)throw new TypeError("A valid wall element is required.");
 if(!Array.isArray(openings)||!finite(tolerance)||tolerance<0)throw new TypeError("Invalid wall opening collection or tolerance.");
 const alongX=wall.width>=wall.height,start=alongX?wall.x:wall.y,end=start+(alongX?wall.width:wall.height),cross=alongX?wall.y+wall.height/2:wall.x+wall.width/2,band=alongX?wall.height:wall.width,cuts=[];
 for(const opening of openings){
  if(!opening||!["door","window"].includes(opening.type)||opening.levelId!==wall.levelId||(opening.wallId&&opening.wallId!==wall.id))continue;
  const box=projectedOpeningOnWall(wall,opening),a=alongX?box.minX:box.minY,b=alongX?box.maxX:box.maxY,lo=alongX?box.minY:box.minX,hi=alongX?box.maxY:box.maxX;
  if(Math.min(hi,cross+band/2+tolerance)-Math.max(lo,cross-band/2-tolerance)<=0)continue;
  const clippedA=Math.max(start,a),clippedB=Math.min(end,b);if(clippedB>clippedA)cuts.push([clippedA,clippedB]);
 }
 cuts.sort((a,b)=>a[0]-b[0]);const merged=[];
 for(const cut of cuts){const last=merged.at(-1);if(last&&cut[0]<=last[1])last[1]=Math.max(last[1],cut[1]);else merged.push([...cut]);}
 const segments=[];let cursor=start;for(const [a,b] of merged){if(a>cursor)segments.push([cursor,a]);cursor=Math.max(cursor,b)}if(cursor<end)segments.push([cursor,end]);return segments;
}
export function snapArchitectureOpeningToWall(doc,opening,tolerance=0.6) {
 ensureArchitecture(doc);
 if(!opening||!["door","window"].includes(opening.type)||![opening.x,opening.y,opening.width,opening.height].every(finite)||opening.width<=0||opening.height<=0||!finite(tolerance)||tolerance<0)throw new TypeError("A valid door/window and snapping tolerance are required.");
 const levelId=opening.levelId||doc.data.levels[0]?.id,cx=opening.x+opening.width/2,cy=opening.y+opening.height/2,candidates=[];
 for(const wall of doc.data.elements){
  if(wall.type!=="wall"||wall.levelId!==levelId)continue;
  const layer=doc.data.layers?.find(item=>item.id===wall.layerId);if(layer?.visible===false)continue;
  const local=wallLocalPoint(wall,{x:cx,y:cy}),alongX=wall.width>=wall.height,longSide=alongX?wall.width:wall.height,thickness=alongX?wall.height:wall.width;
  const box=projectedOpeningOnWall(wall,opening),a=alongX?box.minX:box.minY,b=alongX?box.maxX:box.maxY,lo=alongX?box.minY:box.minX,hi=alongX?box.maxY:box.maxX;
  const wallStart=alongX?wall.x:wall.y,wallEnd=wallStart+longSide,wallCross=alongX?wall.y+wall.height/2:wall.x+wall.width/2;
  const distance=Math.abs((alongX?local.y:local.x)-wallCross);
  if(distance>tolerance||Math.min(wallEnd,b)-Math.max(wallStart,a)<.05)continue;
  const span=Number(Math.min(longSide,b-a).toFixed(10));if(span<.05)continue;
  const start=Math.max(wallStart,Math.min(wallEnd-span,(alongX?local.x:local.y)-span/2));
  const center=alongX?{x:start+span/2,y:wallCross}:{x:wallCross,y:start+span/2},world=wallWorldPoint(wall,center);
  candidates.push({wall,alongX,distance,span,thickness,start,world});
 }
 candidates.sort((a,b)=>a.distance-b.distance||b.span-a.span);const best=candidates[0];
 if(!best)throw new Error("ضع الباب أو النافذة فوق جدار قريب أولاً؛ لم يتم العثور على جدار مناسب.");
 const angle=best.wall.rotation||0;
 return best.alongX?{x:best.world.x-best.span/2,y:best.world.y-best.thickness/2,width:best.span,height:best.thickness,rotation:angle,wallId:best.wall.id}:{x:best.world.x-best.thickness/2,y:best.world.y-best.span/2,width:best.thickness,height:best.span,rotation:angle,wallId:best.wall.id};
}
export function selectArchitectureFacadeElements(doc,levelId,axis,position,tolerance=0.15) {
 ensureArchitecture(doc);
 if(!doc.data.levels.some(level=>level.id===levelId))throw new Error("Architecture level not found.");
 if(!["x","y"].includes(axis)||!finite(position)||!finite(tolerance)||tolerance<0)throw new TypeError("Invalid facade axis, position, or tolerance.");
 return doc.data.elements.filter(el=>{
  if(el.levelId!==levelId)return false;
  const layer=doc.data.layers?.find(item=>item.id===el.layerId);if(layer?.visible===false)return false;
  const angle=(el.rotation||0)*Math.PI/180,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
  const center=axis==="y"?el.y+el.height/2:el.x+el.width/2;
  const halfExtent=axis==="y"?(sin*el.width+cos*el.height)/2:(cos*el.width+sin*el.height)/2;
  return Math.abs(center-position)<=halfExtent+tolerance;
 });
}
export function selectArchitectureSectionElements(doc,levelId,height) {
 ensureArchitecture(doc);
 const level=doc.data.levels.find(item=>item.id===levelId);
 if(!level)throw new Error("Architecture level not found.");
 if(!finite(height)||height<0)throw new RangeError("Section height must be zero or greater.");
 const cut=level.elevation+height;
 return doc.data.elements.filter(el=>{
  if(el.levelId!==levelId)return false;
  const layer=doc.data.layers?.find(item=>item.id===el.layerId);if(layer?.visible===false)return false;
  const base=level.elevation+(el.type==="window"?(el.properties?.sillHeight??.9):0);
  const top=level.elevation+(el.properties?.zHeight??defaultHeight(el.type));
  return cut>=base&&cut<=top;
 });
}

export function calculateRoomArea(doc, roomId) {
  ensureArchitecture(doc);
  const room = doc.data.elements.find(item => item.id === roomId && item.type === "room");
  if (!room) throw new Error("Room not found.");
  return room.width * room.height;
}


export function duplicateArchitectureElement(doc,id,{offsetX,offsetY}={}) {
  ensureArchitecture(doc);
  const item=doc.data.elements.find(entry=>entry.id===id);
  if(!item)throw new Error("Architecture element not found.");
  const step=doc.data.grid;
  return addArchitectureElement(doc,{...clone(item),id:undefined,x:item.x+(finite(offsetX)?offsetX:step),y:item.y+(finite(offsetY)?offsetY:step)});
}

export function calculateArchitectureSummary(doc,levelId) {
  ensureArchitecture(doc);
  const elements=doc.data.elements.filter(item=>!levelId||item.levelId===levelId);
  const rooms=elements.filter(item=>item.type==="room");
  const counts=Object.fromEntries(ARCHITECTURE_ELEMENT_TYPES.map(type=>[type,elements.filter(item=>item.type===type).length]));
  return {elementCount:elements.length,roomCount:rooms.length,roomArea:rooms.reduce((sum,room)=>sum+room.width*room.height,0),roomPerimeter:rooms.reduce((sum,room)=>sum+2*(room.width+room.height),0),slabArea:elements.filter(item=>item.type==="slab").reduce((sum,item)=>sum+item.width*item.height,0),approximateVolume:elements.filter(item=>["wall","column","slab","beam"].includes(item.type)).reduce((sum,item)=>sum+item.width*item.height*(item.properties?.zHeight??defaultHeight(item.type)),0),wallLength:elements.filter(item=>item.type==="wall").reduce((sum,wall)=>sum+Math.max(wall.width,wall.height),0),counts};
}

export function validateArchitectureModel(doc) {
  doc=migrateArchitectureLayers(doc);
  ensureArchitecture(doc);
  const errors = [], ids = new Set(), levels = new Set(doc.data.levels.map(level => level.id));
  if(!doc.data.levels.length)errors.push("At least one architecture level is required.");
  if(new Set(doc.data.levels.map(level=>level.id)).size!==doc.data.levels.length)errors.push("Duplicate architecture level id.");
  for(const level of doc.data.levels)if(!level.id||!level.name||!finite(level.elevation))errors.push("Invalid architecture level.");
  for (const element of doc.data.elements) {
    if (ids.has(element.id)) errors.push("Duplicate element id: " + element.id);
    ids.add(element.id);
    if (!levels.has(element.levelId)) errors.push("Unknown level for element: " + element.id);
    if(Array.isArray(doc.data.layers)&&!doc.data.layers.some(layer=>layer.id===element.layerId))errors.push("Unknown layer for element: "+element.id);
    if (!ARCHITECTURE_ELEMENT_TYPES.includes(element.type)||![element.x, element.y, element.width, element.height,element.rotation].every(finite) || element.width <= 0 || element.height <= 0)
      errors.push("Invalid geometry: " + element.id);
    if(!element.properties||typeof element.properties!=="object"||!finite(element.properties.zHeight)||element.properties.zHeight<=0)errors.push("Invalid vertical height: "+element.id);
    if(element.type==="window"&&(!finite(element.properties.sillHeight)||element.properties.sillHeight<0))errors.push("Invalid window sill height: "+element.id);
    if(typeof element.label!=="string")errors.push("Invalid element label: "+element.id);
    if(element.wallId){const host=doc.data.elements.find(item=>item.id===element.wallId);if(!["door","window"].includes(element.type)||!host||host.type!=="wall"||host.levelId!==element.levelId)errors.push("Invalid opening host wall: "+element.id);}
  }
  return { valid: errors.length === 0, errors, elementCount: doc.data.elements.length };
}

/**
 * Splits the visible wall elevation into solid panels around explicitly hosted
 * doors and windows. Coordinates are local to the wall's long axis and level.
 * This is a face-preview helper, not a complete watertight BIM solid operation.
 */
export function calculateArchitectureWallElevationPanels(wall, openings=[], tolerance=1e-8) {
 if(!wall||wall.type!=="wall"||![wall.x,wall.y,wall.width,wall.height].every(finite)||wall.width<=0||wall.height<=0)throw new TypeError("A valid wall is required.");
 if(!Array.isArray(openings)||!finite(tolerance)||tolerance<0)throw new TypeError("Invalid wall opening inputs.");
 const wallHeight=wall.properties?.zHeight??defaultHeight("wall");
 if(!finite(wallHeight)||wallHeight<=0)throw new RangeError("Wall height must be positive.");
 const alongX=wall.width>=wall.height,start=alongX?wall.x:wall.y,end=start+(alongX?wall.width:wall.height),cross=alongX?wall.y+wall.height/2:wall.x+wall.width/2,band=alongX?wall.height:wall.width;
 const voids=[];
 for(const opening of openings){
  if(!opening||!["door","window"].includes(opening.type)||opening.wallId!==wall.id||opening.levelId!==wall.levelId)continue;
  const box=projectedOpeningOnWall(wall,opening),a=alongX?box.minX:box.minY,b=alongX?box.maxX:box.maxY,lo=alongX?box.minY:box.minX,hi=alongX?box.maxY:box.maxX;
  const sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9):0;
  const height=Number(opening.properties?.zHeight??(opening.type==="door"?2.1:1.2));
  if(![a,b,lo,hi,sill,height].every(finite)||b<=a||sill<0||height<=0)continue;
  const crossOverlap=Math.min(hi,cross+band/2+tolerance)-Math.max(lo,cross-band/2-tolerance);
  if(crossOverlap<=0)continue;
  const clippedStart=Math.max(start,a),clippedEnd=Math.min(end,b),bottom=Math.max(0,sill),top=Math.min(wallHeight,sill+height);
  if(clippedEnd-clippedStart>tolerance&&top-bottom>tolerance)voids.push({start:clippedStart,end:clippedEnd,bottom,top});
 }
 const xs=[start,end,...voids.flatMap(v=>[v.start,v.end])].sort((a,b)=>a-b).filter((v,i,a)=>i===0||Math.abs(v-a[i-1])>tolerance);
 const zs=[0,wallHeight,...voids.flatMap(v=>[v.bottom,v.top])].sort((a,b)=>a-b).filter((v,i,a)=>i===0||Math.abs(v-a[i-1])>tolerance);
 const panels=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const midX=(xs[i]+xs[i+1])/2,midZ=(zs[j]+zs[j+1])/2;
  if(voids.some(v=>midX>v.start-tolerance&&midX<v.end+tolerance&&midZ>v.bottom-tolerance&&midZ<v.top+tolerance))continue;
  panels.push({start:xs[i],end:xs[i+1],bottom:zs[j],top:zs[j+1]});
 }
 return panels;
}
