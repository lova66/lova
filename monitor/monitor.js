import { createClient } from "../vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const API = SUPABASE_URL + "/functions/v1/lova-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
let timer = null;
let busy = false;

function message(text, error=false){$("message").textContent=text;$("message").style.borderColor=error?"#8b4b42":"";$("message").style.background=error?"#35211f":"";}
function fmt(value){return new Intl.NumberFormat("ar").format(Number(value||0));}
function date(value){if(!value)return "غير متاح";const d=new Date(value);return Number.isNaN(d.getTime())?"غير متاح":d.toLocaleString("ar");}
function renderPaths(){
 const host=$("paths");host.replaceChildren();
 for(let i=1;i<=6;i++){
  const card=document.createElement("article");card.className="path";
  const top=document.createElement("div");top.className="path-top";
  const name=document.createElement("strong");name.textContent="خلية التشغيل "+i;
  const tag=document.createElement("span");tag.className="tag";tag.textContent="غير منشأة";
  top.append(name,tag);
  const cap=document.createElement("div");cap.className="capacity";cap.textContent="10,000";
  const note=document.createElement("p");note.textContent="هدف الجلسات المتزامنة بعد توفير الموارد واختبار الضغط. لا يوجد خادم فعلي مربوط بهذه الخلية بعد.";
  card.append(top,cap,note);host.append(card);
 }
}
async function ownerSession(){
 const {data:{session},error}=await supabase.auth.getSession();
 if(error)throw error;
 if(!session){$("app").classList.add("hidden");$("auth").classList.remove("hidden");return false;}
 const response=await fetch(API+"/api/v1/owner/access-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
 const result=await response.json().catch(()=>({}));
 if(response.status===403||!response.ok)throw new Error(result.error==="owner_only"?"هذا الحساب غير مخوّل لدخول برج المراقبة.":(result.error||"تعذر التحقق من صلاحية المالك."));
 $("app").classList.remove("hidden");$("auth").classList.add("hidden");return true;
}
function renderChecks(rows){
 const host=$("checks");host.replaceChildren();
 if(!Array.isArray(rows)||!rows.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="لا توجد نتائج فحص مسجلة بعد.";host.append(empty);return;}
 for(const item of rows){
  const node=document.createElement("article");node.className="logitem";
  const title=document.createElement("strong");title.textContent=(item.check_name||"فحص")+ " — "+(item.status||"غير معروف");
  const detail=document.createElement("div");detail.textContent=[item.http_status?"HTTP "+item.http_status:null,item.details||null].filter(Boolean).join(" • ")||"لا توجد تفاصيل إضافية.";
  const time=document.createElement("time");time.textContent=date(item.checked_at);
  node.append(title,detail,time);host.append(node);
 }
}
async function refresh(){
 if(busy)return;busy=true;$("refresh").disabled=true;
 try{
  if(!await ownerSession())return;
  const {data,error}=await supabase.rpc("get_lova_monitoring_status");
  if(error)throw error;
  if(!data||typeof data!=="object")throw new Error("استجابة المراقبة غير صالحة.");
  $("jobActive").textContent=data.job_active?"نشطة":"متوقفة";
  $("schedule").textContent="الجدولة: "+(data.schedule||"غير معروفة");
  $("lastStatus").textContent=data.last_run_status||"لا يوجد";
  $("lastRun").textContent=date(data.last_run_at);
  $("successCount").textContent=fmt(data.successful_runs_24h);
  $("failCount").textContent=fmt(data.failed_runs_24h);
  $("healthDot").className="dot "+(data.job_active&&data.last_run_status==="succeeded"?"good":"bad");
  $("healthLabel").textContent=data.job_active?"المهمة المجدولة متاحة":"المهمة المجدولة تحتاج فحصًا";
  $("lastUpdated").textContent="آخر تحديث للوحة: "+new Date().toLocaleTimeString("ar");
  renderChecks(data.recent_checks||[]);
  message("تم جلب حالة المراقبة من Supabase. هذه القراءة لا تثبت تحمل المنصة 60 ألف اتصال متزامن.");
 }catch(error){$("healthDot").className="dot bad";$("healthLabel").textContent="تعذر تحديث المراقبة";message(error.message||"حدث خطأ أثناء تحميل بيانات المراقبة.",true);}
 finally{busy=false;$("refresh").disabled=false;}
}
$("refresh").addEventListener("click",refresh);
$("goLogin").addEventListener("click",()=>location.href="../account.html?next="+encodeURIComponent("../monitor/"));
$("logout").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload();});
supabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){clearInterval(timer);$("app").classList.add("hidden");$("auth").classList.remove("hidden");}});
renderPaths();
refresh().then(()=>{timer=setInterval(refresh,60000);});
