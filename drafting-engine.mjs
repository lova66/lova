import { createDocument, validateDocument } from "./editor-core.mjs";

export const DRAFTING_SCHEMA = "lova.architectural-drafting";
export const DRAFTING_TOOLS = Object.freeze(["select","pencil","line","rectangle","ellipse","dimension","text","eraser"]);
const clone = value => structuredClone(value);
const finite = value => Number.isFinite(value);

export function createDraftingDocument({id,title="لوحة رسم معماري",width=420,height=297,scale="1:100"}={}) {
  if(!id) throw new TypeError("Drafting document id is required.");
  if(!finite(width)||width<=0||!finite(height)||height<=0) throw new RangeError("Sheet dimensions must be positive.");
  return createDocument({id,specialty:"architecture",title,units:"mm",data:{domainSchema:DRAFTING_SCHEMA,sheet:{width,height,scale,orientation:width>=height?"landscape":"portrait"},layers:[{id:"construction",name:"خطوط الإنشاء",visible:true,locked:false},{id:"dimensions",name:"الأبعاد",visible:true,locked:false},{id:"annotations",name:"التسميات",visible:true,locked:false}],activeLayerId:"construction",entities:[]}});
}
export function validateDraftingDocument(doc) {
  const base=validateDocument(doc);const errors=[...base.errors];
  if(doc?.specialty!=="architecture"||doc?.data?.domainSchema!==DRAFTING_SCHEMA) errors.push("Not a LOVA Drafting Studio document.");
  if(!Array.isArray(doc?.data?.entities)) errors.push("Drafting entities must be an array.");
  else for(const [i,e] of doc.data.entities.entries()){
    if(!e||!DRAFTING_TOOLS.includes(e.type)||e.type==="select"||e.type==="eraser")errors.push("Invalid drafting entity at "+i+".");
    if(![e.x,e.y,e.x2,e.y2,e.width,e.height].filter(v=>v!==undefined).every(finite))errors.push("Invalid drafting coordinates at "+i+".");
    if(typeof e.id!=="string"||!e.id)errors.push("Drafting entity id is required at "+i+".");
  }
  return {valid:errors.length===0,errors};
}
export function addDraftingEntity(doc,entity) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  if(!entity||!DRAFTING_TOOLS.includes(entity.type)||["select","eraser"].includes(entity.type))throw new TypeError("Unsupported drafting entity type.");
  const values=[entity.x,entity.y,entity.x2,entity.y2,entity.width,entity.height].filter(v=>v!==undefined);
  if(!values.every(finite))throw new TypeError("Drafting coordinates must be finite.");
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
  if(![merged.x,merged.y,merged.x2,merged.y2,merged.width,merged.height].filter(v=>v!==undefined).every(finite))throw new TypeError("Drafting coordinates must be finite.");
  Object.assign(item,merged);for(const dimension of next.data.entities.filter(e=>e.type==="dimension"&&e.targetEntityId===id)){if(item.type==="line"){dimension.x=item.x;dimension.y=item.y;dimension.x2=item.x2;dimension.y2=item.y2}}next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function removeDraftingEntity(doc,id) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),item=next.data.entities.find(e=>e.id===id);if(!item)return next;
  if(next.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
  next.data.entities.filter(e=>e.type==="dimension"&&e.targetEntityId===id).forEach(e=>{delete e.targetEntityId});next.data.entities=next.data.entities.filter(e=>e.id!==id);next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function updateDraftingLayer(doc,id,patch) {
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),layer=next.data.layers.find(l=>l.id===id);if(!layer)throw new Error("Drafting layer not found.");
  if(patch.name!==undefined){if(typeof patch.name!=="string"||!patch.name.trim())throw new TypeError("Layer name is required.");layer.name=patch.name.trim();}
  if(patch.visible!==undefined)layer.visible=Boolean(patch.visible);
  if(patch.locked!==undefined)layer.locked=Boolean(patch.locked);
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function translateDraftingEntity(doc,id,dx,dy) {
  if(!finite(dx)||!finite(dy)) throw new TypeError("Translation offsets must be finite.");
  const valid=validateDraftingDocument(doc);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
  const next=clone(doc),item=next.data.entities.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  if(next.data.layers.find(l=>l.id===item.layerId)?.locked)throw new Error("The selected drafting layer is locked.");
  for(const key of ["x","y","x2","y2"])if(finite(item[key]))item[key]+=key==="x"||key==="x2"?dx:dy;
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
    if(finite(item.x)&&finite(item.y))candidates.push({x:item.x,y:item.y,kind:"endpoint"});
    if(finite(item.x2)&&finite(item.y2))candidates.push({x:item.x2,y:item.y2,kind:"endpoint"});
    if(finite(item.x)&&finite(item.y)&&finite(item.x2)&&finite(item.y2))candidates.push({x:(item.x+item.x2)/2,y:(item.y+item.y2)/2,kind:"midpoint"});
    if(finite(item.width)&&finite(item.height))candidates.push({x:item.x+item.width,y:item.y,kind:"corner"},{x:item.x,y:item.y+item.height,kind:"corner"},{x:item.x+item.width,y:item.y+item.height,kind:"corner"},{x:item.x+item.width/2,y:item.y+item.height/2,kind:"center"});
    for(const candidate of candidates){const distance=Math.hypot(point.x-candidate.x,point.y-candidate.y);if(distance<best){best=distance;nearest={...candidate,entityId:item.id,distance}}}
  }
  const lines=doc.data.entities.filter(item=>item.type==="line"&&item.id!==excludeEntityId&&doc.data.layers.find(layer=>layer.id===item.layerId)?.visible!==false);
  for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
    const a=lines[i],b=lines[j],den=(a.x-a.x2)*(b.y-b.y2)-(a.y-a.y2)*(b.x-b.x2);if(Math.abs(den)<1e-9)continue;
    const detA=a.x*a.y2-a.y*a.x2,detB=b.x*b.y2-b.y*b.x2;
    const x=(detA*(b.x-b.x2)-(a.x-a.x2)*detB)/den,y=(detA*(b.y-b.y2)-(a.y-a.y2)*detB)/den;
    const within=(v,p,q)=>v>=Math.min(p,q)-1e-7&&v<=Math.max(p,q)+1e-7;
    if(!within(x,a.x,a.x2)||!within(y,a.y,a.y2)||!within(x,b.x,b.x2)||!within(y,b.y,b.y2))continue;
    const distance=Math.hypot(point.x-x,point.y-y);if(distance<best||Math.abs(distance-best)<1e-9&&nearest?.kind!=="intersection"){best=distance;nearest={x,y,kind:"intersection",entityId:a.id,otherEntityId:b.id,distance}}
  }
  return nearest;
}

export function resizeDraftingEntity(doc,id,handle,point) {
  if(!finite(point?.x)||!finite(point?.y))throw new TypeError("Grip coordinates must be finite.");
  const item=doc?.data?.entities?.find(e=>e.id===id);if(!item)throw new Error("Drafting entity not found.");
  const layer=doc.data.layers.find(l=>l.id===item.layerId);if(layer?.locked)throw new Error("The selected drafting layer is locked.");
  let patch;
  if(item.type==="line"||item.type==="dimension"){
    if(handle==="start")patch={x:point.x,y:point.y};else if(handle==="end")patch={x2:point.x,y2:point.y};else throw new TypeError("Unsupported line grip.");
  }else if(item.type==="rectangle"||item.type==="ellipse"){
    if(!["nw","ne","sw","se"].includes(handle))throw new TypeError("Unsupported shape grip.");
    const oppositeX=handle.endsWith("w")?item.x+item.width:item.x;
    const oppositeY=handle.startsWith("n")?item.y+item.height:item.y;
    patch={x:Math.min(point.x,oppositeX),y:Math.min(point.y,oppositeY),width:Math.abs(point.x-oppositeX),height:Math.abs(point.y-oppositeY)};
  }else throw new TypeError("This drafting entity has no resize grips.");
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

export function constrainDraftingPoint(start,end,mode="free") {
  if(!finite(start?.x)||!finite(start?.y)||!finite(end?.x)||!finite(end?.y))throw new TypeError("Constraint coordinates must be finite.");
  const dx=end.x-start.x,dy=end.y-start.y;
  if(mode==="free")return {x:end.x,y:end.y};
  if(mode==="horizontal")return {x:end.x,y:start.y};
  if(mode==="vertical")return {x:start.x,y:end.y};
  if(mode==="diagonal-45"){const length=Math.max(Math.abs(dx),Math.abs(dy));return {x:start.x+Math.sign(dx||1)*length,y:start.y+Math.sign(dy||1)*length}}
  throw new TypeError("Unsupported geometric constraint.");
}
