import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const API = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $ = id => document.getElementById(id);
const fmt = n => new Intl.NumberFormat("ar").format(Number(n||0));
const bytes = n => { n=Number(n||0); if(n<1024*1024)return fmt((n/1024).toFixed(0))+" كيلوبايت"; if(n<1024**3)return (n/1024**2).toFixed(1)+" ميغابايت"; return (n/1024**3).toFixed(2)+" غيغابايت"; };

async function loadDashboard(){
  $("refresh").disabled=true;
  $("ownerStatus").textContent="جارٍ التحقق من الجلسة وصلاحية المالك…";
  try{
    const {data:{session},error}=await supabase.auth.getSession();
    if(error) throw error;
    if(!session){$("ownerStatus").textContent="لا توجد جلسة دخول. سجّل الدخول من صفحة الحساب أولاً ثم افتح لوحة المالك.";return;}
    const response=await fetch(API+"/api/v1/owner/dashboard",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
    const data=await response.json();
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
    $("ownerStatus").textContent="تم التحقق من صلاحية المالك. هذه أرقام مباشرة من قاعدة البيانات وليست تقديرات.";
  }catch(error){$("ownerStatus").textContent="تعذر تحميل لوحة المالك: "+(error.message||"خطأ اتصال");}
  finally{$("refresh").disabled=false;}
}
$("refresh").addEventListener("click",loadDashboard);
$("signout").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)$("ownerStatus").textContent="تعذر تسجيل الخروج: "+error.message;else location.href="./account.html";});
loadDashboard();
