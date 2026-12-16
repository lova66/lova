import { createClient } from "../vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const API = SUPABASE_URL + "/functions/v1/lova-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
const state = {data:null,events:[],diagnostics:[],busy:false,paused:false,timer:null,toastTimer:null};
const labels = {healthy:"سليم",incident:"حادث",recovered:"تم التعافي",pending:"قيد المعالجة",succeeded:"ناجح",failed:"فاشل"};
const fmt = value => new Intl.NumberFormat("ar").format(Number(value||0));
const date = value => {if(!value)return "غير متاح";const d=new Date(value);return Number.isNaN(d.getTime())?"غير متاح":d.toLocaleString("ar");};
function toast(text){const node=$("toast");node.textContent=text;node.classList.remove("hidden");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>node.classList.add("hidden"),3200);}
function setBanner(title,body,kind="ok"){const b=$("banner");b.innerHTML="";const icon=document.createElement("span");icon.className="symbol";icon.textContent=kind==="bad"?"⚠":"◉";const box=document.createElement("div");const strong=document.createElement("b");strong.textContent=title;const br=document.createElement("br");box.append(strong,br,document.createTextNode(body));b.append(icon,box);}
function setProbe(id,ok,text){$(id).textContent=ok?"سليم":"فشل";$(id).style.color=ok?"var(--green)":"var(--red)";const t=$(id.replace("Probe","Time"));if(t)t.textContent=text;}
function statusClass(status){return ["healthy","recovered","succeeded","ok"].includes(String(status).toLowerCase())?"ok":["incident","failed","error"].includes(String(status).toLowerCase())?"bad":"wait";}
function statusLabel(status){return labels[status]||status||"غير معروف";}
function makeStatus(status){const span=document.createElement("span");span.className="state "+statusClass(status);span.textContent=statusLabel(status);return span;}
async function ownerSession(){
 const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
 if(!session){$("app").classList.add("hidden");$("login").classList.remove("hidden");return null;}
 const response=await fetch(API+"/api/v1/owner/access-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
 const result=await response.json().catch(()=>({}));
 if(response.status===403||!response.ok)throw new Error(result.error==="owner_only"?"هذا الحساب غير مخوّل لدخول برج المراقبة.":(result.error||"تعذر التحقق من صلاحية المالك."));
 $("app").classList.remove("hidden");$("login").classList.add("hidden");return session;
}
function renderChart(rows){
 const host=$("activityChart");host.replaceChildren();const sample=(rows||[]).slice(0,12).reverse();
 if(!sample.length){host.textContent="لا توجد بيانات كافية للرسم.";return;}
 const max=Math.max(1,...sample.map(x=>Number(x.http_status)||0),...sample.map(x=>x.status==="healthy"||x.status==="recovered"?1:0));
 for(const item of sample){const col=document.createElement("div");col.className="bar-col";const bar=document.createElement("div");bar.className="bar"+(statusClass(item.status)==="bad"?" fail":"");const n=(item.status==="healthy"||item.status==="recovered")?Math.max(14,100/max):Math.max(8,Number(item.http_status)||12);bar.style.height=Math.min(100,n)+"%";bar.title=(item.check_name||"فحص")+" · "+statusLabel(item.status);const label=document.createElement("span");label.className="bar-label";label.textContent=new Date(item.checked_at).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"});col.append(bar,label);host.append(col);}
}
function renderTable(rows,target,compact=false){
 const host=$(target);host.replaceChildren();if(!rows.length){const tr=document.createElement("tr");const td=document.createElement("td");td.colSpan=compact?4:5;td.className="empty";td.textContent="لا توجد سجلات مطابقة.";tr.append(td);host.append(tr);return;}
 for(const item of rows){const tr=document.createElement("tr");const cells=[item.check_name||"فحص",statusLabel(item.status),compact?String(item.http_status??"—"):[item.details||"—"].join(""),compact?date(item.checked_at):String(item.http_status??"—"),compact?null:date(item.checked_at)].filter(x=>x!==null);for(const value of cells){const td=document.createElement("td");td.textContent=value;tr.append(td);}const statusCell=tr.children[1];statusCell.replaceChildren();const badge=document.createElement("span");badge.className="badge"+(statusClass(item.status)==="bad"?" fail":statusClass(item.status)==="wait"?" pending":"");badge.textContent=statusLabel(item.status);statusCell.append(badge);host.append(tr);}
}
function filteredEvents(){const q=$("eventSearch").value.trim().toLocaleLowerCase();const f=$("eventFilter").value;return state.events.filter(x=>(f==="all"||x.status===f)&&(!q||[x.check_name,x.details,x.status,x.request_id].some(v=>String(v||"").toLocaleLowerCase().includes(q))));}
function renderEvents(){const rows=filteredEvents();$("eventCount").textContent=fmt(rows.length)+" حدث";renderTable(rows,"eventsTable",false);}
function renderData(data){
 state.data=data;state.events=Array.isArray(data.recent_checks)?data.recent_checks:[];
 $("jobActive").textContent=data.job_active?"نشطة":"متوقفة";$("jobActive").style.color=data.job_active?"var(--green)":"var(--red)";
 $("schedule").textContent="الجدولة: "+(data.schedule||"غير معروفة");$("lastStatus").textContent=statusLabel(data.last_run_status||"—");$("lastRun").textContent=date(data.last_run_at);
 $("successCount").textContent=fmt(data.successful_runs_24h);$("failCount").textContent=fmt(data.failed_runs_24h);
 $("lastUpdated").textContent=new Date().toLocaleString("ar");$("liveText").textContent=data.job_active?"بيانات المراقبة متاحة":"المهمة متوقفة";
 $("nextUpdate").textContent=state.paused?"التحديث التلقائي متوقف":"تحديث تلقائي كل 60 ثانية";
 setBanner(data.job_active?"المجدول الخلفي متاح":"المجدول الخلفي متوقف", "آخر تشغيل: "+date(data.last_run_at)+" • النتائج من سجل Supabase.",data.job_active?"ok":"bad");
 renderChart(state.events);renderTable(state.events.slice(0,6),"recentTable",true);renderEvents();
}
async function refresh(){
 if(state.busy)return;state.busy=true;$("refreshBtn").disabled=true;
 try{const session=await ownerSession();if(!session)return;const {data,error}=await supabase.rpc("get_lova_monitoring_status");if(error)throw error;if(!data||typeof data!=="object")throw new Error("استجابة المراقبة غير صالحة.");renderData(data);toast("تم تحديث بيانات المراقبة.");}
 catch(error){$("liveText").textContent="تعذر الاتصال";setBanner("تعذر تحديث المراقبة",error.message||"حدث خطأ غير معروف.","bad");toast(error.message||"فشل التحديث.");}
 finally{state.busy=false;$("refreshBtn").disabled=false;}
}
async function timedProbe(name,url,headers={}){
 const started=performance.now();try{const response=await fetch(url,{method:"GET",headers,cache:"no-store",signal:AbortSignal.timeout(9000)});return {name,ok:response.ok,status:response.status,ms:Math.round(performance.now()-started),detail:"HTTP "+response.status};}
 catch(error){return {name,ok:false,status:0,ms:Math.round(performance.now()-started),detail:error.name==="TimeoutError"?"انتهت مهلة الاتصال":error.message||"تعذر الاتصال"};}
}
async function diagnostics(){
 $("runDiagnostics").disabled=true;$("runDiagnostics2").disabled=true;$("diagTimestamp").textContent="جارٍ الفحص...";
 try{
  const session=await ownerSession();if(!session)return;
  const siteUrl=new URL("../",location.href).href;
  const [site,api,owner,db]=await Promise.all([
   timedProbe("واجهة LOVA",siteUrl),
   timedProbe("خدمة API",API+"/health/ready"),
   (async()=>{const t=performance.now();try{const r=await fetch(API+"/api/v1/owner/access-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store",signal:AbortSignal.timeout(9000)});return {name:"جلسة المالك",ok:r.ok,status:r.status,ms:Math.round(performance.now()-t),detail:r.ok?"تم التحقق من صلاحية المالك":"HTTP "+r.status};}catch(e){return {name:"جلسة المالك",ok:false,status:0,ms:Math.round(performance.now()-t),detail:e.message};}})(),
   (async()=>{const t=performance.now();try{const {error}=await supabase.rpc("get_lova_monitoring_status");return {name:"قاعدة بيانات المراقبة",ok:!error,status:error?0:200,ms:Math.round(performance.now()-t),detail:error?error.message:"نجح استدعاء سجل المراقبة"};}catch(e){return {name:"قاعدة بيانات المراقبة",ok:false,status:0,ms:Math.round(performance.now()-t),detail:e.message};}})()
  ]);
  const results=[site,api,owner,db];state.diagnostics=results;const ids=["siteProbe","apiProbe","ownerProbe","dbProbe"];results.forEach((r,i)=>setProbe(ids[i],r.ok,r.detail+" · "+r.ms+"ms"));
  const host=$("healthList");host.replaceChildren();const detailHost=$("serviceDetails");detailHost.replaceChildren();
  for(const r of results){const row=document.createElement("div");row.className="health-row";const left=document.createElement("div");const name=document.createElement("div");name.className="health-name";name.textContent=r.name;const desc=document.createElement("div");desc.className="health-desc";desc.textContent=r.detail+" · "+r.ms+"ms";left.append(name,desc);row.append(left,makeStatus(r.ok?"healthy":"incident"));host.append(row);detailHost.append(row.cloneNode(true));}
  $("diagTimestamp").textContent="اكتمل: "+new Date().toLocaleString("ar");toast(results.every(r=>r.ok)?"كل اختبارات الاتصال نجحت من جهازك.":"اكتمل الفحص مع وجود نقاط تعذر الوصول.");
 }catch(error){$("diagTimestamp").textContent="فشل الفحص";toast(error.message||"تعذر إكمال الفحص.");}
 finally{$("runDiagnostics").disabled=false;$("runDiagnostics2").disabled=false;}
}
function exportFile(name,type,content){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function report(){return {generated_at:new Date().toISOString(),monitoring:state.data,connectivity_checks:state.diagnostics,scope:"Owner-only read-only monitoring. No project content or secrets included."};}
async function copyReport(){try{await navigator.clipboard.writeText(JSON.stringify(report(),null,2));toast("تم نسخ تقرير الحالة.");}catch{toast("تعذر النسخ. استخدم زر تنزيل JSON.");}}
function exportJson(){exportFile("lova-monitor-report.json","application/json;charset=utf-8",JSON.stringify(report(),null,2));toast("تم تجهيز تقرير JSON.");}
function exportEventsJson(){exportFile("lova-monitor-events.json","application/json;charset=utf-8",JSON.stringify({generated_at:new Date().toISOString(),events:filteredEvents()},null,2));toast("تم تنزيل أحداث المراقبة بصيغة JSON.");}\nfunction exportCsv(){const rows=filteredEvents();const quote=v=>'"'+String(v??"").replaceAll('"','""')+'"';const csv=["الفحص,الحالة,التفاصيل,HTTP,وقت الفحص",...rows.map(x=>[x.check_name,statusLabel(x.status),x.details,x.http_status,date(x.checked_at)].map(quote).join(","))].join("\r\n");exportFile("lova-monitor-events.csv","text/csv;charset=utf-8;","\uFEFF"+csv);toast("تم تنزيل سجل الأحداث بصيغة CSV.");}
function setAutoRefresh(paused){state.paused=paused;clearInterval(state.timer);state.timer=null;$("pauseBtn").textContent=paused?"استئناف التحديث التلقائي":"إيقاف التحديث التلقائي";$("nextUpdate").textContent=paused?"التحديث التلقائي متوقف":"تحديث تلقائي كل 60 ثانية";if(!paused)state.timer=setInterval(refresh,60000);toast(paused?"تم إيقاف التحديث التلقائي لهذه الصفحة.":"تم استئناف التحديث التلقائي.");}
function renderCells(){const host=$("cells");host.replaceChildren();for(let i=1;i<=6;i++){const card=document.createElement("article");card.className="cell";const top=document.createElement("div");top.className="cell-top";const title=document.createElement("strong");title.textContent="خلية التشغيل "+i;const badge=document.createElement("span");badge.className="badge pending";badge.textContent="غير منشأة";top.append(title,badge);const number=document.createElement("div");number.className="number";number.textContent="10,000";const unit=document.createElement("small");unit.className="muted";unit.textContent="هدف جلسات متزامنة — غير متحقق";const p=document.createElement("p");p.textContent="لا يوجد خادم فعلي أو موارد محجوزة لهذه الخلية حتى الآن.";const bar=document.createElement("div");bar.className="capacity-bar";bar.append(document.createElement("span"));card.append(top,number,unit,p,bar);host.append(card);}}
function renderReadiness(){const host=$("readiness");host.replaceChildren();for(const label of ["توفير موارد تشغيل فعلية لكل خلية","موازن أحمال وتوجيه صحي بين الخلايا","مشاركة جلسات آمنة ومخزن بيانات موحد","حدود معدل وعزل الأعطال ودوائر حماية","اختبار ضغط مستقل وإثبات سعة 10,000 لكل خلية","مراقبة خادمية وتنبيهات وتراجع آمن"]){const row=document.createElement("div");row.className="health-row";const name=document.createElement("span");name.className="health-name";name.textContent=label;row.append(name,makeStatus("pending"));host.append(row);}}
function setupNavigation(){document.querySelectorAll("[data-page]").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x===button));document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+button.dataset.page));$("crumb").textContent=button.textContent.trim();}));document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>document.querySelector('[data-page="'+b.dataset.goto+'"]').click()));}
$("refreshBtn").addEventListener("click",refresh);$("pauseBtn").addEventListener("click",()=>setAutoRefresh(!state.paused));$("runDiagnostics").addEventListener("click",diagnostics);$("runDiagnostics2").addEventListener("click",diagnostics);$("copyReport").addEventListener("click",copyReport);$("exportJson").addEventListener("click",exportJson);$("exportEvents").addEventListener("click",exportEventsJson);$("exportCsv").addEventListener("click",exportCsv);$("eventSearch").addEventListener("input",renderEvents);$("eventFilter").addEventListener("change",renderEvents);
$("logoutBtn").addEventListener("click",async()=>{clearInterval(state.timer);state.timer=null;const {error}=await supabase.auth.signOut();if(error)toast("تعذر تسجيل الخروج: "+error.message);else{state.paused=true;$("app").classList.add("hidden");$("login").classList.remove("hidden");toast("تم تسجيل الخروج.");}});\n$("goLogin").addEventListener("click",()=>location.href="../account.html?next="+encodeURIComponent("../monitor/"));
supabase.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){clearInterval(state.timer);state.timer=null;state.paused=true;$("app").classList.add("hidden");$("login").classList.remove("hidden");}});
setupNavigation();renderCells();renderReadiness();refresh().then(()=>{if(state.data&&!state.paused)state.timer=setInterval(refresh,60000);});
