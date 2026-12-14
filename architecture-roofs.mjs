const finite = Number.isFinite;
const clone = value => structuredClone(value);

function point(x,y,z){return {x,y,z};}
function rotatePoint(p,cx,cy,angle){
 const c=Math.cos(angle),s=Math.sin(angle),dx=p.x-cx,dy=p.y-cy;
 return point(cx+dx*c-dy*s,cy+dx*s+dy*c,p.z);
}

/**
 * Returns editable roof surface polygons in project metres.
 * The footprint remains the element's axis-aligned rectangle; rotation is applied
 * to every vertex after the roof profile has been constructed.
 */
export function calculateArchitectureRoofFaces(element, baseElevation=0){
 if(!element||element.type!=="roof")throw new TypeError("A roof element is required.");
 const {x,y,width, height:depth,rotation=0}=element;
 if(![x,y,width,depth,baseElevation,rotation].every(finite)||width<=0||depth<=0)throw new RangeError("Roof footprint and elevation must be finite and positive.");
 const p=element.properties||{},type=p.roofType||"flat",rise=p.roofRise??0.8;
 if(!["flat","mono-pitch","gable","hip"].includes(type))throw new TypeError("Unsupported roof profile.");
 if(!finite(rise)||rise<0||rise>Math.max(width,depth))throw new RangeError("Roof rise must be between zero and the longer footprint dimension.");
 const eave=baseElevation+(p.zHeight??0.25),cx=x+width/2,cy=y+depth/2,angle=rotation*Math.PI/180;
 const v=(px,py,z)=>rotatePoint(point(px,py,z),cx,cy,angle);
 const corners=[v(x,y,eave),v(x+width,y,eave),v(x+width,y+depth,eave),v(x,y+depth,eave)];
 let faces=[];
 if(type==="flat"||rise===0)faces=[corners];
 else if(type==="mono-pitch"){
  const axis=p.slopeAxis==="y"?"y":"x",high=p.slopeSide==="negative"?"negative":"positive";
  const zAt=(t)=>eave+rise*(high==="positive"?t:1-t);
  const pts=axis==="x"
   ?[v(x,y,zAt(0)),v(x+width,y,zAt(1)),v(x+width,y+depth,zAt(1)),v(x,y+depth,zAt(0))]
   :[v(x,y,zAt(0)),v(x+width,y,zAt(0)),v(x+width,y+depth,zAt(1)),v(x,y+depth,zAt(1))];
  faces=[pts];
 }else{
  const alongX=width>=depth,short=Math.min(width,depth),inset=Math.min(short/2,Math.max(.05,short*.25));
  if(alongX){
   const mid=y+depth/2,ridgeStart=type==="gable"?x:x+inset,ridgeEnd=type==="gable"?x+width:x+width-inset;
   const a=v(ridgeStart,mid,eave+rise),b=v(ridgeEnd,mid,eave+rise);
   faces=[[corners[0],corners[1],b,a],[a,b,corners[2],corners[3]]];
   if(type==="hip")faces.push([corners[0],a,corners[3]],[corners[1],corners[2],b]);
  }else{
   const mid=x+width/2,ridgeStart=type==="gable"?y:y+inset,ridgeEnd=type==="gable"?y+depth:y+depth-inset;
   const a=v(mid,ridgeStart,eave+rise),b=v(mid,ridgeEnd,eave+rise);
   faces=[[corners[0],corners[1],b,a],[a,b,corners[2],corners[3]]];
   if(type==="hip")faces.push([corners[0],a,corners[3]],[corners[1],corners[2],b]);
  }
 }
 return faces.filter(face=>face.length>=3).map(vertices=>({vertices:clone(vertices),profile:type}));
}

export function calculateArchitectureRoofSummary(element){
 const faces=calculateArchitectureRoofFaces(element,0);
 const p=element.properties||{};
 return {profile:p.roofType||"flat",rise:p.roofRise??0.8,faceCount:faces.length,footprintArea:element.width*element.height,slopedSurfaceArea:faces.reduce((sum,face)=>sum+polygonArea3D(face.vertices),0)};
}
function polygonArea3D(points){
 if(points.length<3)return 0;
 const origin=points[0];let area=0;
 for(let i=1;i<points.length-1;i++){
  const a=points[i],b=points[i+1],u=[a.x-origin.x,a.y-origin.y,a.z-origin.z],v=[b.x-origin.x,b.y-origin.y,b.z-origin.z];
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  area+=Math.hypot(...cross)/2;
 }
 return area;
}
