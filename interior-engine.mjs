import { createDocument, validateDocument } from "./editor-core.mjs";

export const INTERIOR_SCHEMA = "lova.interior-model";
export const INTERIOR_RUG_PATTERNS = Object.freeze(["solid","stripes","grid","dots","geometric","woven","sisal","plush","carpet-tile","persian"]);
export const INTERIOR_RUG_MATERIALS = Object.freeze(["wool","nylon","polypropylene","cotton","sisal","moquette"]);
export const INTERIOR_RUG_EDGE_STYLES = Object.freeze(["bound","serged","fringe","none"]);
export const INTERIOR_FLOOR_PATTERNS = Object.freeze(["solid","tiles","wood","herringbone","terrazzo"]);
export const INTERIOR_WALL_PATTERNS = Object.freeze(["solid","tiles","wood","stone","wallpaper"]);
export const INTERIOR_CEILING_PATTERNS = Object.freeze(["solid","gypsum","wood","stretch","acoustic","coffered"]);
export const INTERIOR_CURRENCIES = Object.freeze(["USD","SYP","GBP","EUR"]);
export const INTERIOR_LIGHT_TYPES = Object.freeze(["ambient","ceiling","pendant","wall","floor","spot"]);
const finite = Number.isFinite;
const clone = value => structuredClone(value);

export function createInteriorModel({ id, title = "مشروع تصميم داخلي", units = "m", roomWidth = 5, roomLength = 6 } = {}) {
  if (!id) throw new TypeError("Interior project id is required.");
  if (![roomWidth, roomLength].every(finite) || roomWidth <= 0 || roomLength <= 0) throw new RangeError("Room dimensions must be positive.");
  return createDocument({ id, specialty: "interior-design", title, units, data: {
    domainSchema: INTERIOR_SCHEMA,
    room: { width: roomWidth, length: roomLength, wallHeight: 2.8, floorMaterialId: "material-floor-default" },
    materials: [
      { id: "material-floor-default", name: "أرضية افتراضية", kind: "floor", color: "#d8c8ad", pattern: "solid", roughness: 0.75, repeat: 1 },
      { id: "material-wall-default", name: "طلاء الجدران", kind: "wall", color: "#eee9df", pattern: "solid", roughness: 0.9, repeat: 1 },
      { id: "material-ceiling-default", name: "سقف جبس بورد", kind: "ceiling", color: "#f3f0e8", pattern: "gypsum", roughness: 0.85, repeat: 1 }
    ],
    objects: [], rugs: [], estimates: { currency: "USD", rates: { floor: 0, wall: 0, ceiling: 0, rug: 0, labor: 0 }, wastePercent: 0, taxPercent: 0 }, lights: [{ id: "light-main", type: "ambient", intensity: 0.65, x: 2.5, y: 2.8, z: 3 }],
    cameras: [{ id: "camera-plan", type: "plan", name: "المسقط العلوي" }]
  }});
}
function ensure(doc) {
  const result = validateDocument(doc);
  if (!result.valid) throw new TypeError(result.errors.join(" "));
  if (doc.specialty !== "interior-design" || doc.data.domainSchema !== INTERIOR_SCHEMA) throw new TypeError("Not a LOVA Interior Studio document.");
}
function unique(items, id) { if (items.some(item => item.id === id)) throw new Error("Duplicate item id: " + id); }
export function interiorItemFitsRoom(item,room){
 if(!item||!room||![item.x,item.y,item.width,item.depth,item.rotation??0,room.width,room.length].every(finite)||item.width<=0||item.depth<=0||room.width<=0||room.length<=0)return false;
 const angle=(item.rotation??0)*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 const halfX=(c*item.width+s*item.depth)/2,halfY=(s*item.width+c*item.depth)/2,cx=item.x+item.width/2,cy=item.y+item.depth/2;
 return cx-halfX>=-1e-9&&cy-halfY>=-1e-9&&cx+halfX<=room.width+1e-9&&cy+halfY<=room.length+1e-9;
}

export function updateInteriorRoom(doc, patch) {
  ensure(doc);
  const room = { ...clone(doc.data.room), ...clone(patch) };
  if (![room.width, room.length, room.wallHeight].every(finite) || room.width <= 0 || room.length <= 0 || room.wallHeight <= 0 || room.wallHeight > 20) throw new RangeError("Room width, length and wall height must be positive; wall height cannot exceed 20 m.");
  if ([...doc.data.objects, ...doc.data.rugs].some(item => !interiorItemFitsRoom(item, room))) throw new RangeError("Room cannot be resized because an object or rug would be outside its boundaries.");
  const next = clone(doc);
  next.data.room = room;
  next.revision++;
  next.updatedAt = new Date().toISOString();
  return next;
}

export function migrateInteriorModel(doc) {
  ensure(doc);
  const next=clone(doc),data=next.data;
  let changed=false;
  data.objects ||= [];data.rugs ||= [];data.lights ||= [];data.materials ||= [];
  if(!finite(data.room.wallHeight)||data.room.wallHeight<=0){data.room.wallHeight=2.8;changed=true}
  if(!data.materials.some(item=>item.kind==="ceiling")){data.materials.push({id:"material-ceiling-default",name:"سقف جبس بورد",kind:"ceiling",color:"#f3f0e8",pattern:"gypsum",roughness:.85,repeat:1});changed=true}
  if(!data.estimates){data.estimates={currency:"USD",rates:{floor:0,wall:0,ceiling:0,rug:0,labor:0},wastePercent:0,taxPercent:0};changed=true}
  if(!data.estimates.rates){data.estimates.rates={floor:0,wall:0,ceiling:0,rug:0,labor:0};changed=true}
  for(const key of ["wastePercent","taxPercent"])if(!finite(data.estimates[key])||data.estimates[key]<0||data.estimates[key]>100){data.estimates[key]=0;changed=true}
  for(const key of ["floor","wall","ceiling","rug","labor"])if(!finite(data.estimates.rates[key])){data.estimates.rates[key]=0;changed=true}
  if(!INTERIOR_CURRENCIES.includes(data.estimates.currency)){data.estimates.currency="USD";changed=true}
  if(changed){next.revision++;next.updatedAt=new Date().toISOString()}
  return next;
}

export function addInteriorLight(doc, light) {
  ensure(doc);
  if (!light || !INTERIOR_LIGHT_TYPES.includes(light.type || "ceiling")) throw new TypeError("Unsupported interior light type.");
  const item = { type: light.type || "ceiling", name: light.name || "مصدر إضاءة", intensity: light.intensity ?? 0.7, x: light.x ?? doc.data.room.width / 2, y: light.y ?? doc.data.room.length / 2, z: light.z ?? doc.data.room.wallHeight, color: light.color || "#ffe7a6" };
  if (![item.intensity,item.x,item.y,item.z].every(finite) || item.intensity < 0 || item.intensity > 2 || item.x < 0 || item.x > doc.data.room.width || item.y < 0 || item.y > doc.data.room.length || item.z <= 0 || item.z > 20) throw new RangeError("Light intensity must be 0–2; position must be inside the room and height 0–20 m.");
  if (!/^#[0-9a-f]{6}$/i.test(item.color)) throw new TypeError("Light color must be a six-digit hex color.");
  const next = clone(doc), id = light.id || "light-" + (next.data.lights.length + 1);
  unique([...next.data.objects,...next.data.rugs,...next.data.materials,...next.data.lights], id);
  next.data.lights.push({ id, ...item });
  next.revision++; next.updatedAt = new Date().toISOString(); return next;
}

export function addInteriorObject(doc, item) {
  ensure(doc);
  if (!item || !["furniture", "fixture", "decoration"].includes(item.type)) throw new TypeError("Unsupported interior object type.");
  const { x, y, width, depth } = item, rotation=finite(item.rotation)?item.rotation:0;
  if (![x, y, width, depth,rotation].every(finite) || !interiorItemFitsRoom({x,y,width,depth,rotation},doc.data.room)) throw new RangeError("Object must have positive dimensions and its rotated footprint must fit inside the room.");
  const next = clone(doc), id = item.id || "object-" + (next.data.objects.length + 1);
  unique(next.data.objects, id);
  next.data.objects.push({ id, type: item.type, name: item.name || item.type, x, y, width, depth, height: finite(item.height) && item.height > 0 ? item.height : 0.8, rotation: finite(item.rotation) ? item.rotation : 0, materialId: item.materialId || null, properties: clone(item.properties || {}) });
  next.revision++; next.updatedAt = new Date().toISOString(); return next;
}
export function addInteriorKitchenRun(doc, options = {}) {
  ensure(doc);
  const startX=options.startX??0,wallY=options.wallY??0,depth=options.depth??0.6;
  const modules=options.modules??[
    {name:"وحدة ثلاجة",width:0.75,height:2.1,kind:"fixture"},
    {name:"خزانة سفلية مع مغسلة",width:0.9,height:0.9,kind:"furniture"},
    {name:"خزانة أدراج وتحضير",width:0.6,height:0.9,kind:"furniture"},
    {name:"خزانة موقد وفرن",width:0.9,height:0.9,kind:"fixture"},
    {name:"خزانة تخزين",width:0.6,height:0.9,kind:"furniture"}
  ];
  if(!finite(startX)||!finite(wallY)||!finite(depth)||startX<0||wallY<0||depth<=0||!Array.isArray(modules)||modules.length===0)throw new RangeError("Kitchen run dimensions and modules are invalid.");
  let next=clone(doc),cursor=startX;
  for(const [index,module] of modules.entries()){
    if(!module||!["furniture","fixture"].includes(module.kind||"furniture")||!finite(module.width)||module.width<=0)throw new TypeError("Kitchen module width and type are invalid.");
    const width=module.width,type=module.kind||"furniture",height=finite(module.height)&&module.height>0?module.height:(type==="fixture"?2.1:0.9);
    const item={id:module.id||"kitchen-module-"+(next.data.objects.length+1),type,name:module.name||"وحدة مطبخ "+(index+1),x:cursor,y:wallY,width,depth,height,properties:{color:module.color||"#b8a17e",finish:module.finish||"laminate",zone:"kitchen"}};
    next=addInteriorObject(next,item);cursor+=width;
  }
  return next;
}
export function addInteriorBathroomSet(doc, options = {}) {
  ensure(doc);
  const startX=options.startX??0, wallY=options.wallY??0;
  const fixtures=options.fixtures??[
    {name:"خزانة مغسلة",x:startX,y:wallY,width:.9,depth:.5,height:.85,type:"furniture"},
    {name:"مرحاض",x:startX+1.15,y:wallY,width:.7,depth:.7,height:.8,type:"fixture"},
    {name:"منطقة دش وحاجز",x:startX+2.1,y:wallY,width:1.2,depth:1.2,height:2.1,type:"fixture"},
    {name:"غسالة",x:startX+3.55,y:wallY,width:.65,depth:.65,height:.85,type:"fixture"}
  ];
  if(!finite(startX)||!finite(wallY)||startX<0||wallY<0||!Array.isArray(fixtures)||fixtures.length===0) throw new RangeError("Bathroom layout position or fixture list is invalid.");
  let next=clone(doc);
  for(const [index,fixture] of fixtures.entries()){
    if(!fixture||!["furniture","fixture"].includes(fixture.type||"fixture")||![fixture.x,fixture.y,fixture.width,fixture.depth].every(finite)||fixture.width<=0||fixture.depth<=0) throw new TypeError("Bathroom fixture dimensions or type are invalid.");
    next=addInteriorObject(next,{
      id:fixture.id||"bathroom-fixture-"+(next.data.objects.length+1),
      type:fixture.type||"fixture",name:fixture.name||"تجهيز حمام "+(index+1),
      x:fixture.x,y:fixture.y,width:fixture.width,depth:fixture.depth,
      height:fixture.height??.8,
      properties:{color:fixture.color||"#d8d5cc",finish:fixture.finish||"ceramic",zone:"bathroom"}
    });
  }
  return next;
}

export function addInteriorRug(doc, rug) {
  ensure(doc);
  if (!rug || typeof rug.name !== "string" || !rug.name.trim()) throw new TypeError("Rug name is required.");
  const { x, y, width, depth, repeat = 1, patternAngle = 0 } = rug;
  const material=rug.material||"wool",edgeStyle=rug.edgeStyle||"bound",pileHeight=rug.pileHeight??0.5;
  const pattern = rug.pattern || "solid";
  if (!INTERIOR_RUG_PATTERNS.includes(pattern)) throw new TypeError("Unsupported rug pattern.");
  if(!INTERIOR_RUG_MATERIALS.includes(material))throw new TypeError("Unsupported rug material.");
  if(!INTERIOR_RUG_EDGE_STYLES.includes(edgeStyle))throw new TypeError("Unsupported rug edge style.");
  if(!finite(pileHeight)||pileHeight<0||pileHeight>5)throw new RangeError("Rug pile height must be between 0 and 5 cm.");
  if (!finite(patternAngle) || patternAngle < 0 || patternAngle > 360) throw new RangeError("Rug pattern angle must be between 0 and 360 degrees.");
  const rotation = rug.rotation ?? 0;
  if (!finite(rotation) || rotation < 0 || rotation > 360) throw new RangeError("Rug physical rotation must be between 0 and 360 degrees.");
  if (![x, y, width, depth, repeat].every(finite) || x < 0 || y < 0 || width <= 0 || depth <= 0 || repeat <= 0 || !interiorItemFitsRoom({x,y,width,depth,rotation},doc.data.room)) throw new RangeError("Rug rotated footprint, position, or pattern repeat is invalid.");
  const next = clone(doc), id = rug.id || "rug-" + (next.data.rugs.length + 1);
  unique(next.data.rugs, id);
  next.data.rugs.push({ id, name: rug.name.trim(), x, y, width, depth, color: rug.color || "#a88a65", pattern, repeat, patternAngle, borderColor: rug.borderColor || "#6d5943", borderWidth: finite(rug.borderWidth) && rug.borderWidth >= 0 ? rug.borderWidth : 0.05, rotation, material, edgeStyle, pileHeight });
  next.revision++; next.updatedAt = new Date().toISOString(); return next;
}
export function updateInteriorItem(doc, collection, id, patch) {
  ensure(doc);
  if (!["objects", "rugs", "materials", "lights"].includes(collection)) throw new TypeError("Unsupported interior collection.");
  const next = clone(doc), item = next.data[collection].find(entry => entry.id === id);
  if (!item) throw new Error("Interior item not found.");
  const merged = { ...item, ...clone(patch), id };
  if (collection === "objects" && !["furniture", "fixture", "decoration"].includes(merged.type)) throw new TypeError("Unsupported interior object type.");
  if (collection === "materials" && !["floor", "wall", "ceiling"].includes(merged.kind)) throw new TypeError("Unsupported interior material kind.");
  if (collection === "materials" && merged.kind !== item.kind) throw new TypeError("Interior material kind cannot be changed during an item update.");
  if (collection === "materials" && !/^#[0-9a-f]{6}$/i.test(merged.color || "")) throw new TypeError("Interior material color must be a six-digit hex color.");
  if (collection === "rugs" && !INTERIOR_RUG_PATTERNS.includes(merged.pattern || "solid")) throw new TypeError("Unsupported rug pattern.");
  if(collection==="rugs"&&!INTERIOR_RUG_MATERIALS.includes(merged.material||"wool"))throw new TypeError("Unsupported rug material.");
  if(collection==="rugs"&&!INTERIOR_RUG_EDGE_STYLES.includes(merged.edgeStyle||"bound"))throw new TypeError("Unsupported rug edge style.");
  if(collection==="rugs"&&(!finite(merged.pileHeight??0.5)||(merged.pileHeight??0.5)<0||(merged.pileHeight??0.5)>5))throw new RangeError("Rug pile height must be between 0 and 5 cm.");
  if (collection === "rugs" && (!finite(merged.patternAngle ?? 0) || (merged.patternAngle ?? 0) < 0 || (merged.patternAngle ?? 0) > 360)) throw new RangeError("Rug pattern angle must be between 0 and 360 degrees.");
  if (collection === "rugs" && (!finite(merged.rotation ?? 0) || (merged.rotation ?? 0) < 0 || (merged.rotation ?? 0) > 360)) throw new RangeError("Rug physical rotation must be between 0 and 360 degrees.");
  if (collection === "lights" && !INTERIOR_LIGHT_TYPES.includes(merged.type)) throw new TypeError("Unsupported interior light type.");
  if (collection === "lights" && (![merged.intensity,merged.x,merged.y,merged.z].every(finite) || merged.intensity < 0 || merged.intensity > 2 || merged.x < 0 || merged.x > next.data.room.width || merged.y < 0 || merged.y > next.data.room.length || merged.z <= 0 || merged.z > 20)) throw new RangeError("Light intensity or position is invalid.");
  if (collection === "lights" && !/^#[0-9a-f]{6}$/i.test(merged.color || "")) throw new TypeError("Light color must be a six-digit hex color.");
  if (collection === "materials" && merged.kind === "floor" && !INTERIOR_FLOOR_PATTERNS.includes(merged.pattern || "solid")) throw new TypeError("Unsupported floor pattern.");
  if (collection === "materials" && merged.kind === "wall" && !INTERIOR_WALL_PATTERNS.includes(merged.pattern || "solid")) throw new TypeError("Unsupported wall pattern.");
  if (collection === "materials" && merged.kind === "ceiling" && !INTERIOR_CEILING_PATTERNS.includes(merged.pattern || "solid")) throw new TypeError("Unsupported ceiling pattern.");
  if (collection === "materials" && merged.kind === "floor" && (!finite(merged.repeat ?? 1) || (merged.repeat ?? 1) <= 0 || (merged.repeat ?? 1) > 20)) throw new RangeError("Floor pattern repeat must be between 0 and 20.");
  if (collection === "materials" && merged.kind === "wall" && (!finite(merged.repeat ?? 1) || (merged.repeat ?? 1) <= 0 || (merged.repeat ?? 1) > 20)) throw new RangeError("Wall pattern repeat must be between 0 and 20.");
  if (collection === "materials" && merged.kind === "ceiling" && (!finite(merged.repeat ?? 1) || (merged.repeat ?? 1) <= 0 || (merged.repeat ?? 1) > 20)) throw new RangeError("Ceiling pattern repeat must be between 0 and 20.");
  if (collection === "rugs" && (![merged.x,merged.y,merged.width,merged.depth,merged.repeat,merged.rotation??0].every(finite)||merged.width<=0||merged.depth<=0||merged.repeat<=0||!interiorItemFitsRoom(merged,next.data.room))) throw new RangeError("Updated rug rotated footprint is outside the room or has invalid dimensions.");
  if (collection === "objects" && (![merged.x,merged.y,merged.width,merged.depth,merged.rotation??0].every(finite)||merged.width<=0||merged.depth<=0||!interiorItemFitsRoom(merged,next.data.room))) throw new RangeError("Updated object rotated footprint is outside the room or has invalid dimensions.");
  next.data[collection][next.data[collection].findIndex(entry => entry.id === id)] = merged;
  next.revision++; next.updatedAt = new Date().toISOString(); return next;
}
export function configureInteriorFloorLayout(doc, options = {}) {
  ensure(doc);
  const material=doc.data.materials.find(item=>item.kind==="floor");
  if(!material)throw new Error("Floor material is missing.");
  const installation=options.installation??material.layout?.installation??"straight";
  const tileWidth=options.tileWidth??material.layout?.tileWidth??0.6;
  const tileLength=options.tileLength??material.layout?.tileLength??0.6;
  const jointWidth=options.jointWidth??material.layout?.jointWidth??0.003;
  const orientation=options.orientation??material.layout?.orientation??0;
  const wastePercent=options.wastePercent??material.layout?.wastePercent??10;
  const piecesPerBox=options.piecesPerBox??material.layout?.piecesPerBox??4;
  if(!["straight","diagonal","herringbone"].includes(installation))throw new TypeError("Unsupported floor installation pattern.");
  if(![tileWidth,tileLength].every(finite)||tileWidth<0.05||tileWidth>5||tileLength<0.05||tileLength>5)throw new RangeError("Floor tile or plank dimensions must be between 0.05 and 5 metres.");
  if(!finite(jointWidth)||jointWidth<0||jointWidth>0.05)throw new RangeError("Floor joint width must be between 0 and 0.05 metres.");
  if(!finite(orientation)||orientation<0||orientation>360)throw new RangeError("Floor orientation must be between 0 and 360 degrees.");
  if(!finite(wastePercent)||wastePercent<0||wastePercent>50)throw new RangeError("Flooring waste must be between 0 and 50 percent.");
  if(!Number.isInteger(piecesPerBox)||piecesPerBox<1||piecesPerBox>1000)throw new RangeError("Pieces per box must be an integer between 1 and 1000.");
  const next=clone(doc);next.data.materials.find(item=>item.kind==="floor").layout={installation,tileWidth,tileLength,jointWidth,orientation,wastePercent,piecesPerBox};
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function calculateInteriorFlooringTakeoff(doc) {
  ensure(doc);
  const layout=doc.data.materials.find(item=>item.kind==="floor")?.layout||{};
  const area=doc.data.room.width*doc.data.room.length,tileWidth=layout.tileWidth??0.6,tileLength=layout.tileLength??0.6,tileArea=tileWidth*tileLength;
  const wastePercent=layout.wastePercent??10,piecesPerBox=layout.piecesPerBox??4;
  const pieces=Math.ceil(area/tileArea*(1+wastePercent/100)),boxes=Math.ceil(pieces/piecesPerBox);
  const jointWidth=layout.jointWidth??0.003,jointRows=Math.ceil(doc.data.room.length/(tileLength+jointWidth)),jointColumns=Math.ceil(doc.data.room.width/(tileWidth+jointWidth));
  const groutLength=Math.max(0,(jointRows-1)*doc.data.room.width+(jointColumns-1)*doc.data.room.length);
  return {area,tileArea,tileWidth,tileLength,installation:layout.installation??"straight",orientation:layout.orientation??0,wastePercent,piecesPerBox,pieces,boxes,perimeter:2*(doc.data.room.width+doc.data.room.length),jointWidth,estimatedGroutJointLength:groutLength};
}

export function configureInteriorCeilingLayout(doc, options = {}) {
  ensure(doc);
  const shape=options.shape??"perimeter",coveWidth=options.coveWidth??0.18,drop=options.drop??0.12,levels=options.levels??1,ledChannel=options.ledChannel??true,detailColor=options.detailColor??"#e8dfce";
  if(!["flat","perimeter","floating","double"].includes(shape))throw new TypeError("Unsupported ceiling layout shape.");
  if(!finite(coveWidth)||coveWidth<0.05||coveWidth>0.8)throw new RangeError("Ceiling cove width must be between 0.05 and 0.8 m.");
  if(!finite(drop)||drop<0.02||drop>0.5)throw new RangeError("Ceiling drop must be between 0.02 and 0.5 m.");
  if(!Number.isInteger(levels)||levels<1||levels>3)throw new RangeError("Ceiling levels must be between 1 and 3.");
  if(typeof ledChannel!=="boolean"||!/^#[0-9a-f]{6}$/i.test(detailColor))throw new TypeError("Ceiling lighting option or detail color is invalid.");
  const room=doc.data.room;if(coveWidth*2>=Math.min(room.width,room.length))throw new RangeError("Ceiling cove width is too large for this room.");
  const next=clone(doc),ceiling=next.data.materials.find(item=>item.kind==="ceiling");
  if(!ceiling)throw new Error("Ceiling material is missing.");
  Object.assign(ceiling,{layout:{shape,coveWidth,drop,levels,ledChannel,detailColor}});
  next.revision++;next.updatedAt=new Date().toISOString();return next;
}

export function buildInteriorIsometricScene(doc, { showCeiling = false } = {}) {
  ensure(doc);
  const project = (x,y,z=0) => ({ x: 500 + (x-y)*42, y: 135 + (x+y)*21 - z*42 });
  const pointList = points => points.map(([x,y,z]) => project(x,y,z));
  const faces = [];
  const room = doc.data.room, width=room.width, length=room.length, height=room.wallHeight || 2.8;
  faces.push({id:"room-floor",kind:"floor",label:"الأرضية",fill:doc.data.materials.find(x=>x.kind==="floor")?.color||"#d8c8ad",points:pointList([[0,0,0],[width,0,0],[width,length,0],[0,length,0]])});
  faces.push({id:"room-wall-back",kind:"wall",label:"الجدار الخلفي",fill:doc.data.materials.find(x=>x.kind==="wall")?.color||"#eee9df",points:pointList([[0,0,0],[width,0,0],[width,0,height],[0,0,height]])});
  faces.push({id:"room-wall-side",kind:"wall",label:"الجدار الجانبي",fill:"#d6d0c4",points:pointList([[0,0,0],[0,length,0],[0,length,height],[0,0,height]])});
  if(showCeiling)faces.push({id:"room-ceiling",kind:"ceiling",label:"السقف",fill:doc.data.materials.find(x=>x.kind==="ceiling")?.color||"#f3f0e8",points:pointList([[0,0,height],[width,0,height],[width,length,height],[0,length,height]])});
  if(showCeiling){
    const layout=doc.data.materials.find(x=>x.kind==="ceiling")?.layout||{};
    const inset=Math.min(layout.coveWidth||0.18,Math.min(width,length)*.45),z=height-(layout.drop||.12),detail=layout.detailColor||"#e8dfce";
    if(layout.shape&&layout.shape!=="flat"){
      const x1=inset,x2=width-inset,y1=inset,y2=length-inset;
      const strips=[
        [[0,0,height],[width,0,height],[x2,y1,z],[x1,y1,z]],
        [[width,0,height],[width,length,height],[x2,y2,z],[x2,y1,z]],
        [[width,length,height],[0,length,height],[x1,y2,z],[x2,y2,z]],
        [[0,length,height],[0,0,height],[x1,y1,z],[x1,y2,z]]
      ];
      strips.forEach((points,index)=>faces.push({id:"ceiling-cove-"+index,kind:"ceiling-detail",label:"مجرى جبس بورد",fill:layout.ledChannel?"#f2b36d":detail,points:pointList(points)}));
      if(layout.shape==="floating"||layout.shape==="double")faces.push({id:"ceiling-floating-panel",kind:"ceiling-detail",label:"لوح سقف عائم",fill:detail,points:pointList([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]])});
      if(layout.shape==="double"||layout.levels>1){
        const inner=Math.min(inset*1.7,Math.min(width,length)*.4);
        faces.push({id:"ceiling-inner-panel",kind:"ceiling-detail",label:"المستوى الداخلي للسقف",fill:doc.data.materials.find(x=>x.kind==="ceiling")?.color||"#f3f0e8",points:pointList([[inner,inner,z-.04],[width-inner,inner,z-.04],[width-inner,length-inner,z-.04],[inner,length-inner,z-.04]])});
      }
    }
  }
  for (const rug of doc.data.rugs) {
    const angle=(rug.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=rug.x+rug.width/2,cy=rug.y+rug.depth/2;
    const rugPoint=(dx,dy)=>[cx+dx*c-dy*s,cy+dx*s+dy*c,.025];
    faces.push({id:rug.id,kind:"rug",label:rug.name,fill:rug.color||"#b8a58d",points:pointList([
      rugPoint(-rug.width/2,-rug.depth/2),rugPoint(rug.width/2,-rug.depth/2),
      rugPoint(rug.width/2,rug.depth/2),rugPoint(-rug.width/2,rug.depth/2)
    ])});
  }
  for (const item of doc.data.objects) {
    const angle=(item.rotation||0)*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),cx=item.x+item.width/2,cy=item.y+item.depth/2;
    const corner=(dx,dy,z)=>{const x=cx+dx*c-dy*sn,y=cy+dx*sn+dy*c;return [x,y,z]};
    const z=Number(item.height)||.8,x=item.width/2,y=item.depth/2;
    const p=[corner(-x,-y,0),corner(x,-y,0),corner(x,y,0),corner(-x,y,0)];
    const top=p.map(q=>[q[0],q[1],z]),color=item.properties?.color||(item.type==="furniture"?"#687747":item.type==="fixture"?"#9db9c7":"#e98235");
    faces.push({id:item.id,kind:"object-side",label:item.name,fill:"#59663f",points:pointList([p[1],p[2],top[2],top[1]])});
    faces.push({id:item.id,kind:"object-front",label:item.name,fill:"#7f8e5d",points:pointList([p[2],p[3],top[3],top[2]])});
    faces.push({id:item.id,kind:"object-top",label:item.name,fill:color,points:pointList(top)});
  }
  return { projection:"isometric", faces, room:{width,length,height} };
}


// Detect plan-view collisions between furniture, fixtures and decorations using
// the separating-axis theorem. Rugs are intentionally excluded: furniture may sit on rugs.
export function analyzeInteriorClearances(doc, tolerance = 1e-6) {
  ensure(doc);
  if (!finite(tolerance) || tolerance < 0 || tolerance > 0.1) throw new RangeError("Collision tolerance must be between 0 and 0.1 m.");
  const items = doc.data.objects;
  const corners = item => {
    const angle = (item.rotation || 0) * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    const cx = item.x + item.width / 2, cy = item.y + item.depth / 2;
    return [[-item.width/2,-item.depth/2],[item.width/2,-item.depth/2],[item.width/2,item.depth/2],[-item.width/2,item.depth/2]]
      .map(([x,y]) => [cx + x*c - y*s, cy + x*s + y*c]);
  };
  const project = (points, axis) => {
    const values = points.map(([x,y]) => x*axis[0] + y*axis[1]);
    return [Math.min(...values), Math.max(...values)];
  };
  const collisions = [];
  for (let i=0; i<items.length; i++) for (let j=i+1; j<items.length; j++) {
    const a=items[i], b=items[j], pa=corners(a), pb=corners(b);
    const axes = [];
    for (const polygon of [pa,pb]) for (let k=0;k<4;k++) {
      const p=polygon[k], q=polygon[(k+1)%4], dx=q[0]-p[0], dy=q[1]-p[1], length=Math.hypot(dx,dy);
      if (length>1e-12) axes.push([-dy/length,dx/length]);
    }
    let minimumOverlap=Infinity, separated=false;
    for (const axis of axes) {
      const [amin,amax]=project(pa,axis), [bmin,bmax]=project(pb,axis);
      const overlap=Math.min(amax,bmax)-Math.max(amin,bmin);
      if (overlap<=tolerance) { separated=true; break; }
      minimumOverlap=Math.min(minimumOverlap,overlap);
    }
    if (!separated) collisions.push({
      first:{id:a.id,name:a.name}, second:{id:b.id,name:b.name},
      penetrationDepth:minimumOverlap, severity:minimumOverlap>=0.25?"major":"minor"
    });
  }
  return {valid:collisions.length===0, checkedItems:items.length, collisionCount:collisions.length, collisions};
}

export function calculateInteriorLightingPlan(doc, options = {}) {
  ensure(doc);
  const targetLux=options.targetLux??300,lumensPerFixture=options.lumensPerFixture??2400,utilization=options.utilization??0.65,maintenance=options.maintenance??0.8,powerPerFixture=options.powerPerFixture??24;
  if(!finite(targetLux)||targetLux<50||targetLux>1500)throw new RangeError("Target illuminance must be between 50 and 1500 lux.");
  if(!finite(lumensPerFixture)||lumensPerFixture<100||lumensPerFixture>100000)throw new RangeError("Fixture lumens must be between 100 and 100000.");
  if(!finite(utilization)||utilization<=0||utilization>1)throw new RangeError("Utilization factor must be greater than 0 and at most 1.");
  if(!finite(maintenance)||maintenance<=0||maintenance>1)throw new RangeError("Maintenance factor must be greater than 0 and at most 1.");
  if(!finite(powerPerFixture)||powerPerFixture<0||powerPerFixture>5000)throw new RangeError("Fixture power must be between 0 and 5000 watts.");
  const area=doc.data.room.width*doc.data.room.length,requiredLumens=area*targetLux/(utilization*maintenance),requiredFixtures=Math.ceil(requiredLumens/lumensPerFixture),existingFixtures=doc.data.lights.length,additionalFixtures=Math.max(0,requiredFixtures-existingFixtures),plannedLumens=requiredFixtures*lumensPerFixture*utilization*maintenance,achievedLux=plannedLumens/area;
  return {area,targetLux,lumensPerFixture,utilization,maintenance,powerPerFixture,requiredLumens,requiredFixtures,existingFixtures,additionalFixtures,achievedLux,totalPowerWatts:requiredFixtures*powerPerFixture};
}

export function calculateInteriorRugTakeoff(doc, options = {}) {
  ensure(doc);
  const rollWidth=options.rollWidth??4,rollWastePercent=options.rollWastePercent??10;
  const tileWidth=options.tileWidth??0.5,tileLength=options.tileLength??0.5,tilesPerBox=options.tilesPerBox??20,tileWastePercent=options.tileWastePercent??8;
  for(const [name,value,min,max] of [["Roll width",rollWidth,1,6],["Roll waste",rollWastePercent,0,50],["Tile width",tileWidth,.1,2],["Tile length",tileLength,.1,2],["Tile waste",tileWastePercent,0,50]])if(!finite(value)||value<min||value>max)throw new RangeError(name+" is outside the supported range.");
  if(!Number.isInteger(tilesPerBox)||tilesPerBox<1||tilesPerBox>500)throw new RangeError("Tiles per box must be an integer from 1 to 500.");
  const room=doc.data.room,lanes=Math.ceil(room.width/rollWidth),rollLinearMeters=lanes*room.length,seamLength=Math.max(0,lanes-1)*room.length;
  const roomArea=room.width*room.length,rollPurchasedArea=rollLinearMeters*rollWidth*(1+rollWastePercent/100);
  const rugArea=doc.data.rugs.reduce((sum,rug)=>sum+rug.width*rug.depth,0),rugPieces=doc.data.rugs.length;
  const tileArea=tileWidth*tileLength,tilePieces=Math.ceil(roomArea/tileArea*(1+tileWastePercent/100)),tileBoxes=Math.ceil(tilePieces/tilesPerBox);
  const rugPerimeters=doc.data.rugs.reduce((sum,rug)=>sum+2*(rug.width+rug.depth),0);
  return {roomArea,rollWidth,lanes,rollLinearMeters,seamLength,rollWastePercent,rollPurchasedArea,rugArea,rugPieces,rugPerimeters,tileWidth,tileLength,tileArea,tileWastePercent,tilePieces,tilesPerBox,tileBoxes};
}

export function calculateInteriorAreas(doc) {
  ensure(doc);
  const floor = doc.data.room.width * doc.data.room.length;
  const occupied = doc.data.objects.reduce((sum, item) => sum + item.width * item.depth, 0);
  return { floorArea: floor, ceilingArea: floor, wallArea: 2 * (doc.data.room.width + doc.data.room.length) * (doc.data.room.wallHeight || 2.8), rugArea: doc.data.rugs.reduce((sum, item) => sum + item.width * item.depth, 0), furnitureFootprint: occupied, freeAreaEstimate: Math.max(0, floor - occupied) };
}
export function updateInteriorEstimateRates(doc, patch) {
  ensure(doc);
  const current=doc.data.estimates||{currency:"USD",rates:{floor:0,wall:0,ceiling:0,rug:0,labor:0},wastePercent:0,taxPercent:0};
  const currency=patch.currency??current.currency??"USD",rates={...current.rates,...(patch.rates||{})};
  const wastePercent=patch.wastePercent??current.wastePercent??0,taxPercent=patch.taxPercent??current.taxPercent??0;
  if(!INTERIOR_CURRENCIES.includes(currency))throw new TypeError("Unsupported estimate currency.");
  for(const key of ["floor","wall","ceiling","rug","labor"])if(!finite(rates[key])||rates[key]<0||rates[key]>1000000000)throw new RangeError("Estimate rates must be non-negative finite amounts.");
  for(const [key,value] of [["wastePercent",wastePercent],["taxPercent",taxPercent]])if(!finite(value)||value<0||value>100)throw new RangeError(key+" must be between 0 and 100 percent.");
  const next=clone(doc);next.data.estimates={currency,rates,wastePercent,taxPercent};next.revision++;next.updatedAt=new Date().toISOString();return next;
}
export function calculateInteriorEstimate(doc) {
  ensure(doc);
  const areas=calculateInteriorAreas(doc),estimate=doc.data.estimates||{currency:"USD",rates:{}},rates=estimate.rates||{};
  const floor=areas.floorArea*(rates.floor||0),walls=areas.wallArea*(rates.wall||0),ceiling=areas.ceilingArea*(rates.ceiling||0),rugs=areas.rugArea*(rates.rug||0);
  const objects=doc.data.objects.reduce((sum,item)=>sum+Math.max(0,Number(item.properties?.cost)||0),0);
  const labor=(areas.floorArea+areas.wallArea+areas.ceilingArea+areas.rugArea)*(rates.labor||0);
  const materialsSubtotal=floor+walls+ceiling+rugs,waste=materialsSubtotal*((estimate.wastePercent||0)/100);
  const subtotal=materialsSubtotal+waste+objects+labor,tax=subtotal*((estimate.taxPercent||0)/100);
  return {currency:estimate.currency||"USD",areas,breakdown:{floor,walls,ceiling,rugs,objects,labor,waste,tax,subtotal},total:subtotal+tax};
}

export function validateInteriorModel(doc) {
  ensure(doc);
  const errors = [], ids = new Set();
  for (const [collection, items] of [["objects", doc.data.objects], ["rugs", doc.data.rugs], ["materials", doc.data.materials], ["lights", doc.data.lights]]) for (const item of items) {
    if (ids.has(item.id)) errors.push("Duplicate interior id: " + item.id);
    ids.add(item.id);
  }
  const area = calculateInteriorAreas(doc);
  if (area.furnitureFootprint > area.floorArea + 1e-8) errors.push("Furniture footprint exceeds floor area.");
  return { valid: errors.length === 0, errors, area };
}


// Bounded, immutable edit history shared by the Interior Studio controls.
export function createInteriorHistory(initialDocument, limit = 50) {
  ensure(initialDocument);
  if (!Number.isInteger(limit) || limit < 2 || limit > 500) throw new RangeError("History limit must be an integer from 2 to 500.");
  const cloneSnapshot = value => clone(value);
  const snapshots = [cloneSnapshot(initialDocument)];
  let index = 0;
  return {
    push(document) {
      ensure(document);
      const next = cloneSnapshot(document);
      if (JSON.stringify(next) === JSON.stringify(snapshots[index])) return false;
      snapshots.splice(index + 1);
      snapshots.push(next);
      if (snapshots.length > limit) snapshots.shift();
      index = snapshots.length - 1;
      return true;
    },
    undo() { if (index === 0) return null; index -= 1; return cloneSnapshot(snapshots[index]); },
    redo() { if (index >= snapshots.length - 1) return null; index += 1; return cloneSnapshot(snapshots[index]); },
    current() { return cloneSnapshot(snapshots[index]); },
    get canUndo() { return index > 0; },
    get canRedo() { return index < snapshots.length - 1; },
    get length() { return snapshots.length; }
  };
}


const renderEscape=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[char]));
const renderColor=value=>/^#[0-9a-f]{6}$/i.test(String(value||""))?String(value):"#b8ad99";
export const INTERIOR_RENDER_QUALITY=Object.freeze(["draft","standard","high"]);
export const INTERIOR_RENDER_ENVIRONMENTS=Object.freeze(["day","sunset","night","studio"]);
export const INTERIOR_RENDER_CAMERAS=Object.freeze(["isometric","wide","front","top"]);
export function createInteriorRenderSettings(options={}){const settings={quality:options.quality||"high",environment:options.environment||"day",camera:options.camera||"isometric",exposure:options.exposure??0,ambient:options.ambient??.42,shadows:options.shadows!==false,showCeiling:options.showCeiling===true};if(!INTERIOR_RENDER_QUALITY.includes(settings.quality)||!INTERIOR_RENDER_ENVIRONMENTS.includes(settings.environment)||!INTERIOR_RENDER_CAMERAS.includes(settings.camera)||!finite(settings.exposure)||settings.exposure< -3||settings.exposure>3||!finite(settings.ambient)||settings.ambient<0||settings.ambient>1)throw new RangeError("Invalid interior render settings.");return settings}
export function renderInteriorVraySvg(doc,options={}){ensure(doc);const settings=createInteriorRenderSettings(options),scene=buildInteriorIsometricScene(doc,{showCeiling:settings.showCeiling}),env={day:{sky:"#dce7eb",ambient:"#fff8e9",sun:"#fff0c4",strength:.9},sunset:{sky:"#e7c2a3",ambient:"#f7d9bb",sun:"#f5a66c",strength:.65},night:{sky:"#293449",ambient:"#8799c0",sun:"#b3c9f5",strength:.25},studio:{sky:"#d9d5cf",ambient:"#ffffff",sun:"#ffffff",strength:.8}}[settings.environment],quality={draft:{blur:2,texture:0,detail:0},standard:{blur:4,texture:.12,detail:1},high:{blur:7,texture:.24,detail:2}}[settings.quality],exposure=Math.pow(2,settings.exposure),room=doc.data.room,floor=doc.data.materials.find(x=>x.kind==="floor")||{},wall=doc.data.materials.find(x=>x.kind==="wall")||{},ceiling=doc.data.materials.find(x=>x.kind==="ceiling")||{},faces=scene.faces;
const gradient=(id,a,b)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
const objectPatterns=doc.data.objects.map(item=>{const id="finish-"+String(item.id).replace(/[^a-zA-Z0-9_-]/g,""),finish=item.properties?.finish||"paint",base=renderColor(item.properties?.color),motif=finish==="wood"?'<path d="M0 6H32 M0 15H32 M0 25H32" stroke="#684c32" stroke-opacity=".28" fill="none"/>':finish==="marble"||finish==="granite"?'<path d="M-4 24L12 8L19 15L35 -1 M-3 32L8 21" stroke="#ffffff" stroke-opacity=".42" stroke-width="2" fill="none"/>':finish==="fabric"||finish==="leather"?'<path d="M0 0L32 32 M32 0L0 32" stroke="#ffffff" stroke-opacity=".18" stroke-width=".8"/>':finish==="glass"?'<path d="M4 28L28 4" stroke="#ffffff" stroke-opacity=".72" stroke-width="3"/>':finish==="stainless"?'<path d="M0 5H32 M0 12H32 M0 19H32 M0 26H32" stroke="#ffffff" stroke-opacity=".42"/>':finish==="ceramic"||finish==="laminate"?'<path d="M0 0H32V32H0Z M16 0V32 M0 16H32" stroke="#ffffff" stroke-opacity=".2" fill="none"/>':"";return'<pattern id="'+id+'" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="'+base+'"/>'+motif+'</pattern>'}).join("");const defs=['<defs>',gradient("render-floor",renderColor(floor.color),"#8c806e"),gradient("render-wall",renderColor(wall.color),"#a49b8d"),gradient("render-ceiling",renderColor(ceiling.color),"#b9b3a8"),gradient("render-object","#d7c6a9","#625c50"),objectPatterns,'<radialGradient id="render-glow"><stop offset="0" stop-color="#fff5c9" stop-opacity=".85"/><stop offset="1" stop-color="#fff5c9" stop-opacity="0"/></radialGradient>','<filter id="render-shadow" x="-35%" y="-35%" width="180%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="'+quality.blur+'" result="blur"/><feOffset in="blur" dx="7" dy="9" result="offset"/><feComponentTransfer in="offset" result="shadow"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>','<pattern id="render-floor-texture" width="'+(settings.quality==="high"?34:58)+'" height="'+(settings.quality==="high"?34:58)+'" patternUnits="userSpaceOnUse"><path d="M0 0H34 M0 0V34" stroke="#766d60" stroke-opacity="'+quality.texture+'" stroke-width="1"/></pattern>','</defs>'].join("");
const bg=env.sky,ordered=faces.slice().sort((a,b)=>{const depth=f=>f.points.reduce((sum,p)=>sum+p.y,0)/f.points.length;return depth(a)-depth(b)}),poly=(face,index)=>{const points=face.points.map(p=>p.x+","+p.y).join(" "),fill=face.kind==="floor"?"url(#render-floor)":face.kind==="wall"?"url(#render-wall)":face.kind==="ceiling"?"url(#render-ceiling)":face.kind==="object-top"?"url(#finish-"+String(face.id).replace(/[^a-zA-Z0-9_-]/g,"")+")":face.kind.startsWith("object")?"url(#render-object)":renderColor(face.fill),opacity=face.kind==="ceiling"?.22:face.kind==="wall"?.84:face.kind==="rug"?.98:.96;return'<polygon points="'+points+'" fill="'+fill+'" fill-opacity="'+opacity+'" stroke="#514d43" stroke-opacity=".42" stroke-width="'+(settings.quality==="high"?1.25:1.8)+'"'+(settings.shadows&&face.kind.startsWith("object")?' filter="url(#render-shadow)"':"")+'><title>'+renderEscape(face.label)+'</title></polygon>'+(face.kind==="floor"?'<polygon points="'+points+'" fill="url(#render-floor-texture)" opacity="'+quality.texture+'"/>':"")};
const lightMarks=doc.data.lights.map(light=>{const p={x:500+(light.x-light.y)*42,y:135+(light.x+light.y)*21-(light.z||2.8)*42};const radius=38+Number(light.intensity||.5)*55;return'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+radius+'" fill="url(#render-glow)" opacity="'+Math.min(1,Number(light.intensity||.5)*(.3+settings.ambient*.7))+'"/><circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="'+renderColor(light.color||"#ffe7a6")+'" stroke="#78694c" stroke-width="1"/>'}).join("");
const transform=settings.camera==="front"?"translate(0 95) scale(1 .78)":settings.camera==="wide"?"translate(-25 -15) scale(1.08 1.02)":settings.camera==="top"?"translate(55 90) rotate(-24 500 360) scale(1 .78)":"";
const title=renderEscape(doc.title||"مشروع التصميم الداخلي"),meta=settings.quality.toUpperCase()+" · "+settings.environment.toUpperCase()+" · "+settings.camera.toUpperCase();
const exposureOverlay=settings.exposure>0?'<rect width="1000" height="720" fill="#ffffff" opacity="'+(settings.exposure*.035)+'"/>':settings.exposure<0?'<rect width="1000" height="720" fill="#17202b" opacity="'+(-settings.exposure*.035)+'"/>':"";const ambientOverlay='<rect width="1000" height="720" fill="#fff3d8" opacity="'+(settings.ambient*.045)+'"/>';return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 720" role="img" aria-label="LOVA Interior physically inspired visualization"><defs>'+defs.slice(6,-7)+'</defs><rect width="1000" height="720" fill="'+bg+'"/><path d="M0 590 Q500 520 1000 590 V720 H0Z" fill="'+(settings.environment==="night"?"#26303b":"#c7c1b4")+'" opacity=".35"/><g transform="'+transform+'">'+ordered.map(poly).join("")+lightMarks+'</g>'+ambientOverlay+exposureOverlay+'<rect x="18" y="18" width="964" height="54" rx="10" fill="#ffffff" fill-opacity=".72"/><text x="38" y="43" font-size="18" fill="#414638" font-weight="700">'+title+'</text><text x="38" y="61" font-size="10" fill="#667052">'+meta+' · '+room.width+' × '+room.length+' m</text><text x="966" y="694" text-anchor="end" font-size="10" fill="#657052">LOVA Render Studio · illustrative lighting approximation</text></svg>'}
