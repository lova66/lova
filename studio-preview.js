const $=id=>document.getElementById(id);
const svgNS="http://www.w3.org/2000/svg";
const specialties=[["architecture","الهندسة المعمارية"],["interior-design","التصميم الداخلي والديكور"],["civil-structural","الهندسة المدنية والإنشائية"],["landscape","الحدائق والمناظر الطبيعية"],["graphic-design","التصميم الجرافيكي"],["brand-identity","الشعارات والهوية البصرية"],["software-development","البرمجة وتطوير التطبيقات"],["agriculture","الزراعة"],["health-sciences","الطب والعلوم الصحية"],["natural-sciences","العلوم الطبيعية"],["mechanical-engineering","الهندسة الميكانيكية"],["electrical-electronics","الهندسة الكهربائية والإلكترونية"],["industrial-engineering","الهندسة الصناعية"],["environment-energy","البيئة والطاقة"],["product-design","التصميم الصناعي والمنتجات"],["fashion-design","الأزياء"],["photography","التصوير الفوتوغرافي"],["arts-drawing","الفنون والرسم"],["film-production","السينما والإنتاج المرئي"],["education","التعليم"],["game-development","تطوير الألعاب"],["business-marketing","الأعمال والتسويق"],["transport-automotive","النقل والسيارات"],["geography-urban-planning","الجغرافيا والتخطيط الحضري"]];
const softwareBySpecialty={
  "architecture": [
    "AutoCAD",
    "3ds Max",
    "SketchUp",
    "Revit",
    "Rhino + Grasshopper",
    "Archicad",
    "Twinmotion/Enscape/D5"
  ],
  "interior-design": [
    "3ds Max + V-Ray",
    "AutoCAD",
    "SketchUp",
    "Revit",
    "Blender",
    "Enscape",
    "Twinmotion",
    "Chief Architect"
  ],
  "civil-structural": [
    "AutoCAD",
    "ETABS",
    "SAP2000",
    "Civil 3D",
    "Revit",
    "Tekla Structures",
    "InfraWorks",
    "Robot Structural Analysis"
  ],
  "landscape": [
    "AutoCAD",
    "SketchUp",
    "3ds Max",
    "ArcGIS",
    "Lumion",
    "Twinmotion",
    "Land F/X",
    "Vectorworks Landmark"
  ],
  "graphic-design": [
    "Photoshop",
    "Illustrator",
    "InDesign",
    "CorelDRAW",
    "Affinity Designer",
    "Figma",
    "Canva Pro"
  ],
  "brand-identity": [
    "Illustrator",
    "Photoshop",
    "CorelDRAW",
    "Affinity Designer",
    "Figma"
  ],
  "software-development": [
    "VS Code",
    "Visual Studio",
    "IntelliJ",
    "Android Studio",
    "Git",
    "Cursor/Windsurf",
    "Flutter",
    "Docker",
    "GitHub Copilot"
  ],
  "agriculture": [
    "AutoCAD",
    "ArcGIS/QGIS",
    "Excel",
    "SPSS",
    "CropWatch",
    "DSSAT",
    "Google Earth Engine"
  ],
  "health-sciences": [
    "Complete Anatomy",
    "SPSS",
    "Excel",
    "MATLAB",
    "Visible Body",
    "3D Organon",
    "Anki"
  ],
  "natural-sciences": [
    "ChemDraw",
    "MATLAB",
    "OriginLab",
    "SPSS",
    "Excel",
    "Avogadro",
    "Python (SciPy)",
    "Jupyter",
    "Gaussian/ORCA"
  ],
  "mechanical-engineering": [
    "SolidWorks",
    "AutoCAD",
    "ANSYS",
    "MATLAB",
    "Fusion 360",
    "Onshape",
    "FreeCAD",
    "Siemens NX"
  ],
  "electrical-electronics": [
    "MATLAB/Simulink",
    "Multisim",
    "Proteus",
    "AutoCAD Electrical",
    "KiCad",
    "LTspice",
    "Fusion Electronics",
    "LabVIEW"
  ],
  "industrial-engineering": [
    "AutoCAD",
    "SolidWorks",
    "Excel",
    "MATLAB",
    "Fusion 360",
    "Arena Simulation",
    "Minitab",
    "FlexSim"
  ],
  "environment-energy": [
    "AutoCAD",
    "MATLAB",
    "ArcGIS/QGIS",
    "Excel",
    "EPANET",
    "HOMER",
    "RETScreen",
    "OpenLCA"
  ],
  "product-design": [
    "SolidWorks",
    "AutoCAD",
    "3ds Max",
    "KeyShot",
    "Fusion 360",
    "Rhino",
    "Blender",
    "Onshape"
  ],
  "fashion-design": [
    "Illustrator",
    "Photoshop",
    "CLO 3D",
    "Marvelous Designer",
    "Browzwear"
  ],
  "photography": [
    "Photoshop",
    "Lightroom",
    "Capture One",
    "Darktable",
    "Affinity Photo"
  ],
  "arts-drawing": [
    "Photoshop",
    "Illustrator",
    "CorelDRAW",
    "Procreate",
    "Clip Studio Paint",
    "Krita",
    "Blender"
  ],
  "film-production": [
    "Premiere Pro",
    "After Effects",
    "Photoshop",
    "DaVinci Resolve",
    "Final Cut Pro",
    "Blender",
    "Unreal Engine"
  ],
  "education": [
    "PowerPoint",
    "Canva",
    "Moodle",
    "Excel",
    "Articulate Storyline",
    "H5P",
    "Notion",
    "Figma"
  ],
  "game-development": [
    "Unity",
    "Unreal Engine",
    "Blender",
    "Photoshop",
    "Godot",
    "Cascadeur"
  ],
  "business-marketing": [
    "Excel",
    "PowerPoint",
    "SPSS",
    "Canva",
    "Power BI",
    "Google Analytics",
    "Notion",
    "Meta Business Suite"
  ],
  "transport-automotive": [
    "AutoCAD",
    "SolidWorks",
    "MATLAB",
    "Fusion 360",
    "ANSYS",
    "CarSim",
    "Siemens NX"
  ],
  "geography-urban-planning": [
    "ArcGIS",
    "QGIS",
    "AutoCAD",
    "Civil 3D",
    "ArcGIS Pro",
    "CityEngine",
    "InfraWorks",
    "Google Earth Engine"
  ]
};
const previewPrograms=[
 {id:"cad2d",name:"محرر الرسم الهندسي CAD ثنائي الأبعاد",specialties:["architecture","interior-design","civil-structural","mechanical-engineering","electrical-electronics","industrial-engineering","product-design","landscape","transport-automotive","geography-urban-planning"],available:true},
 {id:"architecture",name:"LOVA Architecture Studio",specialties:["architecture"]},
 {id:"interior",name:"LOVA Interior Design Studio",specialties:["interior-design"]},
 {id:"civil",name:"LOVA Civil & Structural Studio",specialties:["civil-structural"]},
 {id:"mechanical",name:"LOVA Mechanical Engineering Studio",specialties:["mechanical-engineering"]},
 {id:"electrical",name:"LOVA Electrical & Electronics Studio",specialties:["electrical-electronics"]},
 {id:"graphic",name:"LOVA Graphic Design Studio",specialties:["graphic-design"]},
 {id:"brand",name:"LOVA Brand Identity Studio",specialties:["brand-identity"]},
 {id:"photo",name:"LOVA Photography Studio",specialties:["photography"]},
 {id:"agriculture",name:"LOVA Agriculture Studio",specialties:["agriculture"]}
];
function renderProgramCatalog(){
 const select=$("programSelect"),names=$("softwareNames"),status=$("programAvailability");
 if(!select||!names||!status)return;
 const programs=previewPrograms.filter(p=>p.specialties.includes(state.specialty));
 select.replaceChildren();
 programs.forEach(p=>{const option=document.createElement("option");option.value=p.id;option.textContent=p.available?p.name:p.name+" — قيد الربط بهذه المعاينة";option.disabled=!p.available;select.append(option)});
 const active=programs.find(p=>p.available);
 if(active){select.value=active.id;status.textContent="متاح في هذه المعاينة: أدوات الرسم الأساسية والحفظ المحلي وتصدير SVG."}
 else{select.value="";status.textContent="لا يوجد برنامج تخصصي موصول بهذه المعاينة حتى الآن؛ لن نعرض أدوات غير عاملة."}
 names.replaceChildren();(softwareBySpecialty[state.specialty]||[]).forEach(name=>{const li=document.createElement("li");li.textContent=name;names.append(li)});
}
const storageKey="lova.studio.preview.v1";
let state={items:[],selected:null,tool:"select",zoom:1,undo:[],redo:[],specialty:"architecture"};
let drag=null,toastTimer;
const svg=$("drawingCanvas");
function uid(){return "e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),1900)}
function snapshot(){state.undo.push(JSON.stringify(state.items));if(state.undo.length>60)state.undo.shift();state.redo=[]}
function setStatus(text){$("saveState").textContent=text}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({items:state.items,specialty:state.specialty,title:$("projectTitle").textContent}));setStatus("تم الحفظ على الجهاز");notify("تم حفظ المشروع محلياً");return true}catch(e){setStatus("تعذر الحفظ");notify("تعذر الحفظ: مساحة التخزين غير متاحة");return false}}
function load(){try{const v=JSON.parse(localStorage.getItem(storageKey)||"null");if(v&&Array.isArray(v.items)){state.items=v.items.filter(x=>x&&typeof x.id==="string"&&["rect","line","wall","text","door","window","room"].includes(x.type));state.specialty=specialties.some(s=>s[0]===v.specialty)?v.specialty:"architecture";if(typeof v.title==="string")$("projectTitle").textContent=v.title}}catch(e){notify("تعذر قراءة النسخة المحلية، بدأنا ملفاً جديداً")}}
function createItem(type,x,y,w,h){return{id:uid(),type,name:({rect:"مستطيل",line:"خط",wall:"جدار",text:"نص",door:"باب",window:"نافذة",room:"غرفة"})[type],x,y,w,h,color:type==="door"?"#e98235":"#687747",text:type==="text"?"نص توضيحي":""}}
function element(tag,attrs={}){const n=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n}
function render(){svg.replaceChildren();const defs=element("defs");const pattern=element("pattern",{id:"grid",width:25,height:25,patternUnits:"userSpaceOnUse"});pattern.append(element("path",{d:"M 25 0 L 0 0 0 25",fill:"none",stroke:"#edf0e9","stroke-width":1}));defs.append(pattern);svg.append(defs,element("rect",{x:0,y:0,width:1000,height:650,fill:"url(#grid)"}));for(const item of state.items){const g=element("g",{class:"drawing-element"+(item.id===state.selected?" selected":""),tabindex:0,"data-id":item.id});let shape;if(item.type==="line")shape=element("line",{x1:item.x,y1:item.y,x2:item.x+item.w,y2:item.y+item.h,stroke:item.color,"stroke-width":3});else if(item.type==="text"){shape=element("text",{x:item.x,y:item.y+22,fill:item.color,"font-size":22});shape.textContent=item.text||item.name}else{shape=element("rect",{x:item.x,y:item.y,width:item.w,height:item.h,rx:item.type==="door"?2:0,fill:item.type==="wall"?"#dfe5d4":item.type==="window"?"#e8f0ed":"#68774714",stroke:item.color,"stroke-width":item.type==="wall"?8:2,class:"shape"});if(item.type==="door")g.append(element("path",{d:`M ${item.x} ${item.y+item.h} A ${item.w} ${item.h} 0 0 1 ${item.x+item.w} ${item.y}`,fill:"none",stroke:item.color,"stroke-width":1.5}));if(item.type==="window")g.append(element("line",{x1:item.x,y1:item.y+item.h/2,x2:item.x+item.w,y2:item.y+item.h/2,stroke:item.color,"stroke-width":2}))}shape.classList.add("shape");g.append(shape);if(item.id===state.selected&&item.type!=="line"&&item.type!=="text")g.append(element("rect",{x:item.x-5,y:item.y-5,width:item.w+10,height:item.h+10,fill:"none",stroke:"#e98235","stroke-dasharray":"5 4"}));g.addEventListener("pointerdown",e=>{if(state.tool!=="select")return;e.stopPropagation();selectItem(item.id);snapshot();const p=point(e);drag={id:item.id,dx:p.x-item.x,dy:p.y-item.y};svg.setPointerCapture(e.pointerId)});g.addEventListener("keydown",e=>{if(e.key==="Enter")selectItem(item.id)});svg.append(g)}$("elementCount").textContent=state.items.length+" عناصر";$("layerCount").textContent=state.items.length;renderLayers();renderInspector()}
function point(e){const r=svg.getBoundingClientRect();return{x:Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000)),y:Math.max(0,Math.min(650,(e.clientY-r.top)/r.height*650))}}
function selectItem(id){state.selected=id;render();const item=state.items.find(x=>x.id===id);$("selectionStatus").textContent=item?item.name+" محدد":"لا يوجد عنصر محدد"}
function renderLayers(){const list=$("layerList");list.replaceChildren();[...state.items].reverse().forEach(item=>{const row=document.createElement("div");row.className="layer-row"+(item.id===state.selected?" active":"");const name=document.createElement("span");name.textContent=item.name;const type=document.createElement("small");type.textContent=item.type;const btn=document.createElement("button");btn.textContent="تحديد";btn.addEventListener("click",()=>selectItem(item.id));row.append(name,type,btn);list.append(row)})}
function renderInspector(){const item=state.items.find(x=>x.id===state.selected);$("emptyInspector").hidden=!!item;$("elementInspector").hidden=!item;if(!item)return;for(const [id,key] of [["elementName","name"],["elementWidth","w"],["elementHeight","h"],["elementX","x"],["elementY","y"],["elementColor","color"]])$(id).value=item[key]??""}
function updateSelected(key,value){const item=state.items.find(x=>x.id===state.selected);if(!item)return;snapshot();item[key]=["w","h","x","y"].includes(key)?Number(value):value;render()}
function add(type,x=360,y=220,w=180,h=120){snapshot();const item=createItem(type,x,y,w,h);state.items.push(item);state.selected=item.id;render();$("selectionStatus").textContent=item.name+" محدد";setStatus("تغييرات غير محفوظة")}
function undo(){if(!state.undo.length){notify("لا توجد خطوة للتراجع");return}state.redo.push(JSON.stringify(state.items));state.items=JSON.parse(state.undo.pop());state.selected=null;render();setStatus("تغييرات غير محفوظة")}
function redo(){if(!state.redo.length){notify("لا توجد خطوة للإعادة");return}state.undo.push(JSON.stringify(state.items));state.items=JSON.parse(state.redo.pop());render();setStatus("تغييرات غير محفوظة")}
function setTool(tool){state.tool=tool;document.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.tool===tool));$("contextLabel").textContent="أداة "+({select:"التحديد",rect:"المستطيل",line:"الخط",wall:"الجدار",text:"النص",measure:"القياس"})[tool]+" · جاهز"}
function svgExport(){const clone=svg.cloneNode(true);clone.querySelectorAll(".selected").forEach(g=>g.classList.remove("selected"));clone.setAttribute("xmlns",svgNS);const data=new Blob([new XMLSerializer().serializeToString(clone)],{type:"image/svg+xml;charset=utf-8"});const url=URL.createObjectURL(data);const a=document.createElement("a");a.href=url;a.download="lova-drawing.svg";a.click();URL.revokeObjectURL(url);notify("تم تصدير ملف SVG")}
function changeTab(tab){for(const [name,id] of [["properties","propertiesTab"],["layers","layersTab"],["project","projectTab"]])$(id).hidden=name!==tab;document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("selected",b.dataset.tab===tab))}
function updateAdaptiveLayout(){const width=window.innerWidth;const layout=width<=760?"phone":width<=1100?"tablet":"desktop";document.body.dataset.layout=layout;document.body.dataset.orientation=window.matchMedia("(orientation: portrait)").matches?"portrait":"landscape";document.documentElement.style.setProperty("--lova-viewport-height",window.visualViewport?window.visualViewport.height+"px":window.innerHeight+"px")}
function init(){updateAdaptiveLayout();window.addEventListener("resize",updateAdaptiveLayout,{passive:true});window.addEventListener("orientationchange",()=>requestAnimationFrame(updateAdaptiveLayout),{passive:true});if(window.visualViewport)window.visualViewport.addEventListener("resize",updateAdaptiveLayout,{passive:true});specialties.forEach(([id,name])=>{const o=document.createElement("option");o.value=id;o.textContent=name;$("specialtySelect").append(o)});load();$("specialtySelect").value=state.specialty;renderProgramCatalog();render();$("specialtySelect").addEventListener("change",e=>{state.specialty=e.target.value;renderProgramCatalog();setStatus("تغييرات غير محفوظة");notify("تم تغيير سياق التخصص")});$("programSelect").addEventListener("change",()=>{if($("programSelect").value==="cad2d"){setTool("select");notify("تم اختيار محرر الرسم الهندسي CAD ثنائي الأبعاد")}});document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>setTool(b.dataset.tool)));document.querySelectorAll("[data-insert]").forEach(b=>b.addEventListener("click",()=>add(b.dataset.insert)));document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{const a=b.dataset.action;if(a==="undo")undo();if(a==="redo")redo();if(a==="zoomIn"||a==="zoomOut"){state.zoom=Math.max(.5,Math.min(1.5,state.zoom+(a==="zoomIn"?.1:-.1)));$("drawingSheet").style.transform="scale("+state.zoom+")";$("zoomLabel").textContent=Math.round(state.zoom*100)+"%"}if(a==="fit"){state.zoom=1;$("drawingSheet").style.transform="";$("zoomLabel").textContent="100%"}}));svg.addEventListener("pointerdown",e=>{if(e.target.closest(".drawing-element"))return;const p=point(e);if(state.tool==="select"){selectItem(null);return}if(state.tool==="measure"){notify("نقطة القياس "+Math.round(p.x)+", "+Math.round(p.y));return}if(state.tool==="line")add("line",p.x,p.y,120,0);else if(state.tool==="text")add("text",p.x,p.y,0,0);else add(state.tool,p.x,p.y,state.tool==="wall"?220:150,state.tool==="wall"?12:100)});svg.addEventListener("pointermove",e=>{const p=point(e);$("cursorStatus").textContent="X: "+Math.round(p.x)+"  Y: "+Math.round(p.y);if(drag){const item=state.items.find(x=>x.id===drag.id);if(item){item.x=Math.round(p.x-drag.dx);item.y=Math.round(p.y-drag.dy);render()}}});svg.addEventListener("pointerup",()=>{if(drag){drag=null;setStatus("تغييرات غير محفوظة")}});for(const [id,key] of [["elementName","name"],["elementWidth","w"],["elementHeight","h"],["elementX","x"],["elementY","y"],["elementColor","color"]])$(id).addEventListener("change",e=>updateSelected(key,e.target.value));$("deleteElement").addEventListener("click",()=>{if(!state.selected)return;snapshot();state.items=state.items.filter(x=>x.id!==state.selected);state.selected=null;render();setStatus("تغييرات غير محفوظة")});$("saveBtn").addEventListener("click",save);$("exportBtn").addEventListener("click",svgExport);$("resetBtn").addEventListener("click",()=>{if(!confirm("إعادة ضبط لوحة الرسم؟ سيتم حذف عناصر هذا النموذج المحلي فقط."))return;snapshot();state.items=[];state.selected=null;render();setStatus("تغييرات غير محفوظة")});document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>changeTab(b.dataset.tab)));$("toggleLeft").addEventListener("click",()=>{const hidden=$("leftPanel").classList.toggle("hidden-panel");$("toggleLeft").setAttribute("aria-expanded",String(!hidden));});$("toggleRight").addEventListener("click",()=>{const hidden=$("rightPanel").classList.toggle("hidden-panel");$("toggleRight").setAttribute("aria-expanded",String(!hidden));});$("projectTitle").addEventListener("input",()=>setStatus("تغييرات غير محفوظة"));document.querySelectorAll("[data-menu]").forEach(b=>b.addEventListener("click",()=>{const m=b.dataset.menu;if(m==="file")notify("استخدم حفظ أو تصدير SVG من الشريط العلوي");else if(m==="edit")notify("التراجع والإعادة متاحان في الشريط السريع");else if(m==="view")notify("يمكن إخفاء اللوحات وتغيير التكبير");else if(m==="insert")notify("اختر عنصراً من مكتبة العناصر");else notify("هذا نموذج معاينة أولي قابل للاختبار")}));window.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();save()}if(e.key==="Delete"&&state.selected&&document.activeElement.tagName!=="INPUT"){snapshot();state.items=state.items.filter(x=>x.id!==state.selected);state.selected=null;render();setStatus("تغييرات غير محفوظة")}});setTool("select")}
init();
