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
let accountQuotaTotals = null;
let storagePollTimer = null;
let storagePollBusy = false;
let imageKitConfirmedBytes = null;
let imageKitQuotaBytes = 3000000000;
let imageKitProviderBaselineBytes = null;
let imageKitPendingDeltaBytes = 0;
let imageKitLastSampleAt = null;
let imageKitLastDeltaBytes = null;
let imageKitLastEventAt = null;

function setStatus(message,error=false){$("ownerStatus").textContent=message;$("ownerStatus").classList.toggle("error",error);}
let monitorRefreshTimer = null;
function setView(name){
  document.querySelectorAll("[data-view]").forEach(node=>node.hidden=node.dataset.view!==name);
  document.querySelectorAll("[data-view-target]").forEach(button=>button.classList.toggle("active",button.dataset.viewTarget===name));
  if(monitorRefreshTimer){clearInterval(monitorRefreshTimer);monitorRefreshTimer=null;}
  if(name==="monitoring"){
    loadPersistentMonitoring();
    monitorRefreshTimer=setInterval(()=>{if(!document.hidden)loadPersistentMonitoring();},60000);
  }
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
  const host=$("bucketRows");host.replaceChildren();
  if(!Array.isArray(rows)||!rows.length){host.innerHTML='<div class="owner-empty">لم تُرجع قاعدة البيانات حاويات تخزين.</div>';return;}
  rows.forEach(bucket=>{
    const row=document.createElement("div");row.className="owner-bucket";
    const name=document.createElement("div");name.textContent=bucket.bucket_name||bucket.bucket_id;
    const details=document.createElement("small");details.textContent=(bucket.is_public?"عام":"خاص")+" • "+fmt(bucket.object_count)+" ملف";name.append(details);
    const size=document.createElement("strong");size.textContent=bytes(bucket.bytes);
    const pct=document.createElement("span");pct.className="owner-chip";pct.textContent="من قياس الملفات";
    row.append(name,size,pct);host.append(row);
  });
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
  $("storageAccounts").textContent=fmt(data.storage_accounts);
  $("sessions").textContent=fmt(data.runtime_sessions);
  $("providerStorageOverview").textContent=bytes(data.provider_storage_bytes);
  $("providerObjectOverview").textContent=fmt(data.provider_storage_object_count)+" ملف في Supabase Storage";
  $("providerStorageUsage").textContent=bytes(data.provider_storage_bytes);
  $("providerObjectCount").textContent=fmt(data.provider_storage_object_count);
  $("databaseUsage").textContent=bytes(data.database_bytes);
  $("databaseStorageCard").textContent=bytes(data.database_bytes);
  $("storageReserved").textContent=bytes(data.storage_reserved_bytes);
  $("generated").textContent="آخر تحديث مباشر: "+new Date(data.generated_at).toLocaleString("ar");
  $("systemHealth").textContent="● قراءات قاعدة البيانات ناجحة";
  $("ownerVerified").textContent="● تم التحقق من المالك";
  const plans=$("plans");plans.replaceChildren();
  for(const [name,count] of Object.entries(data.accounts_by_plan||{})){const el=document.createElement("span");el.className="owner-plan";el.textContent=name+" : "+fmt(count);plans.append(el);}
  renderBuckets(data.provider_storage_by_bucket);
  $("staleUploadWarning").className=Number(data.stale_upload_sessions)>0?"owner-warning":"owner-good";
  $("staleUploadWarning").textContent=Number(data.stale_upload_sessions)>0
    ?"تنبيه: توجد "+fmt(data.stale_upload_sessions)+" جلسة رفع منتهية وبها حجوزات مقدارها "+bytes(data.stale_reserved_bytes)+". لم يتم حذفها أو تحرير الحجز تلقائياً."
    :"لا توجد حجوزات رفع منتهية حسب آخر قراءة.";
}
async function loadUsers(){
  const body=$("userRows");body.innerHTML='<tr><td colspan="9" class="owner-empty">جارٍ تحميل الحسابات…</td></tr>';
  const {data,error}=await supabase.rpc("get_lova_owner_users");
  if(error){body.replaceChildren();const row=document.createElement("tr");const cell=document.createElement("td");cell.colSpan=9;cell.className="owner-empty";cell.textContent="تعذر تحميل قائمة الحسابات: "+(error.message||"خطأ");row.append(cell);body.append(row);return;}
  userDirectory=Array.isArray(data?.items)?data.items:[];
  accountQuotaTotals=data?.totals||null;
  renderUsers();
  updateAccountQuotaMeter();
}
function updateAccountQuotaMeter(){
  const quotaTotal=Number(accountQuotaTotals?.quota_bytes ?? userDirectory.reduce((sum,user)=>sum+Number(user.quota_bytes||0),0));
  const used=Number(accountQuotaTotals?.used_bytes ?? userDirectory.reduce((sum,user)=>sum+Number(user.used_bytes||0),0));
  const reserved=Number(accountQuotaTotals?.reserved_bytes ?? userDirectory.reduce((sum,user)=>sum+Number(user.reserved_bytes||0),0));
  const committed=used+reserved;
  const remaining=Math.max(0,quotaTotal-committed);
  const percent=quotaTotal>0?committed/quotaTotal*100:0;
  $("appQuotaMeter").style.width=Math.min(100,percent).toFixed(2)+"%";
  $("appQuotaText").textContent=bytes(committed)+" مستخدمة ومحجوزة من "+bytes(quotaTotal)+" حصة مخصصة للحسابات";
  $("appQuotaPercent").textContent=percent.toFixed(1)+"%";
  $("accountQuotaTotal").textContent=bytes(quotaTotal);
  $("accountQuotaUsed").textContent=bytes(used);
  $("accountQuotaReserved").textContent=bytes(reserved);
  $("accountQuotaRemaining").textContent=bytes(remaining);
}
function renderUsers(){
  const query=($("userSearch").value||"").trim().toLowerCase();
  const filtered=userDirectory.filter(user=>[user.email,user.plan,user.storage_status].some(value=>String(value||"").toLowerCase().includes(query)));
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
      user.storage_status||"غير مهيأ",
      bytes(user.used_bytes),
      bytes(user.reserved_bytes),
      bytes(user.quota_bytes)
    ];
    cells.forEach((value,index)=>{const td=document.createElement("td");td.textContent=value;if(index>=4)td.className="numeric";tr.append(td);});
    body.append(tr);
  });
}
async function loadStorageSettings(){
  const [{data:quota,error:quotaError},{data:capacity,error:capacityError}]=await Promise.all([
    supabase.from("storage_quotas").select("plan,quota_bytes,max_file_bytes,max_projects,retention_days").eq("plan","free").maybeSingle(),
    supabase.from("storage_capacity_settings").select("warn_pct,eval_pct,notify_pct,auto_expand,monthly_spend_cap_usd").eq("id",1).maybeSingle()
  ]);
  if(quotaError||capacityError){$("settingsStatus").textContent="تعذر قراءة الإعدادات: "+(quotaError?.message||capacityError?.message||"خطأ");return;}
  if(quota){
    $("quotaMb").value=Math.round(Number(quota.quota_bytes)/1048576);
    $("maxFileMb").value=Math.round(Number(quota.max_file_bytes)/1048576);
    $("maxProjects").value=quota.max_projects;
    $("retentionDays").value=quota.retention_days;
  }
  if(capacity){$("warnPct").value=capacity.warn_pct;$("evalPct").value=capacity.eval_pct;$("notifyPct").value=capacity.notify_pct;$("autoExpandSetting").textContent=capacity.auto_expand?"مفعّلة":"متوقفة";const spend=Number(capacity.monthly_spend_cap_usd||0);$("monthlySpendCapSetting").textContent=spend.toLocaleString("en-US")+" USD";}
  $("settingsStatus").textContent="تم تحميل الإعدادات الحالية. لم يتم تغيير أي حد.";
  updateAccountQuotaMeter();
}
async function saveStorageSettings(){
  const quotaMb=Number($("quotaMb").value),fileMb=Number($("maxFileMb").value),projects=Number($("maxProjects").value),retention=Number($("retentionDays").value);
  const warn=Number($("warnPct").value),evalPct=Number($("evalPct").value),notify=Number($("notifyPct").value);
  if(![quotaMb,fileMb,projects,retention,warn,evalPct,notify].every(Number.isFinite)||quotaMb<1||fileMb<1||fileMb>quotaMb||projects<1||retention<1||warn<1||warn>=evalPct||evalPct>=notify||notify>=100){
    $("settingsStatus").textContent="تحقق من القيم: يجب أن يكون حد الملف أقل من أو يساوي الحصة، وأن تصاعد نسب التنبيه بالترتيب.";return;
  }
  $("saveStorageSettings").disabled=true;$("settingsStatus").textContent="جارٍ حفظ الإعدادات…";
  try{
    const {error:quotaError}=await supabase.from("storage_quotas").update({quota_bytes:Math.round(quotaMb*1048576),max_file_bytes:Math.round(fileMb*1048576),max_projects:Math.round(projects),retention_days:Math.round(retention)}).eq("plan","free").select("plan,quota_bytes,max_file_bytes,max_projects,retention_days").single();
    if(quotaError)throw quotaError;
    const {error:capacityError}=await supabase.from("storage_capacity_settings").update({warn_pct:Math.round(warn),eval_pct:Math.round(evalPct),notify_pct:Math.round(notify),updated_at:new Date().toISOString()}).eq("id",1).select("id,warn_pct,eval_pct,notify_pct").single();
    if(capacityError)throw capacityError;
    $("settingsStatus").textContent="تم حفظ حدود الخطة المجانية والتنبيهات. التوسعة التلقائية وسقف الإنفاق بقيا دون تغيير.";
    await loadUsers();await loadStorageSettings();startStoragePolling();
  }catch(error){$("settingsStatus").textContent="تعذر الحفظ: "+(error.message||"خطأ صلاحيات أو اتصال");}
  finally{$("saveStorageSettings").disabled=false;}
}

function renderImageKitUsage(data){
  const used=Number(data.storage_used_bytes||0),quota=Number(data.storage_quota_bytes||0),remaining=Number(data.storage_remaining_bytes||0);
  imageKitQuotaBytes=quota>0?quota:imageKitQuotaBytes;
  if(imageKitProviderBaselineBytes===null){imageKitProviderBaselineBytes=used;}
  else if(imageKitPendingDeltaBytes>0&&used>=imageKitProviderBaselineBytes+imageKitPendingDeltaBytes){imageKitProviderBaselineBytes=used;imageKitPendingDeltaBytes=0;}
  else if(imageKitPendingDeltaBytes<0&&used<=imageKitProviderBaselineBytes+imageKitPendingDeltaBytes){imageKitProviderBaselineBytes=used;imageKitPendingDeltaBytes=0;}
  else if(imageKitPendingDeltaBytes===0){imageKitProviderBaselineBytes=used;}
  imageKitConfirmedBytes=Math.max(0,imageKitProviderBaselineBytes+imageKitPendingDeltaBytes);
  const displayRemaining=Math.max(0,imageKitQuotaBytes-imageKitConfirmedBytes);
  const percent=imageKitQuotaBytes>0?Math.min(100,imageKitConfirmedBytes/imageKitQuotaBytes*100):0;
  imageKitLastSampleAt=Date.now();
  $("imageKitUsed").textContent=bytes(imageKitConfirmedBytes);
  $("imageKitConfirmedUsed").textContent=bytes(imageKitConfirmedBytes);
  $("imageKitQuota").textContent=bytes(imageKitQuotaBytes);
  $("imageKitRemaining").textContent=bytes(displayRemaining);
  $("imageKitBandwidth").textContent=bytes(data.bandwidth_used_bytes||0);
  $("imageKitMeter").style.width=percent.toFixed(2)+"%";
  $("imageKitPercent").textContent=percent.toFixed(2)+"% من حصة التخزين";
  $("imageKitUpdated").textContent=new Date(data.generated_at).toLocaleTimeString("ar");
  $("imageKitStatus").className=percent>=90?"owner-warning":"owner-good";
  $("imageKitStatus").textContent="تم تحديث قراءة ImageKit للفترة "+data.period_start+" إلى "+data.period_end_exclusive+"."; 
  renderImageKitCounter();
}
async function refreshImageKitUsage(){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)return;
  const response=await fetch(API+"/api/v1/owner/imagekit-usage",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    const messages={
      imagekit_usage_key_not_configured:"أضف IMAGEKIT_USAGE_PRIVATE_KEY إلى أسرار Supabase بمفتاح ImageKit محدود يملك صلاحية Usage Analytics للقراءة.",
      imagekit_auth_invalid:"رفض ImageKit المفتاح الخاص. تحقق من المفتاح المحفوظ في أسرار Supabase.",
      imagekit_usage_permission_required:"مفتاح ImageKit لا يملك صلاحية قراءة Usage Analytics. يلزم مفتاح بصلاحية Account management → Usage analytics → Read.",
      imagekit_rate_limited:"ImageKit حدّ مؤقتاً من طلبات قراءة الاستخدام. ستتم إعادة المحاولة في التحديث التالي.",
      imagekit_usage_invalid_response:"أعاد ImageKit بيانات استخدام غير صالحة؛ لم يتم تحديث العداد.",
      imagekit_usage_unavailable:"خدمة قراءة استخدام ImageKit غير متاحة حالياً."
    };
    throw new Error(data.message||messages[data.error]||"تعذر قراءة استخدام ImageKit.");
  }
  renderImageKitUsage(data);
}

async function refreshLiveStorage(){
  if(storagePollBusy||document.hidden||$("dashboard").hidden)return;
  storagePollBusy=true;
  try{
    const {data:{session},error}=await supabase.auth.getSession();
    if(error||!session)return;
    const response=await fetch(API+"/api/v1/owner/dashboard",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    if(!response.ok)return;
    const data=await response.json();
    renderDashboard(data);
    await loadUsers();
    try{await refreshImageKitUsage();}catch(imageKitError){$("imageKitStatus").textContent="تعذر تحديث ImageKit: "+(imageKitError.message||"تحقق من صلاحية مفتاح قراءة الاستخدام.");}
    $("storageLiveStatus").textContent="● تحديث تلقائي • آخر قراءة: "+new Date().toLocaleTimeString("ar");
  }catch(error){$("storageLiveStatus").textContent="تعذر تحديث Supabase. "+(error.message||"");$("imageKitStatus").textContent="تعذر تحديث ImageKit؛ ستتم المحاولة مجدداً.";}
  finally{storagePollBusy=false;}
}
function renderImageKitCounter(){
  if(imageKitLastSampleAt){
    const elapsed=Math.max(0,Math.floor((Date.now()-imageKitLastSampleAt)/1000));
    const hours=String(Math.floor(elapsed/3600)).padStart(2,"0");
    const minutes=String(Math.floor((elapsed%3600)/60)).padStart(2,"0");
    const seconds=String(elapsed%60).padStart(2,"0");
    $("imageKitTickState").textContent="منذ آخر قراءة  "+hours+":"+minutes+":"+seconds;
  }else{$("imageKitTickState").textContent="بانتظار القراءة";}
  $("imageKitLastDelta").textContent=imageKitLastDeltaBytes===null?"—":(imageKitLastDeltaBytes>0?"+":"−")+bytes(Math.abs(imageKitLastDeltaBytes));
  $("imageKitLastDeltaType").textContent=imageKitLastDeltaBytes===null?"لم تسجل عملية مؤكدة بعد":imageKitLastDeltaBytes>0?"زيادة بعد رفع مؤكد":imageKitLastDeltaBytes<0?"انخفاض بعد حذف مؤكد":"اكتملت العملية دون تغير بالحجم";
  $("imageKitLastEvent").textContent=imageKitLastEventAt?new Date(imageKitLastEventAt).toLocaleTimeString("ar"):"لا توجد عملية منذ فتح اللوحة";
}
function acceptConfirmedImageKitChange(event){
  const detail=event?.detail||{};
  if(detail.provider!=="imagekit"||detail.confirmed!==true||!Number.isFinite(Number(detail.deltaBytes)))return;
  const delta=Number(detail.deltaBytes);
  if(imageKitConfirmedBytes===null){$("imageKitRealtimeStatus").textContent="وصل تأكيد عملية، لكن ننتظر قراءة أساس موثوقة من ImageKit قبل تعديل الإجمالي.";return;}
  imageKitPendingDeltaBytes+=delta;
  imageKitConfirmedBytes=Math.max(0,(imageKitProviderBaselineBytes??imageKitConfirmedBytes)+imageKitPendingDeltaBytes);
  imageKitLastDeltaBytes=delta;
  imageKitLastEventAt=Date.now();
  $("imageKitConfirmedUsed").textContent=bytes(imageKitConfirmedBytes);
  $("imageKitUsed").textContent=bytes(imageKitConfirmedBytes);
  $("imageKitRemaining").textContent=bytes(Math.max(0,imageKitQuotaBytes-imageKitConfirmedBytes));
  const pct=Math.min(100,imageKitConfirmedBytes/imageKitQuotaBytes*100);
  $("imageKitMeter").style.width=pct.toFixed(2)+"%";
  $("imageKitPercent").textContent=pct.toFixed(2)+"% من حصة التخزين (تغييرات LOVA المؤكدة)";
  $("imageKitRealtimeStatus").textContent="تم تسجيل التغير فور تأكيد عملية LOVA، وسيُطابق مع قراءة ImageKit التالية.";
  renderImageKitCounter();
}
window.addEventListener("lova:imagekit-storage-change",acceptConfirmedImageKitChange);
window.addEventListener("storage",event=>{if(event.key!=="lova.imagekit.storage-change"||!event.newValue)return;try{acceptConfirmedImageKitChange({detail:JSON.parse(event.newValue)})}catch{}});
function startStoragePolling(){
  if(storagePollTimer)clearInterval(storagePollTimer);
  storagePollTimer=setInterval(refreshLiveStorage,15000);
  renderImageKitCounter();
  if(window.lovaDigitalCounterTimer)clearInterval(window.lovaDigitalCounterTimer);
  window.lovaDigitalCounterTimer=setInterval(renderImageKitCounter,1000);
  $("storageLiveStatus").textContent="تحديث بيانات التخزين تلقائياً كل 15 ثانية؛ والعمليات المؤكدة تظهر فوراً.";
}
async function loadPersistentMonitoring(){
 try{
  const {data,error}=await supabase.rpc("get_lova_monitoring_status");
  if(error)throw error;
  const active=data?.job_active===true;
  $("monitorSchedulerState").textContent=active?"● تعمل على الخادم":"● الجدولة متوقفة";
  $("monitorSchedulerState").style.color=active?"#486333":"#994d2d";
  $("monitorSchedule").textContent=data?.schedule||"غير متاحة";
  $("monitorRunsOk").textContent=fmt(data?.successful_runs_24h||0);
  $("monitorRunsFailed").textContent=fmt(data?.failed_runs_24h||0);
  $("monitorScheduledLast").textContent=data?.last_run_at?new Date(data.last_run_at).toLocaleString("ar"):"لم يسجل تشغيل بعد";
  $("monitorScheduledResult").textContent=data?.last_run_status||"لا توجد نتيجة";
  $("monitorSchedulerNote").className=active?"owner-good":"owner-warning";
  $("monitorSchedulerNote").textContent=active
   ?"المهمة مفعّلة في Supabase وتعمل مستقلة عن المتصفح. هذا يثبت تشغيل المجدول، ولا يضمن أن مزود الاستضافة لن يتعرض لانقطاع."
   :"مهمة المراقبة غير نشطة. يلزم تدخل إداري لفحص المجدول.";
  const rows=Array.isArray(data?.recent_checks)?data.recent_checks:[];
  const host=$("monitorPersistentChecks");host.replaceChildren();
  if(!rows.length){host.innerHTML='<div class="owner-empty">لا توجد نتائج محفوظة بعد.</div>';return;}
  rows.forEach(row=>{
   const card=document.createElement("article");card.className="monitor-check";
   const title=document.createElement("strong");title.textContent=row.check_name==="public_site_http"?"استجابة موقع LOVA":row.check_name==="database_projects_table"?"اتصال قاعدة البيانات":row.check_name;
   const detail=document.createElement("small");
   detail.textContent=(row.details||"لا توجد تفاصيل")+(row.http_status?" • HTTP "+row.http_status:"")+" • "+new Date(row.checked_at).toLocaleString("ar");
   const state=document.createElement("span");state.className="monitor-state "+(row.status==="healthy"||row.status==="recovered"?"ok":row.status==="pending"?"wait":"fail");
   state.textContent=row.status==="healthy"?"سليم":row.status==="recovered"?"تعافى":row.status==="pending"?"قيد التحقق":"حادث";
   card.append(title,detail,state);host.append(card);
  });
  const incidents=rows.filter(row=>row.status==="incident").length;
  $("monitorDiagnostic").textContent=incidents?fmt(incidents)+" حادث ظاهر في آخر النتائج":"لا توجد حوادث ظاهرة في آخر النتائج";
 }catch(error){
  $("monitorSchedulerState").textContent="تعذر قراءة حالة المراقبة";
  $("monitorSchedulerNote").className="owner-warning";
  $("monitorSchedulerNote").textContent="تعذر تحميل سجل الخادم: "+(error.message||"تحقق من اتصال المالك.");
 }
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
  probe("ImageKit — قراءة الاستخدام",MONITOR_BASE+"/api/v1/owner/imagekit-usage",(r,d)=>session?r.ok:r.status===401,session?{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY}:{})
 ]);
 try{
  const gh=await fetch("https://api.github.com/repos/lova66/lova/actions/runs?per_page=1",{headers:{"Accept":"application/vnd.github+json"},cache:"no-store"});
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
    setStatus("تم التحقق من صلاحية المالك. مؤشرات التخزين الفعلية محسوبة من ملفات Supabase Storage، وحصص LOVA معروضة منفصلة.");
    await loadUsers();await loadStorageSettings();startStoragePolling();
  }catch(error){setStatus("تعذر تحميل لوحة المالك: "+(error.message||"خطأ اتصال"),true);}
  finally{$("refresh").disabled=false;}
}
$("refresh").addEventListener("click",loadDashboard);
$("runMonitoring").addEventListener("click",runPlatformMonitoring);
$("userSearch").addEventListener("input",renderUsers);
$("saveStorageSettings").addEventListener("click",saveStorageSettings);
$("signout").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)setStatus("تعذر تسجيل الخروج: "+error.message,true);else location.href="./account.html";});
loadDashboard();
