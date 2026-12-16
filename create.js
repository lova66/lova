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

if(new URLSearchParams(location.search).get("mode")==="ai"){
  const note=document.querySelector(".mode-note");
  note.innerHTML="<strong>إنشاء بمساعدة الذكاء الاصطناعي</strong><p>اكتب فكرتك في الوصف، ثم اطلب مسودة تطوير أولية. ستبقى أنت صاحب القرار قبل حفظ المشروع.</p>";
  const aiPanel=document.createElement("section");
  aiPanel.className="prototype-note";
  aiPanel.style.marginTop="14px";
  const aiButton=document.createElement("button");
  aiButton.type="button";aiButton.className="button button-outline";aiButton.textContent="إنشاء مسودة للفكرة بالذكاء الاصطناعي";
  const aiStatus=document.createElement("p");aiStatus.setAttribute("role","status");aiStatus.textContent="يستخدم AI Horde المفتوح ومفتاحه المجهول المشترك؛ قد يتأخر الرد أو لا يتوفر عامل مناسب.";
  const aiOutput=document.createElement("textarea");aiOutput.rows=8;aiOutput.maxLength=8000;aiOutput.placeholder="ستظهر هنا مسودة المشروع بعد التوليد…";aiOutput.setAttribute("aria-label","مسودة المشروع المولدة");
  const applyButton=document.createElement("button");applyButton.type="button";applyButton.className="button button-primary";applyButton.textContent="اعتماد المسودة في وصف المشروع";
  applyButton.disabled=true;
  aiPanel.append(aiButton,aiStatus,aiOutput,applyButton);note.after(aiPanel);
  aiButton.addEventListener("click",async()=>{
    const idea=document.getElementById("projectDescription").value.trim();
    if(!idea){aiStatus.textContent="اكتب وصف فكرتك في حقل الوصف أولاً.";document.getElementById("projectDescription").focus();return}
    aiButton.disabled=true;applyButton.disabled=true;aiStatus.textContent="جارٍ البحث عن نموذج نصي متاح ثم إرسال طلبك…";
    try{
      const modelResponse=await fetch("https://oai.aihorde.net/v1/models");
      if(!modelResponse.ok)throw new Error("تعذر جلب النماذج المتاحة ("+modelResponse.status+").");
      const modelData=await modelResponse.json();
      const model=Array.isArray(modelData.data)?modelData.data.find(item=>item&&item.id)?.id:"";
      if(!model)throw new Error("لا يوجد نموذج نصي متاح حالياً على الشبكة.");
      const response=await fetch("https://oai.aihorde.net/v1/chat/completions",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer 0000000000"},
        body:JSON.stringify({
          model,
          messages:[
            {role:"system",content:"أنت مساعد تخطيط مشاريع لمنصة LOVA. اكتب بالعربية وبشكل عملي ومحدد. أخرج مسودة منظمة تتضمن: اسم مقترح للمشروع، الهدف، الفئة المستهدفة، المتطلبات، مراحل التنفيذ، الأدوات والملفات المطلوبة، ومخرجات قابلة للتحرير. لا تدّع تنفيذ أي شيء ولا تخترع تكاملات أو قدرات غير متاحة."},
            {role:"user",content:"حوّل هذه الفكرة إلى مسودة مشروع عملية قابلة للتنفيذ، مع مراعاة التخصص المختار: "+(select.value||"غير محدد")+"\nالفكرة: "+idea}
          ],
          max_tokens:600,
          temperature:0.65
        })
      });
      if(!response.ok)throw new Error("تعذر توليد المسودة ("+response.status+"). قد تكون الخدمة مزدحمة أو لا تقبل الطلب المجهول.");
      const data=await response.json();
      const draft=data.choices?.[0]?.message?.content?.trim();
      if(!draft)throw new Error("لم يرجع النموذج نصاً صالحاً.");
      aiOutput.value=draft;applyButton.disabled=false;aiStatus.textContent="وصلت المسودة. راجعها ثم اضغط اعتماد المسودة لإضافتها إلى وصف المشروع.";
    }catch(error){
      aiStatus.textContent="لم يكتمل التوليد: "+(error.message||"خطأ غير معروف")+" — يمكنك متابعة الإنشاء اليدوي دون فقدان وصفك.";
    }finally{aiButton.disabled=false}
  });
  applyButton.addEventListener("click",()=>{
    document.getElementById("projectDescription").value=aiOutput.value;
    aiStatus.textContent="تم وضع المسودة في وصف المشروع. راجع الاسم والتخصص ثم احفظ المشروع.";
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
