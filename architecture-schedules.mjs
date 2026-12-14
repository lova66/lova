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
  return {id:item.id,levelId:item.levelId,levelName:level?.name||"—",type:item.type,label:item.label||"",width,height,sillHeight:sill,headElevation:(level?.elevation??0)+sill+height,area:width*height};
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
 const types=new Set(["column","beam","slab","stair"]);
 return (Array.isArray(model?.data?.elements)?model.data.elements:[]).filter(item=>types.has(item?.type)).map(item=>{
  const level=levelOf(model,item.levelId),width=metric(item.width,"Structural plan width"),depth=metric(item.height,"Structural plan depth"),vertical=metric(item.properties?.zHeight??1,"Structural vertical height");
  if(width<=0||depth<=0||vertical<=0)throw new RangeError("Structural dimensions must be positive.");
  return {id:item.id,levelName:level?.name||"—",type:item.type,label:item.label||item.type,width,depth,vertical,footprintArea:width*depth,envelopeVolume:width*depth*vertical};
 });
}
