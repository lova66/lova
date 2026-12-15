export const RHINO_SCHEMA="lova.rhino-grasshopper.v1";
const clone=value=>JSON.parse(JSON.stringify(value));
const finite=value=>Number.isFinite(Number(value));
const point=(x,y,z=0)=>({x:Number(x),y:Number(y),z:Number(z)});
function assertPoint(p){if(!p||![p.x,p.y,p.z].every(finite))throw new TypeError("Invalid 3D point.");}
export function createRhinoModel({id="lova-rhino",name="Rhino + Grasshopper"}={}){return{id,name,schema:RHINO_SCHEMA,revision:0,units:"m",objects:[],graph:{nodes:[],outputs:[]},camera:{view:"isometric",zoom:1}}}
export function validateRhinoModel(model){
 const errors=[];if(!model||model.schema!==RHINO_SCHEMA)errors.push("Invalid Rhino model schema.");
 if(!Array.isArray(model?.objects)||!Array.isArray(model?.graph?.nodes))errors.push("Model collections are missing.");
 const ids=new Set();for(const o of model?.objects||[]){if(!o.id||ids.has(o.id))errors.push("Object ids must be unique.");ids.add(o.id);if(!Array.isArray(o.vertices)||!Array.isArray(o.faces))errors.push("Object mesh is invalid.");else{for(const p of o.vertices)try{assertPoint(p)}catch{errors.push("Object has invalid vertex coordinates.");break}for(const f of o.faces)if(!Array.isArray(f)||f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=o.vertices.length)){errors.push("Object has invalid face indices.");break}}}
 const nodeIds=new Set();for(const n of model?.graph?.nodes||[]){if(!n.id||nodeIds.has(n.id))errors.push("Graph node ids must be unique.");nodeIds.add(n.id);if(!["number","range","add","multiply","point","box","linearArray"].includes(n.op))errors.push("Unknown Grasshopper node operation.");}
 return{valid:errors.length===0,errors};
}
function boxGeometry(id,name,width,depth,height,origin={x:0,y:0,z:0}){
 if(![width,depth,height].every(v=>finite(v)&&Number(v)>0))throw new RangeError("Box dimensions must be positive numbers.");
 assertPoint({...origin,z:origin.z??0});const x=Number(origin.x),y=Number(origin.y),z=Number(origin.z||0),w=Number(width),d=Number(depth),h=Number(height);
 return{id,name,kind:"mesh",vertices:[point(x,y,z),point(x+w,y,z),point(x+w,y+d,z),point(x,y+d,z),point(x,y,z+h),point(x+w,y,z+h),point(x+w,y+d,z+h),point(x,y+d,z+h)],faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],color:"#b9ad8c"};
}
export function addRhinoBox(model,{id,name="Box",width=4,depth=3,height=2.8,origin={x:0,y:0,z:0}}={}){const next=clone(model);if(next.objects.some(o=>o.id===id))throw new Error("Duplicate Rhino object id.");next.objects.push(boxGeometry(id,name,width,depth,height,origin));next.revision++;return next}
export function addRhinoPolyline(model,{id,name="Curve",points=[]}={}){if(!id||points.length<2)throw new TypeError("A polyline needs an id and at least two points.");points.forEach(assertPoint);const next=clone(model);if(next.objects.some(o=>o.id===id))throw new Error("Duplicate Rhino object id.");next.objects.push({id,name,kind:"curve",vertices:clone(points),faces:[],closed:false,color:"#d97736"});next.revision++;return next}
export function extrudeRhinoCurve(model,id,height){if(!finite(height)||Number(height)===0)throw new RangeError("Extrusion height must be non-zero.");const next=clone(model),curve=next.objects.find(o=>o.id===id&&o.kind==="curve");if(!curve||curve.vertices.length<3)throw new Error("Select a closed planar curve with at least three points.");const base=curve.vertices;if(base.some(p=>Math.abs(p.z-base[0].z)>1e-8))throw new Error("Only planar curves can be extruded.");const top=base.map(p=>point(p.x,p.y,p.z+Number(height))),vertices=[...clone(base),...top],n=base.length,faces=[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i)];for(let i=0;i<n;i++)faces.push([i,(i+1)%n,(i+1)%n+n,i+n]);next.objects.push({id:id+"-extrusion",name:curve.name+" Extrusion",kind:"mesh",vertices,faces,color:curve.color});next.revision++;return next}
export function translateRhinoObject(model,id,delta){assertPoint({x:delta.x,y:delta.y,z:delta.z??0});const next=clone(model),o=next.objects.find(v=>v.id===id);if(!o)throw new Error("Rhino object not found.");o.vertices=o.vertices.map(p=>point(p.x+Number(delta.x),p.y+Number(delta.y),p.z+Number(delta.z||0)));next.revision++;return next}
export function addGrasshopperNode(model,node){const next=clone(model);if(!node?.id||next.graph.nodes.some(n=>n.id===node.id))throw new Error("Grasshopper node id must be unique.");next.graph.nodes.push(clone(node));next.revision++;return next}
export function updateGrasshopperNode(model,id,patch){const next=clone(model),n=next.graph.nodes.find(v=>v.id===id);if(!n)throw new Error("Grasshopper node not found.");Object.assign(n,clone(patch));next.revision++;return next}
export function evaluateGrasshopperGraph(model){
 if(!validateRhinoModel(model).valid)throw new Error("Cannot solve an invalid Rhino model.");
 const nodes=new Map(model.graph.nodes.map(n=>[n.id,n])),cache=new Map(),visiting=new Set();
 const solve=id=>{if(cache.has(id))return cache.get(id);const n=nodes.get(id);if(!n)throw new Error("Grasshopper input node not found: "+id);if(visiting.has(id))throw new Error("Grasshopper graph contains a cycle.");visiting.add(id);const input=key=>n.inputs?.[key]?solve(n.inputs[key]):undefined;let value;
 switch(n.op){
 case"number":if(!finite(n.params?.value))throw new TypeError("Number node needs a finite value.");value=Number(n.params.value);break;
 case"range":{const start=Number(n.params?.start??0),step=Number(n.params?.step??1),count=Number(n.params?.count??5);if(![start,step,count].every(finite)||!Number.isInteger(count)||count<1||count>1000)throw new RangeError("Range count must be between 1 and 1000.");value=Array.from({length:count},(_,i)=>start+i*step);break}
 case"add":case"multiply":{const a=input("a"),b=input("b");if(!finite(a)||!finite(b))throw new TypeError("Math nodes require scalar inputs.");value=n.op==="add"?Number(a)+Number(b):Number(a)*Number(b);break}
 case"point":value=point(n.params?.x??0,n.params?.y??0,n.params?.z??0);assertPoint(value);break;
 case"box":value=boxGeometry(n.id,n.params?.name||n.id,n.params?.width??1,n.params?.depth??1,n.params?.height??1,n.params?.origin||{x:0,y:0,z:0});break;
 case"linearArray":{const source=input("geometry"),count=Number(n.params?.count??3),spacing=Number(n.params?.spacing??2);if(!source||!Array.isArray(source.vertices)||!Number.isInteger(count)||count<1||count>500||!finite(spacing))throw new TypeError("Array node requires geometry, 1–500 copies and finite spacing.");value=Array.from({length:count},(_,i)=>({...clone(source),id:source.id+"-copy-"+(i+1),name:source.name+" "+(i+1),vertices:source.vertices.map(p=>point(p.x+i*spacing,p.y,p.z))}));break}
 }
 visiting.delete(id);cache.set(id,value);return value};
 const results={};for(const n of model.graph.nodes)results[n.id]=solve(n.id);return results;
}
export function solveGrasshopperToRhino(model){const results=evaluateGrasshopperGraph(model),next=clone(model),generated=[],referenced=new Set();for(const n of model.graph.nodes)for(const id of Object.values(n.inputs||{}))if(id)referenced.add(id);const sinks=model.graph.nodes.filter(n=>!referenced.has(n.id));for(const n of sinks){const value=results[n.id];if(Array.isArray(value)&&value.length&&value[0]?.vertices)generated.push(...value);else if(value?.vertices)generated.push(value)}const generatedIds=new Set(generated.map(o=>o.id));next.objects=next.objects.filter(o=>!o.generatedByGraph);for(const o of generated){if(next.objects.some(existing=>existing.id===o.id))continue;next.objects.push({...clone(o),generatedByGraph:true})}next.graph.outputs=[...generatedIds];next.revision++;return{model:next,results,generatedCount:generated.length}}
export function exportRhinoObj(model){if(!validateRhinoModel(model).valid)throw new Error("Cannot export an invalid Rhino model.");let offset=0,lines=["# LOVA Rhino + Grasshopper OBJ"];for(const o of model.objects){if(o.kind!=="mesh")continue;lines.push("o "+o.name.replace(/\s+/g,"_"));for(const p of o.vertices)lines.push("v "+p.x+" "+p.y+" "+p.z);for(const f of o.faces)lines.push("f "+f.map(i=>i+1+offset).join(" "));offset+=o.vertices.length}return lines.join("\n")+"\n"}
export function exportRhinoModel(model){if(!validateRhinoModel(model).valid)throw new Error("Cannot export an invalid Rhino model.");return JSON.stringify(model,null,2)}
export function renderRhinoSvg(model,{scale=38}={}){
 if(!validateRhinoModel(model).valid)throw new Error("Cannot render an invalid Rhino model.");
 const all=model.objects.flatMap(o=>o.vertices);if(!all.length)return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" role="img" aria-label="Rhino isometric viewport"><rect width="100%" height="100%" fill="#f5f0e4"/><text x="320" y="210" text-anchor="middle" fill="#66704d">أنشئ مجسمًا لبدء النمذجة</text></svg>';
 const project=p=>({x:(p.x-p.y)*.8660254,y:(p.x+p.y)*.5-p.z});
 const projected=all.map(project),minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x)),minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y)),pad=42,w=Math.max(240,(maxX-minX)*scale+pad*2),h=Math.max(220,(maxY-minY)*scale+pad*2);
 const screen=p=>({x:(project(p).x-minX)*scale+pad,y:h-pad-(project(p).y-minY)*scale});
 const faces=[];
 for(const o of model.objects){if(o.kind==="curve"){const pts=o.vertices.map(screen);faces.push({depth:Math.max(...o.vertices.map(p=>project(p).y)),svg:'<polyline points="'+pts.map(p=>p.x+","+p.y).join(" ")+'" fill="none" stroke="'+o.color+'" stroke-width="2.5"/>'});continue}
 for(const f of o.faces){const pts=f.map(i=>screen(o.vertices[i])),depth=f.reduce((n,i)=>n+project(o.vertices[i]).y,0)/f.length;faces.push({depth,svg:'<polygon points="'+pts.map(p=>p.x+","+p.y).join(" ")+'" fill="'+(o.color||"#b9ad8c")+'" fill-opacity=".72" stroke="#4d5b36" stroke-width="1.2"/>'})}}
 faces.sort((a,b)=>a.depth-b.depth);const grid=[];for(let i=0;i<9;i++){const t=i*40;grid.push('<path d="M '+(pad+t)+' '+(h-pad)+' l 160 -92 M '+pad+' '+(h-pad-t)+' l 160 92" stroke="#d9d2c2" stroke-width=".6" opacity=".55"/>')}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Rhino isometric viewport"><rect width="100%" height="100%" fill="#f5f0e4"/>'+grid.join("")+faces.map(f=>f.svg).join("")+'</svg>';
}
export function addRhinoCylinder(model,{id,name="Cylinder",radius=1,height=2,segments=24,origin={x:0,y:0,z:0}}={}){
 if(!finite(radius)||Number(radius)<=0||!finite(height)||Number(height)<=0||!Number.isInteger(segments)||segments<3||segments>256)throw new RangeError("Cylinder requires positive radius/height and 3–256 segments.");
 assertPoint({...origin,z:origin.z??0});const n=segments,x=Number(origin.x),y=Number(origin.y),z=Number(origin.z||0),r=Number(radius),h=Number(height),vertices=[];
 for(let level=0;level<2;level++)for(let i=0;i<n;i++){const a=2*Math.PI*i/n;vertices.push(point(x+r*Math.cos(a),y+r*Math.sin(a),z+level*h))}
 const faces=[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i)];for(let i=0;i<n;i++)faces.push([i,(i+1)%n,(i+1)%n+n,i+n]);
 const next=clone(model);if(next.objects.some(o=>o.id===id))throw new Error("Duplicate Rhino object id.");next.objects.push({id,name,kind:"mesh",vertices,faces,color:"#b9ad8c"});next.revision++;return next;
}
export function scaleRhinoObject(model,id,factor){
 if(!finite(factor)||Number(factor)<=0)throw new RangeError("Scale factor must be positive.");
 const next=clone(model),o=next.objects.find(v=>v.id===id);if(!o)throw new Error("Rhino object not found.");
 const c=o.vertices.reduce((a,p)=>({x:a.x+p.x/o.vertices.length,y:a.y+p.y/o.vertices.length,z:a.z+p.z/o.vertices.length}),{x:0,y:0,z:0});
 o.vertices=o.vertices.map(p=>point(c.x+(p.x-c.x)*Number(factor),c.y+(p.y-c.y)*Number(factor),c.z+(p.z-c.z)*Number(factor)));next.revision++;return next;
}
export function rotateRhinoObject(model,id,{x=0,y=0,z=0}={}){
 if(![x,y,z].every(finite))throw new TypeError("Rotation angles must be finite.");
 const next=clone(model),o=next.objects.find(v=>v.id===id);if(!o)throw new Error("Rhino object not found.");
 const c=o.vertices.reduce((a,p)=>({x:a.x+p.x/o.vertices.length,y:a.y+p.y/o.vertices.length,z:a.z+p.z/o.vertices.length}),{x:0,y:0,z:0}),rx=Number(x)*Math.PI/180,ry=Number(y)*Math.PI/180,rz=Number(z)*Math.PI/180;
 o.vertices=o.vertices.map(p=>{let X=p.x-c.x,Y=p.y-c.y,Z=p.z-c.z;let q=Y*Math.cos(rx)-Z*Math.sin(rx);Z=Y*Math.sin(rx)+Z*Math.cos(rx);Y=q;q=X*Math.cos(ry)+Z*Math.sin(ry);Z=-X*Math.sin(ry)+Z*Math.cos(ry);X=q;q=X*Math.cos(rz)-Y*Math.sin(rz);Y=X*Math.sin(rz)+Y*Math.cos(rz);X=q;return point(c.x+X,c.y+Y,c.z+Z)});next.revision++;return next;
}
export function duplicateRhinoObject(model,id,{newId,offset={x:0,y:0,z:0}}={}){
 assertPoint({x:offset.x??0,y:offset.y??0,z:offset.z??0});const next=clone(model),o=next.objects.find(v=>v.id===id);if(!o)throw new Error("Rhino object not found.");if(!newId||next.objects.some(v=>v.id===newId))throw new Error("Duplicate requires a new unique id.");
 next.objects.push({...clone(o),id:newId,name:o.name+" Copy",generatedByGraph:false,vertices:o.vertices.map(p=>point(p.x+Number(offset.x||0),p.y+Number(offset.y||0),p.z+Number(offset.z||0)))});next.revision++;return next;
}
export function removeRhinoObject(model,id){const next=clone(model),before=next.objects.length;next.objects=next.objects.filter(o=>o.id!==id);if(next.objects.length===before)throw new Error("Rhino object not found.");next.revision++;return next}
export function setRhinoObjectColor(model,id,color){if(typeof color!=="string"||!/^#[0-9a-f]{6}$/i.test(color))throw new TypeError("Color must be a six-digit hex value.");const next=clone(model),o=next.objects.find(v=>v.id===id);if(!o)throw new Error("Rhino object not found.");o.color=color;next.revision++;return next}
export function measureRhinoDistance(a,b){assertPoint(a);assertPoint(b);return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}
export function getRhinoModelMetrics(model){if(!validateRhinoModel(model).valid)throw new Error("Cannot measure an invalid Rhino model.");const vertices=model.objects.flatMap(o=>o.vertices);if(!vertices.length)return{objects:0,vertices:0,faces:0,bounds:null};const axis=k=>({min:Math.min(...vertices.map(p=>p[k])),max:Math.max(...vertices.map(p=>p[k]))});return{objects:model.objects.length,vertices:vertices.length,faces:model.objects.reduce((n,o)=>n+o.faces.length,0),bounds:{x:axis("x"),y:axis("y"),z:axis("z")}}}
export function importRhinoObj(model,text,{maxBytes=20*1024*1024}={}){
 if(typeof text!=="string"||new TextEncoder().encode(text).byteLength>maxBytes)throw new RangeError("OBJ input must be text no larger than 20 MB.");
 const vertices=[],groups=[];let current={name:"Imported Object",faces:[]};const finish=()=>{if(current.faces.length)groups.push(current);current={name:"Imported Object "+(groups.length+1),faces:[]}};
 for(const raw of text.split(/\r?\n/)){const line=raw.trim();if(!line||line.startsWith("#"))continue;const parts=line.split(/\s+/);if(parts[0]==="v"){const p=parts.slice(1,4).map(Number);if(p.length!==3||!p.every(Number.isFinite))throw new TypeError("OBJ contains an invalid vertex.");vertices.push(point(...p))}else if(parts[0]==="o"||parts[0]==="g"){if(current.faces.length)finish();current.name=parts.slice(1).join(" ")||current.name}else if(parts[0]==="f"){if(parts.length<4)throw new TypeError("OBJ face requires at least three vertices.");const face=parts.slice(1).map(token=>{const rawIndex=Number(token.split("/")[0]);if(!Number.isInteger(rawIndex)||rawIndex===0)throw new TypeError("OBJ face index is invalid.");const index=rawIndex>0?rawIndex-1:vertices.length+rawIndex;if(index<0||index>=vertices.length)throw new RangeError("OBJ face index is out of range.");return index});current.faces.push(face)}}
 if(current.faces.length)groups.push(current);if(!groups.length)throw new TypeError("OBJ contains no faces.");
 const next=clone(model);for(let gi=0;gi<groups.length;gi++){const g=groups[gi],used=[...new Set(g.faces.flat())],remap=new Map(used.map((v,i)=>[v,i]));const id="obj-import-"+(next.revision+1)+"-"+(gi+1);if(next.objects.some(o=>o.id===id))throw new Error("Imported object id collision.");next.objects.push({id,name:g.name,kind:"mesh",vertices:used.map(i=>vertices[i]),faces:g.faces.map(f=>f.map(i=>remap.get(i))),color:"#b9ad8c",imported:true})}next.revision++;return next;
}
export function exportRhinoStl(model,{name="LOVA Rhino model"}={}){
 if(!validateRhinoModel(model).valid)throw new Error("Cannot export an invalid Rhino model.");const triangles=[];
 const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z}),cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x}),norm=v=>{const l=Math.hypot(v.x,v.y,v.z);return l?{x:v.x/l,y:v.y/l,z:v.z/l}:{x:0,y:0,z:0}};
 for(const o of model.objects)for(const face of o.faces)for(let i=1;i<face.length-1;i++){const a=o.vertices[face[0]],b=o.vertices[face[i]],c=o.vertices[face[i+1]],n=norm(cross(sub(b,a),sub(c,a)));triangles.push({a,b,c,n})}
 if(!triangles.length)throw new Error("No mesh faces are available for STL export.");
 const lines=["solid "+String(name).replace(/[^a-z0-9_-]/gi,"_")];for(const t of triangles){lines.push(" facet normal "+t.n.x+" "+t.n.y+" "+t.n.z,"  outer loop","   vertex "+t.a.x+" "+t.a.y+" "+t.a.z,"   vertex "+t.b.x+" "+t.b.y+" "+t.b.z,"   vertex "+t.c.x+" "+t.c.y+" "+t.c.z,"  endloop"," endfacet")}lines.push("endsolid");return lines.join("\n")+"\n";
}


export function addRhinoSphere(model,{id,name="Sphere",radius=1,segments=24,rings=12,origin={x:0,y:0,z:0}}={}){
 if(!finite(radius)||Number(radius)<=0||!Number.isInteger(segments)||segments<6||segments>128||!Number.isInteger(rings)||rings<3||rings>128)throw new RangeError("Sphere requires positive radius, 6–128 segments and 3–128 rings.");
 assertPoint({...origin,z:origin.z??0});const vertices=[],faces=[],cx=Number(origin.x),cy=Number(origin.y),cz=Number(origin.z||0),r=Number(radius);
 vertices.push(point(cx,cy,cz+r));
 for(let j=1;j<rings;j++){const phi=Math.PI*j/rings;for(let i=0;i<segments;i++){const theta=2*Math.PI*i/segments;vertices.push(point(cx+r*Math.sin(phi)*Math.cos(theta),cy+r*Math.sin(phi)*Math.sin(theta),cz+r*Math.cos(phi)))}}
 const bottom=vertices.length;vertices.push(point(cx,cy,cz-r));
 for(let i=0;i<segments;i++)faces.push([0,1+i,1+(i+1)%segments]);
 for(let j=0;j<rings-2;j++)for(let i=0;i<segments;i++){const a=1+j*segments+i,b=1+j*segments+(i+1)%segments,c=b+segments,d=a+segments;faces.push([a,d,c,b])}
 const last=1+(rings-2)*segments;for(let i=0;i<segments;i++)faces.push([last+i,bottom,last+(i+1)%segments]);
 const next=clone(model);if(next.objects.some(o=>o.id===id))throw new Error("Duplicate Rhino object id.");next.objects.push({id,name,kind:"mesh",vertices,faces,color:"#b9ad8c"});next.revision++;return next;
}
