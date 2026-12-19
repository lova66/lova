import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { cloudSyncInternals, syncProjectsBidirectional, listProjectVersions, restoreProjectVersion } from "../cloud-sync.mjs";

globalThis.crypto ||= webcrypto;
globalThis.FileReader ||= class {
  async readAsDataURL(blob) {
    const bytes=Buffer.from(await blob.arrayBuffer());
    this.result="data:"+(blob.type||"application/octet-stream")+";base64,"+bytes.toString("base64");
    this.onload?.();
  }
};

const specialtySlugs=new Map([["الهندسة المعمارية","architecture"]]);
const uid="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const projectId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function mockSupabase(initial=[]){
  const rows=new Map(initial.map(row=>[row.id,{...row}]));
  const calls={uploads:0,downloads:0,inserts:0,updates:0};
  const supabase={
    auth:{async getSession(){return{data:{session:{user:{id:uid}}},error:null}}},
    from(table){
      assert.equal(table,"lova_projects");
      const builder={action:null,payload:null,id:null,
        select(){this.action="select";return this},
        neq(){return this},
        order(){return Promise.resolve({data:Array.from(rows.values()).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))),error:null})},
        insert(payload){calls.inserts++;rows.set(payload.id,{...payload,updated_at:new Date().toISOString()});return Promise.resolve({error:null})},
        update(payload){this.action="update";this.payload=payload;return this},
        eq(key,value){if(key==="id")this.id=value;else if(key==="user_id")assert.equal(value,uid);else assert.fail("Unexpected project filter: "+key);return this},
        single(){calls.updates++;const row=rows.get(this.id);if(!row)return Promise.resolve({data:null,error:new Error("missing")});Object.assign(row,this.payload,{updated_at:new Date().toISOString()});return Promise.resolve({data:{updated_at:row.updated_at},error:null})}
      };
      return builder;
    },
    storage:{from(bucket){assert.equal(bucket,"lova-cloud");return{
      async upload(key,blob){calls.uploads++;return{error:null}},
      async download(key){calls.downloads++;return{data:new Blob(["asset"],{type:"image/png"}),error:null}}
    }}},
    async rpc(name,args){
      if(name==="begin_lova_project_upload")return{data:[{out_object_id:"cccccccc-cccc-4ccc-8ccc-cccccccccccc",out_session_id:"dddddddd-dddd-4ddd-8ddd-dddddddddddd",out_storage_key:"tenant/lova/user/"+uid+"/project/"+projectId+"/object/asset"}],error:null};
      if(name==="complete_upload")return{data:{ok:true},error:null};
      if(name==="cancel_lova_project_upload")return{data:true,error:null};
      throw new Error("Unexpected RPC "+name);
    }
  };
  return{supabase,rows,calls};
}
function mockStorage(initial=[]){
  let rows=initial.map(row=>({...row}));
  return{
    async getProjects(){return rows.map(row=>({...row}))},
    async saveProject(project){const i=rows.findIndex(row=>row.id===project.id);if(i<0)rows.push({...project});else rows[i]={...project};return project},
    snapshot(){return rows.map(row=>({...row}))}
  };
}

test("recognizes data URLs and cloud asset references",()=>{
  assert.equal(cloudSyncInternals.isDataUrl("data:image/png;base64,AA=="),true);
  assert.equal(cloudSyncInternals.isDataUrl("https://example.com/a.png"),false);
  assert.equal(cloudSyncInternals.isAssetMarker({__lova_cloud_asset__:true,key:"private/key"}),true);
  assert.equal(cloudSyncInternals.isAssetMarker({__lova_cloud_asset__:true,key:4}),false);
});

test("keeps small data URLs inline without uploading",async()=>{
  const {supabase,calls}=mockSupabase();
  const context={supabase,remoteId:projectId,userId:uid,cache:{},uploaded:0,sequence:0,onProgress:()=>{}};
  const value="data:image/png;base64,AA==";
  assert.equal(await cloudSyncInternals.externalizeAssets(value,context),value);
  assert.equal(calls.uploads,0);
});

test("uploads large data URLs once and reuses their private reference",async()=>{
  const {supabase,calls}=mockSupabase();
  const dataUrl="data:image/png;base64,"+Buffer.alloc(160*1024,7).toString("base64");
  const context={supabase,remoteId:projectId,userId:uid,cache:{},uploaded:0,sequence:0,onProgress:()=>{}};
  const first=await cloudSyncInternals.externalizeAssets(dataUrl,context);
  const second=await cloudSyncInternals.externalizeAssets(dataUrl,context);
  assert.equal(cloudSyncInternals.isAssetMarker(first),true);
  assert.deepEqual(second,first);
  assert.equal(calls.uploads,1);
});

test("cancels a reservation whose storage path belongs to another account",async()=>{
  const {supabase,calls}=mockSupabase();
  const originalRpc=supabase.rpc.bind(supabase);
  let cancelled=0;
  supabase.rpc=async(name,args)=>{
    if(name==="begin_lova_project_upload")return{data:[{out_object_id:"cccccccc-cccc-4ccc-8ccc-cccccccccccc",out_storage_key:"tenant/lova/user/foreign/project/object"}],error:null};
    if(name==="cancel_lova_project_upload"){cancelled++;return{data:true,error:null}}
    return originalRpc(name,args);
  };
  const bytes=Buffer.alloc(160*1024,3);
  const context={supabase,remoteId:projectId,userId:uid,cache:{},uploaded:0,sequence:0,onProgress:()=>{}};
  const dataUrl="data:image/png;base64,"+bytes.toString("base64");
  await assert.rejects(()=>cloudSyncInternals.externalizeAssets(dataUrl,context),/مسار الملف المحجوز/);
  assert.equal(cancelled,1);
  assert.equal(calls.uploads,0);
});

test("restores cloud files and preserves the asset cache metadata",async()=>{
  const {supabase,calls}=mockSupabase();
  const marker={__lova_cloud_asset__:true,key:"tenant/lova/user/"+uid+"/object",contentType:"image/png",size:5};
  const restored=await cloudSyncInternals.restoreAssets({image:marker,cloudAssetCache:{hash:marker}},supabase,uid);
  assert.match(restored.image,/^data:image\/png;base64,/);
  assert.deepEqual(restored.cloudAssetCache.hash,marker);
  assert.equal(calls.downloads,1);
});

test("rejects foreign tenant asset references before upload or download",async()=>{
  const {supabase}=mockSupabase();
  const context={supabase,remoteId:projectId,userId:uid,cache:{},uploaded:0,sequence:0,onProgress:()=>{}};
  const foreign={__lova_cloud_asset__:true,key:"tenant/lova/user/another-user/object"};
  await assert.rejects(()=>cloudSyncInternals.externalizeAssets(foreign,context),/ملكية الحساب/);
  await assert.rejects(()=>cloudSyncInternals.restoreAssets(foreign,supabase,uid),/ملكية الحساب/);
  const bytes=Buffer.alloc(160*1024,9);
  const dataUrl="data:image/png;base64,"+bytes.toString("base64");
  context.cache[await cloudSyncInternals.hashBlob(new Blob([bytes],{type:"image/png"}))]=foreign;
  await assert.rejects(()=>cloudSyncInternals.externalizeAssets(dataUrl,context),/ملكية الحساب/);
});

test("uploads a new local project as a complete version-2 project state",async()=>{
  const {supabase,rows,calls}=mockSupabase();
  const storage=mockStorage([{id:projectId,name:"مشروع",specialty:"الهندسة المعمارية",description:"وصف",createdAt:"2026-01-01T00:00:00.000Z",updatedAt:"2026-01-02T00:00:00.000Z",notes:"ملاحظات",drawing:null}]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,onProgress:()=>{}});
  assert.equal(result.uploaded,1);
  const row=rows.get(projectId);
  assert.equal(row.workspace_state.version,2);
  assert.equal(row.workspace_state.project.notes,"ملاحظات");
  assert.equal(storage.snapshot()[0].remoteId,projectId);
  assert.ok(storage.snapshot()[0].remoteSyncedAt);
  assert.equal(calls.inserts,1);
  assert.equal(calls.updates,1);
});

test("detects simultaneous local and remote edits without overwriting either",async()=>{
  const base="2026-01-01T00:00:00.000Z";
  const remoteTime="2026-01-03T00:00:00.000Z";
  const remote={id:projectId,specialization_slug:"architecture",name:"مشروع",description:"وصف",status:"active",created_at:base,updated_at:remoteTime,workspace_state:{version:2,project:{id:projectId,name:"نسخة سحابية",specialty:"الهندسة المعمارية",updatedAt:remoteTime}}};
  const {supabase,calls}=mockSupabase([remote]);
  const storage=mockStorage([{id:projectId,remoteId:projectId,remoteSyncedAt:base,remoteSyncedLocalUpdatedAt:base,name:"نسخة محلية",specialty:"الهندسة المعمارية",updatedAt:"2026-01-02T00:00:00.000Z"}]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,onProgress:()=>{}});
  assert.equal(result.conflicts,1);
  assert.equal(calls.updates,0);
  assert.equal(storage.snapshot()[0].name,"نسخة محلية");
});

test("downloads a cloud-only project onto the device",async()=>{
  const remote={id:projectId,specialization_slug:"architecture",name:"مشروع سحابي",description:"وصف",status:"active",created_at:"2026-01-01T00:00:00.000Z",updated_at:"2026-01-02T00:00:00.000Z",workspace_state:{version:2,project:{id:projectId,name:"مشروع سحابي",specialty:"الهندسة المعمارية",description:"وصف",updatedAt:"2026-01-02T00:00:00.000Z"}}};
  const {supabase}=mockSupabase([remote]);
  const storage=mockStorage([]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,onProgress:()=>{}});
  assert.equal(result.downloaded,1);
  assert.equal(storage.snapshot()[0].name,"مشروع سحابي");
  assert.equal(storage.snapshot()[0].remoteId,projectId);
});



test("lists private project versions only after verifying the signed-in owner",async()=>{
  const version={id:"cccccccc-cccc-4ccc-8ccc-cccccccccccc",project_id:projectId,version_no:3,project_name:"مشروع",source_updated_at:"2026-01-03T00:00:00.000Z",created_at:"2026-01-03T00:00:00.000Z"};
  const projectFilters=[],versionFilters=[];
  const supabase={auth:{async getSession(){return{data:{session:{user:{id:uid}}},error:null}}},from(table){
    const q={select(){return this},eq(k,v){(table==="lova_projects"?projectFilters:versionFilters).push([k,v]);return this}};
    if(table==="lova_projects")return{...q,maybeSingle:async()=>({data:{id:projectId},error:null})};
    assert.equal(table,"lova_project_versions");
    return{...q,order(){return this},limit:async n=>({data:[version].slice(0,n),error:null})};
  }};
  const rows=await listProjectVersions({supabase,remoteId:projectId,limit:20});
  assert.equal(rows.length,1);
  assert.deepEqual(projectFilters,[["id",projectId],["user_id",uid]]);
  assert.deepEqual(versionFilters,[["project_id",projectId]]);
});

test("refuses version history when the project is not owned by the signed-in user",async()=>{
  const supabase={auth:{async getSession(){return{data:{session:{user:{id:uid}}},error:null}}},from(table){
    assert.equal(table,"lova_projects");
    return{select(){return this},eq(){return this},maybeSingle:async()=>({data:null,error:null})};
  }};
  await assert.rejects(()=>listProjectVersions({supabase,remoteId:projectId}),/لا تملك صلاحية/);
});

test("restores a private project version only after verifying ownership and refreshes sync watermarks",async()=>{
  const versionId="cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const version={id:versionId,project_id:projectId,project_name:"نسخة سابقة",workspace_state:{version:2,project:{id:"local-1",name:"نسخة سابقة",specialty:"الهندسة المعمارية",specialtySlug:"architecture",description:"وصف محفوظ",updatedAt:"2026-01-01T00:00:00.000Z"}}};
  let remoteUpdate=null,versionRead=false;
  const supabase={auth:{async getSession(){return{data:{session:{user:{id:uid}}},error:null}}},from(table){
    if(table==="lova_project_versions")return{select(){return this},eq(){return this},single:async()=>{versionRead=true;return{data:version,error:null}}};
    assert.equal(table,"lova_projects");
    return{select(){return this},maybeSingle:async()=>({data:{id:projectId},error:null}),update(payload){remoteUpdate=payload;return this},eq(key,value){if(key==="id")assert.equal(value,projectId);else if(key==="user_id")assert.equal(value,uid);else assert.fail("Unexpected project filter: "+key);return this},single:async()=>({data:{updated_at:"2026-01-05T00:00:00.000Z"},error:null})};
  }};
  const saved=[];
  const storage={async getProjects(){return[{id:"local-1",remoteId:projectId,name:"الحالي",createdAt:"2026-01-01T00:00:00.000Z"}]},async saveProject(project){saved.push(project)}};
  const restored=await restoreProjectVersion({supabase,storage,remoteId:projectId,localId:"local-1",versionId});
  assert.equal(versionRead,true);
  assert.equal(remoteUpdate.name,"نسخة سابقة");
  assert.equal(restored.name,"نسخة سابقة");
  assert.equal(restored.description,"وصف محفوظ");
  assert.equal(restored.remoteSyncedAt,"2026-01-05T00:00:00.000Z");
  assert.equal(restored.remoteSyncedLocalUpdatedAt,restored.updatedAt);
  assert.equal(saved.length,1);
});

test("does not read or restore a version when the project belongs to another account",async()=>{
  let versionRead=false;
  const supabase={auth:{async getSession(){return{data:{session:{user:{id:uid}}},error:null}}},from(table){
    assert.equal(table,"lova_projects");
    return{select(){return this},eq(){return this},maybeSingle:async()=>({data:null,error:null})};
  }};
  const storage={async getProjects(){return[{id:"local-1",remoteId:projectId}]},async saveProject(){assert.fail("must not save")}};
  await assert.rejects(()=>restoreProjectVersion({supabase,storage,remoteId:projectId,localId:"local-1",versionId:"cccccccc-cccc-4ccc-8ccc-cccccccccccc"}),/لا تملك صلاحية/);
  assert.equal(versionRead,false);
});

test("does not upload a new cloud project after the account plan limit is reached",async()=>{
  const {supabase,calls}=mockSupabase();
  const storage=mockStorage([{id:"local-project-1",name:"مشروع إضافي",specialty:"الهندسة المعمارية",description:"وصف",createdAt:"2026-01-01T00:00:00.000Z",updatedAt:"2026-01-02T00:00:00.000Z"}]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,maxProjects:0,onProgress:()=>{}});
  assert.equal(result.uploaded,0);
  assert.equal(result.skipped,1);
  assert.equal(calls.inserts,0);
  assert.equal(storage.snapshot()[0].remoteId,undefined);
});

test("allows existing cloud projects to update when the plan limit is reached",async()=>{
  const base="2026-01-01T00:00:00.000Z";
  const remote={id:projectId,specialization_slug:"architecture",name:"مشروع",description:"وصف",status:"active",created_at:base,updated_at:base,workspace_state:{version:2,project:{id:projectId,name:"مشروع",specialty:"الهندسة المعمارية",updatedAt:base}}};
  const {supabase,calls}=mockSupabase([remote]);
  const storage=mockStorage([{id:projectId,remoteId:projectId,remoteSyncedAt:base,remoteSyncedLocalUpdatedAt:base,name:"مشروع معدل",specialty:"الهندسة المعمارية",updatedAt:"2026-01-02T00:00:00.000Z"}]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,maxProjects:1,onProgress:()=>{}});
  assert.equal(result.uploaded,1);
  assert.equal(result.skipped,0);
  assert.equal(calls.inserts,0);
  assert.equal(calls.updates,1);
});

test("respects the configured project limit when downloading cloud-only projects",async()=>{
  const secondId="eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const makeRemote=(id,name)=>({id,specialization_slug:"architecture",name,description:"وصف",status:"active",created_at:"2026-01-01T00:00:00.000Z",updated_at:"2026-01-02T00:00:00.000Z",workspace_state:{version:2,project:{id,name,specialty:"الهندسة المعمارية",description:"وصف",updatedAt:"2026-01-02T00:00:00.000Z"}}});
  const {supabase}=mockSupabase([makeRemote(projectId,"الأول"),makeRemote(secondId,"الثاني")]);
  const storage=mockStorage([]);
  const result=await syncProjectsBidirectional({supabase,storage,userId:uid,specialtySlugs,maxProjects:1,onProgress:()=>{}});
  assert.equal(result.downloaded,1);
  assert.equal(result.skipped,1);
  assert.equal(storage.snapshot().length,1);
  assert.equal(storage.snapshot()[0].name,"الأول");
});
