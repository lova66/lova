import { createClient } from "./vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const API = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
const fmt = n => new Intl.NumberFormat("ar").format(Number(n||0));
const bytes = n => { n=Number(n||0); if(!Number.isFinite(n)||n<0)return "غير متاح"; if(n<1024)return fmt(n)+" بايت"; if(n<1024**2)return (n/1024).toFixed(1)+" كيلوبايت"; if(n<1024**3)return (n/1024**2).toFixed(2)+" ميغابايت"; return (n/1024**3).toFixed(2)+" غيغابايت"; };
let lastDashboard = null;
let userDirectory = [];

function setStatus(message,error=false){$("ownerStatus").textContent=message;$("ownerStatus").classList.toggle("error",error);}
function setView(name){
  document.querySelectorAll("[data-view]").forEach(node=>node.hidden=node.dataset.view!==name);
  document.querySelectorAll("[data-view-target]").forEach(button=>button.classList.toggle("active",button.dataset.viewTarget===name));
}
document.querySelectorAll("[data-view-target]").forEach(button=>button.addEventListener("click",()=>setView(button.dataset.viewTarget)));

async function requireOwnerAccess(){
  const {data:{session},error}=await supabase.auth.getSession();
  if(error)throw error;
  if(!session){setStatus("جارٍ تحويلك إلى تسجيل الدخول. بعد نجاح الدخول ستعود تلقائياً إلى لوحة المالك.");location.replace("./account.html?next="+encodeURIComponent("./owner.html"));return false;}
  const ownerCheck=await fetch(API+"/api/v1/owner/access-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
  const ownerCheckData=await ownerCheck.json().catch(()=>({}));
  if(ownerCheck.status===403&&ownerCheckData.error==="owner_only"){setStatus("تم رفض الوصول: هذا الحساب ليس ضمن قائمة مالكي LOVA.",true);return false;}
  if(ownerCheck.status===401){setStatus("انتهت الجلسة. سجّل الدخول مجدداً.",true);return false;}
  if(!ownerCheck.ok)throw new Error(ownerCheckData.error||"تعذر التحقق من صلاحية المالك.");
  return true;
}
function renderBuckets(rows){
  const host=$("ownerStorageBuckets");if(!host)return;host.replaceChildren();
  if(!Array.isArray(rows)||!rows.length){host.innerHTML='<div class="owner-empty">لا توجد حاويات ظاهرة في قياس Storage.</div>';return;}
  rows.forEach(bucket=>{
    const row=document.createElement("div");row.className="owner-bucket";
    const name=document.createElement("div");name.textContent=bucket.bucket_name||bucket.bucket_id||"حاوية";
    const details=document.createElement("small");details.textContent=(bucket.is_public?"عام":"خاص")+" • "+fmt(bucket.object_count)+" ملف";name.append(details);
    const size=document.createElement("strong");size.textContent=bytes(bucket.bytes);
    const pct=document.createElement("span");pct.className="owner-chip";pct.textContent="حجم فعلي";
    row.append(name,size,pct);host.append(row);
  });
}
function renderStorageLedger(data){
  $("ownerStorageUsed").textContent=bytes(data.storage_used_bytes);
  $("ownerStorageReserved").textContent=bytes(data.storage_reserved_bytes);
  $("ownerStorageAvailable").textContent=bytes(data.storage_available_bytes);
  $("ownerStorageActual").textContent=bytes(data.provider_storage_bytes);
  $("ownerStorageObjectCount").textContent=fmt(data.provider_storage_object_count)+" ملف داخل Storage";
  const capacity=Number(data.storage_capacity_bytes||0),used=Number(data.storage_used_bytes||0),reserved=Number(data.storage_reserved_bytes||0);
  const percent=capacity>0?Math.min(100,((used+reserved)/capacity)*100):0;
  $("ownerStorageCapacity").textContent=capacity>0?"السعة المعتمدة: "+bytes(capacity):"السعة غير متاحة";
  $("ownerStorageMeter").style.width=percent.toFixed(1)+"%";
  $("ownerStorageUsageLabel").textContent="المستخدم والحجوزات: "+bytes(used+reserved)+" من "+bytes(capacity);
  $("ownerStoragePercent").textContent=capacity>0?percent.toFixed(1)+"%":"غير متاح";
  $("ownerStorageLedgerNote").textContent="المستخدم: "+bytes(used)+" • المحجوز: "+bytes(reserved)+" • المحجوز للنسخ الاحتياطية: "+bytes(data.storage_backup_reserved_bytes)+". الحجم الفعلي في الحاويات يُعرض منفصلاً ولا يُضاف إلى سجل الحصة.";
  renderBuckets(data.provider_storage_by_bucket);
  $("ownerStaleUploads").textContent=fmt(data.stale_upload_sessions)+" جلسة رفع منتهية ما زالت مفتوحة، بإجمالي حجز "+bytes(data.stale_reserved_bytes)+". لم يتم إلغاء الحجوزات أو حذف الملفات تلقائياً.";
}
function providerStatusText(provider){
  if(provider.id==="supabase")return "المخزن الأساسي؛ قياسات الحاويات متاحة، واختبار دورة رفع/قراءة مستقل غير مؤكد.";
  if(provider.id==="box"||provider.id==="dropbox")return provider.connected?"تم العثور على رمز OAuth محفوظ؛ اختبار الملفات ليس دليلاً على نقل مشاريع LOVA.":provider.configured?"بيانات OAuth مهيأة؛ يحتاج حساب المالك إلى إكمال الربط.":"لم تكتمل بيانات تطبيق OAuth على الخادم.";
  if(!provider.configured)return "غير مهيأ على الخادم؛ لم يتم تأكيد اتصال حي.";
  return "الإعدادات موجودة؛ لم يتم تأكيد اختبار رفع وقراءة حي.";
}
function renderStorageProviders(providers){
  const host=$("ownerStorageProviders");if(!host)return;host.replaceChildren();
  const items=Array.isArray(providers)?providers:[];
  if(!items.length){host.innerHTML='<div class="owner-empty">لم تصل بيانات مزودي التخزين.</div>';return;}
  let connected=0,configured=0;
  items.forEach(provider=>{
    if(provider.connected)connected++;if(provider.configured)configured++;
    const card=document.createElement("article");card.className="monitor-check";
    const title=document.createElement("strong");title.textContent=provider.label||provider.id;
    const detail=document.createElement("small");detail.textContent=providerStatusText(provider);
    const state=document.createElement("span");state.className="monitor-state "+(provider.connected?"ok":provider.configured?"wait":"fail");
    state.textContent=provider.connected?"OAuth مرتبط":provider.configured?"مهيأ، غير مختبر":"غير مهيأ";
    card.append(title,detail,state);
    if(provider.id==="box"||provider.id==="dropbox"){
      const actions=document.createElement("div");actions.className="owner-actions";actions.style.marginTop="10px";
      if(provider.connected){const link=document.createElement("a");link.className="owner-btn";link.href="./account.html#cloudStorage";link.textContent="إدارة الملفات";actions.append(link);}
      else if(provider.configured){const button=document.createElement("button");button.type="button";button.className="owner-btn primary";button.textContent="ربط "+(provider.label||provider.id);button.addEventListener("click",()=>connectOwnerStorage(provider.id,button));actions.append(button);}
      else{const button=document.createElement("button");button.type="button";button.className="owner-btn";button.disabled=true;button.textContent="إعداد OAuth مطلوب";actions.append(button);}
      card.append(actions);
    }
    host.append(card);
  });
  $("ownerProviderStatus").textContent=fmt(connected)+" مرتبط • "+fmt(configured)+" مهيأ";
}
async function connectOwnerStorage(provider,button){
  button.disabled=true;const original=button.textContent;button.textContent="جارٍ بدء الربط…";
  try{
    const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
    if(!session)throw new Error("انتهت الجلسة؛ سجّل الدخول مجدداً.");
    const response=await fetch(API+"/api/v1/storage/"+provider+"/connect",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.authorization_url)throw new Error(data.error||"تعذر بدء OAuth لهذا المزود.");
    location.assign(data.authorization_url);
  }catch(error){setStatus("تعذر ربط "+provider+": "+(error.message||"خطأ"),true);button.disabled=false;button.textContent=original;}
}
async function loadStorageProviders(session){
  const host=$("ownerStorageProviders");if(!host)return;
  host.innerHTML='<div class="owner-empty">جارٍ قراءة حالة المزودين من خادم LOVA…</div>';
  try{
    if(!session?.access_token)throw new Error("لا توجد جلسة دخول صالحة.");
    const response=await fetch(API+"/api/v1/storage/status",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||"تعذر قراءة حالة التخزين.");
    renderStorageProviders(data.providers);
  }catch(error){
    host.replaceChildren();const note=document.createElement("div");note.className="owner-empty";note.textContent="تعذر تحميل حالة المزودين: "+(error.message||"خطأ اتصال");host.append(note);
    $("ownerProviderStatus").textContent="تعذر التحقق";
  }
}
function renderDashboard(data){
  lastDashboard=data;
  $("users").textContent=fmt(data.registered_users);
  $("newUsers").textContent=fmt(data.new_users_30d);
  $("activeUsers").textContent=fmt(data.active_users_30d);
  $("projects").textContent=fmt(data.cloud_projects);
  $("projectTotal").textContent=fmt(data.cloud_projects);
  $("projectUsers").textContent=fmt(data.registered_users);
  $("projectSessions").textContent=fmt(data.runtime_sessions);
  $("sessions").textContent=fmt(data.runtime_sessions);
  $("generated").textContent="آخر تحديث مباشر: "+new Date(data.generated_at).toLocaleString("ar");
  $("systemHealth").textContent="● قراءات قاعدة البيانات ناجحة";
  $("ownerVerified").textContent="● تم التحقق من المالك";
  const plans=$("plans");plans.replaceChildren();
  for(const [name,count] of Object.entries(data.accounts_by_plan||{})){const el=document.createElement("span");el.className="owner-plan";el.textContent=name+" : "+fmt(count);plans.append(el);}
  renderStorageLedger(data);
}
async function loadUsers(){
  const body=$("userRows");body.innerHTML='<tr><td colspan="5" class="owner-empty">جارٍ تحميل الحسابات…</td></tr>';
  const {data,error}=await supabase.rpc("get_lova_owner_users");
  if(error){body.replaceChildren();const row=document.createElement("tr");const cell=document.createElement("td");cell.colSpan=5;cell.className="owner-empty";cell.textContent="تعذر تحميل قائمة الحسابات: "+(error.message||"خطأ");row.append(cell);body.append(row);return;}
  userDirectory=Array.isArray(data?.items)?data.items:[];
  renderUsers();
}
function renderUsers(){
  const query=($("userSearch").value||"").trim().toLowerCase();
  const filtered=userDirectory.filter(user=>[user.email,user.plan].some(value=>String(value||"").toLowerCase().includes(query)));
  $("userCount").textContent=fmt(filtered.length)+" من "+fmt(userDirectory.length)+" حساب";
  const body=$("userRows");body.replaceChildren();
  if(!filtered.length){body.innerHTML='<tr><td colspan="9" class="owner-empty">لا توجد حسابات مطابقة.</td></tr>';return;}
  filtered.forEach(user=>{
    const tr=document.createElement("tr");
    const cells=[
      user.email||"بريد غير متاح",
      user.created_at?new Date(user.created_at).toLocaleDateString("ar"):"—",
      user.last_sign_in_at?new Date(user.last_sign_in_at).toLocaleDateString("ar"):"لم يسجل الدخول",
      user.plan||"free",
      fmt(user.project_count),
    ];
    cells.forEach(value=>{const td=document.createElement("td");td.textContent=value;tr.append(td);});
    body.append(tr);
  });
}
const MONITOR_BASE=API;
function monitorLog(message,kind="info"){
 const host=$("monitorLog");if(!host)return;
 const item=document.createElement("div");item.className="monitor-log-item";
 const time=document.createElement("time");time.textContent=new Date().toLocaleString("ar");
 const body=document.createElement("span");body.textContent=message;
 item.append(time,body);host.prepend(item);
 while(host.children.length>30)host.lastElementChild.remove();
}
function renderMonitorChecks(results){
 const host=$("monitorChecks");host.replaceChildren();
 let passed=0,failed=0;
 results.forEach(result=>{
  if(result.ok)passed++;else failed++;
  const card=document.createElement("article");card.className="monitor-check";
  const title=document.createElement("strong");title.textContent=result.name;
  const detail=document.createElement("small");detail.textContent=result.detail;
  const state=document.createElement("span");state.className="monitor-state "+(result.ok?"ok":"fail");state.textContent=result.ok?"يعمل":"يحتاج مراجعة";
  card.append(title,detail,state);host.append(card);
 });
 $("monitorPassed").textContent=fmt(passed);$("monitorFailed").textContent=fmt(failed);
 $("monitorLastRun").textContent=new Date().toLocaleTimeString("ar");
 $("monitorOverall").textContent=failed?"يوجد "+fmt(failed)+" فحص متعثر":"كل الفحوص ناجحة";
 $("monitorDiagnostic").textContent=failed?"تم رصد "+fmt(failed)+" مشكلة":"لا توجد مشكلة في آخر دورة";
}
async function runPlatformMonitoring(){
 const button=$("runMonitoring");if(button)button.disabled=true;
 $("monitorChecks").innerHTML='<div class="owner-empty">جارٍ فحص الخدمات…</div>';
 const checks=[];
 const probe=async(name,url,validate,headers={})=>{
  const started=performance.now();
  try{const response=await fetch(url,{headers,cache:"no-store"});const data=await response.json().catch(()=>({}));
   const ok=validate(response,data);checks.push({name,ok,detail:"HTTP "+response.status+" • "+Math.round(performance.now()-started)+" ms"+(data.error?" • "+data.error:"")});
  }catch(error){checks.push({name,ok:false,detail:error.message||"تعذر الاتصال"});}
 };
 const {data:{session}}=await supabase.auth.getSession();
 await Promise.all([
  probe("Supabase Edge API — الصحة",MONITOR_BASE+"/health/live",(r,d)=>r.ok&&d.ok===true),
  probe("كتالوج التطبيقات",MONITOR_BASE+"/api/v1/apps",(r,d)=>r.ok&&Array.isArray(d.items)),
  probe("مسار لوحة المالك",MONITOR_BASE+"/api/v1/owner/dashboard",(r,d)=>session?(r.ok||r.status===403):r.status===401,session?{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY}:{}),
 ]);
 try{
  const gh=await fetch("https://api.github.com/repos/zyndawd63-ops/lova/actions/runs?per_page=1",{headers:{"Accept":"application/vnd.github+json"},cache:"no-store"});
  const data=await gh.json();const run=data.workflow_runs?.[0];
  checks.push({name:"GitHub Actions — آخر تحقق",ok:gh.ok&&!!run&&run.conclusion==="success",detail:!gh.ok?"تعذر قراءة حالة GitHub":run?"آخر تشغيل: "+(run.status==="completed"?(run.conclusion||"غير محدد"):"قيد التنفيذ"):"لا يوجد تشغيل ظاهر"});
 }catch(error){checks.push({name:"GitHub Actions — آخر تحقق",ok:false,detail:error.message||"تعذر الاتصال"});}
 renderMonitorChecks(checks);
 checks.forEach(c=>monitorLog(c.name+": "+(c.ok?"ناجح — ":"متعثر — ")+c.detail,c.ok?"ok":"error"));
 if(button)button.disabled=false;
}
async function loadDashboard(){
  $("refresh").disabled=true;setStatus("جارٍ التحقق من تسجيل الدخول وصلاحية المالك…");
  try{
    const ready=await requireOwnerAccess();
    if(!ready)return;
    const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
    const response=await fetch(API+"/api/v1/owner/dashboard",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(response.status===403||data.error==="owner_only"){setStatus("تم رفض الوصول: الحساب ليس مالكاً للمنصة.",true);return;}
    if(response.status===401){setStatus("انتهت الجلسة. سجّل الدخول مجدداً.",true);return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل مؤشرات المنصة.");
    renderDashboard(data);$("dashboard").hidden=false;setView("overview");
    setStatus("تم التحقق من صلاحية المالك. بيانات المنصة محمّلة.");
    await Promise.all([loadUsers(),loadStorageProviders(session)]);
  }catch(error){setStatus("تعذر تحميل لوحة المالك: "+(error.message||"خطأ اتصال"),true);}
  finally{$("refresh").disabled=false;}
}
$("refresh").addEventListener("click",loadDashboard);
$("refreshCloudStorage")?.addEventListener("click",async()=>{const button=$("refreshCloudStorage");button.disabled=true;try{await loadDashboard();}finally{button.disabled=false;}});
$("runMonitoring")?.addEventListener("click",runPlatformMonitoring);
$("userSearch").addEventListener("input",renderUsers);
$("signout").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)setStatus("تعذر تسجيل الخروج: "+error.message,true);else location.href="./account.html";});
loadDashboard();
