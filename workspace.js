const $=id=>document.getElementById(id);
const workspacePanelButtons=[...document.querySelectorAll("[data-workspace-panel]")];
function closeWorkspaceMobilePanels(){
 workspacePanelButtons.forEach(button=>{
  const panel=$(button.dataset.workspacePanel);
  panel?.classList.remove("is-open");
  button.setAttribute("aria-expanded","false");
 });
}
workspacePanelButtons.forEach(button=>button.addEventListener("click",()=>{
 const panel=$(button.dataset.workspacePanel);
 const shouldOpen=!!panel&&!panel.classList.contains("is-open");
 closeWorkspaceMobilePanels();
 if(shouldOpen){panel.classList.add("is-open");button.setAttribute("aria-expanded","true")}
}));
document.addEventListener("keydown",event=>{
 if(event.key==="Escape")closeWorkspaceMobilePanels();
});
const specialties=[
["architecture","العمارة والتصميم المعماري","معماري","متر","مسقط / واجهات / قطاعات",["تحديد","جدار","باب","نافذة","غرفة","قياس","نص","خط"],["مخطط معماري","واجهة","قطاع","كتلة ثلاثية الأبعاد"],["جدران","فتحات","أبواب","نوافذ","أثاث","مواد"]],
["interior-design","التصميم الداخلي والديكور","داخلي","متر","تخطيط / تأثيث / خامات",["تحديد","غرفة","أثاث","إضاءة","خامة","قياس","نص","خط"],["مخطط توزيع","لوحة خامات","مشهد داخلي"],["أثاث","إضاءة","أرضيات","جدران","أقمشة","ألوان"]],
["civil-structural","الهندسة المدنية والإنشائية","إنشائي","متر","محاور / قطاعات / تسليح",["تحديد","محور","كمرة","عمود","قاعدة","قياس","نص","خط"],["مخطط إنشائي","شبكة محاور","تفاصيل تسليح"],["خرسانة","حديد تسليح","قطاعات","أحمال"]],
["landscape","تنسيق الحدائق والمناظر الطبيعية","لاندسكيب","متر","مخطط موقع / زراعة / ري",["تحديد","مسار","منطقة زراعة","شجرة","ماء","قياس","نص","خط"],["مخطط موقع","توزيع نباتي","شبكة ري"],["نباتات","أشجار","ممرات","مياه","إنارة"]],
["graphic-design","التصميم الجرافيكي","جرافيك","px","لوحة / ملصق / منشور",["تحديد","مستطيل","دائرة","نص","صورة","فرشاة","خط","لون"],["لوحة تصميم","ملصق","منشور رقمي"],["أشكال","خطوط","ألوان","شبكات","أيقونات"]],
["brand-identity","الشعارات والهوية البصرية","هوية","px","شعار / دليل هوية / تطبيقات",["تحديد","مسار","شكل","نص","رمز","لون","محاذاة","خط"],["تصميم شعار","لوحة هوية","دليل استخدام"],["رموز","خطوط","لوحات لونية","قوالب"]],
["software-development","البرمجة وتطوير البرمجيات","برمجة","ملف","محرر / مخطط / اختبار",["ملف","مكوّن","واجهة","قاعدة بيانات","API","اختبار","ملاحظة","رابط"],["مخطط معماري","تدفق بيانات","خريطة واجهة"],["مكونات","قوالب","مخططات","ملاحظات تقنية"]],
["agriculture","الزراعة والعلوم الزراعية","زراعة","هكتار","مخطط حقل / ري / محاصيل",["تحديد","قطعة أرض","محصول","مصدر مياه","مسار ري","قياس","نص","ملاحظة"],["مخطط حقل","توزيع محاصيل","شبكة ري"],["محاصيل","تربة","ري","معدات"]],
["health-sciences","العلوم الصحية والطبية","صحي","وحدة","مخطط / سجل / تعليم",["تحديد","قسم","عنصر توضيحي","تسمية","سهم","قياس","ملاحظة","رسم"],["مخطط تعليمي","لوحة تشريحية","سير عمل"],["رموز طبية","تسميات","مخططات","مراجع"]],
["natural-sciences","العلوم الطبيعية والمخبرية","مختبر","وحدة","مخطط تجربة / بيانات / رسم",["تحديد","عينة","أداة","بيانات","محور","قياس","ملاحظة","رسم"],["مخطط تجربة","رسم بياني","تخطيط مختبر"],["عينات","أدوات","محاور","جداول"]],
["mechanical-engineering","الهندسة الميكانيكية","ميكانيك","مم","رسم تجميعي / أجزاء / قياس",["تحديد","جزء","محور","ثقب","وصلة","قياس","نص","خط"],["رسم جزء","تجميع","مخطط ميكانيكي"],["أجزاء","وصلات","محامل","مواد"]],
["electrical-electronics","الهندسة الكهربائية والإلكترونية","كهرباء","V / A / mm","مخطط / دائرة / لوحة",["تحديد","مقاومة","مكثف","مصدر","أرضي","سلك","قياس","نص"],["مخطط أحادي الخط","دائرة إلكترونية","تخطيط PCB"],["رموز كهربائية","مكونات","موصلات","شبكات"]],
["industrial-engineering","الهندسة الصناعية","صناعي","وحدة","تدفق / مصنع / عمليات",["تحديد","محطة","مسار","مخزون","عامل","قياس","نص","سهم"],["مخطط تدفق","تخطيط مصنع","خريطة عمليات"],["محطات","معدات","مسارات","مؤشرات"]],
["environment-energy","البيئة والطاقة المتجددة","طاقة","kW / m²","نظام / موقع / تدفق",["تحديد","لوح شمسي","توربين","شبكة","حمل","قياس","نص","خط"],["مخطط نظام","موقع طاقة","تدفق موارد"],["ألواح","توربينات","بطاريات","شبكات"]],
["product-design","التصميم الصناعي وتصميم المنتجات","منتج","مم","تصور / أجزاء / تجميع",["تحديد","شكل","منحنى","جزء","خامة","قياس","نص","خط"],["تصميم منتج","تفكيك أجزاء","لوحة مواصفات"],["أجزاء","مواد","تشطيبات","مقابض"]],
["fashion-design","الأزياء وتصميم الملابس","أزياء","سم","باترون / مظهر / مجموعة",["تحديد","قطعة باترون","خط خياطة","زر","قماش","قياس","نص","لون"],["باترون","تصميم مظهر","لوحة مجموعة"],["أقمشة","قصّات","إكسسوارات","ألوان"]],
["photography","التصوير الفوتوغرافي","تصوير","px","تحرير / تصحيح / إخراج",["تحديد","قص","تعريض","تباين","لون","نص","فرشاة","قناع"],["تحرير صورة","تصحيح لوني","لوحة مقارنة"],["إعدادات كاميرا","ألوان","مرشحات","أقنعة"]],
["arts-drawing","الفنون والرسم","فن","px","رسم / تلوين / تكوين",["تحديد","فرشاة","قلم","ممحاة","شكل","لون","نص","طبقة"],["لوحة رسم","تلوين","تكوين فني"],["فرش","ألوان","خامات","طبقات"]],
["film-production","السينما والإنتاج المرئي","فيديو","ثانية","مشهد / لقطات / تسلسل",["تحديد","لقطة","نص","صوت","انتقال","علامة","قص","ملاحظة"],["لوحة مشاهد","تسلسل زمني","Storyboard"],["لقطات","صوت","انتقالات","عناوين"]],
["education","التعليم والتصميم التعليمي","تعليم","شريحة","درس / عرض / تقييم",["تحديد","شريحة","نص","صورة","سؤال","رابط","ملاحظة","سهم"],["خطة درس","عرض تعليمي","تقييم"],["قوالب","أيقونات","وسائط","أسئلة"]],
["game-development","تطوير الألعاب","ألعاب","وحدة","مشهد / مستويات / منطق",["تحديد","كائن","منطقة","كاميرا","ضوء","حدث","نص","مسار"],["مخطط مستوى","تدفق لعب","مشهد"],["كائنات","مكونات","مؤثرات","أحداث"]],
["business-marketing","إدارة الأعمال والتسويق","أعمال","قيمة","استراتيجية / حملة / مؤشرات",["تحديد","هدف","مرحلة","مؤشر","عميل","سهم","نص","ملاحظة"],["خطة عمل","مسار حملة","لوحة مؤشرات"],["قوالب","مؤشرات","شرائح عملاء","قنوات"]],
["transport-automotive","النقل والسيارات","نقل","مم","مركبة / مسار / أنظمة",["تحديد","مركبة","مسار","محور","عجلة","قياس","نص","خط"],["مخطط مركبة","مسار حركة","تجميع"],["مكونات","مسارات","عجلات","مواد"]],
["geography-urban-planning","الجغرافيا والتخطيط الحضري","تخطيط حضري","متر / كم","طبقات خرائط / استعمالات / شبكة",["تحديد","منطقة","طريق","مبنى","نقطة","قياس","نص","طبقة"],["خريطة استعمالات","شبكة طرق","تحليل موقع"],["طرق","مبانٍ","حدود","طبقات خرائط"]]
];
const programsBySpecialty={"architecture":["AutoCAD — رسم معماري","Revit — نمذجة معلومات البناء","SketchUp — نمذجة الكتل","Archicad — تصميم معماري"],"interior-design":["AutoCAD — مخططات الديكور","SketchUp — تصميم الفراغات","Blender — النمذجة والتصور","مواد وأثاث — محرر داخلي"],"civil-structural":["AutoCAD — رسم مدني","Civil 3D — الطرق والمناسيب","ETABS — التحليل الإنشائي","SAP2000 — النمذجة الإنشائية"],"landscape":["AutoCAD — مخطط الموقع","SketchUp — تشكيل الموقع","مخطط الزراعة والري"],"graphic-design":["Inkscape — التصميم المتجهي","GIMP — تحرير الصور","محرر الملصقات والتكوين"],"brand-identity":["Inkscape — تصميم الشعارات","محرر الهوية البصرية","دليل العلامة التجارية"],"software-development":["محرر الشيفرة","مخطط الأنظمة وواجهات API","بيئة الاختبار"],"agriculture":["مخطط الحقول","تخطيط الري","إدارة المحاصيل"],"health-sciences":["المخططات الطبية التعليمية","محرر السجلات التعليمية","تصميم سير العمل"],"natural-sciences":["مخطط التجارب","تحليل البيانات والرسوم","تخطيط المختبر"],"mechanical-engineering":["FreeCAD — التصميم الميكانيكي","محرر التجميعات","الرسم الهندسي والقياس"],"electrical-electronics":["KiCad — تصميم الدوائر","مخطط كهربائي","محرر لوحات PCB"],"industrial-engineering":["مخطط العمليات","تخطيط المصنع","تحليل سير العمل"],"environment-energy":["تصميم أنظمة الطاقة","مخطط الاستدامة","تحليل تدفق الموارد"],"product-design":["FreeCAD — تصميم المنتج","Blender — تشكيل المنتج","لوحة المواصفات والتجميع"],"fashion-design":["محرر الباترون","تصميم الأزياء","لوحة الأقمشة والخامات"],"photography":["GIMP — تحرير الصور","تصحيح الألوان","إدارة الطبقات والأقنعة"],"arts-drawing":["Krita — الرسم الرقمي","Inkscape — الرسم المتجهي","لوحة الرسم والتلوين"],"film-production":["Storyboard — تخطيط المشاهد","محرر التسلسل","لوحة اللقطات والعناوين"],"education":["محرر الدروس","مصمم العروض التعليمية","بناء الاختبارات"],"game-development":["مخطط مستويات اللعبة","محرر الأصول","مخطط منطق اللعب"],"business-marketing":["مخطط خطة العمل","محرر الحملات","لوحة مؤشرات الأداء"],"transport-automotive":["مخطط المركبات","محرر التجميعات","تخطيط المسارات"],"geography-urban-planning":["محرر الخرائط والطبقات","مخطط استعمالات الأراضي","تحليل الشبكات الحضرية"]};
const svgNS="http://www.w3.org/2000/svg";const ownerPrefs=(()=>{try{return JSON.parse(localStorage.getItem("lova.owner.workspace.settings")||"{}")}catch{return {}}})();let current=specialties[0],activeProgram="",items=[],selected=-1,activeTool="تحديد",history=[],future=[],gridOn=ownerPrefs.gridOn!==false,zoom=1,projectId=new URLSearchParams(location.search).get("id"),project=null;
function svgEl(tag,attrs={}){const e=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e}
function snapshot(){history.push(JSON.stringify(items));if(history.length>60)history.shift();future=[]}
function setDirty(){ $("saveState").textContent="تغييرات غير محفوظة";$("count").textContent=items.length+" عنصر";$("treeItems").textContent=items.length?items.map((x,i)=>"• "+x.type+" "+(i+1)).join(" / "):"لا توجد عناصر بعد";render()}
function addItem(type){snapshot();const x={type,x:280+(items.length%5)*35,y:170+(items.length%5)*30,w:type==="text"?240:180,h:type==="text"?46:110,text:type==="text"?"نص قابل للتحرير":type,stroke:$("stroke").value,fill:"none",width:+$("lineWidth").value||3};items.push(x);selected=items.length-1;setDirty();showInspector()}
window.addEventListener("lova:assistant:add-item",event=>{const type=event.detail?.type;if(["شكل","دائرة","خط","نص"].includes(type))addItem(type)});
function render(){const svg=$("canvas");svg.replaceChildren();if(gridOn){const defs=svgEl("defs"),pattern=svgEl("pattern",{id:"grid",width:24,height:24,patternUnits:"userSpaceOnUse"});pattern.append(svgEl("path",{d:"M 24 0 L 0 0 0 24",fill:"none",stroke:"#dfe0d5","stroke-width":1}));defs.append(pattern);svg.append(defs,svgEl("rect",{width:1200,height:760,fill:"url(#grid)","pointer-events":"none"}))}
items.forEach((it,i)=>{let el;if(it.type==="خط"||it.type==="مسار"||it.type==="سلك"||it.type==="سهم")el=svgEl("path",{d:`M ${it.x} ${it.y} L ${it.x+it.w} ${it.y+it.h}`,fill:"none",stroke:it.stroke,"stroke-width":it.width});else if(it.type==="دائرة"||it.type==="نقطة"||it.type==="مقاومة")el=svgEl("ellipse",{cx:it.x+it.w/2,cy:it.y+it.h/2,rx:it.w/2,ry:it.h/2,fill:it.fill==="none"?"#ffffff00":it.fill,stroke:it.stroke,"stroke-width":it.width});else if(it.type==="نص"||it.type==="تسمية") {el=svgEl("text",{x:it.x,y:it.y+28,fill:it.stroke,"font-size":24,"font-family":"sans-serif"});el.textContent=it.text}else el=svgEl("rect",{x:it.x,y:it.y,width:it.w,height:it.h,rx:it.type==="منطقة زراعة"?30:2,fill:it.fill==="none"?"#ffffff00":it.fill,stroke:it.stroke,"stroke-width":it.width});el.classList.add("object");if(i===selected)el.classList.add("selected");el.addEventListener("click",ev=>{ev.stopPropagation();selected=i;render();showInspector()});svg.append(el)});$("selection").textContent=selected>=0?"عنصر محدد: "+items[selected].type:"لم يتم تحديد عنصر"}
function showInspector(){const box=$("inspector");box.replaceChildren();if(selected<0||!items[selected]){box.innerHTML='<p class="muted">اختر أداة أو عنصرًا لعرض خصائصه.</p>';return}const it=items[selected];for(const [key,label] of [["x","الموضع X"],["y","الموضع Y"],["w","العرض"],["h","الارتفاع"],["text","النص"]]){const wrap=document.createElement("label");wrap.className="prop-row";wrap.textContent=label;const input=document.createElement("input");input.value=it[key]??"";input.addEventListener("change",()=>{snapshot();it[key]=key==="text"?input.value:Number(input.value);setDirty()});wrap.append(input);box.append(wrap)}}
function activateTool(name){activeTool=name;document.querySelectorAll(".tool").forEach(b=>b.classList.toggle("active",b.dataset.tool===name));$("selection").textContent="الأداة النشطة: "+name}
function setupSpecialty(slug){current=specialties.find(x=>x[0]===slug)||specialties[0];const choices=programsBySpecialty[current[0]]||["بيئة العمل الأساسية"];const programSelect=$("program");const previous=activeProgram;programSelect.replaceChildren(...choices.map((name,i)=>new Option(name,name,i===0,i===0)));activeProgram=choices.includes(previous)?previous:choices[0];programSelect.value=activeProgram;$("programTitle").textContent=current[1]+" — "+activeProgram;$("programMode").textContent=current[4];$("units").textContent="الوحدات: "+current[3];const tools=$("tools");tools.replaceChildren();current[5].forEach((name,i)=>{const b=document.createElement("button");b.className="tool";b.dataset.tool=name;b.innerHTML='<i>'+["⌖","▱","◫","◇","▤","↔","T","／"][i%8]+'</i><span>'+name+'</span>';b.addEventListener("click",()=>activateTool(name));tools.append(b)});$("toolCount").textContent=String(current[5].length).padStart(2,"0");$("resources").replaceChildren(...current[7].map(name=>{const s=document.createElement("span");s.className="resource";s.textContent=name;return s}));$("mode").replaceChildren(...current[6].map((name,i)=>new Option(name,name,i===0,i===0)));$("modeDescription").textContent="تتغير مجموعات الأدوات والموارد وفق هذا النمط. العناصر المضافة هنا تحفظ ضمن ملف المشروع.";activateTool(current[5][0])}

function projectSnapshot(){
 if(!project){project={id:projectId||crypto.randomUUID(),name:$("projectName").value.trim()||"مشروع جديد",specialty:current[1],specialtySlug:current[0],description:"",createdAt:new Date().toISOString()}}
 project.name=$("projectName").value.trim()||project.name;
 project.specialty=current[1];project.specialtySlug=current[0];project.program=activeProgram;
 project.drawing={version:1,items:structuredClone(items),mode:$("mode").value,sheetName:$("sheetName").value,gridOn};
 project.updatedAt=new Date().toISOString();
 return project;
}
const FORMAT_PROFILES={
 cad:{extension:"dxf",mime:"application/dxf",label:"DXF — تبادل رسومات CAD"},
 vector:{extension:"svg",mime:"image/svg+xml",label:"SVG — رسومات متجهية مفتوحة"},
 raster:{extension:"png",mime:"image/png",label:"PNG — صورة نقطية"},
 structured:{extension:"json",mime:"application/json",label:"JSON — بيانات منظمة"}
};
function getProjectFormatProfile(){
 const slug=current[0];
 if(["architecture","civil-structural","mechanical-engineering","electrical-electronics","industrial-engineering","landscape","agriculture","transport-automotive","geography-urban-planning"].includes(slug))return FORMAT_PROFILES.cad;
 if(["graphic-design","brand-identity","interior-design","arts-drawing","fashion-design","film-production","education"].includes(slug))return FORMAT_PROFILES.vector;
 if(slug==="photography")return FORMAT_PROFILES.raster;
 return FORMAT_PROFILES.structured;
}
function safeFileBase(value){return String(value||"lova-project").normalize("NFKC").replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g,"-").replace(/^-+|-+$/g,"")||"lova-project"}
function buildDxf(){
 const out=["0","SECTION","2","HEADER","9","$ACADVER","1","AC1009","0","ENDSEC","0","SECTION","2","ENTITIES"];
 const pair=(code,value)=>out.push(String(code),String(value));
 const line=(x1,y1,x2,y2)=>{pair(0,"LINE");pair(8,"0");pair(10,x1);pair(20,760-y1);pair(30,0);pair(11,x2);pair(21,760-y2);pair(31,0)};
 for(const item of items){
  const x=Number(item.x)||0,y=Number(item.y)||0,w=Number(item.w)||0,h=Number(item.h)||0;
  if(["خط","مسار","سلك","سهم"].includes(item.type)){line(x,y,x+w,y+h);continue}
  if(["دائرة","نقطة","مقاومة"].includes(item.type)){
   pair(0,"CIRCLE");pair(8,"0");pair(10,x+w/2);pair(20,760-(y+h/2));pair(30,0);pair(40,Math.max(1,Math.min(w,h)/2));continue
  }
  if(item.type==="نص"||item.type==="تسمية"){
   pair(0,"TEXT");pair(8,"0");pair(10,x);pair(20,760-y-28);pair(30,0);pair(40,Math.max(2,Number(item.fontSize)||24));pair(1,String(item.text||""));continue
  }
  line(x,y,x+w,y);line(x+w,y,x+w,y+h);line(x+w,y+h,x,y+h);line(x,y+h,x,y);
 }
 out.push("0","ENDSEC","0","EOF");
 return out.join("\r\n")+"\r\n";
}
function buildSvg(){
 const clone=$("canvas").cloneNode(true);clone.setAttribute("xmlns",svgNS);
 clone.setAttribute("viewBox","0 0 1200 760");clone.setAttribute("width","1200");clone.setAttribute("height","760");
 return new XMLSerializer().serializeToString(clone);
}
async function buildPngBlob(){
 const svgText=buildSvg(),svgBlob=new Blob([svgText],{type:"image/svg+xml"});
 const url=URL.createObjectURL(svgBlob);
 try{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement("canvas");canvas.width=2400;canvas.height=1520;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("تعذر إنشاء ملف PNG")),"image/png"));
 }finally{URL.revokeObjectURL(url)}
}
async function exportProjectFile({quiet=false}={}){
 const currentProject=projectSnapshot(),profile=getProjectFormatProfile();
 let blob;
 if(profile.extension==="dxf")blob=new Blob([buildDxf()],{type:profile.mime});
 else if(profile.extension==="svg")blob=new Blob([buildSvg()],{type:profile.mime});
 else if(profile.extension==="png")blob=await buildPngBlob();
 else {
  const interchange={format:"application/json",version:1,title:currentProject.name,specialty:currentProject.specialtySlug,program:currentProject.program,units:current[3],mode:$("mode").value,canvas:{width:1200,height:760,items:currentProject.drawing.items},createdAt:currentProject.createdAt,updatedAt:currentProject.updatedAt};
  blob=new Blob([JSON.stringify(interchange,null,2)],{type:profile.mime});
 }
 download(blob,safeFileBase(currentProject.name)+"."+profile.extension);
 if(!quiet){$("saveState").textContent="تم تصدير "+profile.label;recordActivity("تم تصدير المشروع بصيغة "+profile.extension.toUpperCase())}
 return {profile,blob};
}
async function save(){
 const currentProject=projectSnapshot();
 try{
  if(!window.LOVAStorage?.saveProject)throw new Error("تعذر الوصول إلى مساحة حفظ العمل في المتصفح.");
  await window.LOVAStorage.saveProject(currentProject);
  await exportProjectFile({quiet:true});
  const profile=getProjectFormatProfile();
  $("saveState").textContent="حُفظت نسخة العمل وصُدّرت بصيغة "+profile.extension.toUpperCase()+" ✓";
  recordActivity("حفظ نسخة العمل وتصدير "+profile.extension.toUpperCase()+": "+currentProject.name);
 }catch(error){
  console.warn("LOVA project save/export:",error);
  $("saveState").textContent="تعذر إكمال الحفظ: "+(error.message||"خطأ غير معروف");
 }
}
function exportSvg(){return exportProjectFile()}
function recordActivity(message){try{const key="lova.workspace.activity";const entries=JSON.parse(localStorage.getItem(key)||"[]");entries.unshift({message,at:new Date().toISOString()});localStorage.setItem(key,JSON.stringify(entries.slice(0,30)));renderActivity()}catch{}}
function renderActivity(){const list=$("activityList");if(!list)return;list.replaceChildren();let entries=[];try{entries=JSON.parse(localStorage.getItem("lova.workspace.activity")||"[]")}catch{}if(!entries.length){const p=document.createElement("p");p.textContent="لا يوجد نشاط مسجل بعد.";list.append(p);return}entries.forEach(entry=>{const row=document.createElement("p");row.className="activity-entry";row.textContent=entry.message+" • "+new Date(entry.at).toLocaleString("ar");list.append(row)})}
$("activityToggle").addEventListener("click",()=>{$("activityPanel").hidden=!$("activityPanel").hidden;renderActivity()});$("activityClose").addEventListener("click",()=>$("activityPanel").hidden=true);$("clearActivity").addEventListener("click",()=>{localStorage.removeItem("lova.workspace.activity");renderActivity()});
function download(blob,name){const a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$("specialty").replaceChildren(...specialties.map(s=>new Option(s[1],s[0])));$("specialty").value=new URLSearchParams(location.search).get("specialty")||"architecture";setupSpecialty($("specialty").value);renderActivity();if(new URLSearchParams(location.search).get("owner")==="1"&&ownerPrefs.defaultMode==="technical")$("mode").selectedIndex=Math.min(1,$("mode").options.length-1);$("gridToggle").textContent="الشبكة: "+(gridOn?"تشغيل":"إيقاف");render();$("specialty").addEventListener("change",()=>{const previous=current[1];activeProgram="";setupSpecialty($("specialty").value);if(project){project.specialty=current[1];project.specialtySlug=current[0];project.program=activeProgram}recordActivity("تم تغيير التخصص من "+previous+" إلى "+current[1]);});
$("switchProgram").addEventListener("click",()=>{$("program").focus();$("program").click();});
$("program").addEventListener("change",()=>{activeProgram=$("program").value;$("programTitle").textContent=current[1]+" — "+activeProgram;activateTool(current[5][0]);if(project)project.program=activeProgram;$("saveState").textContent="تغيّر البرنامج — احفظ المشروع";recordActivity("تم تبديل البرنامج إلى "+activeProgram);});
$("mode").addEventListener("change",()=>{$("programMode").textContent=$("mode").value;$("saveState").textContent="تغييرات غير محفوظة"});$("projectName").addEventListener("input",()=>$("treeProject").textContent=$("projectName").value);
$("canvas").addEventListener("click",ev=>{if(ev.target!==$("canvas"))return;if(activeTool==="تحديد"){selected=-1;showInspector();render();return}const p=$("canvas").createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform($("canvas").getScreenCTM().inverse());snapshot();items.push({type:activeTool,x:q.x,y:q.y,w:180,h:100,text:activeTool==="نص"?"نص جديد":activeTool,stroke:$("stroke").value,fill:"none",width:+$("lineWidth").value||3});selected=items.length-1;setDirty();showInspector()});
$("save").addEventListener("click",save);$("export").addEventListener("click",()=>exportProjectFile());$("delete").addEventListener("click",()=>{if(selected<0)return;snapshot();items.splice(selected,1);selected=-1;setDirty();showInspector()});$("undo").addEventListener("click",()=>{if(!history.length)return;future.push(JSON.stringify(items));items=JSON.parse(history.pop());selected=-1;setDirty();showInspector()});$("redo").addEventListener("click",()=>{if(!future.length)return;history.push(JSON.stringify(items));items=JSON.parse(future.pop());setDirty();showInspector()});$("gridToggle").addEventListener("click",()=>{gridOn=!gridOn;$("gridToggle").textContent="الشبكة: "+(gridOn?"تشغيل":"إيقاف");render()});$("zoomFit").addEventListener("click",()=>{$("viewport").scrollTo({top:0,left:0,behavior:"smooth"});$("zoom").textContent="100%"});$("newDoc").addEventListener("click",()=>{if(!confirm("بدء لوحة جديدة؟ احفظ التغييرات أولاً."))return;snapshot();items=[];selected=-1;setDirty();showInspector()});document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addItem(b.dataset.add==="text"?"نص":b.dataset.add==="line"?"خط":"شكل")));
$("sheetName").addEventListener("input",()=>$("sheetLabel").textContent=$("sheetName").value);
$("exportJson").addEventListener("click",()=>download(new Blob([JSON.stringify({title:$("projectName").value,specialty:current[0],program:activeProgram,units:current[3],items,mode:$("mode").value},null,2)],{type:"application/json"}),safeFileBase($("projectName").value)+".json"));$("importSvg").addEventListener("click",()=>$("fileInput").click());$("fileInput").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;const text=await file.text();if(!text.includes("<svg")){alert("ملف SVG غير صالح");return}snapshot();const parsed=new DOMParser().parseFromString(text,"image/svg+xml");const nodes=[...parsed.querySelectorAll("rect,circle,ellipse,line,path,text")];items=nodes.slice(0,500).map(n=>({type:n.tagName==="text"?"نص":n.tagName==="path"||n.tagName==="line"?"خط":"شكل",x:+n.getAttribute("x")||+n.getAttribute("cx")||0,y:+n.getAttribute("y")||+n.getAttribute("cy")||0,w:+n.getAttribute("width")||(+n.getAttribute("r")||30)*2,h:+n.getAttribute("height")||(+n.getAttribute("r")||30)*2,text:n.textContent||"",stroke:n.getAttribute("stroke")||"#687747",fill:n.getAttribute("fill")||"none",width:+n.getAttribute("stroke-width")||2}));selected=-1;setDirty();alert("تم استيراد "+items.length+" عنصر SVG قابل للتحرير الأساسي.");e.target.value=""});
(async()=>{
 if(!window.LOVAStorage)return;
 try{
  await LOVAStorage.init();
  if(projectId){
   const local=(await LOVAStorage.getProjects()).find(p=>p.id===projectId)||null;
   const found=local;
   if(found){
    project=found;
    window.LOVA_CURRENT_PROJECT=project;
    window.dispatchEvent(new CustomEvent("lova:project-ready"));
    $("projectName").value=found.name||"";
    $("specialty").value=found.specialtySlug||current[0];activeProgram="";setupSpecialty($("specialty").value);
    if(found.program&&[...$("program").options].some(o=>o.value===found.program)){$("program").value=found.program;activeProgram=found.program;$("programTitle").textContent=current[1]+" — "+activeProgram}
    const data=found.drawing||JSON.parse(localStorage.getItem("lova.workspace."+projectId)||"null");
    if(data){items=Array.isArray(data.items)?data.items:[];$("sheetName").value=data.sheetName||"لوحة المشروع";$("sheetLabel").textContent=$("sheetName").value;gridOn=data.gridOn!==false;if(data.mode)$("mode").value=data.mode;render();$("saveState").textContent="تم تحميل المشروع من هذا الجهاز"}
   }
  }
 }catch(e){$("saveState").textContent="تعذر تحميل بيانات المشروع"}
})();
