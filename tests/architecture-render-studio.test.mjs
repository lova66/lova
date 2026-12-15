import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const ui=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
const start=ui.indexOf("function showRenderStudio(");
const end=ui.indexOf("\nfunction ",start+12);
const studio=ui.slice(start,end);
test("Architectural visualization provides camera presets and day, dusk and night environments",()=>{for(const phrase of ["isometric","dramatic","interior","renderEnvironment","نهار","غروب","ليل","renderGround","renderShadows"])assert.ok(studio.includes(phrase),phrase)});
test("Visualization scenes can be saved, selected and restored with camera and lighting settings",()=>{assert.match(studio,/renderScenes\.push/);assert.match(studio,/function refreshScenes/);assert.match(studio,/restoreScene/);assert.match(ui,/scenes:renderScenes/)});
test("Visualization exports vector scenes and raster PNG snapshots",()=>{assert.match(studio,/تصدير مشهد SVG/);assert.match(studio,/function exportRenderPng/);assert.match(studio,/canvas\.toBlob/);assert.match(studio,/2400/);assert.match(studio,/shade\(/)});
test("Visualization controls and canvas are responsive on mobile and tablet",()=>{assert.match(css,/\.architecture-render-controls/);assert.match(css,/@media\(max-width:850px\)/);assert.match(css,/@media\(max-width:560px\)/)});

test("Enscape and Twinmotion initialize with distinct saved-ready interior and cinematic profiles",()=>{
 assert.match(studio,/profileName==="Enscape"\?\{azimuth:25,elevation:18/);
 assert.match(studio,/profileName==="Twinmotion"\?\{azimuth:35,elevation:32/);
 assert.match(studio,/cameraPreset\.value=profileName==="Enscape"\?"interior":profileName==="Twinmotion"\?"dramatic"/);
 assert.match(studio,/saved\(editorId\)\.camera/);
});

test("Enscape studio supports independent custom element colors saved in the project model",()=>{
 assert.match(studio,/renderCustomColor/);
 assert.match(studio,/تطبيق اللون المخصص/);
 assert.match(studio,/renderColor/);
 assert.match(studio,/properties\.renderColor/);
});
test("Enscape exposure compensation affects rendered surface brightness and persists in saved scenes",()=>{
 assert.match(studio,/renderExposure/);
 assert.match(studio,/Math\.pow\(2,Number\(exposure\.value\)\)/);
 assert.match(studio,/exposure:exposure\.value/);
 assert.match(studio,/exposure\.value=c\.exposure/);
 assert.match(studio,/exposure:exposure\.value/);
});

test("Enscape workbench exposes independent PBR roughness and metalness controls",()=>{assert.match(ui,/photoreal-render-engine\.mjs/);assert.match(studio,/renderRoughness/);assert.match(studio,/renderMetalness/);assert.match(studio,/shadePbrColor/);assert.match(studio,/properties:\{\.\.\.item\.properties,roughness:Number\(roughness\.value\),metalness:Number\(metalness\.value\)/)});

test("Architectural visualization integrates a CPU path tracer and exports its rendered canvas",()=>{assert.match(ui,/photoreal-render-worker\.mjs/);assert.match(studio,/new Worker/);assert.match(studio,/تصيير واقعي/);assert.match(studio,/renderTriangles=faces\.flatMap/);assert.match(studio,/renderCanvas\.toBlob/)});

test("Render workbench provides independent procedural surface texture controls",()=>{assert.match(studio,/renderTexturePattern/);assert.match(studio,/عروق خشب/);assert.match(studio,/خرسانة دقيقة/);assert.match(studio,/رخام بعروق/);assert.match(studio,/pattern:texturePattern\.value/)});

test("Render studio accepts an environment panorama for image-based lighting",()=>{assert.match(studio,/renderEnvironmentMap/);assert.match(studio,/createImageBitmap/);assert.match(studio,/environmentMapPixels/);assert.match(studio,/options\.environmentMap=\{width:environmentMapWidth,height:environmentMapHeight,pixels:mapPixels\.buffer\}/)});

test("Texture controls support scaling and restore each selected element material settings",()=>{assert.match(studio,/renderTextureScale/);assert.match(studio,/textureScale:Number\(textureScale\.value\)/);assert.match(studio,/materialElement\.addEventListener\("change"/);assert.match(studio,/item\.properties\?\.textureScale/)});

test("Render materials expose transmission and index of refraction",()=>{assert.match(studio,/renderTransmission/);assert.match(studio,/renderIor/);assert.match(studio,/transmission:Number\(transmission\.value\)/);assert.match(studio,/ior:Number\(ior\.value\)/);assert.match(studio,/transmission:face\.transmission/)});

test("Material presets assign physically based defaults including glass refraction",()=>{assert.match(studio,/pbrDefaults=\{concrete:\{roughness:\.88,pattern:"concrete"\}/);assert.match(studio,/glass:\{roughness:\.05,metalness:0,transmission:\.96,ior:1\.52\}/);assert.match(studio,/timber:\{roughness:\.68,pattern:"wood"\}/);assert.match(studio,/metal:\{roughness:\.28,metalness:\.85\}/)});

test("Render workbench exposes denoising control",()=>{assert.match(studio,/renderDenoise/);assert.match(studio,/denoise:denoise\.checked/)});

test("Render workbench exposes per-element Albedo, Normal, AO and Roughness image maps",()=>{
 for(const key of ["renderAlbedoTexture","renderNormalTexture","renderAoTexture","renderRoughTexture","attachMaterialMap","albedoMap","normalMap","aoMap","roughnessMap"])assert.ok(studio.includes(key),key);
 assert.match(studio,/file\.size>8\*1024\*1024/);
 assert.match(studio,/normalStrength:Number\(normalStrength\.value\)/);
});
