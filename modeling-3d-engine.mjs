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

export function exportModelingObj(scene){
 const valid=validateModelingScene(scene);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 let output="# LOVA 3D scene OBJ\n";let offset=1;
 for(const object of scene.objects){const vertices=getModelingWorldVertices(object);output+="o "+object.name.replace(/[\r\n]/g," ")+"\n";for(const p of vertices)output+="v "+p.x+" "+p.y+" "+p.z+"\n";output+="usemtl "+object.material.color.slice(1)+"\n";for(const face of object.faces)output+="f "+face.map(i=>i+offset).join(" ")+"\n";offset+=vertices.length;}
 return output;
}
