export const REVIT_SCHEMA = "lova.revit-model";
export const REVIT_CATEGORIES = Object.freeze(["wall","door","window","floor","roof","column","beam","stair","room","foundation"]);
const finite = Number.isFinite;
const clone = value => structuredClone(value);
export function createRevitModel({id="revit-project",title="مشروع Revit",units="m"}={}) {
 if(typeof id!=="string"||!id.trim()) throw new TypeError("Project id is required.");
 return {schema:REVIT_SCHEMA,id,title,units,revision:0,levels:[{id:"L1",name:"الطابق الأرضي",elevation:0}],types:[],elements:[],views:[{id:"plan-L1",type:"plan",levelId:"L1",name:"المسقط الأرضي"}]};
}
export function validateRevitModel(model) {
 const errors=[];
 if(!model||model.schema!==REVIT_SCHEMA) errors.push("Invalid Revit model schema.");
 if(!Array.isArray(model?.levels)||!model.levels.length) errors.push("At least one level is required.");
 if(!Array.isArray(model?.elements)) errors.push("Elements must be an array.");
 const ids=new Set();
 for(const level of model?.levels||[]){if(!level.id||ids.has(level.id)||!finite(level.elevation))errors.push("Invalid or duplicate level.");ids.add(level.id)}
 const elementIds=new Set();
 for(const e of model?.elements||[]){
  if(!e.id||elementIds.has(e.id))errors.push("Element ids must be unique.");
  elementIds.add(e.id);
  if(!REVIT_CATEGORIES.includes(e.category))errors.push("Unsupported category: "+e.category);
  if(!model.levels.some(l=>l.id===e.levelId))errors.push("Element level is missing: "+e.id);
  if(![e.x,e.y,e.width,e.depth,e.height].every(finite)||e.width<=0||e.depth<=0||e.height<=0)errors.push("Invalid dimensions: "+e.id);
  if(e.hostId&&!elementIds.has(e.hostId)&&!model.elements.some(item=>item.id===e.hostId))errors.push("Missing host: "+e.id);
 }
 return {valid:errors.length===0,errors};
}
export function addRevitLevel(model,{id,name,elevation}) {
 const next=clone(model);
 if(!id||next.levels.some(x=>x.id===id)||typeof name!=="string"||!name.trim()||!finite(elevation))throw new TypeError("A unique level id, name and finite elevation are required.");
 next.levels.push({id,name:name.trim(),elevation});next.views.push({id:"plan-"+id,type:"plan",levelId:id,name:"مسقط "+name.trim()});next.revision++;return next;
}
export function addRevitElement(model,{id,category,label="",levelId=model.levels[0].id,x=0,y=0,width=4,depth=.2,height=3,hostId=null,typeId=null,typeMark="",properties={}}={}) {
 if(!REVIT_CATEGORIES.includes(category))throw new TypeError("Unsupported Revit category.");
 const next=clone(model),elementId=id||"revit-"+(next.elements.length+1);
 if(next.elements.some(e=>e.id===elementId))throw new Error("Duplicate element id.");
 if(!next.levels.some(l=>l.id===levelId))throw new Error("Unknown level.");
 if(![x,y,width,depth,height].every(finite)||width<=0||depth<=0||height<=0)throw new RangeError("Dimensions must be finite and positive.");
 if(hostId&&!next.elements.some(e=>e.id===hostId&&e.category==="wall"))throw new Error("Hosted elements must reference an existing host wall.");
 if(hostId&&!["door","window"].includes(category))throw new Error("Only doors and windows can use a wall host.");
 if(typeId&&!next.types.some(t=>t.id===typeId&&t.category===category))throw new Error("Element type does not match its category.");
 if(["door","window"].includes(category)&&!hostId)throw new Error("A hosted opening requires a wall.");
 next.elements.push({id:elementId,category,label:label||category,levelId,x,y,width,depth,height,hostId,typeId,typeMark,properties:clone(properties)});next.revision++;return next;
}
export function updateRevitElement(model,id,patch) {
 const next=clone(model),item=next.elements.find(e=>e.id===id);if(!item)throw new Error("Element not found.");
 const updated={...item,...clone(patch),id};
 if(![updated.x,updated.y,updated.width,updated.depth,updated.height].every(finite)||updated.width<=0||updated.depth<=0||updated.height<=0)throw new RangeError("Invalid element parameters.");
 if(!next.levels.some(l=>l.id===updated.levelId))throw new Error("Unknown level.");
 Object.assign(item,updated);next.revision++;return next;
}
export function removeRevitElement(model,id) {
 const next=clone(model);if(next.elements.some(e=>e.hostId===id))throw new Error("Remove hosted doors/windows before removing their wall.");
 const before=next.elements.length;next.elements=next.elements.filter(e=>e.id!==id);if(before===next.elements.length)throw new Error("Element not found.");next.revision++;return next;
}
export function calculateRevitSchedule(model,category=null) {
 return model.elements.filter(e=>!category||e.category===category).map(e=>({id:e.id,category:e.category,label:e.label,typeMark:e.typeMark,level:model.levels.find(l=>l.id===e.levelId)?.name||"",width:e.width,depth:e.depth,height:e.height,area:Number((e.width*e.depth).toFixed(3)),volume:Number((e.width*e.depth*e.height).toFixed(3)),hostId:e.hostId||""}));
}
export function calculateRevitQuantities(model) {
 return REVIT_CATEGORIES.map(category=>{const rows=calculateRevitSchedule(model,category);return {category,count:rows.length,area:Number(rows.reduce((n,e)=>n+e.area,0).toFixed(3)),volume:Number(rows.reduce((n,e)=>n+e.volume,0).toFixed(3))}});
}
export function exportRevitModel(model) {
 const validation=validateRevitModel(model);if(!validation.valid)throw new Error(validation.errors.join(" "));
 return JSON.stringify(model,null,2);
}
export function renderRevitPlanSvg(model,{levelId=model.levels[0].id,scale=40}={}) {
 if(!validateRevitModel(model).valid)throw new Error("Cannot render an invalid Revit model.");
 const items=model.elements.filter(e=>e.levelId===levelId),minX=Math.min(0,...items.map(e=>e.x)),minY=Math.min(0,...items.map(e=>e.y)),maxX=Math.max(10,...items.map(e=>e.x+e.width)),maxY=Math.max(8,...items.map(e=>e.y+e.depth)),pad=24,w=(maxX-minX)*scale+pad*2,h=(maxY-minY)*scale+pad*2;
 const shapes=items.map(e=>{const x=pad+(e.x-minX)*scale,y=h-pad-(e.y-minY+e.depth)*scale,ww=e.width*scale,hh=e.depth*scale;const fill=e.category==="wall"?"#737d58":e.category==="door"?"#d97732":e.category==="window"?"#8bb8c5":e.category==="room"?"#e8e1cd":"#b9b29f";return '<g><rect x="'+x+'" y="'+y+'" width="'+ww+'" height="'+hh+'" fill="'+fill+'" stroke="#4c523e" stroke-width="1.5"/><text x="'+(x+4)+'" y="'+(y+14)+'" font-size="10" fill="#25291f">'+String(e.label).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+'</text></g>'}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Revit floor plan"><rect width="100%" height="100%" fill="#f5f0e4"/>'+shapes+'</svg>';
}

export function addRevitType(model,{id,category,name,parameters={}}={}) {
 if(!REVIT_CATEGORIES.includes(category)||!id||!name?.trim())throw new TypeError("A type needs a valid category, id and name.");
 const next=clone(model);if(next.types.some(t=>t.id===id))throw new Error("Duplicate type id.");
 if(!parameters||typeof parameters!=="object"||Array.isArray(parameters))throw new TypeError("Type parameters must be an object.");
 next.types.push({id,category,name:name.trim(),parameters:clone(parameters)});next.revision++;return next;
}
export function assignRevitType(model,elementId,typeId) {
 const next=clone(model),element=next.elements.find(e=>e.id===elementId),type=next.types.find(t=>t.id===typeId);
 if(!element||!type)throw new Error("Element or type not found.");
 if(element.category!==type.category)throw new Error("Type category mismatch.");
 element.typeId=type.id;element.typeMark=type.id;element.properties={...element.properties,...clone(type.parameters)};next.revision++;return next;
}
export function createRevitView(model,{id,type,name,levelId=model.levels[0].id,axis="x",offset=0}={}) {
 if(!["plan","section","elevation","3d"].includes(type)||!id||!name?.trim())throw new TypeError("Invalid view definition.");
 const next=clone(model);if(next.views.some(v=>v.id===id))throw new Error("Duplicate view id.");
 if(!next.levels.some(l=>l.id===levelId))throw new Error("Unknown view level.");
 if(!["x","y"].includes(axis)||!finite(offset))throw new TypeError("Invalid view axis or offset.");
 next.views.push({id,type,name:name.trim(),levelId,axis,offset});next.revision++;return next;
}
export function createRevitSheet(model,{id,name,viewIds=[]}={}) {
 const next=clone(model);if(!id||!name?.trim()||next.sheets?.some(s=>s.id===id))throw new Error("A unique sheet id and name are required.");
 if(!Array.isArray(viewIds)||viewIds.some(v=>!next.views.some(item=>item.id===v)))throw new Error("Every sheet view must exist in the project.");
 next.sheets??=[];next.sheets.push({id,name:name.trim(),viewIds:[...new Set(viewIds)]});next.revision++;return next;
}
export function importRevitModel(payload,{maxBytes=20*1024*1024}={}) {
 if(typeof payload!=="string"||new TextEncoder().encode(payload).length>maxBytes)throw new RangeError("Revit project import is empty or exceeds the size limit.");
 const model=JSON.parse(payload),check=validateRevitModel(model);if(!check.valid)throw new Error("Invalid Revit project: "+check.errors.join(" "));
 model.types??=[];model.views??=[];model.sheets??=[];return clone(model);
}
export function renderRevitElevationSvg(model,{levelId=model.levels[0].id,scale=40}={}) {
 if(!validateRevitModel(model).valid)throw new Error("Cannot render an invalid Revit model.");
 if(!model.levels.some(l=>l.id===levelId))throw new Error("Unknown elevation level.");
 const items=model.elements.filter(e=>e.levelId===levelId),maxX=Math.max(10,...items.map(e=>e.x+e.width)),maxZ=Math.max(4,...items.map(e=>e.height)),pad=24,w=maxX*scale+pad*2,h=maxZ*scale+pad*2;
 const shapes=items.map(e=>{const x=pad+e.x*scale,y=h-pad-e.height*scale,ww=e.width*scale,hh=e.height*scale;return '<g><rect x="'+x+'" y="'+y+'" width="'+ww+'" height="'+hh+'" fill="'+(e.category==="wall"?"#737d58":"#d6cdb8")+'" stroke="#4c523e"/><text x="'+(x+3)+'" y="'+(y+13)+'" font-size="10">'+String(e.label).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+'</text></g>'}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Revit elevation"><rect width="100%" height="100%" fill="#f5f0e4"/><path d="M'+pad+' '+(h-pad)+'H'+(w-pad)+'" stroke="#4c523e"/>'+shapes+'</svg>';
}
export function renderRevitSectionSvg(model,{levelId=model.levels[0].id,axis="x",offset=0,scale=40}={}) {
 if(!["x","y"].includes(axis)||!finite(offset))throw new TypeError("Invalid section cut.");
 if(!validateRevitModel(model).valid)throw new Error("Cannot render an invalid Revit model.");
 const items=model.elements.filter(e=>e.levelId===levelId&&offset>=(axis==="x"?e.y:e.x)-.001&&offset<=(axis==="x"?e.y+e.depth:e.x+e.width)+.001);
 const maxW=Math.max(10,...items.map(e=>axis==="x"?e.width:e.depth)),maxH=Math.max(4,...items.map(e=>e.height)),pad=24,w=maxW*scale+pad*2,h=maxH*scale+pad*2;
 const shapes=items.map(e=>{const ww=(axis==="x"?e.width:e.depth)*scale,hh=e.height*scale;return '<rect x="'+pad+'" y="'+(h-pad-hh)+'" width="'+ww+'" height="'+hh+'" fill="#b9b29f" stroke="#4c523e"/>'}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Revit section"><rect width="100%" height="100%" fill="#f5f0e4"/>'+shapes+'</svg>';
}
export function exportRevitScheduleCsv(model) {
 const rows=calculateRevitSchedule(model),keys=["id","category","label","typeMark","level","width","depth","height","area","volume","hostId"];
 return ["id,category,label,typeMark,level,width,depth,height,area,volume,hostId",...rows.map(r=>keys.map(k=>'"'+String(r[k]??"").replace(/"/g,'""')+'"').join(","))].join("\r\n");
}
