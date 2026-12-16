import { createClient } from "./vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const API = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
const fmt = n => new Intl.NumberFormat("ar").format(Number(n||0));
const bytes = n => { n=Number(n||0); if(n<1024*1024)return fmt((n/1024).toFixed(0))+" كيلوبايت"; if(n<1024**3)return (n/1024**2).toFixed(1)+" ميغابايت"; return (n/1024**3).toFixed(2)+" غيغابايت"; };
let pendingFactorId = "";

function setMfaMessage(message){$("mfaMessage").textContent=message;}
function showMfa(){ $("mfaPanel").hidden=false; $("dashboard").hidden=true; }
async function verifyMfaCode(event){
  event.preventDefault();
  const code=$("mfaCode").value.trim();
  if(!/^\d{6}$/.test(code)||!pendingFactorId){setMfaMessage("أدخل رمزاً صحيحاً من 6 أرقام.");return;}
  $("mfaVerify").disabled=true;
  try{
    const {data:challenge,error:challengeError}=await supabase.auth.mfa.challenge({factorId:pendingFactorId});
    if(challengeError)throw challengeError;
    const {error}=await supabase.auth.mfa.verify({factorId:pendingFactorId,challengeId:challenge.id,code});
    if(error)throw error;
    $("mfaPanel").hidden=true;
    await loadDashboard();
  }catch(error){setMfaMessage("تعذر التحقق من الرمز: "+(error.message||"تحقق من الوقت والرمز."));}
  finally{$("mfaVerify").disabled=false;}
}
async function requireOwnerMfa(){
  const {data:{session},error}=await supabase.auth.getSession();
  if(error)throw error;
  if(!session){$("ownerStatus").textContent="لا توجد جلسة دخول. سجّل الدخول من صفحة الحساب أولاً ثم افتح لوحة المالك.";return false;}
  const ownerCheck=await fetch(API+"/api/v1/owner/mfa-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
  const ownerCheckData=await ownerCheck.json();
  if(ownerCheck.status===403&&ownerCheckData.error==="owner_only"){$("ownerStatus").textContent="تم رفض الوصول: هذا الحساب ليس ضمن قائمة مالكي LOVA.";return false;}
  if(ownerCheck.status===401){$("ownerStatus").textContent="انتهت الجلسة. سجّل الدخول مجدداً من صفحة الحساب.";return false;}
  if(!ownerCheck.ok)throw new Error(ownerCheckData.error||"تعذر التحقق من صلاحية المالك.");
  if(ownerCheckData.mfa_required!==true)return true;
  const {data:assurance,error:assuranceError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if(assuranceError)throw assuranceError;
  if(assurance.currentLevel==="aal2")return true;
  showMfa();
  const {data:factorData,error:factorError}=await supabase.auth.mfa.listFactors();
  if(factorError)throw factorError;
  const verified=(factorData.totp||[]).find(f=>f.status==="verified");
  if(verified){
    pendingFactorId=verified.id;
    setMfaMessage("أدخل الرمز الحالي من تطبيق المصادقة لإكمال دخول المالك.");
    $("mfaQrWrap").hidden=true;
    return false;
  }
  const unverified=(factorData.all||[]).find(f=>f.factor_type==="totp"&&f.status!=="verified");
  if(unverified){
    const {error:removeError}=await supabase.auth.mfa.unenroll({factorId:unverified.id});
    if(removeError)throw removeError;
  }
  const {data:factor,error:enrollError}=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"LOVA Owner Console"});
  if(enrollError)throw enrollError;
  pendingFactorId=factor.id;
  $("mfaQr").src=factor.totp.qr_code;
  $("mfaSecret").textContent=factor.totp.secret;
  $("mfaQrWrap").hidden=false;
  setMfaMessage("إعداد أول عامل تحقق للمالك. امسح رمز QR ثم أدخل الرمز المكوّن من 6 أرقام.");
  return false;
}
function renderPlans(data){
  const host=$("plansList");
  host.replaceChildren();
  const entries=Object.entries(data.accounts_by_plan||{});
  const total=entries.reduce((sum,[,count])=>sum+Number(count||0),0);
  $("planTotal").textContent=fmt(total);
  if(!entries.length){
    const empty=document.createElement("p");empty.className="owner-plan-empty";empty.textContent="لا توجد حسابات خطة مسجلة حالياً.";host.append(empty);return;
  }
  for(const [name,count] of entries){
    const value=Number(count||0);
    const row=document.createElement("div");row.className="owner-plan-row";
    const head=document.createElement("div");head.className="owner-plan-row-head";
    const label=document.createElement("span");label.textContent=name;
    const amount=document.createElement("strong");amount.textContent=fmt(value);
    const track=document.createElement("div");track.className="owner-plan-track";
    const fill=document.createElement("span");fill.style.width=(total?Math.max(0,Math.min(100,value/total*100)):0)+"%";
    track.append(fill);head.append(label,amount);row.append(head,track);host.append(row);
  }
}
function renderStorage(data){
  const used=Math.max(0,Number(data.storage_used_bytes||0));
  const reserved=Math.max(0,Number(data.storage_reserved_bytes||0));
  const backupReserved=Math.max(0,Number(data.storage_backup_reserved_bytes||0));
  const capacity=Number(data.storage_capacity_bytes);
  const capacityKnown=Number.isFinite(capacity)&&capacity>0;
  const usedPct=capacityKnown?Math.min(100,used/capacity*100):0;
  const reservedPct=capacityKnown?Math.min(100-usedPct,reserved/capacity*100):0;
  $("storageBarUsed").style.width=usedPct+"%";
  $("storageBarReserved").style.width=reservedPct+"%";
  $("storageUsage").textContent="مستخدم: "+bytes(used)+" • محجوز للرفع: "+bytes(reserved)+" • محجوز للنسخ الاحتياطي: "+bytes(backupReserved)+(capacityKnown?" • السعة المعتمدة: "+bytes(capacity)+" • المتاح: "+bytes(data.storage_available_bytes):" • السعة الإجمالية غير مهيأة في إعدادات المنصة");
}
async function loadDashboard(){
  $("refresh").disabled=true;
  $("ownerStatus").textContent="جارٍ التحقق من الجلسة وعامل المصادقة وصلاحية المالك…";
  try{
    const ready=await requireOwnerMfa();
    if(!ready){$("ownerStatus").textContent="التحقق بخطوتين مطلوب قبل فتح لوحة المالك.";return;}
    const {data:{session},error}=await supabase.auth.getSession();
    if(error)throw error;
    const response=await fetch(API+"/api/v1/owner/dashboard",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    const data=await response.json();
    if(response.status===403&&data.error==="mfa_required"){$("ownerStatus").textContent="يتطلب الخادم إكمال التحقق بخطوتين قبل عرض بيانات المالك.";return;}
    if(response.status===403||data.error==="owner_only"){$("ownerStatus").textContent="تم رفض الوصول: هذا الحساب ليس ضمن قائمة مالكي LOVA.";return;}
    if(response.status===401){$("ownerStatus").textContent="انتهت الجلسة. سجّل الدخول مجدداً من صفحة الحساب.";return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل مؤشرات المنصة.");
    $("users").textContent=fmt(data.registered_users);
    $("newUsers").textContent=fmt(data.new_users_30d);
    $("activeUsers").textContent=fmt(data.active_users_30d);
    $("projects").textContent=fmt(data.cloud_projects);
    $("storageAccounts").textContent=fmt(data.storage_accounts);
    $("sessions").textContent=fmt(data.runtime_sessions);
    renderPlans(data);
    renderStorage(data);
    $("databaseUsage").textContent=bytes(data.database_bytes);
    $("generated").textContent="آخر تحديث: "+new Date(data.generated_at).toLocaleString("ar");
    $("dashboard").hidden=false;
    $("ownerStatus").textContent="تم التحقق من صلاحية المالك وعامل المصادقة. المؤشرات المعروضة مستمدة من قاعدة البيانات وليست تقديرات.";
  }catch(error){$("ownerStatus").textContent="تعذر تحميل لوحة المالك: "+(error.message||"خطأ اتصال");}
  finally{$("refresh").disabled=false;}
}
$("mfaForm").addEventListener("submit",verifyMfaCode);
$("refresh").addEventListener("click",loadDashboard);
$("signout").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)$("ownerStatus").textContent="تعذر تسجيل الخروج: "+error.message;else location.href="./account.html";});
loadDashboard();
