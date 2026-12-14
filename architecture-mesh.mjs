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
