const specialties=["الهندسة المعمارية","التصميم الداخلي والديكور","الهندسة المدنية والإنشائية","التصميم الجرافيكي","الشعارات والهوية البصرية","البرمجة وتطوير التطبيقات","الزراعة","الطب والعلوم الصحية","العلوم الطبيعية والكيمياء والفيزياء","الهندسة الميكانيكية","الهندسة الكهربائية والإلكترونية","الهندسة الصناعية","البيئة والطاقة","التصميم الصناعي والمنتجات","الأزياء","التصوير الفوتوغرافي","السينما والإنتاج المرئي","التعليم والتصميم التعليمي","الأعمال والتسويق","الجغرافيا والتخطيط الحضري","الفنون والرسم","تطوير الألعاب","النقل والسيارات","الحدائق والمناظر الطبيعية"];
const grid=document.getElementById("specialtyGrid");
specialties.forEach((name,index)=>{
  const button=document.createElement("button");button.type="button";button.className="specialty-item";
  const number=document.createElement("span");number.className="specialty-number";number.textContent=String(index+1).padStart(2,"0");
  const label=document.createElement("span");label.className="specialty-name";label.textContent=name;
  button.append(number,label);button.addEventListener("click",()=>{sessionStorage.setItem("lova.selectedSpecialty",name);location.href="./create.html?specialty="+encodeURIComponent(name)});grid.appendChild(button);
});
function getProjects(){try{const data=JSON.parse(localStorage.getItem("lova.projects")||"[]");return Array.isArray(data)?data:[]}catch{return[]}}
function renderProjects(){
  const target=document.getElementById("projectList");if(!target)return;target.replaceChildren();const projects=getProjects();
  if(!projects.length){const empty=document.createElement("div");empty.className="projects-empty";const title=document.createElement("strong");title.textContent="لا توجد مشاريع محفوظة بعد";const copy=document.createElement("p");copy.textContent="أنشئ مشروعك الأول وسيظهر هنا على هذا الجهاز.";const link=document.createElement("a");link.className="button button-primary";link.href="./create.html";link.textContent="إنشاء أول مشروع";empty.append(title,copy,link);target.appendChild(empty);return}
  projects.forEach(project=>{
    const card=document.createElement("article");card.className="project-card";
    const top=document.createElement("div");top.className="project-card-top";const specialty=document.createElement("span");specialty.textContent=project.specialty||"بدون تخصص";const date=document.createElement("small");date.textContent=project.updatedAt?"آخر تعديل: "+new Date(project.updatedAt).toLocaleDateString("ar"):"مشروع محلي";top.append(specialty,date);
    const title=document.createElement("h3");title.textContent=project.name||"مشروع دون اسم";
    const description=document.createElement("p");description.textContent=project.description||"لا يوجد وصف إضافي.";
    const actions=document.createElement("div");actions.className="project-card-actions";const open=document.createElement("a");open.className="button button-primary";open.href="./workspace.html?id="+encodeURIComponent(project.id);open.textContent="فتح مساحة العمل";const remove=document.createElement("button");remove.className="button button-outline";remove.type="button";remove.textContent="حذف";remove.addEventListener("click",()=>{if(!confirm("هل تريد حذف هذا المشروع وملفاته المحلية من هذا المتصفح؟ لا يمكن التراجع عن الحذف."))return;const remaining=getProjects().filter(item=>item.id!==project.id);localStorage.setItem("lova.projects",JSON.stringify(remaining));renderProjects()});actions.append(open,remove);card.append(top,title,description,actions);target.appendChild(card);
  });
}
renderProjects();
document.getElementById("ideaButton").addEventListener("click",()=>{
  const value=document.getElementById("ideaInput").value.trim();const feedback=document.getElementById("ideaFeedback");
  if(!value){feedback.textContent="اكتب وصفاً مختصراً لفكرتك أولاً.";document.getElementById("ideaInput").focus();return}
  try{localStorage.setItem("lova.ideaDraft",JSON.stringify({description:value,savedAt:new Date().toISOString()}));feedback.textContent="حُفظ وصف الفكرة محلياً. يمكنك استخدامه عند إنشاء مشروع؛ لم يتم توليد تصميم آلي أو إرسال الوصف إلى جهة خارجية."}catch{feedback.textContent="تعذّر حفظ الوصف في مساحة المتصفح."}
});
const langToggle=document.getElementById("langToggle");
langToggle.addEventListener("click",()=>{
  const root=document.documentElement;const english=root.lang!=="en";root.lang=english?"en":"ar";root.dir=english?"ltr":"rtl";langToggle.textContent=english?"AR":"EN";
  document.querySelector(".announcement").textContent=english?"One workspace for ideas, design, building and growth":"مساحة واحدة للفكرة، والتصميم، والبناء، والتطوير";
  document.querySelector(".hero h1").innerHTML=english?'From a small idea<br><em>to a complete project.</em>':'من فكرة صغيرة<br><em>إلى مشروع متكامل.</em>';
  document.querySelector(".hero-copy>p").textContent=english?"Create and edit projects in a practical workspace. AI generation will be enabled only after a real provider is connected.":"أنشئ مشاريعك وحرّرها داخل مساحة عمل عملية. لن نفعّل التوليد بالذكاء الاصطناعي قبل ربط مزوّد فعلي.";
  document.querySelector(".hero-actions .button").textContent=english?"Create a project ↗":"أنشئ مشروعاً جديداً ↗";
  document.querySelector(".hero-actions .text-link").textContent=english?"Explore specialties ←":"استكشف التخصصات ←";
  document.querySelector("#workspace .section-heading h2").textContent=english?"How would you like to create?":"كيف تريد إنشاء مشروعك؟";
  document.querySelector("#specialties .section-heading h2").textContent=english?"24 fields in LOVA":"24 تخصصاً ضمن LOVA";
  document.querySelector(".manual h3").textContent=english?"Manual creation":"إنشاء يدوي";
  document.querySelector(".ai h3").textContent=english?"Prepare an AI brief":"تحضير فكرة للذكاء الاصطناعي";
});