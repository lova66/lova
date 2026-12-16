import { createClient } from "./vendor/supabase.js";
const API="https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const SUPABASE_URL="https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY="sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const authClient=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
async function getSession(){
 const {data:{session},error}=await authClient.auth.getSession();
 if(error)throw error;
 if(!session)throw new Error("سجّل الدخول أولاً.");
 return session;
}
export async function getStorageProviderReport(){
 const session=await getSession();
 const response=await fetch(API+"/api/v1/storage/status",{headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY,Accept:"application/json"},cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"تعذر جلب تقرير التخزين.");
 return data;
}
// New cloud uploads stay disabled until Tigris or Yeap passes a real authenticated test.
// This prevents silently sending new user files to the removed ImageKit provider.
export async function uploadMedia(){
 throw new Error("الحفظ السحابي متوقف مؤقتاً: لم ينجح بعد اختبار اتصال Tigris أو Yeap. بقيت النسخة المحلية محفوظة.");
}
// Legacy ImageKit references are intentionally not deleted. A migration is required before
// removing their read/delete path, otherwise existing cloud projects could become inaccessible.
export async function deleteMedia(){
 throw new Error("لم يُحذف الملف القديم لحماية مشاريعك. يلزم ترحيله إلى مخزن جديد أولاً.");
}
