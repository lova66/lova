const specialtyNames=["الهندسة المعمارية","التصميم الداخلي والديكور","الهندسة المدنية والإنشائية","التصميم الجرافيكي","الشعارات والهوية البصرية","البرمجة وتطوير التطبيقات","الزراعة","الطب والعلوم الصحية","العلوم الطبيعية والكيمياء والفيزياء","الهندسة الميكانيكية","الهندسة الكهربائية والإلكترونية","الهندسة الصناعية","البيئة والطاقة","التصميم الصناعي والمنتجات","الأزياء","التصوير الفوتوغرافي","السينما والإنتاج المرئي","التعليم والتصميم التعليمي","الأعمال والتسويق","الجغرافيا والتخطيط الحضري","الفنون والرسم","تطوير الألعاب","النقل والسيارات","الحدائق والمناظر الطبيعية"];
const FREE_PROJECT_LIMIT=2,select=document.getElementById("projectSpecialty"),form=document.getElementById("projectForm"),message=document.getElementById("formMessage");
function readProjects(){try{const value=JSON.parse(localStorage.getItem("lova.projects")||"[]");return Array.isArray(value)?value:[]}catch{return[]}}
specialtyNames.forEach((name,i)=>{const option=document.createElement("option");option.value=name;option.textContent=String(i+1).padStart(2,"0")+" — "+name;select.appendChild(option)});
const params=new URLSearchParams(location.search),requested=params.get("specialty")||sessionStorage.getItem("lova.selectedSpecialty");
if(requested&&specialtyNames.includes(requested))select.value=requested;
sessionStorage.removeItem("lova.selectedSpecialty");
if(params.get("mode")==="ai")document.querySelector(".mode-note").innerHTML="<strong>الإنشاء بالذكاء الاصطناعي غير موصول حالياً</strong><p>لم يتم ربط مزوّد توليد فعلي. يمكنك تجهيز مشروعك يدوياً الآن؛ لن ندّعي إنشاء مسودة آلية قبل تفعيل الخدمة واختبارها.</p>";
const savedDraft=(()=>{try{return JSON.parse(localStorage.getItem("lova.ideaDraft")||"null")}catch{return null}})();
if(savedDraft?.description)document.getElementById("projectDescription").value=savedDraft.description;
const currentProjects=readProjects(),countNotice=document.createElement("p");countNotice.className="prototype-note";countNotice.textContent="الخطة المجانية: "+currentProjects.length+" من "+FREE_PROJECT_LIMIT+" مشروعين مستخدمين على هذا المتصفح.";form.insertBefore(countNotice,form.querySelector(".button"));
form.addEventListener("submit",event=>{
  event.preventDefault();const projects=readProjects();
  if(projects.length>=FREE_PROJECT_LIMIT){message.textContent="وصلت إلى حد المشروعين في الخطة المجانية على هذا الجهاز. صدّر نسخة JSON من مشروعك واحتفظ بها قبل حذف مشروع محلي إذا أردت إنشاء مشروع جديد.";message.style.color="#b65d36";return}
  const name=document.getElementById("projectName").value.trim(),specialty=select.value;
  if(!name||!specialty){message.textContent="أدخل اسم المشروع واختر تخصصه.";return}
  const project={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,specialty,description:document.getElementById("projectDescription").value.trim(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),notes:"",drawing:null};
  projects.unshift(project);
  try{localStorage.setItem("lova.projects",JSON.stringify(projects));localStorage.removeItem("lova.ideaDraft");location.href="./workspace.html?id="+encodeURIComponent(project.id)}
  catch(error){message.textContent="تعذّر حفظ المشروع في مساحة المتصفح. صدّر أعمالك القديمة أو أفرغ مساحة ثم حاول مجدداً.";message.style.color="#b65d36"}
});