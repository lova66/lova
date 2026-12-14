/* LOVA Local-First Storage v1
 * IndexedDB is primary. Existing localStorage data is copied once and never deleted.
 * localStorage remains a compatibility fallback if IndexedDB is unavailable.
 */
(function(){
  "use strict";
  const DB_NAME="lova-local-first", DB_VERSION=1;
  let dbPromise=null, mode="localStorage", initPromise=null;
  const legacyKey="lova.projects";
  function parseLegacy(){try{const v=JSON.parse(localStorage.getItem(legacyKey)||"[]");return Array.isArray(v)?v:[]}catch{return[]}}
  function openDB(){
    if(!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB غير مدعوم"));
    if(dbPromise)return dbPromise;
    dbPromise=new Promise((resolve,reject)=>{
      const request=indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains("projects"))db.createObjectStore("projects",{keyPath:"id"});
        if(!db.objectStoreNames.contains("assets"))db.createObjectStore("assets",{keyPath:"id"});
        if(!db.objectStoreNames.contains("metadata"))db.createObjectStore("metadata",{keyPath:"key"});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error("تعذر فتح قاعدة البيانات المحلية"));
      request.onblocked=()=>reject(new Error("قاعدة البيانات مشغولة في تبويب آخر"));
    });
    return dbPromise;
  }
  function requestResult(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("فشلت عملية التخزين"))})}
  async function transaction(store,operation){
    const db=await openDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,operation==="readonly"?"readonly":"readwrite");
      const result=operation(tx.objectStore(store));
      tx.oncomplete=()=>resolve(result&&result.__request?result.value:undefined);
      tx.onerror=()=>reject(tx.error||new Error("فشلت معاملة التخزين"));
      tx.onabort=()=>reject(tx.error||new Error("تم إلغاء معاملة التخزين"));
    });
  }
  async function get(store,key){const db=await openDB();const tx=db.transaction(store,"readonly");return requestResult(tx.objectStore(store).get(key))}
  async function all(store){const db=await openDB();const tx=db.transaction(store,"readonly");return requestResult(tx.objectStore(store).getAll())}
  async function put(store,value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).put(value);tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error||new Error("تعذرت الكتابة"));tx.onabort=()=>reject(tx.error||new Error("ألغيت الكتابة"))})}
  async function remove(store,key){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error||new Error("تعذر الحذف"))})}
  async function migrate(){
    const marker=await get("metadata","legacy-localstorage-v1");
    if(marker?.done)return;
    const legacy=parseLegacy();
    if(legacy.length){
      const db=await openDB();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(["projects","metadata"],"readwrite");
        const projects=tx.objectStore("projects");
        legacy.forEach(item=>{if(item&&item.id)projects.put(item)});
        tx.objectStore("metadata").put({key:"legacy-localstorage-v1",done:true,copiedAt:new Date().toISOString(),count:legacy.length});
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("فشل ترحيل البيانات"));tx.onabort=()=>reject(tx.error||new Error("أُلغي الترحيل"));
      });
      const copied=await all("projects");
      const ids=new Set(copied.map(p=>p.id));
      if(!legacy.every(p=>!p?.id||ids.has(p.id)))throw new Error("تعذر التحقق من جميع المشاريع بعد الترحيل");
    }else{
      await put("metadata",{key:"legacy-localstorage-v1",done:true,copiedAt:new Date().toISOString(),count:0});
    }
  }
  async function init(){
    if(initPromise)return initPromise;
    initPromise=(async()=>{
      try{await openDB();await migrate();mode="IndexedDB";}
      catch(error){mode="localStorage";console.warn("LOVA storage fallback:",error)}
      try{if(navigator.storage?.persist)await navigator.storage.persist()}catch{}
      return status();
    })();
    return initPromise;
  }
  function fallbackRead(){return parseLegacy()}
  function fallbackWrite(items){localStorage.setItem(legacyKey,JSON.stringify(items))}
  async function getProjects(){
    await init();
    if(mode==="IndexedDB"){try{return await all("projects")}catch(error){mode="localStorage";console.warn(error)}}
    return fallbackRead();
  }
  async function getProject(id){await init();if(mode==="IndexedDB"){try{return await get("projects",id)||null}catch(error){mode="localStorage"}}return fallbackRead().find(p=>p.id===id)||null}
  async function saveProject(project){
    await init();
    if(mode==="IndexedDB"){try{await put("projects",project);return project}catch(error){if(error?.name==="QuotaExceededError")throw new Error("امتلأت مساحة التخزين المحلية. صدّر نسخة احتياطية قبل المتابعة.");mode="localStorage"}}
    const items=fallbackRead(),index=items.findIndex(p=>p.id===project.id);if(index<0)items.unshift(project);else items[index]=project;fallbackWrite(items);return project;
  }
  async function deleteProject(id){
    await init();
    if(mode==="IndexedDB"){try{await remove("projects",id);return}catch(error){mode="localStorage"}}
    fallbackWrite(fallbackRead().filter(p=>p.id!==id));
  }
  async function saveAsset(asset){await init();if(mode!=="IndexedDB")throw new Error("مكتبة الملفات الكبيرة تتطلب IndexedDB");return put("assets",asset)}
  async function getAsset(id){await init();if(mode!=="IndexedDB")return null;return get("assets",id)}
  async function saveMeta(key,value){await init();if(mode==="IndexedDB")return put("metadata",{key,value,updatedAt:new Date().toISOString()});localStorage.setItem("lova.meta."+key,JSON.stringify(value))}
  async function getMeta(key){await init();if(mode==="IndexedDB"){const item=await get("metadata",key);return item?.value??null}try{return JSON.parse(localStorage.getItem("lova.meta."+key)||"null")}catch{return null}}
  async function status(){
    let estimate={usage:null,quota:null,usageDetails:null},persistent=false;
    try{if(navigator.storage?.estimate)estimate=await navigator.storage.estimate()}catch{}
    try{persistent=!!(await navigator.storage?.persisted?.())}catch{}
    return {mode, database:mode==="IndexedDB"?"ready":"fallback",persistent,usage:estimate.usage??null,quota:estimate.quota??null,usageDetails:estimate.usageDetails??null,opfsAvailable:!!navigator.storage?.getDirectory,legacyCopyPreserved:true};
  }
  async function requestPersistent(){try{return navigator.storage?.persist?await navigator.storage.persist():false}catch{return false}}
  async function opfsWrite(name,blob){
    if(!navigator.storage?.getDirectory)throw new Error("OPFS غير مدعوم في هذا المتصفح");
    const root=await navigator.storage.getDirectory(),handle=await root.getFileHandle("lova-"+name,{create:true}),writer=await handle.createWritable();await writer.write(blob);await writer.close();return {name,size:blob.size};
  }
  async function opfsRead(name){const root=await navigator.storage.getDirectory(),handle=await root.getFileHandle("lova-"+name);return handle.getFile()}
  async function opfsDelete(name){const root=await navigator.storage.getDirectory();await root.removeEntry("lova-"+name)}
  window.LOVAStorage={init,getProjects,getProject,saveProject,deleteProject,saveAsset,getAsset,saveMeta,getMeta,status,requestPersistent,opfsWrite,opfsRead,opfsDelete};
})();