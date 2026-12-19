/* LOVA Creative Studio B
 * Docking, resizing, split preview, personal workspace presets and tool ordering.
 * Workspace preferences are stored separately from project documents.
 */
(() => {
  "use strict";
  const root=document.querySelector(".app-editor-layout");
  const left=document.getElementById("workspaceLeftPanel");
  const right=document.getElementById("workspaceRightPanel");
  const center=root?.querySelector(".center");
  const specialty=document.getElementById("specialty");
  const tools=document.getElementById("tools");
  if(!root||!left||!right||!center)return;
  const KEY="lova.studio.layouts.v1";
  const readStore=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}};
  const writeStore=value=>localStorage.setItem(KEY,JSON.stringify(value));
  const clone=value=>JSON.parse(JSON.stringify(value));
  const defaultConfig=()=>({leftWidth:245,rightWidth:285,leftVisible:true,rightVisible:true,leftArea:"left",rightArea:"right",split:false});
  let config=defaultConfig();
  let activePersonal="";
  const controls=document.createElement("div");
  controls.className="studio-layout-tools";
  controls.innerHTML='<select id="studioLayoutPreset" aria-label="مساحة العمل"><option value="balanced">متوازن</option><option value="focus">تركيز على مساحة الإنتاج</option><option value="review">مراجعة ومعاينة</option></select><button type="button" id="studioSplitToggle" aria-pressed="false">تقسيم العرض</button><button type="button" id="studioSaveLayout" class="studio-save-layout">حفظ مساحة شخصية</button><button type="button" id="studioResetLayout">استعادة الافتراضي</button><select id="studioPersonalLayouts" aria-label="المساحات الشخصية"><option value="">المساحات الشخصية</option></select>';
  const ribbon=document.querySelector(".app-editor-ribbon");
  const info=ribbon?.querySelector(".ribbon-info");
  if(info)info.after(controls);else ribbon?.append(controls);
  const preset=controls.querySelector("#studioLayoutPreset");
  const splitButton=controls.querySelector("#studioSplitToggle");
  const toggleLeft=document.createElement("button");toggleLeft.type="button";toggleLeft.id="studioToggleLeft";toggleLeft.textContent="الأدوات";toggleLeft.title="إظهار أو إخفاء لوحة الأدوات";
  const toggleRight=document.createElement("button");toggleRight.type="button";toggleRight.id="studioToggleRight";toggleRight.textContent="الخصائص";toggleRight.title="إظهار أو إخفاء لوحة الخصائص";
  controls.insertBefore(toggleLeft,splitButton);controls.insertBefore(toggleRight,splitButton);
  const personalSelect=controls.querySelector("#studioPersonalLayouts");
  function specialtyKey(){return specialty?.value||"default"}
  function applyConfig(next){
    config={...defaultConfig(),...clone(next||{})};
    root.style.setProperty("--studio-left-width",Math.max(190,Math.min(420,Number(config.leftWidth)||245))+"px");
    root.style.setProperty("--studio-right-width",Math.max(220,Math.min(440,Number(config.rightWidth)||285))+"px");
    left.classList.toggle("studio-panel-collapsed",config.leftVisible===false);
    right.classList.toggle("studio-panel-collapsed",config.rightVisible===false);
    left.classList.remove("studio-floating-panel");right.classList.remove("studio-floating-panel");
    left.style.removeProperty("top");left.style.removeProperty("left");left.style.removeProperty("right");left.style.removeProperty("width");left.style.removeProperty("height");
    right.style.removeProperty("top");right.style.removeProperty("left");right.style.removeProperty("right");right.style.removeProperty("width");right.style.removeProperty("height");
    left.style.gridArea=config.leftArea||"left";right.style.gridArea=config.rightArea||"right";
    root.classList.toggle("studio-split-active",!!config.split);
    root.classList.toggle("studio-left-hidden",config.leftVisible===false);
    root.classList.toggle("studio-right-hidden",config.rightVisible===false);
    syncPreview();
    splitButton.setAttribute("aria-pressed",String(!!config.split));
    splitButton.textContent=config.split?"إلغاء تقسيم العرض":"تقسيم العرض";
  }
  function saveCurrent(){
    const store=readStore();store.specialties=store.specialties||{};
    store.specialties[specialtyKey()]=clone(config);
    writeStore(store);
  }
  function loadSpecialty(){
    const store=readStore();applyConfig(store.specialties?.[specialtyKey()]||defaultConfig());
    preset.value="balanced";activePersonal="";
  }
  function refreshPersonal(){
    const store=readStore();const selected=personalSelect.value;
    personalSelect.replaceChildren(new Option("المساحات الشخصية",""));
    (store.personal||[]).forEach(item=>personalSelect.add(new Option(item.name,item.id)));
    if((store.personal||[]).some(item=>item.id===selected))personalSelect.value=selected;
  }
  toggleLeft.addEventListener("click",()=>{config.leftVisible=!config.leftVisible;applyConfig(config);saveCurrent()});
  toggleRight.addEventListener("click",()=>{config.rightVisible=!config.rightVisible;applyConfig(config);saveCurrent()});
  function applyPreset(name){
    if(name==="focus")applyConfig({...config,leftVisible:false,rightVisible:false,leftWidth:210,rightWidth:240});
    else if(name==="review")applyConfig({...config,leftVisible:true,rightVisible:true,leftWidth:210,rightWidth:330,split:true});
    else applyConfig({...config,leftVisible:true,rightVisible:true,leftWidth:245,rightWidth:285,split:false});
    activePersonal="";saveCurrent();
  }
  preset.addEventListener("change",()=>applyPreset(preset.value));
  splitButton.addEventListener("click",()=>{config.split=!config.split;applyConfig(config);saveCurrent();});
  controls.querySelector("#studioResetLayout").addEventListener("click",()=>{applyConfig(defaultConfig());preset.value="balanced";activePersonal="";saveCurrent();});
  controls.querySelector("#studioSaveLayout").addEventListener("click",()=>{
    const name=window.prompt("اسم مساحة العمل الشخصية:");
    if(!name?.trim())return;
    const store=readStore();store.personal=store.personal||[];
    const id="layout-"+Date.now().toString(36);
    store.personal.push({id,name:name.trim().slice(0,48),config:clone(config),specialty:specialtyKey()});
    writeStore(store);refreshPersonal();personalSelect.value=id;activePersonal=id;
  });
  personalSelect.addEventListener("change",()=>{
    const item=(readStore().personal||[]).find(x=>x.id===personalSelect.value);
    if(!item)return;
    applyConfig(item.config);activePersonal=item.id;preset.value="balanced";saveCurrent();
  });
  function addPanelControls(panel,label){
    const head=panel.querySelector(".panel-head");
    if(!head||head.querySelector(".studio-panel-head-actions"))return;
    head.draggable=true;head.title="اسحب عنوان اللوحة لتبديل موضعها أو لتحريك النافذة العائمة";
    const actions=document.createElement("span");actions.className="studio-panel-head-actions";
    const float=document.createElement("button");float.type="button";float.textContent="↗";float.title="تحويل إلى نافذة عائمة";float.setAttribute("aria-label","تحويل "+label+" إلى نافذة عائمة");
    const hide=document.createElement("button");hide.type="button";hide.textContent="−";hide.title="إخفاء اللوحة";hide.setAttribute("aria-label","إخفاء "+label);
    actions.append(float,hide);head.append(actions);
    float.addEventListener("click",()=>toggleFloat(panel,float));
    hide.addEventListener("click",()=>{panel.classList.add("studio-panel-collapsed");if(panel===left)config.leftVisible=false;else config.rightVisible=false;saveCurrent()});
    head.addEventListener("pointerdown",event=>{
      if(!panel.classList.contains("studio-floating-panel")||event.target.closest("button"))return;
      const rect=panel.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;
      const move=e=>{panel.style.left=Math.max(8,Math.min(innerWidth-120,rect.left+e.clientX-startX))+"px";panel.style.top=Math.max(8,Math.min(innerHeight-80,rect.top+e.clientY-startY))+"px";panel.style.right="auto"};
      const up=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up)};
      window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});
    });
    head.addEventListener("dragstart",event=>{
      event.dataTransfer?.setData("text/plain",panel.id);
      if(event.dataTransfer)event.dataTransfer.effectAllowed="move";
      showDockZones();
    });
    head.addEventListener("dragend",hideDockZones);
  }
  function toggleFloat(panel,button){
    if(panel.classList.contains("studio-floating-panel")){
      panel.classList.remove("studio-floating-panel");
      panel.style.removeProperty("top");panel.style.removeProperty("left");panel.style.removeProperty("right");panel.style.removeProperty("width");panel.style.removeProperty("height");
      panel.style.gridArea=panel===left?(config.leftArea||"left"):(config.rightArea||"right");
      button.setAttribute("aria-pressed","false");
    }else{
      const rect=panel.getBoundingClientRect();
      panel.classList.remove("studio-panel-collapsed");panel.classList.add("studio-floating-panel");panel.querySelector(".panel-head").draggable=false;
      panel.style.top=Math.max(12,rect.top)+"px";panel.style.left=Math.max(12,rect.left)+"px";panel.style.right="auto";
      panel.style.width=Math.max(260,rect.width)+"px";panel.style.height=Math.min(innerHeight-24,Math.max(260,rect.height))+"px";
      button.setAttribute("aria-pressed","true");
    }
  }
  const dockZones=document.createElement("div");dockZones.className="studio-dock-zones";dockZones.hidden=true;
  dockZones.innerHTML='<button type="button" data-dock-area="left">تثبيت يسار</button><button type="button" data-dock-area="right">تثبيت يمين</button>';
  document.body.append(dockZones);
  function showDockZones(){dockZones.hidden=false}
  function hideDockZones(){dockZones.hidden=true;dockZones.querySelectorAll("button").forEach(b=>b.classList.remove("is-over"))}
  dockZones.querySelectorAll("button").forEach(zone=>{
    zone.addEventListener("dragover",event=>{event.preventDefault();zone.classList.add("is-over")});
    zone.addEventListener("dragleave",()=>zone.classList.remove("is-over"));
    zone.addEventListener("drop",event=>{
      event.preventDefault();const id=event.dataTransfer?.getData("text/plain");const panel=document.getElementById(id);
      if(panel!==left&&panel!==right)return;
      const area=zone.dataset.dockArea,other=panel===left?right:left;
      if(panel===left){config.leftArea=area;config.rightArea=area==="left"?"right":"left"}else{config.rightArea=area;config.leftArea=area==="left"?"right":"left"}
      [panel,other].forEach(p=>{p.classList.remove("studio-floating-panel","studio-panel-collapsed");p.style.removeProperty("top");p.style.removeProperty("left");p.style.removeProperty("right");p.style.removeProperty("width");p.style.removeProperty("height")});
      left.style.gridArea=config.leftArea;right.style.gridArea=config.rightArea;
      config.leftVisible=true;config.rightVisible=true;saveCurrent();hideDockZones();
    });
  });
  const sourceCanvas=document.getElementById("canvas");
  const preview=document.createElement("section");preview.className="studio-split-preview";preview.setAttribute("aria-label","معاينة متزامنة للوحة العمل");
  preview.innerHTML='<div class="studio-preview-head"><strong>معاينة متزامنة</strong><span>قراءة فقط</span></div><div class="studio-preview-body"><svg viewBox="0 0 1200 760" role="img" aria-label="معاينة لوحة المشروع"></svg></div>';
  const previewSvg=preview.querySelector("svg");const viewport=root.querySelector(".viewport");const commandConsole=root.querySelector(".command-console");if(viewport&&commandConsole)center.insertBefore(preview,commandConsole);
  function syncPreview(){
    if(!sourceCanvas||!previewSvg)return;
    previewSvg.setAttribute("viewBox",sourceCanvas.getAttribute("viewBox")||"0 0 1200 760");
    previewSvg.replaceChildren(...[...sourceCanvas.childNodes].map(node=>node.cloneNode(true)));
    previewSvg.querySelectorAll("[id]").forEach((node,index)=>{node.id="studio-preview-"+index+"-"+node.id});
    previewSvg.querySelectorAll("[fill],[stroke]").forEach(node=>{for(const attr of ["fill","stroke"]){const value=node.getAttribute(attr);if(value?.startsWith("url(#"))node.setAttribute(attr,value.replace("url(#","url(#studio-preview-0-"))}});
  }
  if(sourceCanvas)new MutationObserver(syncPreview).observe(sourceCanvas,{childList:true,subtree:true,attributes:true,characterData:true});
  function makeResizer(side){
    const handle=document.createElement("div");handle.className="studio-resize-handle studio-resize-handle-"+side;handle.setAttribute("role","separator");handle.setAttribute("aria-orientation","vertical");handle.setAttribute("aria-label",side==="left"?"تغيير عرض لوحة اليسار":"تغيير عرض لوحة اليمين");root.append(handle);
    handle.addEventListener("pointerdown",event=>{
      if(innerWidth<=820)return;
      event.preventDefault();handle.classList.add("is-resizing");handle.setPointerCapture?.(event.pointerId);
      const rect=root.getBoundingClientRect();
      const move=e=>{
        if(side==="left")config.leftWidth=Math.max(190,Math.min(420,e.clientX-rect.left));
        else config.rightWidth=Math.max(220,Math.min(440,rect.right-e.clientX));
        root.style.setProperty("--studio-"+side+"-width",(side==="left"?config.leftWidth:config.rightWidth)+"px");
      };
      const up=()=>{handle.classList.remove("is-resizing");window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);saveCurrent()};
      window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});
    });
  }
  makeResizer("left");makeResizer("right");
  function refreshTools(){
    if(!tools)return;
    const store=readStore(),prefs=store.toolPrefs?.[specialtyKey()]||{order:[],favorites:[]};
    const nodes=[...tools.querySelectorAll(".tool")];
    const rank=new Map((prefs.order||[]).map((name,index)=>[name,index]));
    nodes.sort((a,b)=>(rank.get(a.dataset.tool)??999)-(rank.get(b.dataset.tool)??999));
    nodes.forEach(node=>{
      tools.append(node);node.draggable=true;
      node.classList.toggle("studio-tool-favorite",(prefs.favorites||[]).includes(node.dataset.tool));
      if(node.dataset.studioBound==="1")return;node.dataset.studioBound="1";
      node.addEventListener("dragstart",()=>node.classList.add("studio-tool-dragging"));
      node.addEventListener("dragend",()=>{node.classList.remove("studio-tool-dragging");saveToolOrder()});
      node.addEventListener("dragover",event=>event.preventDefault());
      node.addEventListener("drop",event=>{
        event.preventDefault();const moving=tools.querySelector(".studio-tool-dragging");if(moving&&moving!==node){const rect=node.getBoundingClientRect();tools.insertBefore(moving,event.clientY>rect.top+rect.height/2?node.nextSibling:node);saveToolOrder()}
      });
      node.addEventListener("contextmenu",event=>{
        event.preventDefault();const currentStore=readStore();currentStore.toolPrefs=currentStore.toolPrefs||{};const currentPrefs=currentStore.toolPrefs[specialtyKey()]||{order:[],favorites:[]};const set=new Set(currentPrefs.favorites||[]);set.has(node.dataset.tool)?set.delete(node.dataset.tool):set.add(node.dataset.tool);currentPrefs.favorites=[...set];currentStore.toolPrefs[specialtyKey()]=currentPrefs;writeStore(currentStore);node.classList.toggle("studio-tool-favorite",set.has(node.dataset.tool));
      });
      node.title="اسحب لإعادة الترتيب · انقر بالزر الأيمن لإضافة أو إزالة المفضلة";
    });
  }
  function saveToolOrder(){
    const store=readStore();store.toolPrefs=store.toolPrefs||{};const prefs=store.toolPrefs[specialtyKey()]||{favorites:[]};prefs.order=[...tools.querySelectorAll(".tool")].map(node=>node.dataset.tool);store.toolPrefs[specialtyKey()]=prefs;writeStore(store);
  }
  const observer=new MutationObserver(records=>{if(records.some(record=>[...record.addedNodes].some(node=>node.nodeType===1&&(node.matches?.(".tool")||node.querySelector?.(".tool"))&&node.dataset?.studioBound!=="1")))refreshTools()});if(tools)observer.observe(tools,{childList:true});
  if(specialty)specialty.addEventListener("change",()=>{saveCurrent();queueMicrotask(()=>{loadSpecialty();refreshPersonal();refreshTools()})});
  document.querySelectorAll("[data-workspace-panel]").forEach(button=>button.addEventListener("click",()=>{
    const panel=document.getElementById(button.dataset.workspacePanel);
    if(panel?.classList.contains("studio-panel-collapsed")){
      panel.classList.remove("studio-panel-collapsed");
      if(panel===left)config.leftVisible=true;else config.rightVisible=true;
      saveCurrent();
    }
  }));
  addPanelControls(left,"الأدوات");addPanelControls(right,"الخصائص");
  loadSpecialty();refreshPersonal();refreshTools();syncPreview();
  window.LOVAStudioLayout={save:saveCurrent,reset:()=>{applyConfig(defaultConfig());saveCurrent()},getConfig:()=>clone(config)};
})();
