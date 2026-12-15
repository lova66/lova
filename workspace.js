// One-time, app-scoped refresh. Never clears project data or loops on reload.
(function runLOVASafeRefresh(){
  const key = "lova-safe-refresh-20261215-v8";
  try {
    if (sessionStorage.getItem(key) === "done") {
      const current = new URL(location.href);
      if (current.searchParams.has("_refresh")) {
        current.searchParams.delete("_refresh");
        history.replaceState(null, "", current.pathname + current.search + current.hash);
      }
      return;
    }
    sessionStorage.setItem(key, "done");
  } catch (_) { return; }

  (async () => {
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        const appPath = new URL(".", location.href).pathname;
        await Promise.all(registrations
          .filter(reg => {
            try {
              const scope = new URL(reg.scope);
              return scope.origin === location.origin &&
                (scope.pathname === appPath || scope.pathname.startsWith(appPath));
            } catch (_) { return false; }
          })
          .map(reg => reg.unregister()));
      }
      if ("caches" in window) {
        const names = await caches.keys();
        await Promise.all(names
          .filter(name => /lova/i.test(name))
          .map(name => caches.delete(name)));
      }
    } catch (error) {
      console.warn("[LOVA] Refresh cleanup skipped:", error);
    }
    const url = new URL(location.href);
    url.searchParams.set("_refresh", "v8");
    location.replace(url.toString());
  })();
})();

// Detect device capabilities and expose them to the responsive workspace styles.
function detectAndAdaptWorkspace() {
 const width=window.innerWidth||document.documentElement.clientWidth||0;
 const height=window.innerHeight||document.documentElement.clientHeight||0;
 const ua=navigator.userAgent||"";
 const maxTouch=navigator.maxTouchPoints||0;
 const coarse=window.matchMedia("(pointer: coarse)").matches;
 const fine=window.matchMedia("(pointer: fine)").matches;
 const isMobileUA=/Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
 const isTabletUA=/iPad|Android(?!.*Mobile)|Tablet/i.test(ua)||(navigator.platform==="MacIntel"&&maxTouch>1);
 let device="laptop";
 if(isMobileUA&&!isTabletUA&&width<768)device="mobile";
 else if(isTabletUA||(coarse&&width>=600&&width<1024))device="tablet";
 else if(width>=1280&&fine)device="desktop";
 else if(width>=768)device="laptop";
 else device="mobile";
 const orientation=width>height?"landscape":"portrait";
 const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 document.documentElement.dataset.device=device;
 document.body.dataset.device=device;
 document.body.dataset.orientation=orientation;
 document.body.classList.toggle("is-mobile",device==="mobile");
 document.body.classList.toggle("is-tablet",device==="tablet");
 document.body.classList.toggle("is-laptop",device==="laptop");
 document.body.classList.toggle("is-desktop",device==="desktop");
 document.body.classList.toggle("is-standalone",Boolean(standalone));
 window.LOVADeviceProfile={device,orientation,width,height,standalone:Boolean(standalone)};
 return window.LOVADeviceProfile;
}
(function installLOVADeviceDetection(){
 let resizeTimer=0;
 const update=()=>detectAndAdaptWorkspace();
 update();
 window.addEventListener("resize",()=>{window.clearTimeout(resizeTimer);resizeTimer=window.setTimeout(update,120)},{passive:true});
 window.addEventListener("orientationchange",()=>window.setTimeout(update,180),{passive:true});
 window.addEventListener("pageshow",update,{passive:true});
 if(window.visualViewport)window.visualViewport.addEventListener("resize",()=>{window.clearTimeout(resizeTimer);resizeTimer=window.setTimeout(update,120)},{passive:true});
})();

async function initWorkspace(){
 const params=new URLSearchParams(location.search),id=params.get("id"),previewOnly=params.get("preview")==="drafting";await LOVAStorage.init();let projects=await LOVAStorage.getProjects();let project=projects.find(item=>item.id===id);if(!project&&previewOnly)project={id:"lova-drafting-preview",name:"معاينة LOVA Drafting Studio",specialty:"الهندسة المعمارية",specialtySlug:"architecture",description:"مساحة معاينة مؤقتة لبرنامج الرسم المعماري.",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),notes:"",drawing:null,specialtyWorkspace:{},previewOnly:true};
 const main=document.querySelector(".work-main"),canvas=document.getElementById("drawingCanvas"),ctx=canvas?.getContext("2d"),saveState=document.getElementById("saveState"),hint=document.getElementById("toolHint"),colorInput=document.getElementById("brushColor"),sizeInput=document.getElementById("brushSize"),textInput=document.getElementById("textInput");
 let tool="pen",drawing=false,startPoint=null,lastPoint=null,baseImage=null,saveTimer=null,imageOriginal=null;const undoStack=[],redoStack=[];
 const toolHints={pen:"القلم الحر: اسحب بإصبعك أو الفأرة للرسم.",pencil:"قلم الرصاص: خطوط رفيعة تحاكي التخطيط اليدوي.",brush:"الفرشاة: رسم حر بسُمك قابل للتعديل.",marker:"قلم التحديد: خط عريض واضح.",highlighter:"التمييز: تلوين شفاف فوق المحتوى.",eraser:"الممحاة: اسحب فوق العناصر لإزالتها.",line:"الخط المستقيم: اسحب من نقطة البداية إلى النهاية.",arrow:"السهم: اسحب لتحديد اتجاه السهم.",rect:"المستطيل: اسحب لتحديد العرض والارتفاع.",roundedRect:"مستطيل بزوايا دائرية.",ellipse:"الدائرة والبيضاوي: اسحب لتحديد حدود الشكل.",triangle:"المثلث: اسحب لتحديد حجمه.",polygon:"مضلع سداسي: اسحب لتحديد حجمه.",star:"نجمة: اسحب لتحديد حجمها.",text:"النص: اكتب في خانة النص ثم انقر على موضعه في اللوحة.",eyedropper:"قطّارة اللون: انقر على لون داخل اللوحة لالتقاطه.",wall:"الجدار: اسحب لتحديد مسار الجدار.",door:"الباب: اسحب لتحديد فتحة الباب واتجاه فتحه.",window:"النافذة: اسحب لتحديد عرض النافذة.",room:"الغرفة: اسحب لرسم حدود الغرفة.",dimension:"القياس: اسحب بين نقطتين لإظهار قياس تقريبي بالمتر.",node:"الصندوق: اسحب لإنشاء عقدة مخطط.",circleNode:"العقدة الدائرية: اسحب لإنشاء دائرة.",connector:"السهم الرابط: اسحب من نقطة إلى أخرى.",crop:"الاقتصاص: اسحب لتحديد الجزء الذي تريد الاحتفاظ به من الصورة."};


 function setStatus(message){if(saveState)saveState.textContent=message;const status=document.getElementById("workspaceStatusMessage");if(status)status.textContent=message}
 let cloudSync=null;
 try{
  const cloudModule=await import("./workspace-cloud-sync.mjs");
  cloudSync=cloudModule.createWorkspaceCloudSync({storage:LOVAStorage,onStatus:setStatus});
  window.LOVACloudSync=cloudSync;
  if(project)cloudSync.schedule();
 }catch(error){console.warn("LOVA cloud autosync unavailable:",error);setStatus("الحفظ المحلي يعمل؛ تعذر تهيئة المزامنة السحابية.")}
 function setHistoryButtons(){document.getElementById("undoCanvas").disabled=undoStack.length===0;document.getElementById("redoCanvas").disabled=redoStack.length===0}
 function snapshot(){return canvas.toDataURL("image/png")}
 function pushUndo(){undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack.length=0;setHistoryButtons()}
 function drawSnapshot(data,callback){const image=new Image();image.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);if(callback)callback()};image.onerror=()=>setStatus("تعذر تحميل صورة اللوحة المحفوظة");image.src=data}
 async function storeProjects(){await LOVAStorage.saveProject(project);projects=await LOVAStorage.getProjects()}
 async function saveProject(){if(!project)return;if(project.previewOnly){setStatus("هذه معاينة مؤقتة؛ أنشئ مشروعاً معمارياً لحفظ عملك.");return}try{project.notes=document.getElementById("projectNotes").value;if(project.activeMode!=="decor"&&project.activeMode!=="decor3d")project.drawing=snapshot();if(project.activeMode==="decor"){project.decorObjects=decorObjects;project.decorFloor=decorFloorMaterial;}if(project.activeMode==="decor3d"&&window.LOVADecor3D)project.decor3d=window.LOVADecor3D.serialize();if(imageOriginal)project.imageOriginal=imageOriginal;project.updatedAt=new Date().toISOString();await storeProjects();setStatus("تم الحفظ على هذا الجهاز");cloudSync?.schedule()}catch(error){setStatus(error.message||"تعذّر الحفظ — صدّر نسخة JSON للاحتفاظ بعملك")}}
 function scheduleSave(){setStatus("جارٍ الحفظ…");clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveProject()},450)}
 function point(event){const rect=canvas.getBoundingClientRect();let x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height;const snap=document.getElementById("snapToggle"),activeMode=document.querySelector(".workspace-mode.active")?.dataset.mode;if(snap?.checked&&activeMode==="plan"){const step=28*canvas.width/rect.width;x=Math.round(x/step)*step;y=Math.round(y/step)*step}return{x,y}}
 function drawShape(from,to){
  ctx.save();ctx.strokeStyle=colorInput.value;ctx.fillStyle="rgba(104,119,71,.10)";ctx.lineWidth=tool==="pencil"?Math.max(1,Number(sizeInput.value)*.55):tool==="brush"?Math.max(2,Number(sizeInput.value)*1.8):tool==="marker"?Math.max(5,Number(sizeInput.value)*2.2):tool==="highlighter"?Math.max(8,Number(sizeInput.value)*3):Number(sizeInput.value);ctx.lineCap="round";ctx.lineJoin="round";if(tool==="highlighter")ctx.globalAlpha=.24;ctx.beginPath();
  const left=Math.min(from.x,to.x),top=Math.min(from.y,to.y),width=Math.abs(to.x-from.x),height=Math.abs(to.y-from.y),cx=(from.x+to.x)/2,cy=(from.y+to.y)/2;
  if(tool==="wall"){ctx.lineWidth=Math.max(10,Number(sizeInput.value)*3);ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.restore();return}
  if(tool==="door"){const radius=Math.max(18,Math.hypot(to.x-from.x,to.y-from.y));ctx.lineWidth=3;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.beginPath();ctx.arc(from.x,from.y,radius,0,Math.PI/2);ctx.stroke();ctx.restore();return}
  if(tool==="window"){ctx.lineWidth=3;const dx=to.x-from.x,dy=to.y-from.y,len=Math.max(1,Math.hypot(dx,dy)),off=5;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.moveTo(from.x-dy/len*off,from.y+dx/len*off);ctx.lineTo(to.x-dy/len*off,to.y+dx/len*off);ctx.stroke();ctx.restore();return}
  if(tool==="dimension"){ctx.lineWidth=2;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();const angle=Math.atan2(to.y-from.y,to.x-from.x),arrow=10;for(const p of [from,to]){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(angle+Math.PI*.82)*arrow,p.y+Math.sin(angle+Math.PI*.82)*arrow);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(angle-Math.PI*.82)*arrow,p.y+Math.sin(angle-Math.PI*.82)*arrow);ctx.stroke()}ctx.fillStyle="#333";ctx.font="16px sans-serif";ctx.textAlign="center";ctx.fillText((Math.hypot(to.x-from.x,to.y-from.y)/Number(document.getElementById("planScale")?.value||100)).toFixed(2)+" م",cx,cy-10);ctx.restore();return}
  if(tool==="connector"){const angle=Math.atan2(to.y-from.y,to.x-from.x),arrow=15;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.beginPath();ctx.moveTo(to.x,to.y);ctx.lineTo(to.x-Math.cos(angle-.45)*arrow,to.y-Math.sin(angle-.45)*arrow);ctx.lineTo(to.x-Math.cos(angle+.45)*arrow,to.y-Math.sin(angle+.45)*arrow);ctx.closePath();ctx.fillStyle=colorInput.value;ctx.fill();ctx.restore();return}
  if(tool==="room"||tool==="rect"||tool==="node"){ctx.rect(left,top,width,height);ctx.fill();ctx.stroke();if(tool==="room"||tool==="node"){const label=textInput.value.trim()||(tool==="room"?"غرفة":"");if(label){ctx.fillStyle=colorInput.value;ctx.font="600 18px sans-serif";ctx.textAlign="center";ctx.fillText(label,cx,cy)}}ctx.restore();return}
  if(tool==="circleNode"){ctx.ellipse(cx,cy,Math.max(8,width/2),Math.max(8,height/2),0,0,Math.PI*2);ctx.fill();ctx.stroke();const label=textInput.value.trim();if(label){ctx.fillStyle=colorInput.value;ctx.font="600 16px sans-serif";ctx.textAlign="center";ctx.fillText(label,cx,cy+5)}ctx.restore();return}
  if(tool==="line"||tool==="arrow"){ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();if(tool==="arrow"){const angle=Math.atan2(to.y-from.y,to.x-from.x),head=18;ctx.beginPath();ctx.moveTo(to.x,to.y);ctx.lineTo(to.x-Math.cos(angle-.55)*head,to.y-Math.sin(angle-.55)*head);ctx.lineTo(to.x-Math.cos(angle+.55)*head,to.y-Math.sin(angle+.55)*head);ctx.closePath();ctx.fillStyle=colorInput.value;ctx.fill()}}
  else if(tool==="ellipse"){ctx.ellipse(cx,cy,width/2,height/2,0,0,Math.PI*2);ctx.stroke()}
  else if(tool==="roundedRect"){const r=Math.min(22,width/4,height/4);ctx.roundRect(left,top,width,height,r);ctx.fill();ctx.stroke()}
  else if(tool==="triangle"){ctx.moveTo(cx,top);ctx.lineTo(left+width,top+height);ctx.lineTo(left,top+height);ctx.closePath();ctx.stroke()}
  else if(tool==="polygon"||tool==="star"){const points=tool==="star"?10:6,outer=Math.min(width,height)/2,inner=outer*.46;for(let i=0;i<points;i++){const radius=tool==="star"&&i%2?inner:outer,angle=-Math.PI/2+i*Math.PI*2/points,x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath();ctx.stroke()}
  ctx.restore()
 }
 function renderPreview(pointNow){if(!baseImage)return;drawSnapshot(baseImage,()=>{if(tool==="crop"){ctx.save();ctx.strokeStyle="#e98235";ctx.lineWidth=3;ctx.setLineDash([10,7]);ctx.strokeRect(startPoint.x,startPoint.y,pointNow.x-startPoint.x,pointNow.y-startPoint.y);ctx.restore()}else drawShape(startPoint,pointNow)})}
 function applyCrop(from,to){const x=Math.max(0,Math.floor(Math.min(from.x,to.x))),y=Math.max(0,Math.floor(Math.min(from.y,to.y))),w=Math.min(canvas.width-x,Math.floor(Math.abs(to.x-from.x))),h=Math.min(canvas.height-y,Math.floor(Math.abs(to.y-from.y)));if(w<8||h<8){setStatus("حدد مساحة أكبر لاقتصاص الصورة");return}const pixels=ctx.getImageData(x,y,w,h),temp=document.createElement("canvas");temp.width=w;temp.height=h;temp.getContext("2d").putImageData(pixels,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);const scale=Math.min(canvas.width/w,canvas.height/h),dw=w*scale,dh=h*scale;ctx.drawImage(temp,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);scheduleSave();setStatus("تم اقتصاص الصورة وحفظها")}
 function drawText(at){const value=textInput.value.trim();if(!value){hint.textContent="اكتب النص أولاً في خانة «النص المراد إضافته».";return}pushUndo();ctx.save();ctx.fillStyle=colorInput.value;ctx.font="600 "+Math.max(18,Number(sizeInput.value)*5)+"px IBM Plex Sans Arabic, sans-serif";ctx.textBaseline="top";ctx.direction="rtl";ctx.fillText(value,at.x,at.y,canvas.width-at.x);ctx.restore();scheduleSave()}
 function showMissing(){if(main)main.innerHTML="<h1>لم نعثر على المشروع</h1><p>قد تكون بياناته حُذفت من هذا المتصفح أو لم يتم فتح معرّف المشروع الصحيح. لم نغادر مساحة العمل.</p>"}

 let decorObjects=Array.isArray(project?.decorObjects)?project.decorObjects:[],selectedDecorId=null,decorDrag=null;
 let decorFloorMaterial=project?.decorFloor||"wood-light";
 const decorTextureCache=new Map();
 function decorMode(){return document.querySelector(".workspace-mode.active")?.dataset.mode==="decor"}
 function decorColor(){return document.getElementById("decorColor")?.value||"#687747"}
 function renderFloorTexture(){const tile=document.createElement("canvas"),t=tile.getContext("2d");tile.width=160;tile.height=120;const palettes={"wood-light":["#d9b98b","#bd9565"],"wood-dark":["#805638","#5f3d29"],tile:["#e5e1d7","#c9c4b8"],marble:["#eeeae1","#aaa69e"],grass:["#72915a","#557a42"],concrete:["#b9b8b2","#a4a39d"],carpet:["#b8a58d","#9b876f"]},colors=palettes[decorFloorMaterial]||palettes["wood-light"];t.fillStyle=colors[0];t.fillRect(0,0,160,120);t.strokeStyle=colors[1];t.lineWidth=2;if(decorFloorMaterial.startsWith("wood-")){for(let y=0;y<120;y+=30){t.strokeRect(0,y,160,30);t.beginPath();t.moveTo((y/30%2)*40,y);t.lineTo((y/30%2)*40,y+30);t.stroke();t.globalAlpha=.22;t.beginPath();t.moveTo(5,y+9);t.bezierCurveTo(35,y+3,60,y+16,95,y+8);t.stroke();t.globalAlpha=1}}else if(decorFloorMaterial==="tile"){for(let x=0;x<=160;x+=40){t.beginPath();t.moveTo(x,0);t.lineTo(x,120);t.stroke()}for(let y=0;y<=120;y+=40){t.beginPath();t.moveTo(0,y);t.lineTo(160,y);t.stroke()}}else if(decorFloorMaterial==="marble"){t.lineWidth=3;t.globalAlpha=.35;t.beginPath();t.moveTo(5,15);t.bezierCurveTo(45,50,80,0,155,55);t.moveTo(0,95);t.bezierCurveTo(55,60,90,120,160,85);t.stroke();t.globalAlpha=1}else if(decorFloorMaterial==="grass"){for(let i=0;i<80;i++){const x=(i*37)%160,y=(i*53)%120;t.beginPath();t.moveTo(x,y);t.lineTo(x+((i%5)-2)*3,y-5-(i%7));t.stroke()}}else if(decorFloorMaterial==="concrete"){for(let i=0;i<35;i++){const x=(i*41)%160,y=(i*29)%120;t.globalAlpha=.25;t.fillStyle=colors[1];t.fillRect(x,y,2+(i%4),2+(i%3))}t.globalAlpha=1}else{for(let y=8;y<120;y+=16){for(let x=8;x<160;x+=16){t.beginPath();t.arc(x,y,1.3,0,Math.PI*2);t.fillStyle=colors[1];t.fill()}}}return ctx.createPattern(tile,"repeat")}
 function renderDecor(){
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle=renderFloorTexture();ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.strokeStyle="rgba(104,119,71,.13)";ctx.lineWidth=1;for(let x=0;x<canvas.width;x+=28){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke()}for(let y=0;y<canvas.height;y+=28){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke()}ctx.restore();
  decorObjects.forEach(o=>{ctx.save();ctx.translate(o.x+o.w/2,o.y+o.h/2);ctx.rotate((o.rotation||0)*Math.PI/180);ctx.fillStyle=o.fill||"#d9ddcb";ctx.strokeStyle=o.stroke||"#687747";ctx.lineWidth=3;
   const x=-o.w/2,y=-o.h/2;
   if(o.type==="rug"){ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h);ctx.setLineDash([7,5]);ctx.strokeRect(x+10,y+10,o.w-20,o.h-20)}
   else if(o.type==="sofa"){ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h);ctx.beginPath();ctx.moveTo(x+o.w*.18,y);ctx.lineTo(x+o.w*.18,y+o.h);ctx.moveTo(x+o.w*.82,y);ctx.lineTo(x+o.w*.82,y+o.h);ctx.stroke()}
   else if(o.type==="bed"){ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h);ctx.fillStyle="#fff";ctx.fillRect(x+8,y+8,o.w*.34,o.h*.22);ctx.fillRect(x+o.w*.56,y+8,o.w*.34,o.h*.22)}
   else if(o.type==="table"||o.type==="cabinet"){ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h);if(o.type==="cabinet"){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(0,-y);ctx.stroke()}}
   else if(o.type==="chair"){ctx.fillRect(x+o.w*.18,y+o.h*.2,o.w*.64,o.h*.6);ctx.strokeRect(x+o.w*.18,y+o.h*.2,o.w*.64,o.h*.6);ctx.strokeRect(x+o.w*.12,y,o.w*.76,o.h*.22)}
   else if(o.type==="plant"){ctx.beginPath();ctx.arc(0,0,Math.min(o.w,o.h)*.36,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-o.w*.2,-o.h*.25);ctx.moveTo(0,0);ctx.lineTo(o.w*.2,-o.h*.25);ctx.stroke()}
   else if(o.type==="lamp"){ctx.beginPath();ctx.moveTo(0,y+o.h*.25);ctx.lineTo(0,y+o.h*.85);ctx.moveTo(-o.w*.22,y+o.h*.85);ctx.lineTo(o.w*.22,y+o.h*.85);ctx.stroke();ctx.beginPath();ctx.moveTo(-o.w*.32,y+o.h*.25);ctx.lineTo(0,y);ctx.lineTo(o.w*.32,y+o.h*.25);ctx.closePath();ctx.fill();ctx.stroke()}
   else if(o.type==="door"){ctx.beginPath();ctx.arc(x+o.w,y+o.h,o.w,Math.PI,Math.PI*1.5);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y+o.h);ctx.lineTo(x+o.w,y+o.h);ctx.stroke()}
   else if(o.type==="window"){ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(0,y+o.h);ctx.stroke()}
   else if(o.type==="wall"){ctx.fillStyle=o.fill||"#777";ctx.fillRect(x,y,o.w,o.h);ctx.strokeRect(x,y,o.w,o.h)}
   if(o.textureData){let textureImage=decorTextureCache.get(o.id);if(!textureImage){textureImage=new Image();decorTextureCache.set(o.id,textureImage);textureImage.onload=()=>{if(decorMode())renderDecor()};textureImage.src=o.textureData}if(textureImage.complete&&textureImage.naturalWidth){ctx.save();ctx.beginPath();ctx.rect(x,y,o.w,o.h);ctx.clip();ctx.globalAlpha=.78;ctx.drawImage(textureImage,x,y,o.w,o.h);ctx.restore();ctx.strokeStyle=o.stroke||"#687747";ctx.lineWidth=3;ctx.strokeRect(x,y,o.w,o.h)}}
   if(o.label){ctx.fillStyle="#34382c";ctx.font="14px sans-serif";ctx.textAlign="center";ctx.fillText(o.label,0,o.h/2+20)}
   if(o.id===selectedDecorId){ctx.setLineDash([7,5]);ctx.strokeStyle="#e98235";ctx.lineWidth=3;ctx.strokeRect(x-6,y-6,o.w+12,o.h+12);ctx.setLineDash([]);ctx.fillStyle="#e98235";ctx.beginPath();ctx.arc(x+o.w+6,y+o.h+6,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+o.w+1,y+o.h+6);ctx.lineTo(x+o.w+11,y+o.h+6);ctx.moveTo(x+o.w+6,y+o.h+1);ctx.lineTo(x+o.w+6,y+o.h+11);ctx.stroke()}
   ctx.restore();
  });
 }
 function addDecor(type,label){const defaults={wall:[220,22],door:[76,76],window:[130,24],rug:[220,140],sofa:[190,85],bed:[180,130],table:[110,75],chair:[55,60],cabinet:[100,80],plant:[60,60],lamp:[55,85]};const [w,h]=defaults[type]||[100,70];const o={id:"d-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),type,x:Math.max(20,(canvas.width-w)/2),y:Math.max(20,(canvas.height-h)/2),w,h,fill:decorColor(),stroke:"#687747",label};decorObjects.push(o);selectedDecorId=o.id;updateDecorControls();renderDecor();scheduleSave()}
 function selectedDecor(){return decorObjects.find(o=>o.id===selectedDecorId)}
 function updateDecorControls(){const o=selectedDecor(),w=document.getElementById("decorWidth"),h=document.getElementById("decorHeight"),c=document.getElementById("decorColor"),rot=document.getElementById("decorRotation"),name=document.getElementById("decorSelected");if(w)w.value=o?Math.round(o.w):"";if(h)h.value=o?Math.round(o.h):"";if(c&&o)c.value=o.fill||"#d9ddcb";if(rot)rot.value=o?Math.round(o.rotation||0):0;if(name)name.textContent=o?("العنصر المحدد: "+o.type):"حدد عنصراً من اللوحة"}
 function decorLocalPoint(o,p){const a=-(o.rotation||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=p.x-(o.x+o.w/2),dy=p.y-(o.y+o.h/2);return{x:dx*c-dy*s+o.w/2,y:dx*s+dy*c+o.h/2}}function decorHit(p){for(let i=decorObjects.length-1;i>=0;i--){const o=decorObjects[i],q=decorLocalPoint(o,p);if(q.x>=-8&&q.x<=o.w+8&&q.y>=-8&&q.y<=o.h+8)return o}return null}
 function decorPointerDown(p){const o=decorHit(p);selectedDecorId=o?.id||null;if(o){const q=decorLocalPoint(o,p),resize=q.x>=o.w-14&&q.y>=o.h-14;decorDrag={id:o.id,mode:resize?"resize":"move",dx:p.x-o.x,dy:p.y-o.y,startX:p.x,startY:p.y,startW:o.w,startH:o.h}}else decorDrag=null;updateDecorControls();renderDecor()}
 function decorPointerMove(p){if(!decorDrag)return;const o=selectedDecor();if(!o)return;if(decorDrag.mode==="resize"){const a=(o.rotation||0)*Math.PI/180,dx=p.x-decorDrag.startX,dy=p.y-decorDrag.startY,localX=dx*Math.cos(a)+dy*Math.sin(a),localY=-dx*Math.sin(a)+dy*Math.cos(a);o.w=Math.max(24,Math.min(900,decorDrag.startW+localX));o.h=Math.max(24,Math.min(900,decorDrag.startH+localY))}else{let nx=p.x-decorDrag.dx,ny=p.y-decorDrag.dy;if(document.getElementById("decorSnap")?.checked){nx=Math.round(nx/28)*28;ny=Math.round(ny/28)*28}o.x=Math.max(0,Math.min(canvas.width-o.w,nx));o.y=Math.max(0,Math.min(canvas.height-o.h,ny))}renderDecor()}
 function decorPointerUp(){if(decorDrag){decorDrag=null;scheduleSave()}}

 if(!project){showMissing();return}
 window.LOVA_CURRENT_PROJECT=project;if(project.previewOnly)setStatus("معاينة مؤقتة — التعديلات لا تُحفظ في حسابك.");window.addEventListener("lova:3d-change",event=>{if(project){project.decor3d=event.detail;scheduleSave()}});
 document.getElementById("projectTitle").textContent=project.name;document.getElementById("projectMeta").textContent=project.specialty;document.getElementById("projectNotes").value=project.notes||"";document.title=project.name+" | LOVA";ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);if(project.drawing)drawSnapshot(project.drawing);if(project.imageOriginal)imageOriginal=project.imageOriginal;
 canvas.addEventListener("pointerdown",event=>{const at=point(event);if(decorMode()){decorPointerDown(at);canvas.setPointerCapture(event.pointerId);return}if(tool==="eyedropper"){const pixel=ctx.getImageData(Math.max(0,Math.min(canvas.width-1,Math.floor(at.x))),Math.max(0,Math.min(canvas.height-1,Math.floor(at.y))),1,1).data;colorInput.value="#"+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,"0")).join("");setStatus("تم التقاط اللون");return}if(tool==="text"){drawText(at);return}drawing=true;startPoint=at;lastPoint=at;canvas.setPointerCapture(event.pointerId);pushUndo();baseImage=snapshot()});
 canvas.addEventListener("pointermove",event=>{const at=point(event);const xNode=document.getElementById("workspaceCursorX"),yNode=document.getElementById("workspaceCursorY");if(xNode)xNode.textContent=String(Math.round(at.x));if(yNode)yNode.textContent=String(Math.round(at.y));if(decorMode()){if(decorDrag)decorPointerMove(at);return}if(!drawing)return;if(["pen","pencil","brush","marker","highlighter","eraser"].includes(tool)){ctx.save();ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineTo(at.x,at.y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=tool==="eraser"?Math.max(12,Number(sizeInput.value)*3):tool==="pencil"?Math.max(1,Number(sizeInput.value)*.55):tool==="brush"?Math.max(2,Number(sizeInput.value)*1.8):tool==="marker"?Math.max(5,Number(sizeInput.value)*2.2):tool==="highlighter"?Math.max(8,Number(sizeInput.value)*3):Number(sizeInput.value);ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";ctx.globalAlpha=tool==="highlighter"?.24:tool==="marker"?.72:1;ctx.strokeStyle=colorInput.value;ctx.stroke();ctx.restore();lastPoint=at}else renderPreview(at)});
 function stopDrawing(event){if(decorMode()){decorPointerUp();return}if(!drawing)return;drawing=false;const at=point(event);if(tool==="crop"){const cropSource=baseImage;drawSnapshot(cropSource,()=>applyCrop(startPoint,at))}else if(["line","arrow","rect","roundedRect","ellipse","triangle","polygon","star","wall","door","window","room","dimension","node","circleNode","connector"].includes(tool))drawShape(startPoint,at);startPoint=null;lastPoint=null;baseImage=null;scheduleSave()}
 canvas.addEventListener("pointerleave",()=>{const x=document.getElementById("workspaceCursorX"),y=document.getElementById("workspaceCursorY");if(x)x.textContent="—";if(y)y.textContent="—"});canvas.addEventListener("pointerup",stopDrawing);canvas.addEventListener("pointercancel",stopDrawing);
 function activateTool(nextTool,modeName){tool=nextTool;document.querySelectorAll(".tool-choice[data-tool],.workspace-quick-tools [data-tool]").forEach(item=>item.classList.toggle("active",item.dataset.tool===tool));if(toolHints[tool])hint.textContent=toolHints[tool];if(project){project.activeTool=tool;project.activeMode=modeName||tool; scheduleSave()}}
 document.querySelectorAll(".tool-choice[data-tool],.workspace-quick-tools [data-tool]").forEach(button=>button.addEventListener("click",()=>activateTool(button.dataset.tool,document.querySelector(".workspace-mode.active")?.dataset.mode||"draw")));
 const modeTools={draw:"pen",plan:"wall",diagram:"node",image:"pen",decor3d:"pen",specialty:"pen"};
 function setWorkspaceMode(mode){const previous=document.querySelector(".workspace-mode.active")?.dataset.mode;if(previous!=="decor"&&mode==="decor")project.drawing=snapshot();document.querySelectorAll(".workspace-mode,.workspace-header-modes [data-mode],.workspace-specialty-tabs [data-mode]").forEach(item=>item.classList.toggle("active",item.dataset.mode===mode));const panel=document.getElementById("imageTools");if(panel)panel.hidden=mode!=="image";const planPanel=document.getElementById("planToolPanel"),diagramPanel=document.getElementById("diagramToolPanel"),decorPanel=document.getElementById("decorToolPanel"),decor3dPanel=document.getElementById("decor3dPanel"),specialtyPanel=document.getElementById("specialtyToolsPanel"),viewport=document.getElementById("decor3dViewport");if(planPanel)planPanel.hidden=mode!=="plan";if(diagramPanel)diagramPanel.hidden=mode!=="diagram";if(decorPanel)decorPanel.hidden=mode!=="decor";if(decor3dPanel)decor3dPanel.hidden=mode!=="decor3d";if(specialtyPanel)specialtyPanel.hidden=mode!=="specialty";if(viewport)viewport.hidden=mode!=="decor3d";const canvasShell=canvas.closest(".canvas-shell");if(canvasShell)canvasShell.hidden=mode==="specialty";canvas.hidden=mode==="decor3d"||mode==="specialty";window.LOVADecor3D?.setVisible(mode==="decor3d");const labels={draw:"محرر الرسم: استخدم القلم والأشكال والنصوص.",plan:"مخطط 2D: جدران وأبواب ونوافذ وغرف وقياسات تقريبية.",diagram:"المخططات: صناديق وعقد دائرية وأسهم ربط.",image:"تحرير الصور: أضف صورة واضبطها داخل المشروع.",decor:"محرر الديكور ثنائي الأبعاد: أضف العناصر والخامات ثم حددها وعدّلها.",decor3d:"استوديو 3D: أضف مجسمات، حرّكها ودوّرها وحجّمها، أو استورد نموذج GLB.",specialty:"أدوات LOVA الأصلية: اختر أداة تخصصية لفتح مساحة تحريرها."};activateTool(modeTools[mode]||"pen",mode);if(mode==="decor"){decorObjects=Array.isArray(project.decorObjects)?project.decorObjects:decorObjects;renderDecor();updateDecorControls()}else if(previous==="decor"&&project.drawing)drawSnapshot(project.drawing);hint.textContent=labels[mode]||toolHints[tool]}
 document.querySelectorAll(".workspace-mode,.workspace-header-modes [data-mode],.workspace-specialty-tabs [data-mode]").forEach(button=>button.addEventListener("click",()=>setWorkspaceMode(button.dataset.mode)));
 if(["draw","plan","diagram","image","decor","decor3d","specialty"].includes(project.activeMode))setWorkspaceMode(project.activeMode);else if(project.activeTool&&toolHints[project.activeTool])activateTool(project.activeTool,project.activeMode);

 const gridToggle=document.getElementById("gridToggle");if(gridToggle)gridToggle.addEventListener("change",()=>{canvas.style.backgroundImage=gridToggle.checked?"linear-gradient(#eff0e9 1px,transparent 1px),linear-gradient(90deg,#eff0e9 1px,transparent 1px)":"none"});
 const imageImport=document.getElementById("imageImport");
 if(imageImport)imageImport.addEventListener("change",event=>{
  const file=event.target.files&&event.target.files[0];if(!file)return;
  if(!file.type.startsWith("image/")){setStatus("الملف ليس صورة");return}
  const reader=new FileReader();reader.onload=()=>{
   const image=new Image();image.onload=()=>{
    pushUndo();ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/image.width,canvas.height/image.height),w=image.width*scale,h=image.height*scale;
    ctx.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h);imageOriginal=snapshot();project.imageOriginal=imageOriginal;scheduleSave();setWorkspaceMode("image");setStatus("أُضيفت الصورة إلى المشروع")
   };image.onerror=()=>setStatus("تعذر فتح الصورة");image.src=reader.result
  };reader.readAsDataURL(file);event.target.value=""
 });
 const adjustButton=document.getElementById("applyImageAdjust");
 if(adjustButton)adjustButton.addEventListener("click",()=>{
  pushUndo();const brightness=Number(document.getElementById("imageBrightness").value)/100,contrast=Number(document.getElementById("imageContrast").value)/100;
  const saturation=Number(document.getElementById("imageSaturation").value)/100,pixels=ctx.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
  for(let i=0;i<data.length;i+=4){let r=data[i]*brightness,g=data[i+1]*brightness,b=data[i+2]*brightness;r=(r-128)*contrast+128;g=(g-128)*contrast+128;b=(b-128)*contrast+128;const gray=.2126*r+.7152*g+.0722*b;data[i]=Math.max(0,Math.min(255,gray+(r-gray)*saturation));data[i+1]=Math.max(0,Math.min(255,gray+(g-gray)*saturation));data[i+2]=Math.max(0,Math.min(255,gray+(b-gray)*saturation))}
  ctx.putImageData(pixels,0,0);scheduleSave();setStatus("تم تطبيق تعديل الصورة وحفظه")
 });

 function transformCanvas(kind){pushUndo();const temp=document.createElement("canvas"),tctx=temp.getContext("2d");temp.width=canvas.width;temp.height=canvas.height;tctx.translate(temp.width/2,temp.height/2);if(kind==="left")tctx.rotate(-Math.PI/2);if(kind==="right")tctx.rotate(Math.PI/2);if(kind==="flip")tctx.scale(-1,1);tctx.drawImage(canvas,-canvas.width/2,-canvas.height/2);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(temp,0,0);scheduleSave();setStatus("تم تحويل الصورة داخل المشروع")}
 document.getElementById("rotateImageLeft").addEventListener("click",()=>transformCanvas("left"));document.getElementById("rotateImageRight").addEventListener("click",()=>transformCanvas("right"));document.getElementById("flipImage").addEventListener("click",()=>transformCanvas("flip"));
 document.getElementById("resetImage").addEventListener("click",()=>{if(!imageOriginal){setStatus("أضف صورة أولاً لتتمكن من استعادتها");return}pushUndo();drawSnapshot(imageOriginal,()=>{scheduleSave();setStatus("استُعيدت الصورة الأصلية")})});
 document.getElementById("undoCanvas").addEventListener("click",()=>restoreHistory(undoStack,redoStack));document.getElementById("redoCanvas").addEventListener("click",()=>restoreHistory(redoStack,undoStack));
 function restoreHistory(from,to){if(!from.length)return;to.push(snapshot());const previous=from.pop();drawSnapshot(previous,()=>{setHistoryButtons();scheduleSave()})}
 document.getElementById("clearCanvas").addEventListener("click",()=>{if(confirm("هل تريد مسح لوحة الرسم؟")){pushUndo();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);scheduleSave()}});
 document.getElementById("exportCanvas").addEventListener("click",()=>{const link=document.createElement("a");link.download=(project.name||"lova-project")+".png";link.href=canvas.toDataURL("image/png");link.click()});
 document.getElementById("exportProject").addEventListener("click",async()=>{await saveProject();const backup={format:"LOVA-PROJECT",version:1,exportedAt:new Date().toISOString(),project:{...project,drawing:snapshot()}};const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=(project.name||"lova-project").replace(/[^\p{L}\p{N}-]+/gu,"-")+".lova.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});

 function downloadFile(name,data,type){const blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200)}
 function exportName(ext){return (project.name||"lova-project").replace(/[^\\p{L}\\p{N}-]+/gu,"-")+"."+ext}
 async function exportCanvasFormat(type,ext,quality){if(!canvas)return;await saveProject();canvas.toBlob(blob=>{if(!blob){alert("تعذر إنشاء ملف الصورة بهذه الصيغة في هذا المتصفح.");return}downloadFile(exportName(ext),blob,type)},type,quality)}
 document.getElementById("downloadJpeg").addEventListener("click",()=>exportCanvasFormat("image/jpeg","jpg",.92));
 document.getElementById("downloadWebp").addEventListener("click",()=>exportCanvasFormat("image/webp","webp",.92));
 document.getElementById("downloadSvg").addEventListener("click",async()=>{await saveProject();const data=canvas.toDataURL("image/png"),svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+canvas.width+'" height="'+canvas.height+'" viewBox="0 0 '+canvas.width+' '+canvas.height+'"><image width="100%" height="100%" href="'+data+'"/></svg>';downloadFile(exportName("svg"),svg,"image/svg+xml;charset=utf-8")});
 document.getElementById("downloadTxt").addEventListener("click",async()=>{await saveProject();const lines=["LOVA — ملخص المشروع","الاسم: "+(project.name||""),"التخصص: "+(project.specialty||""),"تاريخ الإنشاء: "+(project.createdAt||""),"آخر تحديث: "+(project.updatedAt||""),"","الوصف:",project.description||project.brief||"","ملاحظات المشروع:",document.getElementById("projectNotes")?.value||project.notes||""];downloadFile(exportName("txt"),"\\uFEFF"+lines.join("\\n"),"text/plain;charset=utf-8")});
 document.getElementById("downloadCsv").addEventListener("click",async()=>{await saveProject();const rows=[["الحقل","القيمة"],["اسم المشروع",project.name||""],["التخصص",project.specialty||""],["تاريخ الإنشاء",project.createdAt||""],["آخر تحديث",project.updatedAt||""],["الوصف",project.description||project.brief||""],["الملاحظات",document.getElementById("projectNotes")?.value||project.notes||""],["وضع العمل",project.activeMode||""]];const csv="\\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\\r\\n");downloadFile(exportName("csv"),csv,"text/csv;charset=utf-8")});
 document.getElementById("downloadHtml").addEventListener("click",async()=>{await saveProject();const esc=v=>String(v??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));const html='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+esc(project.name||"LOVA")+'</title><body style="font-family:Arial,sans-serif;max-width:900px;margin:40px auto;padding:20px;line-height:2"><h1>'+esc(project.name||"مشروع LOVA")+'</h1><p><b>التخصص:</b> '+esc(project.specialty||"غير محدد")+'</p><p><b>الوصف:</b> '+esc(project.description||project.brief||"")+'</p><h2>ملاحظات المشروع</h2><p>'+esc(document.getElementById("projectNotes")?.value||project.notes||"").replace(/\\n/g,"<br>")+'</p><hr><small>تم إنشاء هذا التقرير من LOVA.</small></body></html>';downloadFile(exportName("html"),html,"text/html;charset=utf-8")});
 document.getElementById("downloadPdf").addEventListener("click",async()=>{
  await saveProject();
  const esc=v=>String(v??"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
  const notes=esc(document.getElementById("projectNotes")?.value||project.notes||"").replace(/\n/g,"<br>");
  const preview=canvas?.toDataURL("image/png")||"";
  const image=preview?'<img alt="معاينة لوحة المشروع" src="'+preview+'" style="max-width:100%;height:auto;border:1px solid #ddd">':"";
  const html='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+esc(project.name||"LOVA")+'</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:32px auto;padding:24px;line-height:1.9;color:#222}h1,h2{color:#53643a}img{margin:18px 0}@page{size:A4;margin:16mm}@media print{body{margin:0;padding:0}}</style><body><h1>'+esc(project.name||"مشروع LOVA")+'</h1><p><b>التخصص:</b> '+esc(project.specialty||"غير محدد")+'</p><p><b>الوصف:</b> '+esc(project.description||project.brief||"")+'</p><h2>معاينة اللوحة</h2>'+image+'<h2>ملاحظات المشروع</h2><p>'+notes+'</p><hr><small>تم إنشاء هذا التقرير من LOVA.</small></body></html>';
  const printWindow=window.open("","_blank");
  if(!printWindow){downloadFile(exportName("print.html"),html,"text/html;charset=utf-8");alert("منع المتصفح نافذة الطباعة؛ نزّلنا تقرير HTML. افتحه ثم اختر طباعة أو حفظ PDF.");return}
  printWindow.document.open();printWindow.document.write(html);printWindow.document.close();
  setTimeout(()=>{try{printWindow.focus();printWindow.print()}catch(error){downloadFile(exportName("print.html"),html,"text/html;charset=utf-8")}},700);
 });
 document.getElementById("downloadZip").addEventListener("click",async()=>{
  const button=document.getElementById("downloadZip");button.disabled=true;
  try{
   await saveProject();
   let JSZip=window.JSZip;
   if(!JSZip){
    JSZip=await new Promise((resolve,reject)=>{
     const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";
     script.onload=()=>resolve(window.JSZip);script.onerror=()=>reject(new Error("تعذر تحميل مكتبة ZIP المجانية. تحقق من اتصال الإنترنت."));
     document.head.append(script);
    });
   }
   if(!JSZip)throw new Error("مكتبة ZIP غير متاحة في هذا المتصفح.");
   const zip=new JSZip();
   const backup={format:"LOVA-PROJECT",version:1,exportedAt:new Date().toISOString(),project:{...project,drawing:snapshot()}};
   zip.file("project.lova.json",JSON.stringify(backup,null,2));
   zip.file("README.txt","حزمة مشروع LOVA\nافتح project.lova.json من خيار استيراد نسخة مشروع داخل مساحة العمل.\nيتضمن ملف المشروع بيانات المحررات والملفات المضمنة القابلة للاستعادة.\n");
   const preview=await new Promise(resolve=>canvas?.toBlob(resolve,"image/png"));
   if(preview)zip.file("preview.png",preview);
   const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}});
   downloadFile(exportName("zip"),blob,"application/zip");
  }catch(error){alert("تعذر إنشاء حزمة ZIP: "+(error.message||"خطأ غير معروف"))}
  finally{button.disabled=false}
 });

 document.getElementById("downloadGlb").addEventListener("click",()=>{const active=document.querySelector(".workspace-mode.active")?.dataset.mode;if(active!=="decor3d"){alert("انتقل أولاً إلى استوديو 3D ثم أعد التنزيل.");return}const btn=document.getElementById("decor3dExport");if(!window.LOVADecor3D||!btn){alert("استوديو 3D لم يجهز بعد. تحقق من اتصال الإنترنت ثم أعد المحاولة.");return}btn.click()});

 const projectTaskForm=document.getElementById("projectTaskForm"),projectTaskList=document.getElementById("projectTaskList"),projectTaskStatus=document.getElementById("projectTaskStatus");
 function renderProjectTasks(){
  if(!projectTaskList)return;
  projectTaskList.replaceChildren();
  project.tasks=Array.isArray(project.tasks)?project.tasks:[];
  if(!project.tasks.length){projectTaskList.textContent="لا توجد مهام بعد. أضف أول مهمة للمشروع.";return}
  const tasks=[...project.tasks].sort((a,b)=>(a.status==="done")-(b.status==="done")||String(a.dueDate||"9999").localeCompare(String(b.dueDate||"9999")));
  for(const task of tasks){
   const row=document.createElement("article");row.className="project-task-item"+(task.status==="done"?" done":"");
   const head=document.createElement("div");head.className="project-task-head";
   const check=document.createElement("input");check.type="checkbox";check.checked=task.status==="done";check.setAttribute("aria-label","تغيير حالة المهمة");
   check.addEventListener("change",async()=>{task.status=check.checked?"done":"todo";renderProjectTasks();await saveProject()});
   const title=document.createElement("strong");title.textContent=task.title||"مهمة دون عنوان";
   head.append(check,title);
   const meta=document.createElement("div");meta.className="project-task-meta";
   const priorities={high:"أولوية عالية",normal:"أولوية عادية",low:"أولوية منخفضة"};
   meta.textContent=(priorities[task.priority]||priorities.normal)+(task.dueDate?" • الاستحقاق: "+task.dueDate:"")+(task.details?" • "+task.details:"");
   const actions=document.createElement("div");actions.className="project-task-actions";
   const edit=document.createElement("button");edit.type="button";edit.textContent="تعديل";
   edit.addEventListener("click",async()=>{
    const next=prompt("عنوان المهمة:",task.title||"");if(!next||!next.trim())return;
    task.title=next.trim().slice(0,160);
    const details=prompt("تفاصيل المهمة:",task.details||"");if(details!==null)task.details=details.trim().slice(0,1200);
    renderProjectTasks();await saveProject();
   });
   const remove=document.createElement("button");remove.type="button";remove.textContent="حذف";
   remove.addEventListener("click",async()=>{
    if(!confirm("حذف المهمة من المشروع؟"))return;
    project.tasks=project.tasks.filter(item=>item.id!==task.id);renderProjectTasks();await saveProject();
   });
   actions.append(edit,remove);row.append(head,meta,actions);projectTaskList.append(row);
  }
 }
 renderProjectTasks();
 projectTaskForm?.addEventListener("submit",async event=>{
  event.preventDefault();
  const title=document.getElementById("projectTaskTitle").value.trim();
  if(!title)return;
  project.tasks=Array.isArray(project.tasks)?project.tasks:[];
  project.tasks.push({id:crypto.randomUUID?crypto.randomUUID():"task-"+Date.now(),title:title.slice(0,160),details:"",status:"todo",priority:document.getElementById("projectTaskPriority").value,dueDate:document.getElementById("projectTaskDue").value||null,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
  document.getElementById("projectTaskTitle").value="";document.getElementById("projectTaskDue").value="";
  renderProjectTasks();if(projectTaskStatus)projectTaskStatus.textContent="تمت إضافة المهمة إلى المشروع.";
  await saveProject();
 });
 const projectFileInput=document.getElementById("projectFileInput"),projectFileList=document.getElementById("projectFileList"),projectFileStatus=document.getElementById("projectFileStatus");
 const MAX_PROJECT_FILE_BYTES=50*1024*1024;
 const formatProjectFileSize=value=>value<1024?value+" B":value<1024*1024?(value/1024).toFixed(1)+" KB":(value/1024/1024).toFixed(1)+" MB";
 function renderProjectFiles(){
  if(!projectFileList)return;
  projectFileList.replaceChildren();
  const files=Array.isArray(project.files)?project.files:[];
  if(!files.length){projectFileList.textContent="لا توجد ملفات مرفقة بهذا المشروع بعد.";return}
  for(const file of files){
   const row=document.createElement("div");row.className="project-file-row";
   const info=document.createElement("div");info.className="project-file-info";
   const title=document.createElement("strong");title.textContent=file.name||"ملف دون اسم";
   const meta=document.createElement("small");meta.textContent=(file.type||"نوع غير معروف")+" • "+formatProjectFileSize(Number(file.size)||0);
   info.append(title,meta);
   const actions=document.createElement("div");actions.className="project-file-actions";
   const download=document.createElement("button");download.type="button";download.textContent="تنزيل";
   download.addEventListener("click",async()=>{
    try{const blob=await(await fetch(file.data)).blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name||"lova-file";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    catch(error){setStatus("تعذر تنزيل الملف: "+(error.message||"خطأ"))}
   });
   actions.append(download);
   const previewable=/^(image\/(png|jpeg|webp|gif)|application\/pdf|text\/(plain|csv))$/i.test(file.type||"");
   if(previewable){
    const preview=document.createElement("button");preview.type="button";preview.textContent="معاينة";
    preview.addEventListener("click",async()=>{
     try{const blob=await(await fetch(file.data)).blob();const url=URL.createObjectURL(blob);const opened=window.open(url,"_blank","noopener");if(!opened)setStatus("منع المتصفح نافذة المعاينة؛ استخدم زر التنزيل.");setTimeout(()=>URL.revokeObjectURL(url),60000)}
     catch(error){setStatus("تعذرت المعاينة: "+(error.message||"خطأ"))}
    });
    actions.append(preview);
   }
   const rename=document.createElement("button");rename.type="button";rename.textContent="إعادة تسمية";
   rename.addEventListener("click",async()=>{
    const next=prompt("اسم الملف الجديد:",file.name||"");if(!next||!next.trim())return;
    file.name=next.trim().slice(0,180);renderProjectFiles();await saveProject();
   });
   const remove=document.createElement("button");remove.type="button";remove.textContent="حذف";
   remove.addEventListener("click",async()=>{
    if(!confirm("حذف هذا الملف من المشروع؟"))return;
    project.files=files.filter(item=>item.id!==file.id);renderProjectFiles();await saveProject();
   });
   actions.append(rename,remove);row.append(info,actions);projectFileList.append(row);
  }
 }
 renderProjectFiles();
 projectFileInput?.addEventListener("change",async event=>{
  const selected=Array.from(event.target.files||[]);event.target.value="";
  if(!selected.length)return;
  project.files=Array.isArray(project.files)?project.files:[];
  let added=0,skipped=0;
  for(const file of selected){
   if(file.size>MAX_PROJECT_FILE_BYTES){skipped++;continue}
   try{
    const data=await new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(reader.error||new Error("تعذرت قراءة الملف."));reader.readAsDataURL(file);
    });
    project.files.push({id:crypto.randomUUID?crypto.randomUUID():"file-"+Date.now()+"-"+Math.random().toString(36).slice(2),name:file.name.slice(0,180),type:file.type||"application/octet-stream",size:file.size,data,createdAt:new Date().toISOString()});
    added++;
   }catch(error){skipped++;if(projectFileStatus)projectFileStatus.textContent=error.message||"تعذرت قراءة أحد الملفات."}
  }
  renderProjectFiles();
  if(projectFileStatus)projectFileStatus.textContent="أُضيف "+added+" ملف"+(skipped?" • تم تجاوز "+skipped+" ملف (الحد الأقصى 50 ميغابايت للملف)":"")+".";
  if(added)await saveProject();
 });
 const refreshVersionsButton=document.getElementById("refreshVersions"),versionList=document.getElementById("versionList");
 refreshVersionsButton?.addEventListener("click",async()=>{
  refreshVersionsButton.disabled=true;
  if(versionList)versionList.textContent="جارٍ تحميل سجل النسخ الخاصة بحسابك…";
  try{
   if(!cloudSync)throw new Error("خدمة المزامنة غير مهيأة.");
   await cloudSync.syncNow();
   projects=await LOVAStorage.getProjects();
   project=projects.find(item=>item.id===id)||project;
   if(!project?.remoteId)throw new Error("لم يرتبط المشروع بالسحابة بعد. سجّل الدخول وتحقق من الاتصال ثم أعد المحاولة.");
   const versions=await cloudSync.getVersions(project);
   if(!versionList)return;
   versionList.replaceChildren();
   if(!versions.length){versionList.textContent="لا توجد نسخ سابقة بعد. ستُنشأ النسخة الأولى عند حفظ تعديل سحابي جديد.";return}
   for(const version of versions){
    const row=document.createElement("div");row.className="version-entry";row.setAttribute("role","listitem");
    const info=document.createElement("div"),title=document.createElement("strong"),date=document.createElement("small");
    title.textContent="النسخة رقم "+version.version_no+" — "+(version.project_name||project.name);
    const stamp=version.source_updated_at||version.created_at;
    date.textContent=stamp?new Date(stamp).toLocaleString(document.documentElement.lang==="en"?"en":"ar",{dateStyle:"medium",timeStyle:"short"}):"تاريخ غير متاح";
    info.append(title,date);
    const restore=document.createElement("button");restore.type="button";restore.textContent="استعادة هذه النسخة";
    restore.addEventListener("click",async()=>{
     if(!confirm("سيتم استبدال محتوى المشروع الحالي بهذه النسخة. سيحتفظ النظام بنسخة من الحالة الحالية قبل الاستعادة. هل تتابع؟"))return;
     restore.disabled=true;setStatus("جارٍ استعادة النسخة المحددة…");
     try{await cloudSync.restoreVersion(project,version.id);setStatus("تمت الاستعادة وحُفظت الحالة الحالية كسجل نسخة.");location.reload()}
     catch(error){setStatus("تعذرت استعادة النسخة: "+(error.message||"خطأ غير معروف"));restore.disabled=false}
    });
    row.append(info,restore);versionList.append(row);
   }
  }catch(error){if(versionList)versionList.textContent=error.message||"تعذر تحميل سجل النسخ."}
  finally{refreshVersionsButton.disabled=false}
 });
 document.getElementById("importProject").addEventListener("change",event=>{const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=async()=>{try{const backup=JSON.parse(reader.result);if(backup.format!=="LOVA-PROJECT"||backup.version!==1||!backup.project||typeof backup.project.name!=="string")throw new Error("صيغة الملف غير مدعومة");if(!confirm("سيتم استبدال محتوى هذا المشروع بمحتوى النسخة الاحتياطية. هل تتابع؟"))return;project={...project,...backup.project,id:project.id,updatedAt:new Date().toISOString()};imageOriginal=backup.project.imageOriginal||null;if(backup.project.drawing)await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);resolve()};image.onerror=reject;image.src=backup.project.drawing});await saveProject();setStatus("تم استيراد النسخة وحفظها");document.getElementById("projectTitle").textContent=project.name;document.getElementById("projectMeta").textContent=project.specialty;document.getElementById("projectNotes").value=project.notes||"";undoStack.length=0;redoStack.length=0;setHistoryButtons()}catch(error){alert("تعذّر استيراد الملف: "+error.message)}finally{event.target.value=""}};reader.readAsText(file)});

 document.querySelectorAll("[data-decor-add]").forEach(button=>button.addEventListener("click",()=>addDecor(button.dataset.decorAdd,button.dataset.label||"")));
 const floorSelect=document.getElementById("decorFloorMaterial");if(floorSelect){floorSelect.value=decorFloorMaterial;floorSelect.addEventListener("change",event=>{decorFloorMaterial=event.target.value})}document.getElementById("applyFloorMaterial")?.addEventListener("click",()=>{decorFloorMaterial=floorSelect?.value||"wood-light";project.decorFloor=decorFloorMaterial;renderDecor();scheduleSave();setStatus("تم تطبيق خامة الأرضية وحفظها")});
 document.getElementById("decorColor")?.addEventListener("input",event=>{const o=selectedDecor();if(o){o.fill=event.target.value;renderDecor();scheduleSave()}});
 for(const field of ["decorWidth","decorHeight"])document.getElementById(field)?.addEventListener("change",event=>{const o=selectedDecor();if(!o)return;const value=Math.max(12,Math.min(900,Number(event.target.value)||12));o[field==="decorWidth"?"w":"h"]=value;renderDecor();scheduleSave()});
 document.getElementById("decorDelete")?.addEventListener("click",()=>{decorObjects=decorObjects.filter(o=>o.id!==selectedDecorId);selectedDecorId=null;updateDecorControls();renderDecor();scheduleSave()});
 document.getElementById("decorRotation")?.addEventListener("change",event=>{const o=selectedDecor();if(!o)return;o.rotation=(((Number(event.target.value)||0)%360)+360)%360;renderDecor();scheduleSave()});
 function rotateSelectedDecor(degrees){const o=selectedDecor();if(!o)return;o.rotation=(((o.rotation||0)+degrees)%360+360)%360;updateDecorControls();renderDecor();scheduleSave()}
 document.getElementById("decorRotateLeft")?.addEventListener("click",()=>rotateSelectedDecor(-15));
 document.getElementById("decorRotateRight")?.addEventListener("click",()=>rotateSelectedDecor(15));

 document.getElementById("decorTextureButton")?.addEventListener("click",()=>document.getElementById("decorTextureImport")?.click());
 document.getElementById("decorTextureImport")?.addEventListener("change",event=>{const file=event.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){setStatus("الملف ليس صورة");return}if(file.size>8*1024*1024){setStatus("حجم صورة الخامة يجب ألا يتجاوز 8 ميغابايت");event.target.value="";return}const reader=new FileReader();reader.onload=()=>{const o=selectedDecor();if(!o){setStatus("حدد عنصراً أولاً");return}o.textureData=reader.result;decorTextureCache.delete(o.id);renderDecor();scheduleSave();setStatus("تم تطبيق صورة الخامة على العنصر المحدد")};reader.readAsDataURL(file);event.target.value=""});
 document.getElementById("decorTextureClear")?.addEventListener("click",()=>{const o=selectedDecor();if(!o)return;delete o.textureData;decorTextureCache.delete(o.id);renderDecor();scheduleSave();setStatus("أزيلت صورة الخامة")});
 function moveDecorLayer(direction){const index=decorObjects.findIndex(o=>o.id===selectedDecorId);if(index<0)return;const next=Math.max(0,Math.min(decorObjects.length-1,index+direction));if(next===index)return;const [item]=decorObjects.splice(index,1);decorObjects.splice(next,0,item);renderDecor();scheduleSave();setStatus(direction>0?"نُقل العنصر إلى الأمام":"نُقل العنصر إلى الخلف")}
 document.getElementById("decorLayerUp")?.addEventListener("click",()=>moveDecorLayer(1));
 document.getElementById("decorLayerDown")?.addEventListener("click",()=>moveDecorLayer(-1));
 document.getElementById("decorDuplicate")?.addEventListener("click",()=>{const o=selectedDecor();if(!o)return;const copy={...o,id:"d-"+Date.now(),x:o.x+24,y:o.y+24};decorObjects.push(copy);selectedDecorId=copy.id;updateDecorControls();renderDecor();scheduleSave()});

 document.getElementById("projectNotes").addEventListener("input",scheduleSave);window.addEventListener("beforeunload",()=>{clearTimeout(saveTimer);saveProject()});setHistoryButtons();window.dispatchEvent(new Event("lova:project-ready"));
}
initWorkspace().catch(error=>{console.error(error);const status=document.getElementById("saveState");if(status)status.textContent="تعذرت تهيئة التخزين"});
