const params=new URLSearchParams(location.search);
const id=params.get("id");
let projects=[];
try{projects=JSON.parse(localStorage.getItem("lova.projects")||"[]")}catch{projects=[]}
let project=projects.find(item=>item.id===id);
const main=document.querySelector(".work-main");
const canvas=document.getElementById("drawingCanvas");
const ctx=canvas?.getContext("2d");
const saveState=document.getElementById("saveState");
const hint=document.getElementById("toolHint");
const colorInput=document.getElementById("brushColor");
const sizeInput=document.getElementById("brushSize");
const textInput=document.getElementById("textInput");
let tool="pen",drawing=false,startPoint=null,lastPoint=null,baseImage=null,saveTimer=null;
const undoStack=[],redoStack=[];
const toolHints={pen:"القلم الحر: اسحب بإصبعك أو الفأرة للرسم.",eraser:"الممحاة: اسحب فوق العناصر لإزالتها.",line:"الخط المستقيم: اسحب من نقطة البداية إلى النهاية.",rect:"المستطيل: اسحب لتحديد العرض والارتفاع.",ellipse:"الدائرة والبيضاوي: اسحب لتحديد حدود الشكل.",text:"النص: اكتب في خانة النص ثم انقر على موضعه في اللوحة."};
function setStatus(message){if(saveState)saveState.textContent=message}
function setHistoryButtons(){document.getElementById("undoCanvas").disabled=undoStack.length===0;document.getElementById("redoCanvas").disabled=redoStack.length===0}
function snapshot(){return canvas.toDataURL("image/png")}
function pushUndo(){undoStack.push(snapshot());if(undoStack.length>40)undoStack.shift();redoStack.length=0;setHistoryButtons()}
function drawSnapshot(data,callback){const image=new Image();image.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);if(callback)callback()};image.src=data}
function restoreHistory(from,to){if(!from.length)return;to.push(snapshot());const previous=from.pop();drawSnapshot(previous,()=>{setHistoryButtons();scheduleSave()})}
function storeProjects(){const list=projects.map(item=>item.id===project.id?project:item);localStorage.setItem("lova.projects",JSON.stringify(list));projects=list}
function saveProject(){if(!project)return;try{project.notes=document.getElementById("projectNotes").value;project.drawing=snapshot();project.updatedAt=new Date().toISOString();storeProjects();setStatus("تم الحفظ على هذا الجهاز")}catch(error){setStatus("تعذّر الحفظ — صدّر نسخة JSON للاحتفاظ بعملك")}}
function scheduleSave(){setStatus("جارٍ الحفظ…");clearTimeout(saveTimer);saveTimer=setTimeout(saveProject,450)}
function point(event){const rect=canvas.getBoundingClientRect();return{x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height}}
function drawShape(from,to,preview=false){ctx.save();ctx.strokeStyle=colorInput.value;ctx.lineWidth=Number(sizeInput.value);ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();if(tool==="line"){ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y)}else if(tool==="rect"){ctx.rect(from.x,from.y,to.x-from.x,to.y-from.y)}else{const rx=(to.x-from.x)/2,ry=(to.y-from.y)/2;ctx.ellipse(from.x+rx,from.y+ry,Math.abs(rx),Math.abs(ry),0,0,Math.PI*2)}ctx.stroke();ctx.restore()}
function renderPreview(pointNow){if(!baseImage)return;drawSnapshot(baseImage,()=>drawShape(startPoint,pointNow,true))}
function drawText(at){const value=textInput.value.trim();if(!value){hint.textContent="اكتب النص أولاً في خانة «النص المراد إضافته».";return}pushUndo();ctx.save();ctx.fillStyle=colorInput.value;ctx.font="600 "+Math.max(18,Number(sizeInput.value)*5)+"px IBM Plex Sans Arabic, sans-serif";ctx.textBaseline="top";ctx.direction="rtl";ctx.fillText(value,at.x,at.y,canvas.width-at.x);ctx.restore();scheduleSave()}
function showMissing(){if(main)main.innerHTML='<h1>لم نعثر على المشروع</h1><p>قد تكون بياناته حُذفت من هذا المتصفح أو لم يتم فتح رابط المشروع الصحيح.</p><a class="button button-primary" href="./create.html">إنشاء مشروع</a>'}
if(!project){showMissing()}else{
  document.getElementById("projectTitle").textContent=project.name;
  document.getElementById("projectMeta").textContent=project.specialty;
  document.getElementById("projectNotes").value=project.notes||"";
  document.title=project.name+" | LOVA";
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
  if(project.drawing)drawSnapshot(project.drawing);
  canvas.addEventListener("pointerdown",event=>{
    const at=point(event);
    if(tool==="text"){drawText(at);return}
    drawing=true;startPoint=at;lastPoint=at;canvas.setPointerCapture(event.pointerId);pushUndo();baseImage=snapshot();
  });
  canvas.addEventListener("pointermove",event=>{
    if(!drawing)return;const at=point(event);
    if(tool==="pen"||tool==="eraser"){
      ctx.save();ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineTo(at.x,at.y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=tool==="eraser"?Math.max(12,Number(sizeInput.value)*3):Number(sizeInput.value);ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";ctx.strokeStyle=colorInput.value;ctx.stroke();ctx.restore();lastPoint=at;
    }else{renderPreview(at)}
  });
  function stopDrawing(event){if(!drawing)return;drawing=false;const at=point(event);if(["line","rect","ellipse"].includes(tool))drawShape(startPoint,at);startPoint=null;lastPoint=null;baseImage=null;scheduleSave()}
  canvas.addEventListener("pointerup",stopDrawing);canvas.addEventListener("pointercancel",stopDrawing);
  document.querySelectorAll(".tool-choice[data-tool]").forEach(button=>button.addEventListener("click",()=>{tool=button.dataset.tool;document.querySelectorAll(".tool-choice[data-tool]").forEach(item=>item.classList.toggle("active",item===button));hint.textContent=toolHints[tool]}));
  document.getElementById("undoCanvas").addEventListener("click",()=>restoreHistory(undoStack,redoStack));
  document.getElementById("redoCanvas").addEventListener("click",()=>restoreHistory(redoStack,undoStack));
  document.getElementById("clearCanvas").addEventListener("click",()=>{if(confirm("هل تريد مسح لوحة الرسم؟")){pushUndo();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);scheduleSave()}});
  document.getElementById("exportCanvas").addEventListener("click",()=>{const link=document.createElement("a");link.download=(project.name||"lova-project")+".png";link.href=canvas.toDataURL("image/png");link.click()});
  document.getElementById("exportProject").addEventListener("click",()=>{saveProject();const backup={format:"LOVA-PROJECT",version:1,exportedAt:new Date().toISOString(),project:{...project,drawing:snapshot()}};const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=(project.name||"lova-project").replace(/[^\p{L}\p{N}-]+/gu,"-")+".lova.json";link.click();URL.revokeObjectURL(url)});
  document.getElementById("importProject").addEventListener("change",event=>{const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const backup=JSON.parse(reader.result);if(backup.format!=="LOVA-PROJECT"||backup.version!==1||!backup.project||typeof backup.project.name!=="string")throw new Error("صيغة الملف غير مدعومة");if(!confirm("سيتم استبدال محتوى هذا المشروع بمحتوى النسخة الاحتياطية. هل تتابع؟"))return;project={...project,...backup.project,id:project.id,updatedAt:new Date().toISOString()};if(backup.project.drawing)drawSnapshot(backup.project.drawing,()=>{saveProject();setStatus("تم استيراد النسخة وحفظها")});else{saveProject();setStatus("تم استيراد بيانات المشروع")};document.getElementById("projectTitle").textContent=project.name;document.getElementById("projectMeta").textContent=project.specialty;document.getElementById("projectNotes").value=project.notes||"";undoStack.length=0;redoStack.length=0;setHistoryButtons()}catch(error){alert("تعذّر استيراد الملف: "+error.message)}finally{event.target.value=""}};reader.readAsText(file)});
  document.getElementById("projectNotes").addEventListener("input",scheduleSave);
  window.addEventListener("beforeunload",()=>{clearTimeout(saveTimer);saveProject()});
  setHistoryButtons();
}