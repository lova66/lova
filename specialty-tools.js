
import { listSpecializations } from "./catalog-service.mjs";
import { createDraftingDocument, addDraftingEntity, removeDraftingEntity, updateDraftingLayer, translateDraftingEntity, updateDraftingEntity, findDraftingSnapPoint, resizeDraftingEntity, associateDraftingDimension, constrainDraftingPoint, exportDraftingDxf, importDraftingDxf, validateDraftingDocument } from "./drafting-engine.mjs";
import { createArchitectureModel, addArchitectureElement, updateArchitectureElement, removeArchitectureElement, validateArchitectureModel, addArchitectureLevel, updateArchitectureLevel, removeArchitectureLevel, duplicateArchitectureElement, calculateArchitectureSummary, migrateArchitectureLayers, updateArchitectureLayer, updateArchitectureSite, addArchitectureAxis, removeArchitectureAxis, calculateWallOpeningSegments, snapArchitectureOpeningToWall, selectArchitectureFacadeElements, selectArchitectureSectionElements, ARCHITECTURE_DEFAULT_HEIGHTS } from "./architecture-engine.mjs";
import { createInteriorModel, addInteriorObject, addInteriorRug, updateInteriorItem, calculateInteriorAreas, validateInteriorModel } from "./interior-engine.mjs";
const $ = id => document.getElementById(id);
const select=$("specialtyToolsSelect"), search=$("specialtyToolsSearch"), grid=$("specialtyToolsGrid"), count=$("specialtyToolsCount"), status=$("specialtyToolsStatus");
const viewOne=$("specialtyViewOne"),viewAll=$("specialtyViewAll");
const stage=$("integratedEditorStage");
let specialties=[], selectedSlug="", specialtyView="one", activeEditorId="", currentProject=null, saveTimer=null, blockWorkspace=null, renderToken=0;
const all=["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"];
const technical=["architecture","interior-design","civil-structural","landscape","agriculture","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","transport-automotive","geography-urban-planning"];
const visual=["graphic-design","brand-identity","interior-design","fashion-design","photography","arts-drawing","film-production","education","business-marketing","product-design","game-development"];
const dataFields=["agriculture","health-sciences","natural-sciences","industrial-engineering","environment-energy","education","business-marketing","geography-urban-planning","transport-automotive","civil-structural"];
const codeFields=["software-development","game-development","electrical-electronics","industrial-engineering","education","business-marketing"];

const legacySpecialtyAliases=new Map([
 ["الهندسة المعمارية","architecture"],["التصميم الداخلي والديكور","interior-design"],["الهندسة المدنية والإنشائية","civil-structural"],
 ["الحدائق والمناظر الطبيعية","landscape"],["التصميم الجرافيكي","graphic-design"],["الشعارات والهوية البصرية","brand-identity"],
 ["البرمجة وتطوير التطبيقات","software-development"],["الزراعة","agriculture"],["الطب والعلوم الصحية","health-sciences"],
 ["العلوم الطبيعية والكيمياء والفيزياء","natural-sciences"],["الهندسة الميكانيكية","mechanical-engineering"],["الهندسة الكهربائية والإلكترونية","electrical-electronics"],
 ["الهندسة الصناعية","industrial-engineering"],["البيئة والطاقة","environment-energy"],["التصميم الصناعي والمنتجات","product-design"],
 ["الأزياء","fashion-design"],["التصوير الفوتوغرافي","photography"],["الفنون والرسم","arts-drawing"],
 ["السينما والإنتاج المرئي","film-production"],["التعليم والتصميم التعليمي","education"],["تطوير الألعاب","game-development"],
 ["الأعمال والتسويق","business-marketing"],["النقل والسيارات","transport-automotive"],["الجغرافيا والتخطيط الحضري","geography-urban-planning"]
]);
function projectSpecialtySlug(project){
 const value=project?.specialtySlug||project?.specialty||"";
 return all.includes(value)?value:(legacySpecialtyAliases.get(value)||"");
}
const editors=[
{id:"draw",name:"محرر الرسم والأشكال",description:"رسم حر وأشكال هندسية ونصوص مع تراجع وإعادة وحفظ محلي وتصدير PNG.",mode:"draw",tools:["قلم","ممحاة","خط","مستطيل وبيضاوي","نص","تراجع وإعادة","تصدير PNG"],specialties:all},
{id:"plan",name:"محرر المخططات والقياسات 2D",description:"رسم الجدران والغرف والأبواب والنوافذ والقياسات التقريبية.",mode:"plan",tools:["جدار","باب","نافذة","غرفة","قياس بالمتر","مقياس الرسم","شبكة"],specialties:technical},
{id:"drafting",name:"LOVA Drafting Studio",description:"لوحة رسم معماري احترافية بمقياس ورقي، وأدوات قلم وخطوط وأشكال وأبعاد وتسميات وطبقات قابلة للتحرير.",mode:"specialty",kind:"drafting",tools:["قلم حر","خطوط إنشائية","مستطيل وبيضاوي","أبعاد خطية","تسميات","طبقات مستقلة","مقياس ورقي","تصدير SVG وJSON"],specialties:["architecture"]},
{id:"architecture",name:"LOVA Architecture Studio",description:"استوديو معماري ثنائي الأبعاد بمقياس متري: طوابق وعناصر إنشائية وفتحات ومساحات وخصائص وتصدير.",mode:"specialty",kind:"architecture",tools:["مخطط طابق","إدارة مستوى الطابق","جدران وغرف","أبواب ونوافذ","أعمدة","شبكة مترية","تحديد وتحريك","خصائص وأبعاد","حساب المساحات","تصدير SVG وJSON"],specialties:["architecture"]},
{id:"interior",name:"LOVA Interior Design Studio",description:"مساحة تصميم داخلي لتخطيط الغرفة والأثاث والتجهيزات والديكور والسجاد والموكيت والخامات والألوان وحساب المساحات.",mode:"specialty",kind:"interior",tools:["مقاسات الغرفة","أثاث وتجهيزات وديكور","سجاد وموكيت قابل للتعديل","نقوش وتكرار الخامة","ألوان وخامات","تحريك العناصر","خصائص وأبعاد","حساب المساحات","تصدير SVG وJSON"],specialties:["interior-design"]},
{id:"cad",name:"استوديو الرسم الهندسي CAD ثنائي الأبعاد",description:"رسم خطوط ومستطيلات ودوائر ونصوص هندسية على شبكة مع تحريك العناصر وتصدير SVG.",mode:"specialty",kind:"cad",tools:["شبكة رسم","خطوط","مستطيلات","دوائر","تسميات هندسية","تحريك العناصر","ألوان وسماكات خطوط","تصدير SVG"],specialties:["architecture","interior-design","civil-structural","mechanical-engineering","electrical-electronics","industrial-engineering","product-design","landscape","transport-automotive"]},
{id:"diagram",name:"محرر المخططات الانسيابية",description:"إنشاء صناديق وعقد دائرية وأسهم لتمثيل التدفقات والأنظمة.",mode:"diagram",tools:["صندوق","عقدة دائرية","سهم رابط","تسمية العناصر"],specialties:["software-development","agriculture","electrical-electronics","industrial-engineering","natural-sciences","health-sciences","education","business-marketing","environment-energy","game-development","transport-automotive"]},
{id:"image",name:"محرر الصور",description:"استيراد صورة وتعديل خصائصها الأساسية واقتصاصها.",mode:"image",tools:["استيراد صورة","سطوع","تباين","تشبّع","تدوير","عكس","اقتصاص"],specialties:visual},
{id:"decor",name:"محرر الديكور والتكوين 2D",description:"تكوين غرف وأثاث وخامات قابلة للتحريك والتغيير.",mode:"decor",tools:["جدران وأبواب","سجاد وموكيت","أرائك وأسرّة","طاولات وكراسٍ","خامات وألوان","طبقات"],specialties:["architecture","interior-design","landscape","product-design","fashion-design"]},
{id:"decor3d",name:"استوديو النمذجة ثلاثية الأبعاد",description:"مشهد ثلاثي الأبعاد مع مجسمات قابلة للتحويل واستيراد وتصدير GLB.",mode:"decor3d",tools:["مجسمات GLB","تحريك ودوران وتحجيم","تغيير اللون","استيراد GLB","صورة خامة","تصدير GLB"],specialties:["architecture","interior-design","civil-structural","mechanical-engineering","product-design","fashion-design","film-production","game-development","transport-automotive","landscape"]},
{id:"code",name:"استوديو البرمجة والمعاينة",description:"كتابة HTML وCSS وJavaScript ومعاينة النتيجة داخل LOVA وتنزيل ملفات المصدر.",mode:"specialty",kind:"code",tools:["HTML","CSS","JavaScript","معاينة معزولة","تنزيل المصدر"],specialties:codeFields},
{id:"blocks",name:"استوديو البرمجة المرئية بالكتل",description:"برمجة مرئية بالسحب والإفلات، تحويل الكتل إلى JavaScript، تشغيل معاينة معزولة، وحفظ مساحة Blockly داخل المشروع.",mode:"specialty",kind:"blocks",tools:["كتل منطقية وحسابية","الشروط والحلقات","المتغيرات والدوال","توليد JavaScript","تشغيل آمن داخل معاينة معزولة","حفظ مساحة الكتل"],specialties:["software-development","game-development","education"]},
{id:"mermaid",name:"استوديو المخططات التقنية والمرئية",description:"إنشاء مخططات انسيابية وتسلسلية وخرائط ذهنية ومخططات قواعد البيانات من نص قابل للتحرير، مع معاينة وتصدير SVG داخل مساحة LOVA.",mode:"specialty",kind:"mermaid",tools:["مخططات انسيابية","مخططات تسلسلية","خرائط ذهنية","مخططات ER","تحرير النص المصدر","معاينة SVG","تصدير SVG"],specialties:all},
{id:"python",name:"مختبر Python العلمي داخل المتصفح",description:"تشغيل Python عبر Pyodide داخل إطار معزول في المتصفح، مع محرر كود ومخرجات وتنزيل ملفات المصدر. لا يتطلب خادم Python دائم.",mode:"specialty",kind:"python",tools:["Python 3 عبر WebAssembly","تشغيل الأكواد داخل إطار معزول","مخرجات التنفيذ","حفظ الكود داخل المشروع","تنزيل ملفات .py"],specialties:["software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","education","business-marketing","geography-urban-planning","transport-automotive"]},
{id:"vector",name:"استوديو الرسوم المتجهة SVG",description:"إنشاء أشكال ونصوص متجهة قابلة للتعديل وتصدير SVG.",mode:"specialty",kind:"vector",tools:["مستطيل","دائرة","نص","لون","حذف","تصدير SVG"],specialties:visual},
{id:"data",name:"استوديو الجداول والبيانات",description:"جدول بيانات قابل للتحرير مع صفوف وأعمدة وحسابات وتصدير CSV.",mode:"specialty",kind:"data",tools:["خلايا قابلة للتحرير","إضافة صف وعمود","مجموع","متوسط","تصدير CSV"],specialties:dataFields},
{id:"calculator",name:"الحاسبة الهندسية والقياسية",description:"حساب المساحة والمحيط والحجم وتحويل الوحدات.",mode:"specialty",kind:"calculator",tools:["مساحة","محيط","حجم","تحويل وحدات"],specialties:technical},
{id:"references",name:"مكتبة المراجع والملفات البصرية",description:"اجمع صور الإلهام والمراجع البصرية داخل المشروع مع ملاحظات وتنزيل وحفظ محلي.",mode:"specialty",kind:"references",tools:["رفع صور مرجعية","معاينة الصور","إضافة ملاحظات","حذف مرجع","تنزيل الصورة","حفظ محلي"],specialties:["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","product-design","fashion-design","photography","arts-drawing","film-production","education","business-marketing","game-development","transport-automotive"]},
{id:"tasks",name:"لوحة إدارة المهام والمراحل",description:"نظّم خطوات المشروع في لوحة مهام محلية مع حالات التنفيذ والأولويات والحفظ ضمن المشروع.",mode:"specialty",kind:"tasks",tools:["إضافة مهمة","تحديد الأولوية","حالات التنفيذ","إنجاز المهمة","حذف المهمة","حفظ محلي"],specialties:all},
{id:"document",name:"استوديو المستندات والتقارير",description:"كتابة وتنسيق المستندات والتقارير بصيغة Markdown مع معاينة مباشرة وتصدير HTML وملف Markdown.",mode:"specialty",kind:"document",tools:["محرر نصوص","عناوين وقوائم","تنسيق غامق","معاينة مباشرة","تصدير HTML وMarkdown"],specialties:all},
{id:"palette",name:"استوديو الهوية والألوان",description:"إنشاء لوحة ألوان للعلامة أو المشروع، تعديل الألوان وتسميتها وفحص تباينها وتصديرها كملف CSS أو JSON.",mode:"specialty",kind:"palette",tools:["ألوان قابلة للتعديل","تسمية الألوان","إضافة وحذف لون","فحص التباين","تصدير CSS وJSON"],specialties:["graphic-design","brand-identity","interior-design","fashion-design","photography","arts-drawing","film-production","business-marketing","product-design","education","game-development"]}
];
function setStatus(s){if(status)status.textContent=s}
function specialtyEditors(){return editors.filter(e=>e.specialties.includes(selectedSlug))}
function node(tag,attrs={},txt=""){const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==="class")n.className=v;else n.setAttribute(k,v)});if(txt)n.textContent=txt;return n}
function btn(txt,fn){const b=node("button",{type:"button",class:"integrated-action"},txt);b.addEventListener("click",fn);return b}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type}));const a=node("a",{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function state(){if(!stage)return{};if(activeEditorId==="architecture")return{model:architectureModel};if(activeEditorId==="drafting")return{model:draftingDocument};if(activeEditorId==="interior")return{model:interiorModel};if(activeEditorId==="blocks")return{workspace:blockWorkspace&&window.Blockly?window.Blockly.serialization.workspaces.save(blockWorkspace):null};if(activeEditorId==="mermaid")return{source:$("mermaidSource")?.value||""};if(activeEditorId==="python")return{source:$("pythonSource")?.value||""};if(activeEditorId==="cad")return{items:Array.from(stage.querySelectorAll("[data-cad-item]")).map(el=>el.outerHTML),tool:$("cadTool")?.value||"select",color:$("cadColor")?.value||"#687747",width:$("cadWidth")?.value||"2"};if(activeEditorId==="code")return{html:$("codeHtml")?.value||"",css:$("codeCss")?.value||"",js:$("codeJs")?.value||""};if(activeEditorId==="vector")return{svg:Array.from($("vectorSvg")?.querySelectorAll("[data-item]")||[]).map(el=>el.outerHTML).join("")};if(activeEditorId==="data")return{headers:Array.from(stage.querySelectorAll("thead th input")).map(i=>i.value),rows:Array.from(stage.querySelectorAll("tbody tr")).map(r=>Array.from(r.querySelectorAll("input")).map(i=>i.value))};if(activeEditorId==="calculator")return{l:$("calcL")?.value||"",w:$("calcW")?.value||"",h:$("calcH")?.value||"",unit:$("calcUnit")?.value||"m"};if(activeEditorId==="references")return{items:Array.from(stage.querySelectorAll("[data-reference-card]")).map(r=>({name:r.querySelector("[data-reference-name]")?.value||"",notes:r.querySelector("[data-reference-notes]")?.value||"",data:r.querySelector("img")?.src||""}))};if(activeEditorId==="tasks")return{tasks:Array.from(stage.querySelectorAll("[data-task-row]")).map(r=>({title:r.querySelector("[data-task-title]")?.value||"",priority:r.querySelector("[data-task-priority]")?.value||"متوسطة",done:r.querySelector("[data-task-done]")?.checked||false}))};if(activeEditorId==="document")return{text:$("documentSource")?.value||""};if(activeEditorId==="palette")return{colors:Array.from(stage.querySelectorAll("[data-palette-row]")).map(r=>({name:r.querySelector("[data-color-name]")?.value||"",hex:r.querySelector("[data-color-value]")?.value||"#687747"}))};return{}}
function save(){if(!currentProject||!window.LOVAStorage||!activeEditorId)return;const editorId=activeEditorId;const snapshot=JSON.parse(JSON.stringify(state()));clearTimeout(saveTimer);saveTimer=setTimeout(async()=>{try{currentProject.specialtyWorkspace=currentProject.specialtyWorkspace||{};currentProject.specialtyWorkspace[editorId]=snapshot;currentProject.specialtyWorkspaceActive=editorId;currentProject.updatedAt=new Date().toISOString();await window.LOVAStorage.saveProject(currentProject);window.LOVACloudSync?.schedule();setStatus("تم حفظ تعديلات المحرر محلياً؛ ستتم مزامنتها سحابياً عند تسجيل الدخول.")}catch(e){setStatus("تعذر حفظ التعديلات: "+(e.message||"خطأ"))}},450)}
function header(title,desc){const h=node("div",{class:"integrated-editor-header"});h.append(node("strong",{},title),node("p",{},desc),btn("حفظ داخل المشروع",save));stage.append(h)}
function saved(id){return currentProject?.specialtyWorkspace?.[id]||{}}
async function showMermaid(){
 const s=saved("mermaid");
 header("استوديو المخططات التقنية والمرئية","اكتب Mermaid لإنشاء مخططات قابلة لإعادة التحرير. المعاينة تُرسم داخل LOVA وتُحفظ مع المشروع محلياً.");
 const controls=node("div",{class:"integrated-editor-controls"});
 const renderButton=btn("تحديث المعاينة",renderDiagram);
 const exportButton=btn("تصدير SVG",()=>{const svg=stage.querySelector("#mermaidPreview svg");if(!svg){setStatus("أنشئ المعاينة أولاً قبل التصدير.");return}download("lova-diagram.svg",new XMLSerializer().serializeToString(svg),"image/svg+xml")});
 const exampleSelect=node("select",{"aria-label":"قالب مخطط جاهز"});
 [["flowchart","مخطط انسيابي"],["sequence","مخطط تسلسلي"],["mindmap","خريطة ذهنية"],["er","مخطط قاعدة بيانات"]].forEach(([v,label])=>exampleSelect.append(node("option",{value:v},label)));
 controls.append(exampleSelect,btn("إدراج القالب",()=>{const examples={flowchart:"flowchart TD\\n A[بدء المشروع] --> B{مراجعة الفكرة}\\n B -->|مقبول| C[التنفيذ]\\n B -->|تعديل| D[تحسين الفكرة]\\n D --> B\\n C --> E[تسليم المشروع]",sequence:"sequenceDiagram\\n participant U as المستخدم\\n participant L as LOVA\\n U->>L: إنشاء مشروع\\n L-->>U: مساحة العمل\\n U->>L: حفظ التعديلات",mindmap:"mindmap\\n root((LOVA))\\n  المشاريع\\n   إنشاء\\n   تحرير\\n  الأدوات\\n   تصميم\\n   برمجة\\n  الحسابات\\n   المستخدمون\\n   الخطط",er:"erDiagram\\n USER ||--o{ PROJECT : owns\\n PROJECT ||--o{ FILE : contains\\n USER {\\n  uuid id PK\\n  string email\\n }\\n PROJECT {\\n  uuid id PK\\n  string title\\n }"};source.value=examples[exampleSelect.value];save();renderDiagram()}),renderButton,exportButton);
 stage.append(controls);
 const source=node("textarea",{id:"mermaidSource",rows:"14","aria-label":"مصدر المخطط"});
 source.value=s.source||"flowchart TD\\n A[فكرة المشروع] --> B[التخطيط]\\n B --> C[التنفيذ]\\n C --> D[المراجعة]\\n D --> E[التسليم]";
 source.style.width="100%";source.style.minHeight="240px";source.style.direction="ltr";source.style.textAlign="left";source.style.fontFamily="ui-monospace,monospace";
 const preview=node("div",{id:"mermaidPreview",class:"integrated-data-summary"});
 preview.style.minHeight="280px";preview.style.overflow="auto";preview.style.background="#fff";preview.style.border="1px solid #ded9cd";preview.style.borderRadius="12px";preview.style.padding="16px";
 stage.append(node("strong",{},"مصدر المخطط"),source,node("strong",{},"المعاينة"),preview);
 source.addEventListener("input",save);
 let mermaid;
 async function renderDiagram(){
  renderButton.disabled=true;preview.textContent="جارٍ تجهيز محرك المخططات…";
  try{
   if(!mermaid){const module=await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs");mermaid=module.default;mermaid.initialize({startOnLoad:false,securityLevel:"strict",theme:"neutral",fontFamily:"IBM Plex Sans Arabic, sans-serif"});}
   const id="lova-mermaid-"+crypto.randomUUID().replace(/-/g,"");
   const result=await mermaid.render(id,source.value);
   preview.innerHTML=result.svg;
   const svg=preview.querySelector("svg");if(svg){svg.style.maxWidth="100%";svg.style.height="auto"}
   setStatus("تم إنشاء المخطط داخل LOVA. احفظه ضمن المشروع أو صدّره SVG.");
   save();
  }catch(error){preview.textContent="تعذر تحليل المخطط: "+(error?.message||"راجع صياغة Mermaid ثم أعد المحاولة.");setStatus("صياغة المخطط تحتاج إلى تصحيح.");}
  finally{renderButton.disabled=false}
 }
 renderDiagram();
}
async function showPython(){
 const s=saved("python");
 header("مختبر Python العلمي داخل المتصفح","يشغّل Python عبر Pyodide/WebAssembly داخل إطار معزول. التنفيذ محلي على جهازك، ويتطلب اتصالاً أولياً لتحميل المحرك والحزم. ليس خادماً Jupyter دائماً.");
 const bar=node("div",{class:"integrated-editor-controls"});
 const runButton=btn("تشغيل Python",run);
 bar.append(runButton,btn("تحميل المكتبات العلمية",()=>{frame.contentWindow?.postMessage({channel:"lova-python-packages"},"*");output.textContent="جارٍ تحميل NumPy وPandas وMatplotlib…"}),btn("تنزيل ملف Python",()=>download("lova-notebook.py",source.value,"text/x-python;charset=utf-8")),btn("إعادة ضبط البيئة",()=>{frame.srcdoc=frameDocument;setStatus("أعيد تشغيل بيئة Python. أعد الضغط على تشغيل بعد اكتمال التحميل.")}));
 stage.append(bar);
 const source=node("textarea",{id:"pythonSource",rows:"14","aria-label":"كود Python"});
 source.value=s.source||"print('مرحباً بك في مختبر LOVA')\\n\\n# مثال حسابي\\nvalues = [12, 18, 25, 30]\\nprint('المجموع:', sum(values))\\nprint('المتوسط:', sum(values) / len(values))";
 source.style.width="100%";source.style.minHeight="260px";source.style.direction="ltr";source.style.textAlign="left";source.style.fontFamily="ui-monospace,monospace";
 const output=node("pre",{id:"pythonOutput","aria-live":"polite"});
 output.style.whiteSpace="pre-wrap";output.style.direction="ltr";output.style.textAlign="left";output.style.background="#171b17";output.style.color="#e9f1e4";output.style.padding="16px";output.style.borderRadius="12px";output.style.minHeight="160px";output.textContent="جارٍ إعداد بيئة Python عند أول تشغيل…";
 stage.append(node("strong",{},"محرر Python"),source,node("strong",{},"نتائج التنفيذ"),output);
 const frame=node("iframe",{title:"بيئة Python معزولة",sandbox:"allow-scripts"});
 frame.style.width="100%";frame.style.height="1px";frame.style.border="0";frame.setAttribute("aria-hidden","true");stage.append(frame);
 const frameDocument=`<!doctype html><meta charset="utf-8"><script>
 let pyodide=null,busy=false;
 const send=(type,text)=>parent.postMessage({channel:"lova-python",type,text:String(text)}, "*");
 async function boot(){try{send("status","جارٍ تحميل محرك Pyodide…");await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";script.onload=resolve;script.onerror=()=>reject(new Error("تعذر تنزيل مكتبة Pyodide"));document.head.append(script)});pyodide=await loadPyodide();send("ready","بيئة Python جاهزة.");}catch(e){send("error","تعذر تحميل Pyodide: "+e.message);}}
 window.addEventListener("message",async event=>{if(event.source!==parent)return;if(event.data?.channel==="lova-python-packages"){if(!pyodide){send("error","لم تجهز بيئة Python بعد.");return}try{send("status","جارٍ تحميل NumPy وPandas وMatplotlib…");await pyodide.loadPackage(["numpy","pandas","matplotlib"]);send("ready","تم تحميل المكتبات العلمية: NumPy وPandas وMatplotlib.");}catch(e){send("error","تعذر تحميل المكتبات العلمية: "+e.message)}return}if(event.data?.channel!=="lova-python-run")return;if(!pyodide){send("error","لم تجهز بيئة Python بعد.");return}if(busy){send("error","هناك تنفيذ جارٍ بالفعل.");return}busy=true;try{const code=String(event.data.code||"");pyodide.globals.set("__lova_code",code);const result=await pyodide.runPythonAsync("import sys, io\\n__lova_out = io.StringIO()\\n__lova_old = sys.stdout\\nsys.stdout = __lova_out\\ntry:\\n exec(compile(__lova_code, '<lova>', 'exec'), {})\\nfinally:\\n sys.stdout = __lova_old\\n__lova_out.getvalue()");const text=result&&typeof result.toJs==="function"?result.toJs():String(result??"");if(result&&typeof result.destroy==="function")result.destroy();send("result",text||"اكتمل التنفيذ دون مخرجات.");}catch(e){send("error",e.message||String(e));}finally{busy=false}});
 boot();
 <\/script>`;
 frame.srcdoc=frameDocument;
 function receive(event){if(event.source!==frame.contentWindow||event.data?.channel!=="lova-python")return;output.textContent=event.data.text||"";if(event.data.type==="ready")setStatus("بيئة Python جاهزة على هذا الجهاز.");else if(event.data.type==="error")setStatus("تعذر تشغيل Python.");else if(event.data.type==="result")setStatus("اكتمل تنفيذ Python.");}
 window.addEventListener("message",receive);
 source.addEventListener("input",save);
 async function run(){save();if(!frame.contentWindow){output.textContent="لم تُجهز بيئة التشغيل.";return}output.textContent="جارٍ تنفيذ الكود…";frame.contentWindow.postMessage({channel:"lova-python-run",code:source.value},"*");}
 const cleanup=()=>window.removeEventListener("message",receive);
 stage.addEventListener("DOMNodeRemoved",cleanup,{once:true});
}
function showCode(){
 const s=saved("code");header("استوديو البرمجة","محرر HTML وCSS وJavaScript محلي، مع معاينة داخل إطار معزول.");
 const bar=node("div",{class:"integrated-editor-controls"});
 bar.append(btn("تشغيل المعاينة",run),btn("تنزيل HTML",()=>download("index.html",$("codeHtml").value,"text/html")),btn("تنزيل CSS",()=>download("style.css",$("codeCss").value,"text/css")),btn("تنزيل JavaScript",()=>download("app.js",$("codeJs").value,"text/javascript")));stage.append(bar);
 const fields=node("div",{class:"code-editor-fields"});
 [["codeHtml","HTML",s.html||'<!doctype html>\n<html lang="ar"><head><meta charset="utf-8"><title>مشروعي</title></head><body><h1>مشروعي</h1><p>ابدأ التحرير هنا.</p></body></html>'],["codeCss","CSS",s.css||"body{font-family:sans-serif;padding:24px} h1{color:#687747}"],["codeJs","JavaScript",s.js||"document.querySelector('h1')?.addEventListener('click',()=>alert('مرحباً'));"]].forEach(([id,label,value])=>{const wrap=node("label",{class:"code-editor-field"});wrap.append(node("strong",{},label));const area=node("textarea",{id,rows:"12"});area.value=value;area.addEventListener("input",save);wrap.append(area);fields.append(wrap)});
 stage.append(fields);const preview=node("iframe",{id:"codePreview",title:"معاينة المشروع"});preview.setAttribute("sandbox","allow-scripts");preview.referrerPolicy="no-referrer";stage.append(preview);run();
 function run(){const html=$("codeHtml").value,css=$("codeCss").value,js=$("codeJs").value;let doc=html;const style="<style>"+css.replace(/<\/style/gi,"")+"</style>";const script="<script>"+js.replace(/<\/script/gi,"")+"</script>";if(doc.includes("</head>"))doc=doc.replace("</head>",style+"</head>");else doc=style+doc;if(doc.includes("</body>"))doc=doc.replace("</body>",script+"</body>");else doc+=script;$("codePreview").srcdoc=doc;save()}
}
const blocklyLoaders={};
function loadScriptOnce(src){if(blocklyLoaders[src])return blocklyLoaders[src];blocklyLoaders[src]=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=src;script.async=true;script.onload=resolve;script.onerror=()=>reject(new Error("تعذر تحميل مكتبة البرمجة المرئية"));document.head.append(script)});return blocklyLoaders[src]}
async function showBlocks(token){
 const s=saved("blocks");if(blockWorkspace){try{blockWorkspace.dispose()}catch(e){}}blockWorkspace=null;header("استوديو البرمجة المرئية","اسحب الكتل لبناء المنطق، ثم ولّد JavaScript وشغّله في معاينة معزولة. المكتبة مفتوحة المصدر وتُحمّل من CDN عند فتح المحرر.");
 const controls=node("div",{class:"integrated-editor-controls"}),runButton=btn("تشغيل الكود",run),generateButton=btn("توليد JavaScript",generate),exportButton=btn("تنزيل JavaScript",()=>download("lova-blocks.js",codeBox.value,"text/javascript;charset=utf-8"));controls.append(generateButton,runButton,exportButton);stage.append(controls);
 const loading=node("p",{class:"integrated-data-summary"},"جارٍ تحميل محرر Blockly…");stage.append(loading);
 const area=node("div",{class:"integrated-blockly-workspace",id:"blocklyWorkspace"});area.style.height="480px";area.style.minHeight="480px";area.style.width="100%";area.style.background="#fff";area.style.border="1px solid #d8d8d0";area.style.borderRadius="12px";stage.append(area);
 const codeBox=node("textarea",{class:"integrated-blockly-code","aria-label":"JavaScript الناتج",rows:"10",readonly:"readonly"});codeBox.style.width="100%";codeBox.style.direction="ltr";codeBox.style.fontFamily="monospace";stage.append(codeBox);
 const preview=node("iframe",{title:"معاينة تشغيل كود Blockly",class:"integrated-blockly-preview"});preview.setAttribute("sandbox","allow-scripts");preview.style.width="100%";preview.style.minHeight="180px";preview.style.border="1px solid #d8d8d0";preview.style.borderRadius="12px";stage.append(preview);
 try{
  const base="https://unpkg.com/blockly@11.2.2/";
  await loadScriptOnce(base+"blockly.min.js");await loadScriptOnce(base+"blocks.min.js");await loadScriptOnce(base+"javascript.min.js");
  if(token!==renderToken||activeEditorId!=="blocks")return;
  if(!window.Blockly)throw new Error("مكتبة Blockly لم تتهيأ");
  loading.remove();
  blockWorkspace=window.Blockly.inject(area,{toolbox:{kind:"categoryToolbox",contents:[
   {kind:"category",name:"منطق",categorystyle:"logic_category",contents:[{kind:"block",type:"controls_if"},{kind:"block",type:"logic_compare"},{kind:"block",type:"logic_operation"},{kind:"block",type:"logic_boolean"},{kind:"block",type:"logic_negate"}]},
   {kind:"category",name:"حلقات",categorystyle:"loop_category",contents:[{kind:"block",type:"controls_repeat_ext"},{kind:"block",type:"controls_whileUntil"},{kind:"block",type:"controls_for"}]},
   {kind:"category",name:"رياضيات",categorystyle:"math_category",contents:[{kind:"block",type:"math_number"},{kind:"block",type:"math_arithmetic"},{kind:"block",type:"math_single"},{kind:"block",type:"math_random_int"}]},
   {kind:"category",name:"نصوص",categorystyle:"text_category",contents:[{kind:"block",type:"text"},{kind:"block",type:"text_print"},{kind:"block",type:"text_join"}]},
   {kind:"category",name:"متغيرات",custom:"VARIABLE"},
   {kind:"category",name:"دوال",custom:"PROCEDURE",kind:"category"}
  ]},trashcan:true,scrollbars:true,toolboxPosition:"start",horizontalLayout:false,renderer:"zelos"});
  if(s.workspace)window.Blockly.serialization.workspaces.load(s.workspace,blockWorkspace);
  blockWorkspace.addChangeListener(()=>{generate();save()});generate();save();
 }catch(error){loading.textContent="تعذر تشغيل محرر Blockly: "+(error.message||"تحقق من اتصال الإنترنت.");}
 function generate(){if(!blockWorkspace||!window.javascript?.javascriptGenerator)return;try{codeBox.value=window.javascript.javascriptGenerator.workspaceToCode(blockWorkspace)}catch(e){codeBox.value="/* تعذر توليد الكود: "+e.message+" */"}}
 function run(){generate();const safe=codeBox.value.split("</script").join("<\\/script");preview.srcdoc='<!doctype html><meta charset="utf-8"><body style="font-family:Arial;padding:16px"><h3>نتيجة التشغيل</h3><pre id="output"></pre><script>const log=(...a)=>document.getElementById("output").textContent+=a.join(" ")+"\\n";console.log=log;try{'+safe+'}catch(e){log("Error:",e.message)}<\\/script>'}
}
function showVector(){
 const s=saved("vector");header("استوديو الرسوم المتجهة","أنشئ عناصر SVG، وحددها واسحبها لتحريكها، غيّر لونها أو احذفها، ثم صدّر الرسم.");
 const bar=node("div",{class:"integrated-editor-controls"}),color=node("input",{id:"vectorColor",type:"color",value:"#687747"}),txt=node("input",{id:"vectorText",placeholder:"النص المراد إضافته"}),remove=btn("حذف العنصر المحدد",()=>{if(selected){selected.remove();selected=null;save()}});remove.disabled=true;
 bar.append(node("label",{},"اللون "),color,txt,btn("مستطيل",()=>add("rect")),btn("دائرة",()=>add("circle")),btn("نص",()=>add("text")),remove,btn("تصدير SVG",()=>download("lova-design.svg",new XMLSerializer().serializeToString($("vectorSvg")),"image/svg+xml")));stage.append(bar);
 const svg=node("svg",{id:"vectorSvg",class:"vector-canvas",viewBox:"0 0 900 520",xmlns:"http://www.w3.org/2000/svg"});svg.innerHTML='<rect width="900" height="520" fill="white"/>'+(s.svg||"");stage.append(svg);
 let selected=null,drag=null;
 function choose(el){if(selected)selected.removeAttribute("stroke-dasharray");selected=el;if(selected)selected.setAttribute("stroke-dasharray","5 4");remove.disabled=!selected;color.value=selected?.getAttribute("fill")||"#687747"}
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function position(el,x,y){if(el.tagName==="rect"||el.tagName==="text"){el.setAttribute("x",x);el.setAttribute("y",y)}else if(el.tagName==="circle"){el.setAttribute("cx",x);el.setAttribute("cy",y)}}
 function coords(el){return el.tagName==="circle"?[Number(el.getAttribute("cx")),Number(el.getAttribute("cy"))]:[Number(el.getAttribute("x")),Number(el.getAttribute("y"))]}
 svg.querySelectorAll("[data-item]").forEach(bindItem);
 svg.addEventListener("pointerdown",ev=>{const el=ev.target.closest("[data-item]");if(!el)return;choose(el);const p=point(ev),[x,y]=coords(el);drag={el,dx:p.x-x,dy:p.y-y};svg.setPointerCapture(ev.pointerId)});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;const p=point(ev);position(drag.el,p.x-drag.dx,p.y-drag.dy)});
 svg.addEventListener("pointerup",()=>{if(drag){drag=null;save()}});
 color.addEventListener("input",()=>{if(selected){selected.setAttribute("fill",color.value);save()}});
 function bindItem(el){el.style.cursor="move";el.addEventListener("click",ev=>{ev.stopPropagation();choose(el)})}
 function add(type){const el=document.createElementNS("http://www.w3.org/2000/svg",type),index=svg.querySelectorAll("[data-item]").length,x=70+index*25,y=90+index*25;if(type==="rect"){el.setAttribute("x",x);el.setAttribute("y",y);el.setAttribute("width","180");el.setAttribute("height","110");el.setAttribute("rx","8")}if(type==="circle"){el.setAttribute("cx",x);el.setAttribute("cy",y);el.setAttribute("r","55")}if(type==="text"){el.setAttribute("x",x);el.setAttribute("y",y);el.setAttribute("font-size","30");el.textContent=$("vectorText").value||"نص جديد"}el.setAttribute("fill",color.value);el.dataset.item="1";svg.append(el);bindItem(el);choose(el);save()}
}
function showData(){
 const s=saved("data");let rows=Array.isArray(s.rows)?s.rows:[["البند","الكمية","القيمة"],["","",""],["","",""],["","",""]];let headers=Array.isArray(s.headers)&&s.headers.length?s.headers:Array.from({length:Math.max(3,rows[0]?.length||3)},(_,i)=>"عمود "+(i+1));
 header("استوديو الجداول والبيانات","جدول قابل للتحرير مع استيراد وتصدير CSV، إدارة الصفوف والأعمدة، وحسابات العمود المحدد.");
 const bar=node("div",{class:"integrated-editor-controls"}),column=node("select",{"aria-label":"العمود المطلوب حسابه"});bar.append(btn("إضافة صف",()=>addRow()),btn("إضافة عمود",addCol),btn("حذف آخر عمود",removeCol),btn("مجموع العمود",()=>calc("sum")),btn("متوسط العمود",()=>calc("avg")),btn("استيراد CSV",()=>file.click()),btn("تصدير CSV",exportCsv));headers.forEach((h,i)=>column.append(node("option",{value:String(i)},"العمود "+(i+1)+" — "+h)));bar.append(column);stage.append(bar);
 const file=node("input",{type:"file",accept:".csv,text/csv","aria-label":"استيراد ملف CSV"});file.hidden=true;stage.append(file);
 const table=node("table",{class:"integrated-data-table"}),head=node("thead"),headRow=node("tr"),body=node("tbody");table.append(head,body);stage.append(table);const summary=node("p",{class:"integrated-data-summary"},"اختر عموداً ثم نفّذ عملية الجمع أو المتوسط.");stage.append(summary);
 function refreshHeaders(){headRow.replaceChildren();headers.forEach((name,index)=>{const th=node("th"),input=node("input",{type:"text","aria-label":"اسم العمود "+(index+1)});input.value=name;input.addEventListener("input",()=>{headers[index]=input.value;refreshColumnChoices();save()});th.append(input);headRow.append(th)});headRow.append(node("th",{},"إجراء"));refreshColumnChoices()}
 function refreshColumnChoices(){const previous=column.value;column.replaceChildren();headers.forEach((h,i)=>column.append(node("option",{value:String(i)},"العمود "+(i+1)+" — "+h)));if(Number(previous)<headers.length)column.value=previous}
 function renderRows(){body.replaceChildren();rows.forEach((values,index)=>{const row=node("tr");headers.forEach((_,i)=>{const td=node("td"),input=node("input",{type:"text","aria-label":"صف "+(index+1)+" عمود "+(i+1)});input.value=values[i]??"";input.addEventListener("input",save);td.append(input);row.append(td)});const action=node("td"),del=btn("حذف",()=>{rows.splice(index,1);renderRows();save()});action.append(del);row.append(action);body.append(row)})}
 function addRow(values=[]){rows.push(headers.map((_,i)=>values[i]??""));renderRows();save()}
 function addCol(){headers.push("عمود "+(headers.length+1));rows.forEach(r=>r.push(""));refreshHeaders();renderRows();save()}
 function removeCol(){if(headers.length<=1){summary.textContent="يجب أن يبقى عمود واحد على الأقل.";return}headers.pop();rows.forEach(r=>r.pop());refreshHeaders();renderRows();save()}
 function calc(mode){const index=Number(column.value),values=rows.map(r=>String(r[index]??"").trim()).filter(v=>v!=="").map(v=>Number(v.replace(",","."))).filter(Number.isFinite);if(!values.length){summary.textContent="لا توجد قيم رقمية في العمود المحدد.";return}const total=values.reduce((a,b)=>a+b,0);summary.textContent=(mode==="sum"?"مجموع ":"متوسط ")+headers[index]+": "+(mode==="sum"?total:total/values.length)}
 function parseCsv(text){text=text.replace(/^\uFEFF/,"");const out=[];let row=[],value="",quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){value+='"';i++}else if(ch==='"')quoted=false;else value+=ch}else if(ch==='"')quoted=true;else if(ch===","){row.push(value);value=""}else if(ch==="\n"){row.push(value.replace(/\r$/,""));out.push(row);row=[];value=""}else value+=ch}if(value.length||row.length){row.push(value.replace(/\r$/,""));out.push(row)}return out.filter(r=>r.some(v=>v!==""))}
 file.addEventListener("change",async()=>{const selected=file.files?.[0];if(!selected)return;try{const parsed=parseCsv(await selected.text());if(!parsed.length)throw new Error("الملف فارغ");const width=Math.max(...parsed.map(r=>r.length));headers=Array.from({length:width},(_,i)=>parsed[0][i]||"عمود "+(i+1));rows=parsed.slice(1).map(r=>Array.from({length:width},(_,i)=>r[i]??""));refreshHeaders();renderRows();summary.textContent="تم استيراد "+rows.length+" صفاً من "+selected.name;save()}catch(e){summary.textContent="تعذر استيراد CSV: "+e.message}file.value=""});
 function exportCsv(){const allRows=[headers,...rows];const csv="\uFEFF"+allRows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");download("lova-data.csv",csv,"text/csv;charset=utf-8")}
 refreshHeaders();renderRows();
}


let draftingDocument=null;

function showDrafting(){
 const prior=saved("drafting");
 draftingDocument=prior.model||createDraftingDocument({id:(currentProject?.id||"draft")+"-drafting",title:(currentProject?.name||"مشروع معماري")+" — لوحة الرسم"});
 if(!validateDraftingDocument(draftingDocument).valid)draftingDocument=createDraftingDocument({id:(currentProject?.id||"draft")+"-drafting"});
 let activeLayer=draftingDocument.data.activeLayerId||"construction",selectedId="",start=null,preview=null,drag=null;
 const width=1200,height=850,ns="http://www.w3.org/2000/svg",history=[structuredClone(draftingDocument)];let historyIndex=0;
 const checkpoint=()=>{const snap=JSON.stringify(draftingDocument);if(JSON.stringify(history[historyIndex])===snap)return;history.splice(historyIndex+1);history.push(JSON.parse(snap));if(history.length>80)history.shift();historyIndex=history.length-1};
 const restore=index=>{if(index<0||index>=history.length)return;historyIndex=index;draftingDocument=structuredClone(history[index]);selectedId="";render();renderLayers();renderProperties();save()};
 header("LOVA Drafting Studio","رسم معماري متجهي قابل للتحرير: ارسم، حدّد، اسحب، اضبط الإحداثيات، استخدم الالتقاط الشبكي والطبقات، ثم صدّر اللوحة.");
 const controls=node("div",{class:"integrated-editor-controls"});
 const tool=node("select",{"aria-label":"أداة الرسم المعماري",id:"draftingTool"});
 [["select","تحديد وتحريك"],["pencil","قلم حر"],["line","خط إنشائي"],["rectangle","مستطيل"],["ellipse","دائرة / بيضاوي"],["dimension","بُعد خطي"],["text","تسمية"],["eraser","ممحاة"]].forEach(([v,t])=>tool.append(node("option",{value:v},t)));
 const scale=node("select",{"aria-label":"مقياس الطباعة الفعلي","title":"يحدد المقياس الحقيقي عند تصدير ورقة A3."});[["1:20","1:20"],["1:50","1:50"],["1:100","1:100"],["1:200","1:200"]].forEach(([v,t])=>scale.append(node("option",{value:v},t)));scale.value=draftingDocument.data.sheet.scale||"1:100";scale.addEventListener("change",()=>{draftingDocument.data.sheet.scale=scale.value;checkpoint();save()});
 const constraint=node("select",{"aria-label":"القيد الهندسي"});[["free","حر"],["horizontal","أفقي"],["vertical","عمودي"],["diagonal-45","زاوية 45°"]].forEach(([v,t])=>constraint.append(node("option",{value:v},t)));
 const snapLabel=node("label",{class:"drafting-toggle"},"التقاط للشبكة");const snap=node("input",{type:"checkbox",checked:true,"aria-label":"التقاط للشبكة"});snapLabel.prepend(snap);const objectSnapLabel=node("label",{class:"drafting-toggle"},"التقاط لنقاط العناصر");const objectSnap=node("input",{type:"checkbox",checked:true,"aria-label":"التقاط لنقاط العناصر"});objectSnapLabel.prepend(objectSnap);
 const color=node("input",{type:"color",value:"#30352B","aria-label":"لون الخط"});
 const stroke=node("select",{"aria-label":"سماكة القلم"});[["1","رفيع"],["2","متوسط"],["4","سميك"],["6","ثقيل"]].forEach(([v,t])=>stroke.append(node("option",{value:v},t)));
 const dxfInput=node("input",{type:"file",accept:".dxf,text/plain","aria-label":"استيراد ملف DXF"});dxfInput.hidden=true;dxfInput.addEventListener("change",async()=>{const file=dxfInput.files?.[0];if(!file)return;try{const result=importDraftingDxf(draftingDocument,await file.text());draftingDocument=result.document;selectedId="";checkpoint();render();renderLayers();renderProperties();save();setStatus("استوردنا "+result.imported+" عنصراً من ملف DXF. راجع الطبقة النشطة قبل متابعة التحرير.")}catch(e){setStatus("تعذر استيراد DXF: "+e.message)}finally{dxfInput.value=""}});
 controls.append(tool,scale,constraint,snapLabel,objectSnapLabel,color,stroke,btn("تراجع",()=>restore(historyIndex-1)),btn("إعادة",()=>restore(historyIndex+1)),btn("حذف المحدد",()=>{if(!selectedId)return;try{draftingDocument=removeDraftingEntity(draftingDocument,selectedId);selectedId="";checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("تصدير SVG",exportSvg),btn("تصدير ورقة A3 بمقياس حقيقي",exportPrintSvg),btn("تصدير DXF",()=>download("lova-drafting.dxf",exportDraftingDxf(draftingDocument),"application/dxf")),btn("استيراد DXF",()=>dxfInput.click()),dxfInput,btn("تصدير JSON",()=>download("lova-drafting.json",JSON.stringify(draftingDocument,null,2),"application/json")));
 stage.append(controls);
 const layout=node("div",{class:"drafting-layout"}),layerPanel=node("aside",{class:"drafting-layers"});layerPanel.append(node("strong",{},"الطبقات"));
 const layerList=node("div",{class:"drafting-layer-list"});layerPanel.append(layerList);
 const properties=node("section",{class:"drafting-properties"});properties.append(node("strong",{},"خصائص العنصر"));
 const propFields=node("div",{class:"drafting-property-fields"});properties.append(propFields);layerPanel.append(properties);
 const canvasWrap=node("div",{class:"drafting-canvas-wrap"}),svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 "+width+" "+height);svg.setAttribute("role","img");svg.setAttribute("aria-label","لوحة الرسم المعماري");svg.setAttribute("tabindex","0");svg.classList.add("drafting-canvas");
 svg.innerHTML='<defs><pattern id="draftGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e8e7df" stroke-width="1"/></pattern></defs><rect width="1200" height="850" fill="#fff"/><rect width="1200" height="850" fill="url(#draftGrid)"/><rect x="25" y="25" width="1150" height="800" fill="none" stroke="#b8b8a9" stroke-width="1.5"/>';
 canvasWrap.append(svg);layout.append(layerPanel,canvasWrap);stage.append(layout);
 const statusLine=node("p",{class:"drafting-status"},"لوحة رسم متريّة • 10 وحدات رسم = متر واحد • تصدير A3 يضبط المقياس فعلياً ويمنع تصدير رسم لا يتسع للورقة.");stage.append(statusLine);
 function point(event){const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const m=svg.getScreenCTM();if(!m)return{x:0,y:0};const q=p.matrixTransform(m.inverse());return{x:q.x,y:q.y}}
 function snapped(p){return snap.checked?{x:Math.round(p.x/10)*10,y:Math.round(p.y/10)*10}:{x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10}}
 function objectSnapped(p,excludeId=null){if(!objectSnap.checked)return p;const hit=findDraftingSnapPoint(draftingDocument,p,14,excludeId);return hit?{x:hit.x,y:hit.y}:p}
 function el(tag,attrs){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n}
 const snapIndicator=el("circle",{r:9,fill:"none",stroke:"#E98235","stroke-width":2,"stroke-dasharray":"3 2","data-snap-indicator":"1","pointer-events":"none"});snapIndicator.style.display="none";svg.append(snapIndicator);
 function render(){
  svg.querySelectorAll("[data-entity]").forEach(n=>n.remove());
  for(const item of draftingDocument.data.entities){
   const layer=draftingDocument.data.layers.find(l=>l.id===item.layerId);if(layer&&!layer.visible)continue;
   let shape;const common={fill:"none",stroke:item.color||"#30352B","stroke-width":item.stroke||2,"stroke-linecap":"round","stroke-linejoin":"round","data-entity":item.id,"vector-effect":"non-scaling-stroke"};
   if(item.type==="line")shape=el("line",{...common,x1:item.x,y1:item.y,x2:item.x2,y2:item.y2});
   else if(item.type==="rectangle")shape=el("rect",{...common,x:item.x,y:item.y,width:item.width,height:item.height});
   else if(item.type==="ellipse")shape=el("ellipse",{...common,cx:item.x+item.width/2,cy:item.y+item.height/2,rx:Math.abs(item.width/2),ry:Math.abs(item.height/2)});
   else if(item.type==="pencil")shape=el("path",{...common,d:item.path||""});
   else if(item.type==="dimension"){shape=el("g",{...common});shape.append(el("line",{x1:item.x,y1:item.y,x2:item.x2,y2:item.y2,stroke:item.color||"#687747","stroke-width":1.5}),el("line",{x1:item.x,y1:item.y-8,x2:item.x,y2:item.y+8,stroke:item.color||"#687747"}),el("line",{x1:item.x2,y1:item.y2-8,x2:item.x2,y2:item.y2+8,stroke:item.color||"#687747"}));const label=el("text",{x:(item.x+item.x2)/2,y:(item.y+item.y2)/2-8,fill:item.color||"#687747","font-size":15,"text-anchor":"middle",stroke:"none"});label.textContent=(Math.hypot(item.x2-item.x,item.y2-item.y)/10).toFixed(2)+" م";shape.append(label)}
   else if(item.type==="text"){shape=el("text",{...common,x:item.x,y:item.y,fill:item.color||"#30352B","font-size":item.fontSize||20,stroke:"none"});shape.textContent=item.text||"ملاحظة"}
   if(shape){if(item.id===selectedId){shape.setAttribute("stroke","#E98235");shape.setAttribute("stroke-width",Math.max(3,Number(item.stroke||2)+1))}svg.append(shape)}
  }
  renderDraftingGrips();
 }

 function renderDraftingGrips(){
  svg.querySelectorAll("[data-drafting-grip]").forEach(n=>n.remove());
  const item=draftingDocument.data.entities.find(e=>e.id===selectedId);if(!item)return;
  const layer=draftingDocument.data.layers.find(l=>l.id===item.layerId);if(layer?.locked||!layer?.visible)return;
  let points=[];
  if(item.type==="line"||item.type==="dimension")points=[["start",item.x,item.y],["end",item.x2,item.y2]];
  else if(item.type==="rectangle"||item.type==="ellipse")points=[["nw",item.x,item.y],["ne",item.x+item.width,item.y],["sw",item.x,item.y+item.height],["se",item.x+item.width,item.y+item.height]];
  else return;
  for(const [handle,x,y] of points)svg.append(el("circle",{cx:x,cy:y,r:7,fill:"#fff",stroke:"#E98235","stroke-width":2,"data-drafting-grip":handle,"data-grip-entity":item.id,"vector-effect":"non-scaling-stroke"}));
 }
 function renderProperties(){
  propFields.replaceChildren();const item=draftingDocument.data.entities.find(e=>e.id===selectedId);
  if(!item){propFields.append(node("p",{class:"drafting-empty"},"حدد عنصراً لعرض إحداثياته وتعديل أبعاده."));return}
  const styleLabel=node("label",{},"لون العنصر"),styleColor=node("input",{type:"color",value:item.color||"#30352B","aria-label":"لون العنصر"});styleColor.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{color:styleColor.value});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(styleLabel,styleColor);
  const weightLabel=node("label",{},"سماكة الخط"),weight=node("select",{"aria-label":"سماكة خط العنصر"});[["1","رفيع"],["2","متوسط"],["4","سميك"],["6","ثقيل"]].forEach(([v,t])=>weight.append(node("option",{value:v},t)));weight.value=String(item.stroke||2);weight.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{stroke:Number(weight.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(weightLabel,weight);
  const layerLabel=node("label",{},"طبقة العنصر"),layerSelect=node("select",{"aria-label":"نقل العنصر إلى طبقة"});draftingDocument.data.layers.forEach(layer=>{const option=node("option",{value:layer.id},layer.name);option.disabled=layer.locked&&layer.id!==item.layerId;layerSelect.append(option)});layerSelect.value=item.layerId;layerSelect.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{layerId:layerSelect.value});checkpoint();render();renderLayers();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(layerLabel,layerSelect);
  const fields=["x","y","x2","y2","width","height"].filter(k=>Number.isFinite(item[k]));
  fields.forEach(key=>{const label=node("label",{},({x:"X",y:"Y",x2:"X النهاية",y2:"Y النهاية",width:"العرض",height:"الارتفاع"})[key]);const input=node("input",{type:"number",step:"0.1",value:String(Math.round(item[key]*10)/10)});input.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{[key]:Number(input.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(label,input)});
  if(item.type==="text"){const label=node("label",{},"النص");const input=node("input",{type:"text",value:item.text||""});input.addEventListener("change",()=>{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{text:input.value});checkpoint();render();save()});propFields.append(label,input)}
  if(item.type==="dimension"){
   const lines=draftingDocument.data.entities.filter(e=>e.type==="line");
   const label=node("label",{},"ربط البعد بخط هندسي");
   const targetSelect=node("select",{"aria-label":"الخط المرتبط بالبعد"});
   lines.forEach(line=>targetSelect.append(node("option",{value:line.id},line.id)));
   if(item.targetEntityId&&lines.some(line=>line.id===item.targetEntityId))targetSelect.value=item.targetEntityId;
   const linkButton=btn("ربط / تحديث البعد",()=>{try{if(!targetSelect.value)throw new Error("أضف خطاً هندسياً أولاً.");draftingDocument=associateDraftingDimension(draftingDocument,item.id,targetSelect.value);checkpoint();render();renderProperties();save();setStatus("أصبح البعد مرتبطاً بالخط ويتحدث عند تعديل هندسته.")}catch(e){setStatus(e.message)}});
   if(!lines.length)targetSelect.disabled=true;
   propFields.append(label,targetSelect,linkButton);
   if(item.targetEntityId)propFields.append(node("p",{class:"drafting-empty"},"هذا البعد مرتبط بالخط "+item.targetEntityId+" ويتتبع نقاطه."));
  }
  const hint=node("p",{class:"drafting-empty"},"اسحب العنصر لتحريكه. مفاتيح الأسهم تحركه بمقدار 0.1 متر؛ مع Shift بمقدار 1 متر.");propFields.append(hint);
 }
 function renderLayers(){layerList.replaceChildren();draftingDocument.data.layers.forEach(layer=>{const row=node("div",{class:"drafting-layer-row"});const pick=btn((activeLayer===layer.id?"● ":"○ ")+layer.name,()=>{activeLayer=layer.id;draftingDocument.data.activeLayerId=layer.id;renderLayers()});pick.classList.toggle("active",activeLayer===layer.id);const visible=node("input",{type:"checkbox","aria-label":"إظهار "+layer.name});visible.checked=layer.visible;visible.addEventListener("change",()=>{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{visible:visible.checked});checkpoint();render();save()});const locked=node("input",{type:"checkbox","aria-label":"قفل "+layer.name});locked.checked=layer.locked;locked.addEventListener("change",()=>{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{locked:locked.checked});checkpoint();renderLayers();save()});row.append(pick,visible,locked);layerList.append(row)})}
 function exportSvg(){const out=svg.cloneNode(true);out.querySelectorAll("[data-entity]").forEach(n=>n.removeAttribute("data-entity"));out.querySelectorAll("[data-drafting-grip],[data-snap-indicator],[data-preview]").forEach(n=>n.remove());out.setAttribute("xmlns",ns);out.setAttribute("width","1200");out.setAttribute("height","850");out.setAttribute("viewBox","0 0 1200 850");download("lova-drafting.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")}
 function exportPrintSvg(){
  const denominator=Number((draftingDocument.data.sheet.scale||"1:100").split(":")[1]);if(![20,50,100,200].includes(denominator)){setStatus("مقياس الطباعة غير مدعوم.");return}
  const visible=draftingDocument.data.entities.filter(item=>draftingDocument.data.layers.find(layer=>layer.id===item.layerId)?.visible!==false);
  if(!visible.length){setStatus("أضف عناصر إلى اللوحة قبل تصديرها.");return}
  const nodes=visible.map(item=>svg.querySelector('[data-entity="'+CSS.escape(item.id)+'"]')).filter(Boolean);
  if(nodes.length!==visible.length){setStatus("تعذر حساب حدود جميع العناصر؛ أعد رسم اللوحة ثم حاول.");return}
  let bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  try{for(const element of nodes){const b=element.getBBox();bounds.left=Math.min(bounds.left,b.x);bounds.top=Math.min(bounds.top,b.y);bounds.right=Math.max(bounds.right,b.x+b.width);bounds.bottom=Math.max(bounds.bottom,b.y+b.height)}}catch(e){setStatus("تعذر حساب حدود الطباعة في هذا المتصفح.");return}
  const factor=100/denominator,margin=10,printWidth=(bounds.right-bounds.left)*factor,printHeight=(bounds.bottom-bounds.top)*factor;
  if(printWidth>400||printHeight>277){setStatus("الرسم أكبر من ورقة A3 عند "+draftingDocument.data.sheet.scale+". اختر مقياساً أصغر أو قلّص الرسم. لا يمكن ضمان المقياس إذا جرى احتواء تلقائياً.");return}
  const out=el("svg",{xmlns:ns,width:"420mm",height:"297mm",viewBox:"0 0 420 297",version:"1.1"});
  out.append(el("rect",{x:0,y:0,width:420,height:297,fill:"#fff"}),el("rect",{x:10,y:10,width:400,height:277,fill:"none",stroke:"#687747","stroke-width":.25}));
  const group=el("g",{transform:"translate("+(210-(bounds.left+bounds.right)/2*factor)+" "+(148.5-(bounds.top+bounds.bottom)/2*factor)+") scale("+factor+")"});
  nodes.forEach((element,index)=>{const copy=element.cloneNode(true);copy.removeAttribute("data-entity");copy.removeAttribute("vector-effect");copy.querySelectorAll("[data-drafting-grip],[data-snap-indicator],[data-preview]").forEach(n=>n.remove());const weight=Math.max(.13,Number(visible[index].stroke||2)*.125),sourceWeight=weight/factor;copy.setAttribute("stroke-width",String(sourceWeight));if(copy.tagName.toLowerCase()==="text")copy.setAttribute("font-size",String(2.5/factor));copy.querySelectorAll("line,path,rect,ellipse,text").forEach(child=>{child.removeAttribute("vector-effect");child.setAttribute("stroke-width",String(sourceWeight));if(child.tagName.toLowerCase()==="text")child.setAttribute("font-size",String(2.5/factor))});group.append(copy)});
  out.append(group);
  const title=el("text",{x:210,y:293,"font-size":2.5,"text-anchor":"middle",fill:"#30352B"});title.textContent=(draftingDocument.title||"LOVA Drafting")+" • A3 • "+draftingDocument.data.sheet.scale+" • اطبع بالحجم الفعلي 100%";out.append(title);
  download("lova-drafting-A3-"+draftingDocument.data.sheet.scale.replace(":","-")+".svg",new XMLSerializer().serializeToString(out),"image/svg+xml");setStatus("تم تجهيز ورقة A3 بمقياس هندسي "+draftingDocument.data.sheet.scale+". عند الطباعة اختر 100% أو Actual size وألغِ Fit to page.");
 }
 svg.addEventListener("pointerdown",event=>{
  const p=objectSnapped(snapped(point(event))),mode=tool.value;
  if(mode==="text"){const text=prompt("اكتب التسمية المعمارية:");if(text){draftingDocument=addDraftingEntity(draftingDocument,{type:"text",x:p.x,y:p.y,text,color:color.value,layerId:activeLayer});selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}return}
  if(mode==="select"){
   const grip=event.target.closest("[data-drafting-grip]");if(grip&&grip.getAttribute("data-grip-entity")===selectedId){drag={id:selectedId,grip:grip.getAttribute("data-drafting-grip"),origin:p,base:structuredClone(draftingDocument)};svg.setPointerCapture(event.pointerId);return}
   const hit=event.target.closest("[data-entity]");selectedId=hit?.getAttribute("data-entity")||"";render();renderProperties();
   if(selectedId){const item=draftingDocument.data.entities.find(e=>e.id===selectedId);if(draftingDocument.data.layers.find(l=>l.id===item.layerId)?.locked){setStatus("العنصر في طبقة مقفلة؛ افتح الطبقة لتحريكه.");return}drag={id:selectedId,origin:point(event),base:structuredClone(draftingDocument)};svg.setPointerCapture(event.pointerId)}
   return;
  }
  if(mode==="eraser"){const hit=event.target.closest("[data-entity]");if(hit){try{draftingDocument=removeDraftingEntity(draftingDocument,hit.getAttribute("data-entity"));selectedId="";checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}return}
  if(draftingDocument.data.layers.find(l=>l.id===activeLayer)?.locked){setStatus("هذه الطبقة مقفلة. افتحها قبل الرسم.");return}
  start=p;preview=mode==="pencil"?[p]:null;svg.setPointerCapture(event.pointerId);
 });
 svg.addEventListener("pointermove",event=>{
  const raw=snapped(point(event)),snapHit=objectSnap.checked?findDraftingSnapPoint(draftingDocument,raw,14,drag?.id):null,p=snapHit?{x:snapHit.x,y:snapHit.y}:raw;if(snapHit){snapIndicator.setAttribute("cx",String(snapHit.x));snapIndicator.setAttribute("cy",String(snapHit.y));snapIndicator.style.display=""}else snapIndicator.style.display="none";
  if(drag){try{if(drag.grip)draftingDocument=resizeDraftingEntity(drag.base,drag.id,drag.grip,p);else draftingDocument=translateDraftingEntity(drag.base,drag.id,p.x-drag.origin.x,p.y-drag.origin.y);render()}catch(e){setStatus(e.message)}return}
  if(!start)return;if(tool.value==="pencil"){preview.push(p);drawPreview()}
 });
 function drawPreview(){svg.querySelectorAll("[data-preview]").forEach(n=>n.remove());if(!preview?.length)return;svg.append(el("path",{d:preview.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" "),fill:"none",stroke:color.value,"stroke-width":Number(stroke.value),"data-preview":"1"}))}
 svg.addEventListener("pointercancel",event=>{if(drag){draftingDocument=structuredClone(drag.base);drag=null;render();renderProperties()}start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove())});
 svg.addEventListener("pointerup",event=>{
  if(drag){if(JSON.stringify(draftingDocument)!==JSON.stringify(drag.base)){checkpoint();save()}drag=null;render();renderProperties();return}
  if(!start)return;let end=objectSnapped(snapped(point(event)));const mode=tool.value;if((mode==="line"||mode==="dimension")&&constraint.value!=="free")end=constrainDraftingPoint(start,end,constraint.value);let item={type:mode,x:start.x,y:start.y,x2:end.x,y2:end.y,color:color.value,stroke:Number(stroke.value),layerId:activeLayer};
  if(mode==="rectangle"||mode==="ellipse"){item.width=end.x-start.x;item.height=end.y-start.y;if(item.width<0){item.x=end.x;item.width=-item.width}if(item.height<0){item.y=end.y;item.height=-item.height}}
  if(mode==="pencil")item={...item,path:preview.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ")};
  if(["line","rectangle","ellipse","dimension","pencil"].includes(mode)){try{draftingDocument=addDraftingEntity(draftingDocument,item);selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}
  start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove())
 });
 svg.addEventListener("keydown",event=>{
  if(event.target!==svg)return;
  if(event.key==="Delete"||event.key==="Backspace"){if(selectedId){try{draftingDocument=removeDraftingEntity(draftingDocument,selectedId);selectedId="";checkpoint();render();renderProperties();save();event.preventDefault()}catch(e){setStatus(e.message)}}return}
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.key)&&selectedId){const step=event.shiftKey?10:1,dx=event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0,dy=event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0;try{draftingDocument=translateDraftingEntity(draftingDocument,selectedId,dx,dy);checkpoint();render();renderProperties();save();event.preventDefault()}catch(e){setStatus(e.message)}}
  if(event.ctrlKey&&event.key.toLowerCase()==="z"){restore(historyIndex-1);event.preventDefault()}
  if(event.ctrlKey&&event.key.toLowerCase()==="y"){restore(historyIndex+1);event.preventDefault()}
 });
 renderLayers();render();renderProperties();
}

let architectureModel=null;


function showArchitecture(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-draft",title:currentProject?.name||"مخطط معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 const history=[structuredClone(architectureModel)];let historyIndex=0;function recordHistory(){const snapshot=JSON.stringify(architectureModel);if(JSON.stringify(history[historyIndex])===snapshot)return;history.splice(historyIndex+1);history.push(JSON.parse(snapshot));if(history.length>60)history.shift();historyIndex=history.length-1}function restoreHistory(index){if(index<0||index>=history.length)return;historyIndex=index;architectureModel=structuredClone(history[historyIndex]);activeLevelId=architectureModel.data.levels[0]?.id||"level-1";selectedId="";updateGrid();refreshAxisList();refreshLevels();draw();save();recordHistory()}
 header("LOVA Architecture Studio","مخطط معماري ثنائي الأبعاد بمقياس متري. أنشئ مستويات، وارسم الجدران والغرف والأبواب والنوافذ والأعمدة، ثم حرّك العناصر وعدّل أبعادها وصدّر الملف.");
 let selectedId="",activeLevelId=architectureModel.data.levels[0]?.id||"level-1",drag=null;
 let scale=50;const ns="http://www.w3.org/2000/svg";
 const bar=node("div",{class:"integrated-editor-controls"});
 const tool=node("select",{"aria-label":"أداة المعمار"});
 [["select","تحديد وتحريك"],["wall","جدار"],["room","غرفة"],["door","باب"],["window","نافذة"],["column","عمود"],["slab","بلاطة"],["beam","كمرة"],["stair","درج"],["dimension","قياس"],["text","نص / تسمية"]].forEach(([v,t])=>tool.append(node("option",{value:v},t)));
 const grid=node("select",{"aria-label":"شبكة القياس"}),zoom=node("select",{"aria-label":"مقياس التكبير"}),viewMode=node("select",{"aria-label":"نمط العرض"});viewMode.append(node("option",{value:"2d"},"مسقط 2D"),node("option",{value:"front"},"واجهة أمامية"),node("option",{value:"section"},"مسقط أفقي مقطوع"),node("option",{value:"vsection"},"قطاع رأسي"),node("option",{value:"3d"},"منظور 3D"));[[25,"50%"],[35,"70%"],[50,"100%"],[75,"150%"],[100,"200%"]].forEach(([v,t])=>zoom.append(node("option",{value:v},t)));zoom.value="50";
 [["0.1","10 سم"],["0.2","20 سم"],["0.5","50 سم"],["1","1 متر"]].forEach(([v,t])=>grid.append(node("option",{value:v},t)));
 grid.value=String(architectureModel.data.grid);
 const facadeAxis=node("select",{"aria-label":"اتجاه الواجهة"});facadeAxis.append(node("option",{value:"y"},"واجهة على محور Y"),node("option",{value:"x"},"واجهة على محور X"));const facadeY=node("input",{type:"number",step:"0.1",value:"0","aria-label":"موضع مستوى الواجهة بالمتر",title:"موضع مستوى الواجهة بالمتر"}),sectionZ=node("input",{type:"number",step:"0.1",min:"0",value:"1.2","aria-label":"ارتفاع مستوى القطع عن الطابق بالمتر",title:"ارتفاع مستوى القطع عن الطابق بالمتر"}),cameraAngle=node("input",{type:"number",min:"0",max:"359",step:"15",value:"45","aria-label":"زاوية كاميرا المنظور"}),cameraZoom=node("select",{"aria-label":"تكبير المنظور ثلاثي الأبعاد"});[[14,"صغير"],[18,"متوسط"],[22,"عادي"],[28,"كبير"],[34,"كبير جداً"]].forEach(([v,t])=>cameraZoom.append(node("option",{value:v},t)));cameraZoom.value="22";const levels=node("select",{"aria-label":"المستوى المعماري"}),layerSelect=node("select",{"aria-label":"طبقة الرسم"});
 const levelName=node("input",{type:"text",placeholder:"اسم المستوى","aria-label":"اسم المستوى"}),levelElevation=node("input",{type:"number",step:"0.1",placeholder:"المنسوب م","aria-label":"منسوب المستوى بالمتر"}),moveToLevel=node("select",{"aria-label":"نقل العناصر إلى مستوى"});
 const levelAdd=btn("إضافة مستوى",()=>{const name=levelName.value.trim()||"مستوى جديد";const id="level-"+(architectureModel.data.levels.length+1)+"-"+Date.now();const elevation=levelElevation.value===""?architectureModel.data.levels.length*3:Number(levelElevation.value);try{architectureModel=addArchitectureLevel(architectureModel,{id,name,elevation});activeLevelId=id;levelName.value="";levelElevation.value="";refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const levelRename=btn("تسمية المستوى",()=>{const value=levelName.value.trim();if(!value){setStatus("اكتب اسم المستوى الجديد.");return}try{architectureModel=updateArchitectureLevel(architectureModel,activeLevelId,{name:value,elevation:levelElevation.value===""?architectureModel.data.levels.find(x=>x.id===activeLevelId).elevation:Number(levelElevation.value)});levelName.value="";levelElevation.value="";refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const levelRemove=btn("حذف المستوى",()=>{if(architectureModel.data.levels.length<=1){setStatus("لا يمكن حذف المستوى الأخير.");return}const hasElements=architectureModel.data.elements.some(x=>x.levelId===activeLevelId),destination=moveToLevel.value;if(hasElements&&!destination){setStatus("اختر مستوى لنقل العناصر إليه قبل الحذف.");return}try{architectureModel=removeArchitectureLevel(architectureModel,activeLevelId,{moveElementsTo:destination});activeLevelId=architectureModel.data.levels[0].id;refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const del=btn("حذف العنصر",()=>{if(!selectedId)return;try{architectureModel=removeArchitectureElement(architectureModel,selectedId);selectedId="";draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const duplicate=btn("نسخ العنصر",()=>{if(!selectedId)return;try{architectureModel=duplicateArchitectureElement(architectureModel,selectedId);selectedId=architectureModel.data.elements.at(-1).id;draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}});
 const undo=btn("تراجع",()=>restoreHistory(historyIndex-1)),redo=btn("إعادة",()=>restoreHistory(historyIndex+1));
 const rotateLeft=btn("تدوير −15°",()=>rotateSelected(-15)),rotateRight=btn("تدوير +15°",()=>rotateSelected(15));
 const importJson=node("input",{type:"file",accept:"application/json,.json","aria-label":"استيراد مخطط JSON"});importJson.addEventListener("change",async()=>{const file=importJson.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const check=validateArchitectureModel(parsed);if(!check.valid)throw new Error(check.errors.join("، "));architectureModel=migrateArchitectureLayers(parsed);activeLevelId=architectureModel.data.levels[0].id;selectedId="";grid.value=String(parsed.data.grid);refreshLevels();draw();save();recordHistory();setStatus("تم استيراد المخطط والتحقق من بياناته.")}catch(e){setStatus("تعذر الاستيراد: "+e.message)}finally{importJson.value=""}});
 const exp=btn("تصدير SVG",()=>{const out=svg.cloneNode(true);out.setAttribute("xmlns", "http://www.w3.org/2000/svg");download("lova-architecture.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")});
 const json=btn("تصدير بيانات JSON",()=>download("lova-architecture.json",JSON.stringify(architectureModel,null,2),"application/json"));
 const csv=btn("جدول الكميات CSV",()=>{const rows=[["المستوى","الطبقة","النوع","التسمية","X م","Y م","العرض الأفقي م","العمق الأفقي م","الارتفاع الرأسي م","الدوران °","المساحة م²","الحجم التقريبي م³"]];for(const el of architectureModel.data.elements){const level=architectureModel.data.levels.find(x=>x.id===el.levelId),layer=architectureModel.data.layers.find(x=>x.id===el.layerId),z=el.properties?.zHeight??defaultHeightUI(el.type),area=["room","slab"].includes(el.type)?el.width*el.height:"",volume=["wall","column","slab","beam"].includes(el.type)?el.width*el.height*z:"";rows.push([level?.name||"",layer?.name||"",el.type,el.label||"",el.x,el.y,el.width,el.height,z,el.rotation,area===""?"":area.toFixed(2),volume===""?"":volume.toFixed(3)])}const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};download("lova-architecture-quantities.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8")});
 const print=btn("طباعة / PDF",()=>{const copy=svg.cloneNode(true);copy.setAttribute("xmlns",ns);const w=window.open("","_blank");if(!w){setStatus("اسمح بفتح نافذة الطباعة.");return}w.document.write("<!doctype html><html lang='ar'><meta charset='utf-8'><title>LOVA Architecture</title><style>@page{size:A3 landscape;margin:12mm}body{margin:0;font-family:Arial}svg{width:100%;height:auto}</style>"+new XMLSerializer().serializeToString(copy)+"</html>");w.document.close();w.focus();w.print()});
 function controlGroup(key,label,description,items){const group=node("section",{class:"architecture-control-group","aria-label":label,"data-arch-group":key});group.append(node("strong",{class:"architecture-control-group-title"},label));if(description)group.append(node("small",{class:"architecture-control-group-help"},description));const controls=node("div",{class:"architecture-control-group-items"});items.forEach(item=>{if(item instanceof HTMLInputElement||item instanceof HTMLSelectElement){item.title=item.getAttribute("aria-label")||label;controls.append(item)}else controls.append(item)});group.append(controls);bar.append(group);return group}
 controlGroup("drawing","أدوات الرسم","اختر نوع العنصر ثم ارسمه على اللوحة.",[tool]);
 controlGroup("view","الشبكة والعرض","تحكم بمقياس الرسم ونوع المشهد.",[grid,zoom,viewMode]);
 controlGroup("facade","إعدادات الواجهة","تظهر فقط في الواجهة الأمامية والقطاع الرأسي.",[facadeAxis,facadeY]);
 controlGroup("section","إعدادات المسقط المقطعي","حدد ارتفاع مستوى القطع الأفقي بالمتر.",[sectionZ]);
 controlGroup("camera","إعدادات المنظور ثلاثي الأبعاد","غيّر زاوية الكاميرا وحجم المشهد التوضيحي.",[cameraAngle,cameraZoom]);
 controlGroup("levels","إدارة الطوابق","أضف الطوابق وسمّها وحدد منسوبها وانقل العناصر قبل حذف طابق يحتوي رسومات.",[levels,levelName,levelElevation,moveToLevel,levelAdd,levelRename,levelRemove]);
 controlGroup("edit","تعديل العنصر المحدد","حدد عنصراً في المسقط ثنائي الأبعاد لتفعيل أدوات التعديل.",[del,duplicate,undo,redo,rotateLeft,rotateRight]);
 controlGroup("export","استيراد وتصدير وطباعة","احفظ نسخة قابلة للتحرير أو جدول الكميات أو نسخة للطباعة.",[importJson,exp,json,csv,print]);
 function updateViewControls(){const mode=viewMode.value;for(const group of bar.querySelectorAll("[data-arch-group]")){const key=group.dataset.archGroup;const visible=key==="facade"?(mode==="front"||mode==="vsection"):key==="section"?mode==="section":key==="camera"?mode==="3d":true;group.hidden=!visible}}
 stage.append(bar);updateViewControls();
 const quickGuide=node("details",{class:"architecture-quick-guide"});quickGuide.append(node("summary",{},"دليل الاستخدام السريع واختصارات لوحة المفاتيح"));
 const guideText=node("div",{class:"architecture-quick-guide-content"});
 [["1","اختر أداة الرسم، مثل جدار أو غرفة أو باب، ثم اسحب على لوحة المسقط 2D."],["2","اختر تحديد وتحريك للنقر على عنصر، ثم غيّر خصائصه من لوحة خصائص العنصر."],["3","استخدم إدارة الطوابق لإضافة طابق وتحديد منسوبه. لا تحذف طابقاً يحتوي عناصر دون نقلها."],["4","تظهر إعدادات الواجهة أو القطع أو المنظور فقط عند اختيار نمط العرض الموافق."],["5","صدّر JSON للاحتفاظ بالمخطط القابل للاستيراد والتعديل؛ SVG للصورة المتجهة؛ CSV لجدول العناصر؛ والطباعة لحفظ PDF."]].forEach(([n,t])=>{const row=node("p",{});row.append(node("strong",{},n+"."),document.createTextNode(" "+t));guideText.append(row)});
 guideText.append(node("p",{},"اختصارات: Ctrl/Cmd + Z للتراجع، Ctrl/Cmd + Y للإعادة، Ctrl/Cmd + D لنسخ العنصر، Delete للحذف، وEscape لإلغاء التحديد أو الحركة."));
 quickGuide.append(guideText);stage.append(quickGuide);
 const siteDetails=node("details",{class:"architecture-site-settings"}),siteSummary=node("summary",{},"إعدادات الموقع والمحاور");siteDetails.append(siteSummary);const siteFields=node("div",{class:"architecture-site-fields"}),siteName=node("input",{type:"text",placeholder:"اسم الموقع","aria-label":"اسم الموقع"}),northAngle=node("input",{type:"number",min:"0",max:"359",step:"1","aria-label":"زاوية الشمال بالدرجات"});siteName.value=architectureModel.data.site?.name||"";northAngle.value=String(architectureModel.data.site?.northAngle||0);siteFields.append(node("label",{},"الموقع"),siteName,node("label",{},"زاوية الشمال °"),northAngle,btn("حفظ إعدادات الموقع",()=>{try{architectureModel=updateArchitectureSite(architectureModel,{name:siteName.value,northAngle:Number(northAngle.value)});save();recordHistory();draw();setStatus("تم حفظ إعدادات الموقع.")}catch(e){setStatus(e.message)}}));
 const axisName=node("input",{type:"text",placeholder:"اسم المحور مثل A أو 1","aria-label":"اسم المحور"}),axisOrientation=node("select",{"aria-label":"اتجاه المحور"});axisOrientation.append(node("option",{value:"x"},"أفقي"),node("option",{value:"y"},"عمودي"));const axisPosition=node("input",{type:"number",step:"0.1",value:"0","aria-label":"موضع المحور بالمتر"}),axisList=node("div",{class:"architecture-axis-list"});siteFields.append(node("strong",{},"شبكة المحاور"),axisName,axisOrientation,axisPosition,btn("إضافة محور",()=>{try{architectureModel=addArchitectureAxis(architectureModel,{id:"axis-"+Date.now(),name:axisName.value,orientation:axisOrientation.value,position:Number(axisPosition.value)});axisName.value="";refreshAxisList();draw();save();recordHistory()}catch(e){setStatus(e.message)}}),axisList);siteDetails.append(siteFields);stage.append(siteDetails);
 const layout=node("div",{class:"architecture-studio-layout"}),wrap=node("div",{class:"architecture-studio-canvas"});
 const svg=node("svg",{viewBox:"0 0 1200 760",role:"img","aria-label":"لوحة المخطط المعماري"});svg.style.width="100%";svg.style.minHeight="400px";svg.style.background="#fff";svg.style.touchAction="none";
 svg.innerHTML='<defs><pattern id="archGrid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#edf0e9"/></pattern></defs><rect width="1200" height="760" fill="url(#archGrid)"/>';wrap.append(svg);
 const inspector=node("aside",{class:"architecture-inspector"});inspector.append(node("strong",{},"لوحة خصائص العنصر المحدد"));
 const fields={},geometryGroup=node("section",{class:"architecture-inspector-group"});geometryGroup.append(node("strong",{},"الموضع والأبعاد الهندسية"));
 for(const [key,label] of [["x","الموضع الأفقي X (م)"],["y","الموضع الرأسي Y (م)"],["width","العرض الأفقي (م)"],["height","العمق الأفقي (م)"],["rotation","زاوية الدوران (درجة)"]]){const row=node("label",{class:"architecture-field"},label),input=node("input",{type:"number",step:"0.1","aria-label":label});fields[key]=input;row.append(input);geometryGroup.append(row)}
 inspector.append(geometryGroup);
 const detailGroup=node("section",{class:"architecture-inspector-group"});detailGroup.append(node("strong",{},"التسمية والخصائص الرأسية"));
 const elementLabel=node("input",{type:"text",placeholder:"مثال: جدار الواجهة الشمالية","aria-label":"اسم العنصر أو وصفه"}),wallThicknessInput=node("input",{type:"number",min:"0.05",step:"0.05",value:"0.2","aria-label":"سماكة الجدار بالمتر"}),elementHeightInput=node("input",{type:"number",min:"0.01",step:"0.1",value:"3","aria-label":"ارتفاع العنصر بالمتر"}),elementSillInput=node("input",{type:"number",min:"0",step:"0.1",value:"0.9","aria-label":"ارتفاع جلسة النافذة بالمتر"});
 const labelRow=node("label",{class:"architecture-field"},"اسم العنصر / الوصف");labelRow.append(elementLabel);detailGroup.append(labelRow);
 const thicknessRow=node("label",{class:"architecture-field","data-arch-property":"thickness"},"سماكة الجدار (م)");thicknessRow.hidden=true;thicknessRow.append(wallThicknessInput);detailGroup.append(thicknessRow);
 const heightRow=node("label",{class:"architecture-field"},"ارتفاع العنصر الرأسي (م)");heightRow.append(elementHeightInput);detailGroup.append(heightRow);
 const sillRow=node("label",{class:"architecture-field","data-arch-property":"sill"},"ارتفاع جلسة النافذة عن الأرض (م)");sillRow.hidden=true;sillRow.append(elementSillInput);detailGroup.append(sillRow);
 inspector.append(detailGroup);
 const classificationGroup=node("section",{class:"architecture-inspector-group"});classificationGroup.append(node("strong",{},"تصنيف العنصر وطبقة الرسم"));
 const layerRow=node("label",{class:"architecture-field"},"طبقة العنصر");layerRow.append(layerSelect);classificationGroup.append(layerRow);inspector.append(classificationGroup);
 const layerPanel=node("section",{class:"architecture-layer-panel"});layerPanel.append(node("strong",{},"إدارة الطبقات — إظهار وقفل"));inspector.append(layerPanel);
 const info=node("p",{class:"integrated-data-summary"},"حدد عنصراً من المسقط ثنائي الأبعاد لعرض خصائصه. بعض الخصائص لا تنطبق على جميع أنواع العناصر.");
 inspector.append(btn("تطبيق التعديلات على العنصر",applyFields),info);layout.append(wrap,inspector);stage.append(layout);
 const summary=node("div",{class:"integrated-calculator-results"});stage.append(summary);
 function gridStep(){return Number(grid.value)||.1}
 function updateGrid(){const pattern=svg.querySelector("#archGrid");if(!pattern)return;const size=Math.max(2,gridStep()*scale);pattern.setAttribute("width",size);pattern.setAttribute("height",size);const path=pattern.querySelector("path");if(path)path.setAttribute("d","M"+size+" 0H0V"+size)}
 function rotateSelected(degrees){if(!selectedId)return;const item=architectureModel.data.elements.find(x=>x.id===selectedId);if(!item)return;try{architectureModel=updateArchitectureElement(architectureModel,selectedId,{rotation:((item.rotation+degrees)%360+360)%360});draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}}
 function refreshAxisList(){axisList.replaceChildren();for(const axis of architectureModel.data.axes||[]){const row=node("div",{class:"architecture-axis-row"},axis.name+" · "+(axis.orientation==="x"?"أفقي":"عمودي")+" · "+axis.position+" م");row.append(btn("حذف",()=>{try{architectureModel=removeArchitectureAxis(architectureModel,axis.id);refreshAxisList();draw();save();recordHistory()}catch(e){setStatus(e.message)}}));axisList.append(row)}}
 function refreshLevels(){levels.replaceChildren();moveToLevel.replaceChildren();layerSelect.replaceChildren();architectureModel.data.layers.forEach(layer=>layerSelect.append(node("option",{value:layer.id},layer.name)));if(!architectureModel.data.layers.some(layer=>layer.id===layerSelect.value))layerSelect.value=architectureModel.data.layers[0]?.id||"";refreshLayerPanel();architectureModel.data.levels.filter(l=>l.id!==activeLevelId).forEach(l=>moveToLevel.append(node("option",{value:l.id},l.name)));architectureModel.data.levels.forEach(l=>levels.append(node("option",{value:l.id},l.name+" · منسوب "+l.elevation+" م")));levels.value=activeLevelId}
 function defaultHeightUI(type){return ARCHITECTURE_DEFAULT_HEIGHTS[type]||1}
 function loadFields(){const item=architectureModel.data.elements.find(x=>x.id===selectedId);if(!item)return;for(const k of Object.keys(fields))fields[k].value=item[k]??0;elementLabel.value=item.label||"";wallThicknessInput.value=item.properties?.thickness??.2;elementHeightInput.value=item.properties?.zHeight??defaultHeightUI(item.type);elementSillInput.value=item.properties?.sillHeight??.9;layerSelect.value=item.layerId||layerForTypeUI(item.type);const isWall=item.type==="wall",isWindow=item.type==="window";wallThicknessInput.closest("[data-arch-property]").hidden=!isWall;elementSillInput.closest("[data-arch-property]").hidden=!isWindow}
 function layerForTypeUI(type){return ({wall:"walls",door:"openings",window:"openings",room:"spaces",column:"structure",slab:"structure",beam:"structure",stair:"structure",dimension:"dimensions",text:"annotations"})[type]||"annotations"}
 function refreshLayerPanel(){layerPanel.replaceChildren(node("strong",{},"الطبقات — إظهار وقفل"));for(const layer of architectureModel.data.layers){const row=node("div",{class:"architecture-layer-row"}),visible=node("input",{type:"checkbox","aria-label":"إظهار "+layer.name}),locked=node("input",{type:"checkbox","aria-label":"قفل "+layer.name});visible.checked=layer.visible!==false;locked.checked=layer.locked===true;visible.addEventListener("change",()=>{architectureModel=updateArchitectureLayer(architectureModel,layer.id,{visible:visible.checked});draw();save();recordHistory()});locked.addEventListener("change",()=>{architectureModel=updateArchitectureLayer(architectureModel,layer.id,{locked:locked.checked});save();recordHistory()});const showLabel=node("label",{},"إظهار"),lockLabel=node("label",{},"قفل");showLabel.prepend(visible);lockLabel.prepend(locked);row.append(node("span",{},layer.name),showLabel,lockLabel);layerPanel.append(row)}}
 function applyFields(){if(!selectedId)return;const patch={};for(const k of ["x","y","width","height"])patch[k]=Number(fields[k].value);patch.rotation=Number(fields.rotation.value)||0;patch.layerId=layerSelect.value;const current=architectureModel.data.elements.find(x=>x.id===selectedId);patch.label=elementLabel.value.trim();patch.properties={...(current?.properties||{})};if(current?.type==="wall")patch.properties.thickness=Math.max(.05,Number(wallThicknessInput.value)||.2);if(["wall","door","window","column","slab","beam","stair"].includes(current?.type))patch.properties.zHeight=Math.max(.01,Number(elementHeightInput.value)||defaultHeightUI(current.type));if(current?.type==="window")patch.properties.sillHeight=Math.max(0,Number(elementSillInput.value)||0);try{architectureModel=updateArchitectureElement(architectureModel,selectedId,patch);draw();save();recordHistory()}catch(e){setStatus(e.message)}}
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:q.x/scale,y:q.y/scale}}
 function draw(){
  svg.querySelectorAll("[data-arch-element],[data-arch-axis],[data-arch-north],[data-arch-3d],[data-arch3d],[data-arch-elevation]").forEach(el=>el.remove());
  if(viewMode.value==="3d"){draw3D();drawSummary();return}if(viewMode.value==="front"){drawFrontElevation();drawSummary();return}if(viewMode.value==="section"){drawSectionPlan();drawSummary();return}if(viewMode.value==="vsection"){drawVerticalSection();drawSummary();return}
  for(const axis of architectureModel.data.axes||[]){const g=document.createElementNS(ns,"g");g.dataset.archAxis="true";const line=document.createElementNS(ns,"line");if(axis.orientation==="x"){line.setAttribute("x1",0);line.setAttribute("y1",axis.position*scale);line.setAttribute("x2",1200);line.setAttribute("y2",axis.position*scale)}else{line.setAttribute("x1",axis.position*scale);line.setAttribute("y1",0);line.setAttribute("x2",axis.position*scale);line.setAttribute("y2",760)}line.setAttribute("stroke","#9ba58a");line.setAttribute("stroke-width","1.4");line.setAttribute("stroke-dasharray","9 5");g.append(line);const label=document.createElementNS(ns,"text");label.setAttribute("x",axis.orientation==="x"?8:axis.position*scale+5);label.setAttribute("y",axis.orientation==="x"?axis.position*scale-5:18);label.setAttribute("font-size","13");label.setAttribute("fill","#52633a");label.textContent=axis.name;g.append(label);svg.append(g)}
  const north=document.createElementNS(ns,"g");north.dataset.archNorth="true";const angle=(architectureModel.data.site?.northAngle||0)*Math.PI/180,nx=1120+Math.sin(angle)*34,ny=78-Math.cos(angle)*34,needle=document.createElementNS(ns,"line");needle.setAttribute("x1",1120);needle.setAttribute("y1",78);needle.setAttribute("x2",nx);needle.setAttribute("y2",ny);needle.setAttribute("stroke","#e98235");needle.setAttribute("stroke-width","4");north.append(needle);const northLabel=document.createElementNS(ns,"text");northLabel.setAttribute("x",1114);northLabel.setAttribute("y",35);northLabel.setAttribute("font-size","18");northLabel.setAttribute("font-weight","bold");northLabel.setAttribute("fill","#e98235");northLabel.textContent="N";north.append(northLabel);svg.append(north);
  for(const el of architectureModel.data.elements.filter(x=>x.levelId===activeLevelId&&architectureModel.data.layers.find(layer=>layer.id===x.layerId)?.visible!==false)){
   const g=document.createElementNS(ns,"g");g.dataset.archElement=el.id;g.style.cursor="pointer";
   const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",el.x*scale);rect.setAttribute("y",el.y*scale);rect.setAttribute("width",el.width*scale);rect.setAttribute("height",el.height*scale);g.setAttribute("transform","rotate("+el.rotation+" "+((el.x+el.width/2)*scale)+" "+((el.y+el.height/2)*scale)+")");
   const colors={wall:"#687747",door:"#e98235",window:"#9db9c7",room:"#e9eddf",column:"#596477",slab:"#c8b99e",beam:"#8d755a",stair:"#d8c8ad"};if(el.type==="dimension"){const horizontal=el.width>=el.height,x1=el.x*scale,y1=el.y*scale,x2=horizontal?(el.x+el.width)*scale:x1,y2=horizontal?y1:(el.y+el.height)*scale;const line=document.createElementNS(ns,"line");line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);line.setAttribute("stroke","#263238");line.setAttribute("stroke-width","2");g.append(line);const label=document.createElementNS(ns,"text");label.setAttribute("x",(x1+x2)/2+4);label.setAttribute("y",(y1+y2)/2-8);label.setAttribute("font-size","14");label.setAttribute("font-weight","bold");label.textContent=el.label||((horizontal?el.width:el.height).toFixed(2)+" m");g.append(label)}else if(el.type==="text"){const label=document.createElementNS(ns,"text");label.setAttribute("x",el.x*scale);label.setAttribute("y",el.y*scale+18);label.setAttribute("font-size","18");label.textContent=el.label||"نص";g.append(label)}else{
    const stroke=selectedId===el.id?"#e98235":"#53613c",horizontal=el.width>=el.height,x=el.x*scale,y=el.y*scale,w=el.width*scale,h=el.height*scale;
    const addLine=(x1,y1,x2,y2,width=2)=>{const line=document.createElementNS(ns,"line");line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);line.setAttribute("stroke",stroke);line.setAttribute("stroke-width",width);g.append(line)};
    if(el.type==="wall"){
     const openings=architectureModel.data.elements.filter(item=>item.levelId===el.levelId&&(item.type==="door"||item.type==="window"));
     const segments=calculateWallOpeningSegments(el,openings),horizontalWall=el.width>=el.height;
     rect.setAttribute("fill",colors.wall);rect.setAttribute("fill-opacity","0.88");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width",selectedId===el.id?"4":"2");
     for(const [a,b] of segments){const part=rect.cloneNode(false);if(horizontalWall){part.setAttribute("x",a*scale);part.setAttribute("y",el.y*scale);part.setAttribute("width",(b-a)*scale);part.setAttribute("height",el.height*scale)}else{part.setAttribute("x",el.x*scale);part.setAttribute("y",a*scale);part.setAttribute("width",el.width*scale);part.setAttribute("height",(b-a)*scale)}g.append(part)}
    }else if(el.type==="door"){
     const opening=horizontal?w:h,baseX=horizontal?x:x+w/2,baseY=horizontal?y+h/2:y;
     addLine(baseX,baseY,baseX+(horizontal?opening:0),baseY+(horizontal?0:opening),3);
     const leaf=document.createElementNS(ns,"path");leaf.setAttribute("d",horizontal?"M "+x+" "+(y+h/2)+" A "+opening+" "+opening+" 0 0 1 "+(x+opening)+" "+(y+h/2-opening):"M "+(x+w/2)+" "+y+" A "+opening+" "+opening+" 0 0 0 "+(x+w/2+opening)+" "+(y+opening));leaf.setAttribute("fill","none");leaf.setAttribute("stroke",stroke);leaf.setAttribute("stroke-width","1.5");g.append(leaf);
    }else if(el.type==="window"){
     if(horizontal){addLine(x,y+h/2-3,x+w,y+h/2-3,3);addLine(x,y+h/2+3,x+w,y+h/2+3,3);addLine(x,y+h/2-7,x,y+h/2+7,2);addLine(x+w,y+h/2-7,x+w,y+h/2+7,2)}
     else{addLine(x+w/2-3,y,x+w/2-3,y+h,3);addLine(x+w/2+3,y,x+w/2+3,y+h,3);addLine(x+w/2-7,y,x+w/2+7,y,2);addLine(x+w/2-7,y+h,x+w/2+7,y+h,2)}
    }else if(el.type==="stair"){
     rect.setAttribute("fill",colors.stair);rect.setAttribute("fill-opacity",".35");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width","2");g.append(rect);
     const count=Math.max(3,Math.min(14,Math.round((horizontal?w:h)/18)));for(let n=1;n<count;n++){if(horizontal)addLine(x+w*n/count,y,x+w*n/count,y+h,1.3);else addLine(x,y+h*n/count,x+w,y+h*n/count,1.3)}
     addLine(horizontal?x:x+w/2,horizontal?y+h/2:y,horizontal?x+w:x+w/2,horizontal?y+h/2:y+h,1.2);
    }else{
     rect.setAttribute("fill",colors[el.type]||"#687747");rect.setAttribute("fill-opacity",el.type==="wall"?"0.88":"0.42");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width",selectedId===el.id?"4":"2");g.append(rect);
     if(el.type==="wall"&&el.properties?.thickness){const inner=document.createElementNS(ns,"rect");inner.setAttribute("x",x+2);inner.setAttribute("y",y+2);inner.setAttribute("width",Math.max(0,w-4));inner.setAttribute("height",Math.max(0,h-4));inner.setAttribute("fill","none");inner.setAttribute("stroke","#fff");inner.setAttribute("stroke-width","1");g.append(inner)}
    }
    const label=document.createElementNS(ns,"text");label.setAttribute("x",x+4);label.setAttribute("y",y+14);label.setAttribute("font-size","12");label.setAttribute("fill","#263238");const names={wall:"جدار",door:"باب",window:"نافذة",room:"غرفة",column:"عمود",slab:"بلاطة",beam:"كمرة",stair:"درج"};label.textContent=(el.label||names[el.type]||el.type)+" "+el.width.toFixed(2)+"×"+el.height.toFixed(2)+"م"+(el.type==="room"?" · "+(el.width*el.height).toFixed(2)+" م²":"");g.append(label);
   }svg.append(g);
  }
  function drawSummary(){const scope=viewMode.value==="3d"?undefined:activeLevelId,stats=calculateArchitectureSummary(architectureModel,scope),visible=architectureModel.data.elements.filter(x=>!scope||x.levelId===scope),area=stats.roomArea;
  summary.replaceChildren();[["النطاق",scope?(architectureModel.data.levels.find(x=>x.id===scope)?.name||"—"):"المبنى كاملاً"],["عدد العناصر",String(stats.elementCount)],["الغرف ومساحتها",stats.roomCount+" • "+area.toFixed(2)+" م²"],["طول الجدران التقديري",stats.wallLength.toFixed(2)+" م"],["محيط الغرف",stats.roomPerimeter.toFixed(2)+" م"],["مساحة البلاطات",stats.slabArea.toFixed(2)+" م²"],["الحجم التقريبي",stats.approximateVolume.toFixed(2)+" م³"],["دقة الشبكة",gridStep()+" م"]].forEach(([k,v])=>{const el=node("div",{class:"integrated-calculator-result"});el.append(node("span",{},k),node("strong",{},v));summary.append(el)});
  info.textContent="العناصر في النطاق: "+visible.length+" • "+(validateArchitectureModel(architectureModel).valid?"بيانات سليمة":"يوجد خطأ في البيانات");
 }
 function drawFrontElevation(){
  const group=document.createElementNS(ns,"g");group.dataset.archElevation="true";
  const axis=facadeAxis.value,plane=Number(facadeY.value)||0,level=architectureModel.data.levels.find(item=>item.id===activeLevelId),baseY=690-(level?.elevation||0)*scale,background="#fff",alongY=axis==="y";
  const addRect=(x,y,w,h,fill,stroke="#53613c",width=1.5)=>{if(w<=0||h<=0)return;const r=document.createElementNS(ns,"rect");r.setAttribute("x",x);r.setAttribute("y",y);r.setAttribute("width",w);r.setAttribute("height",h);r.setAttribute("fill",fill);r.setAttribute("stroke",stroke);r.setAttribute("stroke-width",width);group.append(r)};
  const intersects=el=>Math.abs(((alongY?el.y:el.x)+(alongY?el.height:el.width)/2)-plane)<=Math.max(.15,(alongY?el.height:el.width)/2);
  const facade=selectArchitectureFacadeElements(architectureModel,activeLevelId,axis,plane);
  const walls=facade.filter(el=>el.type==="wall"&&(alongY?el.width>=el.height:el.height>el.width));
  for(const wall of walls){
   const start=(alongY?wall.x:wall.y)*scale,span=(alongY?wall.width:wall.height)*scale,h=(wall.properties?.zHeight||defaultHeightUI("wall"))*scale,x=start,w=span,y=baseY-h;
   addRect(x,y,w,h,"#687747");
   const wallCross=alongY?wall.y+wall.height/2:wall.x+wall.width/2,wallBand=alongY?wall.height:wall.width,openings=facade.filter(item=>(item.type==="door"||item.type==="window")&&(alongY?item.width>=item.height:item.height>item.width)&&Math.abs((alongY?item.y+item.height/2:item.x+item.width/2)-wallCross)<=(wallBand+(alongY?item.height:item.width))/2+.15);
   for(const opening of openings){
    const openingStart=(alongY?opening.x:opening.y)*scale,openingSpan=(alongY?opening.width:opening.height)*scale,openingHeight=(opening.properties?.zHeight||defaultHeightUI(opening.type))*scale,sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9)*scale:0;
    const left=Math.max(x,openingStart),right=Math.min(x+w,openingStart+openingSpan),openingBottom=Math.min(baseY-sill,baseY),openingTop=Math.max(y,openingBottom-openingHeight);
    if(right<=left||openingBottom<=openingTop)continue;
    addRect(left,openingTop,right-left,openingBottom-openingTop,background,"#e98235",2);
    if(opening.type==="window"){const mid=openingTop+(openingBottom-openingTop)/2;const frame=document.createElementNS(ns,"line");frame.setAttribute("x1",left);frame.setAttribute("x2",right);frame.setAttribute("y1",mid);frame.setAttribute("y2",mid);frame.setAttribute("stroke","#9db9c7");frame.setAttribute("stroke-width","3");group.append(frame)}
   }
  }
  for(const el of facade.filter(item=>["column","beam","slab"].includes(item.type))){
   const x=(alongY?el.x:el.y)*scale,w=(alongY?el.width:el.height)*scale,h=(el.properties?.zHeight||defaultHeightUI(el.type))*scale;
   addRect(x,baseY-h,w,h,({column:"#596477",beam:"#8d755a",slab:"#c8b99e"})[el.type]);
  }
  for(const el of facade.filter(item=>item.type==="stair"&&(alongY?item.width>=item.height:item.height>item.width))){
   const start=(alongY?el.x:el.y)*scale,span=(alongY?el.width:el.height)*scale,height=(el.properties?.zHeight||defaultHeightUI("stair"))*scale,steps=Math.max(3,Math.min(24,Math.round(el.properties?.steps||Math.max(el.width,el.height)/.28))),run=span/steps,rise=height/steps,points=[[start,baseY]];
   for(let n=0;n<steps;n++){const x=start+(n+1)*run,y=baseY-n*rise;points.push([x,y],[x,y-rise])}
   points.push([start,baseY]);const shape=document.createElementNS(ns,"polygon");shape.setAttribute("points",points.map(p=>p.join(",")).join(" "));shape.setAttribute("fill","#d8c8ad");shape.setAttribute("stroke","#53613c");shape.setAttribute("stroke-width","1.5");group.append(shape);
  }
  const ground=document.createElementNS(ns,"line");ground.setAttribute("x1",0);ground.setAttribute("x2",1200);ground.setAttribute("y1",baseY);ground.setAttribute("y2",baseY);ground.setAttribute("stroke","#7c806f");ground.setAttribute("stroke-width","2");group.append(ground);
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="واجهة أمامية • "+(level?.name||"")+" • "+(alongY?"مستوى Y":"مستوى X")+" = "+plane.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="واجهة إسقاطية أولية • غيّر اتجاه ومستوى القطع لإظهار الجدار المقابل • ليست رسماً تنفيذياً معتمداً";group.append(note);svg.append(group);
 }
 function drawSectionPlan(){
  const group=document.createElementNS(ns,"g");group.dataset.archSection="true";
  const level=architectureModel.data.levels.find(item=>item.id===activeLevelId),cut=Number(sectionZ.value)||0;
  const cuts=selectArchitectureSectionElements(architectureModel,activeLevelId,cut);
  const openings=cuts.filter(el=>el.type==="door"||el.type==="window");
  for(const el of cuts){
   if(el.type==="wall"){
    const segments=calculateWallOpeningSegments(el,openings),horizontal=el.width>=el.height;
    for(const [a,b] of segments){const r=document.createElementNS(ns,"rect");r.setAttribute("x",(horizontal?a:el.x)*scale);r.setAttribute("y",(horizontal?el.y:a)*scale);r.setAttribute("width",(horizontal?b-a:el.width)*scale);r.setAttribute("height",(horizontal?el.height:b-a)*scale);r.setAttribute("fill","#687747");r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.5");group.append(r)}
   }else if(["column","slab","beam","stair"].includes(el.type)){
    const r=document.createElementNS(ns,"rect");r.setAttribute("x",el.x*scale);r.setAttribute("y",el.y*scale);r.setAttribute("width",el.width*scale);r.setAttribute("height",el.height*scale);r.setAttribute("fill",({column:"#596477",slab:"#c8b99e",beam:"#8d755a",stair:"#d8c8ad"})[el.type]);r.setAttribute("fill-opacity",el.type==="slab"?"0.65":"0.9");r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.5");group.append(r);
   }else if(el.type==="room"){
    const r=document.createElementNS(ns,"rect");r.setAttribute("x",el.x*scale);r.setAttribute("y",el.y*scale);r.setAttribute("width",el.width*scale);r.setAttribute("height",el.height*scale);r.setAttribute("fill","#e9eddf");r.setAttribute("fill-opacity","0.25");r.setAttribute("stroke","#9ba58a");r.setAttribute("stroke-dasharray","5 4");group.append(r);
   }
  }
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="مسقط مقطعي أفقي • "+(level?.name||"")+" • Z = "+cut.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="يعرض العناصر التي يقطعها مستوى أفقي عند الارتفاع المحدد • الفتحات تظهر فقط عندما يمر مستوى القطع ضمن ارتفاعها";group.append(note);svg.append(group);
 }
 function drawVerticalSection(){
  const group=document.createElementNS(ns,"g");group.dataset.archSection="true";
  const axis=facadeAxis.value,plane=Number(facadeY.value)||0,level=architectureModel.data.levels.find(item=>item.id===activeLevelId),baseY=690-(level?.elevation||0)*scale,alongY=axis==="y",facade=selectArchitectureFacadeElements(architectureModel,activeLevelId,axis,plane);
  const addCut=(x,y,w,h,fill="#9aa38b")=>{if(w<=0||h<=0)return;const r=document.createElementNS(ns,"rect");r.setAttribute("x",x);r.setAttribute("y",y);r.setAttribute("width",w);r.setAttribute("height",h);r.setAttribute("fill",fill);r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.8");group.append(r)};
  const walls=facade.filter(el=>el.type==="wall");
  for(const wall of walls){
   const start=(alongY?wall.x:wall.y)*scale,span=(alongY?wall.width:wall.height)*scale,height=(wall.properties?.zHeight||defaultHeightUI("wall"))*scale,top=baseY-height;
   addCut(start,top,span,height,"#8d967d");
   const wallCross=alongY?wall.y+wall.height/2:wall.x+wall.width/2,wallBand=alongY?wall.height:wall.width;for(const opening of facade.filter(item=>(item.type==="door"||item.type==="window")&&Math.abs((alongY?item.y+item.height/2:item.x+item.width/2)-wallCross)<=(wallBand+(alongY?item.height:item.width))/2+.15)){
    const openStart=(alongY?opening.x:opening.y)*scale,openSpan=(alongY?opening.width:opening.height)*scale,sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9)*scale:0,openHeight=(opening.properties?.zHeight||defaultHeightUI(opening.type))*scale,left=Math.max(start,openStart),right=Math.min(start+span,openStart+openSpan),bottom=baseY-sill,openingTop=Math.max(top,bottom-openHeight);
    if(right<=left||bottom<=openingTop)continue;
    const gap=document.createElementNS(ns,"rect");gap.setAttribute("x",left);gap.setAttribute("y",openingTop);gap.setAttribute("width",right-left);gap.setAttribute("height",bottom-openingTop);gap.setAttribute("fill","#fff");gap.setAttribute("stroke","#e98235");gap.setAttribute("stroke-width","2");group.append(gap);
   }
  }
  for(const el of facade.filter(item=>["column","beam","slab","stair"].includes(item.type))){
   const x=(alongY?el.x:el.y)*scale,w=(alongY?el.width:el.height)*scale,h=(el.properties?.zHeight||defaultHeightUI(el.type))*scale;
   addCut(x,baseY-h,w,h,({column:"#596477",beam:"#8d755a",slab:"#c8b99e",stair:"#d8c8ad"})[el.type]);
  }
  const ground=document.createElementNS(ns,"line");ground.setAttribute("x1",0);ground.setAttribute("x2",1200);ground.setAttribute("y1",baseY);ground.setAttribute("y2",baseY);ground.setAttribute("stroke","#7c806f");ground.setAttribute("stroke-width","2");group.append(ground);
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="قطاع رأسي • "+(level?.name||"")+" • "+(alongY?"Y":"X")+" = "+plane.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="إسقاط رأسي أولي للعناصر التي يتقاطع معها مستوى القطاع • راجع تفاصيل الفتحات والتقاطعات يدوياً";group.append(note);svg.append(group);
 }
 function draw3D(){const px=Number(cameraZoom.value)||22,cameraDegrees=Number(cameraAngle.value),angle=(Number.isFinite(cameraDegrees)?cameraDegrees:45)*Math.PI/180,project=(x,y,z)=>{const rx=x*Math.cos(angle)-y*Math.sin(angle),ry=x*Math.sin(angle)+y*Math.cos(angle);return{x:600+(rx-ry)*px,y:175+(rx+ry)*px*.5-z*px}};const ordered=architectureModel.data.elements.filter(el=>architectureModel.data.layers.find(layer=>layer.id===el.layerId)?.visible!==false&&!["dimension","text"].includes(el.type)).slice().sort((a,b)=>{const la=architectureModel.data.levels.find(l=>l.id===a.levelId)?.elevation||0,lb=architectureModel.data.levels.find(l=>l.id===b.levelId)?.elevation||0;return (a.x+a.y+la)-(b.x+b.y+lb)});for(const el of ordered){const level=architectureModel.data.levels.find(l=>l.id===el.levelId),z0=level?.elevation||0,zH=el.properties?.zHeight||defaultHeightUI(el.type),ang=(el.rotation||0)*Math.PI/180,cx=el.x+el.width/2,cy=el.y+el.height/2,rotate=(x,y)=>({x:cx+(x-cx)*Math.cos(ang)-(y-cy)*Math.sin(ang),y:cy+(x-cx)*Math.sin(ang)+(y-cy)*Math.cos(ang)}),base=[[el.x,el.y],[el.x+el.width,el.y],[el.x+el.width,el.y+el.height],[el.x,el.y+el.height]].map(p=>rotate(p[0],p[1]));const low=base.map(p=>project(p.x,p.y,z0)),top=base.map(p=>project(p.x,p.y,z0+zH)),g=document.createElementNS(ns,"g");g.dataset.arch3d=el.id;const color=({wall:"#687747",door:"#e98235",window:"#9db9c7",room:"#dfe6d2",column:"#596477",slab:"#c8b99e",beam:"#8d755a",stair:"#d8c8ad"})[el.type]||"#9aa38b";const poly=(points,fill,opacity)=>{const elp=document.createElementNS(ns,"polygon");elp.setAttribute("points",points.map(p=>p.x+","+p.y).join(" "));elp.setAttribute("fill",fill);elp.setAttribute("fill-opacity",opacity);elp.setAttribute("stroke","#435331");elp.setAttribute("stroke-width","1.2");g.append(elp)};if(el.type==="room"){poly(top,color,.16);poly([top[0],top[1],top[2],top[3]],"none",0)}else if(el.type==="stair"){const steps=Math.max(3,Math.min(24,Math.round(el.properties?.steps||Math.max(el.width,el.height)/.28))),alongX=el.width>=el.height;for(let step=0;step<steps;step++){const t0=step/steps,t1=(step+1)/steps,local=alongX?[[el.x+el.width*t0,el.y],[el.x+el.width*t1,el.y],[el.x+el.width*t1,el.y+el.height],[el.x+el.width*t0,el.y+el.height]]:[[el.x,el.y+el.height*t0],[el.x+el.width,el.y+el.height*t0],[el.x+el.width,el.y+el.height*t1],[el.x,el.y+el.height*t1]],height=z0+zH*(step+1)/steps,points=local.map(p=>{const r=rotate(p[0],p[1]);return project(r.x,r.y,height)});poly(points,color,.95)}}else{poly([low[0],low[1],top[1],top[0]],color,.72);poly([low[1],low[2],top[2],top[1]],color,.88);poly(top,color,1)}const label=document.createElementNS(ns,"text"),center=project(cx,cy,z0+zH+.12);label.setAttribute("x",center.x);label.setAttribute("y",center.y);label.setAttribute("font-size","11");label.setAttribute("text-anchor","middle");label.setAttribute("fill","#263238");label.textContent=(el.label||el.type)+" · "+(level?.name||"");g.append(label);svg.append(g)}const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="منظور أكسونومتري توضيحي • ارتفاعات العناصر بالمتر • ليس نموذج BIM تنفيذياً";svg.append(note)}
 }
 svg.addEventListener("pointerdown",ev=>{if(viewMode.value!=="2d"){setStatus("الواجهة والمنظور للمعاينة؛ عد إلى المسقط 2D لتحرير العناصر.");return}const hit=ev.target.closest("[data-arch-element]");if(tool.value==="select"){if(hit){const hitItem=architectureModel.data.elements.find(x=>x.id===hit.dataset.archElement),hitLayer=architectureModel.data.layers.find(x=>x.id===hitItem?.layerId);if(hitLayer?.locked){setStatus("هذه الطبقة مقفلة. أزل القفل لتحرير عناصرها.");return}selectedId=hit.dataset.archElement;loadFields();const p=point(ev),item=architectureModel.data.elements.find(x=>x.id===selectedId);drag={id:selectedId,start:p,origin:{x:item.x,y:item.y}};svg.setPointerCapture(ev.pointerId)}else selectedId="";draw();return}const p=point(ev);drag={drawType:tool.value,start:p};svg.setPointerCapture(ev.pointerId)});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;const p=point(ev);if(drag.drawType){return}const item=architectureModel.data.elements.find(x=>x.id===drag.id);if(!item)return;item.x=Math.max(0,drag.origin.x+p.x-drag.start.x);item.y=Math.max(0,drag.origin.y+p.y-drag.start.y);draw()});
 svg.addEventListener("pointerup",ev=>{if(!drag)return;const p=point(ev);if(drag.drawType){const d=drag;let x=Math.min(d.start.x,p.x),y=Math.min(d.start.y,p.y),width=Math.abs(p.x-d.start.x),height=Math.abs(p.y-d.start.y);const wallThickness=Math.max(.05,Number(wallThicknessInput.value)||.2);if(d.drawType==="wall"){if(width>=height){width=Math.max(.05,width);height=wallThickness;y=Math.max(0,(d.start.y+p.y)/2-wallThickness/2)}else{height=Math.max(.05,height);width=wallThickness;x=Math.max(0,(d.start.x+p.x)/2-wallThickness/2)}}if(d.drawType==="door"||d.drawType==="window"){try{const snapped=snapArchitectureOpeningToWall(architectureModel,{type:d.drawType,levelId:activeLevelId,x,y,width,height});({x,y,width,height}=snapped);setStatus("تم محاذاة الفتحة مع الجدار "+snapped.wallId+"؛ عدّل أبعادها من لوحة الخصائص.")}catch(e){drag=null;draw();setStatus(e.message);return}}if(width<.05||height<.05){drag=null;setStatus("اسحب لتحديد أبعاد العنصر.");return}try{architectureModel=addArchitectureElement(architectureModel,{type:d.drawType,x,y,width,height,levelId:activeLevelId,layerId:layerSelect.value,label:d.drawType==="room"?"غرفة جديدة":d.drawType==="wall"?"جدار جديد":d.drawType==="dimension"?(width>=height?width:height).toFixed(2)+" م":d.drawType==="text"?"نص جديد":"",properties:{thickness:d.drawType==="wall"?wallThickness:Math.max(.05,Number(wallThicknessInput.value)||.2),zHeight:defaultHeightUI(d.drawType)}});selectedId=architectureModel.data.elements.at(-1).id;loadFields()}catch(e){setStatus(e.message)}}else{const moved=architectureModel.data.elements.find(x=>x.id===drag.id);if(moved){architectureModel=updateArchitectureElement(architectureModel,drag.id,{x:moved.x,y:moved.y});loadFields()}}drag=null;draw();save();recordHistory()});
 grid.addEventListener("change",()=>{architectureModel.data.grid=gridStep();architectureModel.revision++;updateGrid();draw();save();recordHistory()});
 viewMode.addEventListener("change",()=>{drag=null;selectedId="";tool.value="select";updateViewControls();draw()});facadeAxis.addEventListener("change",draw);facadeY.addEventListener("change",draw);sectionZ.addEventListener("change",draw);cameraAngle.addEventListener("change",draw);cameraZoom.addEventListener("change",draw);
 zoom.addEventListener("change",()=>{scale=Number(zoom.value)||50;updateGrid();draw()});
 levels.addEventListener("change",()=>{activeLevelId=levels.value;selectedId="";draw()});
 layerSelect.addEventListener("change",()=>{if(selectedId){try{architectureModel=updateArchitectureElement(architectureModel,selectedId,{layerId:layerSelect.value});draw();save();recordHistory()}catch(e){setStatus(e.message);loadFields()}}});
 svg.addEventListener("keydown",ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){ev.preventDefault();restoreHistory(historyIndex-1)}else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="y"){ev.preventDefault();restoreHistory(historyIndex+1)}else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="d"&&selectedId){ev.preventDefault();try{architectureModel=duplicateArchitectureElement(architectureModel,selectedId);selectedId=architectureModel.data.elements.at(-1).id;draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}}else if((ev.key==="Delete"||ev.key==="Backspace")&&selectedId){ev.preventDefault();try{architectureModel=removeArchitectureElement(architectureModel,selectedId);selectedId="";draw();save();recordHistory()}catch(e){setStatus(e.message)}}else if(ev.key==="Escape"){if(drag?.id){const moving=architectureModel.data.elements.find(item=>item.id===drag.id);if(moving){moving.x=drag.origin.x;moving.y=drag.origin.y}}drag=null;selectedId="";draw()}});svg.addEventListener("pointercancel",()=>{if(drag?.id){const moving=architectureModel.data.elements.find(item=>item.id===drag.id);if(moving){moving.x=drag.origin.x;moving.y=drag.origin.y}}drag=null;draw();save()});svg.setAttribute("tabindex","0");
 refreshLevels();draw();
}

let interiorModel=null;
function showInterior(){
 const prior=saved("interior").model;
 interiorModel=prior||createInteriorModel({id:currentProject?.id||"interior-draft",title:currentProject?.name||"تصميم داخلي"});
 if(!validateInteriorModel(interiorModel).valid) interiorModel=createInteriorModel({id:currentProject?.id||"interior-recovered"});
 header("LOVA Interior Design Studio","صمّم الغرفة بالمتر، أضف الأثاث والتجهيزات والديكور والسجاد والموكيت، وعدّل الألوان والمقاسات ثم صدّر المخطط.");
 const toolbar=node("div",{class:"integrated-editor-controls"});
 const mode=node("select",{"aria-label":"أداة التصميم الداخلي"});
 [["select","تحديد وتحريك"],["furniture","أثاث"],["fixture","تجهيزات"],["decoration","ديكور"],["rug","سجاد وموكيت"]].forEach(([v,t])=>mode.append(node("option",{value:v},t)));
 const preset=node("select",{"aria-label":"عنصر جاهز"});[["sofa","أريكة", "furniture",2,.9],["bed","سرير","furniture",2,1.6],["wardrobe","خزانة","furniture",1.8,.6],["table","طاولة","furniture",1.2,.8],["chair","كرسي","furniture",.6,.6],["cabinet","خزانة مطبخ","furniture",1.2,.55],["sink","مغسلة","fixture",.7,.55],["toilet","مرحاض","fixture",.7,1],["shower","دش","fixture",1,1],["plant","نبتة","decoration",.5,.5],["lamp","مصباح","decoration",.35,.35],["rug","سجادة","rug",1.6,2]].forEach(([v,t])=>preset.append(node("option",{value:v},t)));
 const roomW=node("input",{type:"number",min:"1",step:"0.1",value:interiorModel.data.room.width,"aria-label":"عرض الغرفة بالمتر"});
 const roomL=node("input",{type:"number",min:"1",step:"0.1",value:interiorModel.data.room.length,"aria-label":"طول الغرفة بالمتر"});
 roomW.style.width=roomL.style.width="86px";
 const color=node("input",{type:"color",value:"#687747","aria-label":"لون العنصر"});
 const name=node("input",{type:"text",placeholder:"اسم العنصر","aria-label":"اسم العنصر"});
 const pattern=node("select",{"aria-label":"نقشة السجاد"});
 [["solid","سادة"],["stripes","خطوط"],["grid","شبكة"],["dots","نقاط"],["geometric","هندسي"]].forEach(([v,t])=>pattern.append(node("option",{value:v},t)));
 const repeat=node("input",{type:"number",min:"0.1",step:"0.1",value:"1","aria-label":"تكرار النقشة"});
 const borderColor=node("input",{type:"color",value:"#6d5943","aria-label":"لون حافة السجادة"}),borderWidth=node("input",{type:"number",min:"0",step:"0.01",value:"0.05","aria-label":"سماكة حافة السجادة"}),floorColor=node("input",{type:"color",value:interiorModel.data.materials.find(x=>x.kind==="floor")?.color||"#d8c8ad","aria-label":"لون الأرضية"}),wallColor=node("input",{type:"color",value:interiorModel.data.materials.find(x=>x.kind==="wall")?.color||"#eee9df","aria-label":"لون الجدران"});
 const applyRoom=btn("تطبيق مقاس الغرفة",()=>{const w=Number(roomW.value),l=Number(roomL.value);if(!Number.isFinite(w)||!Number.isFinite(l)||w<=0||l<=0){setStatus("أدخل مقاسات صحيحة أكبر من صفر.");return}if([...interiorModel.data.objects,...interiorModel.data.rugs].some(x=>x.x+x.width>w||x.y+x.depth>l)){setStatus("لا يمكن تصغير الغرفة لأن بعض العناصر ستخرج خارج حدودها.");return}interiorModel.data.room.width=w;interiorModel.data.room.length=l;interiorModel.revision++;draw();save()});
 const add=btn("إضافة عنصر",addDefault);
 const exp=btn("تصدير SVG",()=>{const out=svg.cloneNode(true);out.setAttribute("xmlns","http://www.w3.org/2000/svg");download("lova-interior-plan.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")});
 const json=btn("تصدير JSON",()=>download("lova-interior-project.json",JSON.stringify(interiorModel,null,2),"application/json"));
 const applyMaterials=btn("تطبيق الخامات",()=>{const floor=interiorModel.data.materials.find(x=>x.kind==="floor"),wall=interiorModel.data.materials.find(x=>x.kind==="wall");interiorModel=updateInteriorItem(interiorModel,"materials",floor.id,{color:floorColor.value});interiorModel=updateInteriorItem(interiorModel,"materials",wall.id,{color:wallColor.value});draw();save()});
 toolbar.append(mode,preset,node("span",{},"عرض م"),roomW,node("span",{},"طول م"),roomL,applyRoom,name,color,pattern,repeat,borderColor,borderWidth,floorColor,wallColor,applyMaterials,add,exp,json);stage.append(toolbar);
 const layout=node("div",{class:"architecture-studio-layout"}),wrap=node("div",{class:"architecture-studio-canvas"});
 const svg=node("svg",{viewBox:"0 0 1000 760",role:"img","aria-label":"مخطط التصميم الداخلي"});svg.style.width="100%";svg.style.minHeight="420px";svg.style.background="#fff";svg.style.touchAction="none";wrap.append(svg);
 const inspector=node("aside",{class:"architecture-inspector"});inspector.append(node("strong",{},"خصائص العنصر المحدد"));
 const fields={};for(const [k,label] of [["x","الموضع X (م)"],["y","الموضع Y (م)"],["width","العرض (م)"],["depth","العمق (م)"],["height","الارتفاع (م)"],["rotation","الدوران (درجة)"]]){const row=node("label",{class:"architecture-field"},label),input=node("input",{type:"number",step:"0.1","aria-label":label});fields[k]=input;row.append(input);inspector.append(row)}
 const info=node("p",{class:"integrated-data-summary"},"اختر نوع العنصر ثم أضفه، أو حدّد عنصراً من المخطط.");inspector.append(btn("تطبيق خصائص العنصر",applySelected),btn("حذف العنصر",removeSelected),info);layout.append(wrap,inspector);stage.append(layout);
 const summary=node("div",{class:"integrated-calculator-results"});stage.append(summary);
 let selected=null,drag=null;const scale=65,margin=40,ns="http://www.w3.org/2000/svg";
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:(q.x-margin)/scale,y:(q.y-margin)/scale}}
 function find(id){return interiorModel.data.objects.find(x=>x.id===id)||interiorModel.data.rugs.find(x=>x.id===id)}
 function draw(){
  svg.replaceChildren();const w=interiorModel.data.room.width*scale,l=interiorModel.data.room.length*scale;
  const bg=document.createElementNS(ns,"rect");bg.setAttribute("x",margin);bg.setAttribute("y",margin);bg.setAttribute("width",w);bg.setAttribute("height",l);bg.setAttribute("fill",interiorModel.data.materials.find(x=>x.kind==="floor")?.color||"#d8c8ad");bg.setAttribute("stroke",interiorModel.data.materials.find(x=>x.kind==="wall")?.color||"#eee9df");bg.setAttribute("stroke-width","8");svg.append(bg);
  for(let x=0;x<=interiorModel.data.room.width;x+=.5){const p=document.createElementNS(ns,"path");p.setAttribute("d",`M${margin+x*scale} ${margin}V${margin+l}`);p.setAttribute("stroke","#687747");p.setAttribute("stroke-opacity",".16");svg.append(p)}
  for(let y=0;y<=interiorModel.data.room.length;y+=.5){const p=document.createElementNS(ns,"path");p.setAttribute("d",`M${margin} ${margin+y*scale}H${margin+w}`);p.setAttribute("stroke","#687747");p.setAttribute("stroke-opacity",".16");svg.append(p)}
  const title=document.createElementNS(ns,"text");title.setAttribute("x",margin);title.setAttribute("y",22);title.setAttribute("font-size","16");title.textContent=`الغرفة ${interiorModel.data.room.width} × ${interiorModel.data.room.length} م`;svg.append(title);
  for(const rug of interiorModel.data.rugs){const g=document.createElementNS(ns,"g");g.dataset.interiorId=rug.id;const r=document.createElementNS(ns,"rect");r.setAttribute("x",margin+rug.x*scale);r.setAttribute("y",margin+rug.y*scale);r.setAttribute("width",rug.width*scale);r.setAttribute("height",rug.depth*scale);r.setAttribute("rx","5");r.setAttribute("fill",rug.color);r.setAttribute("fill-opacity",".8");r.setAttribute("stroke",selected===rug.id?"#e98235":rug.borderColor);r.setAttribute("stroke-width",selected===rug.id?"5":Math.max(1,(rug.borderWidth||.05)*24));g.append(r);const t=document.createElementNS(ns,"text");t.setAttribute("x",margin+rug.x*scale+6);t.setAttribute("y",margin+rug.y*scale+18);t.setAttribute("font-size","12");t.textContent=rug.name+" · "+rug.pattern+" × "+rug.repeat;g.append(t);svg.append(g)}
  for(const obj of interiorModel.data.objects){const g=document.createElementNS(ns,"g");g.dataset.interiorId=obj.id;g.setAttribute("transform",`rotate(${obj.rotation||0} ${margin+(obj.x+obj.width/2)*scale} ${margin+(obj.y+obj.depth/2)*scale})`);const r=document.createElementNS(ns,"rect");r.setAttribute("x",margin+obj.x*scale);r.setAttribute("y",margin+obj.y*scale);r.setAttribute("width",obj.width*scale);r.setAttribute("height",obj.depth*scale);r.setAttribute("rx","7");r.setAttribute("fill",obj.properties?.color||(obj.type==="furniture"?"#687747":obj.type==="fixture"?"#9db9c7":"#e98235"));r.setAttribute("fill-opacity",".82");r.setAttribute("stroke",selected===obj.id?"#e98235":"#53613c");r.setAttribute("stroke-width",selected===obj.id?"5":"2");g.append(r);const t=document.createElementNS(ns,"text");t.setAttribute("x",margin+obj.x*scale+5);t.setAttribute("y",margin+obj.y*scale+18);t.setAttribute("font-size","12");t.textContent=obj.name;g.append(t);svg.append(g)}
  const a=calculateInteriorAreas(interiorModel);summary.replaceChildren();[["مساحة الأرضية",a.floorArea.toFixed(2)+" م²"],["مساحة السجاد",a.rugArea.toFixed(2)+" م²"],["إشغال الأثاث",a.furnitureFootprint.toFixed(2)+" م²"],["المساحة الحرة التقديرية",a.freeAreaEstimate.toFixed(2)+" م²"]].forEach(([k,v])=>{const el=node("div",{class:"integrated-calculator-result"});el.append(node("span",{},k),node("strong",{},v));summary.append(el)});
  info.textContent="أثاث وتجهيزات وديكور: "+interiorModel.data.objects.length+" • سجاد وموكيت: "+interiorModel.data.rugs.length+" • "+(validateInteriorModel(interiorModel).valid?"البيانات سليمة":"تحقق من البيانات");
 }
 function addDefault(){let type=mode.value;if(type==="select"){setStatus("اختر نوع العنصر أولاً.");return}const chosen=preset.options[preset.selectedIndex],v=preset.value,defs={sofa:["أريكة",2,.9,"furniture"],bed:["سرير",2,1.6,"furniture"],wardrobe:["خزانة",1.8,.6,"furniture"],table:["طاولة",1.2,.8,"furniture"],chair:["كرسي",.6,.6,"furniture"],cabinet:["خزانة مطبخ",1.2,.55,"furniture"],sink:["مغسلة",.7,.55,"fixture"],toilet:["مرحاض",.7,1,"fixture"],shower:["دش",1,1,"fixture"],plant:["نبتة",.5,.5,"decoration"],lamp:["مصباح",.35,.35,"decoration"],rug:["سجادة",1.6,2,"rug"]};const d=defs[v]||["عنصر",1,.8,type];if(type==="furniture"||type==="fixture"||type==="decoration")type=d[3];const p={x:.5,y:.5,width:d[1],depth:d[2]};try{if(type==="rug")interiorModel=addInteriorRug(interiorModel,{name:name.value.trim()||d[0],...p,color:color.value,pattern:pattern.value,repeat:Number(repeat.value)||1,borderColor:borderColor.value,borderWidth:Number(borderWidth.value)||0});else interiorModel=addInteriorObject(interiorModel,{type,name:name.value.trim()||d[0],...p,properties:{color:color.value}});selected=(type==="rug"?interiorModel.data.rugs:interiorModel.data.objects).at(-1).id;draw();load();save()}catch(e){setStatus(e.message)}}
 function load(){const item=find(selected);if(!item)return;for(const k of Object.keys(fields))fields[k].value=item[k]??0;name.value=item.name||"";color.value=item.color||item.properties?.color||"#687747";pattern.value=item.pattern||"solid";repeat.value=item.repeat||1;borderColor.value=item.borderColor||"#6d5943";borderWidth.value=item.borderWidth??.05}
 function applySelected(){const item=find(selected);if(!item){setStatus("حدد عنصراً أولاً.");return}const patch={};for(const k of ["x","y","width","depth"])patch[k]=Number(fields[k].value);patch.rotation=Number(fields.rotation.value)||0;const rugs=interiorModel.data.rugs.some(x=>x.id===selected);if(rugs){patch.name=name.value.trim()||"سجادة";patch.color=color.value;patch.pattern=pattern.value;patch.repeat=Number(repeat.value)||1;patch.borderColor=borderColor.value;patch.borderWidth=Math.max(0,Number(borderWidth.value)||0)}else{patch.name=name.value.trim()||item.name;patch.height=Number(fields.height.value)||item.height;patch.properties={...(item.properties||{}),color:color.value}}try{interiorModel=updateInteriorItem(interiorModel,rugs?"rugs":"objects",selected,patch);draw();load();save()}catch(e){setStatus(e.message)}}
 function removeSelected(){if(!selected){setStatus("حدد عنصراً أولاً.");return}const rugs=interiorModel.data.rugs.some(x=>x.id===selected);interiorModel.data[rugs?"rugs":"objects"]=interiorModel.data[rugs?"rugs":"objects"].filter(x=>x.id!==selected);interiorModel.revision++;selected=null;draw();save()}
 svg.addEventListener("pointerdown",ev=>{const g=ev.target.closest("[data-interior-id]");if(!g){selected=null;draw();return}selected=g.dataset.interiorId;load();if(mode.value==="select"){const p=point(ev),item=find(selected);drag={id:selected,start:p,origin:{x:item.x,y:item.y}};svg.setPointerCapture(ev.pointerId)}draw()});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;const p=point(ev),item=find(drag.id);if(!item)return;item.x=Math.max(0,Math.min(interiorModel.data.room.width-item.width,drag.origin.x+p.x-drag.start.x));item.y=Math.max(0,Math.min(interiorModel.data.room.length-item.depth,drag.origin.y+p.y-drag.start.y));draw()});
 svg.addEventListener("pointerup",()=>{if(drag){drag=null;interiorModel.revision++;save();load()}});
 draw();
}

function showCad(){
 const s=saved("cad"),items=Array.isArray(s.items)?s.items:[];header("استوديو الرسم الهندسي CAD","ارسم مخططات ثنائية الأبعاد على مساحة قياسها 1200 × 760 وحدة. اختر أداة ثم اسحب على اللوحة. هذا محرر SVG ثنائي الأبعاد وليس بديلاً عن أنظمة BIM أو CAD الاحترافية.");
 const bar=node("div",{class:"integrated-editor-controls"}),tool=node("select",{id:"cadTool","aria-label":"أداة الرسم"});[["select","تحديد وتحريك"],["line","خط"],["rect","مستطيل"],["circle","دائرة"],["text","نص"]].forEach(([v,t])=>tool.append(node("option",{value:v},t)));tool.value=s.tool||"select";
 const color=node("input",{id:"cadColor",type:"color",value:s.color||"#687747"}),width=node("input",{id:"cadWidth",type:"number",min:"1",max:"20",value:s.width||"2","aria-label":"سماكة الخط"});width.style.width="76px";
 bar.append(tool,color,width,btn("تطبيق التغيير",applyStyle),btn("نسخ المحدد",duplicateSelected),btn("حذف المحدد",removeSelected),btn("مسح الرسم",clearDrawing),btn("تصدير SVG",exportSvg),btn("تصدير PNG",exportPng));stage.append(bar);
 const wrap=node("div",{class:"integrated-cad-wrap"}),svg=node("svg",{id:"cadCanvas",viewBox:"0 0 1200 760",role:"img","aria-label":"لوحة الرسم الهندسي"});svg.style.width="100%";svg.style.minHeight="420px";svg.style.background="#fff";svg.style.touchAction="none";
 svg.innerHTML='<defs><pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e8e8e2" stroke-width="1"/></pattern></defs><rect width="1200" height="760" fill="url(#cadGrid)" data-cad-grid="1"/>';
 items.forEach(markup=>{const t=document.createElementNS("http://www.w3.org/2000/svg","g");const parser=new DOMParser().parseFromString(markup,"image/svg+xml").documentElement;if(parser&&parser.nodeName!=="parsererror"){const el=document.importNode(parser,true);el.dataset.cadItem="1";svg.append(el)}});wrap.append(svg);stage.append(wrap);
 const statusLine=node("p",{class:"integrated-data-summary"},"حدد أداة ثم ارسم بالسحب. استخدم وضع التحديد لتحريك العناصر.");stage.append(statusLine);
 let drawing=null,drawingStart=null,selected=null,drag=null;
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function attrs(el){el.setAttribute("fill",el.tagName==="text"?color.value:"none");el.setAttribute("stroke",el.tagName==="text"?"none":color.value);el.setAttribute("stroke-width",width.value);el.setAttribute("vector-effect","non-scaling-stroke");el.dataset.cadItem="1"}
 function choose(el){if(selected)selected.removeAttribute("stroke-dasharray");selected=el;if(selected)selected.setAttribute("stroke-dasharray","7 5");statusLine.textContent=selected?"تم تحديد عنصر. يمكنك تحريكه أو حذفه.":"لم يتم تحديد عنصر."}
 function createShape(p){let el;if(tool.value==="line"){el=document.createElementNS("http://www.w3.org/2000/svg","line");el.setAttribute("x1",p.x);el.setAttribute("y1",p.y);el.setAttribute("x2",p.x);el.setAttribute("y2",p.y)}else if(tool.value==="rect"){el=document.createElementNS("http://www.w3.org/2000/svg","rect");el.setAttribute("x",p.x);el.setAttribute("y",p.y);el.setAttribute("width",0);el.setAttribute("height",0)}else if(tool.value==="circle"){el=document.createElementNS("http://www.w3.org/2000/svg","circle");el.setAttribute("cx",p.x);el.setAttribute("cy",p.y);el.setAttribute("r",0)}else if(tool.value==="text"){const label=prompt("اكتب التسمية الهندسية:","عنصر جديد");if(!label)return null;el=document.createElementNS("http://www.w3.org/2000/svg","text");el.setAttribute("x",p.x);el.setAttribute("y",p.y);el.setAttribute("font-size","22");el.textContent=label}else return null;attrs(el);svg.append(el);return el}
 svg.addEventListener("pointerdown",ev=>{const p=point(ev),hit=ev.target.closest("[data-cad-item]");if(tool.value==="select"){choose(hit);if(hit){drag={el:hit,start:p,original:geometry(hit)};svg.setPointerCapture(ev.pointerId)}return}if(tool.value==="text"){const el=createShape(p);if(el)save();return}drawing=createShape(p);if(drawing){drawingStart=p;svg.setPointerCapture(ev.pointerId);statusLine.textContent="اسحب لتحديد أبعاد العنصر."}});
 svg.addEventListener("pointermove",ev=>{const p=point(ev);if(drawing){if(drawing.tagName==="line"){drawing.setAttribute("x2",p.x);drawing.setAttribute("y2",p.y)}else if(drawing.tagName==="rect"){drawing.setAttribute("x",Math.min(p.x,drawingStart.x));drawing.setAttribute("y",Math.min(p.y,drawingStart.y));drawing.setAttribute("width",Math.abs(p.x-drawingStart.x));drawing.setAttribute("height",Math.abs(p.y-drawingStart.y))}else if(drawing.tagName==="circle")drawing.setAttribute("r",Math.hypot(p.x-Number(drawing.getAttribute("cx")),p.y-Number(drawing.getAttribute("cy"))))}else if(drag){const dx=p.x-drag.start.x,dy=p.y-drag.start.y;move(drag.el,drag.original,dx,dy)}});
 svg.addEventListener("pointerup",()=>{if(drawing){drawing=null;drawingStart=null;save()}if(drag){drag=null;save()}});
 function geometry(el){return Object.fromEntries(["x","y","x1","y1","x2","y2","cx","cy"].map(k=>[k,el.getAttribute(k)]))}
 function move(el,o,dx,dy){for(const k of ["x","x1","x2","cx"])if(o[k]!==null)el.setAttribute(k,Number(o[k])+dx);for(const k of ["y","y1","y2","cy"])if(o[k]!==null)el.setAttribute(k,Number(o[k])+dy)}
 function applyStyle(){if(!selected){statusLine.textContent="حدد عنصراً أولاً لتغيير خصائصه.";return}selected.setAttribute("stroke",selected.tagName==="text"?"none":color.value);selected.setAttribute("stroke-width",width.value);if(selected.tagName==="text")selected.setAttribute("fill",color.value);save();statusLine.textContent="تم تطبيق اللون والسماكة على العنصر المحدد."}
 function duplicateSelected(){if(!selected){statusLine.textContent="حدد عنصراً أولاً لنسخه.";return}const clone=selected.cloneNode(true);clone.removeAttribute("stroke-dasharray");const o=geometry(clone);move(clone,o,24,24);svg.append(clone);choose(clone);save();statusLine.textContent="تم نسخ العنصر المحدد."}
 function removeSelected(){if(selected){selected.remove();selected=null;save();statusLine.textContent="تم حذف العنصر المحدد."}}
 function clearDrawing(){if(!confirm("هل تريد مسح جميع عناصر الرسم؟"))return;svg.querySelectorAll("[data-cad-item]").forEach(el=>el.remove());selected=null;save()}
 function exportSvg(){const clone=svg.cloneNode(true);clone.setAttribute("xmlns","http://www.w3.org/2000/svg");clone.querySelectorAll("[stroke-dasharray]").forEach(el=>el.removeAttribute("stroke-dasharray"));download("lova-cad-drawing.svg",new XMLSerializer().serializeToString(clone),"image/svg+xml;charset=utf-8")}
 function exportPng(){const clone=svg.cloneNode(true);clone.setAttribute("xmlns","http://www.w3.org/2000/svg");const source=new XMLSerializer().serializeToString(clone),url=URL.createObjectURL(new Blob([source],{type:"image/svg+xml"})),img=new Image();img.onload=()=>{const canvas=document.createElement("canvas");canvas.width=2400;canvas.height=1520;const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(blob){const a=node("a",{href:URL.createObjectURL(blob),download:"lova-cad-drawing.png"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}URL.revokeObjectURL(url)},"image/png")};img.onerror=()=>{URL.revokeObjectURL(url);statusLine.textContent="تعذر إنشاء صورة PNG."};img.src=url}
}
function showCalculator(){
 const s=saved("calculator");header("الحاسبة الهندسية والقياسية","حساب مساحة المستطيل ومحيطه وحجم متوازي المستطيلات وتحويل الأبعاد إلى الوحدات المترية.");
 const box=node("div",{class:"integrated-calculator-grid"});[["calcL","الطول",s.l||"5"],["calcW","العرض",s.w||"4"],["calcH","الارتفاع",s.h||"3"]].forEach(([id,label,value])=>{const wrap=node("label",{},label),input=node("input",{id,type:"number",min:"0",step:"any"});input.value=value;input.addEventListener("input",calculate);wrap.append(input);box.append(wrap)});
 const unit=node("select",{id:"calcUnit"});[["m","متر"],["cm","سم"],["mm","مم"]].forEach(([v,t])=>unit.append(node("option",{value:v},t)));unit.value=s.unit||"m";unit.addEventListener("change",calculate);const uw=node("label",{},"وحدة الإدخال ");uw.append(unit);box.append(uw);stage.append(box);const result=node("div",{class:"integrated-calculator-results",id:"calcResults"});stage.append(result);calculate();
 function calculate(){const f=unit.value==="m"?1:unit.value==="cm"?.01:.001,l=(Number($("calcL").value)||0)*f,w=(Number($("calcW").value)||0)*f,h=(Number($("calcH").value)||0)*f;result.replaceChildren();[["المساحة",(l*w).toFixed(4)+" م²"],["المحيط",(2*(l+w)).toFixed(4)+" م"],["الحجم",(l*w*h).toFixed(4)+" م³"],["الطول بالمليمتر",(l*1000).toFixed(2)+" مم"]].forEach(([k,v])=>{const item=node("div",{class:"integrated-calculator-result"});item.append(node("span",{},k),node("strong",{},v));result.append(item)});save()}
}
function showReferences(){
 const s=saved("references"),items=Array.isArray(s.items)?s.items:[],MAX=12,MAX_BYTES=4*1024*1024;
 header("مكتبة المراجع والملفات البصرية","ارفع صور الإلهام والمراجع إلى المشروع، أضف ملاحظات لكل صورة، ونزّلها عند الحاجة. التخزين محلي داخل المشروع.");
 const toolbar=node("div",{class:"integrated-editor-controls"}),upload=node("input",{type:"file",accept:"image/png,image/jpeg,image/webp,image/gif",multiple:"multiple","aria-label":"رفع صور مرجعية"}),hint=node("span",{},"حتى 12 صورة، بحد أقصى 4 ميغابايت للصورة.");
 const aiPrompt=node("input",{type:"text",maxlength:"1200",placeholder:"اكتب وصف الصورة لتوليد مسودة مجانية"});
 const aiButton=btn("توليد صورة بالذكاء الاصطناعي",generateAIImage),aiStatus=node("span",{class:"integrated-data-summary","aria-live":"polite"},"AI Horde مجاني عبر متطوعين؛ المفتاح المجهول مشترك وأولوية الانتظار منخفضة.");
 toolbar.append(upload,hint,aiPrompt,aiButton);stage.append(toolbar,aiStatus);
 async function generateAIImage(){
  const prompt=aiPrompt.value.trim();if(!prompt){aiStatus.textContent="اكتب وصف الصورة أولاً.";aiPrompt.focus();return}
  if(items.length>=MAX){aiStatus.textContent="وصلت إلى الحد الأقصى للمراجع ("+MAX+"). احذف مرجعاً أولاً.";return}
  aiButton.disabled=true;aiStatus.textContent="جارٍ إرسال الطلب إلى شبكة AI Horde المجانية…";
  try{
   const headers={"Content-Type":"application/json","apikey":"0000000000","Client-Agent":"LOVA:1.0:contact"};
   const submitted=await fetch("https://aihorde.net/api/v2/generate/async",{method:"POST",headers,body:JSON.stringify({prompt,params:{width:512,height:512,steps:25,n:1,cfg_scale:7,denoising_strength:0.7},models:["stable_diffusion"],r2:true,nsfw:false,censor_nsfw:true})});
   if(!submitted.ok)throw new Error("تعذر إرسال الطلب إلى AI Horde ("+submitted.status+").");
   const job=await submitted.json();if(!job.id)throw new Error("لم يرجع مزود الصور رقم مهمة صالحاً.");
   let result=null;
   for(let attempt=0;attempt<120;attempt++){
    await new Promise(resolve=>setTimeout(resolve,3000));
    const check=await fetch("https://aihorde.net/api/v2/generate/check/"+encodeURIComponent(job.id),{headers});
    if(!check.ok)throw new Error("تعذر متابعة طلب الصورة ("+check.status+").");
    const state=await check.json();aiStatus.textContent="الصورة في قائمة الانتظار؛ المتبقي تقريباً: "+(state.wait_time||0)+" ثانية.";
    if(state.faulted)throw new Error("تعذر تنفيذ الطلب لدى العمال المتطوعين؛ جرّب وصفاً آخر لاحقاً.");
    if(state.done){const response=await fetch("https://aihorde.net/api/v2/generate/status/"+encodeURIComponent(job.id),{headers});if(!response.ok)throw new Error("تعذر استلام نتيجة التوليد.");result=await response.json();break}
   }
   const imageUrl=result?.generations?.[0]?.img;if(!imageUrl)throw new Error("انتهت مهلة الانتظار أو لم تتوفر صورة.");
   const imageResponse=await fetch(imageUrl);if(!imageResponse.ok)throw new Error("تعذر تنزيل الصورة الناتجة.");
   const blob=await imageResponse.blob();if(blob.size>MAX_BYTES)throw new Error("الصورة الناتجة أكبر من 4 ميغابايت.");
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
   items.push({name:prompt.slice(0,70),notes:"صورة مولدة عبر AI Horde — "+new Date().toLocaleString(),data});render();aiStatus.textContent="اكتمل التوليد وحُفظت الصورة داخل مراجع هذا المشروع.";
  }catch(error){aiStatus.textContent="لم يكتمل التوليد: "+(error.message||"خطأ غير معروف")+" الخدمة تعتمد على توفر متطوعين وقد تتأخر أو تتوقف."}
  finally{aiButton.disabled=false}
 }
 const grid=node("div",{class:"integrated-reference-grid"}),statusLine=node("p",{class:"integrated-data-summary"});stage.append(statusLine,grid);
 function render(){grid.replaceChildren();items.forEach((item,index)=>{const card=node("article",{class:"integrated-reference-card","data-reference-card":"1"}),img=node("img",{src:item.data,alt:item.name||"مرجع بصري"}),name=node("input",{type:"text","data-reference-name":"1",value:item.name||"",placeholder:"اسم المرجع"}),notes=node("textarea",{rows:"3","data-reference-notes":"1",placeholder:"ملاحظاتك على المرجع"});card.append(img,name,notes,btn("تنزيل الصورة",()=>{const a=node("a",{href:item.data,download:(item.name||"lova-reference-"+(index+1)).replace(/[^\\w\\u0600-\\u06FF-]+/g,"-")+".png"});document.body.append(a);a.click();a.remove()}),btn("حذف المرجع",()=>{items.splice(index,1);render();save()}));name.addEventListener("input",()=>{item.name=name.value;save()});notes.value=item.notes||"";notes.addEventListener("input",()=>{item.notes=notes.value;save()});grid.append(card)});statusLine.textContent=items.length+" / "+MAX+" مراجع محفوظة محلياً";save()}
 upload.addEventListener("change",async()=>{const files=Array.from(upload.files||[]);for(const file of files){if(items.length>=MAX){statusLine.textContent="وصلت إلى الحد الأقصى وهو "+MAX+" مرجعاً.";break}if(!file.type.startsWith("image/")||file.size>MAX_BYTES){statusLine.textContent="تم تخطي "+file.name+"؛ الصيغة غير مدعومة أو الحجم أكبر من 4 ميغابايت.";continue}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});items.push({name:file.name.replace(/\\.[^.]+$/,""),notes:"",data})}catch(e){statusLine.textContent="تعذر قراءة الملف: "+file.name}}render();upload.value=""});
 render();
}
function showTasks(){
 const s=saved("tasks"),items=Array.isArray(s.tasks)?s.tasks:[{title:"تحديد هدف المشروع",priority:"عالية",done:false},{title:"جمع المتطلبات",priority:"متوسطة",done:false},{title:"مراجعة النتيجة",priority:"منخفضة",done:false}];
 header("لوحة إدارة المهام والمراحل","حوّل فكرة المشروع إلى خطوات واضحة. تُحفظ المهام داخل المشروع على هذا الجهاز.");
 const controls=node("div",{class:"integrated-editor-controls"}),title=node("input",{id:"taskNewTitle",type:"text",placeholder:"اكتب مهمة جديدة"});
 const priority=node("select",{id:"taskNewPriority"});[["عالية","أولوية عالية"],["متوسطة","أولوية متوسطة"],["منخفضة","أولوية منخفضة"]].forEach(([v,t])=>priority.append(node("option",{value:v},t)));
 const list=node("div",{class:"integrated-task-list"}),summary=node("p",{class:"integrated-data-summary"});controls.append(title,priority,btn("إضافة مهمة",addTask));stage.append(controls,summary,list);
 function update(){const rows=Array.from(list.querySelectorAll("[data-task-row]"));const done=rows.filter(r=>r.querySelector("[data-task-done]").checked).length;summary.textContent="المهام المنجزة: "+done+" من "+rows.length+" • المتبقي: "+(rows.length-done);save()}
 function addTask(){const value=title.value.trim();if(!value){title.focus();return}makeRow({title:value,priority:priority.value,done:false});title.value="";update();title.focus()}
 function makeRow(item){const row=node("div",{class:"integrated-task-row","data-task-row":"1"}),check=node("input",{type:"checkbox","data-task-done":"1"});check.checked=!!item.done;const name=node("input",{type:"text","data-task-title":"1",value:item.title,placeholder:"اسم المهمة"});const level=node("select",{"data-task-priority":"1"});[["عالية","عالية"],["متوسطة","متوسطة"],["منخفضة","منخفضة"]].forEach(([v,t])=>level.append(node("option",{value:v},t)));level.value=item.priority||"متوسطة";const label=node("label",{},"مكتملة");label.prepend(check);row.append(label,name,level,btn("حذف",()=>{row.remove();update()}));check.addEventListener("change",()=>{name.style.textDecoration=check.checked?"line-through":"none";update()});name.addEventListener("input",save);level.addEventListener("change",save);name.style.textDecoration=check.checked?"line-through":"none";list.append(row)}
 items.forEach(makeRow);title.addEventListener("keydown",e=>{if(e.key==="Enter")addTask()});update();
}
function showDocument(){
 const s=saved("document"),initial=s.text||"# عنوان المستند\\n\\nاكتب تقريرك أو ملاحظات مشروعك هنا.\\n\\n## قسم جديد\\n- النقطة الأولى\\n- النقطة الثانية";
 header("استوديو المستندات والتقارير","اكتب مستنداً بصيغة Markdown وشاهد المعاينة مباشرة. يتم حفظ النص داخل المشروع محلياً.");
 const bar=node("div",{class:"integrated-editor-controls"});
 const source=node("textarea",{id:"documentSource",rows:"18","aria-label":"محتوى المستند"});source.value=initial;
 const preview=node("article",{class:"integrated-document-preview","aria-live":"polite"});
 bar.append(btn("تصدير Markdown",()=>download("lova-document.md",source.value,"text/markdown;charset=utf-8")),btn("تصدير HTML",()=>download("lova-document.html",documentHtml(source.value),"text/html;charset=utf-8")));
 const layout=node("div",{class:"integrated-document-layout"}),edit=node("label",{class:"integrated-document-edit"},"محتوى المستند");edit.append(source);const view=node("div",{class:"integrated-document-view"});view.append(node("strong",{},"المعاينة"),preview);layout.append(edit,view);stage.append(bar,layout);
 function esc(v){return v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
 function markdown(v){const lines=esc(v).split(/\\r?\\n/),out=[];let list=false;for(const line of lines){const t=line.trim();if(/^[-*] /.test(t)){if(!list){out.push("<ul>");list=true}out.push("<li>"+t.slice(2).replace(/\\*\\*(.+?)\\*\\*/g,"<strong>$1</strong>")+"</li>");continue}if(list){out.push("</ul>");list=false}if(!t){continue}const m=t.match(/^(#{1,3})\\s+(.+)$/);if(m){const level=m[1].length;out.push("<h"+level+">"+m[2]+"</h"+level+">")}else{out.push("<p>"+t.replace(/\\*\\*(.+?)\\*\\*/g,"<strong>$1</strong>")+"</p>")}}if(list)out.push("</ul>");return out.join("\\n")}
 function documentHtml(v){return "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>مستند LOVA</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.8;color:#30352b}h1,h2,h3{color:#687747}li{margin:6px 0}</style><body>"+markdown(v)+"</body></html>"}
 function update(){preview.innerHTML=markdown(source.value);save()}
 source.addEventListener("input",update);update();
}
function showPalette(){
 const s=saved("palette"),defaults=[{name:"زيتوني",hex:"#687747"},{name:"برتقالي",hex:"#E98235"},{name:"بيج",hex:"#F3EBDD"},{name:"فحمي",hex:"#30352B"},{name:"أبيض",hex:"#FFFFFF"}],colors=Array.isArray(s.colors)&&s.colors.length?s.colors:defaults;
 header("استوديو الهوية والألوان","أنشئ لوحة ألوان قابلة للتعديل، سمّ كل لون، افحص نسبة التباين التقريبية، ثم صدّر المتغيرات لاستخدامها في مشروعك.");
 const toolbar=node("div",{class:"integrated-editor-controls"}),list=node("div",{class:"integrated-palette-list"}),summary=node("p",{class:"integrated-data-summary"},"نسبة التباين محسوبة وفق صيغة WCAG للنص العادي.");
 toolbar.append(btn("إضافة لون",()=>{colors.push({name:"لون جديد",hex:"#687747"});draw()}),btn("تصدير CSS",()=>{const css=":root{\\n"+colors.map((x,i)=>"  --lova-color-"+(i+1)+": "+x.hex+"; /* "+x.name.replace(/[\\n*]/g," ")+" */").join("\\n")+"\\n}\\n";download("lova-palette.css",css,"text/css")}),btn("تصدير JSON",()=>download("lova-palette.json",JSON.stringify(colors,null,2),"application/json")));stage.append(toolbar,list,summary);
 function luminance(hex){const v=hex.replace("#","");if(!/^[0-9a-f]{6}$/i.test(v))return 0;const rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return ((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)}
 function draw(){list.replaceChildren();colors.forEach((item,index)=>{const row=node("div",{class:"integrated-palette-row","data-palette-row":"1"}),swatch=node("span",{class:"integrated-palette-swatch"}),color=node("input",{type:"color","data-color-value":"1",value:item.hex}),name=node("input",{type:"text","data-color-name":"1",value:item.name,placeholder:"اسم اللون"}),details=node("span",{class:"integrated-palette-contrast"},"أبيض "+contrast(item.hex,"#FFFFFF")+":1 • أسود "+contrast(item.hex,"#000000")+":1");swatch.style.backgroundColor=item.hex;color.addEventListener("input",()=>{item.hex=color.value;swatch.style.backgroundColor=item.hex;details.textContent="أبيض "+contrast(item.hex,"#FFFFFF")+":1 • أسود "+contrast(item.hex,"#000000")+":1";save()});name.addEventListener("input",()=>{item.name=name.value;save()});row.append(swatch,color,name,details,btn("حذف",()=>{colors.splice(index,1);draw();save()}));list.append(row)});save()}
 draw();
}
function renderEditor(editor){activeEditorId=editor.id;const token=++renderToken;stage.replaceChildren();stage.hidden=false;if(editor.kind==="drafting")showDrafting();else if(editor.kind==="architecture")showArchitecture();else if(editor.kind==="interior")showInterior();else if(editor.kind==="code")showCode();else if(editor.kind==="mermaid")showMermaid();else if(editor.kind==="python")showPython();else if(editor.kind==="blocks")showBlocks(token);else if(editor.kind==="cad")showCad();else if(editor.kind==="vector")showVector();else if(editor.kind==="data")showData();else if(editor.kind==="calculator")showCalculator();else if(editor.kind==="palette")showPalette();else if(editor.kind==="document")showDocument();else if(editor.kind==="tasks")showTasks();else if(editor.kind==="references")showReferences();if(editor.kind!=="blocks")save()}
function leaveProgram(){
 document.body.classList.remove('lova-program-focused','lova-native-editor');document.body.removeAttribute('data-lova-editor');
 document.querySelectorAll('.lova-program-toolbar').forEach(el=>el.remove());
 document.querySelector('.workspace-mode[data-mode="specialty"]')?.click();
 stage.hidden=true;grid.hidden=false;activeEditorId='';
}
function enterProgramChrome(editor,target){
 const bar=node('div',{class:'lova-program-toolbar'}),back=btn('← كل البرامج',leaveProgram);
 back.classList.add('lova-program-back');bar.append(back,node('strong',{},editor.name),node('span',{class:'lova-program-autosave'},'حفظ تلقائي داخل المشروع'));target.prepend(bar);
}
function compactEditorTools(){
 const bars=Array.from(stage.querySelectorAll('.integrated-editor-controls'));if(!bars.length)return;
 const details=node('details',{class:'lova-editor-tools'});details.append(node('summary',{},'أدوات التعديل والتصدير'));bars[0].before(details);bars.forEach(bar=>details.append(bar));
}
function showSelected(editorId){
 const editor=editors.find(e=>e.id===editorId);if(!editor){leaveProgram();return}
 activeEditorId=editor.id;grid.hidden=true;programPanel.hidden=true;document.body.classList.add('lova-program-focused');document.body.dataset.lovaEditor=editor.id;
 document.querySelectorAll('.lova-program-toolbar').forEach(el=>el.remove());
 if(editor.kind){document.body.classList.add('lova-native-editor');document.querySelector('.workspace-mode[data-mode="specialty"]')?.click();renderEditor(editor);stage.hidden=false;enterProgramChrome(editor,stage);compactEditorTools()}
 else{document.body.classList.remove('lova-native-editor');document.querySelector('.workspace-mode[data-mode="'+editor.mode+'"]')?.click();const main=document.querySelector('.work-main');if(main)enterProgramChrome(editor,main)}
}
function populate(){if(activeEditorId&&!editors.some(e=>e.id===activeEditorId))activeEditorId="";}
function card(editor){const c=node("article",{class:"specialty-tool-card specialty-tool-card-embedded"});c.append(node("h3",{},editor.name),node("p",{},editor.description));const meta=node("div",{class:"specialty-tool-meta"});meta.append(node("span",{},"أداة أصلية من LOVA"));c.append(meta,btn("فتح مساحة العمل",()=>showSelected(editor.id)));return c}
function render(){
 const term=(search.value||"").trim().toLowerCase();
 grid.replaceChildren();
 const matches=e=>!term||[e.name,e.description,...e.tools].some(v=>v.toLowerCase().includes(term));
 let total=0;
 const groups=specialtyView==="all"?specialties:[specialties.find(s=>s.slug===selectedSlug)].filter(Boolean);
 groups.forEach(s=>{
  const list=editors.filter(e=>e.specialties.includes(s.slug)&&matches(e));
  if(!list.length)return;
  total+=list.length;
  const group=node("section",{class:"specialty-tool-group","data-specialty-group":s.slug});
  group.append(node("h3",{class:"specialty-tool-group-title"},s.name_ar+" — "+s.name_en));
  const cards=node("div",{class:"specialty-tool-group-grid"});
  list.forEach(e=>cards.append(card(e)));
  group.append(cards);grid.append(group);
 });
 count.textContent=total+" محرراً ضمن "+(specialtyView==="all"?"التخصصات الـ24":"التخصص المحدد");
 setStatus(specialtyView==="all"?"عرض شامل لأدوات التخصصات الـ24. اختر أي محرر لفتحه داخل مساحة المشروع.":"أدوات التخصص المحدد. اختر أي محرر لفتحه داخل مساحة المشروع.");
 if(!total)grid.append(node("p",{class:"specialty-tools-empty"},"لا توجد أدوات مسجلة تطابق البحث في هذا العرض."));
}
async function init(){if(!select||!grid)return;try{specialties=await listSpecializations();select.replaceChildren();specialties.forEach(s=>select.append(node("option",{value:s.slug},s.name_ar+" — "+s.name_en)));const p=currentProject||window.LOVA_CURRENT_PROJECT;const slug=projectSpecialtySlug(p);const match=specialties.find(s=>s.slug===slug);selectedSlug=match?.slug||specialties[0]?.slug||"";select.value=selectedSlug;select.addEventListener("change",()=>{selectedSlug=select.value;populate();render()});viewOne?.addEventListener("click",()=>{specialtyView="one";viewOne.classList.add("active");viewOne.setAttribute("aria-pressed","true");viewAll?.classList.remove("active");viewAll?.setAttribute("aria-pressed","false");select.disabled=false;render()});viewAll?.addEventListener("click",()=>{specialtyView="all";viewAll.classList.add("active");viewAll.setAttribute("aria-pressed","true");viewOne?.classList.remove("active");viewOne?.setAttribute("aria-pressed","false");select.disabled=true;render()});search.addEventListener("input",render);populate();render()}catch(e){count.textContent="تعذر تحميل التخصصات";setStatus("تعذر تحميل التخصصات: "+(e.message||"خطأ"))}}
window.addEventListener("lova:project-ready",()=>{currentProject=window.LOVA_CURRENT_PROJECT;const slug=projectSpecialtySlug(currentProject);const m=specialties.find(s=>s.slug===slug);if(m&&select){selectedSlug=m.slug;select.value=m.slug;populate();render()}});
init();
