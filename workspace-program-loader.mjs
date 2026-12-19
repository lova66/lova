const button=document.getElementById("loadSpecialtyPrograms");
const grid=document.getElementById("specialtyToolsGrid");
const status=document.getElementById("specialtyToolsStatus");
let loading=null;
button?.addEventListener("click",async()=>{
  if(loading)return loading;
  button.disabled=true;
  button.textContent="جارٍ تحميل محركات التخصصات…";
  status.textContent="يتم الآن تحميل وحدات البرامج المطلوبة من ملفات LOVA على نفس الموقع. لا يتم الاتصال بمساعد ذكاء اصطناعي خارجي.";
  loading=import("./specialty-tools.js");
  try{
    await loading;
    grid.hidden=false;
    button.hidden=true;
    status.textContent="أصبحت البرامج المدمجة جاهزة. اختر التخصص ثم افتح المحرر المناسب.";
  }catch(error){
    loading=null;
    button.disabled=false;
    button.textContent="إعادة محاولة تحميل البرامج";
    status.textContent="تعذر تحميل البرامج: "+(error?.message||"خطأ غير معروف")+". لم يتم حذف بيانات المشروع.";
  }
});
