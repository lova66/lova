const finite=Number.isFinite;
const clone=value=>structuredClone(value);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function triangleArea(a,b,c){const u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-a.x,c.y-a.y,c.z-a.z];return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}
function polygonArea(vertices,face){let area=0;for(let i=1;i<face.length-1;i++)area+=triangleArea(vertices[face[0]],vertices[face[i]],vertices[face[i+1]]);return area;}
export function createArchitectureSolid(element,baseElevation=0){
 if(!element||!["wall","column","slab","beam","stair","door","window","room"].includes(element.type))throw new TypeError("A supported architecture element is required.");
 const {x,y,width, height:depth,rotation=0}=element,z=element.properties?.zHeight??1;
 if(![x,y,width,depth,rotation,z,baseElevation].every(finite)||width<=0||depth<=0||z<=0)throw new RangeError("Solid dimensions and elevation must be finite and positive.");
 const cx=x+width/2,cy=y+depth/2,a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const xy=(px,py)=>({x:cx+(px-cx)*c-(py-cy)*s,y:cy+(px-cx)*s+(py-cy)*c});
 const corners=[[x,y],[x+width,y],[x+width,y+depth],[x,y+depth]].map(([px,py])=>xy(px,py));
 const vertices=[...corners.map(p=>({...p,z:baseElevation})),...corners.map(p=>({...p,z:baseElevation+z}))];
 return {id:element.id,type:element.type,units:"m",vertices,faces:[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]};
}
export function createArchitectureWallSolidWithOpenings(wall,openings=[],baseElevation=0){
 if(!wall||wall.type!=="wall"||![wall.x,wall.y,wall.width,wall.height,wall.rotation||0,baseElevation].every(finite)||wall.width<=0||wall.height<=0)throw new TypeError("A valid architectural wall and finite dimensions are required.");
 const thickness=wall.height,height=Number(wall.properties?.zHeight??3),angle=(wall.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=wall.x+wall.width/2,cy=wall.y+wall.height/2;
 if(!finite(height)||height<=0)throw new RangeError("Wall height must be finite and positive.");
 const toWorld=(x,y,z)=>({x:cx+(x-wall.width/2)*c-(y-thickness/2)*s,y:cy+(x-wall.width/2)*s+(y-thickness/2)*c,z:baseElevation+z});
 const normalized=[];
 for(const opening of Array.isArray(openings)?openings:[]){
  if(!opening||!["door","window"].includes(opening.type)||opening.levelId!==wall.levelId||![opening.x,opening.y,opening.width,opening.height,opening.rotation||0].every(finite)||opening.width<=0||opening.height<=0)continue;
  const oa=(opening.rotation||0)*Math.PI/180,oc=Math.cos(oa),os=Math.sin(oa),ox=opening.x+opening.width/2,oy=opening.y+opening.height/2;
  const localCorners=[[-opening.width/2,-opening.height/2],[opening.width/2,-opening.height/2],[opening.width/2,opening.height/2],[-opening.width/2,opening.height/2]].map(([px,py])=>{
   const wx=ox+px*oc-py*os,wy=oy+px*os+py*oc,dx=wx-cx,dy=wy-cy;
   return {x:dx*c+dy*s+wall.width/2,y:-dx*s+dy*c+thickness/2};
  });
  const minX=Math.max(0,Math.min(...localCorners.map(p=>p.x))),maxX=Math.min(wall.width,Math.max(...localCorners.map(p=>p.x)));
  const minY=Math.min(...localCorners.map(p=>p.y)),maxY=Math.max(...localCorners.map(p=>p.y));
  if(maxX-minX<=1e-7||maxY<=1e-7||minY>=thickness)continue;
  const sill=Math.max(0,Number(opening.properties?.sillHeight??0)),top=Math.min(height,sill+Number(opening.properties?.zHeight??(opening.type==="door"?2.1:1.2)));
  if(!finite(sill)||!finite(top)||top-sill<=1e-7)continue;
  normalized.push({id:opening.id,type:opening.type,minX,maxX,sill,top});
 }
 const unique=values=>Array.from(new Set(values.map(value=>Number(value.toFixed(8)))).values()).sort((a,b)=>a-b);
 const xs=unique([0,wall.width,...normalized.flatMap(o=>[o.minX,o.maxX])]),zs=unique([0,height,...normalized.flatMap(o=>[o.sill,o.top])]);
 const solid=Array.from({length:xs.length-1},(_,i)=>Array.from({length:zs.length-1},(_,k)=>{
  const mx=(xs[i]+xs[i+1])/2,mz=(zs[k]+zs[k+1])/2;
  return !normalized.some(o=>mx>o.minX-1e-8&&mx<o.maxX+1e-8&&mz>o.sill-1e-8&&mz<o.top+1e-8);
 }));
 const vertices=[],faces=[],vertexIndex=new Map();
 const addVertex=(x,y,z)=>{const p=toWorld(x,y,z),key=[p.x,p.y,p.z].map(v=>v.toFixed(8)).join(",");if(!vertexIndex.has(key)){vertexIndex.set(key,vertices.length);vertices.push(p)}return vertexIndex.get(key)};
 const addFace=points=>{const face=points.map(p=>addVertex(...p));if(new Set(face).size===4)faces.push(face)};
 for(let i=0;i<xs.length-1;i++)for(let k=0;k<zs.length-1;k++){
  if(!solid[i][k])continue;
  const x0=xs[i],x1=xs[i+1],z0=zs[k],z1=zs[k+1],y0=0,y1=thickness;
  addFace([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]);
  addFace([[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]]);
  if(i===0||!solid[i-1][k])addFace([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]);
  if(i===xs.length-2||!solid[i+1][k])addFace([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]);
  if(k===0||!solid[i][k-1])addFace([[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0]]);
  if(k===zs.length-2||!solid[i][k+1])addFace([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]);
 }
 const result={id:wall.id,type:"wall",units:"m",geometry:"wall-with-through-openings",vertices,faces,openingsApplied:normalized.map(o=>o.id)};
 const validation=validateArchitectureSolid(result);if(!validation.valid)throw new RangeError("Wall opening mesh is invalid: "+validation.errors.join(" "));
 return result;
}

export function validateArchitectureSolid(solid){
 const errors=[];
 if(!solid||!Array.isArray(solid.vertices)||!Array.isArray(solid.faces))return {valid:false,errors:["A solid requires vertices and faces."]};
 if(solid.vertices.length<4||solid.faces.length<4)errors.push("A solid requires at least four vertices and faces.");
 for(let i=0;i<solid.vertices.length;i++){const p=solid.vertices[i];if(!p||![p.x,p.y,p.z].every(finite))errors.push("Invalid vertex "+i+".");}
 for(let i=0;i<solid.faces.length;i++){const f=solid.faces[i];if(!Array.isArray(f)||f.length<3||f.some(index=>!Number.isInteger(index)||index<0||index>=solid.vertices.length)||new Set(f).size!==f.length){errors.push("Invalid face "+i+".");continue;}if(f.every(index=>solid.vertices[index]&&[solid.vertices[index].x,solid.vertices[index].y,solid.vertices[index].z].every(finite))){const uniquePoints=new Set(f.map(index=>{const p=solid.vertices[index];return p.x+","+p.y+","+p.z;}));if(uniquePoints.size!==f.length||polygonArea(solid.vertices,f)<=1e-10)errors.push("Degenerate face "+i+".");}}
 return {valid:errors.length===0,errors,vertexCount:solid.vertices.length,faceCount:solid.faces.length};
}
export function moveArchitectureSolidVertex(solid,index,position){
 const valid=validateArchitectureSolid(solid);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!Number.isInteger(index)||index<0||index>=solid.vertices.length)throw new RangeError("Vertex index is outside the solid.");
 if(!position||![position.x,position.y,position.z].every(finite))throw new TypeError("Vertex coordinates must be finite.");
 const next=clone(solid);next.vertices[index]={x:position.x,y:position.y,z:position.z};
 const result=validateArchitectureSolid(next);if(!result.valid)throw new RangeError("Vertex edit would create invalid or degenerate geometry: "+result.errors.join(" "));
 return next;
}
export function translateArchitectureSolid(solid,delta){
 const valid=validateArchitectureSolid(solid);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 if(!delta||![delta.x,delta.y,delta.z].every(finite))throw new TypeError("Translation must be finite.");
 const next=clone(solid);next.vertices=next.vertices.map(p=>({x:p.x+delta.x,y:p.y+delta.y,z:p.z+delta.z}));return next;
}
export function calculateArchitectureSolidMetrics(solid){
 const valid=validateArchitectureSolid(solid);if(!valid.valid)throw new TypeError(valid.errors.join(" "));
 const surfaceArea=solid.faces.reduce((sum,face)=>sum+polygonArea(solid.vertices,face),0);
 const bounds=["x","y","z"].map(axis=>{const values=solid.vertices.map(p=>p[axis]);return {min:Math.min(...values),max:Math.max(...values)};});
 let signedVolume=0;for(const face of solid.faces){const a=solid.vertices[face[0]];for(let i=1;i<face.length-1;i++){const b=solid.vertices[face[i]],c=solid.vertices[face[i+1]];signedVolume+=(a.x*(b.y*c.z-b.z*c.y)+a.y*(b.z*c.x-b.x*c.z)+a.z*(b.x*c.y-b.y*c.x))/6;}}
 return {surfaceArea,volume:Math.abs(signedVolume),bounds};
}

export function calculateArchitectureFaceLighting(points,{azimuth=315,elevation=35,ambient=.38}={}){
 if(!Array.isArray(points)||points.length<3||points.some(p=>!p||![p.x,p.y,p.z].every(finite)))throw new TypeError("At least three finite face vertices are required.");
 if(![azimuth,elevation,ambient].every(finite)||elevation<0||elevation>90||ambient<0||ambient>1)throw new RangeError("Invalid architectural lighting settings.");
 const a=points[0],b=points[1],c=points[2],u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-a.x,c.y-a.y,c.z-a.z];
 let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const length=Math.hypot(...normal);if(length<=1e-10)throw new RangeError("Cannot light a degenerate face.");
 normal=normal.map(value=>value/length);
 const az=azimuth*Math.PI/180,el=elevation*Math.PI/180,light=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)];
 const diffuse=Math.max(0,normal.reduce((sum,value,i)=>sum+value*light[i],0));
 return Math.max(0,Math.min(1,ambient+(1-ambient)*diffuse));
}
