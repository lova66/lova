import { createClient } from "./vendor/supabase.js";
const SUPABASE_URL="https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY="sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBs";
const API="https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const params=new URLSearchParams(location.search);
const fail=(message)=>{document.body.classList.remove("owner-preview-pending");document.body.innerHTML='<main style="max-width:620px;margin:12vh auto;padding:24px;font:16px system-ui;line-height:1.9;color:#292d24"><h1>معاينة المالك</h1><p>'+message+'</p><a href="./owner.html">العودة إلى لوحة المالك</a></main>';};
if(params.get("owner")!=="1"){
 document.body.classList.remove("owner-preview-pending");
}else{
 (async()=>{
  try{
   const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
   if(!session){const next=location.pathname+location.search;location.replace("./account.html?next="+encodeURIComponent(next));return;}
   const response=await fetch(API+"/api/v1/owner/mfa-check",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY},cache:"no-store"});
   const data=await response.json().catch(()=>({}));
   if(response.status===403&&data.error==="owner_only"){fail("هذا الحساب لا يملك صلاحية المالك.");return;}
   if(response.status===401){location.replace("./account.html?next="+encodeURIComponent(location.pathname+location.search));return;}
   if(!response.ok){fail("تعذر التحقق من صلاحية المالك. حاول من جديد عبر لوحة المالك.");return;}
   if(data.mfa_required===true){
    const {data:level,error:levelError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if(levelError||level.currentLevel!=="aal2"){location.replace("./owner.html");return;}
   }
   const prefs=(()=>{try{return JSON.parse(localStorage.getItem("lova.owner.workspace.settings")||"{}")}catch{return {}}})();
   if(!params.has("specialty")&&prefs.defaultSpecialty){params.set("specialty",prefs.defaultSpecialty);history.replaceState(null,"",location.pathname+"?"+params.toString());}
   document.body.classList.remove("owner-preview-pending");
   window.LOVA_OWNER_PREVIEW={authorized:true,settings:prefs,newProject:params.get("new")==="1"};
   document.getElementById("ownerModeBanner")?.removeAttribute("hidden");
  }catch(error){fail("تعذر التحقق من دخول المالك: "+(error.message||"خطأ اتصال"));}
 })();
}
