async function initWorkspace(){
 const params=new URLSearchParams(location.search),id=params.get("id");await LOVAStorage.init();let projects=await LOVAStorage.getProjects();let project=projects.find(item=>item.id===id);
 const main=document.querySelector(".work-main"),canvas=document.getElementById("drawingCanvas"),ctx=canvas?.getContext("2d"),saveState=document.getElementById("saveState"),hint=document.getElementById("toolHint"),colorInput=document.getElementById("brushColor"),sizeInput=document.getElementById("brushSize"),textInput=document.getElementById("textInput");
 let tool="pen",drawing=false,startPoint=null,lastPoint=null,baseImage=null,saveTimer=null;const undoStack=[],redoStack=[];
 const toolHints={pen:"القلم الحر: اسحب بإصبعك أو الفأرة للرسم.",eraser:"الممحاة: اسحب فوق العناصر لإزالتها.",line:"الخط المستقيم: اسحب من نقطة البداية إلى النهاية.",rect:"المستطيل: اسحب لتحديد العرض والارتفاع.",ellipse:"الدائرة والبيضاوي: اسحب لتحديد حدود الشكل.",text:"النص: اكتب في خانة النص ثم انقر على موضعه في اللوحة.",wall:"الجدار: اسحب لتحديد مسار الجدار.",door:"الباب: اسحب لتحديد فتحة الباب واتجاه فتحه.",window:"النافذة: اسحب لتحديد عرض النافذة.",room:"الغرفة: اسحب لرسم حدود الغرفة.",dimension:"القياس: اسحب بين نقطتين لإظهار قياس تقريبي بالمتر.",node:"الصندوق: اسحب لإنشاء عقدة مخطط.",circleNode:"العقدة الدائرية: اسحب لإنشاء دائرة.",connector:"السهم الرابط: اسحب من نقطة إلى أخرى."};


 function setStatus(message){if(saveState)saveState.textContent=message}
 function setHistoryButtons(){document.getElementById("undoCanvas").disabled=undoStack.length===0;document.getElementById("redoCanvas").disabled=redoStack.length===0}
 function snapshot(){return canvas.toDataURL("image/png")}
 function pushUndo(){undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack.length=0;setHistoryButtons()}
 function drawSnapshot(data,callback){const image=new Image();image.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);if(callback)callback()};image.onerror=()=>setStatus("تعذر تحميل صورة اللوحة المحفوظة");image.src=data}
 async function storeProjects(){await LOVAStorage.saveProject(project);projects=await LOVAStorage.getProjects()}
 async function saveProject(){if(!project)return;try{project.notes=document.getElementById("projectNotes").value;project.drawing=snapshot();project.updatedAt=new Date().toISOString();await storeProjects();setStatus("تم الحفظ على هذا الجهاز")}catch(error){setStatus(error.message||"تعذّر الحفظ — صدّر نسخة JSON للاحتفاظ بعملك")}}
 function scheduleSave(){setStatus("جارٍ الحفظ…");clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveProject()},450)}
 function point(event){const rect=canvas.getBoundingClientRect();return{x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height}}
 function drawShape(from,to){
  ctx.save();ctx.strokeStyle=colorInput.value;ctx.fillStyle="rgba(104,119,71,.10)";ctx.lineWidth=Number(sizeInput.value);ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
  const left=Math.min(from.x,to.x),top=Math.min(from.y,to.y),width=Math.abs(to.x-from.x),height=Math.abs(to.y-from.y),cx=(from.x+to.x)/2,cy=(from.y+to.y)/2;
  if(tool==="wall"){ctx.lineWidth=Math.max(10,Number(sizeInput.value)*3);ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.restore();return}
  if(tool==="door"){const radius=Math.max(18,Math.hypot(to.x-from.x,to.y-from.y));ctx.lineWidth=3;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.beginPath();ctx.arc(from.x,from.y,radius,0,Math.PI/2);ctx.stroke();ctx.restore();return}
  if(tool==="window"){ctx.lineWidth=3;const dx=to.x-from.x,dy=to.y-from.y,len=Math.max(1,Math.hypot(dx,dy)),off=5;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.moveTo(from.x-dy/len*off,from.y+dx/len*off);ctx.lineTo(to.x-dy/len*off,to.y+dx/len*off);ctx.stroke();ctx.restore();return}
  if(tool==="dimension"){ctx.lineWidth=2;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();const angle=Math.atan2(to.y-from.y,to.x-from.x),arrow=10;for(const p of [from,to]){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(angle+Math.PI*.82)*arrow,p.y+Math.sin(angle+Math.PI*.82)*arrow);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(angle-Math.PI*.82)*arrow,p.y+Math.sin(angle-Math.PI*.82)*arrow);ctx.stroke()}ctx.fillStyle="#333";ctx.font="16px sans-serif";ctx.textAlign="center";ctx.fillText((Math.hypot(to.x-from.x,to.y-from.y)/Number(document.getElementById("planScale")?.value||100)).toFixed(2)+" م",cx,cy-10);ctx.restore();return}
  if(tool==="connector"){const angle=Math.atan2(to.y-from.y,to.x-from.x),arrow=15;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.beginPath();ctx.moveTo(to.x,to.y);ctx.lineTo(to.x-Math.cos(angle-.45)*arrow,to.y-Math.sin(angle-.45)*arrow);ctx.lineTo(to.x-Math.cos(angle+.45)*arrow,to.y-Math.sin(angle+.45)*arrow);ctx.closePath();ctx.fillStyle=colorInput.value;ctx.fill();ctx.restore();return}
  if(tool==="room"||tool==="rect"||tool==="node"){ctx.rect(left,top,width,height);ctx.fill();ctx.stroke();if(tool==="room"||tool==="node"){const label=textInput.value.trim()||(tool==="room"?"غرفة":"");if(label){ctx.fillStyle=colorInput.value;ctx.font="600 18px sans-serif";ctx.textAlign="center";ctx.fillText(label,cx,cy)}}ctx.restore();return}
  if(tool==="circleNode"){ctx.ellipse(cx,cy,Math.max(8,width/2),Math.max(8,height/2),0,0,Math.PI*2);ctx.fill();ctx.stroke();const label=textInput.value.trim();if(label){ctx.fillStyle=colorInput.value;ctx.font="600 16px sans-serif";ctx.textAlign="center";ctx.fillText(label,cx,cy+5)}ctx.restore();return}
  if(tool==="line"){ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y)}else if(tool==="ellipse"){ctx.ellipse(cx,cy,width/2,height/2,0,0,Math.PI*2)}
  ctx.stroke();ctx.restore()
 }
 function renderPreview(pointNow){if(!baseImage)return;drawSnapshot(baseImage,()=>drawShape(startPoint,pointNow))}
 function drawText(at){const value=textInput.value.trim();if(!value){hint.textContent="اكتب النص أولاً في خانة «النص المراد إضافته».";return}pushUndo();ctx.save();ctx.fillStyle=colorInput.value;ctx.font="600 "+Math.max(18,Number(sizeInput.value)*5)+"px IBM Plex Sans Arabic, sans-serif";ctx.textBaseline="top";ctx.direction="rtl";ctx.fillText(value,at.x,at.y,canvas.width-at.x);ctx.restore();scheduleSave()}
 function showMissing(){if(main)main.innerHTML="<h1>لم نعثر على المشروع</h1><p>قد تكون بياناته حُذفت من هذا المتصفح أو لم يتم فتح معرّف المشروع الصحيح. لم نغادر مساحة العمل.</p>"}
 if(!project){showMissing();return}
 document.getElementById("projectTitle").textContent=project.name;document.getElementById("projectMeta").textContent=project.specialty;document.getElementById("projectNotes").value=project.notes||"";document.title=project.name+" | LOVA";ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);if(project.drawing)drawSnapshot(project.drawing);
 canvas.addEventListener("pointerdown",event=>{const at=point(event);if(tool==="text"){drawText(at);return}drawing=true;startPoint=at;lastPoint=at;canvas.setPointerCapture(event.pointerId);pushUndo();baseImage=snapshot()});
 canvas.addEventListener("pointermove",event=>{if(!drawing)return;const at=point(event);if(tool==="pen"||tool==="eraser"){ctx.save();ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineTo(at.x,at.y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=tool==="eraser"?Math.max(12,Number(sizeInput.value)*3):Number(sizeInput.value);ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";ctx.strokeStyle=colorInput.value;ctx.stroke();ctx.restore();lastPoint=at}else renderPreview(at)});
 function stopDrawing(event){if(!drawing)return;drawing=false;const at=point(event);if(["line","rect","ellipse","wall","door","window","room","dimension","node","circleNode","connector"].includes(tool))drawShape(startPoint,at);startPoint=null;lastPoint=null;baseImage=null;scheduleSave()}
 canvas.addEventListener("pointerup",stopDrawing);canvas.addEventListener("pointercancel",stopDrawing);
 function activateTool(nextTool,modeName){tool=nextTool;document.querySelectorAll(".tool-choice[data-tool]").forEach(item=>item.classList.toggle("active",item.dataset.tool===tool));if(toolHints[tool])hint.textContent=toolHints[tool];if(project){project.activeTool=tool;project.activeMode=modeName||tool; scheduleSave()}}
 document.querySelectorAll(".tool-choice[data-tool]").forEach(button=>button.addEventListener("click",()=>activateTool(button.dataset.tool,document.querySelector(".workspace-mode.active")?.dataset.mode||"draw")));
 const modeTools={draw:"pen",plan:"wall",diagram:"node",image:"pen"};
 function setWorkspaceMode(mode){document.querySelectorAll(".workspace-mode").forEach(item=>item.classList.toggle("active",item.dataset.mode===mode));const panel=document.getElementById("imageTools");if(panel)panel.hidden=mode!=="image";const planPanel=document.getElementById("planToolPanel"),diagramPanel=document.getElementById("diagramToolPanel");if(planPanel)planPanel.hidden=mode!=="plan";if(diagramPanel)diagramPanel.hidden=mode!=="diagram";const labels={draw:"محرر الرسم: استخدم القلم والأشكال والنصوص.",plan:"مخطط 2D: جدران وأبواب ونوافذ وغرف وقياسات تقريبية.",diagram:"المخططات: صناديق وعقد دائرية وأسهم ربط.",image:"تحرير الصور: أضف صورة واضبطها داخل المشروع."};activateTool(modeTools[mode]||"pen",mode);hint.textContent=labels[mode]||toolHints[tool]}
 document.querySelectorAll(".workspace-mode").forEach(button=>button.addEventListener("click",()=>setWorkspaceMode(button.dataset.mode)));
 if(["draw","plan","diagram","image"].includes(project.activeMode))setWorkspaceMode(project.activeMode);else if(project.activeTool&&toolHints[project.activeTool])activateTool(project.activeTool,project.activeMode);

 const gridToggle=document.getElementById("gridToggle");if(gridToggle)gridToggle.addEventListener("change",()=>{canvas.style.backgroundImage=gridToggle.checked?"linear-gradient(#eff0e9 1px,transparent 1px),linear-gradient(90deg,#eff0e9 1px,transparent 1px)":"none"});
 const imageImport=document.getElementById("imageImport");
 if(imageImport)imageImport.addEventListener("change",event=>{
  const file=event.target.files&&event.target.files[0];if(!file)return;
  if(!file.type.startsWith("image/")){setStatus("الملف ليس صورة");return}
  const reader=new FileReader();reader.onload=()=>{
   const image=new Image();image.onload=()=>{
    pushUndo();ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
    const scale=Math.min(canvas.width/image.width,canvas.height/image.height),w=image.width*scale,h=image.height*scale;
    ctx.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h);scheduleSave();setWorkspaceMode("image");setStatus("أُضيفت الصورة إلى المشروع")
   };image.onerror=()=>setStatus("تعذر فتح الصورة");image.src=reader.result
  };reader.readAsDataURL(file);event.target.value=""
 });
 const adjustButton=document.getElementById("applyImageAdjust");
 if(adjustButton)adjustButton.addEventListener("click",()=>{
  pushUndo();const brightness=Number(document.getElementById("imageBrightness").value)/100,contrast=Number(document.getElementById("imageContrast").value)/100;
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
  for(let i=0;i<data.length;i+=4){for(let c=0;c<3;c++){let value=data[i+c]*brightness;value=(value-128)*contrast+128;data[i+c]=Math.max(0,Math.min(255,value))}}
  ctx.putImageData(pixels,0,0);scheduleSave();setStatus("تم تطبيق تعديل الصورة وحفظه")
 });

 document.getElementById("undoCanvas").addEventListener("click",()=>restoreHistory(undoStack,redoStack));document.getElementById("redoCanvas").addEventListener("click",()=>restoreHistory(redoStack,undoStack));
 function restoreHistory(from,to){if(!from.length)return;to.push(snapshot());const previous=from.pop();drawSnapshot(previous,()=>{setHistoryButtons();scheduleSave()})}
 document.getElementById("clearCanvas").addEventListener("click",()=>{if(confirm("هل تريد مسح لوحة الرسم؟")){pushUndo();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);scheduleSave()}});
 document.getElementById("exportCanvas").addEventListener("click",()=>{const link=document.createElement("a");link.download=(project.name||"lova-project")+".png";link.href=canvas.toDataURL("image/png");link.click()});
 document.getElementById("exportProject").addEventListener("click",async()=>{await saveProject();const backup={format:"LOVA-PROJECT",version:1,exportedAt:new Date().toISOString(),project:{...project,drawing:snapshot()}};const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=(project.name||"lova-project").replace(/[^\p{L}\p{N}-]+/gu,"-")+".lova.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 document.getElementById("importProject").addEventListener("change",event=>{const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=async()=>{try{const backup=JSON.parse(reader.result);if(backup.format!=="LOVA-PROJECT"||backup.version!==1||!backup.project||typeof backup.project.name!=="string")throw new Error("صيغة الملف غير مدعومة");if(!confirm("سيتم استبدال محتوى هذا المشروع بمحتوى النسخة الاحتياطية. هل تتابع؟"))return;project={...project,...backup.project,id:project.id,updatedAt:new Date().toISOString()};if(backup.project.drawing)await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);resolve()};image.onerror=reject;image.src=backup.project.drawing});await saveProject();setStatus("تم استيراد النسخة وحفظها");document.getElementById("projectTitle").textContent=project.name;document.getElementById("projectMeta").textContent=project.specialty;document.getElementById("projectNotes").value=project.notes||"";undoStack.length=0;redoStack.length=0;setHistoryButtons()}catch(error){alert("تعذّر استيراد الملف: "+error.message)}finally{event.target.value=""}};reader.readAsText(file)});
 document.getElementById("projectNotes").addEventListener("input",scheduleSave);window.addEventListener("beforeunload",()=>{clearTimeout(saveTimer);saveProject()});setHistoryButtons();
}
initWorkspace().catch(error=>{console.error(error);const status=document.getElementById("saveState");if(status)status.textContent="تعذرت تهيئة التخزين"});
