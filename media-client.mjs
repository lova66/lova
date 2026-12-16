import { createClient } from "./vendor/supabase.js";
const API="https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const SUPABASE_URL="https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY="sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const authClient=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
async function request(path,session,body){
 const response=await fetch(API+path,{method:"POST",headers:{Authorization:"Bearer "+session.access_token,apikey:SUPABASE_KEY,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(body||{}),cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"تعذر تنفيذ طلب الوسائط ("+response.status+")");
 return data;
}
export async function uploadMedia(file,session){
 if(!(file instanceof File)||!file.size)throw new Error("الملف فارغ أو غير صالح.");
 if(file.size>50*1024*1024)throw new Error("الحد الأقصى للملف الواحد 50 ميغابايت.");
 const auth=await request("/api/v1/media/auth",session,{});
 const folder="/lova/"+session.user.id;
 const form=new FormData();
 form.append("file",file);form.append("fileName",file.name);form.append("publicKey",auth.publicKey);
 form.append("token",auth.token);form.append("expire",String(auth.expire));form.append("signature",auth.signature);
 form.append("folder",folder);form.append("useUniqueFileName","true");
 const response=await fetch("https://upload.imagekit.io/api/v1/files/upload",{method:"POST",body:form,cache:"no-store"});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.message||data.help||"فشل رفع الملف إلى ImageKit.");
 if(!data.fileId||!data.filePath||!data.url)throw new Error("استجابة ImageKit لا تحتوي بيانات الملف المطلوبة.");
 return {fileId:data.fileId,filePath:data.filePath,url:data.url,name:data.name||file.name,size:Number(data.size)||file.size,mimeType:data.mimeType||file.type||"application/octet-stream",createdAt:data.createdAt||new Date().toISOString()};
}
export async function deleteMedia(asset){
 const {data:{session},error}=await authClient.auth.getSession();if(error)throw error;if(!session)throw new Error("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
 return request("/api/v1/media/delete",session,{fileId:asset.fileId,filePath:asset.filePath});
}
