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
const legacyAliases=new Map([
 ["الهندسة المعمارية","architecture"],["التصميم الداخلي والديكور","interior-design"],["الهندسة المدنية والإنشائية","civil-structural"],
 ["الحدائق والمناظر الطبيعية","landscape"],["التصميم الجرافيكي","graphic-design"],["الشعارات والهوية البصرية","brand-identity"],
 ["البرمجة وتطوير التطبيقات","software-development"],["الزراعة","agriculture"],["الطب والعلوم الصحية","health-sciences"],
 ["العلوم الطبيعية والكيمياء والفيزياء","natural-sciences"],["الهندسة الميكانيكية","mechanical-engineering"],["الهندسة الكهربائية والإلكترونية","electrical-electronics"],
 ["الهندسة الصناعية","industrial-engineering"],["البيئة والطاقة","environment-energy"],["التصميم الصناعي والمنتجات","product-design"],
 ["الأزياء","fashion-design"],["التصوير الفوتوغرافي","photography"],["الفنون والرسم","arts-drawing"],
 ["السينما والإنتاج المرئي","film-production"],["التعليم والتصميم التعليمي","education"],["تطوير الألعاب","game-development"],
 ["الأعمال والتسويق","business-marketing"],["النقل والسيارات","transport-automotive"],["الجغرافيا والتخطيط الحضري","geography-urban-planning"]
]);

const FREE_PROJECT_LIMIT=2;
const select=document.getElementById("projectSpecialty");
const form=document.getElementById("projectForm");
const message=document.getElementById("formMessage");
let specialties=fallbackSpecialties;

async function loadSpecialties(){
  try{
    const rows=await listSpecializations();
    if(Array.isArray(rows)&&rows.length===24)specialties=rows;
  }catch(error){console.warn("LOVA specialty catalog fallback:",error)}
  select.replaceChildren();
  const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="اختر التخصص";select.appendChild(placeholder);
  const english=document.documentElement.lang==="en";
  specialties.forEach((item,index)=>{
    const option=document.createElement("option");
    option.value=item.slug;
    option.textContent=String(index+1).padStart(2,"0")+" — "+(english?(item.name_en||item.name_ar):item.name_ar);
    select.appendChild(option);
  });
  const params=new URLSearchParams(location.search);
  const requestedSlug=params.get("specialty")||sessionStorage.getItem("lova.selectedSpecialtySlug");
  const requestedName=params.get("specialtyName")||sessionStorage.getItem("lova.selectedSpecialty");
  const slug=requestedSlug||legacyAliases.get(requestedName)||"";
  if(specialties.some(item=>item.slug===slug))select.value=slug;
  sessionStorage.removeItem("lova.selectedSpecialtySlug");
  sessionStorage.removeItem("lova.selectedSpecialty");
}
const specialtiesReady=loadSpecialties();

const assistantMode=["assistant","ai"].includes(new URLSearchParams(location.search).get("mode"));
if(assistantMode){
  const { buildLocalProjectDraft, formatLocalProjectDraft } = await import("./embedded-assistant.mjs");
  const note=document.querySelector(".mode-note");
  note.innerHTML="<strong>مساعد LOVA المدمج — يعمل محلياً</strong><p>حوّل وصفك إلى خطة مشروع منظمة باستخدام محرك LOVA الداخلي وقواعد التخصص. لا يتصل بأي مساعد أو خدمة ذكاء اصطناعي خارجية.</p>";
  const panel=document.createElement("section");
  panel.className="lova-assistant-panel";
  panel.setAttribute("aria-label","مساعد تخطيط المشاريع الداخلي");
  const heading=document.createElement("div");
  heading.className="lova-assistant-heading";
  heading.innerHTML="<span>LOVA / SMART WORKBENCH</span><strong>من وصفك إلى خطة قابلة للتنفيذ</strong>";
  const run=document.createElement("button");
  run.type="button";run.className="button button-outline";run.textContent="حلّل الفكرة وأنشئ خطة";
  const status=document.createElement("p");status.className="lova-assistant-status";status.setAttribute("role","status");status.textContent="المعالجة محلية بقواعد LOVA. لا يتم إرسال الوصف إلى أي جهة خارجية.";
  const output=document.createElement("textarea");output.rows=13;output.maxLength=10000;output.placeholder="ستظهر هنا خطة المشروع لتراجعها وتعدلها…";output.setAttribute("aria-label","خطة المشروع المقترحة");
  const apply=document.createElement("button");apply.type="button";apply.className="button button-primary";apply.textContent="إضافة الخطة إلى وصف المشروع";apply.disabled=true;
  panel.append(heading,run,status,output,apply);note.after(panel);
  let latestDraft=null;
  run.addEventListener("click",()=>{
    const idea=document.getElementById("projectDescription").value.trim();
    const specialty=specialties.find(item=>item.slug===select.value);
    if(!idea){status.textContent="اكتب وصف الفكرة أولاً حتى يتمكن المساعد من تحليلها.";document.getElementById("projectDescription").focus();return}
    if(!specialty){status.textContent="اختر التخصص أولاً ليستخدم المساعد قواعد المجال المناسبة.";select.focus();return}
    try{
      latestDraft=buildLocalProjectDraft({idea,specialtySlug:specialty.slug,specialtyName:specialty.name_ar});
      output.value=formatLocalProjectDraft(latestDraft);
      apply.disabled=false;
      status.textContent="أُنشئت مسودة أولية محلياً. راجع المقترحات والأرقام قبل اعتمادها؛ المساعد لا ينفذ التصميم الهندسي أو الفني تلقائياً في هذه المرحلة.";
    }catch(error){
      latestDraft=null;apply.disabled=true;
      status.textContent="تعذر تحليل الوصف: "+(error.message||"تحقق من النص وحاول مجدداً.");
    }
  });
  apply.addEventListener("click",()=>{
    if(!latestDraft)return;
    document.getElementById("projectDescription").value=output.value;
    status.textContent="أُضيفت الخطة إلى وصف المشروع. يمكنك تعديلها قبل حفظ المشروع.";
    document.getElementById("projectDescription").focus();
  });
}

(async()=>{
  try{
    await LOVAStorage.init();
    const savedDraft=await LOVAStorage.getMeta("ideaDraft");
    if(savedDraft?.description)document.getElementById("projectDescription").value=savedDraft.description;
    const countNotice=document.createElement("p");
    countNotice.className="prototype-note";
    countNotice.textContent="الخطة المجانية: "+(await LOVAStorage.getProjects()).length+" من "+FREE_PROJECT_LIMIT+" مشروعين مستخدمين على هذا الجهاز.";
    form.insertBefore(countNotice,form.querySelector(".button"));
  }catch(error){message.textContent="تعذر تهيئة التخزين المحلي؛ لا تتابع قبل تصدير نسخك الاحتياطية."}
})();

form.addEventListener("submit",async event=>{
  event.preventDefault();
  try{
    await specialtiesReady;
    await LOVAStorage.init();
    const projects=await LOVAStorage.getProjects();
    if(projects.length>=FREE_PROJECT_LIMIT){
      message.textContent="وصلت إلى حد المشروعين في الخطة المجانية على هذا الجهاز. صدّر نسخة JSON واحتفظ بها قبل حذف مشروع محلي.";
      message.style.color="#b65d36";return;
    }
    const name=document.getElementById("projectName").value.trim();
    const specialtySlug=select.value;
    const specialty=specialties.find(item=>item.slug===specialtySlug);
    if(!name||!specialty){message.textContent="أدخل اسم المشروع واختر تخصصه.";return}
    const now=new Date().toISOString();
    const project={
      id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),
      name,specialty:specialty.name_ar,specialtySlug,
      description:document.getElementById("projectDescription").value.trim(),
      createdAt:now,updatedAt:now,notes:"",drawing:null
    };
    await LOVAStorage.saveProject(project);
    await LOVAStorage.saveMeta("ideaDraft",null);
    location.href="./workspace.html?id="+encodeURIComponent(project.id)+"&specialty="+encodeURIComponent(specialtySlug);
  }catch(error){
    message.textContent=error.message||"تعذّر حفظ المشروع. صدّر أعمالك القديمة أو أفرغ مساحة ثم حاول مجدداً.";
    message.style.color="#b65d36";
  }
});
