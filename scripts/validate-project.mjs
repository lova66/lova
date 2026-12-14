import fs from "node:fs/promises";
import assert from "node:assert/strict";

const read=path=>fs.readFile(new URL("../"+path,import.meta.url),"utf8");
const [specialtyTools,createJs,appJs,workspaceJs,workspaceHtml,storageJs,accountJs,cloudSync,workspaceCloudSync]=await Promise.all([
  read("specialty-tools.js"),read("create.js"),read("app.js"),read("workspace.js"),
  read("workspace.html"),read("storage.js"),read("account.js"),read("cloud-sync.mjs"),read("workspace-cloud-sync.mjs")
]);


const allMatch=specialtyTools.match(/const all=\[([^\]]+)\]/);
assert.ok(allMatch,"Specialty editor registry is missing.");
const all=allMatch[1].match(/"[^"]+"/g).map(value=>value.slice(1,-1));
assert.equal(all.length,24,"LOVA must keep exactly 24 specialties.");
assert.equal(new Set(all).size,24,"Specialty slugs must be unique.");
assert.ok(!/(?:["\x27]law["\x27]|political-science|القانون|علوم سياسية)/i.test(specialtyTools+createJs+appJs),"Excluded specialties must not return.");

const editorLines=specialtyTools.split("\n").filter(line=>/^\{id:".+name:/.test(line));
const editors=editorLines.map(line=>{
  const id=line.match(/id:"([^"]+)"/)?.[1];
  const kind=line.match(/kind:"([^"]+)"/)?.[1]||null;
  const mode=line.match(/mode:"([^"]+)"/)?.[1]||null;
  const ref=line.match(/specialties:(\w+|\[[^\]]+\])/);
  assert.ok(id&&ref,"Every editor needs an id and specialty mapping.");
  let mapped=[];
  if(ref[1].startsWith("["))mapped=ref[1].match(/"[^"]+"/g)?.map(v=>v.slice(1,-1))||[];
  else{
    const list=specialtyTools.match(new RegExp("const "+ref[1]+"=\\[([^\\]]+)\\]"));
    assert.ok(list,"Editor specialty group "+ref[1]+" is undefined.");
    mapped=list[1].match(/"[^"]+"/g)?.map(v=>v.slice(1,-1))||[];
  }
  return{id,kind,mode,mapped,line};
});
assert.equal(editors.length,36,"Expected the 36 currently registered internal editors.");
assert.equal(new Set(editors.map(e=>e.id)).size,editors.length,"Editor IDs must be unique.");

for(const editor of editors){
  assert.ok(editor.kind||editor.mode,"Editor "+editor.id+" needs a render mode.");
  if(editor.kind==="drafting")assert.ok(specialtyTools.includes("showDrafting()")&&specialtyTools.includes("addDraftingEntity")&&specialtyTools.includes("validateDraftingDocument"),"Drafting Studio renderer and document operations are required.");
  if(editor.kind==="architecture")assert.ok(specialtyTools.includes("showArchitecture()")&&specialtyTools.includes("addArchitectureElement"),"Architecture Studio renderer and model operations are required.");
  if(editor.kind==="bim")assert.ok(specialtyTools.includes("showBimStudio()")&&specialtyTools.includes("addArchitectureBimRelationship")&&specialtyTools.includes("validateArchitectureBimRelationships")&&specialtyTools.includes("calculateArchitectureBimGraph"),"BIM Studio renderer, relationship editing, and validation are required.");
  if(editor.kind==="quantities")assert.ok(specialtyTools.includes("showQuantitiesStudio()")&&specialtyTools.includes("calculateArchitectureOpeningSchedule")&&specialtyTools.includes("calculateArchitectureRoomFinishSchedule")&&specialtyTools.includes("calculateArchitectureStructuralSchedule")&&specialtyTools.includes("calculateArchitectureBimElementSchedule"),"Quantities Studio must render all live architectural quantity schedules.");
  if(editor.kind==="render")assert.ok(specialtyTools.includes("showRenderStudio()")&&specialtyTools.includes("createArchitectureSolid")&&specialtyTools.includes("calculateArchitectureFaceLighting")&&specialtyTools.includes("calculateArchitectureRoofFaces"),"Rendering Studio must render native architecture meshes and roof faces with lighting.");
  if(editor.kind==="sheets")assert.ok(specialtyTools.includes("showSheetsStudio()")&&specialtyTools.includes("createArchitectureSheetSvg")&&specialtyTools.includes("تصدير اللوحة SVG"),"Sheets Studio must generate and export architectural sheet SVG.");
  if(editor.kind==="environment")assert.ok(specialtyTools.includes("showEnvironmentStudio()")&&specialtyTools.includes("calculateSolarPosition")&&specialtyTools.includes("تصدير تقرير الدراسة JSON"),"Environmental Analysis Studio must calculate solar position and export its study report.");
  if(editor.kind==="model3d")assert.ok(specialtyTools.includes("showModel3DStudio()")&&specialtyTools.includes("moveArchitectureSolidVertex")&&specialtyTools.includes("translateArchitectureSolid")&&specialtyTools.includes("calculateArchitectureSolidMetrics"),"3D Modeling Studio must edit, translate, measure, and validate real mesh geometry.");
  if(editor.kind==="modelmaking")assert.ok(specialtyTools.includes("showModelMakingStudio()")&&specialtyTools.includes("createModelMakingDocument")&&specialtyTools.includes("addModelPart")&&specialtyTools.includes("layoutModelCutSheet"),"Model Making Studio must edit scaled parts, calculate cut lists, and lay out cutting sheets.");
  if(editor.kind==="electrical")assert.ok(specialtyTools.includes("showElectricalStudio()")&&specialtyTools.includes("calculateOhmsLaw")&&specialtyTools.includes("calculateResistorNetwork")&&specialtyTools.includes("calculateLedResistor")&&specialtyTools.includes("calculateRcTimeConstant")&&specialtyTools.includes("calculateSinglePhaseAcPower"),"Electrical Studio must expose tested circuit calculations.");
  if(editor.kind==="mechanical")assert.ok(specialtyTools.includes("showMechanicalStudio()")&&specialtyTools.includes("calculateGearDrive")&&specialtyTools.includes("calculateShaftTorsion")&&specialtyTools.includes("calculateHelicalSpring")&&specialtyTools.includes("calculateMotorPower"),"Mechanical Studio must expose tested machine-design calculations.");
  if(editor.kind==="civil")assert.ok(specialtyTools.includes("showCivilStudio()")&&specialtyTools.includes("calculateSimplySupportedBeam")&&specialtyTools.includes("calculateConcreteVolume")&&specialtyTools.includes("calculateRebarMass")&&specialtyTools.includes("calculateFootingBearingPressure")&&specialtyTools.includes("calculateColumnAxialStress")&&specialtyTools.includes("calculateEarthworkAverageEndArea")&&specialtyTools.includes("calculateSurveyCoordinate")&&specialtyTools.includes("calculateRoadCircularCurve"),"Civil Studio must expose its tested engineering calculation functions.");
  if(editor.kind==="graphic")assert.ok(specialtyTools.includes("showGraphicStudio()")&&specialtyTools.includes("function addShape(")&&specialtyTools.includes("function exportAsPng()"),"Graphic Design Studio must provide editable vector creation and export.");
  if(editor.kind==="brand")assert.ok(specialtyTools.includes("showBrandStudio()")&&specialtyTools.includes("createBrandBoardSvg(brandModel)")&&specialtyTools.includes("createBrandCss(brandModel)"),"Brand Identity Studio must generate a validated brand board and CSS tokens.");
  if(editor.kind==="photo")assert.ok(specialtyTools.includes("showPhotoStudio()")&&specialtyTools.includes("applyPhotoAdjustments")&&specialtyTools.includes("calculatePhotoCropRect")&&specialtyTools.includes("exportPng"),"Photography Studio must apply local image adjustments, crop, and PNG export.");
  if(editor.kind==="agriculture")assert.ok(specialtyTools.includes("showAgricultureStudio()")&&specialtyTools.includes("calculatePlantPopulation")&&specialtyTools.includes("calculateIrrigationVolume")&&specialtyTools.includes("calculateFertilizerRequirement")&&specialtyTools.includes("calculateSeedRate"),"Agriculture Studio must expose tested plant, irrigation, fertilizer, and seed-rate calculations.");
  if(editor.kind==="interior")assert.ok(specialtyTools.includes("showInterior()")&&specialtyTools.includes("addInteriorRug")&&specialtyTools.includes("calculateInteriorAreas"),"Interior Studio renderer, rug editing, and area calculations are required.");
  if(editor.kind)assert.ok(specialtyTools.includes('editor.kind==="'+editor.kind+'"'),"Renderer missing for "+editor.kind);
  else assert.ok(workspaceHtml.includes('data-mode="'+editor.mode+'"'),"Workspace mode missing for "+editor.mode);
}
for(const slug of all){
  const mapped=editors.filter(editor=>editor.mapped.includes(slug));
  assert.ok(mapped.length>=5,"Specialty "+slug+" has fewer than five relevant workspace tools.");
}
assert.equal((createJs.match(/\{slug:"[^"]+"/g)||[]).length,24,"Project creation fallback must offer 24 specialties.");
assert.equal((appJs.match(/\{slug:"[^"]+"/g)||[]).length,24,"Home page fallback must list 24 specialties.");
assert.ok(createJs.includes("listSpecializations()")&&appJs.includes("listSpecializations()"),"Home and project creation must load the canonical database specialty catalog.");

assert.ok(workspaceJs.includes("LOVAStorage.saveProject"),"Workspace must save to local storage.");
assert.ok(!workspaceHtml.includes('data-mode="apps"')&&!workspaceHtml.includes('id="lovaAppsPanel"'),"Third-party app launcher must remain removed; LOVA tools are native.");
assert.ok(!workspaceHtml.includes("universal-apps.js")&&!workspaceHtml.includes("universal-apps.css"),"Deprecated external app runtime assets must not be loaded.");
assert.ok(!workspaceJs.includes('apps:"سطح تطبيقات LOVA'),"External app desktop mode must not be exposed.");

assert.ok(specialtyTools.includes('kind:"python"')&&specialtyTools.includes("loadPyodide()"),"An isolated Pyodide Python runtime must be available in the workspace.");
assert.ok(specialtyTools.includes('kind:"mermaid"')&&specialtyTools.includes("mermaid.render"),"The Mermaid diagram editor must be available in the workspace.");
assert.ok(workspaceJs.includes("project.decor3d=window.LOVADecor3D.serialize()"),"3D state must be saved with the project.");
assert.ok(specialtyTools.includes("currentProject.specialtyWorkspace[editorId]=snapshot"),"Specialty editor state must be saved inside the project.");
assert.ok(storageJs.includes("indexedDB.open")&&storageJs.includes("legacy-localstorage-v1"),"IndexedDB and safe legacy migration are required.");
const workspaceMarkup=await read("workspace.html");
assert.ok(workspaceMarkup.includes('id="downloadPdf"')&&workspaceMarkup.includes('id="downloadZip"'),"PDF and ZIP export controls must exist.");
assert.ok(workspaceJs.includes('getElementById("downloadPdf").addEventListener')&&workspaceJs.includes('getElementById("downloadZip").addEventListener'),"PDF and ZIP export controls must be functional.");
assert.ok(workspaceJs.includes("printWindow.print()")&&workspaceJs.includes("JSZip"),"PDF print and ZIP generation implementations must exist.");

assert.ok(accountJs.includes('from "./cloud-sync.mjs"'),"Account page must use the cloud sync module.");
assert.ok(workspaceJs.includes('import("./workspace-cloud-sync.mjs")')&&workspaceJs.includes("cloudSync?.schedule()"),"Workspace edits must queue authenticated cloud autosync.");
assert.ok(specialtyTools.includes("window.LOVACloudSync?.schedule()"),"Specialty editor saves must queue cloud autosync.");
assert.ok(workspaceCloudSync.includes("verifyApiSession")&&workspaceCloudSync.includes("ensure_my_storage_account")&&workspaceCloudSync.includes("syncProjectsBidirectional"),"Workspace autosync must verify identity, initialize the account, and use bidirectional sync.");
assert.ok(workspaceCloudSync.includes("getAccountOverview")&&workspaceCloudSync.includes("maxProjects"),"Workspace autosync must respect server-side project quotas.");
assert.ok(workspaceCloudSync.includes("conflicts")&&workspaceCloudSync.includes("failed"),"Workspace autosync must report conflicts and failures without claiming success.");
assert.ok(accountJs.includes("syncProjectsBidirectional"),"Account page must expose bidirectional sync.");
assert.ok(cloudSync.includes("workspace_state:{version:2,project:cloudProject"),"Cloud sync must save the full project state.");
assert.ok(cloudSync.includes("begin_lova_project_upload")&&cloudSync.includes("complete_upload"),"Large assets must use quota-reserved private uploads.");
assert.ok(cloudSync.includes("summary.conflicts++"),"Concurrent edits must be detected, not silently overwritten.");
assert.ok(cloudSync.includes("listProjectVersions")&&cloudSync.includes("restoreProjectVersion"),"Private project version history must support listing and restore.");
assert.ok(workspaceCloudSync.includes("getVersions")&&workspaceCloudSync.includes("restoreVersion"),"Workspace must expose verified version-history operations.");
assert.ok(workspaceHtml.includes('id="refreshVersions"')&&workspaceHtml.includes('id="versionList"'),"Workspace must expose project version history UI.");
assert.ok(workspaceHtml.includes('id="projectFileInput"')&&workspaceHtml.includes('id="projectFileList"'),"Workspace must expose a project file manager.");
assert.ok(workspaceHtml.includes("الحد الأقصى للملف الواحد 50 ميغابايت"),"Workspace must display the configured project attachment limit.");
assert.ok(workspaceHtml.includes('id="projectTaskForm"')&&workspaceHtml.includes('id="projectTaskList"'),"Workspace must expose a project task manager.");
assert.ok(workspaceJs.includes("project.tasks.push")&&workspaceJs.includes("renderProjectTasks")&&workspaceJs.includes('task.status=check.checked?"done":"todo"'),"Project tasks must support create, status changes, and rendering.");
assert.ok(workspaceJs.includes("task.priority")&&workspaceJs.includes("task.dueDate")&&workspaceJs.includes("await saveProject()"),"Project tasks must persist priority and due date in project state.");
assert.ok(workspaceJs.includes("project.files.push")&&workspaceJs.includes("renderProjectFiles")&&workspaceJs.includes("URL.createObjectURL"),"Project attachments must support upload, listing, preview or download.");
assert.ok(workspaceJs.includes("MAX_PROJECT_FILE_BYTES=50*1024*1024")&&workspaceJs.includes("file.size>MAX_PROJECT_FILE_BYTES")&&!workspaceJs.includes("25*1024*1024")&&workspaceJs.includes("await saveProject()"),"Project file uploads must enforce the 50 MB per-file limit and persist changes.");
assert.ok(cloudSync.includes("externalizeAssets(localCopy,context)"),"Project attachments must pass through private cloud asset storage during sync.");
assert.ok(workspaceJs.includes("استعادة هذه النسخة")&&workspaceJs.includes("cloudSync.restoreVersion"),"Project version restore must be wired to the workspace.");
assert.ok(!/collaborat|realtime|presence|shared editing/i.test(workspaceCloudSync+cloudSync),"Project version history must not introduce live collaboration.");
assert.ok(!/service_role|sb_secret_/i.test([specialtyTools,createJs,appJs,workspaceJs,storageJs,accountJs,cloudSync,workspaceCloudSync].join("\n")),"Server-only secrets must never appear in browser files.");

console.log("LOVA static architecture checks passed.");
console.log("24 specialties; "+editors.length+" internal editors; every specialty has at least five mapped tools.");

// Native editable document engine and 24 distinct workspace specifications.
const editorCore=await read("editor-core.mjs");
const editorTests=await read("tests/editor-core.test.mjs");
const workspaceDesign=await read("docs/WORKSPACE_DESIGN_24.md");
assert.ok(editorCore.includes("export function createDocument")&&editorCore.includes("export function applyOperation"),"Native editable document core is required.");
assert.ok(editorCore.includes("export function undoDocument")&&editorCore.includes("export function redoDocument"),"Native undo/redo operations are required.");
assert.ok(editorCore.includes("export function serializeDocument")&&editorCore.includes("export function deserializeDocument"),"Native document import/export serialization is required.");
assert.ok(editorTests.includes("round-trips editable data")&&editorTests.includes("ordered insert/remove"),"Editor core regression tests are required.");
assert.equal((workspaceDesign.match(/^### \d{2}\./gm)||[]).length,24,"All 24 specialties need a distinct professional workspace specification.");

const draftingEngine=await read("drafting-engine.mjs");
const draftingTests=await read("tests/drafting-engine.test.mjs");
assert.ok(draftingEngine.includes("export function createDraftingDocument")&&draftingEngine.includes("export function addDraftingEntity")&&draftingEngine.includes("export function updateDraftingLayer"),"Drafting Studio must use an independent editable document engine.");
assert.ok(draftingEngine.includes("export function translateDraftingEntity")&&draftingTests.includes("translation moves every entity geometry")&&specialtyTools.includes("translateDraftingEntity(drag.base"),"Drafting Studio must expose translation and geometry-edit tests.");assert.ok(draftingEngine.includes("export function findDraftingSnapPoint")&&draftingTests.includes("object snapping finds endpoints, midpoints and shape corners")&&specialtyTools.includes("findDraftingSnapPoint(draftingDocument"),"Drafting Studio must expose tested object snapping.");
assert.ok(draftingEngine.includes("export function resizeDraftingEntity")&&draftingTests.includes("direct grips resize lines and rectangles")&&specialtyTools.includes("resizeDraftingEntity(drag.base"),"Drafting Studio must expose tested direct grip resizing.");
assert.ok(draftingEngine.includes("e.targetEntityId===id")&&draftingTests.includes("linked dimensions follow translated lines")&&draftingTests.includes("object snapping detects finite line segment intersections"),"Drafting Studio must preserve associative dimensions and tested line intersections.");
assert.ok(draftingEngine.includes("export function associateDraftingDimension")&&draftingTests.includes("associative dimensions follow linked line edits")&&specialtyTools.includes("associateDraftingDimension(draftingDocument"),"Drafting Studio must support associative dimensions.");
assert.ok(specialtyTools.includes("renderDraftingGrips()")&&specialtyTools.includes("data-drafting-grip")&&specialtyTools.includes("drag.grip")&&specialtyTools.includes('addEventListener("pointercancel"'),"Drafting Studio must render, drag, and safely cancel direct grip edits.");
assert.ok(specialtyTools.includes("snapIndicator=el(")&&specialtyTools.includes("snapHit=objectSnap.checked"),"Drafting Studio must display live object-snap feedback.");
assert.ok(draftingEngine.includes("export function constrainDraftingPoint")&&draftingTests.includes("geometric constraints preserve horizontal vertical and 45 degree directions")&&specialtyTools.includes("constrainDraftingPoint(start,end,constraint.value,Number(angleInput.value))"),"Drafting Studio must expose tested geometric constraints.");
assert.ok(draftingEngine.includes("targetLayer.locked")&&draftingTests.includes("moving entities to locked or missing layers is rejected")&&specialtyTools.includes("نقل العنصر إلى طبقة"),"Drafting Studio must support safe editable layer reassignment.");
assert.ok(specialtyTools.includes("function exportPrintSvg()")&&specialtyTools.includes("paperWidth+\"mm\"")&&specialtyTools.includes("const factor=100/denominator")&&specialtyTools.includes("اطبع بالحجم الفعلي 100%")&&draftingEngine.includes("export function updateDraftingSheet"),"Drafting Studio must export calibrated A4/A3/A2 sheets.");
assert.ok(specialtyTools.includes("function zoomAt(factor")&&specialtyTools.includes("function fitDrawing()")&&specialtyTools.includes("panToggle.checked")&&specialtyTools.includes("addEventListener(\"wheel\""),"Drafting Studio must expose tested viewport zoom, pan, and fit controls.");
assert.ok(draftingEngine.includes("export function exportDraftingDxf")&&draftingEngine.includes("export function importDraftingDxf")&&draftingTests.includes("DXF round trip preserves supported metric drafting entities")&&specialtyTools.includes("exportDraftingDxf(draftingDocument)")&&specialtyTools.includes("importDraftingDxf(draftingDocument"),"Drafting Studio must support tested native DXF exchange.");
assert.ok(draftingEngine.includes("unitFactors[unitCode]")&&draftingTests.includes("DXF import converts declared inch units to metric model units"),"DXF import must respect declared file units.");
assert.ok(draftingEngine.includes("DRAFTING_SCHEMA")&&draftingEngine.includes("locked")&&draftingTests.includes("locked layers"),"Drafting Studio must validate its schema and enforce layer locks.");
assert.ok(draftingTests.includes("entities add, update and remove")&&draftingTests.includes("invalid coordinates"),"Drafting Studio regression tests are required.");
assert.ok(draftingEngine.includes("export function trimDraftingLine")&&draftingEngine.includes("export function extendDraftingLine")&&draftingEngine.includes("export function chamferDraftingLines")&&draftingEngine.includes("export function filletDraftingLines")&&draftingEngine.includes("export function arrayDraftingEntity")&&draftingEngine.includes("export function scaleDraftingEntity")&&draftingEngine.includes("onDraftingSegment"),"Drafting Studio must implement finite-segment CAD modification operations.");
assert.ok(specialtyTools.includes('beginCadCommand("trim")')&&specialtyTools.includes('beginCadCommand("extend")')&&specialtyTools.includes('beginCadCommand("chamfer")')&&specialtyTools.includes('beginCadCommand("fillet")')&&specialtyTools.includes("cadCommandSelection.push(id)")&&specialtyTools.includes("completeCadCommand()"),"Drafting Studio CAD modification commands must select target lines directly on the canvas.");
assert.ok(specialtyTools.includes('if(mode==="polyline")')&&specialtyTools.includes("finishPolyline()")&&specialtyTools.includes('event.key==="Enter"'),"Drafting Studio must support multi-click editable polylines with Enter-to-finish.");
assert.ok(specialtyTools.includes("lova-drafting-preview-model")&&specialtyTools.includes('showSelected("drafting")')&&workspaceJs.includes('params.get("preview")==="drafting"')&&workspaceJs.includes("project.previewOnly"),"Drafting Studio must expose a temporary workspace preview without persisting or consuming a project slot.");
assert.ok(draftingTests.includes("scale transforms lines, arcs, shapes, text, and editable paths")&&specialtyTools.includes("scaleDraftingEntity(draftingDocument"),"Drafting Studio must expose tested entity scaling.");
assert.ok(draftingTests.includes("trim and corner operations reject intersections outside finite segments"),"CAD operations must reject invalid infinite-line intersections.");
assert.ok(draftingEngine.includes("export function addDraftingLayer")&&draftingEngine.includes("export function removeDraftingLayer")&&draftingTests.includes("drafting layers can be created, renamed, and safely removed")&&specialtyTools.includes("إضافة طبقة"),"Drafting Studio must provide safe editable layer lifecycle management.");
assert.ok(draftingTests.includes("trim and extend stop or extend line endpoints")&&draftingTests.includes("chamfer and fillet create editable corner geometry")&&draftingTests.includes("rectangular array creates a bounded number"),"CAD modification operations must have regression tests.");
assert.ok(draftingEngine.includes('"polyline","curve","arc"')&&draftingTests.includes("polyline and arc entities validate, export and import through DXF")&&specialtyTools.includes('["arc","قوس ربع دائري"]'),"Drafting Studio must expose tested editable path and arc tools.");
assert.ok(draftingEngine.includes("export function parseDraftingPath")&&draftingEngine.includes("export function updateDraftingPathPoint")&&draftingEngine.includes("export function insertDraftingPathPoint")&&draftingEngine.includes("export function removeDraftingPathPoint"),"Drafting Studio must provide editable path vertex operations.");
assert.ok(draftingTests.includes("path vertices are directly editable, insertable, and removable")&&draftingTests.includes("arc grips edit center, radius, and endpoint angles"),"Path and arc grip operations must have regression tests.");
assert.ok(specialtyTools.includes("parseDraftingPath(item.path).map")&&specialtyTools.includes("arc-center")&&specialtyTools.includes("إضافة نقطة وسطية"),"Drafting Studio must expose direct path and arc grips in its workspace.");
assert.ok(draftingEngine.includes("export function calculateDraftingEntityMetrics")&&draftingTests.includes("entity metrics calculate lengths and DXF layer names")&&specialtyTools.includes("calculateDraftingEntityMetrics(item)"),"Drafting Studio must calculate and display entity measurements.");
assert.ok(draftingEngine.includes("item.closed?1:0")&&draftingEngine.includes("layerFor=groups")&&draftingTests.includes("DXF layer names"),"DXF exchange must preserve closed polylines and layer mapping.");
assert.ok(draftingEngine.includes("[420,trueColor]")&&draftingEngine.includes("styleFor=groups")&&draftingTests.includes("DXF round trip preserves supported metric drafting entities"),"DXF exchange must preserve supported entity colors and lineweights.");
assert.ok(draftingEngine.includes('emit("HATCH",hatch)')&&draftingEngine.includes('record.type==="HATCH"')&&draftingTests.includes("DXF HATCH exports and round-trips SOLID, ANSI31 and CROSS fills on closed boundaries"),"Drafting Studio must round-trip standard single-loop DXF HATCH fills.");

const siteLandscapeEngine=await read("architecture-site-engine.mjs");
const siteLandscapeTests=await read("tests/architecture-site-engine.test.mjs");
assert.ok(siteLandscapeEngine.includes("export function createSiteLandscapeDocument")&&siteLandscapeEngine.includes("export function addSiteFeature")&&siteLandscapeEngine.includes("export function calculatePlantingLayout")&&siteLandscapeEngine.includes("export function calculateSurfaceRunoff")&&siteLandscapeEngine.includes("export function createSiteLandscapeSvg"),"Site & Landscape engine must expose validated editing, planting, runoff and SVG operations.");
assert.ok(siteLandscapeTests.includes("planting layout respects spacing")&&siteLandscapeTests.includes("rainfall runoff uses feature-specific coefficients"),"Site & Landscape engine regression tests are required.");
assert.ok(specialtyTools.includes("showSiteLandscapeStudio()")&&specialtyTools.includes("calculateSiteLandscapeSummary")&&specialtyTools.includes("تصدير مخطط الموقع SVG"),"Site & Landscape Studio UI must edit, summarize and export site plans.");
const architectureEngine=await read("architecture-engine.mjs");
const architectureTests=await read("tests/architecture-engine.test.mjs");
const architectureUiTests=await read("tests/architecture-ui-contract.test.mjs");
const architectureSchedules=await read("architecture-schedules.mjs");
const architectureScheduleTests=await read("tests/architecture-schedules.test.mjs");
const architectureMesh=await read("architecture-mesh.mjs");
const architectureMeshTests=await read("tests/architecture-mesh.test.mjs");
const architectureSheets=await read("architecture-sheets.mjs");
const architectureSheetTests=await read("tests/architecture-sheets.test.mjs");
assert.ok(architectureEngine.includes("export function createArchitectureModel")&&architectureEngine.includes("export function addArchitectureElement"),"Architecture Studio modeler is required.");
assert.ok(architectureEngine.includes('"roof"')&&specialtyTools.includes('["roof","سطح سقف"]')&&architectureTests.includes("supports editable flat roof plate elements"),"Architecture Studio must support editable roof plate elements.");
assert.ok(architectureEngine.includes("export function calculateRoomArea")&&architectureEngine.includes("export function validateArchitectureModel"),"Architecture geometry and validation operations are required.");
assert.ok(architectureEngine.includes("export function addArchitectureLevel")&&architectureEngine.includes("export function duplicateArchitectureElement")&&architectureEngine.includes("export function calculateArchitectureSummary"),"Architecture level, duplication, and quantity tools are required.");
assert.ok(specialtyTools.includes("إضافة مستوى")&&specialtyTools.includes("تسمية المستوى")&&specialtyTools.includes("حذف المستوى"),"Architecture workspace must expose level management.");
assert.ok(architectureTests.includes("adds snapped walls and room geometry"),"Architecture regression tests are required.");
assert.ok(architectureEngine.includes("dimension")&&architectureEngine.includes("roomPerimeter")&&architectureEngine.includes("slabArea"),"Architecture dimensions and quantity schedules are required.");
assert.ok(specialtyTools.includes("قياس")&&specialtyTools.includes("تدوير −15°")&&specialtyTools.includes("استيراد مخطط JSON"),"Architecture workspace must expose dimensioning, rotation, and validated import.");
assert.ok(specialtyTools.includes("تراجع")&&specialtyTools.includes("إعادة")&&specialtyTools.includes("restoreHistory"),"Architecture workspace must provide undo and redo history.");
assert.ok(architectureTests.includes("supports dimension annotations")&&architectureTests.includes("room perimeter and slab area"),"Architecture annotation and quantity regression tests are required.");
assert.ok(architectureEngine.includes("export function migrateArchitectureLayers")&&architectureEngine.includes("export function updateArchitectureLayer"),"Architecture layer migration and management are required.");
assert.ok(specialtyTools.includes("refreshLayerPanel")&&specialtyTools.includes("hitLayer?.locked")&&specialtyTools.includes("layerSelect"),"Architecture workspace must expose layer visibility, locking, and assignment.");
assert.ok(specialtyTools.includes('try{architectureModel=removeArchitectureElement(architectureModel,selectedId)'),"Architecture deletion UI must gracefully handle locked layer errors.");
assert.ok(specialtyTools.includes("جدول الكميات CSV")&&specialtyTools.includes("طباعة / PDF")&&specialtyTools.includes("مقياس التكبير"),"Architecture workspace must provide quantity export, print, and viewport zoom.");
assert.ok(specialtyTools.includes("الارتفاع الرأسي م")&&specialtyTools.includes("الحجم التقريبي م³")&&specialtyTools.includes("function draw3D()"),"Architecture schedules and axonometric view must include vertical heights and estimated volumes.");
assert.ok(architectureTests.includes("calculates vertical massing volume from editable element heights"),"Architecture vertical volume regression test is required.");
assert.ok(specialtyTools.includes('el.type==="door"')&&specialtyTools.includes('el.type==="window"')&&specialtyTools.includes('el.type==="stair"'),"Architecture drafting must render doors, windows, and stairs with dedicated symbols.");
assert.ok(specialtyTools.includes("calculateWallOpeningSegments(el,openings)")&&architectureEngine.includes("export function calculateWallOpeningSegments"),"Architecture plan view must cut real wall gaps for aligned doors and windows.");
assert.ok(specialtyTools.includes("function drawFrontElevation()")&&specialtyTools.includes('value:"front"')&&specialtyTools.includes("facadeY"),"Architecture workspace must provide a configurable front elevation preview.");
assert.ok(specialtyTools.includes("function drawSectionPlan()")&&specialtyTools.includes('value:"section"')&&specialtyTools.includes("sectionZ"),"Architecture workspace must provide a horizontal section-cut plan at an editable Z height.");
assert.ok(specialtyTools.includes("function drawVerticalSection()")&&specialtyTools.includes('value:"vsection"'),"Architecture workspace must provide vertical section projections along X/Y planes.");
assert.ok(specialtyTools.includes("function drawProjectionDimension(")&&specialtyTools.includes("drawProjectionDimension(group,dimensionX,y,dimensionX,baseY")&&specialtyTools.includes("drawProjectionDimension(group,dimX,top,dimX,baseY"),"Architecture elevations and vertical sections must show automatic projected wall dimensions.");

assert.ok(specialtyTools.includes("جدول تشطيبات الغرف")&&specialtyTools.includes("saveRoomFinish")&&specialtyTools.includes("exportFinishSchedule"),"Architecture room finish schedule must be editable, persisted, and exportable.");
assert.ok(specialtyTools.includes("calculateArchitectureRoomFinishSchedule")&&specialtyTools.includes("calculateArchitectureOpeningSchedule"),"Architecture schedules must use tested domain calculation functions.");
assert.ok(specialtyTools.includes("منسوب الرأس (م)")&&specialtyTools.includes("المساحة (م²)"),"Opening schedule must display head elevation and opening area.");
assert.ok(architectureSchedules.includes("export function calculateArchitectureOpeningSchedule")&&architectureSchedules.includes("export function calculateArchitectureRoomFinishSchedule")&&architectureScheduleTests.includes("opening schedule derives head elevations and opening areas")&&architectureScheduleTests.includes("room finish schedule calculates floor, ceiling, and wall finish areas"),"Opening and room finish calculation regression tests are required.");
assert.ok(architectureSchedules.includes("export function calculateArchitectureStructuralSchedule")&&architectureScheduleTests.includes("structural schedule reports element dimensions and envelope quantities"),"Structural schedule calculation regression tests are required.");
assert.ok(architectureSchedules.includes("export function analyzeArchitectureModel")&&architectureScheduleTests.includes("model diagnostics detect overlapping rooms and openings taller than their host wall"),"Architectural model diagnostics need tested geometry warnings.");
assert.ok(specialtyTools.includes("فحص جودة النموذج المعماري")&&specialtyTools.includes("renderArchitectureQa")&&specialtyTools.includes("exportArchitectureQa"),"Architecture workspace must expose model QA diagnostics and report export.");
assert.ok(specialtyTools.includes("جدول العناصر الإنشائية وأبعادها")&&specialtyTools.includes("renderStructuralSchedule")&&specialtyTools.includes("exportStructuralSchedule"),"Architecture workspace must provide a visible and exportable structural element schedule.");
assert.ok(specialtyTools.includes("wallBand+(alongY?item.height:item.width))/2+.15")&&specialtyTools.includes("wallBand+(alongY?item.height:item.width))/2+.15"),"Elevation and vertical section openings must be associated with the wall they geometrically intersect.");
assert.ok(architectureEngine.includes("export function selectArchitectureFacadeElements")&&architectureEngine.includes("export function selectArchitectureSectionElements"),"Architecture view selection geometry must be implemented in the tested engine.");
assert.ok(architectureTests.includes("selects visible facade elements by either X or Y projection plane")&&architectureTests.includes("selects section elements by vertical cut height and window sill"),"Facade and section geometry selector regression tests are required.");
assert.ok(specialtyTools.includes("cameraAngle")&&specialtyTools.includes("cameraZoom")&&specialtyTools.includes("Math.cos(angle)"),"Architecture 3D massing view must expose camera angle and zoom controls.");
assert.ok(specialtyTools.includes('viewMode.value==="3d"')&&specialtyTools.includes('closest("[data-arch3d]")')&&specialtyTools.includes('selectedId===el.id?"#e98235"'),"Architecture 3D view must support element selection and visible selection feedback.");
assert.ok(specialtyTools.includes("materialSelect")&&specialtyTools.includes("materialColors")&&specialtyTools.includes("patch.properties.material"),"Architecture elements must retain editable 3D material presets.");
assert.ok(specialtyTools.includes('el.type==="stair"){const steps=')&&specialtyTools.includes('item.type==="stair"&&(alongY?item.width>=item.height:item.height>item.width)'),"Architecture stairs must render as stepped geometry in 3D and front elevation previews.");
assert.ok(specialtyTools.includes("facadeAxis")&&specialtyTools.includes('value:"x"')&&specialtyTools.includes('value:"y"'),"Architecture front elevation must support both X and Y directions.");
assert.ok(specialtyTools.includes("svg.append(group)")&&specialtyTools.includes("data-arch-elevation")&&specialtyTools.includes("openingBottom-openingTop"),"Front elevation rendering must refresh cleanly and clip openings to wall bounds.");
assert.ok(architectureTests.includes("supports editable window sill height for front elevations")&&architectureEngine.includes("Window sill height must be zero or greater."),"Window sill height validation is required for elevation views.");
assert.ok(architectureTests.includes("wall opening segmentation creates real plan-view gaps")&&architectureTests.includes("wall opening segmentation clips and merges overlapping openings"),"Wall opening geometry regression tests are required.");
assert.ok(architectureTests.includes("rejects invalid vertical heights and migrates older imported elements")&&architectureEngine.includes("element.properties.zHeight=defaultHeight(element.type)"),"Architecture vertical height validation and legacy import migration tests are required.");
assert.ok(specialtyTools.includes('addEventListener("pointercancel"')&&specialtyTools.includes("drag.origin.x"),"Architecture pointer cancellation must restore the original element position.");
assert.ok(specialtyTools.includes("wallThicknessInput")&&specialtyTools.includes('d.drawType==="wall"'),"Architecture wall drafting must honor the requested metric thickness.");
assert.ok(architectureTests.includes("migrates legacy architecture documents")&&architectureTests.includes("layer visibility and locking"),"Architecture layer regression tests are required.");
assert.ok(architectureTests.includes("prevents creating or editing elements on locked architecture layers"),"Locked architecture layers must be enforced by engine tests.");
assert.ok(architectureTests.includes("enforces target layer and level validity when creating architecture elements")&&architectureTests.includes("prevents moving or deleting architecture elements on locked target layers"),"Architecture target layer and level authorization tests are required.");
assert.ok(architectureEngine.includes("Target architecture layer is locked")&&architectureEngine.includes("Architecture level does not exist."),"Architecture engine must enforce target layer and level authorization.");
assert.ok(architectureEngine.includes("export function updateArchitectureSite")&&architectureEngine.includes("export function addArchitectureAxis"),"Architecture site and axis model operations are required.");
assert.ok(specialtyTools.includes("إعدادات الموقع والمحاور")&&specialtyTools.includes("إضافة محور")&&specialtyTools.includes("data-arch-north"),"Architecture workspace must expose site north orientation and editable grid axes.");
assert.ok(architectureTests.includes("stores site north orientation and named snapped grid axes"),"Architecture site and axis regression tests are required.");

assert.ok(architectureMesh.includes("export function calculateArchitectureFaceLighting")&&specialtyTools.includes("controlGroup(\"lighting\"")&&specialtyTools.includes("زاوية ضوء الشمس"),"Architecture 3D preview must expose directional and ambient lighting controls.");
assert.ok(architectureMesh.includes("export function createArchitectureSolid")&&architectureMesh.includes("export function moveArchitectureSolidVertex")&&architectureMesh.includes("export function validateArchitectureSolid"),"Native architecture solid mesh and validated vertex editing APIs are required.");
assert.ok(architectureMeshTests.includes("creates a closed editable prism")&&architectureMeshTests.includes("rejects invalid indices"),"Native architecture mesh regression tests are required.");
assert.ok(specialtyTools.includes("data-arch3d-vertex")&&specialtyTools.includes("unprojectArchitecture3DPoint")&&specialtyTools.includes("moveArchitectureSolidVertex(drag.original")&&architectureUiTests.includes("direct editable 3D mesh vertex grips"),"Architecture Studio must provide tested direct 3D vertex-grip editing.");
assert.ok(specialtyTools.includes("drag.cameraOrbit")&&specialtyTools.includes("اسحب أفقياً لتدوير الكاميرا")&&architectureUiTests.includes("pointer orbit for the 3D camera"),"Architecture Studio must provide tested direct camera orbit controls.");
assert.ok(specialtyTools.includes("scaleBar.dataset.archScaleBar")&&specialtyTools.includes('scaleLabel.textContent="1 m"')&&specialtyTools.includes("architectureModel.data.site?.northAngle")&&architectureUiTests.includes("north-angle-aware compass and calibrated metric scale bar"),"Architecture Studio plan must show a tested site-aware north compass and metric scale bar.");
assert.ok(specialtyTools.includes('from "./architecture-mesh.mjs"')&&specialtyTools.includes("createArchitectureSolid(el,z0)"),"Architecture axonometric view must render native solid mesh faces.");
assert.ok(architectureSchedules.includes("opening_outside_explicit_host")&&architectureScheduleTests.includes("explicit BIM host"),"BIM diagnostics must validate explicit host-wall span relationships.");

assert.ok(architectureSheets.includes("export function createArchitectureSheetSvg")&&architectureSheets.includes("Choose A0–A3")&&architectureSheets.includes("exceeds its viewport"),"Native architecture sheet composition must validate paper formats and scale fit.");
assert.ok(architectureSheetTests.includes("vector A3 architecture sheet")&&architectureSheetTests.includes("do not fit"),"Architecture sheet regression tests are required.");
assert.ok(specialtyTools.includes("createArchitectureSheetSvg")&&specialtyTools.includes("تنزيل لوحة SVG"),"Architecture workspace must expose multi-view sheet export.");

assert.ok(architectureSheets.includes("selectArchitectureSectionElements")&&architectureSheets.includes("المسقط الأفقي عند مستوى القطع")&&architectureSheets.includes("sectionHeight")&&architectureSheetTests.includes("المسقط الأفقي عند مستوى القطع")&&architectureSheets.includes("1 m")&&architectureSheets.includes(">N</text>"),"Architecture sheets must include a tested, configurable horizontal cut-level plan.");
assert.ok(specialtyTools.includes("sectionCutHeight")&&specialtyTools.includes("sectionHeight:Number(sectionCutHeight.value)"),"Architecture sheet UI must expose the section cut height.");
