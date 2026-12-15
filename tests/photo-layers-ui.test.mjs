import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showPhotoStudio()");
const end=source.indexOf("\nlet brandModel",start);
const photo=source.slice(start,end);
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");

test("Photo Studio supports a persisted multi-image layer stack",()=>{
 assert.match(photo,/if\(!Array\.isArray\(photoModel\.layers\)\)photoModel\.layers=\[\]/);
 assert.match(photo,/إضافة طبقة صورة/);
 assert.match(photo,/photoModel\.layers\.push\(/);
 assert.match(photo,/function drawPhotoLayers\(target,done\)/);
 assert.match(photo,/ctx\.globalAlpha=entry\.layer\.opacity/);
});

test("Photo Studio layer controls provide visibility, opacity, ordering and deletion",()=>{
 assert.match(photo,/type:"checkbox","aria-label":"إظهار "/);
 assert.match(photo,/type:"range",min:"0",max:"1"/);
 assert.match(photo,/function moveLayer\(index,delta\)/);
 assert.match(photo,/photoModel\.layers\.splice\(index,1\)/);
 assert.match(photo,/renderLayers\(\);render\(\);/);
});

test("Photo Studio layers have responsive styling",()=>{
 assert.match(css,/\.photo-layer-panel/);
 assert.match(css,/@media\(max-width:760px\)/);
});

test("Photo Studio supports non-destructive brush strokes and a paint-only eraser",()=>{
 assert.match(photo,/photoModel\.paintStrokes=photoModel\.paintStrokes\.filter/);
 assert.match(photo,/function drawPaintStrokes\(target\)/);
 assert.match(photo,/globalCompositeOperation=stroke\.tool==="eraser"\?"destination-out":"source-over"/);
 assert.match(photo,/أداة الرسم على الصورة/);
 assert.match(photo,/لون الفرشاة/);
 assert.match(photo,/حجم الفرشاة/);
 assert.match(photo,/canvas\.addEventListener\("pointerdown"/);
 assert.match(photo,/canvas\.addEventListener\("pointermove"/);
 assert.match(photo,/photoModel\.paintStrokes\.pop\(\)/);
 assert.match(photo,/photoModel\.paintStrokes=\[\]/);
});

test("Photo Studio offers export-consistent color filter presets",()=>{
 assert.match(photo,/مرشح لوني للصورة/);
 assert.match(photo,/\["grayscale","أبيض وأسود"\]/);
 assert.match(photo,/\["sepia","بني كلاسيكي"\]/);
 assert.match(photo,/\["invert","ألوان معكوسة"\]/);
 assert.match(photo,/function applyPhotoFilterPreset\(imageData,preset\)/);
 assert.match(photo,/applyPhotoFilterPreset\(adjusted,photoModel\.filterPreset\|\|"none"\)/);
 assert.match(photo,/filterPreset\.addEventListener\("change"/);
});
