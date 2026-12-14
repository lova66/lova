const $=id=>document.getElementById(id);
const STORE="lova-universal-apps-v1";
const dock=$("lovaAppDock"),frameWrap=$("lovaAppFrameWrap"),title=$("lovaAppWindowTitle"),status=$("lovaAppWindowStatus");
let apps=[],activeId="",loadTimer=null,frame=null,remoteClient=null;
const adapters=new Map();
const safeUrl=value=>{
  let url;try{url=new URL(String(value).trim())}catch{return null}
  if(url.protocol!=="https:"||url.username||url.password)return null;
  return url.href;
};
function persist(){try{localStorage.setItem(STORE,JSON.stringify(apps))}catch{setStatus("تعذر حفظ قائمة التطبيقات محلياً؛ تحقق من مساحة المتصفح.")}}
function setStatus(value){if(status)status.textContent=value}
function current(){return apps.find(app=>app.id===activeId)||null}
function make(tag,attrs={},text=""){const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs))if(k==="class")el.className=v;else el.setAttribute(k,v);if(text)el.textContent=text;return el}
function clearFrame(){clearTimeout(loadTimer);frame=null;if(remoteClient){try{remoteClient.disconnect()}catch{}remoteClient=null}frameWrap.replaceChildren()}
function renderDock(){
  dock.replaceChildren();
  if(!apps.length){dock.append(make("span",{class:"lova-app-empty-dock"},"لم تضف تطبيقات بعد."))}
  for(const app of apps){
    const button=make("button",{type:"button",class:"lova-app-tile"+(app.id===activeId?" active":""),"aria-pressed":String(app.id===activeId)},app.name);
    button.title=app.url;button.addEventListener("click",()=>activate(app.id));dock.append(button);
  }
  const enabled=!!current();
  ["lovaAppOpenTab","lovaAppReload","lovaAppRemove"].forEach(id=>{const el=$(id);if(el)el.disabled=!enabled});
}
function showFallback(app,reason){
  clearFrame();
  const box=make("div",{class:"lova-app-fallback"});
  box.append(make("strong",{},"تعذر عرض الموقع داخل نافذة LOVA"));
  box.append(make("p",{},reason||"قد يمنع الموقع التضمين أو يتطلب جلسة متصفح مستقلة."));
  const open=make("button",{type:"button"},"فتح الموقع في نافذة متصفح");
  open.addEventListener("click",()=>window.open(app.url,"_blank","noopener,noreferrer"));
  box.append(open);frameWrap.append(box);setStatus("التضمين غير متاح أو لم يمكن التحقق منه؛ استخدم الفتح المستقل.");
}
function activate(id){
  const app=apps.find(item=>item.id===id);if(!app)return;
  activeId=id;renderDock();title.textContent=app.name;clearFrame();
  const adapter=adapters.get(app.adapter||"web");
  if(!adapter){showFallback(app,"محرك التشغيل غير مسجل في هذا الإصدار.");return}
  try{adapter.open(app)}catch(error){showFallback(app,error?.message||"حدث خطأ أثناء فتح التطبيق.");return}
}
function openWeb(app){
  setStatus("جارٍ تحميل إطار الموقع…");
  const f=make("iframe",{title:app.name,loading:"eager",referrerpolicy:"no-referrer",allow:"clipboard-read; clipboard-write; fullscreen"});
  f.setAttribute("sandbox","allow-scripts allow-forms allow-popups allow-downloads allow-modals");
  f.addEventListener("load",()=>{clearTimeout(loadTimer);setStatus("استجاب إطار الموقع؛ قد تتطلب بعض الوظائف أو تسجيل الدخول نافذة مستقلة.")},{once:true});
  f.addEventListener("error",()=>showFallback(app,"رفض المتصفح أو الموقع تحميل الإطار."));
  frame=f;frameWrap.replaceChildren(f);f.src=app.url;
  loadTimer=setTimeout(()=>{if(frame===f&&status.textContent==="جارٍ تحميل إطار الموقع…")setStatus("لم يصل تأكيد تحميل خلال 12 ثانية. يمكنك إعادة المحاولة أو فتحه مستقلاً.")},12000);
}
adapters.set("web",{open:openWeb});
window.LOVAAppRuntime=Object.freeze({
  registerAdapter(name,adapter){if(!/^[a-z0-9-]{2,40}$/.test(name)||!adapter||typeof adapter.open!=="function")throw new TypeError("Invalid LOVA app adapter");adapters.set(name,adapter)},
  addApp({name,url,adapter="web",metadata={}}){const valid=safeUrl(url);if(!valid)throw new TypeError("Only HTTPS URLs without embedded credentials are accepted");const app={id:"app-"+crypto.randomUUID(),name:String(name||"تطبيق جديد").trim().slice(0,60)||"تطبيق جديد",url:valid,adapter,metadata};apps.push(app);persist();activate(app.id);return app.id},
  listApps(){return apps.map(({id,name,url,adapter})=>({id,name,url,adapter}))},
  openApp(id){activate(id)}
});
$("lovaAppAddForm")?.addEventListener("submit",event=>{
  event.preventDefault();
  const name=$("lovaAppName").value.trim(),url=safeUrl($("lovaAppUrl").value);
  if(!name||!url){setStatus("أدخل اسماً ورابط HTTPS صحيحاً.");return}
  const duplicate=apps.find(app=>app.url===url);
  if(duplicate){activate(duplicate.id);setStatus("هذا الموقع مضاف مسبقاً؛ تم فتحه.");return}
  try{window.LOVAAppRuntime.addApp({name,url})}catch(error){setStatus(error.message||"تعذر إضافة التطبيق.");return}
  $("lovaAppName").value="";$("lovaAppUrl").value="";
});
$("lovaAppOpenTab")?.addEventListener("click",()=>{const app=current();if(app)window.open(app.url,"_blank","noopener,noreferrer")});
$("lovaAppReload")?.addEventListener("click",()=>{const app=current();if(app)activate(app.id)});
$("lovaAppRemove")?.addEventListener("click",()=>{
  const app=current();if(!app)return;
  apps=apps.filter(item=>item.id!==app.id);activeId=apps[0]?.id||"";persist();
  if(activeId)activate(activeId);else{clearFrame();title.textContent="لم يتم اختيار تطبيق";setStatus("أضف رابطاً للبدء");renderDock()}
});
$("lovaRemoteDesktopConnect")?.addEventListener("click",async()=>{
  const endpoint=$("lovaRemoteDesktopUrl").value.trim();
  if(!/^wss:\/\//i.test(endpoint)){setStatus("يجب أن يبدأ عنوان خادم VNC بـ wss:// لاتصال آمن.");return}
  let parsed;try{parsed=new URL(endpoint)}catch{setStatus("عنوان WebSocket غير صالح.");return}
  if(parsed.username||parsed.password){setStatus("لا تضع بيانات دخول داخل الرابط.");return}
  const password=$("lovaRemoteDesktopPassword").value;
  $("lovaRemoteDesktopPassword").value="";
  clearFrame();title.textContent="سطح المكتب البعيد";setStatus("جارٍ تحميل عميل سطح المكتب…");
  const viewport=make("div",{class:"lova-remote-viewport"});
  viewport.style.width="100%";viewport.style.height="100%";viewport.style.minHeight="380px";viewport.style.background="#171717";
  frameWrap.append(viewport);
  try{
    const module=await import("https://cdn.jsdelivr.net/npm/@novnc/novnc@1.5.0/core/rfb.js");
    if(!module.RFB)throw new Error("مكتبة noVNC لم تُحمّل بالشكل المتوقع.");
    const client=new module.RFB(viewport,endpoint,{credentials:{password}});
    remoteClient=client;client.scaleViewport=true;client.resizeSession=false;client.showDotCursor=true;
    client.addEventListener("connect",()=>setStatus("متصل بسطح المكتب البعيد."));
    client.addEventListener("disconnect",event=>{setStatus(event.detail?.clean?"انقطع الاتصال بسطح المكتب.":"فُقد الاتصال؛ تحقق من خادم VNC والبوابة.");remoteClient=null});
    client.addEventListener("credentialsrequired",()=>{const next=$("lovaRemoteDesktopPassword").value;if(next)client.sendCredentials({password:next});else setStatus("يتطلب الخادم بيانات اعتماد إضافية؛ أعد إدخال كلمة المرور ثم أعد الاتصال.")});
    client.addEventListener("securityfailure",event=>setStatus("رفض الخادم الاتصال لأسباب أمنية: "+(event.detail?.reason||"تحقق من إعدادات VNC/TLS.")));
    setStatus("تم بدء الاتصال؛ بانتظار استجابة خادم VNC.");
  }catch(error){clearFrame();showFallback({name:"سطح المكتب البعيد",url:endpoint},"تعذر بدء عميل noVNC: "+(error.message||"تحقق من اتصال الإنترنت وإعداد WSS وخادم VNC."))}
});
try{const saved=JSON.parse(localStorage.getItem(STORE)||"[]");if(Array.isArray(saved))apps=saved.filter(app=>app&&typeof app.id==="string"&&typeof app.name==="string"&&safeUrl(app.url)).slice(0,100)}catch{apps=[]}
activeId=apps[0]?.id||"";renderDock();if(activeId)activate(activeId);
