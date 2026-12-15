const finite=Number.isFinite;
const clone=value=>structuredClone(value);
export function createSketchUpModel({id="lova-sketchup",name="مشروع SketchUp"}={}) {
 return {schema:"lova.sketchup-model",id,name,units:"m",revision:0,lights:[],axes:{origin:{x:0,y:0,z:0},visible:true},camera:{orbitX:35,orbitY:45,panX:0,panY:0,zoom:1},entities:[],dimensions:[],scenes:[],activeSceneId:null};
}
export function validateSketchUpModel(model) {
 const errors=[];
 if(!model||model.schema!=="lova.sketchup-model"||!Array.isArray(model.entities)||!Array.isArray(model.scenes)||(model.dimensions!==undefined&&!Array.isArray(model.dimensions))||(model.lights!==undefined&&!Array.isArray(model.lights)))return {valid:false,errors:["Invalid SketchUp model schema."]};
 for(const light of model.lights||[]){if(!light||typeof light.id!=="string"||!light.id||!["point","spot","ambient"].includes(light.type)||![light.x,light.y,light.z,light.intensity,light.range,light.directionX??0,light.directionY??0,light.directionZ??-1,light.coneAngle??35].every(finite)||Math.hypot(light.directionX??0,light.directionY??0,light.directionZ??-1)<.0001||(light.coneAngle??35)<5||(light.coneAngle??35)>85||light.intensity<0||light.intensity>10||light.range<=0||light.range>100||!/^#[0-9a-f]{6}$/i.test(light.color||""))errors.push("Invalid scene light.");}
 const ids=new Set();
 for(const e of model.entities){
  if(!e||typeof e.id!=="string"||!e.id||ids.has(e.id)){errors.push("Entity ids must be unique.");continue;}ids.add(e.id);
  if(!["face","group","component"].includes(e.type)||!Array.isArray(e.vertices)||!Array.isArray(e.faces)||e.vertices.length<3||e.faces.length<1)errors.push("Invalid entity geometry: "+e.id);
  if(e.vertices.some(p=>!p||![p.x,p.y,p.z].every(finite)))errors.push("Invalid vertex: "+e.id);
  if(e.faces.some(f=>!Array.isArray(f)||f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=e.vertices.length)))errors.push("Invalid face indices: "+e.id);
  if(!e.transform||!["x","y","z"].every(k=>finite(e.transform[k])))errors.push("Invalid entity transform: "+e.id);
  if(!/^#[0-9a-f]{6}$/i.test(e.material?.color||""))errors.push("Invalid material: "+e.id);
  if(e.members!==undefined&&(!Array.isArray(e.members)||e.members.some(id=>typeof id!=="string")))errors.push("Invalid group members: "+e.id);
  if(e.children!==undefined&&(!Array.isArray(e.children)||e.children.some(child=>!child||typeof child.id!=="string")))errors.push("Invalid group children: "+e.id);
 }
 if((model.dimensions||[]).some(d=>!d||typeof d.id!=="string"||!d.start||!d.end||![d.start.x,d.start.y,d.start.z,d.end.x,d.end.y,d.end.z,d.value].every(finite)||d.value<0))errors.push("Invalid dimension annotation.");
 if(model.scenes.some(s=>!s||typeof s.id!=="string"||!s.camera||!["orbitX","orbitY","panX","panY","zoom"].every(k=>finite(s.camera[k]))||s.camera.zoom<=0||(s.lights!==undefined&&(!Array.isArray(s.lights)||s.lights.some(light=>!light||typeof light.id!=="string"||!["point","spot","ambient"].includes(light.type)||![light.x,light.y,light.z,light.intensity,light.range,light.directionX??0,light.directionY??0,light.directionZ??-1,light.coneAngle??35].every(finite)||Math.hypot(light.directionX??0,light.directionY??0,light.directionZ??-1)<.0001||(light.coneAngle??35)<5||(light.coneAngle??35)>85||light.intensity<0||light.intensity>10||light.range<=0||light.range>100||!/^#[0-9a-f]{6}$/i.test(light.color||""))))))errors.push("Invalid saved scene.");
 if(!model.camera||!["orbitX","orbitY","panX","panY","zoom"].every(k=>finite(model.camera[k]))||model.camera.zoom<=0)errors.push("Invalid camera.");
 return {valid:errors.length===0,errors,entityCount:model.entities.length};
}
export function createSketchUpFace(model,{id,name="وجه",width=4,depth=3,origin={x:0,y:0,z:0},color="#d8c8a7"}={}) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 if(![width,depth,origin.x??0,origin.y??0,origin.z??0].every(finite)||width<=0||depth<=0||!/^#[0-9a-f]{6}$/i.test(color))throw new RangeError("Face dimensions, origin and material must be valid.");
 const entityId=id||"face-"+(model.revision+1);if(model.entities.some(e=>e.id===entityId))throw new Error("Duplicate entity id.");
 const x=origin.x??0,y=origin.y??0,z=origin.z??0;
 const e={id:entityId,name,type:"face",vertices:[{x,y,z},{x:x+width,y,z},{x:x+width,y:y+depth,z},{x,y:y+depth,z}],faces:[[0,1,2,3]],transform:{x:0,y:0,z:0},material:{color},members:[]};
 const next=clone(model);next.entities.push(e);next.revision++;return next;
}
export function pushPullSketchUpFace(model,id,distance) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 if(!finite(distance)||distance===0||Math.abs(distance)>10000)throw new RangeError("Push/Pull distance must be non-zero and within 10,000 m.");
 const next=clone(model),e=next.entities.find(x=>x.id===id);if(!e||e.type!=="face")throw new Error("Select a face to Push/Pull.");
 const base=e.vertices,top=base.map(p=>({x:p.x,y:p.y,z:p.z+distance})),offset=base.length;
 e.vertices=[...base,...top];e.faces=[base.map((_,i)=>base.length-1-i),top.map((_,i)=>offset+i)];
 for(let i=0;i<base.length;i++){const j=(i+1)%base.length;e.faces.push([i,j,offset+j,offset+i]);}
 e.type="group";e.name=e.name+" — مجسم";e.pushPullDistance=distance;next.revision++;return next;
}
export function moveSketchUpEntity(model,id,delta={}) {
 const next=clone(model),e=next.entities.find(x=>x.id===id);if(!e)throw new Error("Entity not found.");
 if(!["x","y","z"].every(k=>delta[k]===undefined||finite(delta[k])))throw new TypeError("Move values must be finite.");
 for(const k of ["x","y","z"])e.transform[k]+=(delta[k]??0);next.revision++;return next;
}
export function setSketchUpMaterial(model,id,color) {
 if(!/^#[0-9a-f]{6}$/i.test(color))throw new TypeError("Material color must be a six-digit hex value.");
 const next=clone(model),e=next.entities.find(x=>x.id===id);if(!e)throw new Error("Entity not found.");e.material.color=color;next.revision++;return next;
}
export function groupSketchUpEntities(model,ids,{id,name="مجموعة"}={}) {
 const unique=[...new Set(ids)];if(unique.length<2)throw new Error("Select at least two entities to group.");
 const next=clone(model),members=unique.map(id=>next.entities.find(e=>e.id===id));if(members.some(e=>!e))throw new Error("A selected entity does not exist.");
 const groupId=id||"group-"+(model.revision+1);if(next.entities.some(e=>e.id===groupId))throw new Error("Duplicate group id.");
 const vertices=[],faces=[];for(const e of members){const offset=vertices.length;vertices.push(...e.vertices.map(p=>({x:p.x+e.transform.x,y:p.y+e.transform.y,z:p.z+e.transform.z})));faces.push(...e.faces.map(f=>f.map(i=>i+offset)));}
 next.entities=next.entities.filter(e=>!unique.includes(e.id));next.entities.push({id:groupId,name,type:"group",vertices,faces,transform:{x:0,y:0,z:0},material:{...clone(members[0].material)},members:unique,children:members.map(clone)});next.revision++;return next;
}
export function makeSketchUpComponent(model,id,{componentId,name}={}) {
 const source=model.entities.find(e=>e.id===id);if(!source)throw new Error("Component source not found.");
 const next=clone(model),newId=componentId||"component-"+(model.revision+1);if(next.entities.some(e=>e.id===newId))throw new Error("Duplicate component id.");
 next.entities.push({...clone(source),id:newId,name:name||source.name+" — نسخة مكوّن",type:"component",members:[source.id]});next.revision++;return next;
}
export function findSketchUpSnapPoint(points,target,tolerance=.25) {
 if(!Array.isArray(points)||!target||![target.x,target.y,target.z,tolerance].every(finite)||tolerance<0)throw new TypeError("Invalid snap query.");
 const candidates=points.map((p,index)=>({point:p,index,distance:Math.hypot(p.x-target.x,p.y-target.y,p.z-target.z)})).filter(x=>x.distance<=tolerance).sort((a,b)=>a.distance-b.distance);
 return candidates[0]?{...candidates[0],kind:"endpoint"}:null;
}
export function measureSketchUpDistance(a,b) {
 if(!a||!b||![a.x,a.y,a.z,b.x,b.y,b.z].every(finite))throw new TypeError("Two valid 3D points are required.");
 return Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
}
export function updateSketchUpCamera(model,patch={}) {
 const next=clone(model);for(const k of ["orbitX","orbitY","panX","panY","zoom"])if(patch[k]!==undefined){if(!finite(patch[k])||(k==="zoom"&&(patch[k]<.1||patch[k]>20)))throw new RangeError("Invalid camera value.");next.camera[k]=patch[k];}next.revision++;return next;
}
export function saveSketchUpScene(model,{id,name}={}) {
 const next=clone(model),sceneId=id||"scene-"+(next.scenes.length+1);if(next.scenes.some(s=>s.id===sceneId))throw new Error("Scene id already exists.");
 next.scenes.push({id:sceneId,name:name||"مشهد "+(next.scenes.length+1),camera:clone(next.camera),lights:clone(next.lights||[]),entityIds:next.entities.map(e=>e.id)});next.activeSceneId=sceneId;next.revision++;return next;
}
export function activateSketchUpScene(model,id) {
 const next=clone(model),scene=next.scenes.find(s=>s.id===id);if(!scene)throw new Error("Saved scene not found.");next.camera=clone(scene.camera);next.lights=clone(scene.lights??next.lights??[]);next.activeSceneId=id;next.revision++;return next;
}
export function exportSketchUpObj(model) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 let lines=["# LOVA SketchUp model OBJ"],offset=1;
 for(const e of model.entities){lines.push("o "+e.name.replace(/[\r\n]/g," ").replace(/[^\w\u0600-\u06ff -]/g,"_"));for(const p of e.vertices)lines.push("v "+(p.x+e.transform.x)+" "+(p.y+e.transform.y)+" "+(p.z+e.transform.z));for(const f of e.faces)lines.push("f "+f.map(i=>i+offset).join(" "));offset+=e.vertices.length;}
 return lines.join("\n")+"\n";
}
export function addSketchUpLight(model,{id,type="point",name="مصدر ضوء",x=0,y=0,z=2,color="#fff0c2",intensity=1,range=5,directionX=0,directionY=0,directionZ=-1,coneAngle=35}={}) {
 const valid=validateSketchUpModel(model);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!["point","spot","ambient"].includes(type)||![x,y,z,intensity,range,directionX,directionY,directionZ,coneAngle].every(finite)||Math.hypot(directionX,directionY,directionZ)<.0001||coneAngle<5||coneAngle>85||intensity<0||intensity>10||range<=0||range>100||!/^#[0-9a-f]{6}$/i.test(color))throw new RangeError("إعدادات الضوء غير صالحة.");
 const next=clone(model),lightId=id||"light-"+(model.revision+1);if((next.lights||[]).some(l=>l.id===lightId))throw new Error("معرّف الضوء مستخدم مسبقاً.");
 next.lights=next.lights||[];next.lights.push({id:lightId,type,name:String(name).slice(0,80),x,y,z,color,intensity,range,directionX,directionY,directionZ,coneAngle});next.revision++;return next;
}
export function updateSketchUpLight(model,id,patch={}) {
 const next=clone(model),light=next.lights?.find(item=>item.id===id);if(!light)throw new Error("مصدر الضوء غير موجود.");
 const updated={directionX:0,directionY:0,directionZ:-1,coneAngle:35,...light,...patch};if(!["point","spot","ambient"].includes(updated.type)||![updated.x,updated.y,updated.z,updated.intensity,updated.range,updated.directionX,updated.directionY,updated.directionZ,updated.coneAngle].every(finite)||Math.hypot(updated.directionX,updated.directionY,updated.directionZ)<.0001||updated.coneAngle<5||updated.coneAngle>85||updated.intensity<0||updated.intensity>10||updated.range<=0||updated.range>100||!/^#[0-9a-f]{6}$/i.test(updated.color||""))throw new RangeError("إعدادات الضوء غير صالحة.");
 updated.name=String(updated.name||"مصدر ضوء").slice(0,80);Object.assign(light,updated);next.revision++;return next;
}
export function distributeInteriorCeilingLights(model,{rows=2,columns=3,margin=.5,type="point",color="#fff0c2",intensity=2,range=6,ceilingOffset=.12}={}) {
 const floor=model.entities.find(e=>e.id.startsWith("interior-room-floor-"));
 const walls=model.entities.filter(e=>e.name?.startsWith("جدار"));
 if(!floor||walls.length<1)throw new Error("أنشئ غرفة داخلية قبل توزيع إضاءة السقف.");
 if(!Number.isInteger(rows)||!Number.isInteger(columns)||rows<1||rows>8||columns<1||columns>8||!finite(margin)||margin<0||!finite(ceilingOffset)||ceilingOffset<0||!["point","spot"].includes(type))throw new RangeError("إعدادات توزيع الإضاءة غير صالحة.");
 const floorBounds=sketchUpWorldBounds(floor),wallBounds=walls.map(sketchUpWorldBounds),ceilingZ=Math.min(...wallBounds.map(b=>b.maxZ))-ceilingOffset,width=floorBounds.maxX-floorBounds.minX,depth=floorBounds.maxY-floorBounds.minY;
 if(margin*2>=width||margin*2>=depth||ceilingZ<=floorBounds.maxZ)throw new RangeError("الهامش أو ارتفاع السقف لا يسمح بتوزيع الإضاءة.");
 let next=model;
 for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
  const x=columns===1?(floorBounds.minX+floorBounds.maxX)/2:floorBounds.minX+margin+(width-2*margin)*column/(columns-1);
  const y=rows===1?(floorBounds.minY+floorBounds.maxY)/2:floorBounds.minY+margin+(depth-2*margin)*row/(rows-1);
  next=addSketchUpLight(next,{id:"interior-ceiling-light-"+(next.revision+1),type,name:"إضاءة سقف "+(row+1)+"-"+(column+1),x,y,z:ceilingZ,color,intensity,range,directionZ:-1,coneAngle:38});
 }
 return next;
}

export function removeSketchUpLight(model,id) {
 const next=clone(model),index=(next.lights||[]).findIndex(light=>light.id===id);if(index<0)throw new Error("مصدر الضوء غير موجود.");
 next.lights.splice(index,1);next.revision++;return next;
}

export function renderSketchUpSvg(model,{width=1000,height=650}={}) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 const c=model.camera,ox=width/2+c.panX,oy=height*.72+c.panY,scale=48*c.zoom,rx=c.orbitX*Math.PI/180,ry=c.orbitY*Math.PI/180;
 const project=p=>{const x=p.x,y=p.y,z=p.z;const x1=x*Math.cos(ry)-y*Math.sin(ry),y1=x*Math.sin(ry)+y*Math.cos(ry);const y2=y1*Math.cos(rx)-z*Math.sin(rx),z2=y1*Math.sin(rx)+z*Math.cos(rx);return{x:ox+(x1-y2*.5)*scale,y:oy-(z2+y2*.35)*scale};};
 const all=model.entities.flatMap(e=>e.vertices.map(p=>({x:p.x+e.transform.x,y:p.y+e.transform.y,z:p.z+e.transform.z})));
 const axes='<path d="M 40 '+(height-40)+' L '+(width-40)+' '+(height-40)+'" stroke="#ded8c8" stroke-dasharray="4 6"/>';
 const illuminateFace=(base,center,normal)=>{
  const parse=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const toHex=rgb=>"#"+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
  const baseRgb=parse(/^#[0-9a-f]{6}$/i.test(base||"")?base:"#b8b8b8");
  let ambient=0.14,red=baseRgb[0]*ambient,green=baseRgb[1]*ambient,blue=baseRgb[2]*ambient,total=ambient;
  for(const light of model.lights||[]){
   const dx=center.x-light.x,dy=center.y-light.y,dz=center.z-light.z,distance=Math.hypot(dx,dy,dz)||.001;
   const attenuation=light.type==="ambient"?1:Math.max(0,1-distance/light.range);
   let cone=1,diffuse=1;
   if(light.type==="spot"){
    const dl=Math.hypot(light.directionX??0,light.directionY??0,light.directionZ??-1)||1;
    const dot=(dx*(light.directionX??0)+dy*(light.directionY??0)+dz*(light.directionZ??-1))/(distance*dl);
    const cutoff=Math.cos((light.coneAngle??35)*Math.PI/180);
    cone=Math.max(0,Math.min(1,(dot-cutoff)/(1-cutoff)));
   }
   if(light.type!=="ambient"){
    const towardLight={x:-dx/distance,y:-dy/distance,z:-dz/distance};
    diffuse=Math.max(0,normal.x*towardLight.x+normal.y*towardLight.y+normal.z*towardLight.z);
   }
   const falloff=light.type==="ambient"?light.intensity*.12:light.intensity/(1+distance*distance)*attenuation*diffuse*cone;
   const weight=Math.max(0,Math.min(.85,falloff*.42));
   if(!weight)continue;
   const tint=parse(light.color);red+=tint[0]*weight;green+=tint[1]*weight;blue+=tint[2]*weight;total+=weight;
  }
  return toHex([red/total,green/total,blue/total]);
 };
 const faces=[];for(const e of model.entities)for(const f of e.faces){const world=f.map(i=>({x:e.vertices[i].x+e.transform.x,y:e.vertices[i].y+e.transform.y,z:e.vertices[i].z+e.transform.z}));const pts=world.map(project),depth=world.reduce((n,p)=>n+p.z,0)/world.length,center=world.reduce((a,p)=>({x:a.x+p.x/world.length,y:a.y+p.y/world.length,z:a.z+p.z/world.length}),{x:0,y:0,z:0});let normal={x:0,y:0,z:1};if(world.length>=3){const a=world[1],b=world[0],c=world[2],ux=a.x-b.x,uy=a.y-b.y,uz=a.z-b.z,vx=c.x-b.x,vy=c.y-b.y,vz=c.z-b.z,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.hypot(nx,ny,nz)||1;normal={x:nx/length,y:ny/length,z:nz/length};}const surfaceColor=illuminateFace(e.material.color,center,normal);faces.push({depth,html:'<polygon points="'+pts.map(p=>p.x.toFixed(2)+","+p.y.toFixed(2)).join(" ")+'" fill="'+surfaceColor+'" data-base-color="'+e.material.color+'" fill-opacity=".96" stroke="#5b6347" stroke-width="1.4"/>'});}
 faces.sort((a,b)=>a.depth-b.depth);
 const origin=project({x:0,y:0,z:0}),axisEnd=(v)=>project(v);
 const xEnd=axisEnd({x:2,y:0,z:0}),yEnd=axisEnd({x:0,y:2,z:0}),zEnd=axisEnd({x:0,y:0,z:2});
 const axisMarkup='<g stroke-width="2.5"><path d="M '+origin.x+' '+origin.y+' L '+xEnd.x+' '+xEnd.y+'" stroke="#d87937"/><path d="M '+origin.x+' '+origin.y+' L '+yEnd.x+' '+yEnd.y+'" stroke="#78875b"/><path d="M '+origin.x+' '+origin.y+' L '+zEnd.x+' '+zEnd.y+'" stroke="#6688a0"/></g>';
 const lightMarkup=(model.lights||[]).map(light=>{const p=project(light),radius=Math.max(5,Math.min(24,5+light.intensity*2)),safeId=light.id.replace(/&/g,"&amp;").replace(/"/g,"&quot;");let beam="";if(light.type==="spot"){const length=Math.hypot(light.directionX??0,light.directionY??0,light.directionZ??-1)||1,dx=(light.directionX??0)/length,dy=(light.directionY??0)/length,dz=(light.directionZ??-1)/length,end=project({x:light.x+dx*light.range,y:light.y+dy*light.range,z:light.z+dz*light.range}),halfWidth=Math.max(5,Math.hypot(end.x-p.x,end.y-p.y)*Math.tan((light.coneAngle??35)*Math.PI/180)),vx=end.x-p.x,vy=end.y-p.y,vl=Math.hypot(vx,vy)||1,px=-vy/vl*halfWidth,py=vx/vl*halfWidth;beam='<path data-light-cone="'+safeId+'" d="M '+p.x+' '+p.y+' L '+(end.x+px)+' '+(end.y+py)+' L '+(end.x-px)+' '+(end.y-py)+' Z" fill="'+light.color+'" fill-opacity=".14" stroke="'+light.color+'" stroke-opacity=".35" stroke-dasharray="5 4"/>';}return '<g data-light-id="'+safeId+'">'+beam+'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(radius*1.8)+'" fill="'+light.color+'" fill-opacity="'+Math.min(.22,light.intensity*.025)+'"/><circle cx="'+p.x+'" cy="'+p.y+'" r="'+radius+'" fill="'+light.color+'" fill-opacity=".9" stroke="#5b6347" stroke-width="1.5"/><path d="M '+(p.x-4)+' '+p.y+' L '+(p.x+4)+' '+p.y+' M '+p.x+' '+(p.y-4)+' L '+p.x+' '+(p.y+4)+'" stroke="#5b6347" stroke-width="1.5"/></g>';}).join("");
 const dimensionMarkup=(model.dimensions||[]).map(d=>{const a=project(d.start),b=project(d.end),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,label=String(d.label||d.value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");return '<g stroke="#d87937" fill="#6a543c"><path d="M '+a.x+' '+a.y+' L '+b.x+' '+b.y+'" stroke-width="1.5" stroke-dasharray="4 3"/><text x="'+mx+'" y="'+(my-7)+'" font-size="13" text-anchor="middle" stroke="none">'+label+'</text></g>';}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="SketchUp model viewport"><rect width="100%" height="100%" fill="#f7f4ec"/>'+axes+faces.map(x=>x.html).join("")+lightMarkup+dimensionMarkup+axisMarkup+'</svg>';
}

export function moveSketchUpVertex(model,id,vertexIndex,delta={}) {
 const next=clone(model),e=next.entities.find(x=>x.id===id);
 if(!e||!Number.isInteger(vertexIndex)||vertexIndex<0||vertexIndex>=e.vertices.length)throw new RangeError("Choose a valid vertex.");
 if(!["x","y","z"].every(k=>delta[k]===undefined||finite(delta[k])))throw new TypeError("Vertex movement must be finite.");
 for(const k of ["x","y","z"])e.vertices[vertexIndex][k]+=(delta[k]??0);next.revision++;return next;
}
export function moveSketchUpEdge(model,id,a,b,delta={}) {
 const e=model.entities.find(x=>x.id===id);if(!e||!Number.isInteger(a)||!Number.isInteger(b)||a===b||a<0||b<0||a>=e.vertices.length||b>=e.vertices.length)throw new RangeError("Choose a valid edge.");
 let next=moveSketchUpVertex(model,id,a,delta);next=moveSketchUpVertex(next,id,b,delta);return next;
}
export function moveSketchUpFace(model,id,faceIndex,delta={}) {
 const e=model.entities.find(x=>x.id===id),face=e?.faces[faceIndex];if(!face)throw new RangeError("Choose a valid face.");
 const next=clone(model),target=next.entities.find(x=>x.id===id);
 if(!["x","y","z"].every(k=>delta[k]===undefined||finite(delta[k])))throw new TypeError("Face movement must be finite.");
 for(const index of face)for(const k of ["x","y","z"])target.vertices[index][k]+=(delta[k]??0);
 next.revision++;return next;
}
export function offsetSketchUpFace(model,id,faceIndex,distance) {
 if(!finite(distance)||distance===0||Math.abs(distance)>1000)throw new RangeError("Offset distance must be non-zero and within 1,000 m.");
 const next=clone(model),e=next.entities.find(x=>x.id===id),face=e?.faces[faceIndex];if(!face)throw new RangeError("Choose a valid face.");
 const pts=face.map(i=>e.vertices[i]),z=pts[0].z;
 if(pts.some(p=>Math.abs(p.z-z)>1e-8))throw new Error("Offset currently supports planar faces parallel to the XY plane.");
 const area=pts.reduce((a,p,i)=>{const q=pts[(i+1)%pts.length];return a+p.x*q.y-q.x*p.y;},0)/2;
 const orientation=Math.sign(area)||1,lines=[];
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1e-9)throw new Error("Face has a zero-length edge.");const nx=orientation*dy/len,ny=-orientation*dx/len;lines.push({a:{x:a.x+nx*distance,y:a.y+ny*distance},d:{x:dx,y:dy}});}
 const out=[];
 for(let i=0;i<lines.length;i++){const p=lines[(i+lines.length-1)%lines.length],q=lines[i],cross=p.d.x*q.d.y-p.d.y*q.d.x;if(Math.abs(cross)<1e-9)throw new Error("Offset edges are parallel or degenerate.");const t=((q.a.x-p.a.x)*q.d.y-(q.a.y-p.a.y)*q.d.x)/cross;out.push({x:p.a.x+t*p.d.x,y:p.a.y+t*p.d.y,z});}
 if(out.some(p=>!finite(p.x)||!finite(p.y))||Math.abs(out.reduce((a,p,i)=>{const q=out[(i+1)%out.length];return a+p.x*q.y-q.x*p.y;},0))<1e-8)throw new Error("Offset collapses the selected face.");
 const base=e.vertices.length;e.vertices.push(...out);e.faces.push(out.map((_,i)=>base+i));next.revision++;return next;
}
export function followMeSketchUpFace(model,id,path) {
 if(!Array.isArray(path)||path.length<2||path.length>100||path.some(p=>!p||![p.x,p.y,p.z].every(finite)))throw new TypeError("Follow Me requires 2–100 valid path points.");
 const next=clone(model),e=next.entities.find(x=>x.id===id);if(!e||e.type!=="face")throw new Error("Follow Me requires a profile face.");
 const profile=e.vertices.map(p=>({...p})),count=profile.length,rings=path.map((point,index)=>profile.map(p=>({x:p.x+point.x-path[0].x,y:p.y+point.y-path[0].y,z:p.z+point.z-path[0].z})));
 const vertices=rings.flat(),faces=[profile.map((_,i)=>count-1-i),rings[rings.length-1].map((_,i)=>(rings.length-1)*count+i)];
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){const j=(i+1)%count;faces.push([r*count+i,r*count+j,(r+1)*count+j,(r+1)*count+i]);}
 e.vertices=vertices;e.faces=faces;e.type="group";e.name+=" — Follow Me";e.path=clone(path);next.revision++;return next;
}
export function explodeSketchUpGroup(model,id) {
 const next=clone(model),index=next.entities.findIndex(e=>e.id===id),group=next.entities[index];if(!group||group.type!=="group"||!Array.isArray(group.children)||!group.children.length)throw new Error("This group has no retained editable members.");
 next.entities.splice(index,1,...group.children.map(child=>clone(child)));next.revision++;return next;
}
export function duplicateSketchUpEntity(model,id,{newId,offset={x:1,y:0,z:0},name}={}) {
 const next=clone(model),source=next.entities.find(e=>e.id===id);if(!source)throw new Error("Entity not found.");
 const copy=clone(source),idValue=newId||id+"-copy-"+(model.revision+1);if(next.entities.some(e=>e.id===idValue))throw new Error("Duplicate entity id.");
 if(!["x","y","z"].every(k=>offset[k]===undefined||finite(offset[k])))throw new TypeError("Duplicate offset must be finite.");
 copy.id=idValue;copy.name=name||source.name+" — نسخة";copy.transform={...copy.transform};for(const k of ["x","y","z"])copy.transform[k]+=(offset[k]??0);next.entities.push(copy);next.revision++;return next;
}
export function setSketchUpMaterialProperties(model,id,{name,color,roughness=.65,metalness=0}={}) {
 if((color!==undefined&&!/^#[0-9a-f]{6}$/i.test(color))||!finite(roughness)||roughness<0||roughness>1||!finite(metalness)||metalness<0||metalness>1)throw new RangeError("Material color, roughness and metalness are outside valid ranges.");
 const next=clone(model),e=next.entities.find(x=>x.id===id);if(!e)throw new Error("Entity not found.");
 e.material={...e.material,...(name?{name}:{}),...(color?{color}:{}),roughness,metalness};next.revision++;return next;
}
export function addSketchUpDimension(model,start,end,{id,label,unit="m"}={}) {
 const value=measureSketchUpDistance(start,end);const next=clone(model);next.dimensions=next.dimensions||[];const dimensionId=id||"dimension-"+(next.revision+1);if(next.dimensions.some(d=>d.id===dimensionId))throw new Error("Duplicate dimension id.");
 next.dimensions.push({id:dimensionId,start:clone(start),end:clone(end),value,label:label||value.toFixed(3)+" "+unit,unit});next.revision++;return next;
}


export function setSketchUpCameraPreset(model,preset) {
 const presets={
  isometric:{orbitX:35,orbitY:45,panX:0,panY:0,zoom:1},
  top:{orbitX:0,orbitY:0,panX:0,panY:0,zoom:1},
  front:{orbitX:90,orbitY:0,panX:0,panY:0,zoom:1},
  right:{orbitX:90,orbitY:90,panX:0,panY:0,zoom:1},
  back:{orbitX:90,orbitY:180,panX:0,panY:0,zoom:1},
  left:{orbitX:90,orbitY:270,panX:0,panY:0,zoom:1}
 };
 if(!presets[preset])throw new RangeError("Unknown camera preset.");
 return updateSketchUpCamera(model,presets[preset]);
}

export function importSketchUpObj(model,text,{maxBytes=10*1024*1024}={}) {
 if(typeof text!=="string"||!text.trim())throw new TypeError("OBJ content is empty.");
 if(new TextEncoder().encode(text).byteLength>maxBytes)throw new RangeError("OBJ file exceeds the 10 MB import limit.");
 const current=validateSketchUpModel(model);if(!current.valid)throw new TypeError(current.errors.join(" "));
 const vertices=[],groups=[];let currentGroup={name:"Imported mesh",faces:[]};groups.push(currentGroup);
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim();if(!line||line.startsWith("#"))continue;
  const parts=line.split(/\s+/),kind=parts.shift();
  if(kind==="v"){
   if(parts.length<3)throw new Error("OBJ vertex must contain x, y and z.");
   const p=parts.slice(0,3).map(Number);if(!p.every(finite))throw new Error("OBJ contains a non-finite vertex.");
   vertices.push({x:p[0],y:p[1],z:p[2]});
  }else if(kind==="o"||kind==="g"){
   const name=parts.join(" ").trim()||"Imported mesh";
   if(currentGroup.faces.length||currentGroup.name!=="Imported mesh") {currentGroup={name,faces:[]};groups.push(currentGroup);}
   else currentGroup.name=name;
  }else if(kind==="f"){
   if(parts.length<3)throw new Error("OBJ face requires at least three vertices.");
   const face=parts.map(token=>{
    const rawIndex=Number(token.split("/")[0]);if(!Number.isInteger(rawIndex)||rawIndex===0)throw new Error("OBJ face has an invalid vertex index.");
    const index=rawIndex>0?rawIndex-1:vertices.length+rawIndex;
    if(index<0||index>=vertices.length)throw new Error("OBJ face references a missing vertex.");
    return index;
   });
   currentGroup.faces.push(face);
  }
 }
 if(!vertices.length||!groups.some(g=>g.faces.length))throw new Error("OBJ contains no usable mesh faces.");
 const next=clone(model);let created=0;
 groups.filter(g=>g.faces.length).forEach((g,index)=>{
  const used=[...new Set(g.faces.flat())],map=new Map(used.map((old,i)=>[old,i]));
  const entityVertices=used.map(i=>clone(vertices[i]));
  const entityFaces=g.faces.map(face=>face.map(i=>map.get(i)));
  const id="obj-"+(model.revision+1)+"-"+(index+1);
  if(next.entities.some(e=>e.id===id))throw new Error("Imported OBJ entity id already exists.");
  next.entities.push({id,name:g.name,type:"group",vertices:entityVertices,faces:entityFaces,transform:{x:0,y:0,z:0},material:{color:"#c8c9bf",roughness:.7,metalness:0},members:[]});
  created++;
 });
 next.revision++;const check=validateSketchUpModel(next);if(!check.valid)throw new Error(check.errors.join(" "));
 return {model:next,importedEntities:created,vertexCount:vertices.length};
}

export function exportSketchUpStl(model,{name="LOVA SketchUp model"}={}) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 const safeName=String(name).replace(/[^a-zA-Z0-9 _-]/g,"_").slice(0,80)||"LOVA model";
 const triangles=[];
 for(const entity of model.entities)for(const face of entity.faces){
  const pts=face.map(i=>({x:entity.vertices[i].x+entity.transform.x,y:entity.vertices[i].y+entity.transform.y,z:entity.vertices[i].z+entity.transform.z}));
  for(let i=1;i<pts.length-1;i++){
   const a=pts[0],b=pts[i],c=pts[i+1],u={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},v={x:c.x-a.x,y:c.y-a.y,z:c.z-a.z};
   let n={x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x};const len=Math.hypot(n.x,n.y,n.z);
   if(len<1e-12)throw new Error("Cannot export a degenerate triangle to STL.");
   n={x:n.x/len,y:n.y/len,z:n.z/len};
   triangles.push({n,a,b,c});
  }
 }
 if(!triangles.length)throw new Error("There are no faces to export.");
 const fmt=p=>[p.x,p.y,p.z].map(v=>Number(v).toPrecision(8)).join(" ");
 return "solid "+safeName+"\n"+triangles.map(t=>" facet normal "+fmt(t.n)+"\n  outer loop\n   vertex "+fmt(t.a)+"\n   vertex "+fmt(t.b)+"\n   vertex "+fmt(t.c)+"\n  endloop\n endfacet").join("\n")+"\nendsolid "+safeName+"\n";
}

export function addSketchUpPrism(model,{id,name="مجسم",x=0,y=0,z=0,width=1,depth=1,height=1,color="#d8c8a7"}={}) {
 if(![x,y,z,width,depth,height].every(finite)||width<=0||depth<=0||height<=0||![x,y,z].every(v=>Math.abs(v)<=10000)||Math.max(width,depth,height)>10000)throw new RangeError("Prism dimensions and origin must be finite and positive.");
 const entityId=id||"prism-"+(model.revision+1);
 const face=createSketchUpFace(model,{id:entityId,name,width,depth,origin:{x,y,z},color});
 return pushPullSketchUpFace(face,entityId,height);
}
export function addInteriorSketchUpRoom(model,{width=5,depth=4,height=2.8,wallThickness=.15,wallColor="#e6dfcf",floorColor="#b99b72",includeCeiling=false}={}) {
 if(![width,depth,height,wallThickness].every(finite)||width<=0||depth<=0||height<=0||wallThickness<=0||wallThickness>=Math.min(width,depth)/2)throw new RangeError("Room dimensions or wall thickness are invalid.");
 let next=clone(model);const start=next.revision+1;
 next=addSketchUpPrism(next,{id:"interior-room-floor-"+start,name:"أرضية الغرفة",width,depth,height:.04,color:floorColor});
 const walls=[
  {id:"north",x:0,y:0,w:width,d:wallThickness},
  {id:"south",x:0,y:depth-wallThickness,w:width,d:wallThickness},
  {id:"west",x:0,y:wallThickness,w:wallThickness,d:depth-2*wallThickness},
  {id:"east",x:width-wallThickness,y:wallThickness,w:wallThickness,d:depth-2*wallThickness}
 ];
 for(const wall of walls)next=addSketchUpPrism(next,{id:"interior-wall-"+wall.id+"-"+start,name:"جدار "+({north:"شمالي",south:"جنوبي",west:"غربي",east:"شرقي"}[wall.id]),x:wall.x,y:wall.y,z:.04,width:wall.w,depth:wall.d,height,color:wallColor});
 if(includeCeiling)next=addSketchUpPrism(next,{id:"interior-room-ceiling-"+start,name:"سقف الغرفة",x:0,y:0,z:height+.04,width,depth,height:.08,color:wallColor});
 return next;
}
export function addInteriorSketchUpFurniture(model,{kind="sofa",x=1,y=1,z=.04,color="#b97843",scale=1}={}) {
 const presets={
  sofa:{name:"أريكة",width:2,depth:.85,height:.8,seatHeight:.42,seatDepth:.68},
  bed:{name:"سرير",width:2,depth:1.6,height:.45,seatHeight:.3,seatDepth:1.6},
  table:{name:"طاولة",width:1.2,depth:.7,height:.75,seatHeight:.68,seatDepth:.65},
  cabinet:{name:"خزانة",width:1.2,depth:.55,height:2.1,seatHeight:0,seatDepth:0}
 };
 const p=presets[kind];if(!p)throw new RangeError("Unsupported interior furniture type.");
 const placement=validateInteriorFurniturePlacement(model,{kind,x,y,z,scale});if(!placement.valid)throw new Error(placement.reason);
 const base=model.revision+1;let next=addSketchUpPrism(model,{id:"interior-furniture-"+kind+"-"+base,name:p.name,x,y,z,width:p.width*scale,depth:p.depth*scale,height:p.height*scale,color});
 if(p.seatHeight>0)next=addSketchUpPrism(next,{id:"interior-furniture-"+kind+"-top-"+base,name:p.name+" — سطح",x:x+.08*scale,y:y+.08*scale,z:z+p.seatHeight*scale,width:Math.max(.1,p.width-.16)*scale,depth:Math.max(.1,p.seatDepth-.16)*scale,height:.08*scale,color:"#d8c8a7"});
 return next;
}


export function cutInteriorSketchUpWallOpening(model,wallId,{type="door",offset=1,width=.9,height=2.1,sillHeight=0}={}) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 if(!["door","window"].includes(type))throw new RangeError("Opening type must be door or window.");
 if(![offset,width,height,sillHeight].every(finite)||offset<0||width<=0||height<=0||sillHeight<0)throw new RangeError("Opening dimensions and offset must be finite and positive.");
 const wall=model.entities.find(e=>e.id===wallId);
 if(!wall||!wall.name?.startsWith("جدار"))throw new Error("اختر جداراً داخلياً صالحاً أولاً.");
 if(wall.type!=="group"||wall.vertices.length!==8||wall.transform.x!==0||wall.transform.y!==0||wall.transform.z!==0)throw new Error("الفتحات تتطلب جداراً مستطيلاً رأسياً غير محوّل.");
 const xs=wall.vertices.map(p=>p.x),ys=wall.vertices.map(p=>p.y),zs=wall.vertices.map(p=>p.z);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 const sx=maxX-minX,sy=maxY-minY,wallHeight=maxZ-minZ;
 const alongX=sx>=sy,length=alongX?sx:sy,thickness=alongX?sy:sx;
 if(thickness<=0||wallHeight<=0||Math.abs((alongX?sy:sx)-thickness)>1e-8)throw new Error("الجدار غير صالح هندسياً.");
 if(offset+width>=length-1e-6)throw new RangeError("فتحة الباب أو النافذة تتجاوز طول الجدار.");
 if(sillHeight+height>wallHeight+1e-8)throw new RangeError("ارتفاع الفتحة يتجاوز ارتفاع الجدار.");
 if(type==="door"&&sillHeight!==0)throw new RangeError("عتبة الباب يجب أن تبدأ من أرضية الغرفة.");
 const start=(alongX?minX:minY)+offset,end=start+width,openingBottom=minZ+sillHeight,openingTop=openingBottom+height;
 const color=wall.material?.color||"#e6dfcf",roughness=wall.material?.roughness??.7,metalness=wall.material?.metalness??0;
 const parts=[];
 const pushPart=(suffix,lo,hi,z0,z1)=>{
  if(hi-lo<1e-7||z1-z0<1e-7)return;
  parts.push({id:wall.id+"-"+suffix,name:wall.name+" — "+suffix,x:alongX?lo:minX,y:alongX?minY:lo,z:z0,width:alongX?hi-lo:sx,depth:alongX?sy:hi-lo,height:z1-z0,color});
 };
 pushPart("قبل الفتحة",alongX?minX:minY,start,minZ,maxZ);
 pushPart("بعد الفتحة",end,alongX?maxX:maxY,minZ,maxZ);
 if(type==="window"&&sillHeight>0)pushPart("أسفل النافذة",start,end,minZ,openingBottom);
 pushPart("أعلى الفتحة",start,end,openingTop,maxZ);
 if(parts.length<2)throw new Error("تعذر تقسيم الجدار حول الفتحة.");
 let next=clone(model);
 const index=next.entities.findIndex(e=>e.id===wallId);
 next.entities.splice(index,1);
 for(const part of parts){
  const before=next.entities.length;
  next=addSketchUpPrism(next,part);
  const created=next.entities[before];
  created.material={...created.material,roughness,metalness};
  created.openingSegment=true;
 }
 next.revision++;
 const result=validateSketchUpModel(next);if(!result.valid)throw new Error(result.errors.join(" "));
 return {model:next,opening:{type,wallId,offset,width,height,sillHeight,segments:parts.map(p=>p.id),alongX,start,openingBottom,openingTop,minX,minY,minZ,thickness}};
}


export function addInteriorOpeningAssembly(model,opening,{frameColor="#806448",leafColor="#b58a5a",glassColor="#9cc8d8",frameThickness=.06,leafThickness=.035}={}) {
 const check=validateSketchUpModel(model);if(!check.valid)throw new TypeError(check.errors.join(" "));
 if(!opening||!["door","window"].includes(opening.type)||typeof opening.wallId!=="string"||![opening.start,opening.openingBottom,opening.openingTop,opening.minX,opening.minY,opening.minZ,opening.thickness,opening.width].every(finite)||typeof opening.alongX!=="boolean")throw new TypeError("بيانات فتحة الباب أو النافذة غير صالحة.");
 if(![frameThickness,leafThickness].every(finite)||frameThickness<=0||leafThickness<=0||frameThickness>=opening.width/2||leafThickness>=opening.thickness)throw new RangeError("سماكة الإطار أو الضلفة غير صالحة.");
 for(const color of [frameColor,leafColor,glassColor])if(!/^#[0-9a-f]{6}$/i.test(color))throw new RangeError("لون الإطار أو الباب أو الزجاج غير صالح.");
 const depth=Math.max(.02,opening.thickness*.72),centerY=opening.minY+opening.thickness/2,centerX=opening.minX+opening.thickness/2;
 let next=model;const parts=[];
 const add=(suffix,name,x,y,z,width,dep,height,color)=>{const id=opening.wallId+"-assembly-"+suffix;next=addSketchUpPrism(next,{id,name,x,y,z,width,depth:dep,height,color});parts.push(id);};
 const jamb=(position,index)=>{if(opening.alongX)add("jamb-"+index,"قائم إطار "+(opening.type==="door"?"باب":"نافذة"),position,centerY-depth/2,opening.openingBottom,frameThickness,depth,opening.openingTop-opening.openingBottom,frameColor);else add("jamb-"+index,"قائم إطار "+(opening.type==="door"?"باب":"نافذة"),centerX-depth/2,position,opening.openingBottom,depth,frameThickness,opening.openingTop-opening.openingBottom,frameColor);};
 const cross=(z,suffix)=>{if(opening.alongX)add(suffix,"عارضة إطار",opening.start,centerY-depth/2,z,opening.width,depth,frameThickness,frameColor);else add(suffix,"عارضة إطار",centerX-depth/2,opening.start,z,depth,opening.width,frameThickness,frameColor);};
 jamb(opening.start,0);jamb(opening.start+opening.width-frameThickness,1);cross(opening.openingTop-frameThickness,"header");
 if(opening.type==="door"){
  const inset=frameThickness*.55;
  if(opening.alongX)add("door-leaf","ضلفة الباب",opening.start+frameThickness,centerY-leafThickness/2,opening.openingBottom+inset,Math.max(.05,opening.width-2*frameThickness),leafThickness,Math.max(.05,opening.openingTop-opening.openingBottom-inset),leafColor);
  else add("door-leaf","ضلفة الباب",centerX-leafThickness/2,opening.start+frameThickness,opening.openingBottom+inset,leafThickness,Math.max(.05,opening.width-2*frameThickness),Math.max(.05,opening.openingTop-opening.openingBottom-inset),leafColor);
  const hx=opening.alongX?opening.start+opening.width-frameThickness*2:centerX-.035,hy=opening.alongX?centerY-.035:opening.start+opening.width-frameThickness*2;
  add("door-handle","مقبض الباب",hx,hy,opening.openingBottom+1.02,.07,.07,.07,"#c6a45e");
 }else{
  cross(opening.openingBottom,"sill");
  if(opening.alongX){
   add("window-glass","زجاج النافذة",opening.start+frameThickness,centerY-leafThickness/2,opening.openingBottom+frameThickness,Math.max(.05,opening.width-2*frameThickness),leafThickness,Math.max(.05,opening.openingTop-opening.openingBottom-2*frameThickness),glassColor);
   add("window-mullion","عارضة تقسيم الزجاج",opening.start+opening.width/2-frameThickness/2,centerY-depth/2,opening.openingBottom+frameThickness,frameThickness,depth,Math.max(.05,opening.openingTop-opening.openingBottom-2*frameThickness),frameColor);
  }else{
   add("window-glass","زجاج النافذة",centerX-leafThickness/2,opening.start+frameThickness,opening.openingBottom+frameThickness,leafThickness,Math.max(.05,opening.width-2*frameThickness),Math.max(.05,opening.openingTop-opening.openingBottom-2*frameThickness),glassColor);
   add("window-mullion","عارضة تقسيم الزجاج",centerX-depth/2,opening.start+opening.width/2-frameThickness/2,opening.openingBottom+frameThickness,depth,frameThickness,Math.max(.05,opening.openingTop-opening.openingBottom-2*frameThickness),frameColor);
  }
 }
 const result=validateSketchUpModel(next);if(!result.valid)throw new Error(result.errors.join(" "));
 return {model:next,parts};
}

export function validateInteriorFurniturePlacement(model,{kind="sofa",x=0,y=0,z=.04,scale=1}={}) {
 const presets={sofa:{width:2,depth:.85,height:.8},bed:{width:2,depth:1.6,height:.45},table:{width:1.2,depth:.7,height:.75},cabinet:{width:1.2,depth:.55,height:2.1}};
 const p=presets[kind];if(!p)throw new RangeError("Unsupported interior furniture type.");
 if(![x,y,z,scale].every(finite)||scale<=0||scale>20)throw new RangeError("Furniture placement and scale are invalid.");
 const box={minX:x,maxX:x+p.width*scale,minY:y,maxY:y+p.depth*scale,minZ:z,maxZ:z+p.height*scale};
 const bounds=e=>({minX:Math.min(...e.vertices.map(v=>v.x+e.transform.x)),maxX:Math.max(...e.vertices.map(v=>v.x+e.transform.x)),minY:Math.min(...e.vertices.map(v=>v.y+e.transform.y)),maxY:Math.max(...e.vertices.map(v=>v.y+e.transform.y)),minZ:Math.min(...e.vertices.map(v=>v.z+e.transform.z)),maxZ:Math.max(...e.vertices.map(v=>v.z+e.transform.z))});
 const overlaps=(a,b)=>a.minX<b.maxX-1e-7&&a.maxX>b.minX+1e-7&&a.minY<b.maxY-1e-7&&a.maxY>b.minY+1e-7&&a.minZ<b.maxZ-1e-7&&a.maxZ>b.minZ+1e-7;
 const floor=model.entities.find(e=>e.id.startsWith("interior-room-floor-"));
 if(floor){const f=bounds(floor);if(box.minX<f.minX-1e-7||box.maxX>f.maxX+1e-7||box.minY<f.minY-1e-7||box.maxY>f.maxY+1e-7)return {valid:false,reason:"قطعة الأثاث تتجاوز حدود أرضية الغرفة."};}
 for(const wall of model.entities.filter(e=>e.name?.startsWith("جدار"))){if(overlaps(box,bounds(wall)))return {valid:false,reason:"موضع الأثاث يتداخل مع أحد الجدران."};}
 for(const item of model.entities.filter(e=>e.id.startsWith("interior-furniture-")&&!e.id.includes("-top-"))){if(overlaps(box,bounds(item)))return {valid:false,reason:"موضع الأثاث يتداخل مع قطعة أثاث أخرى."};}
 return {valid:true,reason:"موضع الأثاث صالح ولا يتداخل مع الجدران أو الأثاث الموجود."};
}


export const INTERIOR_FINISH_LIBRARY = Object.freeze({
 "oak-floor":{name:"أرضية بلوط طبيعي",color:"#b58a5a",roughness:.82,metalness:0,appliesTo:["floor"]},
 "marble-floor":{name:"رخام عاجي",color:"#e5dfd1",roughness:.28,metalness:0,appliesTo:["floor"]},
 "stone-floor":{name:"حجر رملي",color:"#b8a78d",roughness:.9,metalness:0,appliesTo:["floor"]},
 "concrete-floor":{name:"خرسانة مصقولة",color:"#99958b",roughness:.58,metalness:0,appliesTo:["floor"]},
 "warm-wall":{name:"دهان بيج دافئ",color:"#d9c8a9",roughness:.92,metalness:0,appliesTo:["wall"]},
 "olive-wall":{name:"دهان زيتوني هادئ",color:"#858766",roughness:.9,metalness:0,appliesTo:["wall"]},
 "white-wall":{name:"دهان أبيض مطفأ",color:"#eeeade",roughness:.95,metalness:0,appliesTo:["wall"]},
 "microcement-wall":{name:"ميكروسمنت رمادي",color:"#aaa69c",roughness:.7,metalness:0,appliesTo:["wall"]},
 "walnut-wood":{name:"خشب جوز",color:"#76513b",roughness:.72,metalness:0,appliesTo:["furniture"]},
 "natural-oak":{name:"خشب بلوط",color:"#bd9563",roughness:.78,metalness:0,appliesTo:["furniture"]},
 "brushed-metal":{name:"معدن مصقول",color:"#9da3a2",roughness:.32,metalness:.78,appliesTo:["furniture"]},
 "fabric-sand":{name:"قماش رملي",color:"#c8b69b",roughness:.98,metalness:0,appliesTo:["furniture"]}
});

export function applyInteriorFinish(model,entityId,finishId) {
 const finish=INTERIOR_FINISH_LIBRARY[finishId];if(!finish)throw new RangeError("Unknown interior finish.");
 const entity=model.entities.find(e=>e.id===entityId);if(!entity)throw new Error("Entity not found.");
 const category=entity.id.startsWith("interior-room-floor-")?"floor":entity.name?.startsWith("جدار")||entity.openingSegment?"wall":entity.id.startsWith("interior-furniture-")||entity.id.startsWith("interior-decor-")?"furniture":null;
 if(!category||!finish.appliesTo.includes(category))throw new Error("هذه الخامة غير مناسبة للعنصر المحدد.");
 return setSketchUpMaterialProperties(model,entityId,{name:finish.name,color:finish.color,roughness:finish.roughness,metalness:finish.metalness});
}

export function addInteriorFurnitureDetails(model,baseId,kind) {
 const base=model.entities.find(e=>e.id===baseId);
 if(!base||!baseId.startsWith("interior-furniture-"+kind+"-")||baseId.includes("-top-"))throw new Error("اختر قاعدة قطعة أثاث صالحة.");
 const xs=base.vertices.map(v=>v.x+base.transform.x),ys=base.vertices.map(v=>v.y+base.transform.y),zs=base.vertices.map(v=>v.z+base.transform.z);
 const x=Math.min(...xs),y=Math.min(...ys),z=Math.min(...zs),w=Math.max(...xs)-x,d=Math.max(...ys)-y,h=Math.max(...zs)-z;
 const wood=base.material?.color||"#b97843",accent="#d8c8a7",metal="#9da3a2";
 const parts=[];
 const part=(suffix,px,py,pz,pw,pd,ph,color)=>parts.push({id:baseId+"-"+suffix,name:base.name+" — "+suffix,x:px,y:py,z:pz,width:pw,depth:pd,height:ph,color});
 if(kind==="sofa"){part("ظهر",x,y+d-.14,z+.38*h,w,.14*d,.62*h,wood);part("ذراع أيسر",x,y,z+.25*h,.14*w,d,.55*h,wood);part("ذراع أيمن",x+.86*w,y,z+.25*h,.14*w,d,.55*h,wood);part("وسادة",x+.12*w,y+.12*d,z+.48*h,.76*w,.68*d,.12*h,accent);}
 if(kind==="bed"){part("لوح رأس",x,y+d-.08,z,w,.08*d,h*1.7,wood);part("مرتبة",x+.04*w,y+.04*d,z+.55*h,.92*w,.92*d,.18*h,accent);part("وسادة",x+.1*w,y+.78*d,z+.74*h,.34*w,.16*d,.08*h,"#eeeade");}
 if(kind==="table"){const legW=.08*w,legD=.1*d;for(const [n,px,py] of [["1",x,y],["2",x+w-legW,y],["3",x,y+d-legD],["4",x+w-legW,y+d-legD]])part("رجل "+n,px,py,z,legW,legD,h*.88,wood);part("سطح الطاولة",x,y,z+h*.88,w,d,h*.12,accent);}
 if(kind==="cabinet"){part("باب الخزانة",x+.04*w,y-.012,z+.04*h,.92*w,.025*d,.9*h,wood);part("مقبض",x+.78*w,y-.025,z+.48*h,.035*w,.025*d,.12*h,metal);}
 if(!parts.length)throw new RangeError("Unsupported furniture details.");
 let next=model;for(const p of parts)next=addSketchUpPrism(next,p);return next;
}


function sketchUpWorldBounds(entity){
 const points=entity.vertices.map(p=>({x:p.x+entity.transform.x,y:p.y+entity.transform.y,z:p.z+entity.transform.z}));
 return {minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))};
}
export function rotateSketchUpEntityZ(model,id,degrees){
 if(!finite(degrees)||Math.abs(degrees)>36000)throw new RangeError("Rotation must be a finite angle within ±36000 degrees.");
 const next=clone(model),entity=next.entities.find(e=>e.id===id);if(!entity)throw new Error("Entity not found.");
 const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const cx=entity.vertices.reduce((s,p)=>s+p.x,0)/entity.vertices.length+entity.transform.x,cy=entity.vertices.reduce((s,p)=>s+p.y,0)/entity.vertices.length+entity.transform.y;
 entity.vertices=entity.vertices.map(p=>{const x=p.x+entity.transform.x-cx,y=p.y+entity.transform.y-cy;return{x:cx+x*cos-y*sin-entity.transform.x,y:cy+x*sin+y*cos-entity.transform.y,z:p.z};});
 next.revision++;return next;
}
export function alignSketchUpEntities(model,sourceId,targetId,{axis="x",edge="min",sourceEdge=edge,targetEdge=edge}={}){
 if(sourceId===targetId)throw new Error("اختر عنصرين مختلفين للمحاذاة.");
 if(!["x","y","z"].includes(axis)||!["min","center","max"].includes(sourceEdge)||!["min","center","max"].includes(targetEdge))throw new RangeError("Invalid alignment axis or edge.");
 const next=clone(model),source=next.entities.find(e=>e.id===sourceId),target=next.entities.find(e=>e.id===targetId);if(!source||!target)throw new Error("Both alignment entities must exist.");
 const a=sketchUpWorldBounds(source),b=sketchUpWorldBounds(target),key=axis.toUpperCase(),value=(box,edgeName)=>edgeName==="min"?box["min"+key]:edgeName==="max"?box["max"+key]:(box["min"+key]+box["max"+key])/2;
 source.transform[axis]+=value(b,targetEdge)-value(a,sourceEdge);next.revision++;return next;
}
export function measureSketchUpEntityGap(model,firstId,secondId,axis="x"){
 if(!["x","y","z"].includes(axis))throw new RangeError("Gap axis must be x, y or z.");
 if(firstId===secondId)throw new Error("اختر عنصرين مختلفين لقياس المسافة.");
 const first=model.entities.find(e=>e.id===firstId),second=model.entities.find(e=>e.id===secondId);if(!first||!second)throw new Error("Both measured entities must exist.");
 const a=sketchUpWorldBounds(first),b=sketchUpWorldBounds(second),min="min"+axis.toUpperCase(),max="max"+axis.toUpperCase();
 if(a[max]<=b[min])return b[min]-a[max];if(b[max]<=a[min])return a[min]-b[max];return -(Math.min(a[max],b[max])-Math.max(a[min],b[min]));
}


export function moveInteriorFurnitureAssembly(model,baseId,{x,y,z}={}){
 if(![x,y,z].every(finite))throw new TypeError("New furniture position must contain finite x, y and z values.");
 const base=model.entities.find(e=>e.id===baseId&&/^interior-furniture-(sofa|bed|table|cabinet)-\d+$/.test(e.id));
 if(!base)throw new Error("اختر قطعة أثاث أساسية صالحة لتحريكها.");
 const match=baseId.match(/^(interior-furniture-(?:sofa|bed|table|cabinet))-([0-9]+)$/),topId=match[1]+"-top-"+match[2];
 const related=model.entities.filter(e=>e.id===baseId||e.id.startsWith(baseId+"-")||e.id===topId);
 const bounds=items=>{const points=items.flatMap(e=>e.vertices.map(p=>({x:p.x+e.transform.x,y:p.y+e.transform.y,z:p.z+e.transform.z})));return{minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))};};
 const current=bounds(related),delta={x:x-current.minX,y:y-current.minY,z:z-current.minZ},candidate={minX:current.minX+delta.x,maxX:current.maxX+delta.x,minY:current.minY+delta.y,maxY:current.maxY+delta.y,minZ:current.minZ+delta.z,maxZ:current.maxZ+delta.z};
 const floor=model.entities.find(e=>e.id.startsWith("interior-room-floor-"));
 if(floor){const fbox=bounds([floor]);if(candidate.minX<fbox.minX-1e-7||candidate.maxX>fbox.maxX+1e-7||candidate.minY<fbox.minY-1e-7||candidate.maxY>fbox.maxY+1e-7)throw new Error("موضع الأثاث الجديد يتجاوز حدود أرضية الغرفة.");}
 const overlaps=(a,b)=>a.minX<b.maxX-1e-7&&a.maxX>b.minX+1e-7&&a.minY<b.maxY-1e-7&&a.maxY>b.minY+1e-7&&a.minZ<b.maxZ-1e-7&&a.maxZ>b.minZ+1e-7;
 for(const wall of model.entities.filter(e=>e.name?.startsWith("جدار")||e.openingSegment)){if(overlaps(candidate,bounds([wall])))throw new Error("لا يمكن نقل الأثاث إلى موضع يتداخل مع الجدار.");}
 const roots=model.entities.filter(e=>/^interior-furniture-(sofa|bed|table|cabinet)-\d+$/.test(e.id)&&e.id!==baseId);
 for(const other of roots){const m=other.id.match(/^(interior-furniture-(?:sofa|bed|table|cabinet))-([0-9]+)$/),otherTop=m[1]+"-top-"+m[2],assembly=model.entities.filter(e=>e.id===other.id||e.id.startsWith(other.id+"-")||e.id===otherTop);if(overlaps(candidate,bounds(assembly)))throw new Error("موضع الأثاث الجديد يتداخل مع قطعة أخرى.");}
 const next=clone(model);for(const entity of next.entities)if(related.some(e=>e.id===entity.id)){entity.transform.x+=delta.x;entity.transform.y+=delta.y;entity.transform.z+=delta.z;}
 next.revision++;return next;
}


export function addInteriorDecorItem(model,{kind="rug",x=0,y=0,z=.02,width=2,depth=1.5,height=.04,color="#b9a17c",name}={}){
 const presets={
  rug:{name:"سجادة",minWidth:.2,minDepth:.2,minHeight:.005,maxHeight:.08},
  curtain:{name:"ستارة",minWidth:.1,minDepth:.015,minHeight:.2,maxHeight:8},
  tvStand:{name:"وحدة تلفاز",minWidth:.3,minDepth:.15,minHeight:.2,maxHeight:3},
  bookshelf:{name:"مكتبة",minWidth:.2,minDepth:.1,minHeight:.3,maxHeight:5}
 };
 const p=presets[kind];if(!p)throw new RangeError("نوع عنصر الديكور غير مدعوم.");
 if(![x,y,z,width,depth,height].every(finite)||width<p.minWidth||depth<p.minDepth||height<p.minHeight||height>p.maxHeight||![color].every(v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)))throw new RangeError("أبعاد أو لون عنصر الديكور غير صالح.");
 const floor=model.entities.find(e=>e.id.startsWith("interior-room-floor-"));
 if(floor){const b=sketchUpWorldBounds(floor);if(x<b.minX-1e-7||y<b.minY-1e-7||x+width>b.maxX+1e-7||y+depth>b.maxY+1e-7)throw new Error("عنصر الديكور يتجاوز حدود الغرفة.");}
 const id="interior-decor-"+kind+"-"+(model.revision+1);
 let next=addSketchUpPrism(model,{id,name:name||p.name,x,y,z,width,depth,height,color});
 if(kind==="tvStand"){
  next=addSketchUpPrism(next,{id:id+"-top",name:"سطح وحدة التلفاز",x,y,z:z+height*.78,width,depth,height:height*.12,color});
  for(let n=0;n<4;n++){const px=x+(n%2?width-.06:0),py=y+(n>1?depth-.06:0);next=addSketchUpPrism(next,{id:id+"-leg-"+n,name:"قاعدة وحدة التلفاز",x:px,y:py,z,width:.06,depth:.06,height:height*.78,color});}
 }
 if(kind==="bookshelf"){
  for(let n=1;n<=4;n++)next=addSketchUpPrism(next,{id:id+"-shelf-"+n,name:"رف المكتبة "+n,x,y,z:z+height*(n/5),width,depth,height:Math.max(.025,height*.012),color});
  for(let n=0;n<6;n++)next=addSketchUpPrism(next,{id:id+"-book-"+n,name:"كتاب المكتبة "+(n+1),x:x+width*(.08+n*.135),y:y+depth*.12,z:z+height*.22,width:width*.1,depth:depth*.55,height:height*.16,color});
 }
 if(kind==="curtain"){
  next=addSketchUpPrism(next,{id:id+"-rod",name:"قضيب الستارة",x:x-width*.04,y:y+depth*.5,z:z+height*.96,width:width*1.08,depth:Math.max(.025,depth*.7),height:Math.max(.025,height*.025),color});
  const panelWidth=width*.46;
  for(let side=0;side<2;side++){
   const px=x+side*width*.54;
   next=addSketchUpPrism(next,{id:id+"-panel-"+side,name:side?"لوح ستارة أيمن":"لوح ستارة أيسر",x:px,y:y+depth*.18,z,width:panelWidth,depth:depth*.58,height:height*.94,color});
   for(let fold=1;fold<5;fold++)next=addSketchUpPrism(next,{id:id+"-pleat-"+side+"-"+fold,name:"طية ستارة "+(side+1)+"-"+fold,x:px+panelWidth*fold/5,y:y+depth*.12,z,width:Math.max(.012,panelWidth*.035),depth:depth*.72,height:height*.94,color});
  }
 }
 if(kind==="rug"){
  const edge=Math.max(.015,Math.min(width,depth)*.035);
  next=addSketchUpPrism(next,{id:id+"-border-north",name:"حافة السجادة الشمالية",x,y:y+depth-edge,z:z+height,width,depth:edge,height:Math.max(.006,height*.35),color});
  next=addSketchUpPrism(next,{id:id+"-border-south",name:"حافة السجادة الجنوبية",x,y,z:z+height,width,depth:edge,height:Math.max(.006,height*.35),color});
  next=addSketchUpPrism(next,{id:id+"-border-east",name:"حافة السجادة الشرقية",x:x+width-edge,y:y+edge,z:z+height,width:edge,depth:Math.max(.01,depth-2*edge),height:Math.max(.006,height*.35),color});
  next=addSketchUpPrism(next,{id:id+"-border-west",name:"حافة السجادة الغربية",x,y:y+edge,z:z+height,width:edge,depth:Math.max(.01,depth-2*edge),height:Math.max(.006,height*.35),color});
 }
 if(kind==="tvStand"){
  next=addSketchUpPrism(next,{id:id+"-screen",name:"شاشة التلفاز",x:x+width*.18,y:y+depth*.22,z:z+height*1.08,width:width*.64,depth:Math.max(.025,depth*.08),height:height*.72,color});
  next=addSketchUpPrism(next,{id:id+"-screen-base",name:"قاعدة شاشة التلفاز",x:x+width*.43,y:y+depth*.3,z:z+height*.82,width:width*.14,depth:depth*.12,height:height*.24,color});
 }
 return next;
}
