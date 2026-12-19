const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ASSET_THRESHOLD=64*1024;
const ASSET_TAG="__lova_cloud_asset__";

function isDataUrl(value){return typeof value==="string"&&/^data:[^,]*,/i.test(value)}
function isAssetMarker(value){return !!value&&typeof value==="object"&&value[ASSET_TAG]===true&&typeof value.key==="string"}
function assertAssetOwner(marker,userId){
  const prefix="tenant/lova/user/"+userId+"/";
  if(!userId||!marker.key.startsWith(prefix)||marker.key.includes(".."))
    throw new Error("مرجع ملف المشروع لا يطابق ملكية الحساب؛ أُلغي الوصول حمايةً للبيانات.");
  return marker;
}
function bytesToHex(buffer){return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,"0")).join("")}
async function hashBlob(blob){
  if(!globalThis.crypto?.subtle)return null;
  return bytesToHex(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()));
}
async function dataUrlBlob(value){
  const response=await fetch(value);
  if(!response.ok)throw new Error("تعذر قراءة أحد الملفات المرفقة بالمشروع.");
  return response.blob();
}
function extensionFor(type){
  const map={"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif","image/svg+xml":"svg","model/gltf-binary":"glb","model/gltf+json":"gltf","application/pdf":"pdf","application/octet-stream":"bin"};
  return map[type]||"bin";
}
function blobToDataUrl(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result||""));
    reader.onerror=()=>reject(reader.error||new Error("تعذر استعادة ملف من التخزين السحابي."));
    reader.readAsDataURL(blob);
  });
}
async function uploadAsset({supabase,remoteId,userId,blob,name,contentType}){
  const {data:reservationData,error:reservationError}=await supabase.rpc("begin_lova_project_upload",{
    p_project_id:remoteId,p_name:name,p_size:blob.size,p_content_type:contentType
  });
  if(reservationError)throw reservationError;
  const reservation=Array.isArray(reservationData)?reservationData[0]:reservationData;
  if(!reservation?.out_object_id||!reservation?.out_storage_key)throw new Error("لم ينشئ الخادم حجزاً صالحاً للملف.");
  const expectedPrefix="tenant/lova/user/"+userId+"/";
  if(!userId||!reservation.out_storage_key.startsWith(expectedPrefix)||reservation.out_storage_key.includes("..")){
    await supabase.rpc("cancel_lova_project_upload",{p_object_id:reservation.out_object_id}).catch(()=>{});
    throw new Error("مسار الملف المحجوز لا يطابق ملكية الحساب؛ أُلغي الرفع حمايةً للبيانات.");
  }
  try{
    const {error:uploadError}=await supabase.storage.from("lova-cloud").upload(reservation.out_storage_key,blob,{contentType,upsert:false});
    if(uploadError)throw uploadError;
    const {data:completion,error:completionError}=await supabase.rpc("complete_upload",{p_object_id:reservation.out_object_id,p_checksum:null});
    if(completionError)throw completionError;
    if(completion?.ok===false)throw new Error(completion.error||"لم يعتمد الخادم الملف بعد رفعه.");
    return {[ASSET_TAG]:true,key:reservation.out_storage_key,contentType,size:blob.size,name};
  }catch(error){
    await supabase.rpc("cancel_lova_project_upload",{p_object_id:reservation.out_object_id}).catch(()=>{});
    throw error;
  }
}
async function externalizeAssets(value,context,path="project"){
  if(typeof value==="string"&&isDataUrl(value)){
    const blob=await dataUrlBlob(value);
    if(blob.size<=ASSET_THRESHOLD)return value;
    const hash=await hashBlob(blob);
    if(hash&&context.cache[hash])return assertAssetOwner(context.cache[hash],context.userId);
    const type=blob.type||"application/octet-stream";
    const name="lova-"+(hash?hash.slice(0,16):String(++context.sequence))+"."+extensionFor(type);
    const marker=await uploadAsset({supabase:context.supabase,remoteId:context.remoteId,userId:context.userId,blob,name,contentType:type});
    if(hash)context.cache[hash]=marker;
    context.uploaded++;
    context.onProgress("رفع ملفات المشروع: "+context.uploaded+" ملف…");
    return marker;
  }
  if(Array.isArray(value)){
    const result=[];
    for(let i=0;i<value.length;i++)result.push(await externalizeAssets(value[i],context,path+"["+i+"]"));
    return result;
  }
  if(value&&typeof value==="object"){
    if(isAssetMarker(value)){
      return assertAssetOwner(value,context.userId);
    }
    const result={};
    for(const [key,item] of Object.entries(value))result[key]=await externalizeAssets(item,context,path+"."+key);
    return result;
  }
  return value;
}
async function restoreAssets(value,supabase,userId){
  if(isAssetMarker(value)){
    assertAssetOwner(value,userId);
    const {data,error}=await supabase.storage.from("lova-cloud").download(value.key);
    if(error)throw new Error("تعذر تنزيل ملف محفوظ في السحابة: "+error.message);
    return await blobToDataUrl(data);
  }
  if(Array.isArray(value)){
    const result=[];
    for(const item of value)result.push(await restoreAssets(item,supabase,userId));
    return result;
  }
  if(value&&typeof value==="object"){
    const result={};
    for(const [key,item] of Object.entries(value)){
      result[key]=key==="cloudAssetCache"?item:await restoreAssets(item,supabase,userId);
    }
    return result;
  }
  return value;
}
function specialtySlug(value,map){
  if(!value)return null;
  if(map.has(value))return map.get(value);
  return Array.from(map.values()).includes(value)?value:null;
}
function specialtyName(slug,map){
  for(const [name,value] of map.entries())if(value===slug)return name;
  return slug||"غير محدد";
}
async function pullLegacyProject(remote,localId,supabase,map){
  const state=remote.workspace_state||{};
  const project={
    id:localId||state.local_project_id||remote.id,
    remoteId:remote.id,
    name:remote.name||"مشروع دون اسم",
    specialty:specialtyName(remote.specialization_slug,map),
    description:remote.description||"",
    notes:state.notes||"",
    createdAt:remote.created_at,
    updatedAt:remote.updated_at,
    remoteSyncedAt:remote.updated_at,
    remoteSyncedLocalUpdatedAt:remote.updated_at,
    remoteDrawingKey:state.drawing_storage_key||null,
    drawing:null
  };
  if(state.drawing_storage_key){
    const {data,error}=await supabase.storage.from("lova-cloud").download(state.drawing_storage_key);
    if(error)throw new Error("تعذر استعادة لوحة المشروع القديمة: "+error.message);
    project.drawing=await blobToDataUrl(data);
  }
  return project;
}
async function pullProject(remote,local,supabase,map,userId){
  const state=remote.workspace_state||{};
  let project;
  if(state.version===2&&state.project&&typeof state.project==="object"){
    project=await restoreAssets(state.project,supabase,userId);
    project.id=local?.id||project.id||state.local_project_id||remote.id;
    project.remoteDrawingKey=project.remoteDrawingKey||null;
  }else{
    project=await pullLegacyProject(remote,local?.id,supabase,map);
    if(local){
      if(!project.notes)project.notes=local.notes||"";
      if(!project.drawing&&local.drawing)project.drawing=local.drawing;
      for(const [key,value] of Object.entries(local))if(project[key]===undefined)project[key]=value;
    }
  }
  project.remoteId=remote.id;
  project.remoteSyncedAt=remote.updated_at;
  project.remoteSyncedLocalUpdatedAt=project.updatedAt||null;
  project.name=remote.name||project.name||"مشروع دون اسم";
  project.specialty=project.specialty||specialtyName(remote.specialization_slug,map);
  project.description=project.description??remote.description??"";
  project.createdAt=project.createdAt||remote.created_at;
  project.updatedAt=project.updatedAt||remote.updated_at;
  return project;
}
async function pushProject(local,remote,userId,supabase,storage,map,onProgress){
  const remoteId=local.remoteId||(UUID.test(local.id)?local.id:crypto.randomUUID());
  if(!remote){
    const initial={
      id:remoteId,user_id:userId,specialization_slug:specialtySlug(local.specialty,map),
      name:String(local.name||"مشروع دون اسم").slice(0,120),
      description:String(local.description||"").slice(0,12000),
      creation_mode:"professional",status:"active",
      workspace_state:{version:2,pending:true,local_project_id:String(local.id)},
      created_at:local.createdAt||new Date().toISOString(),
      updated_at:local.updatedAt||new Date().toISOString()
    };
    const {error}=await supabase.from("lova_projects").insert(initial);
    if(error)throw error;
  }
  const localCopy=JSON.parse(JSON.stringify({...local,remoteId}));
  const cache=localCopy.cloudAssetCache&&typeof localCopy.cloudAssetCache==="object"?localCopy.cloudAssetCache:{};
  const context={supabase,remoteId,userId,cache,uploaded:0,sequence:0,onProgress};
  const cloudProject=await externalizeAssets(localCopy,context);
  cloudProject.cloudAssetCache=cache;
  const payload={
    name:String(local.name||"مشروع دون اسم").slice(0,120),
    description:String(local.description||"").slice(0,12000),
    specialization_slug:specialtySlug(local.specialty,map),
    workspace_state:{version:2,project:cloudProject,local_project_id:String(local.id)},
    updated_at:new Date().toISOString()
  };
  const {data,error}=await supabase.from("lova_projects").update(payload).eq("id",remoteId).eq("user_id",userId).select("updated_at").single();
  if(error)throw error;
  const saved={...local,remoteId,cloudAssetCache:cache,remoteSyncedAt:data.updated_at,remoteSyncedLocalUpdatedAt:local.updatedAt||null};
  await storage.saveProject(saved);
  return saved;
}
export async function syncProjectsBidirectional({supabase,storage,userId,specialtySlugs,maxProjects=2,onProgress=()=>{}}){
  if(!userId)throw new Error("يجب تسجيل الدخول قبل المزامنة.");
  const {data:remoteRows,error:remoteError}=await supabase.from("lova_projects")
    .select("id,specialization_slug,name,description,workspace_state,created_at,updated_at,status")
    .eq("user_id",userId).neq("status","deleted").order("updated_at",{ascending:false});
  if(remoteError)throw remoteError;
  const localRows=await storage.getProjects();
  const remoteById=new Map((remoteRows||[]).map(row=>[row.id,row]));
  const projectLimit=Number.isFinite(Number(maxProjects))?Math.max(0,Number(maxProjects)):2;
  let cloudProjectCount=(remoteRows||[]).filter(row=>row.status!=="deleted").length;
  const matchedRemote=new Set(),summary={uploaded:0,downloaded:0,unchanged:0,conflicts:0,skipped:0,failed:0};
  for(let index=0;index<localRows.length;index++){
    const local=localRows[index];
    const remoteId=local.remoteId||(UUID.test(local.id)?local.id:null);
    const remote=remoteId?remoteById.get(remoteId):null;
    if(remote)matchedRemote.add(remote.id);
    try{
      if(!remote){
        if(cloudProjectCount>=projectLimit){summary.skipped++;onProgress("تم إيقاف رفع مشروع جديد لأن حد الخطة السحابية ("+projectLimit+") قد اكتمل.");continue;}
        onProgress("رفع المشروع "+(index+1)+" من "+localRows.length+"…");
        const saved=await pushProject(local,null,userId,supabase,storage,specialtySlugs,onProgress);
        matchedRemote.add(saved.remoteId);summary.uploaded++;cloudProjectCount++;continue;
      }
      const state=remote.workspace_state||{};
      if(state.pending===true||(state.version===2&&!state.project)){
        local.remoteId=remote.id;
        onProgress("استكمال مزامنة مشروع توقفت سابقاً…");
        await pushProject(local,remote,userId,supabase,storage,specialtySlugs,onProgress);
        summary.uploaded++;continue;
      }
      if(state.version!==2&&!local.remoteSyncedAt){
        if(!local.notes&&state.notes)local.notes=state.notes;
        if(!local.drawing&&state.drawing_storage_key){
          const {data,error}=await supabase.storage.from("lova-cloud").download(state.drawing_storage_key);
          if(error)throw new Error("تعذر استعادة لوحة المشروع القديمة: "+error.message);
          local.drawing=await blobToDataUrl(data);
        }
        local.remoteId=remote.id;
        onProgress("ترقية نسخة المشروع القديمة إلى مزامنة كاملة…");
        await pushProject(local,remote,userId,supabase,storage,specialtySlugs,onProgress);
        summary.uploaded++;continue;
      }
      if(!local.remoteSyncedAt||!local.remoteSyncedLocalUpdatedAt){
        summary.conflicts++;continue;
      }
      const localChanged=(local.updatedAt||null)!==(local.remoteSyncedLocalUpdatedAt||null);
      const remoteChanged=(remote.updated_at||null)!==(local.remoteSyncedAt||null);
      if(localChanged&&remoteChanged){summary.conflicts++;continue}
      if(remoteChanged){
        onProgress("استعادة تحديث سحابي للمشروع "+(index+1)+"…");
        const restored=await pullProject(remote,local,supabase,specialtySlugs,userId);
        await storage.saveProject(restored);summary.downloaded++;
      }else if(localChanged){
        onProgress("رفع تحديث محلي للمشروع "+(index+1)+"…");
        await pushProject(local,remote,userId,supabase,storage,specialtySlugs,onProgress);summary.uploaded++;
      }else summary.unchanged++;
    }catch(error){
      summary.failed++;onProgress("تعذر مزامنة مشروع "+(local.name||"دون اسم")+": "+(error.message||"خطأ غير معروف"));
    }
  }
  const latestLocal=await storage.getProjects();
  const localRemoteIds=new Set(latestLocal.map(p=>p.remoteId||(UUID.test(p.id)?p.id:null)).filter(Boolean));
  for(const remote of remoteRows||[]){
    if(matchedRemote.has(remote.id)||localRemoteIds.has(remote.id))continue;
    if(latestLocal.length>=projectLimit){summary.skipped++;continue}
    try{
      onProgress("تنزيل مشروع محفوظ في حسابك…");
      const restored=await pullProject(remote,null,supabase,specialtySlugs,userId);
      await storage.saveProject(restored);latestLocal.push(restored);summary.downloaded++;
    }catch(error){summary.failed++;onProgress("تعذر تنزيل مشروع سحابي: "+(error.message||"خطأ غير معروف"))}
  }
  return summary;
}

export async function listProjectVersions({supabase,remoteId,limit=20}){
  if(!UUID.test(String(remoteId||"")))throw new Error("معرّف المشروع السحابي غير صالح.");
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  if(sessionError)throw sessionError;
  const userId=sessionData?.session?.user?.id;
  if(!userId)throw new Error("يجب تسجيل الدخول لعرض سجل نسخ المشروع.");
  const {data:ownedProject,error:ownerError}=await supabase.from("lova_projects")
    .select("id").eq("id",remoteId).eq("user_id",userId).maybeSingle();
  if(ownerError)throw ownerError;
  if(!ownedProject)throw new Error("لا تملك صلاحية الوصول إلى سجل نسخ هذا المشروع.");
  const safeLimit=Math.max(1,Math.min(20,Number(limit)||20));
  const {data,error}=await supabase.from("lova_project_versions")
    .select("id,version_no,project_name,source_updated_at,created_at")
    .eq("project_id",remoteId).order("version_no",{ascending:false}).limit(safeLimit);
  if(error)throw error;
  return Array.isArray(data)?data:[];
}

export async function restoreProjectVersion({supabase,storage,remoteId,localId,versionId}){
  if(!UUID.test(String(remoteId||""))||!UUID.test(String(versionId||"")))throw new Error("معرّف النسخة أو المشروع غير صالح.");
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  if(sessionError)throw sessionError;
  const userId=sessionData?.session?.user?.id;
  if(!userId)throw new Error("يجب تسجيل الدخول لاستعادة نسخة المشروع.");
  const {data:ownedProject,error:ownerError}=await supabase.from("lova_projects")
    .select("id").eq("id",remoteId).eq("user_id",userId).maybeSingle();
  if(ownerError)throw ownerError;
  if(!ownedProject)throw new Error("لا تملك صلاحية استعادة نسخ هذا المشروع.");
  const {data:version,error:versionError}=await supabase.from("lova_project_versions")
    .select("id,project_id,project_name,workspace_state")
    .eq("id",versionId).eq("project_id",remoteId).single();
  if(versionError)throw versionError;
  const state=version?.workspace_state;
  if(!state||state.version!==2||!state.project||typeof state.project!=="object")throw new Error("صيغة النسخة غير مدعومة؛ لم نغيّر المشروع.");
  const restored=await restoreAssets(state.project,supabase,userId);
  const localRows=await storage.getProjects();
  const current=localRows.find(item=>item.id===localId||item.remoteId===remoteId);
  if(!current)throw new Error("لم نعثر على النسخة المحلية المقابلة؛ لم نغيّر المشروع.");
  const now=new Date().toISOString();
  const payload={
    name:String(version.project_name||restored.name||current.name||"مشروع دون اسم").slice(0,120),
    description:String(restored.description??current.description??"").slice(0,12000),
    specialization_slug:restored.specialtySlug||null,
    workspace_state:state,
    updated_at:now
  };
  const {data:updated,error:updateError}=await supabase.from("lova_projects")
    .update(payload).eq("id",remoteId).eq("user_id",userId).select("updated_at").single();
  if(updateError)throw updateError;
  const project={
    ...current,...restored,id:current.id,remoteId,name:payload.name,
    createdAt:current.createdAt||restored.createdAt||now,
    updatedAt:now,remoteSyncedAt:updated.updated_at,remoteSyncedLocalUpdatedAt:now
  };
  await storage.saveProject(project);
  return project;
}

export const cloudSyncInternals={isDataUrl,isAssetMarker,externalizeAssets,restoreAssets,hashBlob};
