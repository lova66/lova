import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("interior design has a dedicated SketchUp workbench and isolated project snapshot", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /id:"interiorSketchUp",name:"LOVA Interior SketchUp Studio"/);
  assert.match(source, /function showSketchUpStudio\(editorId="sketchup"\)/);
  assert.match(source, /const interiorMode=editorId==="interiorSketchUp"/);
  assert.match(source, /const prior=saved\(editorId\)/);
  assert.match(source, /interiorMode\?"-interior-sketchup":""/);
  assert.match(source, /activeEditorId==="sketchup"\|\|activeEditorId==="interiorSketchUp"/);
  assert.match(source, /editor.kind==="interiorSketchUp"\)showSketchUpStudio\("interiorSketchUp"\)/);
  assert.match(source, /name:"SketchUp",editor:"interiorSketchUp"/);
  assert.match(source, /نمذجة فراغات التصميم الداخلي/);
});

test("interior SketchUp is not presented as the commercial SketchUp application", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /هذه ليست نسخاً أصلية من البرامج التجارية/);
  assert.match(source, /قائمة مرجعية وليست دليلاً على دمجها أو تشغيلها/);
});

test("interior SketchUp exposes room dimensions, optional ceiling and furniture placement controls", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /addInteriorSketchUpRoom, addInteriorSketchUpFurniture/);
  assert.match(source, /إنشاء غرفة داخلية كاملة/);
  assert.match(source, /إضافة قطعة أثاث/);
  assert.match(source, /عرض الغرفة/);
  assert.match(source, /سماكة الجدار/);
  assert.match(source, /إضافة سقف/);
  assert.match(source, /أريكة/);
  assert.match(source, /خزانة/);
});

test("interior SketchUp exposes real wall-opening controls and calls the geometric cutter", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /cutInteriorSketchUpWallOpening/);
  assert.match(source, /إنشاء فتحة فعلية في الجدار/);
  assert.match(source, /الجدار المراد فتحه/);
  assert.match(source, /نوع الفتحة/);
  assert.match(source, /ارتفاع جلسة النافذة/);
});

test("interior SketchUp exposes finish presets and detailed furniture assembly controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/INTERIOR_FINISH_LIBRARY/);
 assert.match(source,/applyInteriorFinish/);
 assert.match(source,/إكساؤه|الخامة الداخلية/);
 assert.match(source,/تطبيق الخامة على العنصر المحدد/);
 assert.match(source,/addInteriorFurnitureDetails/);
 assert.match(source,/إضافة تفاصيل ومكوّنات الأثاث/);
});

test("interior SketchUp allows unrestricted per-element custom colors and material properties",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/customFinishColor=input\("color"/);
 assert.match(source,/تطبيق لون وخامة مخصصة/);
 assert.match(source,/color:customFinishColor\.value/);
 assert.match(source,/finishTarget\.value/);
 assert.match(source,/خشونة الخامة المخصصة/);
 assert.match(source,/معدنية الخامة المخصصة/);
 assert.match(source,/يمكنك اختيار لون مختلف لكل عنصر/);
});

test("interior SketchUp exposes furniture rotation, alignment and gap measurement controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/rotateSketchUpEntityZ/);
 assert.match(source,/alignSketchUpEntities/);
 assert.match(source,/measureSketchUpEntityGap/);
 assert.match(source,/تدوير قطعة الأثاث/);
 assert.match(source,/محاذاة العنصرين/);
 assert.match(source,/قياس المسافة بين العنصرين/);
 assert.match(source,/transformTarget/);
 assert.match(source,/alignSource/);
 assert.match(source,/alignTarget/);
 assert.match(source,/alignReferenceEdge/);
 assert.match(source,/sourceEdge:alignEdge\.value,targetEdge:alignReferenceEdge\.value/);
});

test("interior SketchUp exposes safe furniture assembly repositioning controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/moveInteriorFurnitureAssembly/);
 assert.match(source,/نقل قطعة الأثاث مع جميع أجزائها/);
 assert.match(source,/موضع الأثاث الجديد X/);
 assert.match(source,/موضع الأثاث الجديد Y/);
 assert.match(source,/موضع الأثاث الجديد Z/);
 assert.match(source,/picker===transformTarget/);
});

test("interior SketchUp exposes editable rug curtain TV stand and bookshelf controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/addInteriorDecorItem/);
 assert.match(source,/\["rug","سجادة"\]/);
 assert.match(source,/\["curtain","ستارة"\]/);
 assert.match(source,/\["tvStand","وحدة تلفاز"\]/);
 assert.match(source,/\["bookshelf","مكتبة"\]/);
 assert.match(source,/إضافة عنصر ديكور قابل للتحرير/);
 assert.match(source,/لون عنصر الديكور/);
 assert.match(source,/عرض عنصر الديكور/);
});

test("interior SketchUp exposes editable point spot and ambient scene lighting controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/addSketchUpLight/);
 assert.match(source,/updateSketchUpLight/);
 assert.match(source,/removeSketchUpLight/);
 assert.match(source,/إضافة مصدر إضاءة للمشهد/);
 assert.match(source,/تحديث مصدر الإضاءة المحدد/);
 assert.match(source,/حذف مصدر الإضاءة المحدد/);
 assert.match(source,/لون الإضاءة الحر/);
 assert.match(source,/مدى الإضاءة/);
});

test("interior SketchUp allows independently recoloring furniture and decor subcomponents",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/e\.id\.startsWith\("interior-furniture-"\)\|\|e\.id\.startsWith\("interior-decor-"\)/);
 assert.match(source,/لون حر للعنصر/);
 assert.match(source,/تطبيق لون وخامة مخصصة/);
});

test("interior SketchUp exposes spot direction vector and cone angle controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/اتجاه الضوء X/);
 assert.match(source,/اتجاه الضوء Y/);
 assert.match(source,/اتجاه الضوء Z/);
 assert.match(source,/زاوية انتشار الضوء/);
});

test("interior SketchUp exposes automatic ceiling light distribution controls",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/distributeInteriorCeilingLights/);
 assert.match(source,/توزيع إضاءة السقف تلقائياً/);
 assert.match(source,/صفوف الإضاءة/);
 assert.match(source,/أعمدة الإضاءة/);
 assert.match(source,/هامش التوزيع/);
});

test("interior SketchUp exposes optional editable door and window frame assemblies",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/addInteriorOpeningAssembly/);
 assert.match(source,/تركيب إطار الباب أو النافذة/);
 assert.match(source,/لون الإطار/);
 assert.match(source,/لون الزجاج/);
 assert.match(source,/سماكة الضلفة والزجاج/);
});

test("the five remaining interior-design programs open separate LOVA workbenches",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 for(const id of ["interiorRevit","blender","enscape","twinmotion","chiefArchitect"]){
  assert.match(source,new RegExp('id:"'+id+'"'));
  assert.match(source,new RegExp('specialties:\\["interior-design"\\]'));
 }
 for(const name of ["Revit","Blender","Enscape","Twinmotion","Chief Architect"])assert.ok(source.includes(name));
 assert.match(source,/showRevitStudio\("interiorRevit","Revit"\)/);
 assert.match(source,/show3dsMaxStudio\("blender","Blender"\)/);
 assert.match(source,/showRenderStudio\("enscape","Enscape"\)/);
 assert.match(source,/showRenderStudio\("twinmotion","Twinmotion"\)/);
 assert.match(source,/showArchicadStudio\("chiefArchitect","Chief Architect"\)/);
 assert.match(source,/saved\(editorId\)/);
});
test("interior Revit, Blender, Enscape, Twinmotion and Chief Architect persist independent project state",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/activeEditorId==="revit"\|\|activeEditorId==="interiorRevit"/);
 assert.match(source,/activeEditorId==="max3d"\|\|activeEditorId==="blender"/);
 assert.match(source,/\["render","enscape","twinmotion"\]\.includes\(activeEditorId\)/);
 assert.match(source,/activeEditorId==="archicad"\|\|activeEditorId==="chiefArchitect"/);
 assert.match(source,/saved\(editorId\)\.camera/);
});
test("commercial software names are presented as LOVA workflows rather than embedded commercial applications",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/لا يشغّل البرنامج التجاري الأصلي/);
 assert.match(source,/لا يدّعي رندر GPU فوتوغرافياً/);
 assert.match(source,/بيئة BIM للتصميم الداخلي/);
});

test("Blender workbench exposes adjustable mesh resolution for sphere and cylinder primitives",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/دقة الشبكة \(8–128\)/);
 assert.match(source,/segments:Number\(segments\.value\)/);
 assert.match(source,/max:"128"/);
});
