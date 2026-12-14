import { listSpecializations, listTools } from "./catalog-service.mjs";

const $ = (id) => document.getElementById(id);
const select = $("specialtyToolsSelect");
const search = $("specialtyToolsSearch");
const access = $("specialtyAccessFilter");
const grid = $("specialtyToolsGrid");
const count = $("specialtyToolsCount");
const status = $("specialtyToolsStatus");
const programSelect = $("externalProgramSelect");
const programCount = $("externalProgramCount");
const programPanel = $("externalProgramPanel");
const programName = $("externalProgramName");
const programDescription = $("externalProgramDescription");
const programSpecialties = $("externalProgramSpecialties");
const programLaunch = $("externalProgramLaunch");
let selectedProgramKey = "";
let specialties = [];
let catalogTools = [];
let selectedSlug = "";

// These are real editors already implemented in the LOVA workspace.
// A single editor is shared by every specialty that can use its capabilities.
const embeddedEditors = [
  { id:"draw", name:"محرر الرسم والأشكال", description:"رسم حر وأشكال ونصوص مع تراجع وإعادة وحفظ وتصدير PNG.", mode:"draw", specialties:["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"] },
  { id:"plan", name:"مخطط 2D والقياسات", description:"إنشاء جدران وغرف وأبواب ونوافذ وقياسات تقريبية مع شبكة ومحاذاة.", mode:"plan", specialties:["architecture","interior-design","civil-structural","landscape","agriculture","mechanical-engineering","industrial-engineering","product-design","transport-automotive","geography-urban-planning"] },
  { id:"diagram", name:"محرر المخططات والروابط", description:"إنشاء صناديق وعقد دائرية وأسهم لتمثيل التدفقات والأنظمة والأفكار.", mode:"diagram", specialties:["software-development","agriculture","electrical-electronics","industrial-engineering","natural-sciences","health-sciences","education","business-marketing","environment-energy","game-development","transport-automotive"] },
  { id:"image", name:"محرر الصور الأساسي", description:"استيراد الصور وتعديل السطوع والتباين والتشبّع والتدوير والعكس والاقتصاص.", mode:"image", specialties:["graphic-design","brand-identity","photography","arts-drawing","fashion-design","film-production","education","business-marketing"] },
  { id:"decor", name:"محرر التكوين والديكور 2D", description:"إضافة أثاث وعناصر ومساحات وخامات وصور خامات، مع تحريك وتغيير الحجم والدوران والطبقات.", mode:"decor", specialties:["architecture","interior-design","landscape","product-design","fashion-design"] },
  { id:"decor3d", name:"استوديو النمذجة ثلاثية الأبعاد", description:"مشهد Three.js فعلي مع مجسمات قابلة للتحريك والدوران والتحجيم، واستيراد وتصدير GLB.", mode:"decor3d", specialties:["architecture","interior-design","civil-structural","mechanical-engineering","product-design","fashion-design","film-production","game-development","transport-automotive","landscape"] }
];

function setStatus(message) { if (status) status.textContent = message; }

function matchProjectSpecialty() {
  const project = window.LOVA_CURRENT_PROJECT;
  if (!project?.specialty) return;
  const found = specialties.find((item) =>
    item.name_ar === project.specialty || item.name_en === project.specialty || item.slug === project.specialty
  );
  if (found) {
    selectedSlug = found.slug;
    if (select) select.value = selectedSlug;
    render();
  }
}

function canonicalUrl(value) {
  try {
    const url = new URL(value);
    url.hash = "";
    url.search = "";
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}

function versionParts(value) {
  const match = String(value || "").match(/\d+(?:\.\d+){0,3}/);
  return match ? match[0].split(".").map(Number) : null;
}

function compareVersions(a, b) {
  const av = versionParts(a), bv = versionParts(b);
  if (!av || !bv) return 0;
  for (let i=0;i<Math.max(av.length,bv.length);i++) {
    const delta=(av[i]||0)-(bv[i]||0);
    if (delta) return delta;
  }
  return 0;
}

// Merge repeated catalog rows by canonical official URL. Keep the newest explicit
// version if version metadata is ever supplied; current DB rows have no version field.
function mergeCatalogRows(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = canonicalUrl(row.official_url) || ("name:" + String(row.name_en || row.name_ar || row.id).trim().toLowerCase());
    const group = groups.get(key) || { ...row, specialties:new Set(), aliases:new Set(), descriptions:new Set(), records:0 };
    const candidateVersion = row.version || row.latest_version || "";
    const currentVersion = group.version || group.latest_version || "";
    if (compareVersions(candidateVersion,currentVersion)>0) {
      group.name_ar=row.name_ar; group.name_en=row.name_en;
      group.version=candidateVersion;
      group.platform=row.platform || group.platform;
    } else if ((!group.name_en || String(row.name_en||"").length>String(group.name_en||"").length) && !currentVersion) {
      group.name_ar=row.name_ar || group.name_ar;
      group.name_en=row.name_en || group.name_en;
    }
    group.specialties.add(row.specialization_slug);
    if (row.name_en) group.aliases.add(row.name_en);
    if (row.name_ar) group.aliases.add(row.name_ar);
    if (row.description_ar) group.descriptions.add(row.description_ar);
    group.records++;
    if (row.is_free) group.is_free=true;
    if (row.is_open_source) group.is_open_source=true;
    if (row.access_type==="web_app") group.access_type="web_app";
    else if (!group.access_type) group.access_type=row.access_type;
    if (!group.platform && row.platform) group.platform=row.platform;
    groups.set(key,group);
  }
  return [...groups.values()].map((item)=>({
    ...item,
    specialties:[...item.specialties],
    aliases:[...item.aliases],
    descriptions:[...item.descriptions]
  }));
}

function createEditorCard(editor) {
  const card=document.createElement("article");
  card.className="specialty-tool-card specialty-tool-card-embedded";
  const title=document.createElement("h3"); title.textContent=editor.name;
  const description=document.createElement("p"); description.textContent=editor.description;
  const meta=document.createElement("div"); meta.className="specialty-tool-meta";
  const badge=document.createElement("span"); badge.textContent="محرر فعلي داخل LOVA"; meta.append(badge);
  const action=document.createElement("button"); action.type="button"; action.className="specialty-tool-open";
  action.textContent="فتح المحرر داخل مساحة العمل";
  action.addEventListener("click",()=>{
    const modeButton=document.querySelector('.workspace-mode[data-mode="'+editor.mode+'"]');
    if (modeButton) modeButton.click();
    else setStatus("لم نعثر على وضع المحرر داخل مساحة العمل.");
  });
  card.append(title,description,meta,action);
  return card;
}

function createExternalCard(tool) {
  const card=document.createElement("article"); card.className="specialty-tool-card";
  const title=document.createElement("h3"); title.textContent=tool.name_ar || tool.name_en || "أداة";
  const description=document.createElement("p");
  description.textContent=tool.descriptions[0] || "أداة مسجلة في كتالوج التخصصات.";
  const meta=document.createElement("div"); meta.className="specialty-tool-meta";
  const type=document.createElement("span"); type.textContent=tool.access_type==="web_app"?"تطبيق ويب خارجي":"موقع رسمي خارجي"; meta.append(type);
  if(tool.is_free){const free=document.createElement("span");free.textContent="مسجلة كمجانية";meta.append(free)}
  if(tool.is_open_source){const open=document.createElement("span");open.textContent="مفتوحة المصدر حسب الكتالوج";meta.append(open)}
  if(tool.platform){const platform=document.createElement("span");platform.textContent=tool.platform;meta.append(platform)}
  const shared=tool.specialties.length>1;
  if(shared){const linked=document.createElement("span");linked.textContent="مشتركة بين "+tool.specialties.length+" تخصصات";meta.append(linked)}
  card.append(title,description,meta);
  if(tool.official_url){
    const link=document.createElement("a");link.href=tool.official_url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="فتح الموقع الرسمي";card.append(link);
  }else{
    const missing=document.createElement("p");missing.textContent="لا يوجد رابط رسمي صالح.";card.append(missing);
  }
  return card;
}

function render() {
  if(!grid||!select)return;
  const term=(search?.value||"").trim().toLocaleLowerCase();
  const filter=access?.value||"all";
  const specialty=specialties.find(item=>item.slug===selectedSlug);
  const editors=embeddedEditors.filter(item=>item.specialties.includes(selectedSlug));
  const tools=catalogTools;
  const matchingEditors=editors.filter(item=>!term||[item.name,item.description].some(value=>value.toLocaleLowerCase().includes(term)));
  const matchingTools=tools.filter(item=>(filter==="all"||filter===item.access_type)&&(!term||[item.name_ar,item.name_en,...item.aliases,...item.descriptions,item.platform].some(value=>String(value||"").toLocaleLowerCase().includes(term))));
  grid.replaceChildren();
  const showEditors=filter==="all"||filter==="embedded";
  const showExternal=filter==="all"||filter==="external_official"||filter==="web_app";
  if(showEditors&&matchingEditors.length){
    const group=document.createElement("section");group.className="specialty-tool-group";
    const heading=document.createElement("h3");heading.className="specialty-tool-group-title";heading.textContent="محررات LOVA المدمجة فعلياً";
    const cards=document.createElement("div");cards.className="specialty-tool-group-grid";
    matchingEditors.forEach(editor=>cards.append(createEditorCard(editor)));
    group.append(heading,cards);grid.append(group);
  }
  if(showExternal&&matchingTools.length){
    const group=document.createElement("section");group.className="specialty-tool-group";
    const heading=document.createElement("h3");heading.className="specialty-tool-group-title";heading.textContent="الأدوات الخارجية الموحّدة — دون تكرار";
    const cards=document.createElement("div");cards.className="specialty-tool-group-grid";
    matchingTools.forEach(tool=>cards.append(createExternalCard(tool)));
    group.append(heading,cards);grid.append(group);
  }
  const visible=(showEditors?matchingEditors.length:0)+(showExternal?matchingTools.length:0);
  count.textContent=visible+" أداة متاحة";
  setStatus(specialty
    ? specialty.name_ar+": "+matchingEditors.length+" محررات داخلية و"+matchingTools.length+" برنامجاً خارجياً متاحاً لجميع التخصصات بعد إزالة التكرار."
    : "اختر تخصصاً للمحررات الداخلية؛ البرامج الخارجية الموحدة متاحة لجميع التخصصات.");
  if(!visible){const empty=document.createElement("p");empty.className="specialty-tools-empty";empty.textContent="لا توجد أدوات مطابقة لهذا البحث أو الفلتر.";grid.append(empty)}
}

function showSelectedProgram() {
  const key=programSelect?.value || "";
  const tool=catalogTools.find(item=>item.key===key);
  selectedProgramKey=key;
  if(!programPanel)return;
  if(!tool){programPanel.hidden=true;return}
  programPanel.hidden=false;
  if(programName)programName.textContent=tool.name_ar || tool.name_en || "برنامج خارجي";
  if(programDescription)programDescription.textContent=tool.descriptions[0] || "لا يتوفر وصف تفصيلي مسجل لهذا البرنامج في الكتالوج.";
  if(programSpecialties){
    const labels=tool.specialties.map(slug=>specialties.find(item=>item.slug===slug)?.name_ar || slug);
    programSpecialties.textContent="التخصصات المسجلة: "+(labels.length?labels.join("، "):"متاح في المكتبة العامة");
  }
  if(programLaunch){
    if(tool.official_url){programLaunch.href=tool.official_url;programLaunch.hidden=false}
    else{programLaunch.removeAttribute("href");programLaunch.hidden=true}
  }
}

function populateProgramSwitcher(){
  if(!programSelect)return;
  programSelect.replaceChildren();
  const placeholder=document.createElement("option");
  placeholder.value="";placeholder.textContent="اختر برنامجاً من المكتبة الموحدة ("+catalogTools.length+")";
  programSelect.append(placeholder);
  for(const tool of catalogTools){
    const option=document.createElement("option");
    option.value=tool.key;
    option.textContent=(tool.name_ar || tool.name_en || "برنامج")+(tool.name_en && tool.name_ar ? " — "+tool.name_en : "");
    programSelect.append(option);
  }
  if(programCount)programCount.textContent=catalogTools.length+" برنامجاً خارجياً موحداً متاحاً لكل التخصصات";
  programSelect.addEventListener("change",showSelectedProgram);
}

async function init(){
  if(!select||!grid)return;
  try{
    [specialties,catalogTools]=await Promise.all([listSpecializations(),listTools({limit:500})]);
    catalogTools=mergeCatalogRows(catalogTools).map((tool,index)=>({...tool,key:"program-"+index}));
    populateProgramSwitcher();
    select.replaceChildren();
    for(const specialty of specialties){const option=document.createElement("option");option.value=specialty.slug;option.textContent=specialty.name_ar+" — "+specialty.name_en;select.append(option)}
    matchProjectSpecialty();
    if(!selectedSlug&&specialties[0])selectedSlug=specialties[0].slug;
    select.value=selectedSlug;
    select.addEventListener("change",()=>{selectedSlug=select.value;render()});
    search?.addEventListener("input",render);access?.addEventListener("change",render);
    render();
  }catch(error){
    count.textContent="تعذر تحميل الكتالوج";
    setStatus("تعذر الاتصال بكتالوج التخصصات: "+(error?.message||"خطأ غير معروف")+". تحقق من الاتصال ثم أعد فتح اللوحة.");
  }
}
init();
window.addEventListener("lova:project-ready",matchProjectSpecialty);
