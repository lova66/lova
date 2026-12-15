import { createDocument, validateDocument } from "./editor-core.mjs";

export const DRAFTING_SCHEMA = "lova.architectural-drafting";
export const DRAFTING_TOOLS = Object.freeze(["select","pencil","polyline","curve","arc","line","rectangle","ellipse","dimension","text","eraser"]);
export const DRAFTING_FILL_PATTERNS = Object.freeze(["none","solid","diagonal","cross"]);
export const DRAFTING_COMPONENT_TYPES = Object.freeze(["door","window","column","staircase"]);
export function insertDraftingComponent(doc,{type,x,y,width=90,height=210,layerId=doc?.data?.activeLayerId,id}={}) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  if(!DRAFTING_COMPONENT_TYPES.includes(type))throw new TypeError("Unsupported drafting component.");
  if(![x,y,width,height].every(finite)||width<=0||height<=0)throw new TypeError("Component position and dimensions must be finite and positive.");
  const layer=doc.data.layers.find(entry=>entry.id===layerId);if(!layer||layer.locked)throw new Error("The target component layer is unavailable or locked.");
  const base=id||("component-"+type+"-"+(doc.revision+1));
  if(doc.data.entities.some(entity=>entity.blockId===base))throw new Error("Component identifier already exists.");
  const common={layerId,blockId:base,componentType:type};
  let shapes=[];
  if(type==="door"){
    shapes=[{type:"line",x,y,x2:x,y2:y+height},{type:"line",x,y,x2:x+width,y2:y},{type:"arc",cx:x,cy:y,radius:width,startAngle:0,endAngle:90}];
  } else if(type==="window"){
    shapes=[{type:"line",x,y,x2:x+width,y2:y},{type:"line",x,y:y+height,x2:x+width,y2:y+height},{type:"line",x,y:y+height*.18,x2:x+width,y2:y+height*.18},{type:"line",x,y:y+height*.82,x2:x+width,y2:y+height*.82}];
  } else if(type==="column"){
    shapes=[{type:"rectangle",x,y,width,height,fillPattern:"none"}];
  } else {
    const count=Math.max(3,Math.min(20,Math.floor(height/25)));
    shapes=[{type:"line",x,y,x2:x+width,y2:y}];
    for(let i=1;i<count;i++){const yy=y+height*i/count;shapes.push({type:"line",x,y:yy,x2:x+width,y2:yy});}
    shapes.push({type:"line",x,y:y+height,x2:x+width,y2:y+height});
  }
  let next=doc;const entityIds=[];
  for(let i=0;i<shapes.length;i++){const entityId=base+"-"+(i+1);next=addDraftingEntity(next,{...common,...shapes[i],id:entityId});entityIds.push(entityId);}
  return {document:next,componentId:base,entityIds};
}

const clone = value => structuredClone(value);
const finite = value => Number.isFinite(value);

export function createDraftingDocument({id,title="لوحة رسم معماري",width=420,height=297,scale="1:100"}={}) {
  if(!id) throw new TypeError("Drafting document id is required.");
  if(!finite(width)||width<=0||!finite(height)||height<=0) throw new RangeError("Sheet dimensions must be positive.");
  return createDocument({id,specialty:"architecture",title,units:"mm",data:{domainSchema:DRAFTING_SCHEMA,sheet:{width,height,scale,orientation:width>=height?"landscape":"portrait",paperSize:"A3"},layers:[{id:"construction",name:"خطوط الإنشاء",visible:true,locked:false},{id:"dimensions",name:"الأبعاد",visible:true,locked:false},{id:"annotations",name:"التسميات",visible:true,locked:false}],activeLayerId:"construction",gridSpacing:10,entities:[]}});
}
export function validateDraftingDocument(doc) {
  const base=validateDocument(doc);const errors=[...base.errors];
  if(doc?.specialty!=="architecture"||doc?.data?.domainSchema!==DRAFTING_SCHEMA) errors.push("Not a LOVA Drafting Studio document.");
  if(!Array.isArray(doc?.data?.entities)) errors.push("Drafting entities must be an array.");
  else for(const [i,e] of doc.data.entities.entries()){
    if(!e||!DRAFTING_TOOLS.includes(e.type)||e.type==="select"||e.type==="eraser")errors.push("Invalid drafting entity at "+i+".");
    if(![e.x,e.y,e.x2,e.y2,e.width,e.height,e.rotation,e.cx,e.cy,e.radius,e.startAngle,e.endAngle].filter(v=>v!==undefined).every(finite))errors.push("Invalid drafting coordinates or rotation at "+i+".");
    if(["pencil","polyline","curve"].includes(e.type)){if(typeof e.path!=="string")errors.push("Drafting path is required at "+i+".");else try{const points=parseDraftingPath(e.path);if(e.closed&&points.length<3)errors.push("Closed paths require at least three vertices at "+i+".")}catch{errors.push("Invalid editable path geometry at "+i+".")}if(e.closed!==undefined&&typeof e.closed!=="boolean")errors.push("Path closed flag must be boolean at "+i+".")}if(e.type==="arc"&&(!finite(e.cx)||!finite(e.cy)||!finite(e.radius)||e.radius<=0||!finite(e.startAngle)||!finite(e.endAngle)||e.startAngle===e.endAngle))errors.push("Invalid arc geometry at "+i+".");if(e.lineWeightMm!==undefined&&(!finite(e.lineWeightMm)||e.lineWeightMm<0.05||e.lineWeightMm>2))errors.push("Invalid plotted line weight at "+i+".");if(e.fillPattern!==undefined&&!DRAFTING_FILL_PATTERNS.includes(e.fillPattern))errors.push("Unsupported drafting fill pattern at "+i+".");if(e.fillPattern&&e.fillPattern!=="none"&&!((e.type==="rectangle"||e.type==="ellipse")||(["pencil","polyline","curve"].includes(e.type)&&e.closed)))errors.push("Fill patterns require a closed drafting shape at "+i+".");if(typeof e.id!=="string"||!e.id)errors.push("Drafting entity id is required at "+i+".");if(e.type==="dimension"&&e.targetEntityId!==undefined){const target=doc.data.entities.find(candidate=>candidate.id===e.targetEntityId);if(!target||target.type!=="line")errors.push("Associative dimensions must reference an existing line at "+i+".");}
  }
  return {valid:errors.length===0,errors};
}
export function addDraftingEntity(doc,entity) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  if(!entity||!DRAFTING_TOOLS.includes(entity.type)||["select","eraser"].includes(entity.type))throw new TypeError("Unsupported drafting entity type.");
  const values=[entity.x,entity.y,entity.x2,entity.y2,entity.width,entity.height,entity.cx,entity.cy,entity.radius,entity.startAngle,entity.endAngle].filter(v=>v!==undefined);
  if(!values.every(finite))throw new TypeError("Drafting coordinates must be finite.");
  if(entity.type==="arc"&&(!(entity.radius>0)||entity.startAngle===entity.endAngle||!finite(entity.startAngle)||!finite(entity.endAngle)))throw new TypeError("Arc radius must be positive and its angles must differ.");
  if(entity.lineWeightMm!==undefined&&(!finite(entity.lineWeightMm)||entity.lineWeightMm<0.05||entity.lineWeightMm>2))throw new TypeError("Plotted line weight must be between 0.05 and 2 mm.");
  if(entity.fillPattern!==undefined&&!DRAFTING_FILL_PATTERNS.includes(entity.fillPattern))throw new TypeError("Unsupported drafting fill pattern.");
  if(entity.fillPattern&&entity.fillPattern!=="none"&&!((entity.type==="rectangle"||entity.type==="ellipse")||(["pencil","polyline","curve"].includes(entity.type)&&entity.closed)))throw new TypeError("Fill patterns require a closed drafting shape.");
  if(["pencil","polyline","curve"].includes(entity.type)){const points=parseDraftingPath(entity.path);if(entity.closed&&points.length<3)throw new TypeError("Closed paths require at least three vertices.");if(entity.closed!==undefined&&typeof entity.closed!=="boolean")throw new TypeError("Path closed flag must be boolean.");}
  const next=clone(doc);const id=entity.id||"draft-"+(next.data.entities.length+1);
  if(next.data.entities.some(e=>e.id===id))throw new Error("Duplicate drafting entity id.");
  const layerId=entity.layerId||next.data.activeLayerId;
  const layer=next.data.layers.find(l=>l.id===layerId);if(!layer||layer.locked)throw new Error("The target drafting layer is unavailable or locked.");
  next.data.entities.push({...clone(entity),id,layerId});next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function updateDraftingEntity(doc,id,patch) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),item=next.data.entities.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=next.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  const merged={...item,...clone(patch),id};
  if(merged.layerId!==item.layerId){const targetLayer=next.data.layers.find(l=>l.id===merged.layerId);if(!targetLayer||targetLayer.locked)throw new Error("The target drafting layer is unavailable or locked.")}
  if(![merged.x,merged.y,merged.x2,merged.y2,merged.width,merged.height,merged.rotation,merged.cx,merged.cy,merged.radius,merged.startAngle,merged.endAngle,merged.fontSize,merged.dimensionTextHeight,merged.dimensionTextOffset].filter(v=>v!==undefined).every(finite))throw new TypeError("Drafting coordinates and rotation must be finite; text dimensions must also be finite.");
  if(merged.type==="arc"&&(!(merged.radius>0)||merged.startAngle===merged.endAngle))throw new TypeError("Arc radius must be positive and its angles must differ.");
  if(merged.lineWeightMm!==undefined&&(!finite(merged.lineWeightMm)||merged.lineWeightMm<0.05||merged.lineWeightMm>2))throw new TypeError("Plotted line weight must be between 0.05 and 2 mm.");
  if(merged.fillPattern!==undefined&&!DRAFTING_FILL_PATTERNS.includes(merged.fillPattern))throw new TypeError("Unsupported drafting fill pattern.");
  if(merged.fillPattern&&merged.fillPattern!=="none"&&!((merged.type==="rectangle"||merged.type==="ellipse")||(["pencil","polyline","curve"].includes(merged.type)&&merged.closed)))throw new TypeError("Fill patterns require a closed drafting shape.");
  if(["pencil","polyline","curve"].includes(merged.type)){const points=parseDraftingPath(merged.path);if(merged.closed&&points.length<3)throw new TypeError("Closed paths require at least three vertices.");if(merged.closed!==undefined&&typeof merged.closed!=="boolean")throw new TypeError("Path closed flag must be boolean.");}
  Object.assign(item,merged);for(const dimension of next.data.entities.filter(e=>e.type==="dimension"&&e.targetEntityId===id)){if(item.type==="line"){dimension.x=item.x;dimension.y=item.y;dimension.x2=item.x2;dimension.y2=item.y2}}next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function removeDraftingEntity(doc,id) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),item=next.data.entities.find(e=>e.id===id);if(!item)return next;
  if(next.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
  next.data.entities.filter(e=>e.type==="dimension"&&e.targetEntityId===id).forEach(e=>{delete e.targetEntityId});next.data.entities=next.data.entities.filter(e=>e.id!==id);next.revision++;next.updatedAt=new Date().toISOString();return next;
}



export function calculateDraftingEntityMetrics(entity){
 if(!entity||typeof entity.type!=="string")throw new TypeError("A drafting entity is required.");
 let length=null,area=null;
 if(entity.type==="line"||entity.type==="dimension")length=Math.hypot(entity.x2-entity.x,entity.y2-entity.y);
 else if(entity.type==="rectangle"){length=2*(Math.abs(entity.width)+Math.abs(entity.height));area=Math.abs(entity.width*entity.height)}
 else if(entity.type==="ellipse"){const a=Math.abs(entity.width)/2,b=Math.abs(entity.height)/2;area=Math.PI*a*b;length=Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))}
 else if(entity.type==="arc"){const sweep=Math.abs(entity.endAngle-entity.startAngle)*Math.PI/180;length=Math.abs(entity.radius)*sweep}
 else if(["pencil","polyline","curve"].includes(entity.type)){const points=parseDraftingPath(entity.path);length=0;for(let i=1;i<points.length;i++)length+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);if(entity.closed){length+=Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y);let twiceArea=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];twiceArea+=a.x*b.y-b.x*a.y}area=Math.abs(twiceArea)/2}}
 return {length:length===null?null:length/10,area:area===null?null:area/100,units:"m"};
}

export function updateDraftingSheet(doc,patch={}){
 const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const paperSizes={A4:[297,210],A3:[420,297],A2:[594,420]},next=clone(doc),sheet=next.data.sheet;
 const paperSize=patch.paperSize??sheet.paperSize??"A3",orientation=patch.orientation??sheet.orientation??"landscape",scale=patch.scale??sheet.scale??"1:100";
 if(!paperSizes[paperSize])throw new TypeError("Unsupported architectural paper size.");
 if(!["landscape","portrait"].includes(orientation))throw new TypeError("Unsupported paper orientation.");
 if(!["1:20","1:50","1:100","1:200"].includes(scale))throw new TypeError("Unsupported drafting scale.");
 let [width,height]=paperSizes[paperSize];if(orientation==="portrait")[width,height]=[height,width];
 Object.assign(sheet,{paperSize,orientation,scale,width,height});next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function updateDraftingGridSpacing(doc,spacing){
 const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(![1,2,5,10,20,50].includes(spacing))throw new TypeError("Unsupported metric grid spacing.");
 const next=clone(doc);next.data.gridSpacing=spacing;next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function addDraftingLayer(doc,{id,name}={}){
 const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(typeof name!=="string"||!name.trim())throw new TypeError("Layer name is required.");
 const next=clone(doc),layerId=id||"layer-"+(next.revision+1);
 if(next.data.layers.some(layer=>layer.id===layerId))throw new Error("Duplicate drafting layer id.");
 next.data.layers.push({id:layerId,name:name.trim(),visible:true,locked:false,color:"#30352B",lineStyle:"continuous",lineWeightMm:0.25});
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function removeDraftingLayer(doc,id,{moveEntitiesTo=null}={}){
 const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(doc.data.layers.length<=1)throw new Error("At least one drafting layer must remain.");
 const source=doc.data.layers.find(layer=>layer.id===id);if(!source)throw new Error("Drafting layer not found.");
 if(source.locked)throw new Error("Unlock the drafting layer before deleting it.");
 const target=moveEntitiesTo?doc.data.layers.find(layer=>layer.id===moveEntitiesTo):doc.data.layers.find(layer=>layer.id!==id);
 if(!target||target.id===id||target.locked)throw new Error("Choose an existing unlocked destination layer.");
 const next=clone(doc);next.data.entities.forEach(entity=>{if(entity.layerId===id)entity.layerId=target.id});
 next.data.layers=next.data.layers.filter(layer=>layer.id!==id);
 if(next.data.activeLayerId===id)next.data.activeLayerId=target.id;
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function reorderDraftingLayer(doc,id,direction) {
 const next=clone(doc),index=next.data.layers.findIndex(layer=>layer.id===id);
 if(index<0)throw new Error("Drafting layer not found.");
 if(direction!=="up"&&direction!=="down")throw new Error("Layer direction must be up or down.");
 const target=index+(direction==="up"?-1:1);
 if(target<0||target>=next.data.layers.length)return next;
 [next.data.layers[index],next.data.layers[target]]=[next.data.layers[target],next.data.layers[index]];
 next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function updateDraftingLayer(doc,id,patch) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),layer=next.data.layers.find(l=>l.id===id);if(!layer)throw new Error("Drafting layer not found.");
  if(patch.name!==undefined){if(typeof patch.name!=="string"||!patch.name.trim())throw new TypeError("Layer name is required.");layer.name=patch.name.trim();}
  if(patch.visible!==undefined)layer.visible=Boolean(patch.visible);
  if(patch.locked!==undefined)layer.locked=Boolean(patch.locked);
  if(patch.color!==undefined){if(typeof patch.color!=="string"||!/^#[0-9a-f]{6}$/i.test(patch.color))throw new TypeError("Layer color must be a six-digit hex color.");layer.color=patch.color.toUpperCase();}
  if(patch.lineStyle!==undefined){if(!["continuous","dashed","center","dotted"].includes(patch.lineStyle))throw new TypeError("Unsupported layer line style.");layer.lineStyle=patch.lineStyle;}
  if(patch.lineWeightMm!==undefined){if(!finite(patch.lineWeightMm)||patch.lineWeightMm<0.05||patch.lineWeightMm>2)throw new TypeError("Layer line weight must be between 0.05 and 2 mm.");layer.lineWeightMm=patch.lineWeightMm;}
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function translateDraftingEntity(doc,id,dx,dy) {
  if(!finite(dx)||!finite(dy)) throw new TypeError("Translation offsets must be finite.");
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),item=next.data.entities.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  if(next.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
  for(const key of ["x","y","x2","y2","cx","cy"])if(finite(item[key]))item[key]+=key==="x"||key==="x2"||key==="cx"?dx:dy;
  if(typeof item.path==="string")item.path=item.path.replace(/([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,(_,command,x,y)=>command+" "+(Number(x)+dx)+" "+(Number(y)+dy));
  for(const dimension of next.data.entities.filter(e=>e.type==="dimension"&&e.targetEntityId===id)){if(item.type==="line"){dimension.x=item.x;dimension.y=item.y;dimension.x2=item.x2;dimension.y2=item.y2}}
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function findDraftingSnapPoint(doc,point,tolerance=14,excludeEntityId=null) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  if(!finite(point?.x)||!finite(point?.y)||!finite(tolerance)||tolerance<0)throw new TypeError("Snap point and tolerance must be finite.");
  let nearest=null,best=tolerance;
  for(const item of doc.data.entities){
    if(item.id===excludeEntityId)continue;
    const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer&&!layer.visible)continue;
    const candidates=[];
    if(finite(item.x)&&finite(item.y))candidates.push({x:item.x,y:item.y,kind:"endpoint"});if(item.type==="arc"){for(const angle of [item.startAngle,item.endAngle]){const radians=angle*Math.PI/180;candidates.push({x:item.cx+item.radius*Math.cos(radians),y:item.cy+item.radius*Math.sin(radians),kind:"endpoint"})}candidates.push({x:item.cx,y:item.cy,kind:"center"})}if(typeof item.path==="string"){for(const match of item.path.matchAll(/[ML]\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g))candidates.push({x:Number(match[1]),y:Number(match[2]),kind:"vertex"})}
    if(finite(item.x2)&&finite(item.y2))candidates.push({x:item.x2,y:item.y2,kind:"endpoint"});
    if(finite(item.x)&&finite(item.y)&&finite(item.x2)&&finite(item.y2))candidates.push({x:(item.x+item.x2)/2,y:(item.y+item.y2)/2,kind:"midpoint"});
    if(finite(item.width)&&finite(item.height)){
      candidates.push({x:item.x+item.width,y:item.y,kind:"corner"},{x:item.x,y:item.y+item.height,kind:"corner"},{x:item.x+item.width,y:item.y+item.height,kind:"corner"},{x:item.x+item.width/2,y:item.y+item.height/2,kind:"center"});
      if(item.type==="ellipse"){const cx=item.x+item.width/2,cy=item.y+item.height/2,rx=Math.abs(item.width/2),ry=Math.abs(item.height/2);candidates.push({x:cx+rx,y:cy,kind:"quadrant"},{x:cx,y:cy+ry,kind:"quadrant"},{x:cx-rx,y:cy,kind:"quadrant"},{x:cx,y:cy-ry,kind:"quadrant"})}
    }
    for(const candidate of candidates){const distance=Math.hypot(point.x-candidate.x,point.y-candidate.y);const featurePriority={endpoint:0,vertex:0,quadrant:0,corner:1,center:2,midpoint:3,nearest:4};const candidatePriority=featurePriority[candidate.kind]??5;const nearestPriority=featurePriority[nearest?.kind]??5;if(distance<=tolerance&&(distance<best||nearest&&candidatePriority<nearestPriority)){best=distance;nearest={...candidate,entityId:item.id??item.entityId??null,distance}}}
    if(item.type==="line"){
      const dx=item.x2-item.x,dy=item.y2-item.y,length2=dx*dx+dy*dy;
      if(length2>1e-12){const t=Math.max(0,Math.min(1,((point.x-item.x)*dx+(point.y-item.y)*dy)/length2)),projection={x:item.x+t*dx,y:item.y+t*dy},distance=Math.hypot(point.x-projection.x,point.y-projection.y);if(distance<best&&(!nearest||nearest.kind==="nearest")){best=distance;nearest={...projection,kind:"nearest",entityId:item.id,distance}}}
    }
  }
  const lines=doc.data.entities.filter(item=>item.type==="line"&&item.id!==excludeEntityId&&doc.data.layers.find(layer=>layer.id===item.layerId)?.visible!==false);
  for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
    const a=lines[i],b=lines[j],den=(a.x-a.x2)*(b.y-b.y2)-(a.y-a.y2)*(b.x-b.x2);if(Math.abs(den)<1e-9)continue;
    const detA=a.x*a.y2-a.y*a.x2,detB=b.x*b.y2-b.y*b.x2;
    const x=(detA*(b.x-b.x2)-(a.x-a.x2)*detB)/den,y=(detA*(b.y-b.y2)-(a.y-a.y2)*detB)/den;
    const within=(v,p,q)=>v>=Math.min(p,q)-1e-7&&v<=Math.max(p,q)+1e-7;
    if(!within(x,a.x,a.x2)||!within(y,a.y,a.y2)||!within(x,b.x,b.x2)||!within(y,b.y,b.y2))continue;
    const distance=Math.hypot(point.x-x,point.y-y);if(distance<=tolerance&&(!nearest||nearest.kind!=="intersection"||distance<best)){best=distance;nearest={x,y,kind:"intersection",entityId:a.id,otherEntityId:b.id,distance}}
  }
  return nearest;
}


export function parseDraftingPath(path){
 if(typeof path!=="string"||!path.trim())throw new TypeError("Drafting path must be a non-empty string.");
 const tokens=[...path.matchAll(/([ML])\s*(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s+(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/gi)];
 const residue=path.replace(/([ML])\s*(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s+(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/gi,"").replace(/[\s,]/g,"");
 if(residue||tokens.length<2||tokens[0][1].toUpperCase()!=="M")throw new TypeError("Only absolute M/L drafting paths with at least two vertices are editable.");
 const points=tokens.map((m,i)=>({command:i===0?"M":"L",x:Number(m[2]),y:Number(m[3])}));
 if(!points.every(p=>finite(p.x)&&finite(p.y)))throw new TypeError("Drafting path contains invalid coordinates.");
 return points;
}
function serializeDraftingPath(points){return points.map((p,i)=>(i?"L":"M")+" "+dxfNumber(p.x)+" "+dxfNumber(p.y)).join(" ")}
export function updateDraftingPathPoint(doc,id,index,point){
 if(!finite(point?.x)||!finite(point?.y)||!Number.isInteger(index))throw new TypeError("Path vertex and coordinates are invalid.");
 const item=doc?.data?.entities?.find(e=>e.id===id);if(!item||!["pencil","polyline","curve"].includes(item.type))throw new TypeError("Select an editable path entity.");
 if(doc.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
 const points=parseDraftingPath(item.path);if(index<0||index>=points.length)throw new RangeError("Path vertex index is outside the path.");
 points[index]={...points[index],x:point.x,y:point.y};return updateDraftingEntity(doc,id,{path:serializeDraftingPath(points)});
}
export function insertDraftingPathPoint(doc,id,segmentIndex){
 if(!Number.isInteger(segmentIndex))throw new TypeError("Path segment index must be an integer.");
 const item=doc?.data?.entities?.find(e=>e.id===id);if(!item||!["pencil","polyline","curve"].includes(item.type))throw new TypeError("Select an editable path entity.");
 if(doc.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
 const points=parseDraftingPath(item.path),closing=Boolean(item.closed)&&segmentIndex===points.length-1;if(segmentIndex<0||segmentIndex>=(item.closed?points.length:points.length-1))throw new RangeError("Path segment index is outside the path.");
 const a=points[segmentIndex],b=points[(segmentIndex+1)%points.length];points.splice(segmentIndex+1,0,{command:"L",x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 return updateDraftingEntity(doc,id,{path:serializeDraftingPath(points)});
}
export function removeDraftingPathPoint(doc,id,index){
 if(!Number.isInteger(index))throw new TypeError("Path vertex index must be an integer.");
 const item=doc?.data?.entities?.find(e=>e.id===id);if(!item||!["pencil","polyline","curve"].includes(item.type))throw new TypeError("Select an editable path entity.");
 if(doc.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
 const points=parseDraftingPath(item.path),minimum=item.closed?3:2;if(points.length<=minimum)throw new Error("A path must retain at least "+minimum+" vertices.");if(index<0||index>=points.length)throw new RangeError("Path vertex index is outside the path.");
 points.splice(index,1);return updateDraftingEntity(doc,id,{path:serializeDraftingPath(points)});
}

export function resizeDraftingEntity(doc,id,handle,point) {
  if(!finite(point?.x)||!finite(point?.y))throw new TypeError("Grip coordinates must be finite.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  let patch;
  if(item.type==="line"||item.type==="dimension"){
    if(handle==="start")patch={x:point.x,y:point.y};else if(handle==="end")patch={x2:point.x,y2:point.y};else throw new TypeError("Unsupported line grip.");
  }else if(item.type==="arc"){if(handle==="arc-center")patch={cx:point.x,cy:point.y};else if(handle==="arc-radius")patch={radius:Math.hypot(point.x-item.cx,point.y-item.cy)};else if(handle==="arc-start"||handle==="arc-end"){const angle=Math.atan2(point.y-item.cy,point.x-item.cx)*180/Math.PI;patch=handle==="arc-start"?{startAngle:angle}:{endAngle:angle}}else throw new TypeError("Unsupported arc grip.");
  }else if(item.type==="rectangle"||item.type==="ellipse"){
    if(!["nw","ne","sw","se"].includes(handle))throw new TypeError("Unsupported shape grip.");
    const oppositeX=handle.endsWith("w")?item.x+item.width:item.x;
    const oppositeY=handle.startsWith("n")?item.y+item.height:item.y;
    patch={x:Math.min(point.x,oppositeX),y:Math.min(point.y,oppositeY),width:Math.abs(point.x-oppositeX),height:Math.abs(point.y-oppositeY)};
  }else if(["pencil","polyline","curve"].includes(item.type)&&/^vertex-\d+$/.test(handle)){const index=Number(handle.slice(7));const points=parseDraftingPath(item.path);if(index<0||index>=points.length)throw new RangeError("Path vertex index is outside the path.");points[index]={...points[index],x:point.x,y:point.y};patch={path:serializeDraftingPath(points)}}else throw new TypeError("This drafting entity has no resize grips.");
  return updateDraftingEntity(doc,id,patch);
}

export function associateDraftingDimension(doc,dimensionId,targetEntityId) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const dimension=doc.data.entities.find(e=>e.id===dimensionId),target=doc.data.entities.find(e=>e.id===targetEntityId);
  if(!dimension||dimension.type!=="dimension")throw new TypeError("The selected entity is not a dimension.");
  if(!target||target.type!=="line")throw new TypeError("A dimension can only associate with a line entity.");
  if(doc.data.layers.find(l=>l.id===dimension.layerId)?.locked)throw new Error("The dimension layer is locked.");
  const next=clone(doc),d=next.data.entities.find(e=>e.id===dimensionId),line=next.data.entities.find(e=>e.id===targetEntityId);
  d.targetEntityId=line.id;d.x=line.x;d.y=line.y;d.x2=line.x2;d.y2=line.y2;
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function constrainDraftingPoint(start,end,mode="free",angleDegrees=45) {
  if(!finite(start?.x)||!finite(start?.y)||!finite(end?.x)||!finite(end?.y))throw new TypeError("Constraint coordinates must be finite.");
  const dx=end.x-start.x,dy=end.y-start.y;
  if(mode==="free")return {x:end.x,y:end.y};
  if(mode==="horizontal")return {x:end.x,y:start.y};
  if(mode==="vertical")return {x:start.x,y:end.y};
  if(mode==="diagonal-45"){const length=Math.max(Math.abs(dx),Math.abs(dy));return {x:start.x+Math.sign(dx||1)*length,y:start.y+Math.sign(dy||1)*length}}
  if(mode==="fixed-angle"){if(!finite(angleDegrees))throw new TypeError("Fixed angle must be finite.");const length=Math.hypot(dx,dy),angle=angleDegrees*Math.PI/180;return{x:start.x+length*Math.cos(angle),y:start.y+length*Math.sin(angle)}}
  throw new TypeError("Unsupported geometric constraint.");
}



function transformDraftingPath(path,transform){
  if(typeof path!=="string")return path;
  return path.replace(/([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,(_,command,x,y)=>{const p=transform({x:Number(x),y:Number(y)});return command+" "+dxfNumber(p.x)+" "+dxfNumber(p.y)});
}
export function rotateDraftingEntity(doc,id,degrees,origin=null){
  if(!finite(degrees))throw new TypeError("Rotation angle must be finite.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  const center=origin||(item.type==="arc"?{x:item.cx,y:item.cy}:(item.type==="rectangle"||item.type==="ellipse")?{x:item.x+item.width/2,y:item.y+item.height/2}:item.type==="line"||item.type==="dimension"?{x:(item.x+item.x2)/2,y:(item.y+item.y2)/2}:{x:item.x||0,y:item.y||0});
  if(!finite(center.x)||!finite(center.y))throw new TypeError("Rotation origin must be finite.");
  const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),turn=p=>({x:center.x+(p.x-center.x)*cos-(p.y-center.y)*sin,y:center.y+(p.x-center.x)*sin+(p.y-center.y)*cos});
  if(item.type==="rectangle"||item.type==="ellipse")return updateDraftingEntity(doc,id,{rotation:((item.rotation||0)+degrees)%360});
  const patch={};
  if(item.type==="arc"){const p=turn({x:item.cx,y:item.cy});patch.cx=p.x;patch.cy=p.y;patch.startAngle=item.startAngle+degrees;patch.endAngle=item.endAngle+degrees}
  if(finite(item.x)&&finite(item.y)){const p=turn({x:item.x,y:item.y});patch.x=p.x;patch.y=p.y}
  if(finite(item.x2)&&finite(item.y2)){const p=turn({x:item.x2,y:item.y2});patch.x2=p.x;patch.y2=p.y}
  if(["pencil","polyline","curve"].includes(item.type))patch.path=transformDraftingPath(item.path,turn);
  return updateDraftingEntity(doc,id,patch);
}

export function scaleDraftingEntity(doc,id,factor,origin=null){
 if(!finite(factor)||factor<=0)throw new TypeError("Scale factor must be a positive finite number.");
 const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
 if(doc.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
 const center=origin||(item.type==="arc"?{x:item.cx,y:item.cy}:(item.type==="rectangle"||item.type==="ellipse")?{x:item.x+item.width/2,y:item.y+item.height/2}:item.type==="line"||item.type==="dimension"?{x:(item.x+item.x2)/2,y:(item.y+item.y2)/2}:{x:item.x||0,y:item.y||0});
 if(!finite(center.x)||!finite(center.y))throw new TypeError("Scale origin must be finite.");
 const transform=p=>({x:center.x+(p.x-center.x)*factor,y:center.y+(p.y-center.y)*factor}),patch={};
 if(item.type==="arc"){const p=transform({x:item.cx,y:item.cy});patch.cx=p.x;patch.cy=p.y;patch.radius=item.radius*factor}
 if(finite(item.x)&&finite(item.y)){const p=transform({x:item.x,y:item.y});patch.x=p.x;patch.y=p.y}
 if(finite(item.x2)&&finite(item.y2)){const p=transform({x:item.x2,y:item.y2});patch.x2=p.x;patch.y2=p.y}
 if(finite(item.width))patch.width=item.width*factor;
 if(finite(item.height))patch.height=item.height*factor;
 if(item.type==="text")patch.fontSize=(item.fontSize||20)*factor;else if(finite(item.fontSize))patch.fontSize=item.fontSize*factor;
 if(typeof item.path==="string")patch.path=transformDraftingPath(item.path,transform);
 return updateDraftingEntity(doc,id,patch);
}

export function mirrorDraftingEntity(doc,id,axis="vertical",coordinate=0){
  if(!finite(coordinate)||!["vertical","horizontal"].includes(axis))throw new TypeError("Mirror axis and coordinate are invalid.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  const mirror=p=>axis==="vertical"?{x:2*coordinate-p.x,y:p.y}:{x:p.x,y:2*coordinate-p.y};
  if(item.type==="rectangle"||item.type==="ellipse")return updateDraftingEntity(doc,id,axis==="vertical"?{x:2*coordinate-item.x-item.width}:{y:2*coordinate-item.y-item.height});
  const patch={};
  if(item.type==="arc"){const p=mirror({x:item.cx,y:item.cy});patch.cx=p.x;patch.cy=p.y;patch.startAngle=axis==="vertical"?180-item.startAngle:-item.startAngle;patch.endAngle=axis==="vertical"?180-item.endAngle:-item.endAngle}
  if(finite(item.x)&&finite(item.y)){const p=mirror({x:item.x,y:item.y});patch.x=p.x;patch.y=p.y}
  if(finite(item.x2)&&finite(item.y2)){const p=mirror({x:item.x2,y:item.y2});patch.x2=p.x;patch.y2=p.y}
  if(["pencil","polyline","curve"].includes(item.type))patch.path=transformDraftingPath(item.path,mirror);
  return updateDraftingEntity(doc,id,patch);
}
export function duplicateDraftingEntity(doc,id,dx=10,dy=10){
  if(!finite(dx)||!finite(dy))throw new TypeError("Duplicate offsets must be finite.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  const copy=clone(item);copy.id=id+"-copy-"+(doc.revision+1);delete copy.targetEntityId;
  for(const key of ["x","x2","cx"])if(finite(copy[key]))copy[key]+=dx;
  for(const key of ["y","y2","cy"])if(finite(copy[key]))copy[key]+=dy;
  if(typeof copy.path==="string")copy.path=transformDraftingPath(copy.path,p=>({x:p.x+dx,y:p.y+dy}));
  const next=addDraftingEntity(doc,copy);return next;
}
export function offsetDraftingLine(doc,id,distance){
  if(!finite(distance)||distance===0)throw new TypeError("Offset distance must be a non-zero finite number.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item||item.type!=="line")throw new TypeError("Offset requires a line entity.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  const dx=item.x2-item.x,dy=item.y2-item.y,length=Math.hypot(dx,dy);if(length<1e-9)throw new Error("A zero-length line cannot be offset.");
  const nx=-dy/length*distance,ny=dx/length*distance;
  return addDraftingEntity(doc,{...clone(item),id:item.id+"-offset-"+(doc.revision+1),x:item.x+nx,y:item.y+ny,x2:item.x2+nx,y2:item.y2+ny});
}


function draftingLineIntersection(a,b){
 const rx=a.x2-a.x,ry=a.y2-a.y,sx=b.x2-b.x,sy=b.y2-b.y,den=rx*sy-ry*sx;
 if(Math.abs(den)<1e-9)return null;
 const qx=b.x-a.x,qy=b.y-a.y,t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den,x=a.x+t*rx,y=a.y+t*ry;
 return finite(x)&&finite(y)&&finite(t)&&finite(u)?{x,y,t,u}:null;
}
const onDraftingSegment=value=>value>=-1e-8&&value<=1+1e-8;
function requireDraftingLine(doc,id){
 const item=doc?.data?.entities?.find(e=>e.id===id);if(!item||item.type!=="line")throw new TypeError("This command requires a line entity.");
 if(doc.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
 return item;
}
function closestDraftingEndpoint(line,point){
 const start=Math.hypot(line.x-point.x,line.y-point.y),end=Math.hypot(line.x2-point.x,line.y2-point.y);
 return start<=end?"start":"end";
}
export function trimDraftingLine(doc,id,cutterId,keep="start"){
 if(id===cutterId||!["start","end"].includes(keep))throw new TypeError("Trim target, cutter, or kept side is invalid.");
 const line=requireDraftingLine(doc,id),cutter=requireDraftingLine(doc,cutterId),hit=draftingLineIntersection(line,cutter);
 if(!hit||!onDraftingSegment(hit.t)||!onDraftingSegment(hit.u))throw new Error("The two finite line segments do not intersect.");
 return updateDraftingEntity(doc,id,keep==="start"?{x2:hit.x,y2:hit.y}:{x:hit.x,y:hit.y});
}
export function extendDraftingLine(doc,id,cutterId,endpoint="end"){
 if(id===cutterId||!["start","end"].includes(endpoint))throw new TypeError("Extend target, cutter, or endpoint is invalid.");
 const line=requireDraftingLine(doc,id),cutter=requireDraftingLine(doc,cutterId),hit=draftingLineIntersection(line,cutter);
 if(!hit||!onDraftingSegment(hit.u))throw new Error("The cutter segment does not cross the target line.");
 const other=endpoint==="start"?{x:line.x2,y:line.y2}:{x:line.x,y:line.y},current=endpoint==="start"?{x:line.x,y:line.y}:{x:line.x2,y:line.y2};
 if(Math.hypot(hit.x-other.x,hit.y-other.y)<=Math.hypot(current.x-other.x,current.y-other.y)+1e-8)throw new Error("The selected endpoint is not beyond the intersection.");
 return updateDraftingEntity(doc,id,endpoint==="start"?{x:hit.x,y:hit.y}:{x2:hit.x,y2:hit.y});
}
export function chamferDraftingLines(doc,idA,idB,distance){
 if(idA===idB||!finite(distance)||distance<=0)throw new TypeError("Chamfer needs two different lines and a positive distance.");
 const a=requireDraftingLine(doc,idA),b=requireDraftingLine(doc,idB),hit=draftingLineIntersection(a,b);
 if(!hit||!onDraftingSegment(hit.t)||!onDraftingSegment(hit.u))throw new Error("The two finite line segments do not intersect.");
 const endA=closestDraftingEndpoint(a,hit),endB=closestDraftingEndpoint(b,hit);
 const unit=(line,end)=>{const current=end==="start"?{x:line.x,y:line.y}:{x:line.x2,y:line.y2},other=end==="start"?{x:line.x2,y:line.y2}:{x:line.x,y:line.y},p=Math.hypot(current.x-hit.x,current.y-hit.y)>1e-8?current:other,dx=p.x-hit.x,dy=p.y-hit.y,len=Math.hypot(dx,dy);if(len<distance)throw new Error("Chamfer distance exceeds the available line segment.");return{x:dx/len,y:dy/len}};
 const ua=unit(a,endA),ub=unit(b,endB),pa={x:hit.x+ua.x*distance,y:hit.y+ua.y*distance},pb={x:hit.x+ub.x*distance,y:hit.y+ub.y*distance};
 let next=updateDraftingEntity(doc,idA,endA==="start"?{x:pa.x,y:pa.y}:{x2:pa.x,y2:pa.y});
 next=updateDraftingEntity(next,idB,endB==="start"?{x:pb.x,y:pb.y}:{x2:pb.x,y2:pb.y});
 return addDraftingEntity(next,{id:"chamfer-"+(next.revision+1),type:"line",x:pa.x,y:pa.y,x2:pb.x,y2:pb.y,layerId:a.layerId,color:a.color||"#30352B",stroke:a.stroke||2});
}
export function filletDraftingLines(doc,idA,idB,radius){
 if(idA===idB||!finite(radius)||radius<=0)throw new TypeError("Fillet needs two different lines and a positive radius.");
 const a=requireDraftingLine(doc,idA),b=requireDraftingLine(doc,idB),hit=draftingLineIntersection(a,b);
 if(!hit||!onDraftingSegment(hit.t)||!onDraftingSegment(hit.u))throw new Error("The two finite line segments do not intersect.");
 const endA=closestDraftingEndpoint(a,hit),endB=closestDraftingEndpoint(b,hit);
 const direction=(line,end)=>{const current=end==="start"?{x:line.x,y:line.y}:{x:line.x2,y:line.y2},other=end==="start"?{x:line.x2,y:line.y2}:{x:line.x,y:line.y},p=Math.hypot(current.x-hit.x,current.y-hit.y)>1e-8?current:other,dx=p.x-hit.x,dy=p.y-hit.y,len=Math.hypot(dx,dy);if(len<1e-8)throw new Error("Fillet requires non-zero line segments.");return{x:dx/len,y:dy/len,len}};
 const u=direction(a,endA),v=direction(b,endB),dot=Math.max(-1,Math.min(1,u.x*v.x+u.y*v.y)),theta=Math.acos(dot);
 if(theta<1e-4||Math.PI-theta<1e-4)throw new Error("Fillet cannot be created for parallel or opposite lines.");
 const tangent=radius/Math.tan(theta/2),centerDistance=radius/Math.sin(theta/2);
 if(tangent>u.len||tangent>v.len)throw new Error("Fillet radius exceeds the available line segments.");
 const bisectorLength=Math.hypot(u.x+v.x,u.y+v.y),bx=(u.x+v.x)/bisectorLength,by=(u.y+v.y)/bisectorLength;
 const p1={x:hit.x+u.x*tangent,y:hit.y+u.y*tangent},p2={x:hit.x+v.x*tangent,y:hit.y+v.y*tangent},center={x:hit.x+bx*centerDistance,y:hit.y+by*centerDistance};
 const start=Math.atan2(p1.y-center.y,p1.x-center.x),finish=Math.atan2(p2.y-center.y,p2.x-center.x);
 let delta=finish-start;while(delta>Math.PI)delta-=Math.PI*2;while(delta< -Math.PI)delta+=Math.PI*2;
 const points=Array.from({length:17},(_,i)=>{const angle=start+delta*i/16;return{x:center.x+radius*Math.cos(angle),y:center.y+radius*Math.sin(angle)}});
 let next=updateDraftingEntity(doc,idA,endA==="start"?{x:p1.x,y:p1.y}:{x2:p1.x,y2:p1.y});
 next=updateDraftingEntity(next,idB,endB==="start"?{x:p2.x,y:p2.y}:{x2:p2.x,y2:p2.y});
 const path=points.map((p,i)=>(i?"L":"M")+dxfNumber(p.x)+" "+dxfNumber(p.y)).join(" ");
 return addDraftingEntity(next,{id:"fillet-"+(next.revision+1),type:"curve",path,x:points[0].x,y:points[0].y,layerId:a.layerId,color:a.color||"#30352B",stroke:a.stroke||2});
}
export function arrayDraftingEntity(doc,id,count,dx,dy){
 if(!Number.isInteger(count)||count<1||count>100||!finite(dx)||!finite(dy))throw new TypeError("Array count must be 1–100 and spacing must be finite.");
 let next=doc;for(let i=1;i<=count;i++)next=duplicateDraftingEntity(next,id,dx*i,dy*i);return next;
}

export function transformDraftingComponent(doc,componentId,{moveX=0,moveY=0,rotate=0,scale=1,mirror=null,mirrorCoordinate=null}={}) {
 const members=doc?.data?.entities?.filter(entity=>entity.blockId===componentId)||[];
 if(!members.length)throw new Error("Drafting component not found.");
 if(![moveX,moveY,rotate,scale].every(finite)||scale<=0||!([null,"vertical","horizontal"].includes(mirror))||(mirrorCoordinate!==null&&!finite(mirrorCoordinate)))throw new TypeError("Invalid component transformation.");
 for(const entity of members){const layer=doc.data.layers.find(entry=>entry.id===entity.layerId);if(layer?.locked)throw new Error("A component layer is locked.");}
 const points=[];
 for(const item of members){
  for(const [xKey,yKey] of [["x","y"],["x2","y2"],["cx","cy"]])if(finite(item[xKey])&&finite(item[yKey]))points.push({x:item[xKey],y:item[yKey]});
  if(item.type==="rectangle"||item.type==="ellipse")points.push({x:item.x+item.width,y:item.y},{x:item.x,y:item.y+item.height},{x:item.x+item.width,y:item.y+item.height});
  if(item.type==="arc")points.push({x:item.cx-item.radius,y:item.cy-item.radius},{x:item.cx+item.radius,y:item.cy+item.radius});
  if(typeof item.path==="string")points.push(...parseDraftingPath(item.path));
 }
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
 const pivot={x:(minX+maxX)/2,y:(minY+maxY)/2};
 const axisCoordinate=mirrorCoordinate??(mirror==="vertical"?pivot.x:pivot.y);
 let next=doc;
 for(const entity of members){
  if(scale!==1)next=scaleDraftingEntity(next,entity.id,scale,pivot);
  if(rotate!==0)next=rotateDraftingEntity(next,entity.id,rotate,pivot);
  if(mirror)next=mirrorDraftingEntity(next,entity.id,mirror,axisCoordinate);
  if(moveX!==0||moveY!==0)next=translateDraftingEntity(next,entity.id,moveX,moveY);
 }
 return next;
}

const dxfNumber=value=>Number.isFinite(value)?String(Number(value.toFixed(4))):"0";
const toDxfPoint=value=>dxfNumber(value*100);
export function exportDraftingDxf(doc) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const rows=["0","SECTION","2","HEADER","9","$ACADVER","1","AC1015","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","TABLES","0","TABLE","2","LTYPE","70","4","0","LTYPE","2","CONTINUOUS","70","0","3","Solid line","72","65","73","0","40","0","0","LTYPE","2","DASHED","70","0","3","Dashed __ __ __","72","65","73","2","40","1.0","49","0.6","74","0","49","-0.4","74","0","0","LTYPE","2","CENTER","70","0","3","Center ____ _ ____ _","72","65","73","4","40","2.0","49","1.25","74","0","49","-0.25","74","0","49","0.25","74","0","49","-0.25","74","0","0","LTYPE","2","DOT","70","0","3","Dotted . . . . .","72","65","73","2","40","0.5","49","0.1","74","0","49","-0.4","74","0","0","ENDTAB","0","TABLE","2","LAYER","70",String(doc.data.layers.length),...doc.data.layers.flatMap(layer=>{const name=layer.name.replace(/[<>/\\":;?*|=,]/g,"_"),rgb=/^#?([0-9a-f]{6})$/i.exec(layer.color||"#30352B"),trueColor=rgb?parseInt(rgb[1],16):0x30352B,flags=(layer.visible?0:1)|(layer.locked?4:0);return ["0","LAYER","2",name,"70",String(flags),"62",String(layer.visible?7:-7),"6",({continuous:"CONTINUOUS",dashed:"DASHED",center:"CENTER",dotted:"DOT"})[layer.lineStyle]||"CONTINUOUS","420",String(trueColor),"370",String(Math.round((layer.lineWeightMm||0.25)*100))]}),"0","ENDTAB","0","TABLE","2","APPID","70","1","0","APPID","2","LOVA","70","0","0","ENDTAB","0","ENDSEC","0","SECTION","2","ENTITIES"];
  const emit=(type,groups)=>{rows.push("0",type,...groups.flatMap(([code,value])=>[String(code),String(value)]))};
  for(const item of doc.data.entities){
    const layer=doc.data.layers.find(l=>l.id===item.layerId);
    const colorMatch=/^#?([0-9a-f]{6})$/i.exec(item.color||layer?.color||""),trueColor=colorMatch?parseInt(colorMatch[1],16):null,lineWeight=Math.round((item.lineWeightMm||layer?.lineWeightMm||({1:0.13,2:0.25,4:0.50,6:0.70})[item.stroke||2]||0.25)*100);
    const linetype=({continuous:"CONTINUOUS",dashed:"DASHED",center:"CENTER",dotted:"DOT"})[item.lineStyle||layer?.lineStyle]||"CONTINUOUS";const base=[[8,(layer?.name||"LOVA").replace(/[<>/\\":;?*|=,]/g,"_")],[6,linetype],[62,7],[370,lineWeight],...(trueColor===null?[]:[[420,trueColor]])];
    if(item.type==="line")emit("LINE",[...base,[10,toDxfPoint(item.x)],[20,toDxfPoint(item.y)],[30,0],[11,toDxfPoint(item.x2)],[21,toDxfPoint(item.y2)],[31,0]]);
    else if(item.type==="rectangle"){const x=toDxfPoint(item.x),y=toDxfPoint(item.y),x2=toDxfPoint(item.x+item.width),y2=toDxfPoint(item.y+item.height);emit("LWPOLYLINE",[...base,[90,4],[70,1],[10,x],[20,y],[10,x2],[20,y],[10,x2],[20,y2],[10,x],[20,y2]])}
    else if(item.type==="ellipse"){const rx=Math.abs(item.width)/2,ry=Math.abs(item.height)/2;if(rx>0&&ry>0)emit("ELLIPSE",[...base,[10,toDxfPoint(item.x+rx)],[20,toDxfPoint(item.y+ry)],[30,0],[11,toDxfPoint(rx)],[21,0],[31,0],[40,dxfNumber(ry/rx)]])}
    else if(["pencil","polyline","curve"].includes(item.type)){const points=parseDraftingPath(item.path);if(points.length>1)emit("LWPOLYLINE",[...base,[90,points.length],[70,item.closed?1:0],...points.flatMap(p=>[[10,toDxfPoint(p.x)],[20,toDxfPoint(p.y)]])])}
    else if(item.type==="arc")emit("ARC",[...base,[10,toDxfPoint(item.cx)],[20,toDxfPoint(item.cy)],[30,0],[40,toDxfPoint(item.radius)],[50,dxfNumber(item.startAngle)],[51,dxfNumber(item.endAngle)]]);
    else if(item.type==="text")emit("TEXT",[...base,[10,toDxfPoint(item.x)],[20,toDxfPoint(item.y)],[30,0],[40,dxfNumber((item.fontSize||20)*100)],[1,String(item.text||"").replace(/[\\r\\n]/g," ")],[50,dxfNumber(item.rotation||0)],[72,({left:0,center:1,right:2})[item.textAlign]??0]]);
    else if(item.type==="dimension"){const length=Math.hypot(item.x2-item.x,item.y2-item.y)||1,offset=item.dimensionTextOffset??8,nx=(item.y2-item.y)/length,ny=-(item.x2-item.x)/length,precision=Number.isInteger(item.dimensionPrecision)?Math.max(0,Math.min(4,item.dimensionPrecision)):2,prefix=String(item.dimensionPrefix||"").slice(0,240),suffix=String(item.dimensionSuffix??" m").slice(0,240),label=prefix+(length/10).toFixed(precision)+suffix;emit("DIMENSION",[...base,[2,"LOVA"],[10,toDxfPoint((item.x+item.x2)/2+nx*offset)],[20,toDxfPoint((item.y+item.y2)/2+ny*offset)],[30,0],[13,toDxfPoint(item.x)],[23,toDxfPoint(item.y)],[33,0],[14,toDxfPoint(item.x2)],[24,toDxfPoint(item.y2)],[34,0],[70,0],[1,label],[42,dxfNumber(length*100)],[50,dxfNumber(Math.atan2(item.y2-item.y,item.x2-item.x)*180/Math.PI)],[1001,"LOVA"],[1000,prefix],[1000,suffix],[1040,precision],[1040,dxfNumber((item.dimensionTextHeight||15)*100)],[1040,dxfNumber(offset*100)]])}
    const hatchPoints=item.type==="rectangle"?[{x:item.x,y:item.y},{x:item.x+item.width,y:item.y},{x:item.x+item.width,y:item.y+item.height},{x:item.x,y:item.y+item.height}]:(["pencil","polyline","curve"].includes(item.type)&&item.closed?parseDraftingPath(item.path):null);
    if(item.fillPattern&&item.fillPattern!=="none"&&hatchPoints?.length>=3){
      const pattern=item.fillPattern==="solid"?"SOLID":item.fillPattern==="diagonal"?"ANSI31":"CROSS";
      const families=pattern==="SOLID"?[]:pattern==="ANSI31"?[45]:[45,135];
      const hatch=[[8,(layer?.name||"LOVA").replace(/[<>/\\":;?*|=,]/g,"_")],[2,pattern],[70,pattern==="SOLID"?1:0],[71,0],[91,1],[92,2],[72,1],[73,1],[93,hatchPoints.length],...hatchPoints.flatMap(p=>[[10,toDxfPoint(p.x)],[20,toDxfPoint(p.y)]]),[97,0],[75,0],[76,1],[52,0],[41,1],[77,0],[78,families.length],...families.flatMap(angle=>[[53,angle],[43,0],[44,0],[45,0],[46,3.175],[79,0]]),[98,0]];
      emit("HATCH",hatch);
    }
  }
  rows.push("0","ENDSEC","0","EOF");return rows.join("\n")+"\n";
}
export function importDraftingDxf(doc,source) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  if(typeof source!=="string"||source.length>20_000_000)throw new TypeError("DXF source must be a text file smaller than 20 MB.");
  const lines=source.replace(/\r/g,"").split("\n");if(lines.length%2)lines.pop();
  const pairs=[];for(let i=0;i<lines.length;i+=2){const code=Number(lines[i].trim());if(Number.isInteger(code))pairs.push([code,lines[i+1]??""])}
  const layerDefinitions=new Map();for(let i=0;i<pairs.length;i++){if(pairs[i][0]!==0||pairs[i][1].trim().toUpperCase()!=="LAYER")continue;const groups=[];for(i++;i<pairs.length&&pairs[i][0]!==0;i++)groups.push(pairs[i]);i--;const name=groups.find(pair=>pair[0]===2)?.[1]?.trim();if(!name)continue;const flags=Number(groups.find(pair=>pair[0]===70)?.[1])||0,rawColor=groups.find(pair=>pair[0]===420)?.[1],rgb=rawColor===undefined?null:Number(rawColor),rawWeight=Number(groups.find(pair=>pair[0]===370)?.[1]),rawType=groups.find(pair=>pair[0]===6)?.[1]?.trim().toUpperCase(),lineStyle=({CONTINUOUS:"continuous",DASHED:"dashed",CENTER:"center",DOT:"dotted"})[rawType];layerDefinitions.set(name.toLowerCase(),{visible:(flags&1)===0&&Number(groups.find(pair=>pair[0]===62)?.[1]??7)>=0,locked:(flags&4)!==0,color:Number.isFinite(rgb)?"#"+Math.max(0,rgb).toString(16).padStart(6,"0").slice(-6).toUpperCase():null,lineStyle,lineWeightMm:Number.isFinite(rawWeight)&&rawWeight>0?rawWeight/100:null})}
  const unitHeader=pairs.findIndex(p=>p[0]===9&&p[1].trim().toUpperCase()==="$INSUNITS"),unitCode=unitHeader>=0?Number(pairs[unitHeader+1]?.[1]):4;const unitFactors={0:.01,1:.254,2:3.048,3:16093.44,4:.01,5:.1,6:10,7:10000,8:.00001,9:.000254,10:9.144,11:1e-8,12:1e-8,13:.00001,14:1,15:100,16:1000,17:10000,18:1.495978707e12,19:9.460730472e16,20:3.085677581e17},unitFactor=unitFactors[unitCode]||.01,coord=value=>value*unitFactor;
  let inEntities=false,records=[],record=null;
  for(const pair of pairs){if(pair[0]===2&&pair[1].trim().toUpperCase()==="ENTITIES"){inEntities=true;continue}if(inEntities&&pair[0]===0&&pair[1].trim().toUpperCase()==="ENDSEC"){if(record)records.push(record);break}if(!inEntities)continue;if(pair[0]===0){if(record)records.push(record);record={type:pair[1].trim().toUpperCase(),groups:[]}}else if(record)record.groups.push(pair)}
  let next=doc;let imported=0;const importedLayers=new Map(),pendingLayerLocks=new Set();let currentGroups=[];
  const get=(groups,code,fallback=0)=>{const pair=groups.find(g=>g[0]===code);const value=pair?Number(pair[1]):fallback;return Number.isFinite(value)?value:fallback};
  const text=(groups,code)=>groups.find(g=>g[0]===code)?.[1]??"";
  const layerFor=groups=>{const raw=text(groups,8).trim().slice(0,80);if(!raw)return next.data.activeLayerId;const key=raw.toLowerCase();if(importedLayers.has(key))return importedLayers.get(key);let layer=next.data.layers.find(item=>item.name.toLowerCase()===key);if(!layer){const slug=raw.normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"layer";let id="dxf-"+slug,n=1;while(next.data.layers.some(item=>item.id===id))id="dxf-"+slug+"-"+(++n);next=addDraftingLayer(next,{id,name:raw});layer=next.data.layers.find(item=>item.id===id)}if(layer.locked)throw new Error("DXF source targets a locked layer: "+raw);const metadata=layerDefinitions.get(key);if(metadata){const patch={visible:metadata.visible};if(metadata.color)patch.color=metadata.color;if(metadata.lineStyle)patch.lineStyle=metadata.lineStyle;if(metadata.lineWeightMm)patch.lineWeightMm=metadata.lineWeightMm;next=updateDraftingLayer(next,layer.id,patch);if(metadata.locked)pendingLayerLocks.add(layer.id)}importedLayers.set(key,layer.id);return layer.id};
  const styleFor=groups=>{const rgb=groups.find(p=>p[0]===420),weight=get(groups,370,-1),nearest=[[13,1],[25,2],[50,4],[100,6]].sort((a,b)=>Math.abs(a[0]-weight)-Math.abs(b[0]-weight))[0],raw=text(groups,6).toUpperCase(),lineStyle=({CONTINUOUS:"continuous",DASHED:"dashed",CENTER:"center",DOT:"dotted"})[raw];return{...(rgb?{color:"#"+Math.max(0,Number(rgb[1])||0).toString(16).padStart(6,"0").slice(-6)}:{}),...(weight>=0?{stroke:nearest[1],lineWeightMm:weight/100}:{}),...(lineStyle?{lineStyle}:{})}};
  const add=entity=>{next=addDraftingEntity(next,{...styleFor(currentGroups),...entity,id:"dxf-"+(next.data.entities.length+1),layerId:entity.layerId||next.data.activeLayerId});imported++};
  for(const record of records){const g=record.groups;currentGroups=g;const layerId=layerFor(g);
    if(record.type==="LINE")add({type:"line",x:coord(get(g,10)),y:coord(get(g,20)),x2:coord(get(g,11)),y2:coord(get(g,21)),layerId});
    else if(record.type==="CIRCLE"){const r=coord(get(g,40));if(r>0)add({type:"ellipse",x:coord(get(g,10))-r,y:coord(get(g,20))-r,width:2*r,height:2*r,layerId})}
    else if(record.type==="ELLIPSE"){const cx=coord(get(g,10)),cy=coord(get(g,20)),rx=Math.hypot(get(g,11),get(g,21))*unitFactor,ratio=get(g,40);if(rx>0&&ratio>0&&Math.abs(get(g,21))<1e-6)add({type:"ellipse",x:cx-rx,y:cy-rx*ratio,width:2*rx,height:2*rx*ratio,layerId})}
    else if(record.type==="ARC"){const r=coord(get(g,40)),start=get(g,50),end=get(g,51);if(r>0&&start!==end)add({type:"arc",cx:coord(get(g,10)),cy:coord(get(g,20)),radius:r,startAngle:start,endAngle:end,layerId})}
    else if(record.type==="DIMENSION"){const x=coord(get(g,13)),y=coord(get(g,23)),x2=coord(get(g,14)),y2=coord(get(g,24)),length=Math.hypot(x2-x,y2-y),xdata=g.findIndex(p=>p[0]===1001&&p[1].trim().toUpperCase()==="LOVA"),custom=xdata>=0?g.slice(xdata+1).filter(p=>[1000,1040].includes(p[0])):[],strings=custom.filter(p=>p[0]===1000).map(p=>p[1]),numbers=custom.filter(p=>p[0]===1040).map(p=>Number(p[1]));if(length>0)add({type:"dimension",x,y,x2,y2,dimensionPrefix:strings[0]??"",dimensionSuffix:strings[1]??" m",dimensionPrecision:Number.isFinite(numbers[0])?Math.max(0,Math.min(4,Math.round(numbers[0]))):2,dimensionTextHeight:Number.isFinite(numbers[1])?coord(numbers[1]):15,dimensionTextOffset:Number.isFinite(numbers[2])?coord(numbers[2]):8,layerId})}
    else if(record.type==="TEXT"){const value=text(g,1),align=({0:"left",1:"center",2:"right"})[get(g,72,0)]||"left";if(value)add({type:"text",x:coord(get(g,10)),y:coord(get(g,20)),text:value,fontSize:coord(get(g,40,250)),rotation:get(g,50,0),textAlign:align,layerId})}
    else if(record.type==="LWPOLYLINE"){const xs=g.filter(p=>p[0]===10).map(p=>coord(Number(p[1]))),ys=g.filter(p=>p[0]===20).map(p=>coord(Number(p[1]))),points=xs.map((x,i)=>({x,y:ys[i]})).filter(p=>finite(p.x)&&finite(p.y));if(points.length<2)continue;let closed=(get(g,70)&1)===1;if(closed&&points.length>2&&Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y)<1e-8)points.pop();const unique=points.length===4&&closed;const xs2=points.map(p=>p.x),ys2=points.map(p=>p.y),axis=unique&&new Set(xs2).size===2&&new Set(ys2).size===2;if(axis)add({type:"rectangle",x:Math.min(...xs2),y:Math.min(...ys2),width:Math.max(...xs2)-Math.min(...xs2),height:Math.max(...ys2)-Math.min(...ys2),layerId});else{const path=points.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ")+(closed?" L"+points[0].x+" "+points[0].y:"");add({type:"polyline",x:points[0].x,y:points[0].y,path,closed,layerId})}}
    else if(record.type==="HATCH"){
      const patternName=text(g,2).trim().toUpperCase(),solid=get(g,70,0)===1;
      const fillPattern=solid||patternName==="SOLID"?"solid":patternName==="ANSI31"?"diagonal":patternName==="CROSS"?"cross":null;
      if(!fillPattern)continue;
      const loopStart=g.findIndex(p=>p[0]===92),vertexCountIndex=loopStart>=0?g.findIndex((p,i)=>i>loopStart&&p[0]===93):-1;
      if(vertexCountIndex<0)continue;
      const count=Math.max(0,Math.min(10000,Number(g[vertexCountIndex][1])||0)),vertices=[];let cursor=vertexCountIndex+1;
      while(cursor<g.length&&vertices.length<count){if(g[cursor][0]===97)break;if(g[cursor][0]===10){const x=coord(Number(g[cursor][1]));let yIndex=cursor+1;while(yIndex<g.length&&g[yIndex][0]!==20&&g[yIndex][0]!==10&&g[yIndex][0]!==97)yIndex++;if(yIndex<g.length&&g[yIndex][0]===20){const y=coord(Number(g[yIndex][1]));if(finite(x)&&finite(y))vertices.push({x,y});cursor=yIndex+1;continue}}cursor++}
      if(vertices.length<3)continue;
      const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-5;
      const pointsFor=e=>e.type==="rectangle"?[{x:e.x,y:e.y},{x:e.x+e.width,y:e.y},{x:e.x+e.width,y:e.y+e.height},{x:e.x,y:e.y+e.height}]:(["pencil","polyline","curve"].includes(e.type)&&e.closed?parseDraftingPath(e.path):[]);
      const matches=next.data.entities.find(e=>{if(e.layerId!==layerId)return false;const points=pointsFor(e);if(points.length>1&&same(points[0],points.at(-1)))points.pop();if(points.length!==vertices.length)return false;return vertices.every((p,i)=>same(p,points[i])||same(p,points[(points.length-i)%points.length]))});
      if(matches)next=updateDraftingEntity(next,matches.id,{fillPattern});
      else{const path=vertices.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ")+" L"+vertices[0].x+" "+vertices[0].y;add({type:"polyline",x:vertices[0].x,y:vertices[0].y,path,closed:true,fillPattern,layerId})}
    }
  }
  for(const layerId of pendingLayerLocks)next=updateDraftingLayer(next,layerId,{locked:true});
  return {document:next,imported};
}
