import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
test("program switcher is available across every specialty, not architecture only",()=>{
  assert.match(source,/function enterProgramChrome\(editor,target\)/);
  assert.match(source,/specialtyEditors\(\)\.forEach\(item=>switchSelect\.append/);
  assert.match(source,/تبديل البرنامج/);
  assert.doesNotMatch(source,/if\(architectureIds\.has\(editor\.id\)/);
});
test("software reference list includes all 24 LOVA specialties",()=>{
  const keys=["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"];
  const start=source.indexOf("const recognizedSoftwareBySpecialty=");
  const end=source.indexOf("function ensureProgramSwitcherStyles",start);
  const catalog=source.slice(start,end);
  for(const key of keys)assert.ok(catalog.includes(key),key);
});
test("external software names are clearly marked as references, not embedded apps",()=>{
  assert.match(source,/أسماء البرامج الأصلية كما تُكتب رسمياً/);
  assert.match(source,/ليست دليلاً على دمجها أو تشغيلها داخل LOVA/);
  for(const name of ["AutoCAD","Revit","3ds Max","SketchUp","Rhino + Grasshopper","Adobe Photoshop","Adobe Illustrator","KiCad","QGIS","Godot","DaVinci Resolve"])assert.ok(source.includes(name),name);
});

test("the 24-specialty catalog preserves the user-provided legacy and current software names",()=>{
  const names=[
    "AutoCAD","3ds Max","SketchUp","Revit","Rhino + Grasshopper","Archicad","Twinmotion","Enscape","D5",
    "3ds Max + V-Ray","Blender","Chief Architect","ETABS","SAP2000","Civil 3D","Tekla Structures","InfraWorks","Robot Structural Analysis",
    "ArcGIS","Lumion","Land F/X","Vectorworks Landmark","Adobe Photoshop","Adobe Illustrator","Adobe InDesign","CorelDRAW","Affinity Designer","Figma","Canva Pro",
    "VS Code","Visual Studio","IntelliJ","Android Studio","Git","Cursor","Windsurf","Flutter","Docker","GitHub Copilot",
    "QGIS","Excel","SPSS","CropWatch","DSSAT","Google Earth Engine","Complete Anatomy","MATLAB","Visible Body","3D Organon","Anki","Research tools حديثة",
    "ChemDraw","OriginLab","Avogadro","Python (SciPy)","Jupyter","Gaussian","ORCA","SolidWorks","ANSYS","Fusion 360","Onshape","FreeCAD","Siemens NX",
    "MATLAB / Simulink","Multisim","Proteus","AutoCAD Electrical","KiCad","LTspice","Fusion Electronics","LabVIEW","Arena Simulation","Minitab","FlexSim",
    "EPANET","HOMER","RETScreen","OpenLCA","KeyShot","Rhino","CLO 3D","Marvelous Designer","Browzwear","Lightroom","Capture One","Darktable","Affinity Photo",
    "Procreate","Clip Studio Paint","Krita","Adobe Premiere Pro","After Effects","DaVinci Resolve","Final Cut Pro","Unreal Engine","PowerPoint","Moodle",
    "Articulate Storyline","H5P","Notion","Unity","Godot","Unreal Engine 5","Cascadeur","Power BI","Google Analytics","Meta Business Suite","CarSim","ArcGIS Pro","CityEngine"
  ];
  const start=source.indexOf("const recognizedSoftwareBySpecialty=");
  const end=source.indexOf("function ensureProgramSwitcherStyles",start);
  const catalog=source.slice(start,end);
  for(const name of names)assert.ok(catalog.includes(name),name);
});
test("architecture program picker routes every listed program to a named LOVA workbench and discloses limitations",()=>{
  assert.match(source,/function architectureProgramCard\(editor\)/);
  assert.match(source,/اختيار برنامج العمل للهندسة المعمارية/);
  assert.match(source,/Rhino \+ Grasshopper/);
  assert.match(source,/Twinmotion/);
  assert.match(source,/ليست نسخاً أصلية من البرامج التجارية/);
  for(const editor of ["drafting","model3d","sketchup","archicad","render"])assert.ok(source.includes('editor:"'+editor+'"'),editor);
});

test("architecture toolbar keeps a dedicated switcher for the original program workflows",()=>{
  assert.match(source,/التبديل بين برامج الهندسة المعمارية/);
  assert.match(source,/architectureProgramRoutes\.forEach/);
  assert.match(source,/اختيار سير عمل معماري داخل LOVA/);
});

test("all native workbenches use one shared shell with save, export and program switching",()=>{
 const headerStart=source.indexOf("function header(title,desc)");
 const headerEnd=source.indexOf("\nfunction ",headerStart+12);
 const header=source.slice(headerStart,headerEnd);
 assert.match(header,/حفظ الآن/);
 assert.match(header,/تصدير بيانات الأداة JSON/);
 assert.match(header,/exportWorkspaceSnapshot/);
 const chromeStart=source.indexOf("function enterProgramChrome(editor,target)");
 const chromeEnd=source.indexOf("\nfunction ",chromeStart+12);
 const chrome=source.slice(chromeStart,chromeEnd);
 assert.match(chrome,/lova-program-toolbar/);
 assert.match(chrome,/تبديل البرنامج داخل التخصص/);
 assert.match(chrome,/حفظ تلقائي داخل المشروع/);
 assert.match(source,/function showSelected\(editorId\)[\s\S]*?enterProgramChrome\(editor,stage\)/);
 assert.match(source,/function saveNow\(\)/);
 assert.match(source,/function exportWorkspaceSnapshot\(\)/);
});

test("SketchUp workbench exposes stage 2-5 editing, modeling, grouping and dimension controls",()=>{
  assert.match(source,/moveSketchUpVertex/);
  assert.match(source,/moveSketchUpEdge/);
  assert.match(source,/moveSketchUpFace/);
  assert.match(source,/offsetSketchUpFace/);
  assert.match(source,/followMeSketchUpFace/);
  assert.match(source,/explodeSketchUpGroup/);
  assert.match(source,/duplicateSketchUpEntity/);
  assert.match(source,/setSketchUpMaterialProperties/);
  assert.match(source,/addSketchUpDimension/);
  assert.match(source,/تحريك الرأس المحدد/);
  assert.match(source,/Follow Me/);
  assert.match(source,/إضافة خط قياس محفوظ/);
});

test("landscape specialty opens its site-planning and modeling workbenches",()=>{
 const editorBlock=id=>{
  const start=source.indexOf('{id:"'+id+'"');
  assert.ok(start>=0,id);
  const end=source.indexOf("\\n{id:",start+1);
  return source.slice(start,end<0?source.length:end);
 };
 for(const id of ["site","sketchup","max3d"]){
  const block=editorBlock(id);
  assert.match(block,/specialties:\\["architecture","landscape"\\]/,id);
 }
 assert.match(source,/editor\\.kind==="site"\\)showSiteLandscapeStudio\\(\\)/);
});
