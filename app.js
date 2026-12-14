import { listSpecializations } from "./catalog-service.mjs";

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
const grid=document.getElementById("specialtyGrid");
function renderSpecialties(){
 if(!grid)return;
 grid.replaceChildren();
 const english=document.documentElement.lang==="en";
 specialties.forEach((item,index)=>{
  const button=document.createElement("button");button.type="button";button.className="specialty-item";
  const number=document.createElement("span");number.className="specialty-number";number.textContent=String(index+1).padStart(2,"0");
  const label=document.createElement("span");label.className="specialty-name";label.textContent=english?(item.name_en||item.name_ar):item.name_ar;
  button.append(number,label);
  button.addEventListener("click",()=>{sessionStorage.setItem("lova.selectedSpecialtySlug",item.slug);location.href="./create.html?specialty="+encodeURIComponent(item.slug)});
  grid.appendChild(button);
 });
}
(async()=>{
 try{const rows=await listSpecializations();if(Array.isArray(rows)&&rows.length===24)specialties=rows}
 catch(error){console.warn("LOVA specialty catalog fallback:",error)}
 renderSpecialties();
})();
async function renderProjects(){
 const target=document.getElementById("projectList");if(!target)return;target.replaceChildren();const projects=await LOVAStorage.getProjects();
 if(!projects.length){const empty=document.createElement("div");empty.className="projects-empty";const title=document.createElement("strong");title.textContent="لا توجد مشاريع محفوظة بعد";const copy=document.createElement("p");copy.textContent="أنشئ مشروعك الأول وسيظهر هنا على هذا الجهاز.";const link=document.createElement("a");link.className="button button-primary";link.href="./create.html";link.textContent="إنشاء أول مشروع";empty.append(title,copy,link);target.appendChild(empty);return}
 projects.forEach(project=>{const card=document.createElement("article");card.className="project-card";const top=document.createElement("div");top.className="project-card-top";const specialty=document.createElement("span");specialty.textContent=project.specialty||"بدون تخصص";const date=document.createElement("small");date.textContent=project.updatedAt?"آخر تعديل: "+new Date(project.updatedAt).toLocaleDateString("ar"):"مشروع محلي";top.append(specialty,date);const title=document.createElement("h3");title.textContent=project.name||"مشروع دون اسم";const description=document.createElement("p");description.textContent=project.description||"لا يوجد وصف إضافي.";const actions=document.createElement("div");actions.className="project-card-actions";const open=document.createElement("a");open.className="button button-primary";open.href="./workspace.html?id="+encodeURIComponent(project.id);open.textContent="فتح مساحة العمل";const remove=document.createElement("button");remove.className="button button-outline";remove.type="button";remove.textContent="حذف";remove.addEventListener("click",async()=>{if(!confirm("هل تريد حذف هذا المشروع وملفاته المحلية من هذا المتصفح؟ لا يمكن التراجع عن الحذف."))return;await LOVAStorage.deleteProject(project.id);renderProjects()});actions.append(open,remove);card.append(top,title,description,actions);target.appendChild(card)});
}
document.getElementById("ideaButton").addEventListener("click",async()=>{const value=document.getElementById("ideaInput").value.trim(),feedback=document.getElementById("ideaFeedback");if(!value){feedback.textContent="اكتب وصفاً مختصراً لفكرتك أولاً.";document.getElementById("ideaInput").focus();return}try{await LOVAStorage.saveMeta("ideaDraft",{description:value,savedAt:new Date().toISOString()});feedback.textContent="حُفظ وصف الفكرة محلياً. لم يتم توليد تصميم آلي أو إرسال الوصف إلى جهة خارجية."}catch{feedback.textContent="تعذّر حفظ الوصف في مساحة المتصفح."}});
const langToggle=document.getElementById("langToggle");langToggle.addEventListener("click",()=>{const root=document.documentElement,english=root.lang!=="en";root.lang=english?"en":"ar";root.dir=english?"ltr":"rtl";langToggle.textContent=english?"AR":"EN";renderSpecialties();document.querySelector(".announcement").textContent=english?"One workspace for ideas, design, building and growth":"مساحة واحدة للفكرة، والتصميم، والبناء، والتطوير";document.querySelector(".hero h1").innerHTML=english?'From a small idea<br><em>to a complete project.</em>':'من فكرة صغيرة<br><em>إلى مشروع متكامل.</em>';document.querySelector(".hero-copy>p").textContent=english?"Create and edit projects in a practical workspace. AI generation will be enabled only after a real provider is connected.":"أنشئ مشاريعك وحرّرها داخل مساحة عمل عملية. لن نفعّل التوليد بالذكاء الاصطناعي قبل ربط مزوّد فعلي.";document.querySelector(".hero-actions .button").textContent=english?"Create a project ↗":"أنشئ مشروعاً جديداً ↗";document.querySelector(".hero-actions .text-link").textContent=english?"Explore specialties ←":"استكشف التخصصات ←";document.querySelector("#workspace .section-heading h2").textContent=english?"How would you like to create?":"كيف تريد إنشاء مشروعك؟";document.querySelector("#specialties .section-heading h2").textContent=english?"24 fields in LOVA":"24 تخصصاً ضمن LOVA";document.querySelector(".manual h3").textContent=english?"Manual creation":"إنشاء يدوي";document.querySelector(".ai h3").textContent=english?"Prepare an AI brief":"تحضير فكرة للذكاء الاصطناعي"});
(async()=>{try{await LOVAStorage.init();await renderProjects();const state=await LOVAStorage.status();const note=document.querySelector(".projects-footnote");if(note){const used=state.usage==null?"غير متاح":(state.usage/1048576).toFixed(1)+" MB";const total=state.quota==null?"غير محدد":(state.quota/1048576).toFixed(0)+" MB";note.textContent="التخزين: "+state.mode+" — المستخدم "+used+" من حصة متصفح تقديرية "+total+". النسخة القديمة محفوظة ولم تُحذف. المشاريع لا تزال على هذا الجهاز فقط."}}catch(error){console.error(error);const note=document.querySelector(".projects-footnote");if(note)note.textContent="تعذر تهيئة التخزين المحلي. لا تحذف بيانات المتصفح، واحتفظ بنسخك الاحتياطية."}})();