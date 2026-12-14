import { calculateArchitectureRoofSummary } from "./architecture-roofs.mjs";

const finite=value=>Number.isFinite(value);
const rowsOf=(model,type)=>Array.isArray(model?.data?.elements)?model.data.elements.filter(item=>item?.type===type):[];
const levelOf=(model,id)=>model?.data?.levels?.find(level=>level.id===id);
const metric=(value,label)=>{if(!finite(value)||value<0)throw new RangeError(label+" must be a finite non-negative number.");return value};
export const ARCHITECTURE_FINISH_LABELS=Object.freeze({
 floor:Object.freeze({porcelain:"بورسلان",ceramic:"سيراميك",parquet:"باركيه",stone:"حجر طبيعي",concrete:"خرسانة مصقولة",carpet:"موكيت",other:"أخرى"}),
 wall:Object.freeze({paint:"دهان",ceramic:"سيراميك",stone:"حجر",wallpaper:"ورق جدران",wood:"كسوة خشبية",other:"أخرى"}),
 ceiling:Object.freeze({paint:"دهان",gypsum:"جبس بورد",suspended:"سقف مستعار",exposed:"خرسانة ظاهرة",other:"أخرى"})
});
export function calculateArchitectureOpeningSchedule(model){
 return rowsOf(model,"door").concat(rowsOf(model,"window")).map(item=>{
  const level=levelOf(model,item.levelId),height=metric(item.properties?.zHeight??(item.type==="door"?2.1:1.2),"Opening height"),width=metric(item.width,"Opening width"),sill=item.type==="window"?metric(item.properties?.sillHeight??.9,"Window sill height"):0;
  if(height<=0||width<=0)throw new RangeError("Opening dimensions must be positive.");
  const host=item.wallId?model.data.elements.find(entry=>entry.id===item.wallId&&entry.type==="wall"):null;
  return {id:item.id,levelId:item.levelId,levelName:level?.name||"—",type:item.type,label:item.label||"",hostWallId:host?.id||"",hostWallLabel:host?.label||"",width,height,sillHeight:sill,headElevation:(level?.elevation??0)+sill+height,area:width*height};
 });
}
function roomOpeningDeductions(model,room){
 const tol=.05,x1=room.x,y1=room.y,x2=x1+room.width,y2=y1+room.height;
 const all=Array.isArray(model?.data?.elements)?model.data.elements:[];
 const walls=new Map(all.filter(e=>e.type==="wall").map(e=>[e.id,e]));
 let area=0,count=0;
 for(const opening of all.filter(e=>(e.type==="door"||e.type==="window")&&e.levelId===room.levelId&&e.wallId)){
  const wall=walls.get(opening.wallId);if(!wall)continue;
  const rot=((Number(wall.rotation)||0)%180+180)%180;if(rot>1e-6)continue;
  const horizontal=wall.width>=wall.height;
  const center=horizontal?wall.y+wall.height/2:wall.x+wall.width/2;
  const start=horizontal?wall.x:wall.y,end=start+(horizontal?wall.width:wall.height);
  const adjacent=(horizontal?[y1,y2]:[x1,x2]).some(edge=>Math.abs(center-edge)<=(horizontal?wall.height:wall.width)/2+tol);
  const a=horizontal?opening.x:opening.y,b=a+(horizontal?opening.width:opening.height);
  const roomA=horizontal?x1:y1,roomB=horizontal?x2:y2;
  if(!adjacent||a<start-tol||b>end+tol||Math.min(roomB,b)-Math.max(roomA,a)<=tol)continue;
  const w=metric(opening.width,"Opening width"),h=metric(opening.properties?.zHeight??(opening.type==="door"?2.1:1.2),"Opening height");
  if(w>0&&h>0){area+=w*h;count++}
 }
 return {area,count};
}
export function calculateArchitectureRoomFinishSchedule(model){
 return rowsOf(model,"room").map(item=>{
  const level=levelOf(model,item.levelId),p=item.properties||{},width=metric(item.width,"Room width"),depth=metric(item.height,"Room depth"),wallHeight=metric(p.finishWallHeight??3,"Finish wall height");
  if(width<=0||depth<=0||wallHeight<=0||wallHeight>20)throw new RangeError("Room finish dimensions must be positive and wall height cannot exceed 20 m.");
  const finish=kind=>ARCHITECTURE_FINISH_LABELS[kind][p["finish"+kind[0].toUpperCase()+kind.slice(1)]]||"غير محدد";
  const gross=2*(width+depth)*wallHeight,deduction=roomOpeningDeductions(model,item);
  return {id:item.id,levelId:item.levelId,levelName:level?.name||"—",roomName:item.label||"غرفة",floorFinish:finish("floor"),wallFinish:finish("wall"),ceilingFinish:finish("ceiling"),wallHeight,perimeter:2*(width+depth),floorArea:width*depth,ceilingArea:width*depth,grossWallFinishArea:gross,openingDeductionArea:deduction.area,openingDeductionCount:deduction.count,wallFinishArea:Math.max(0,gross-deduction.area)};
 });
}
export function calculateArchitectureStructuralSchedule(model){
 const types=new Set(["column","beam","slab","roof","stair"]);
 return (Array.isArray(model?.data?.elements)?model.data.elements:[]).filter(item=>types.has(item?.type)).map(item=>{
  const level=levelOf(model,item.levelId),width=metric(item.width,"Structural plan width"),depth=metric(item.height,"Structural plan depth"),vertical=metric(item.properties?.zHeight??1,"Structural vertical height");
  if(width<=0||depth<=0||vertical<=0)throw new RangeError("Structural dimensions must be positive.");
  const roof=item.type==="roof"?calculateArchitectureRoofSummary(item):null;
  return {id:item.id,levelId:item.levelId,levelName:level?.name||"—",type:item.type,label:item.label||item.type,width,depth,vertical,footprintArea:width*depth,envelopeVolume:width*depth*vertical,roofProfile:roof?.profile||null,roofRise:roof?.rise??null,roofFaceCount:roof?.faceCount??null,roofSurfaceArea:roof?.slopedSurfaceArea??null};
 });
}


export function calculateArchitectureBimElementSchedule(model){
 const elements=Array.isArray(model?.data?.elements)?model.data.elements:[];
 const levels=Array.isArray(model?.data?.levels)?model.data.levels:[];
 const relationships=Array.isArray(model?.data?.relationships)?model.data.relationships:[];
 const names=new Map(elements.map(item=>[item.id,item.label||item.type]));
 return elements.map(item=>{
  const related=relationships.filter(link=>link.sourceId===item.id||link.targetId===item.id);
  const outgoing=related.filter(link=>link.sourceId===item.id);
  const incoming=related.filter(link=>link.targetId===item.id);
  return {
   elementId:item.id,elementType:item.type,label:item.label||item.type,
   levelId:item.levelId,levelName:levels.find(level=>level.id===item.levelId)?.name||"—",
   relationshipCount:related.length,outgoingCount:outgoing.length,incomingCount:incoming.length,
   connectedElementIds:[...new Set(related.map(link=>link.sourceId===item.id?link.targetId:link.sourceId))].join("; "),
   connectedElementNames:[...new Set(related.map(link=>names.get(link.sourceId===item.id?link.targetId:link.sourceId)||"غير معروف"))].join("; "),
   relationshipTypes:[...new Set(related.map(link=>link.type))].join("; "),
   supportedByIds:incoming.filter(link=>link.type==="supported_by").map(link=>link.sourceId).join("; "),
   containedInIds:outgoing.filter(link=>link.type==="contained_in").map(link=>link.targetId).join("; ")
  };
 });
}


function footprintCorners(item){
 const cx=item.x+item.width/2,cy=item.y+item.height/2,a=(item.rotation||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);
 return [[-item.width/2,-item.height/2],[item.width/2,-item.height/2],[item.width/2,item.height/2],[-item.width/2,item.height/2]].map(([x,y])=>({x:cx+x*c-y*sn,y:cy+x*sn+y*c}));
}
function overlapsOnAxis(a,b,axis){
 const project=points=>points.map(p=>p.x*axis.x+p.y*axis.y);
 const aa=project(a),bb=project(b);
 return Math.min(Math.max(...aa),Math.max(...bb))-Math.max(Math.min(...aa),Math.min(...bb))>1e-5;
}
function footprintsOverlap(a,b){
 const pa=footprintCorners(a),pb=footprintCorners(b);
 for(const polygon of [pa,pb])for(let i=0;i<4;i++){
  const p=polygon[i],q=polygon[(i+1)%4],dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy);
  if(length<1e-10)continue;
  const axis={x:-dy/length,y:dx/length};
  if(!overlapsOnAxis(pa,pb,axis))return false;
 }
 return true;
}
export function calculateArchitectureSpatialConflicts(model){
 const elements=Array.isArray(model?.data?.elements)?model.data.elements:[];
 const levels=Array.isArray(model?.data?.levels)?model.data.levels:[];
 const solidTypes=new Set(["wall","column","beam","slab","stair"]);
 const candidates=elements.filter(item=>solidTypes.has(item.type)&&[item.x,item.y,item.width,item.height].every(finite)&&item.width>0&&item.height>0);
 const conflicts=[];
 for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
  const a=candidates[i],b=candidates[j];if(a.levelId!==b.levelId||!footprintsOverlap(a,b))continue;
  const level=levels.find(item=>item.id===a.levelId),base=level?.elevation??0;
  const aBottom=base+(finite(a.properties?.baseOffset)?a.properties.baseOffset:0),bBottom=base+(finite(b.properties?.baseOffset)?b.properties.baseOffset:0);
  const aTop=aBottom+(a.properties?.zHeight??1),bTop=bBottom+(b.properties?.zHeight??1);
  const verticalOverlap=Math.min(aTop,bTop)-Math.max(aBottom,bBottom);
  if(verticalOverlap<=1e-5)continue;
  conflicts.push({code:"spatial_solid_overlap",severity:"review",levelName:level?.name||"—",elementId:a.id,relatedElementId:b.id,verticalOverlap,message:"تداخل حجمي محتمل بين عنصرين؛ قد يكون اتصالاً إنشائياً مقصوداً، لذا يلزم التحقق من النموذج ثلاثي الأبعاد."});
 }
 return conflicts;
}

function openingBoundsInWallLocal(wall,opening){
 const wallAngle=-(wall.rotation||0)*Math.PI/180,wc=Math.cos(wallAngle),ws=Math.sin(wallAngle),wx=wall.x+wall.width/2,wy=wall.y+wall.height/2;
 const openAngle=(opening.rotation||0)*Math.PI/180,oc=Math.cos(openAngle),os=Math.sin(openAngle),ox=opening.x+opening.width/2,oy=opening.y+opening.height/2;
 const points=[[-opening.width/2,-opening.height/2],[opening.width/2,-opening.height/2],[opening.width/2,opening.height/2],[-opening.width/2,opening.height/2]].map(([x,y])=>{
  const worldX=ox+x*oc-y*os,worldY=oy+x*os+y*oc,dx=worldX-wx,dy=worldY-wy;
  return {x:wx+dx*wc-dy*ws,y:wy+dx*ws+dy*wc};
 });
 return {minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};
}
function openingWallFit(wall,opening,tolerance=.05){
 if(wall.type!=="wall"||wall.levelId!==opening.levelId)return {fits:false,inside:false};
 const alongX=wall.width>=wall.height,start=alongX?wall.x:wall.y,end=start+(alongX?wall.width:wall.height),cross=alongX?wall.y+wall.height/2:wall.x+wall.width/2,band=alongX?wall.height:wall.width;
 const box=openingBoundsInWallLocal(wall,opening),a=alongX?box.minX:box.minY,b=alongX?box.maxX:box.maxY,lo=alongX?box.minY:box.minX,hi=alongX?box.maxY:box.maxX;
 const alongOverlap=Math.min(end,b)-Math.max(start,a),crossOverlap=Math.min(hi,cross+band/2+tolerance)-Math.max(lo,cross-band/2-tolerance);
 return {fits:alongOverlap>=.05&&crossOverlap>0,inside:a>=start-tolerance&&b<=end+tolerance&&lo>=cross-band/2-tolerance&&hi<=cross+band/2+tolerance,alongX,start,end,cross,band,a,b,lo,hi};
}
export function analyzeArchitectureModel(model){
 const elements=Array.isArray(model?.data?.elements)?model.data.elements:[];
 const levels=Array.isArray(model?.data?.levels)?model.data.levels:[];
 const warnings=calculateArchitectureSpatialConflicts(model);
 const levelName=id=>levels.find(level=>level.id===id)?.name||"—";
 const walls=elements.filter(item=>item.type==="wall");
 for(const opening of elements.filter(item=>item.type==="door"||item.type==="window")){
  const candidates=walls.filter(wall=>wall.levelId===opening.levelId).map(wall=>({wall,fit:openingWallFit(wall,opening)})).filter(item=>item.fit.fits);
  const explicitHost=opening.wallId?elements.find(item=>item.id===opening.wallId):null;
  const validExplicit=explicitHost?.type==="wall"&&explicitHost.levelId===opening.levelId;
  if(!candidates.length)warnings.push({code:"opening_without_wall",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,message:"فتحة غير متصلة بجدار مطابق في هذا الطابق."});
  if(opening.wallId){
   if(!validExplicit){
    warnings.push({code:"invalid_explicit_opening_host",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:opening.wallId,message:"مرجع الجدار المضيف غير صالح أو ينتمي إلى طابق آخر."});
   }else{
    const fit=openingWallFit(explicitHost,opening);
    if(!fit.inside)warnings.push({code:"opening_outside_explicit_host",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:explicitHost.id,message:"الفتحة لا تقع بالكامل ضمن امتداد وسماكة الجدار المضيف المحدد."});
   }
  }
  const host=validExplicit?explicitHost:candidates[0]?.wall;
  if(host){
   const sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9):0;
   const top=sill+Number(opening.properties?.zHeight??(opening.type==="door"?2.1:1.2));
   if(top>Number(host.properties?.zHeight??3)+1e-8)warnings.push({code:"opening_exceeds_wall_height",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:host.id,message:"ارتفاع الفتحة أو جلسة النافذة يتجاوز ارتفاع الجدار المضيف."});
  }
 }
 const rooms=elements.filter(item=>item.type==="room");
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
  const a=rooms[i],b=rooms[j];if(a.levelId!==b.levelId)continue;
  if(footprintsOverlap(a,b))warnings.push({code:"overlapping_rooms",severity:"review",levelName:levelName(a.levelId),elementId:a.id,relatedElementId:b.id,message:"حدود غرفتين متداخلة وفق فحص حدود هندسية مستطيلة؛ راجع المسقط يدوياً."});
 }
 for(const room of rooms){
  const p=room.properties||{};
  if(!p.finishFloor||!p.finishWall||!p.finishCeiling)warnings.push({code:"room_finishes_incomplete",severity:"info",levelName:levelName(room.levelId),elementId:room.id,message:"بيانات تشطيبات الغرفة غير مكتملة."});
 }
 return warnings;
}
