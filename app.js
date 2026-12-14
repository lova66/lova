const specialties = [
"الهندسة المعمارية","التصميم الداخلي والديكور","الهندسة المدنية والإنشائية","التصميم الجرافيكي",
"الشعارات والهوية البصرية","البرمجة وتطوير التطبيقات","الزراعة","الطب والعلوم الصحية",
"العلوم الطبيعية والكيمياء والفيزياء","الهندسة الميكانيكية","الهندسة الكهربائية والإلكترونية","الهندسة الصناعية",
"البيئة والطاقة","التصميم الصناعي والمنتجات","الأزياء","التصوير الفوتوغرافي",
"السينما والإنتاج المرئي","التعليم والتصميم التعليمي","الأعمال والتسويق","الجغرافيا والتخطيط الحضري",
"الفنون والرسم","تطوير الألعاب","النقل والسيارات","الحدائق والمناظر الطبيعية"
];
const grid = document.getElementById("specialtyGrid");
specialties.forEach((name,index)=>{
  const button=document.createElement("button");
  button.type="button"; button.className="specialty-item";
  button.innerHTML='<span class="specialty-number">'+String(index+1).padStart(2,"0")+'</span><span class="specialty-name"></span>';
  button.querySelector(".specialty-name").textContent=name;
  button.addEventListener("click",()=>{
    document.getElementById("ideaFeedback").textContent="تم اختيار تخصص: "+name+". هذه الواجهة تعرض اختيار التخصص؛ مساحة الأدوات المتخصصة ستُفعّل بعد بناء وحداتها وربط خدماتها الفعلية.";
    document.getElementById("workspace").scrollIntoView({behavior:"smooth"});
  });
  grid.appendChild(button);
});
document.getElementById("ideaButton").addEventListener("click",()=>{
  const value=document.getElementById("ideaInput").value.trim();
  const feedback=document.getElementById("ideaFeedback");
  if(!value){feedback.textContent="اكتب وصفاً مختصراً لفكرتك أولاً.";document.getElementById("ideaInput").focus();return;}
  feedback.textContent="تم حفظ وصفك في هذه الصفحة مؤقتاً. إنشاء مسودة مولّدة يتطلب ربط مزوّد ذكاء اصطناعي فعلي؛ لم يتم إرسال الوصف إلى أي جهة خارجية.";
});
const langToggle=document.getElementById("langToggle");
langToggle.addEventListener("click",()=>{
  const root=document.documentElement;
  const english=root.lang!=="en";
  root.lang=english?"en":"ar";
  root.dir=english?"ltr":"rtl";
  langToggle.textContent=english?"AR":"EN";
  document.querySelector(".announcement").textContent=english?"One workspace for ideas, design, building and growth":"مساحة واحدة للفكرة، والتصميم، والبناء، والتطوير";
  document.querySelector(".hero h1").innerHTML=english?'From a small idea<br><em>to a complete project.</em>':'من فكرة صغيرة<br><em>إلى مشروع متكامل.</em>';
  document.querySelector(".hero-copy>p").textContent=english?"Create your project your way: work manually in a specialized workspace, or describe your idea and get an initial draft ready for hands-on editing.":"أنشئ مشروعك بالطريقة التي تناسبك: تحكّم يدوي كامل داخل مساحة عمل متخصصة، أو ابدأ بوصف فكرتك ودع الذكاء الاصطناعي يبني لك مسودة أولية قابلة للتحرير.";
  document.querySelector(".hero-actions .button").innerHTML=english?'Create a project <span>↗</span>':'أنشئ مشروعاً جديداً <span>↗</span>';
  document.querySelector(".hero-actions .text-link").innerHTML=english?'Explore specialties <span>←</span>':'استكشف التخصصات <span>←</span>';
  document.querySelector("#workspace .section-heading h2").textContent=english?"How would you like to create?":"كيف تريد إنشاء مشروعك؟";
  document.querySelector("#specialties .section-heading h2").textContent=english?"24 fields. Dedicated workspaces.":"24 مجالاً، لكل مجال أدواته";
  document.querySelector(".manual h3").textContent=english?"Manual creation":"إنشاء يدوي";
  document.querySelector(".ai h3").textContent=english?"AI-assisted creation":"إنشاء بالذكاء الاصطناعي";
});
