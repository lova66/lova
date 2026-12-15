const finite=Number.isFinite;
const clone=value=>structuredClone(value);
export const MODELING_PRIMITIVES=Object.freeze(["box","sphere","cylinder"]);
export function createModelingScene({id="lova-3dsmax-scene",name="مشهد ثلاثي الأبعاد"}={}){return {schema:"lova.3dsmax-scene",id,name,units:"m",revision:0,objects:[]};}
export function validateModelingScene(scene){
 const errors=[];if(!scene||scene.schema!=="lova.3dsmax-scene"||!Array.isArray(scene.objects))return {valid:false,errors:["Invalid 3D scene schema."]};
 const ids=new Set();for(const object of scene.objects){if(!object||typeof object.id!=="string"||!object.id||ids.has(object.id)){errors.push("Object identifiers must be unique.");continue}ids.add(object.id);
 if(!MODELING_PRIMITIVES.includes(object.primitive)||!Array.isArray(object.vertices)||!Array.isArray(object.faces)||object.vertices.length<4||object.faces.length<4)errors.push("Invalid mesh object "+object.id+".");
 if(object.vertices.some(p=>!p||![p.x,p.y,p.z].every(finite)))errors.push("Non-finite vertex in "+object.id+".");
 if(object.modifierStack!==undefined&&(!Array.isArray(object.modifierStack)||object.modifierStack.some(m=>!m||!["taper","twist","subdivide"].includes(m.type)||!finite(m.amount??0))))errors.push("Invalid modifier stack in "+object.id+".");
 if(object.keyframes!==undefined&&(!Array.isArray(object.keyframes)||object.keyframes.some(k=>!Number.isInteger(k.frame)||k.frame<0||!k.transform||!["x","y","z","rx","ry","rz","sx","sy","sz"].every(key=>finite(k.transform[key]))||["sx","sy","sz"].some(key=>k.transform[key]<=0))))errors.push("Invalid animation keyframes in "+object.id+".");
 if(object.baseMesh!==undefined&&(!Array.isArray(object.baseMesh.vertices)||!Array.isArray(object.baseMesh.faces)||object.baseMesh.vertices.some(p=>!p||![p.x,p.y,p.z].every(finite))||object.baseMesh.faces.some(f=>!Array.isArray(f)||f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=object.baseMesh.vertices.length))))errors.push("Invalid base mesh in "+object.id+".");
 if(object.faces.some(f=>!Array.isArray(f)||f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=object.vertices.length)||new Set(f).size!==f.length))errors.push("Invalid face indices in "+object.id+".");
 if(!object.transform||![object.transform.x,object.transform.y,object.transform.z,object.transform.rx,object.transform.ry,object.transform.rz,object.transform.sx,object.transform.sy,object.transform.sz].every(finite)||object.transform.sx<=0||object.transform.sy<=0||object.transform.sz<=0)errors.push("Invalid object transform "+object.id+".");
 if(typeof object.material?.color!=="string"||!/^#[0-9a-f]{6}$/i.test(object.material.color))errors.push("Invalid material color "+object.id+".");
 }return {valid:errors.length===0,errors,objectCount:scene?.objects?.length||0};
}
function makeMesh(primitive,dimensions){
 const {width=1,height=1,depth=1,radius=.5,segments=24}=dimensions||{};
 if(![width,height,depth,radius].every(finite)||width<=0||height<=0||depth<=0||radius<=0||!Number.isInteger(segments)||segments<8||segments>128)throw new RangeError("Primitive dimensions and segment count must be positive and valid.");
 if(primitive==="box"){const x=width/2,y=depth/2,z=height/2;return {vertices:[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]].map(([x,y,z])=>({x,y,z})),faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]};}
 if(primitive==="cylinder"){const vertices=[];for(const z of [-height/2,height/2])for(let i=0;i<segments;i++){const a=i*2*Math.PI/segments;vertices.push({x:radius*Math.cos(a),y:radius*Math.sin(a),z});}const faces=[Array.from({length:segments},(_,i)=>segments-1-i),Array.from({length:segments},(_,i)=>segments+i)];for(let i=0;i<segments;i++){const n=(i+1)%segments;faces.push([i,n,segments+n,segments+i]);}return {vertices,faces};}
 const vertices=[{x:0,y:0,z:radius}];for(let j=1;j<segments/2;j++){const phi=Math.PI*j/(segments/2);for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments;vertices.push({x:radius*Math.sin(phi)*Math.cos(a),y:radius*Math.sin(phi)*Math.sin(a),z:radius*Math.cos(phi)});}}const bottom=vertices.length;vertices.push({x:0,y:0,z:-radius});const rings=segments/2-1,faces=[];for(let i=0;i<segments;i++)faces.push([0,1+i,1+(i+1)%segments]);for(let j=0;j<rings-1;j++)for(let i=0;i<segments;i++){const a=1+j*segments+i,b=1+j*segments+(i+1)%segments,c=b+segments,d=a+segments;faces.push([a,d,c,b]);}const start=1+(rings-1)*segments;for(let i=0;i<segments;i++)faces.push([start+i,bottom,start+(i+1)%segments]);return {vertices,faces};
}
export function addModelingObject(scene,{id,primitive="box",name,dimensions={},position={},color="#78875b",segments=24}={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!MODELING_PRIMITIVES.includes(primitive))throw new TypeError("Unsupported primitive.");
 const objectId=id||"mesh-"+(scene.revision+1);if(scene.objects.some(o=>o.id===objectId))throw new Error("Duplicate object identifier.");
 const mesh=makeMesh(primitive,{...dimensions,segments});
 const transform={x:position.x??0,y:position.y??0,z:position.z??0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1};
 if(![transform.x,transform.y,transform.z].every(finite)||!/^#[0-9a-f]{6}$/i.test(color))throw new TypeError("Position and material color must be valid.");
 const object={id:objectId,name:name||objectId||({box:"مكعب / صندوق",sphere:"كرة",cylinder:"أسطوانة"}[primitive]),primitive,vertices:mesh.vertices,faces:mesh.faces,baseMesh:clone(mesh),modifierStack:[],transform,material:{color,roughness:.55,metalness:0}};
 const next=clone(scene);next.objects.push(object);next.revision++;return next;
}
export function updateModelingObject(scene,id,patch={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const next=clone(scene),object=next.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 if(patch.name!==undefined){if(typeof patch.name!=="string"||!patch.name.trim())throw new TypeError("Object name is required.");object.name=patch.name.trim();}
 if(patch.color!==undefined){if(!/^#[0-9a-f]{6}$/i.test(patch.color))throw new TypeError("Material color must be a six-digit hex value.");object.material.color=patch.color;}
 if(patch.roughness!==undefined){if(!finite(patch.roughness)||patch.roughness<0||patch.roughness>1)throw new RangeError("Roughness must be between zero and one.");object.material.roughness=patch.roughness;}
 next.revision++;return next;
}
export function transformModelingObject(scene,id,delta={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const keys=["x","y","z","rx","ry","rz","sx","sy","sz"];if(keys.some(k=>delta[k]!==undefined&&!finite(delta[k])))throw new TypeError("Transform values must be finite.");
 const next=clone(scene),object=next.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 for(const key of keys)if(delta[key]!==undefined)object.transform[key]=key[0]==="s"?delta[key]:object.transform[key]+delta[key];
 if(["sx","sy","sz"].some(k=>object.transform[k]<=0))throw new RangeError("Scale factors must remain positive.");
 next.revision++;return next;
}
export function getModelingWorldVertices(object){
 if(!object)throw new TypeError("A mesh object is required.");const t=object.transform;
 return object.vertices.map(point=>{let x=point.x*t.sx,y=point.y*t.sy,z=point.z*t.sz;let c=Math.cos(t.rx*Math.PI/180),s=Math.sin(t.rx*Math.PI/180);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(t.ry*Math.PI/180);s=Math.sin(t.ry*Math.PI/180);[x,z]=[x*c+z*s,-x*s+z*c];c=Math.cos(t.rz*Math.PI/180);s=Math.sin(t.rz*Math.PI/180);[x,y]=[x*c-y*s,x*s+y*c];return{x:x+t.x,y:y+t.y,z:z+t.z};});
}
export function calculateModelingMetrics(object){
 const vertices=getModelingWorldVertices(object);let area=0,volume=0;
 for(const face of object.faces){const a=vertices[face[0]];for(let i=1;i<face.length-1;i++){const b=vertices[face[i]],c=vertices[face[i+1]],u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-a.x,c.y-a.y,c.z-a.z];area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;volume+=(a.x*(b.y*c.z-b.z*c.y)+a.y*(b.z*c.x-b.x*c.z)+a.z*(b.x*c.y-b.y*c.x))/6;}}
 return {surfaceArea:area,volume:Math.abs(volume),vertexCount:vertices.length,faceCount:object.faces.length,bounds:["x","y","z"].map(axis=>({min:Math.min(...vertices.map(p=>p[axis])),max:Math.max(...vertices.map(p=>p[axis]))}))};
}

export const MODELING_MODIFIERS=Object.freeze(["taper","twist","subdivide"]);
function evaluateModifierMesh(mesh,modifier){
 const vertices=clone(mesh.vertices),faces=clone(mesh.faces);
 if(modifier.type==="taper"){
  const amount=modifier.amount??0;if(!finite(amount)||amount<-.8||amount>.8)throw new RangeError("Taper amount must be between -0.8 and 0.8.");
  const min=Math.min(...vertices.map(p=>p.z)),max=Math.max(...vertices.map(p=>p.z)),span=Math.max(1e-9,max-min);
  vertices.forEach(p=>{const factor=1+amount*((p.z-min)/span);if(factor<=.05)throw new RangeError("Taper would collapse the mesh.");p.x*=factor;p.y*=factor;});
 }else if(modifier.type==="twist"){
  const amount=modifier.amount??0;if(!finite(amount)||Math.abs(amount)>720)throw new RangeError("Twist angle must be within ±720 degrees.");
  const min=Math.min(...vertices.map(p=>p.z)),max=Math.max(...vertices.map(p=>p.z)),span=Math.max(1e-9,max-min);
  vertices.forEach(p=>{const a=amount*Math.PI/180*((p.z-min)/span),c=Math.cos(a),s=Math.sin(a),x=p.x,y=p.y;p.x=x*c-y*s;p.y=x*s+y*c;});
 }else if(modifier.type==="subdivide"){
  const nextVertices=vertices.slice(),nextFaces=[];
  faces.forEach(face=>{const center=face.reduce((p,index)=>({x:p.x+vertices[index].x/face.length,y:p.y+vertices[index].y/face.length,z:p.z+vertices[index].z/face.length}),{x:0,y:0,z:0});const centerIndex=nextVertices.push(center)-1;for(let i=0;i<face.length;i++)nextFaces.push([face[i],face[(i+1)%face.length],centerIndex]);});
  return {vertices:nextVertices,faces:nextFaces};
 }else throw new TypeError("Unsupported modifier.");
 return {vertices,faces};
}
export function applyModelingModifier(scene,id,modifier={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!MODELING_MODIFIERS.includes(modifier.type))throw new TypeError("Unsupported modifier.");
 const next=clone(scene),object=next.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 if(!object.baseMesh){object.baseMesh={vertices:clone(object.vertices),faces:clone(object.faces)};object.modifierStack=[];}
 const entry={type:modifier.type,amount:modifier.amount??0};if(!finite(entry.amount))throw new TypeError("Modifier amount must be finite.");
 const stack=[...object.modifierStack,entry];let mesh=clone(object.baseMesh);for(const item of stack)mesh=evaluateModifierMesh(mesh,item);
 if(mesh.vertices.length>20000||mesh.faces.length>40000)throw new RangeError("Modifier result exceeds the safe mesh complexity limit.");
 object.vertices=mesh.vertices;object.faces=mesh.faces;object.modifierStack=stack;next.revision++;
 const check=validateModelingScene(next);if(!check.valid)throw new TypeError(check.errors.join(" "));return next;
}
export function resetModelingModifiers(scene,id){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const next=clone(scene),object=next.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 if(object.baseMesh){object.vertices=clone(object.baseMesh.vertices);object.faces=clone(object.baseMesh.faces);}
 object.modifierStack=[];next.revision++;return next;
}


export function updateModelingMaterial(scene,id,patch={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const next=clone(scene),object=next.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 const roughness=patch.roughness??object.material.roughness??.55,metalness=patch.metalness??object.material.metalness??0;
 if(!finite(roughness)||roughness<0||roughness>1||!finite(metalness)||metalness<0||metalness>1)throw new RangeError("Roughness and metalness must be between zero and one.");
 if(patch.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(patch.color))throw new TypeError("Invalid material color.");
 object.material={...object.material,...patch,roughness,metalness};next.revision++;return next;
}
export function updateModelingLighting(scene,light={}){
 const next=clone(scene),value={id:light.id||"key-light",type:light.type||"directional",intensity:light.intensity??1,color:light.color||"#fff2d6",x:light.x??-1,y:light.y??-1,z:light.z??2};
 if(!["directional","ambient"].includes(value.type)||![value.intensity,value.x,value.y,value.z].every(finite)||value.intensity<0||value.intensity>5||![value.color].every(c=>/^#[0-9a-f]{6}$/i.test(c)))throw new TypeError("Invalid lighting configuration.");
 next.lighting=value;next.revision++;return next;
}
export function updateModelingCamera(scene,camera={}){
 const current=scene.camera||{projection:"orthographic",x:6,y:-8,z:6,zoom:1};
 const nextCamera={...current,...camera};
 if(!["orthographic","perspective"].includes(nextCamera.projection)||![nextCamera.x,nextCamera.y,nextCamera.z,nextCamera.zoom].every(finite)||nextCamera.zoom<.1||nextCamera.zoom>10)throw new TypeError("Invalid camera configuration.");
 const next=clone(scene);next.camera=nextCamera;next.revision++;return next;
}
export function setModelingKeyframe(scene,id,frame,transform){
 if(!Number.isInteger(frame)||frame<0||frame>100000)throw new RangeError("Frame must be a non-negative integer.");
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const object=scene.objects.find(o=>o.id===id);if(!object)throw new Error("Object not found.");
 const keys=["x","y","z","rx","ry","rz","sx","sy","sz"],value={};for(const key of keys){value[key]=transform?.[key]??object.transform[key];if(!finite(value[key])||(key[0]==="s"&&value[key]<=0))throw new TypeError("Invalid keyframe transform.");}
 const next=clone(scene),target=next.objects.find(o=>o.id===id);target.keyframes=target.keyframes||[];target.keyframes=target.keyframes.filter(k=>k.frame!==frame);target.keyframes.push({frame,transform:value});target.keyframes.sort((a,b)=>a.frame-b.frame);next.revision++;return next;
}
export function evaluateModelingTimeline(scene,frame){
 if(!finite(frame)||frame<0)throw new RangeError("Timeline frame must be non-negative.");
 const next=clone(scene);next.objects=next.objects.map(object=>{const keys=(object.keyframes||[]).slice().sort((a,b)=>a.frame-b.frame);if(!keys.length)return object;let a=keys[0],b=keys[keys.length-1];if(frame<=a.frame)b=a;else if(frame>=b.frame)a=b;else{for(let i=0;i<keys.length-1;i++)if(frame>=keys[i].frame&&frame<=keys[i+1].frame){a=keys[i];b=keys[i+1];break;}}const span=b.frame-a.frame,t=span?Math.max(0,Math.min(1,(frame-a.frame)/span)):0;const transform={};for(const key of ["x","y","z","rx","ry","rz","sx","sy","sz"])transform[key]=a.transform[key]+(b.transform[key]-a.transform[key])*t;return {...object,transform};});next.currentFrame=frame;return next;
}
export function importModelingObj(source,{name="Imported OBJ",id="imported-obj",color="#78875b"}={}){
 if(typeof source!=="string"||source.length>20_000_000)throw new TypeError("OBJ source must be text under 20 MB.");
 const vertices=[],faces=[];for(const raw of source.split(/\r?\n/)){const line=raw.trim();if(line.startsWith("v ")){const p=line.split(/\s+/).slice(1,4).map(Number);if(p.length!==3||!p.every(finite))throw new TypeError("Invalid OBJ vertex.");vertices.push({x:p[0],y:p[1],z:p[2]});}else if(line.startsWith("f ")){const refs=line.split(/\s+/).slice(1).map(token=>{const n=Number(token.split("/")[0]);if(!Number.isInteger(n)||n===0)throw new TypeError("Invalid OBJ face index.");return n>0?n-1:vertices.length+n;});if(refs.length<3||refs.some(i=>i<0||i>=vertices.length))throw new TypeError("OBJ face references an invalid vertex.");faces.push(refs);}}
 if(vertices.length<4||!faces.length)throw new TypeError("OBJ must contain at least four vertices and one face.");
 const scene=createModelingScene({id:"lova-import-"+Date.now(),name:"Imported OBJ"}),object={id,name,primitive:"box",vertices,faces,baseMesh:{vertices:clone(vertices),faces:clone(faces)},modifierStack:[],transform:{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1},material:{color,roughness:.55,metalness:0}};
 scene.objects.push(object);scene.revision++;const result=validateModelingScene(scene);if(!result.valid)throw new TypeError(result.errors.join(" "));return scene;
}
function shadeModelingFace(object,face,vertices,light){
 const a=vertices[face[0]],b=vertices[face[1]],c=vertices[face[2]],u={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z},v={x:c.x-a.x,y:c.y-a.y,z:c.z-a.z},n={x:u.y*v.z-u.z*v.y,y:u.z*v.x-u.x*v.z,z:u.x*v.y-u.y*v.x},len=Math.hypot(n.x,n.y,n.z)||1;
 const l=light?.type==="ambient"?0:Math.max(0,(n.x*(light?.x??-1)+n.y*(light?.y??-1)+n.z*(light?.z??2))/(len*(Math.hypot(light?.x??-1,light?.y??-1,light?.z??2)||1)));
 const base=light?.type==="ambient"?.25+(light?.intensity??1)*.15:.25+(light?.intensity??1)*.65*l;\n return Math.max(.18,Math.min(1,base*(1-(object.material?.metalness??0)*.12)));
}
export function renderModelingSceneSvg(scene,{width=1200,height=800,frame=scene.currentFrame??0}={}){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<200||height<150||width>4000||height>4000)throw new RangeError("Render dimensions must be 200–4000 pixels.");
 const evaluated=evaluateModelingTimeline(scene,frame),camera=evaluated.camera||{projection:"orthographic",x:6,y:-8,z:6,zoom:1};
 const forward={x:-camera.x,y:-camera.y,z:-camera.z},fl=Math.hypot(forward.x,forward.y,forward.z)||1;forward.x/=fl;forward.y/=fl;forward.z/=fl;
 const right={x:-forward.y,y:forward.x,z:0},rl=Math.hypot(right.x,right.y)||1;right.x/=rl;right.y/=rl;
 const up={x:forward.y*right.z-forward.z*right.y,y:forward.z*right.x-forward.x*right.z,z:forward.x*right.y-forward.y*right.x};
 const all=evaluated.objects.flatMap(o=>getModelingWorldVertices(o));if(!all.length)return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'"></svg>';
 const project=p=>{const depth=p.x*forward.x+p.y*forward.y+p.z*forward.z;const perspective=camera.projection==="perspective"?(Math.hypot(camera.x,camera.y,camera.z)/Math.max(.1,Math.hypot(camera.x,camera.y,camera.z)+depth)):1;return{x:(p.x*right.x+p.y*right.y+p.z*right.z)*perspective,y:-(p.x*up.x+p.y*up.y+p.z*up.z)*perspective};},points=all.map(project),minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y)),scale=Math.min(width*.78/Math.max(.001,maxX-minX),height*.78/Math.max(.001,maxY-minY))*(camera.zoom||1),ox=width/2-(minX+maxX)*scale/2,oy=height/2-(minY+maxY)*scale/2;
 const light=evaluated.lighting||{type:"directional",intensity:1,x:-1,y:-1,z:2};const faces=[];
 evaluated.objects.forEach(object=>{const verts=getModelingWorldVertices(object);object.faces.forEach(face=>{const center=face.reduce((p,i)=>({x:p.x+verts[i].x/face.length,y:p.y+verts[i].y/face.length,z:p.z+verts[i].z/face.length}),{x:0,y:0,z:0});faces.push({object,face,verts,depth:center.x*forward.x+center.y*forward.y+center.z*forward.z,shade:shadeModelingFace(object,face,verts,light)});});});
 faces.sort((a,b)=>a.depth-b.depth);const body=faces.map(item=>{const hex=item.object.material.color,channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),lightChannels=[1,3,5].map(i=>parseInt((light.color||"#ffffff").slice(i,i+2),16)),factor=item.shade,fill="#"+channels.map((c,i)=>Math.round(c*factor*(.85+.15*lightChannels[i]/255)).toString(16).padStart(2,"0")).join("");const polygon=item.face.map(i=>{const p=project(item.verts[i]);return (ox+p.x*scale).toFixed(2)+","+(oy+p.y*scale).toFixed(2)}).join(" ");return '<polygon points="'+polygon+'" fill="'+fill+'" stroke="#46533b" stroke-width="1"/>';}).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><rect width="100%" height="100%" fill="#f4f0e4"/>'+body+'</svg>';
}

export function exportModelingObj(scene){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 let output="# LOVA 3D scene OBJ\n";let offset=1;
 for(const object of scene.objects){const vertices=getModelingWorldVertices(object);output+="o "+object.name.replace(/[\r\n]/g," ")+"\n";for(const p of vertices)output+="v "+p.x+" "+p.y+" "+p.z+"\n";output+="usemtl "+object.material.color.slice(1)+"\n";for(const face of object.faces)output+="f "+face.map(i=>i+offset).join(" ")+"\n";offset+=vertices.length;}
 return output;
}
