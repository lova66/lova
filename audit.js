const SUPABASE_URL="https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY="sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const OWNER_API=SUPABASE_URL+"/functions/v1/lova-api";
let supabase=null;
const $=id=>document.getElementById(id);
const CORE_ASSETS=["./","./index.html","./create.html","./account.html","./styles.css","./create.css","./storage.js","./app.js","./create.js","./catalog-service.mjs","./backup-utils.mjs","./sw.js","./pwa.js","./manifest.webmanifest","./lova-icon.svg"];
let report=[];
function addResult(name,status,detail){report.push({name,status,detail,checkedAt:new Date().toISOString()});render();}
function render(){
 const passed=report.filter(x=>x.status==="ok").length,warnings=report.filter(x=>x.status==="warn").length,failed=report.filter(x=>x.status==="fail").length;
 $("passed").textContent=passed;$("warnings").textContent=warnings;$("failed").textContent=failed;
 $("auditResults").replaceChildren();
 for(const item of report){const card=document.createElement("article");card.className="audit-item";const body=document.createElement("div");const h=document.createElement("h3");h.textContent=item.name;const p=document.createElement("p");p.textContent=item.detail;const state=document.createElement("span");state.className="audit-state "+item.status;state.textContent=item.status==="ok"?"سليم":item.status==="warn"?"تحذير":"فشل";body.append(h,p);card.append(body,state);$("auditResults").append(card);}
 $("exportReport").disabled=!report.length;
}
async function authorizeOwner(){
 try {
  const sdk=await import("./vendor/supabase.js");
  supabase=sdk.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 } catch(error) {
  $("authStatus").textContent="تعذر تحميل مكتبة الاتصال الآمن. ستبقى صفحة المراجعة محمية ولن تعرض بيانات الفحص دون التحقق من المالك.";
  return false;
 }
 const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
 if(!session){$("authStatus").textContent="لا توجد جلسة. سجّل الدخول من صفحة الحساب أولاً.";return false;}
 const response=await fetch(OWNER_API+"/api/v1/owner/mfa-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(response.status===403&&data.error==="owner_only"){$("authStatus").textContent="رفض الوصول: هذه الصفحة مخصصة لمالك LOVA.";return false;}
 if(!response.ok)throw new Error(data.error||"تعذر التحقق من صلاحية المالك.");
 if(data.mfa_required===true){const {data:assurance,error:assuranceError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();if(assuranceError)throw assuranceError;if(assurance.currentLevel!=="aal2"){$("authStatus").textContent="أكمل التحقق بخطوتين من لوحة المالك ثم افتح مركز الفحص مجدداً.";return false;}}
 $("authStatus").textContent="تم التحقق من جلسة المالك. يمكنك بدء الفحص.";return true;
}
async function checkAsset(path){
 try{const response=await fetch(path,{cache:"no-store"});if(!response.ok)throw new Error("HTTP "+response.status);return {status:"ok",detail:"متاح من نفس نطاق المنصة ("+response.status+")."};}
 catch(error){return {status:"fail",detail:"تعذر تحميل الملف: "+error.message};}
}
async function checkSupabase(){
 const checks=[
  ["قاعدة البيانات والكتالوج",SUPABASE_URL+"/rest/v1/lova_specializations?select=slug&limit=1"],
  ["خدمة تسجيل الدخول",SUPABASE_URL+"/auth/v1/settings"],
  ["واجهة LOVA الخلفية",SUPABASE_URL+"/functions/v1/lova-api/health/ready"]
 ];
 const results=await Promise.all(checks.map(async([name,url])=>{
  try{const response=await fetch(url,{headers:{apikey:SUPABASE_KEY,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(7000)});if(!response.ok)throw new Error("HTTP "+response.status);return {name,status:"ok",detail:"الخدمة تستجيب ("+response.status+")."};}
  catch(error){return {name,status:"fail",detail:"تعذر الوصول: "+(error.message||"network error")};}
 }));
 return results;
}
async function checkOnline(){
 return navigator.onLine
  ? {status:"ok",detail:"الجهاز متصل بالإنترنت؛ يمكن اختبار واجهات الخدمات السحابية."}
  : {status:"fail",detail:"لا يوجد اتصال بالإنترنت؛ وظائف المنصة السحابية غير متاحة."};
}
async function checkRuntime(){
 return new Promise(resolve=>{const frame=$("runtimeFrame");let settled=false;const errors=[];const finish=result=>{if(settled)return;settled=true;frame.onload=null;frame.onerror=null;resolve(result);};frame.onerror=()=>finish({status:"fail",detail:"فشل تحميل إطار واجهة الصفحة الرئيسية."});frame.onload=()=>{try{frame.contentWindow.addEventListener("error",event=>errors.push(event.message||"Runtime error"));frame.contentWindow.addEventListener("unhandledrejection",event=>errors.push(String(event.reason||"Unhandled rejection")));setTimeout(()=>finish(errors.length?{status:"warn",detail:"أخطاء أثناء التشغيل: "+errors.join(" | ")}:{status:"ok",detail:"تم تحميل الصفحة الرئيسية داخل إطار اختبار."}),2200);}catch(error){finish({status:"warn",detail:"تعذر رصد أخطاء الإطار: "+error.message});}};frame.src="./index.html?audit="+Date.now();setTimeout(()=>finish({status:"warn",detail:"انتهت مهلة اختبار بدء تشغيل الواجهة."}),12000);});
}
async function runAudit(){
 $("runAudit").disabled=true;report=[];render();const start=performance.now();const tasks=[
 ["ملفات الواجهة الأساسية",async()=>{const results=await Promise.all(CORE_ASSETS.map(checkAsset));const missing=results.map((r,i)=>r.status==="fail"?CORE_ASSETS[i]+": "+r.detail:null).filter(Boolean);return missing.length?{status:"fail",detail:"ملفات غير متاحة: "+missing.join("؛ ")}:{status:"ok",detail:"كل الملفات الأساسية وعددها "+CORE_ASSETS.length+" متاحة."};}],
 ["اتصال Supabase",checkSupabase],
 ["اتصال الإنترنت",checkOnline],
 ["بدء تشغيل الواجهة",checkRuntime]
 ];
 for(let i=0;i<tasks.length;i++){try{const result=await tasks[i][1]();if(Array.isArray(result)){for(const item of result)addResult(item.name,item.status,item.detail);}else addResult(tasks[i][0],result.status,result.detail);}catch(error){addResult(tasks[i][0],"fail",error.message||"فشل غير معروف");}$("progress").style.width=Math.round((i+1)/tasks.length*100)+"%";}
 $("duration").textContent=((performance.now()-start)/1000).toFixed(1)+" ث";$("runAudit").disabled=false;
}
$("runAudit").addEventListener("click",runAudit);
$("exportReport").addEventListener("click",()=>{const payload={product:"LOVA",type:"platform-audit",createdAt:new Date().toISOString(),summary:{passed:report.filter(x=>x.status==="ok").length,warnings:report.filter(x=>x.status==="warn").length,failed:report.filter(x=>x.status==="fail").length},results:report};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="lova-audit-report.json";link.click();URL.revokeObjectURL(url);});
authorizeOwner().then(allowed=>{if(allowed)runAudit();}).catch(error=>{$("authStatus").textContent="تعذر التحقق من المالك: "+error.message;});
