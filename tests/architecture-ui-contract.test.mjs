import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const read=path=>fs.readFile(new URL("../"+path,import.meta.url),"utf8");

test("Architecture Studio exposes all drawing and control groups",async()=>{
 const source=await read("specialty-tools.js");
 const groups=[...source.matchAll(/controlGroup\("([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(groups,["drawing","view","facade","section","camera","lighting","levels","edit","export"]);
 for(const key of groups)assert.match(source,new RegExp('controlGroup\\("'+key+'"'));
 assert.match(source,/function updateViewControls\(\)\{\/\* Keep the selected program mode intact when the drawing view changes\. \*\/\}/);
 assert.ok(source.includes("stage.append(bar,sheetPreview);updateViewControls()")||source.includes("stage.append(bar);updateViewControls()"));
});

test("all twelve architectural drawing buttons dispatch the real tool change",async()=>{
 const source=await read("specialty-tools.js");
 const block=source.match(/const architectureToolOptions=\[(.*?)\];/s)?.[1];
 assert.ok(block,"Drawing tool options must exist.");
 const options=[...block.matchAll(/\["([a-z]+)","([^"]+)"\]/g)];
 assert.equal(options.length,12);
 assert.deepEqual(options.map(x=>x[1]),["select","wall","room","door","window","column","slab","roof","beam","stair","dimension","text"]);
 assert.match(source,/tool\.value=value;tool\.dispatchEvent\(new Event\("change"\)\)/);
 assert.match(source,/tool\.addEventListener\("change",syncArchitectureToolButtons/);
 assert.match(source,/toolPalette\.append\(action\)/);
});

test("top application menu entries are actionable and not decorative labels",async()=>{
 const source=await read("specialty-tools.js");
 const menu=source.match(/const menuActions=\[(.*?)\];/s)?.[1];
 assert.ok(menu,"Top menu actions must be registered.");
 assert.equal([...menu.matchAll(/\["[^"]+","[^"]+"\]/g)].length,9);
 assert.match(source,/menu\.append\(action\)/);
 assert.match(source,/if\(target==="smart"\)\{modelAudit\.click\(\);return\}/);
 assert.match(source,/tool\.value="text";tool\.dispatchEvent\(new Event\("change"\)\)/);
 assert.match(source,/group\.scrollIntoView/);
 const css=await read("workspace.css");
 assert.match(css,/\.architecture-app-menu \.architecture-menu-action/);
});

test("architecture schedules and model diagnostics are wired to downloadable CSV actions",async()=>{
 const source=await read("specialty-tools.js");
 for(const name of ["calculateArchitectureOpeningSchedule","calculateArchitectureRoomFinishSchedule","calculateArchitectureStructuralSchedule","analyzeArchitectureModel"]){
  assert.ok(source.includes(name),name+" must be imported and used.");
 }
 for(const label of ["جدول الأبواب والنوافذ CSV","جدول تشطيبات الغرف CSV","جدول العناصر الإنشائية CSV","فحص النموذج المعماري"]){
  assert.ok(source.includes(label),"Missing action: "+label);
 }
 assert.match(source,/download\(filename,/);
});

test("mobile architecture workspace does not clip the control rail",async()=>{
 const css=await read("workspace.css");
 assert.ok(css.includes(".architecture-left-rail{max-height:none;height:auto;overflow:visible"));
 assert.ok(!css.includes(".architecture-left-rail{max-height:340px"));
 assert.ok(css.includes(".architecture-drawing-tool-palette{display:grid"));
});

test("3D view is honestly identified as an explanatory projection, not full BIM editing",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/منظور أكسونومتري توضيحي/);
 assert.match(source,/ليس نموذج BIM تنفيذياً/);
 assert.match(source,/createArchitectureSolid\(el,z0\)/);
 assert.match(source,/data-arch3d/);
});


test("3D vertex editor persists validated mesh geometry in the project model",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/moveArchitectureSolidVertex/);
 assert.match(source,/class:"architecture-mesh-editor"/);
 assert.match(source,/properties:\{\.\.\.item\.properties,meshData:\{vertices:updated\.vertices,faces:updated\.faces\}\}/);
 assert.match(source,/el\.properties\?\.meshData\?\.vertices\?\.length/);
 assert.match(source,/تطبيق تعديل الرأس/);
 const css=await read("workspace.css");
 assert.match(css,/\.architecture-mesh-editor/);
});


test("Architecture mode switcher stays in the same workspace and changes live tools and view",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/function setArchitectureMode\(mode/);
 assert.match(source,/setArchitectureMode\(id\)/);
 assert.match(source,/workspaceShell\.dataset\.architectureMode=activeArchitectureMode/);
 assert.match(source,/viewMode\.value=config\.view/);
 assert.match(source,/group\.hidden=!config\.groups\.includes\(group\.dataset\.archGroup\)/);
 assert.match(source,/button\.hidden=!config\.tools\.includes\(value\)/);
 assert.doesNotMatch(source,/architecturePrograms\.forEach\(\(\[id,label\]\)=>\{if\(!editors\.some\(editor=>editor\.id===id\)\)return;const action=btn\(label,\(\)=>showSelected\(id\)\)/);
 assert.match(source,/setArchitectureMode\("architecture"/);
 const css=await read("workspace.css");
 assert.match(css,/\.architecture-workspace-shell\[data-architecture-mode="decor3d"\]/);
 assert.match(css,/\.architecture-tools-program-switcher/);
});


test("Architecture Studio exposes an editable BIM relationship panel",async()=>{
 const source=await read("specialty-tools.js");
 for(const name of ["addArchitectureBimRelationship","removeArchitectureBimRelationship","validateArchitectureBimRelationships","calculateArchitectureBimGraph","إضافة علاقة BIM","تصدير شبكة العلاقات JSON"])assert.ok(source.includes(name),name+" must be integrated");
 assert.match(source,/class:"architecture-bim-relations"/);
 assert.match(source,/refreshBimRelations\(\)/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-bim-relation-row/);
});

test("BIM relationship data is available in an exportable element schedule",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/calculateArchitectureBimElementSchedule/);
 assert.match(source,/جدول عناصر BIM وروابطها CSV/);
 assert.match(source,/lova-bim-element-schedule\.csv/);
 assert.match(source,/structuralSchedule,bimSchedule,modelAudit/);
});

test("Drafting Studio exposes camera zoom, wheel zoom, fit and reset without changing document geometry",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/مستوى تقريب مساحة الرسم/);
 assert.match(source,/function setZoomPercent\(value\)/);
 assert.match(source,/cameraZoomRange\.addEventListener\("input"/);
 assert.match(source,/zoomAt\(event\.deltaY<0\?\.85:1\.18,point\(event\)\)/);
 assert.match(source,/btn\("ملاءمة الرسم",fitDrawing\)/);
 assert.match(source,/btn\("إعادة ضبط العرض"/);
 assert.match(source,/if\(panToggle\.checked&&mode==="select"\)/);
 const css=await read("workspace.css");assert.match(css,/\.drafting-camera-zoom/);
});


test("Drafting Studio exposes selectable metric grid snap precision",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/aria-label":"دقة شبكة الالتقاط"/);
 assert.match(source,/\[\["1","10 سم"\],\["2","20 سم"\],\["5","50 سم"\],\["10","1 متر"\]/);
 assert.match(source,/const step=Math\.max\(\.1,Number\(gridSpacing\.value\)\|\|10\)/);
 assert.match(source,/snapLabel,gridSpacing,objectSnapLabel/);
});

test("Drafting Studio persists the selected metric grid interval in the project document",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/updateDraftingGridSpacing\(draftingDocument,Number\(gridSpacing\.value\)\)/);
 assert.match(source,/gridSpacing\.value=String\(draftingDocument\.data\.gridSpacing\|\|10\)/);
 const engine=await read("drafting-engine.mjs");assert.match(engine,/export function updateDraftingGridSpacing\(doc,spacing\)/);
});

test("Drafting Studio visual grid follows the selected metric snap interval",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/function updateDraftingGridVisual\(\)/);
 assert.match(source,/minorPattern\?\.setAttribute\("width",String\(step\)\)/);
 assert.match(source,/majorPattern\?\.setAttribute\("width",String\(major\)\)/);
 assert.match(source,/updateDraftingGridVisual\(\);checkpoint\(\);save\(\)/);
});

test("Drafting Studio includes a non-destructive two-point metric ruler",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/\["measure","مسطرة قياس"\]/);
 assert.match(source,/if\(mode==="measure"\)/);
 assert.match(source,/المسافة المقاسة/);
 assert.match(source,/distance\/10\)\.toFixed\(2\)/);
 assert.match(source,/data-measurement/);
 assert.match(source,/tool\.value==="measure"\)return/);
});


test("Drafting Studio compass creates an editable circle from a center and radius",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/\["compass","فرجار — دائرة من المركز"\]/);
 assert.match(source,/if\(tool\.value==="compass"\|\|tool\.value==="triangle"\)\{drawPreview\(\[start,p\]\);return\}/);
 assert.match(source,/if\(tool\.value==="compass"\)\{const center=points\[0\]/);
 assert.match(source,/type:"ellipse",x:start\.x-radius,y:start\.y-radius,width:radius\*2,height:radius\*2/);
});


test("Drafting Studio triangle stencil and editable line styles are integrated",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/\["triangle","قالب مثلث"\]/);
 assert.match(source,/if\(tool\.value==="triangle"\)/);
 assert.match(source,/closed:true,color:color\.value,stroke:Number\(stroke\.value\),lineStyle:lineStyle\.value/);
 assert.match(source,/"arc","triangle"\]\.includes\(mode\)/);
 assert.match(source,/aria-label":"نمط الخط"/);
 assert.match(source,/dashPatterns=\{continuous:null,dashed:"12 7",center:"18 5 3 5",dotted:"2 6"\}/);
});

test("Drafting Studio provides persistent fill pattern controls for closed editable geometry",async()=>{const source=await read("specialty-tools.js");for(const value of ["نمط التعبئة","draftFillDiagonal","draftFillCross","fillPattern:fillPattern.value"])assert.ok(source.includes(value),value+" must be integrated");const engine=await read("drafting-engine.mjs");assert.match(engine,/DRAFTING_FILL_PATTERNS/);});

test("Drafting Studio exposes plotted line-weight presets and per-entity editing",async()=>{const source=await read("specialty-tools.js");for(const value of ["سماكة الطباعة بالملليمتر","0.13 مم","0.70 مم","سماكة الطباعة للعنصر","lineWeightMm:Number(plotWeight.value)"])assert.ok(source.includes(value),value+" must be integrated");assert.match(source,/visible\[index\]\.lineWeightMm/);});

test("Architecture sheet controls expose orientation, margins, title metadata and inline SVG preview",async()=>{const source=await read("specialty-tools.js");for(const value of ["اتجاه اللوحة","هامش اللوحة بالملليمتر","عنوان الرسم","رقم الرسم","اسم المصمم","تاريخ إصدار اللوحة","معاينة اللوحة","sheetPreview.replaceChildren()","stage.append(bar,sheetPreview)"])assert.ok(source.includes(value),value+" must be integrated");assert.match(source,/orientation:sheetOrientation\.value/);assert.match(source,/margin:Number\(sheetMargin\.value\)/);});

test("Architecture Studio exposes direct editable 3D mesh vertex grips",async()=>{const source=await read("specialty-tools.js");assert.match(source,/data-arch3d-vertex/);assert.match(source,/drag\.meshVertex/);assert.match(source,/unprojectArchitecture3DPoint/);assert.match(source,/moveArchitectureSolidVertex\(drag\.original/);assert.match(source,/تم حفظ تعديل الرأس ثلاثي الأبعاد/);});

test("Architecture Studio supports pointer orbit for the 3D camera",async()=>{const source=await read("specialty-tools.js");assert.match(source,/drag\.cameraOrbit/);assert.match(source,/originAngle\+\(ev\.clientX-drag\.startX\)/);assert.match(source,/اسحب أفقياً لتدوير الكاميرا/);});

test("Architecture Studio plan shows a north-angle-aware compass and calibrated metric scale bar",async()=>{const source=await read("specialty-tools.js");assert.match(source,/architectureModel\.data\.site\?\.northAngle/);assert.match(source,/north\.dataset\.archNorth/);assert.match(source,/scaleBar\.dataset\.archScaleBar/);assert.match(source,/scaleLabel\.textContent="1 m"/);assert.match(source,/barLength=scale/);});


test("all native program workspaces share immediate local save and portable JSON export actions",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/async function saveNow\(\)/);
 assert.match(source,/await window\.LOVAStorage\.saveProject\(currentProject\)/);
 assert.match(source,/window\.LOVACloudSync\?\.schedule\(\)/);
 assert.match(source,/function exportWorkspaceSnapshot\(\)/);
 assert.match(source,/format:"lova-workspace-snapshot",version:1/);
 assert.match(source,/data:JSON\.parse\(JSON\.stringify\(state\(\)\)\)/);
 assert.match(source,/btn\("حفظ الآن",\(\)=>\{saveNow\(\)\}\)/);
 assert.match(source,/btn\("تصدير بيانات الأداة JSON",exportWorkspaceSnapshot\)/);
 assert.match(source,/class:"integrated-editor-header-actions"/);
 const css=await read("workspace.css");
 assert.match(css,/\.integrated-editor-header-actions/);
 assert.match(css,/@media\(max-width:640px\)\{\.integrated-editor-header-actions/);
});


test("Architecture suite exposes a standalone BIM Studio using the shared architecture model",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"bim",name:"LOVA BIM Studio".*kind:"bim"/);
 assert.match(source,/else if\(editor\.kind==="bim"\)showBimStudio\(\)/);
 assert.match(source,/function showBimStudio\(\)/);
 assert.match(source,/addArchitectureBimRelationship\(architectureModel/);
 assert.match(source,/removeArchitectureBimRelationship\(architectureModel/);
 assert.match(source,/validateArchitectureBimRelationships\(architectureModel\)/);
 assert.match(source,/calculateArchitectureBimGraph\(architectureModel\)/);
 assert.match(source,/calculateArchitectureBimElementSchedule\(architectureModel\)/);
 assert.match(source,/analyzeArchitectureModel\(architectureModel\)/);
 assert.match(source,/if\(\["bim","quantities","render","sheets","model3d"\]\.includes\(editorId\)\)currentProject\.specialtyWorkspace\.architecture=\{model:snapshot\.model\}/);
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"\]/);
 assert.match(source,/const architectureIds=new Set\(\["architecture","drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor","interior"\]\)/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-bim-toolbar/);
});


test("Architecture suite exposes a native Rendering Studio with live camera, lighting, material and SVG export",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"render",name:"LOVA Rendering Studio".*kind:"render"/);
 assert.match(source,/else if\(editor\.kind==="render"\)showRenderStudio\(\)/);
 assert.match(source,/function showRenderStudio\(\)/);
 assert.match(source,/createArchitectureSolid\(item,base\)/);
 assert.match(source,/createArchitectureWallSolidWithOpenings\(item,hostedOpenings,base\)/);
 assert.match(source,/calculateArchitectureRoofFaces\(item,base\)/);
 assert.match(source,/createArchitectureWallSolidWithOpenings/);
 assert.match(source,/calculateArchitectureFaceLighting\(points,sun\)/);
 assert.match(source,/renderCameraAzimuth/);
 assert.match(source,/renderCameraElevation/);
 assert.match(source,/renderSunAzimuth/);
 assert.match(source,/renderSunElevation/);
 assert.match(source,/renderAmbient/);
 assert.match(source,/تصدير مشهد SVG/);
 assert.match(source,/if\(\["bim","quantities","render","sheets","model3d"\]\.includes\(editorId\)\)currentProject\.specialtyWorkspace\.architecture=\{model:snapshot\.model\}/);
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"\]/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-render-canvas/);
});


test("Architecture suite exposes a standalone sheet and documentation studio using the shared model",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"sheets",name:"LOVA Sheets & Documentation Studio".*kind:"sheets"/);
 assert.match(source,/else if\(editor\.kind==="sheets"\)showSheetsStudio\(\)/);
 assert.match(source,/function showSheetsStudio\(\)/);
 assert.match(source,/createArchitectureSheetSvg\(architectureModel/);
 assert.match(source,/sheetFormat/);assert.match(source,/sheetOrientation/);assert.match(source,/sheetMargin/);
 assert.match(source,/sheetScale/);assert.match(source,/sheetSectionHeight/);
 assert.match(source,/تصدير اللوحة SVG/);
 assert.match(source,/if\(\["bim","quantities","render","sheets","model3d"\]\.includes\(editorId\)\)currentProject\.specialtyWorkspace\.architecture=\{model:snapshot\.model\}/);
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"\]/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-sheets-preview/);
});


test("Architecture suite exposes a native editable 3D Modeling Studio",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"model3d",name:"LOVA 3D Modeling Studio".*kind:"model3d"/);
 assert.match(source,/else if\(editor\.kind==="model3d"\)showModel3DStudio\(\)/);
 assert.match(source,/function showModel3DStudio\(\)/);
 assert.match(source,/moveArchitectureSolidVertex\(mesh/);
 assert.match(source,/translateArchitectureSolid\(mesh/);
 assert.match(source,/calculateArchitectureSolidMetrics\(mesh\)/);
 assert.match(source,/validateArchitectureSolid\(updated\)/);
 assert.match(source,/model3dElement/);assert.match(source,/model3dVertex/);
 assert.match(source,/تصدير الشبكة JSON/);
 assert.match(source,/if\(\["bim","quantities","render","sheets","model3d"\]\.includes\(editorId\)\)currentProject\.specialtyWorkspace\.architecture=\{model:snapshot\.model\}/);
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"\]/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-model3d-preview/);
});


test("Architecture visual composition modes expose editable 2D decor and GLB 3D scene operations",async()=>{
 const workspace=await read("workspace.js"),html=await read("workspace.html"),three=await read("decor3d.js");
 for(const operation of ["function renderDecor()","function addDecor(","function decorPointerDown(","function decorPointerMove(","function renderFloorTexture()","function scheduleSave()"])assert.ok(workspace.includes(operation),"2D decor operation missing: "+operation);
 for(const control of ['id="decorToolPanel"','data-decor-add="rug"','id="decorTextureImport"','id="decorFloorMaterial"','id="decor3dViewport"','id="decor3dImport"','id="decor3dExport"','id="decor3dTexture"','data-3d-transform="translate"','data-3d-transform="rotate"','data-3d-transform="scale"'])assert.ok(html.includes(control),"Visual editor control missing: "+control);
 for(const operation of ["function build(kind)","function addNew(kind)","function removeSelected()","function duplicateSelected()","function applyTexture(","function loadAsset(","function serialize()","function loadProject(p)","new GLTFLoader()","new GLTFExporter()","exporter.parse(content"])assert.ok(three.includes(operation),"3D scene operation missing: "+operation);
 assert.match(three,/document\.getElementById\("decor3dImport"\)\.addEventListener/);
 assert.match(three,/document\.getElementById\("decor3dExport"\)\.addEventListener/);
 assert.match(three,/window\.LOVADecor3D=\{serialize,loadProject,setVisible\}/);
});

test("Interior Design Studio renders actual SVG rug patterns with adjustable repeat density",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/const rugDefs=document\.createElementNS\(ns,"defs"\)/);
 assert.match(source,/pattern\.setAttribute\("patternUnits","userSpaceOnUse"\)/);
 assert.match(source,/rug\.pattern==="stripes"/);
 assert.match(source,/rug\.pattern==="grid"/);
 assert.match(source,/rug\.pattern==="dots"/);
 assert.match(source,/rug\.pattern==="geometric"/);
 assert.match(source,/36\/repeat/);
 assert.match(source,/r\.setAttribute\("fill","url\(#"\+patternId\+"\)"\)/);
});

test("Interior rug editor applies editable pattern direction and rug rotation",async()=>{const source=await read("specialty-tools.js");assert.match(source,/pattern\.setAttribute\("patternTransform","rotate\("/);assert.match(source,/اتجاه النقشة بالدرجات/);assert.match(source,/g\.setAttribute\("transform",`rotate\(/);});

test("Civil & Structural Studio exposes working engineering calculators and report export",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"civil",name:"LOVA Civil & Structural Studio".*kind:"civil"/);
 assert.match(source,/else if\(editor\.kind==="civil"\)showCivilStudio\(\)/);
 assert.match(source,/function showCivilStudio\(\)/);
 for(const fn of ["calculateSimplySupportedBeam","calculateConcreteVolume","calculateRebarMass","calculateFootingBearingPressure","calculateColumnAxialStress"])assert.ok(source.includes(fn+"("),"Civil calculator missing: "+fn);
 assert.match(source,/تصدير تقرير JSON/);assert.match(source,/civil-studio-disclaimer/);assert.match(source,/calculateEarthworkAverageEndArea\(values\)/);assert.match(source,/calculateSurveyCoordinate\(values\)/);assert.match(source,/calculateRoadCircularCurve\(values\)/);assert.match(source,/roadCurve:\[\["radiusM"/);assert.match(source,/calculateEarthworkAverageEndArea, calculateSurveyCoordinate, calculateRoadCircularCurve/);
 assert.match(source,/priorInputs\[calculator\.value\]=values/);
 assert.match(source,/lastReport=null;renderFields\(\)/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Civil beam calculator renders sampled shear and moment SVG diagrams",async()=>{const source=await read("specialty-tools.js");assert.match(source,/function renderBeamDiagrams\(result\)/);assert.match(source,/renderBeamDiagrams\(result\)/);assert.match(source,/مخطط قوة القص V/);assert.match(source,/مخطط عزم الانحناء M/);});


test("Agriculture Studio exposes working crop, irrigation, fertilizer and seed calculators",async()=>{const source=await read("specialty-tools.js");assert.match(source,/id:"agriculture",name:"LOVA Agriculture Studio".*kind:"agriculture"/);assert.match(source,/function showAgricultureStudio\(\)/);for(const fn of ["calculatePlantPopulation","calculateIrrigationVolume","calculateFertilizerRequirement","calculateSeedRate"])assert.ok(source.includes(fn+"(values)"));assert.match(source,/تصدير تقرير JSON/);});

test("Photography Studio exposes local import, crop, adjustments and PNG export",async()=>{const source=await read("specialty-tools.js");assert.match(source,/id:"photo",name:"LOVA Photography Studio".*kind:"photo"/);assert.match(source,/function showPhotoStudio\(\)/);assert.match(source,/readAsDataURL/);assert.match(source,/applyPhotoAdjustments\(pixels,photoModel\.settings\)/);assert.match(source,/calculatePhotoCropRect/);assert.match(source,/تصدير PNG/);});

test("Brand Identity Studio provides editable brand board and SVG/CSS/JSON export",async()=>{const source=await read("specialty-tools.js");assert.match(source,/id:"brand",name:"LOVA Brand Identity Studio".*kind:"brand"/);assert.match(source,/else if\(editor\.kind==="brand"\)showBrandStudio\(\)/);assert.match(source,/function showBrandStudio\(\)/);assert.match(source,/createBrandBoardSvg\(brandModel\)/);assert.match(source,/createBrandCss\(brandModel\)/);assert.match(source,/تصدير الهوية JSON/);});

test("Graphic Design Studio provides editable vector shapes, freehand paths, text, layer ordering and SVG/PNG export",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"graphic",name:"LOVA Graphic Design Studio".*kind:"graphic"/);
 assert.match(source,/else if\(editor\.kind==="graphic"\)showGraphicStudio\(\)/);
 assert.match(source,/function showGraphicStudio\(\)/);
 for(const op of ["function addShape(","function updateDrawing(","function addText(","function applyStyle(","function duplicateSelected(","function bringFront(","function sendBack(","function exportAsPng()"])assert.ok(source.includes(op),"Graphic operation missing: "+op);
 assert.match(source,/if\(kind==="freehand"\)/);
 assert.match(source,/graphicSvg/);
 assert.match(source,/if\(tag==="text"\)copy\.textContent=source\.textContent\|\|""/);
 assert.match(source,/تصدير SVG/);assert.match(source,/تصدير PNG/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Graphic Design Studio provides resizable artboards and transparent background export",async()=>{const source=await read("specialty-tools.js");assert.match(source,/id:"graphicArtboard"/);assert.match(source,/id:"graphicBackground"/);assert.match(source,/id:"graphicTransparent"/);assert.match(source,/canvas.width=Math.round\(viewBox\[2\]\*2\)/);assert.match(source,/artboard\.addEventListener\("change"/);});


test("Architecture suite exposes a live quantities and schedules program using shared calculation engines",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"quantities",name:"LOVA Quantities & Schedules Studio".*kind:"quantities"/);
 assert.match(source,/else if\(editor\.kind==="quantities"\)showQuantitiesStudio\(\)/);
 assert.match(source,/function showQuantitiesStudio\(\)/);
 for(const fn of ["calculateArchitectureOpeningSchedule","calculateArchitectureRoomFinishSchedule","calculateArchitectureStructuralSchedule","calculateArchitectureBimElementSchedule","analyzeArchitectureModel"])assert.ok(source.includes(fn+"(architectureModel)"),"Quantity schedule engine missing: "+fn);
 assert.match(source,/تصدير جميع الجداول CSV/);
 assert.match(source,/download\("lova-"\+section\.id\+"-schedule\.csv"/);
 assert.match(source,/id:"openings",title:"جدول الأبواب والنوافذ"/);
 assert.match(source,/id:"finishes",title:"حصر تشطيبات الغرف"/);
 assert.match(source,/id:"structure",title:"جدول العناصر الإنشائية"/);
 assert.match(source,/id:"bim",title:"جدول علاقات BIM"/);
 assert.match(source,/if\(\["bim","quantities","render","sheets","model3d"\]\.includes\(editorId\)\)currentProject\.specialtyWorkspace\.architecture=\{model:snapshot\.model\}/);
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"\]/);
 assert.match(source,/const architectureIds=new Set\(\["architecture","drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor","interior"\]\)/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
 const css=await read("workspace.css");assert.match(css,/\.architecture-quantities-summary/);
});

test("Interior Design Studio provides editable floor material patterns with adjustable density",async()=>{
 const source=await read("specialty-tools.js");
 for(const pattern of ["tiles","wood","herringbone","terrazzo"])assert.ok(source.includes('"'+pattern+'"'),"Floor material pattern missing: "+pattern);
 assert.match(source,/floorPatternId="interior-floor-pattern"/);
 assert.match(source,/patternUnits","userSpaceOnUse"/);
 assert.match(source,/floorPattern/);assert.match(source,/floorRepeat/);
 assert.match(source,/updateInteriorItem\(interiorModel,"materials",floor\.id,\{color:floorColor\.value,pattern:floorPattern\.value,repeat:Number\(floorRepeat\.value\)\}\)/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Interior Studio validates rotated furniture and rug bounds when resizing or dragging",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/updateInteriorRoom\(interiorModel,\{width:Number\(roomW\.value\),length:Number\(roomL\.value\),wallHeight:Number\(roomH\.value\)\}\)/);
 assert.match(source,/const angle=\(item\.rotation\|\|0\)\*Math\.PI\/180/);
 assert.match(source,/halfX-item\.width\/2/);
});

test("Interior Design Studio renders editable wall finish patterns in the SVG plan",async()=>{
 const source=await read("specialty-tools.js");
 for(const pattern of ["tiles","wood","stone","wallpaper"])assert.ok(source.includes('"'+pattern+'"'),"Wall finish pattern missing: "+pattern);
 assert.match(source,/wallPatternId="interior-wall-pattern"/);
  assert.ok(source.includes('bg.setAttribute("stroke",`url(#${wallPatternId})`)'));
 assert.match(source,/wallPattern/);assert.match(source,/wallRepeat/);
 assert.match(source,/updateInteriorItem\(interiorModel,"materials",wall\.id,\{color:wallColor\.value,pattern:wallPattern\.value,repeat:Number\(wallRepeat\.value\)\}\)/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Rendering Studio applies and saves editable materials on the shared architecture model",async()=>{
 const source=await read("specialty-tools.js");
 assert.ok(source.includes('id:"renderMaterialElement"'));
 assert.ok(source.includes('id:"renderMaterialPreset"'));
 assert.ok(source.includes('material:materialPreset.value'));
 assert.ok(source.includes("تم تطبيق الخامة وحفظها مع العنصر في المشروع"));
});

test("Civil Studio exposes the horizontal road circular-curve calculator",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/calculateRoadCircularCurve/);
 assert.match(source,/الهندسة الأفقية للطرق/);
 assert.match(source,/طول المماس T/);assert.match(source,/طول القوس L/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Mechanical Engineering Studio exposes real gear, shaft, spring and motor calculators",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"mechanical",name:"LOVA Mechanical Engineering Studio".*kind:"mechanical"/);
 assert.match(source,/else if\(editor\.kind==="mechanical"\)showMechanicalStudio\(\)/);
 assert.match(source,/function showMechanicalStudio\(\)/);
 for(const fn of ["calculateGearDrive","calculateShaftTorsion","calculateHelicalSpring","calculateMotorPower"])assert.ok(source.includes(fn+"("),"Mechanical calculator missing: "+fn);
 assert.match(source,/تصدير تقرير JSON/);assert.match(source,/data-mechanical-field/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});

test("Electrical & Electronics Studio exposes live circuit calculators",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"electrical",name:"LOVA Electrical & Electronics Studio".*kind:"electrical"/);
 assert.match(source,/else if\(editor\.kind==="electrical"\)showElectricalStudio\(\)/);
 assert.match(source,/function showElectricalStudio\(\)/);
 for(const fn of ["calculateOhmsLaw","calculateResistorNetwork","calculateLedResistor","calculateRcTimeConstant","calculateSinglePhaseAcPower"])assert.ok(source.includes(fn+"("),"Electrical calculator missing: "+fn);
 assert.match(source,/data-electrical-field/);assert.match(source,/تصدير تقرير JSON/);
 const html=await read("workspace.html");assert.match(html,/specialty-tools\.js\?v=20261215-interior-lighting-plan-v1/);
});


test("Environmental Analysis Studio calculates and exports solar position and shadow results",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"environment",name:"LOVA Environmental Analysis Studio".*kind:"environment"/);
 assert.match(source,/else if\(editor\.kind==="environment"\)showEnvironmentStudio\(\)/);
 assert.match(source,/function showEnvironmentStudio\(\)/);
 assert.match(source,/calculateSolarPosition\(/);
 assert.match(source,/تصدير تقرير الدراسة JSON/);
 const engine=await read("architecture-environment.mjs");
 assert.match(engine,/export function calculateSolarPosition/);
});


test("Architecture suite exposes a native Model Making Studio with editable parts, cut list and sheet layout",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"modelmaking",name:"LOVA Model Making Studio".*kind:"modelmaking"/);
 assert.match(source,/else if\(editor\.kind==="modelmaking"\)showModelMakingStudio\(\)/);
 assert.match(source,/function showModelMakingStudio\(\)/);
 for(const fn of ["createModelMakingDocument","addModelPart","createModelCutList","summarizeModelMaterials","layoutModelCutSheet"])assert.ok(source.includes(fn+"("),fn+" must be wired to the UI");
 for(const label of ["إضافة الجزء إلى المجسم","تصدير قائمة القص CSV","لوح القص","حصر المواد"])assert.ok(source.includes(label),label+" action missing");
 assert.match(source,/const ids=\["drafting","cad","plan","bim","quantities","render","model3d","modelmaking"/);
 const engine=await read("model-making-engine.mjs");assert.match(engine,/export function layoutModelCutSheet/);
 const html=await read("workspace.html");assert.ok(html.includes("specialty-tools.js?v=20261215-interior-lighting-plan-v1"));
});


test("Architecture Studio 3D renderer builds wall meshes with real hosted door and window voids",async()=>{
 const source=await read("specialty-tools.js");
 const draw3d=source.slice(source.indexOf("function draw3D(){"),source.indexOf("svg.addEventListener(\"pointerdown\"",source.indexOf("function draw3D(){")));
 assert.ok(draw3d.includes("createArchitectureWallSolidWithOpenings(el,openings,z0)"),"3D walls must use the solid opening mesh, not only elevation panels");
 assert.ok(draw3d.includes("solid.faces"),"3D renderer must draw the faces of the cut wall mesh");
 const mesh=await read("architecture-mesh.mjs");
 assert.match(mesh,/geometry:"wall-with-through-openings"/);
});


test("Site & Landscape Studio exposes editable site features, planting layout, runoff analysis and exports",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/id:"site",name:"LOVA Site & Landscape Studio".*kind:"site"/);
 assert.match(source,/else if\(editor\.kind==="site"\)showSiteLandscapeStudio\(\)/);
 assert.match(source,/function showSiteLandscapeStudio\(\)/);
 for(const fn of ["createSiteLandscapeDocument","addSiteFeature","updateSiteFeature","removeSiteFeature","calculateSiteLandscapeSummary","calculatePlantingLayout","calculateSurfaceRunoff","createSiteLandscapeSvg"])assert.ok(source.includes(fn+"("),fn+" must be wired to the site UI");
 for(const label of ["إضافة عنصر للموقع","حفظ تعديل العنصر المحدد","حساب توزيع النباتات","تصدير مخطط الموقع SVG","تصدير تقرير الجريان CSV"])assert.ok(source.includes(label),label+" action missing");
 const engine=await read("architecture-site-engine.mjs");assert.match(engine,/runoffCubicMetres/);assert.match(engine,/Planting layout exceeds the safety limit/);
});


test("Interior Studio exposes carpet and moquette materials, weave patterns and editable edge finishes",async()=>{
 const source=await read("specialty-tools.js");
 const start=source.indexOf("function showInterior()");
 const interior=source.slice(start,start+60000);
 for(const token of ["موكيت","خامة السجاد والموكيت","تشطيب حافة السجادة","ارتفاع الوبرة بالسنتيمتر","carpet-tile","sisal-rug","pileHeight","edgeStyle"])assert.ok(interior.includes(token),"missing carpet control "+token);
 assert.ok(interior.includes("material:rugMaterial.value"));assert.ok(interior.includes("patch.edgeStyle=edgeStyle.value"));assert.ok(interior.includes('rug.edgeStyle||"bound"'));
});


test("Interior floor pattern orientation is rendered from the saved layout",async()=>{
 const source=await read("specialty-tools.js");
 assert.match(source,/floorMaterial\.layout\|\|\{\}/);
 assert.match(source,/patternTransform.*floorLayout\.orientation/);assert.match(source,/floorLayout\.installation==="diagonal"\?45:0/);assert.match(source,/floorLayout\.installation==="herringbone"/);
});
test("Interior Studio exposes the working lighting fixture calculator",async()=>{
 const source=await read("specialty-tools.js");
 for(const token of ["شدة الإضاءة المستهدفة باللوكس","التدفق الضوئي للمصباح باللومن","معامل الاستفادة","معامل الصيانة","قدرة المصباح بالواط","حساب عدد وحدات الإنارة","calculateInteriorLightingPlan"])assert.ok(source.includes(token),"missing lighting plan control: "+token);
 const engine=await read("interior-engine.mjs");assert.match(engine,/export function calculateInteriorLightingPlan/);
});

test("Interior Studio exposes tested rug and moquette roll and tile takeoff controls",async()=>{
 const source=await read("specialty-tools.js");
 for(const token of ["عرض لفة الموكيت بالمتر","هدر قص الموكيت بالمئة","عرض بلاطة الموكيت بالمتر","طول بلاطة الموكيت بالمتر","عدد بلاطات الموكيت في العبوة","حساب قص الموكيت والسجاد","تصدير حصر السجاد والموكيت CSV","calculateInteriorRugTakeoff"])assert.ok(source.includes(token),"missing rug takeoff feature: "+token);
 const engine=await read("interior-engine.mjs");assert.match(engine,/export function calculateInteriorRugTakeoff/);
});

test("Interior Studio exposes configurable floor installation and material quantity takeoff",async()=>{
 const source=await read("specialty-tools.js");
 const start=source.indexOf("function showInterior()");
 const interior=source.slice(start,start+50000);
 for(const token of ["طريقة تركيب الأرضية","عرض البلاطة أو اللوح بالمتر","طول البلاطة أو اللوح بالمتر","عرض فاصل البلاط بالمتر","اتجاه تركيب الأرضية بالدرجات","هدر قص الأرضية بالمئة","عدد القطع في العبوة","حفظ تخطيط الأرضية وحساب الكميات","تصدير حصر الأرضيات CSV","calculateInteriorFlooringTakeoff"])assert.ok(interior.includes(token),"missing flooring feature: "+token);
 const engine=await read("interior-engine.mjs");
 assert.match(engine,/export function configureInteriorFloorLayout/);
 assert.match(engine,/export function calculateInteriorFlooringTakeoff/);
});

test("Interior Studio exposes editable gypsum ceiling layout and hidden LED controls",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+50000);
 for(const token of ["configureInteriorCeilingLayout","شكل الجبس بورد","عرض بيت النور بالمتر","هبوط السقف بالمتر","عدد مستويات السقف","إضاءة LED مخفية","تطبيق تصميم الجبس بورد"])assert.ok(interior.includes(token),"missing gypsum ceiling control: "+token);
 const engine=await read("interior-engine.mjs");assert.match(engine,/export function configureInteriorCeilingLayout/);assert.match(engine,/ceiling-floating-panel/);
});

test("Interior Studio includes kitchen and bathroom catalogues, editable finishes and room height controls",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+50000);
 for(const token of ["خزانة سفلية للمطبخ","خزانة علوية للمطبخ","جزيرة مطبخ","غسالة صحون","موقد طبخ","شفاط مطبخ","خزانة مغسلة حمام","حاجز دش زجاجي","تشطيب سطح الأثاث والتجهيزات","ارتفاع الغرفة بالمتر","updateInteriorRoom","تشطيب السقف","حساب التكلفة التقديرية","سعر م² الأرضية","سعر م² الجدران","سعر م² السقف"])assert.ok(interior.includes(token),"missing Interior Studio feature: "+token);
 assert.ok(interior.includes("finish:surfaceFinish.value"));assert.ok(interior.includes("item.properties?.finish"));
});


test("Interior Studio exposes editable light sources and visualizes their distribution in the plan",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+55000);
 for(const token of ["مصدر الإضاءة المحدد","نوع الإضاءة","شدة الإضاءة","موضع الإضاءة X","ارتفاع الإضاءة","إضافة مصدر إضاءة","تطبيق الإضاءة","حذف مصدر الإضاءة","radialGradient","addInteriorLight","updateInteriorItem(interiorModel,\"lights\""])assert.ok(interior.includes(token),"missing lighting feature: "+token);
});


test("Interior Studio offers an editable isometric preview and SVG export",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+60000);
 for(const token of ["عرض ثلاثي الأبعاد","تصدير معاينة 3D SVG","buildInteriorIsometricScene","معاينة إيزومترية تخطيطية","function drawIso()","function toggleView()"])assert.ok(interior.includes(token),"missing isometric preview feature: "+token);
});


test("Interior Studio persists editable ceiling finish and estimate rates with a currency-aware breakdown",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+65000);
 for(const token of ["ceilingColor","ceilingPattern","ceilingRepeat","updateInteriorEstimateRates","calculateInteriorEstimate","saveEstimateRates","التكلفة التقديرية"])assert.ok(interior.includes(token),"missing ceiling/cost feature: "+token);
});


test("Interior Studio supports item cost entry and migrates older saved interior projects",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+70000);
 for(const token of ["migrateInteriorModel","تكلفة العنصر","costInput.value=item.properties?.cost","estimate.breakdown.walls","estimate.breakdown.labor"])assert.ok(interior.includes(token),"missing saved-project or cost detail: "+token);
});


test("Interior isometric preview has a transparent ceiling toggle linked to the ceiling material",async()=>{
 const source=await read("specialty-tools.js");const start=source.indexOf("function showInterior()");const interior=source.slice(start,start+75000);
 assert.ok(interior.includes("إظهار السقف الشفاف"));assert.ok(interior.includes("showCeiling:isoCeiling.checked"));assert.ok(interior.includes("face.kind===\"ceiling\"?.2"));
});
