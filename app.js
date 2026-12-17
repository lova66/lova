import { listSpecializations } from "./catalog-service.mjs";
import { createLocalBackup, parseLocalBackup } from "./backup-utils.mjs";
import { listCloudProjects, deleteCloudProject } from "./cloud-projects.mjs";

const fallbackSpecialties=[
 {slug:"architecture",name_ar:"العمارة والتصميم المعماري",name_en:"Architecture"},
 {slug:"interior-design",name_ar:"التصميم الداخلي والديكور",name_en:"Interior Design"},
 {slug:"civil-structural",name_ar:"الهندسة المدنية والإنشائية",name_en:"Civil & Structural Engineering"},
 {slug:"landscape",name_ar:"تنسيق الحدائق والمناظر الطبيعية",name_en:"Landscape Design"},
 {slug:"graphic-design",name_ar:"التصميم الجرافيكي",name_en:"Graphic Design"},
 {slug:"brand-identity",name_ar:"الشعارات والهوية البصرية",name_en:"Brand Identity"},
 {slug:"software-development",name_ar:"البرمجة وتطوير البرمجيات",name_en:"Software Development"},
 {slug:"agriculture",name_ar:"الزراعة والعلوم الزراعية",name_en:"Agriculture"},
 {slug:"health-sciences",name_ar:"العلوم الصحية والطبية",name_en:"Health Sciences"},
 {slug:"natural-sciences",name_ar:"العلوم الطبيعية والمخبرية",name_en:"Natural Sciences"},
 {slug:"mechanical-engineering",name_ar:"الهندسة الميكانيكية",name_en:"Mechanical Engineering"},
 {slug:"electrical-electronics",name_ar:"الهندسة الكهربائية والإلكترونية",name_en:"Electrical & Electronics"},
 {slug:"industrial-engineering",name_ar:"الهندسة الصناعية",name_en:"Industrial Engineering"},
 {slug:"environment-energy",name_ar:"البيئة والطاقة المتجددة",name_en:"Environment & Energy"},
 {slug:"product-design",name_ar:"التصميم الصناعي وتصميم المنتجات",name_en:"Product Design"},
 {slug:"fashion-design",name_ar:"الأزياء وتصميم الملابس",name_en:"Fashion Design"},
 {slug:"photography",name_ar:"التصوير الفوتوغرافي",name_en:"Photography"},
 {slug:"arts-drawing",name_ar:"الفنون والرسم",name_en:"Arts & Drawing"},
 {slug:"film-production",name_ar:"السينما والإنتاج المرئي",name_en:"Film Production"},
 {slug:"education",name_ar:"التعليم والتصميم التعليمي",name_en:"Education"},
 {slug:"game-development",name_ar:"تطوير الألعاب",name_en:"Game Development"},
 {slug:"business-marketing",name_ar:"إدارة الأعمال والتسويق",name_en:"Business & Marketing"},
 {slug:"transport-automotive",name_ar:"النقل والسيارات",name_en:"Transport & Automotive"},
 {slug:"geography-urban-planning",name_ar:"الجغرافيا والتخطيط الحضري",name_en:"Geography & Urban Planning"}
];
let specialties=fallbackSpecialties;
function downloadJson(filename, value) {
 const blob=new Blob([JSON.stringify(value,null,2)],{type:"application/json;charset=utf-8"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function backupFileName(name="lova-backup") {
 return String(name).normalize("NFKC").replace(/[^\p{L}\p{N}-]+/gu,"-").replace(/^-+|-+$/g,"").slice(0,60)||"lova-backup";
}

function normalizeSearch(value){
 return String(value??"").normalize("NFKC").replace(/[\\u064B-\\u065F\\u0670]/g,"").toLocaleLowerCase().trim();
}
const grid=document.getElementById("specialtyGrid");
const specialtySearch=document.getElementById("specialtySearch");
const specialtyResults=document.getElementById("specialtyResults");
const projectSearch=document.getElementById("projectSearch");
const projectFilter=document.getElementById("projectFilter");
let cachedProjects=[];
const specialtyPhotos={ agriculture:"photo-1500382017468-9049fed747ef", "industrial-engineering":"photo-1581092160562-40aa08e78837",
 architecture:"photo-1487958449943-2429e8be8625", "interior-design":"photo-1600210492486-724fe5c67fb0", "civil-structural":"photo-1504307651254-35680f356dfd", landscape:"photo-1470252649378-9c29740c9fa8", "graphic-design":"photo-1558655146-d09347e92766", "brand-identity":"photo-1634942536790-2536d2d3f0b4", "software-development":"photo-1518770660439-4636190af475", "health-sciences":"photo-1576091160399-112ba8d25d1d", "natural-sciences":"photo-1532094349884-543bc11b234d", "mechanical-engineering":"photo-1581092160562-40aa08e78837", "electrical-electronics":"photo-1518770660439-4636190af475", "environment-energy":"photo-1473341304170-971dccb5ac1e", "product-design":"photo-1494438639946-1ebd1d20bf85", "fashion-design":"photo-1529139574466-a303027c1d8b", photography:"photo-1452587925148-ce544e77e70d", "arts-drawing":"photo-1513364776144-60967b0f800f", "film-production":"photo-1485846234645-a62644f84728", education:"photo-1509062522246-3755977927d7", "game-development":"photo-1542751371-adc38448a05e", "business-marketing":"photo-1460925895917-afdab827c52f", "transport-automotive":"photo-1511919884226-fd3cad34687c", "geography-urban-planning":"photo-1519501025264-65ba15a82390"
};
function renderSpecialties(){
 if(!grid)return;
 grid.replaceChildren();
 const english=document.documentElement.lang==="en";
 const query=normalizeSearch(specialtySearch?.value||"");
 const visible=specialties.filter(item=>!query||normalizeSearch([item.name_ar,item.name_en,item.slug].join(" ")).includes(query));
 if(specialtyResults)specialtyResults.textContent=visible.length+" من "+specialties.length+" تخصصاً";
 if(!visible.length){const empty=document.createElement("div");empty.className="projects-empty specialty-empty";empty.textContent="لم نعثر على تخصص مطابق. جرّب كلمة بحث أخرى.";grid.appendChild(empty);return}
 visible.forEach(item=>{
  const button=document.createElement("button");button.type="button";button.className="specialty-item";
  const photo=document.createElement("div");photo.className="specialty-photo";
  const img=document.createElement("img");img.alt="صورة "+(item.name_ar||"التخصص");img.loading="lazy";img.decoding="async";img.src="https://images.unsplash.com/"+(specialtyPhotos[item.slug]||"photo-1487958449943-2429e8be8625")+"?auto=format&fit=crop&w=900&q=80";
  img.addEventListener("error",()=>{img.hidden=true;photo.classList.add("photo-fallback")},{once:true});photo.appendChild(img);
  const info=document.createElement("div");info.className="specialty-info";
  const number=document.createElement("span");number.className="specialty-number";number.textContent=String(specialties.indexOf(item)+1).padStart(2,"0");
  const label=document.createElement("span");label.className="specialty-name";label.textContent=english?(item.name_en||item.name_ar):item.name_ar;
  const go=document.createElement("span");go.className="specialty-go";go.textContent="↗";info.append(number,label,go);button.append(photo,info);
  button.addEventListener("click",()=>{sessionStorage.setItem("lova.selectedSpecialtySlug",item.slug);location.href="./create.html?specialty="+encodeURIComponent(item.slug)});
  grid.appendChild(button);
 });
}
specialtySearch?.addEventListener("input",()=>renderSpecialties());
(async()=>{
 try{const rows=await listSpecializations();if(Array.isArray(rows)&&rows.length===24)specialties=rows}
 catch(error){console.warn("LOVA specialty catalog fallback:",error)}
 renderSpecialties();
})();
async function renderProjects({refresh=true}={}){
 const target=document.getElementById("projectList");if(!target)return;
 if(refresh){
  const localProjects=await LOVAStorage.getProjects();
  let cloudProjects=[];try{cloudProjects=await listCloudProjects()}catch(error){console.warn("LOVA cloud project list:",error)}
  const merged=new Map(localProjects.map(project=>[project.id,project]));
  cloudProjects.forEach(project=>{const local=merged.get(project.id);if(!local||Date.parse(project.updatedAt||0)>=Date.parse(local.updatedAt||0))merged.set(project.id,project)});
  cachedProjects=[...merged.values()].sort((a,b)=>Date.parse(b.updatedAt||0)-Date.parse(a.updatedAt||0));
 }
 target.replaceChildren();
 const query=normalizeSearch(projectSearch?.value||"");
 const source=projectFilter?.value||"all";
 const projects=cachedProjects.filter(project=>{
  if(source==="cloud"&&!project.isCloud)return false;
  if(source==="local"&&project.isCloud)return false;
  const haystack=normalizeSearch([project.name,project.description,project.specialty,project.specialtySlug].join(" "));
  return !query||haystack.includes(query);
 });
 if(!cachedProjects.length||!projects.length){
  const empty=document.createElement("div");empty.className="projects-empty";
  const title=document.createElement("strong"),copy=document.createElement("p");
  if(!cachedProjects.length){title.textContent="لا توجد مشاريع محفوظة بعد";copy.textContent="أنشئ مشروعك الأول، أو سجّل الدخول لعرض مشاريعك المحفوظة سحابياً.";const link=document.createElement("a");link.className="button button-primary";link.href="./create.html";link.textContent="إنشاء أول مشروع";empty.append(title,copy,link)}
  else{title.textContent="لا توجد نتائج مطابقة";copy.textContent="جرّب تغيير عبارة البحث أو مصدر المشاريع.";empty.append(title,copy)}
  target.appendChild(empty);return;
 }
 projects.forEach(project=>{
  const card=document.createElement("article");card.className="project-card";
  const top=document.createElement("div");top.className="project-card-top";
  const specialty=document.createElement("span");specialty.textContent=project.specialty||"بدون تخصص";
  const date=document.createElement("small");date.textContent=(project.isCloud?"محفوظ سحابياً":"محفوظ على هذا الجهاز")+(project.updatedAt?" • آخر تعديل: "+new Date(project.updatedAt).toLocaleDateString("ar"):"");
  top.append(specialty,date);
  const title=document.createElement("h3");title.textContent=project.name||"مشروع دون اسم";
  const description=document.createElement("p");description.textContent=project.description||"لا يوجد وصف إضافي.";
  const actions=document.createElement("div");actions.className="project-card-actions";
  const open=document.createElement("a");open.className="button button-primary";open.href="./workspace.html?id="+encodeURIComponent(project.id)+"&specialty="+encodeURIComponent(project.specialtySlug||"architecture");open.textContent="فتح مساحة العمل";
  const remove=document.createElement("button");remove.className="button button-outline";remove.type="button";remove.textContent=project.isCloud?"حذف المشروع وملفه السحابي":"حذف من هذا الجهاز";
  remove.addEventListener("click",async()=>{
   const prompt=project.isCloud?"سيُحذف ملف المشروع من التخزين السحابي ثم سجلّه السحابي. لا يمكن التراجع. هل تتابع؟":"هل تريد حذف هذا المشروع وملفاته المحلية من هذا المتصفح؟ لا يمكن التراجع عن الحذف.";
   if(!confirm(prompt))return;remove.disabled=true;
   try{if(project.isCloud){await deleteCloudProject(project.id);await LOVAStorage.deleteProject(project.id)}else await LOVAStorage.deleteProject(project.id);await renderProjects()}
   catch(error){remove.disabled=false;alert("تعذر حذف المشروع: "+error.message)}
  });
  const exportButton=document.createElement("button");exportButton.className="button button-outline";exportButton.type="button";exportButton.textContent="تصدير نسخة";exportButton.addEventListener("click",()=>downloadJson(backupFileName(project.name)+"-lova.json",createLocalBackup([project])));
  actions.append(open,exportButton,remove);card.append(top,title,description,actions);target.appendChild(card);
 });
}
projectSearch?.addEventListener("input",()=>renderProjects({refresh:false}));
projectFilter?.addEventListener("change",()=>renderProjects({refresh:false}));

document.getElementById("exportAllProjects")?.addEventListener("click",async()=>{
 const status=document.getElementById("backupStatus");
 try{
  const projects=await LOVAStorage.getProjects();
  if(!projects.length){if(status)status.textContent="لا توجد مشاريع لتصديرها بعد.";return}
  const ideaDraft=await LOVAStorage.getMeta("ideaDraft");
  downloadJson("lova-full-backup.json",createLocalBackup(projects,{ideaDraft}));
  if(status)status.textContent="تم تجهيز نسخة احتياطية من "+projects.length+" مشروعاً. احتفظ بالملف خارج المتصفح.";
 }catch(error){if(status)status.textContent="تعذر تصدير النسخة الاحتياطية: "+error.message}
});
const importButton=document.getElementById("importProjectsButton");
const importFile=document.getElementById("importProjectsFile");
importButton?.addEventListener("click",()=>importFile?.click());
importFile?.addEventListener("change",async()=>{
 const status=document.getElementById("backupStatus"),file=importFile.files?.[0];
 if(!file)return;
 try{
  const parsed=parseLocalBackup(await file.text());
  const existing=await LOVAStorage.getProjects(),known=new Set(existing.map(project=>project.id));
  const candidates=parsed.projects.filter(project=>!known.has(project.id));
  const capacity=Math.max(0,2-existing.length),toImport=candidates.slice(0,capacity);
  if(!toImport.length){
   if(status)status.textContent=candidates.length?"وصلت إلى حد المشروعين المحليين أو أن المشاريع موجودة مسبقاً. لم تُستبدل أي بيانات.":"كل مشاريع النسخة موجودة مسبقاً؛ لم تتغير بياناتك.";
   return;
  }
  if(!confirm("سيتم استيراد "+toImport.length+" مشروعاً جديداً. لن تُستبدل المشاريع الموجودة. هل تتابع؟"))return;
  for(const project of toImport)await LOVAStorage.saveProject(project);
  if(Object.prototype.hasOwnProperty.call(parsed.metadata,"ideaDraft"))await LOVAStorage.saveMeta("ideaDraft",parsed.metadata.ideaDraft);
  await renderProjects();
  if(status)status.textContent="تم استيراد "+toImport.length+" مشروعاً. تم تجاوز "+(parsed.projects.length-toImport.length)+" مشروعاً مكرراً أو بسبب حد الخطة.";
 }catch(error){if(status)status.textContent="تعذر استيراد النسخة: "+error.message}
 finally{importFile.value=""}
});
document.getElementById("ideaButton")?.addEventListener("click",async()=>{const value=document.getElementById("ideaInput").value.trim(),feedback=document.getElementById("ideaFeedback");if(!value){feedback.textContent="اكتب وصفاً مختصراً لفكرتك أولاً.";document.getElementById("ideaInput").focus();return}try{await LOVAStorage.saveMeta("ideaDraft",{description:value,savedAt:new Date().toISOString()});feedback.textContent="حُفظ وصف الفكرة محلياً. لم يتم توليد تصميم آلي أو إرسال الوصف إلى جهة خارجية."}catch{feedback.textContent="تعذّر حفظ الوصف في المتصفح."}});
document.getElementById("langToggle")?.remove();window.addEventListener("lova:languagechange",renderSpecialties);
(async()=>{try{await LOVAStorage.init();await renderProjects();const state=await LOVAStorage.status();const note=document.querySelector(".projects-footnote");if(note){const used=state.usage==null?"غير متاح":(state.usage/1048576).toFixed(1)+" MB";const total=state.quota==null?"غير محدد":(state.quota/1048576).toFixed(0)+" MB";note.textContent="التخزين: "+state.mode+" — المستخدم "+used+" من حصة متصفح تقديرية "+total+". النسخة القديمة محفوظة ولم تُحذف. يمكنك حفظ مشاريعك محلياً على هذا الجهاز أو سحابياً في حسابك بعد تسجيل الدخول."}}catch(error){console.error(error);const note=document.querySelector(".projects-footnote");if(note)note.textContent="تعذر تهيئة التخزين المحلي. لا تحذف بيانات المتصفح، واحتفظ بنسخك الاحتياطية."}})();