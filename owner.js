import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBs";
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
  const {data:enrolled,error:enrollError}=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"LOVA Owner Console"});
  if(enrollError)throw enrollError;
  const factor=enrolled;
  $("mfaQr").src=factor.totp.qr_code;
  $("mfaSecret").textContent=factor.totp.secret;
  $("mfaQrWrap").hidden=false;
  pendingFactorId=unverified.id;
  setMfaMessage("إعداد أول عامل تحقق للمالك. امسح رمز QR ثم أدخل الرمز المكوّن من 6 أرقام.");
  return false;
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
    if(response.status===403 && data.error==="mfa_required"){$("ownerStatus").textContent="يتطلب الخادم إكمال التحقق بخطوتين قبل عرض بيانات المالك.";return;}
    if(response.status===403 || data.error==="owner_only"){$("ownerStatus").textContent="تم رفض الوصول: هذا الحساب ليس ضمن قائمة مالكي LOVA.";return;}
    if(response.status===401){$("ownerStatus").textContent="انتهت الجلسة. سجّل الدخول مجدداً من صفحة الحساب.";return;}
    if(!response.ok) throw new Error(data.error||"تعذر تحميل مؤشرات المنصة.");
    $("users").textContent=fmt(data.registered_users);
    $("newUsers").textContent=fmt(data.new_users_30d);
    $("activeUsers").textContent=fmt(data.active_users_30d);
    $("projects").textContent=fmt(data.cloud_projects);
    $("storageAccounts").textContent=fmt(data.storage_accounts);
    $("sessions").textContent=fmt(data.runtime_sessions);
    const plans=$("plans");plans.replaceChildren();
    const entries=Object.entries(data.accounts_by_plan||{});
    if(!entries.length){const el=document.createElement("span");el.className="owner-plan";el.textContent="لا توجد حسابات خطة مسجلة";plans.append(el);}
    for(const [name,count] of entries){const el=document.createElement("span");el.className="owner-plan";el.textContent=name+" : "+fmt(count);plans.append(el);}
    $("storageUsage").textContent="إجمالي استخدام التخزين المسجل: "+bytes(data.storage_used_bytes)+" • حجوزات الرفع: "+bytes(data.storage_reserved_bytes);
    $("databaseUsage").textContent="حجم قاعدة البيانات: "+bytes(data.database_bytes);
    $("generated").textContent="آخر تحديث: "+new Date(data.generated_at).toLocaleString("ar");
    $("dashboard").hidden=false;
    $("ownerStatus").textContent="تم التحقق من صلاحية المالك والتحقق بخطوتين. هذه أرقام مباشرة من قاعدة البيانات وليست تقديرات.";
  }catch(error){$("ownerStatus").textContent="تعذر تحميل لوحة المالك: "+(error.message||"خطأ اتصال");}
  finally{$("refresh").disabled=false;}
}
$("mfaForm").addEventListener("submit",verifyMfaCode);
$("refresh").addEventListener("click",loadDashboard);
$("signout").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)$("ownerStatus").textContent="تعذر تسجيل الخروج: "+error.message;else location.href="./account.html";});
loadDashboard();
