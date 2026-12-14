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
export function calculateArchitectureRoomFinishSchedule(model){
 return rowsOf(model,"room").map(item=>{
  const level=levelOf(model,item.levelId),p=item.properties||{},width=metric(item.width,"Room width"),depth=metric(item.height,"Room depth"),wallHeight=metric(p.finishWallHeight??3,"Finish wall height");
  if(width<=0||depth<=0||wallHeight<=0||wallHeight>20)throw new RangeError("Room finish dimensions must be positive and wall height cannot exceed 20 m.");
  const finish=(kind)=>ARCHITECTURE_FINISH_LABELS[kind][p["finish"+kind[0].toUpperCase()+kind.slice(1)]]||"غير محدد";
  return {id:item.id,levelId:item.levelId,levelName:level?.name||"—",roomName:item.label||"غرفة",floorFinish:finish("floor"),wallFinish:finish("wall"),ceilingFinish:finish("ceiling"),wallHeight,perimeter:2*(width+depth),floorArea:width*depth,ceilingArea:width*depth,wallFinishArea:2*(width+depth)*wallHeight};
 });
}

export function calculateArchitectureStructuralSchedule(model){
 const types=new Set(["column","beam","slab","roof","stair"]);
 return (Array.isArray(model?.data?.elements)?model.data.elements:[]).filter(item=>types.has(item?.type)).map(item=>{
  const level=levelOf(model,item.levelId),width=metric(item.width,"Structural plan width"),depth=metric(item.height,"Structural plan depth"),vertical=metric(item.properties?.zHeight??1,"Structural vertical height");
  if(width<=0||depth<=0||vertical<=0)throw new RangeError("Structural dimensions must be positive.");
  const roof=item.type==="roof"?calculateArchitectureRoofSummary(item):null;
  return {id:item.id,levelName:level?.name||"—",type:item.type,label:item.label||item.type,width,depth,vertical,footprintArea:width*depth,envelopeVolume:width*depth*vertical,roofProfile:roof?.profile||null,roofRise:roof?.rise??null,roofFaceCount:roof?.faceCount??null,roofSurfaceArea:roof?.slopedSurfaceArea??null};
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
   levelName:levels.find(level=>level.id===item.levelId)?.name||"—",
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

export function analyzeArchitectureModel(model){
 const elements=Array.isArray(model?.data?.elements)?model.data.elements:[];
 const levels=Array.isArray(model?.data?.levels)?model.data.levels:[];
 const warnings=calculateArchitectureSpatialConflicts(model);
 const levelName=id=>levels.find(level=>level.id===id)?.name||"—";
 const walls=elements.filter(item=>item.type==="wall");
 for(const opening of elements.filter(item=>item.type==="door"||item.type==="window")){
  const alongHorizontal=opening.width>=opening.height;
  const crossCenter=alongHorizontal?opening.y+opening.height/2:opening.x+opening.width/2;
  const start=alongHorizontal?opening.x:opening.y,end=start+(alongHorizontal?opening.width:opening.height);
  const supported=walls.some(wall=>{
   if(wall.levelId!==opening.levelId)return false;
   const wallHorizontal=wall.width>=wall.height;
   if(wallHorizontal!==alongHorizontal)return false;
   const wallCross=wallHorizontal?wall.y+wall.height/2:wall.x+wall.width/2;
   const band=wallHorizontal?wall.height:wall.width;
   const wallStart=wallHorizontal?wall.x:wall.y,wallEnd=wallStart+(wallHorizontal?wall.width:wall.height);
   const crossSize=alongHorizontal?opening.height:opening.width;
   const crossMatch=Math.abs(crossCenter-wallCross)<=(band+crossSize)/2+.15;
   const alongOverlap=Math.min(end,wallEnd)-Math.max(start,wallStart)>=.05;
   return crossMatch&&alongOverlap;
  });
  if(!supported)warnings.push({code:"opening_without_wall",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,message:"فتحة غير متصلة بجدار مطابق في هذا الطابق."});
  if(opening.wallId){
   const explicitHost=elements.find(item=>item.id===opening.wallId);
   if(!explicitHost||explicitHost.type!=="wall"||explicitHost.levelId!==opening.levelId){
    warnings.push({code:"invalid_explicit_opening_host",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:opening.wallId,message:"مرجع الجدار المضيف غير صالح أو ينتمي إلى طابق آخر."});
   }else{
    const hostHorizontal=explicitHost.width>=explicitHost.height;
    const openingCross=alongHorizontal?opening.y+opening.height/2:opening.x+opening.width/2;
    const hostCross=hostHorizontal?explicitHost.y+explicitHost.height/2:explicitHost.x+explicitHost.width/2;
    const hostBand=hostHorizontal?explicitHost.height:explicitHost.width;
    const hostStart=hostHorizontal?explicitHost.x:explicitHost.y;
    const hostEnd=hostStart+(hostHorizontal?explicitHost.width:explicitHost.height);
    const openStart=alongHorizontal?opening.x:opening.y;
    const openEnd=openStart+(alongHorizontal?opening.width:opening.height);
    const crossOk=hostHorizontal===alongHorizontal&&Math.abs(openingCross-hostCross)<=(hostBand+(alongHorizontal?opening.height:opening.width))/2+.05;
    const spanOk=openStart>=hostStart-.01&&openEnd<=hostEnd+.01;
    if(!crossOk||!spanOk)warnings.push({code:"opening_outside_explicit_host",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:explicitHost.id,message:"الفتحة لا تقع بالكامل ضمن محور وامتداد الجدار المضيف المحدد."});
    if(Math.abs(((explicitHost.rotation||0)%180+180)%180)>1e-6)warnings.push({code:"rotated_host_preview_limited",severity:"review",levelName:levelName(opening.levelId),elementId:opening.id,relatedElementId:explicitHost.id,message:"الجدار المضيف مدوّر؛ معاينة القص ثلاثي الأبعاد الحالية لا تنفذ قصاً هندسياً كاملاً لهذه الحالة."});
   }
  }
  const sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9):0;
  const top=sill+Number(opening.properties?.zHeight??(opening.type==="door"?2.1:1.2));
  const host=walls.find(wall=>{
   if(wall.levelId!==opening.levelId||(wall.width>=wall.height)!==alongHorizontal)return false;
   const wallCross=alongHorizontal?wall.y+wall.height/2:wall.x+wall.width/2,band=Math.min(wall.width,wall.height),wallStart=alongHorizontal?wall.x:wall.y,wallEnd=wallStart+(alongHorizontal?wall.width:wall.height);
   return Math.abs(wallCross-crossCenter)<=(band+(alongHorizontal?opening.height:opening.width))/2+.15&&Math.min(end,wallEnd)-Math.max(start,wallStart)>=.05;
  });
  if(host&&top>Number(host.properties?.zHeight??3)+1e-8)warnings.push({code:"opening_exceeds_wall_height",severity:"warning",levelName:levelName(opening.levelId),elementId:opening.id,message:"ارتفاع الفتحة أو جلسة النافذة يتجاوز ارتفاع الجدار المحتمل."});
 }
 const rooms=elements.filter(item=>item.type==="room");
 for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++){
  const a=rooms[i],b=rooms[j];if(a.levelId!==b.levelId)continue;
  const overlapX=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
  const overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
  if(overlapX>.01&&overlapY>.01)warnings.push({code:"overlapping_rooms",severity:"review",levelName:levelName(a.levelId),elementId:a.id,relatedElementId:b.id,message:"حدود غرفتين متداخلة وفق فحص مستطيلات تقريبي؛ راجع المسقط يدوياً."});
 }
 for(const room of rooms){
  const p=room.properties||{};
  if(!p.finishFloor||!p.finishWall||!p.finishCeiling)warnings.push({code:"room_finishes_incomplete",severity:"info",levelName:levelName(room.levelId),elementId:room.id,message:"بيانات تشطيبات الغرفة غير مكتملة."});
 }
 return warnings;
}
