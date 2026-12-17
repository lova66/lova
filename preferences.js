(()=> {
 const KEY="lova.ui.preferences.v1";
 const palettes={
  olive:{name:"زيتوني",olive:"#687747",deep:"#3f4d2e",paper:"#f6f5ef",panel:"#fffefa",orange:"#e98235",soft:"#e9eddf"},
  blue:{name:"أزرق",olive:"#416b8a",deep:"#27465e",paper:"#f1f5f8",panel:"#ffffff",orange:"#d58b42",soft:"#e2edf4"},
  violet:{name:"بنفسجي",olive:"#75618f",deep:"#493b60",paper:"#f5f1f8",panel:"#fffefe",orange:"#d58a48",soft:"#eee7f4"},
  graphite:{name:"فحمي",olive:"#59616a",deep:"#343a40",paper:"#f1f2f3",panel:"#ffffff",orange:"#c77a3b",soft:"#e6e9eb"}
 };
 const dict={
  "نظرة عامة":"Overview","مشاريعي":"My Projects","التخصصات الـ24":"24 Specialties","فتح مساحة التحرير":"Open Workspace","الحساب والاشتراك":"Account & Subscription","لوحة المالك":"Owner Dashboard","مساحة LOVA":"LOVA Workspace","مختبر المشاريع الرقمية":"Digital Project Lab","مساحة العمل الرئيسية":"Main Workspace","مختبر المشاريع":"Project Lab","التخصصات":"Specialties","مساحة العمل":"Workspace","الإدارة":"Administration","الحساب":"Account","مشروع جديد":"New Project","إنشاء مشروع جديد":"Create New Project","فتح مساحة العمل":"Open Workspace","مساحة التحرير":"Editor Workspace","مشاريعي":"My Projects","ملفاتك ومشاريعك":"Your Files & Projects","عرض المكتبة ←":"View Library →","بيئة العمل":"Workspace","مرحباً بك في":"Welcome to","مختبر LOVA.":"LOVA Lab.","من الفكرة إلى مشروع قابل للتحرير. اختر تخصصك، افتح مساحة العمل، وواصل البناء من مكان واحد.":"From idea to editable project. Choose a specialty, open your workspace, and keep building in one place.","إنشاء مشروع":"Create Project","مساحة التحرير":"Editor Workspace","استكشف التخصصات":"Explore Specialties","24 بيئة عمل متخصصة":"24 specialized workspaces","مشاريعي":"My Projects","اختر بيئة تخصصك":"Choose Your Specialty Workspace","لكل تخصص مساحة وأدواته الخاصة. اختر المجال لبدء مشروع جديد.":"Each specialty has its own workspace and tools. Choose a field to start a project.","حضّر فكرتك للمساعد الذكي":"Prepare Your Idea for AI","وصف المشروع":"Project Description","حفظ وصف الفكرة":"Save Idea Brief","ملفات المشروع":"Project Files","مستكشف المشروع":"Project Explorer","أدوات البرنامج":"Program Tools","أنماط العمل":"Work Modes","الخصائص وإعدادات الأداة":"Properties & Tool Settings","إعدادات المستند":"Document Settings","حفظ المشروع":"Save Project","تصدير":"Export","تبديل البيئة":"Switch Workspace","المشروع الحالي":"Current Project","التخصص":"Specialty","البرنامج":"Program","ملف":"File","تحرير":"Edit","عرض":"View","إدراج":"Insert","جديد":"New","تراجع":"Undo","إعادة":"Redo","حذف المحدد":"Delete Selected","ملاءمة اللوحة":"Fit Canvas","الشبكة: تشغيل":"Grid: On","لون الرسم":"Drawing Color","سماكة الخط":"Line Width","اسم اللوحة":"Canvas Name","لا توجد مشاريع محفوظة بعد":"No saved projects yet","إنشاء أول مشروع":"Create First Project","لا توجد عناصر بعد":"No items yet","مساحة العمل الاحترافية":"Professional Workspace","إغلاق":"Close","النشاط والإشعارات":"Activity & Notifications"
 };
 const normalize=s=>s.replace(/\s+/g," ").trim();
 function read(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}}
 const originalText=new WeakMap();
 function translateBody(en){const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode())){if(!originalText.has(node))originalText.set(node,node.nodeValue);const original=originalText.get(node);node.nodeValue=en?(dict[normalize(original)]||original):original;}}
 function apply(){
  const p=read(),c=palettes[p.palette]||palettes.olive;
  const root=document.documentElement;
  root.style.setProperty("--app-olive",p.custom||c.olive);
  root.style.setProperty("--app-deep",c.deep);
  root.style.setProperty("--app-paper",c.paper);
  root.style.setProperty("--app-panel",c.panel);
  root.style.setProperty("--app-orange",c.orange);
  root.style.setProperty("--olive",p.custom||c.olive);
  root.style.setProperty("--olive-dark",c.deep);
  root.style.setProperty("--paper",c.panel);
  root.style.setProperty("--beige",c.paper);
  root.style.setProperty("--olive-soft",c.soft);
  root.style.setProperty("--orange",c.orange);
  root.dataset.lovaPalette=p.palette||"olive";
  const dark=p.theme==="dark";root.dataset.lovaTheme=dark?"dark":"light";root.style.colorScheme=dark?"dark":"light";
  const themeMeta=document.querySelector('meta[name="theme-color"]');if(themeMeta)themeMeta.setAttribute("content",dark?"#20251f":"#687747");
  const en=p.language==="en";root.lang=en?"en":"ar";root.dir=en?"ltr":"rtl";translateBody(en);window.dispatchEvent(new Event("lova:languagechange"));
  document.querySelectorAll("[data-lova-ar][data-lova-en]").forEach(el=>{el.textContent=en?el.dataset.lovaEn:el.dataset.lovaAr});
  document.querySelectorAll("[data-lova-ar-placeholder][data-lova-en-placeholder]").forEach(el=>el.placeholder=en?el.dataset.lovaEnPlaceholder:el.dataset.lovaArPlaceholder);
  document.querySelectorAll("[data-lova-ar-title][data-lova-en-title]").forEach(el=>el.title=en?el.dataset.lovaEnTitle:el.dataset.lovaArTitle);
  const lang=document.getElementById("lovaLanguageToggle");if(lang)lang.textContent=en?"العربية":"English";
 }
 function mount(){
  const host=document.querySelector(".header-actions")||document.querySelector(".top-actions");
  if(!host||document.getElementById("lovaPreferencePanel"))return;
  const p=read();
  const lang=document.createElement("button");lang.type="button";lang.id="lovaLanguageToggle";lang.className="lova-pref-button";lang.textContent=p.language==="en"?"العربية":"English";lang.setAttribute("aria-label","تغيير لغة الواجهة");
  lang.addEventListener("click",()=>{const v=read();v.language=v.language==="en"?"ar":"en";localStorage.setItem(KEY,JSON.stringify(v));apply()});
  const theme=document.createElement("button");theme.type="button";theme.className="lova-pref-button";theme.textContent=p.theme==="dark"?"☀ الوضع النهاري":"☾ الوضع الليلي";theme.setAttribute("aria-expanded","false");
  const panel=document.createElement("div");panel.id="lovaPreferencePanel";panel.className="lova-pref-panel";panel.hidden=true;
  const title=document.createElement("strong");title.textContent="ألوان الهوية";panel.append(title);
  Object.entries(palettes).forEach(([id,c])=>{const b=document.createElement("button");b.type="button";b.className="lova-palette-choice";b.innerHTML='<i style="background:'+c.olive+'"></i><span>'+c.name+'</span>';b.addEventListener("click",()=>{const v=read();v.palette=id;delete v.custom;localStorage.setItem(KEY,JSON.stringify(v));apply()});panel.append(b)});
  const label=document.createElement("label");label.className="lova-custom-color";label.textContent="لون رئيسي مخصص";const input=document.createElement("input");input.type="color";input.value=p.custom||palettes[p.palette||"olive"].olive;input.addEventListener("input",()=>{const v=read();v.custom=input.value;localStorage.setItem(KEY,JSON.stringify(v));apply()});label.append(input);panel.append(label);
  theme.addEventListener("click",()=>{const v=read();v.theme=v.theme==="dark"?"light":"dark";localStorage.setItem(KEY,JSON.stringify(v));apply();theme.textContent=v.theme==="dark"?"☀ الوضع النهاري":"☾ الوضع الليلي";});
  host.append(lang,theme);document.body.append(panel);
  apply();
  new MutationObserver(()=>{const v=read();translateBody(v.language==="en")}).observe(document.body,{childList:true,subtree:true});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
