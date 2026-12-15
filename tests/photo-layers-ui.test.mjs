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

test("Photo Studio supports editable text layers in preview and PNG export",()=>{
 assert.match(photo,/photoModel\.textLayers=photoModel\.textLayers\.filter/);
 assert.match(photo,/إضافة طبقة نص/);
 assert.match(photo,/function drawPhotoText\(target\)/);
 assert.match(photo,/drawPaintStrokes\(target\);drawPhotoText\(target\)/);
 assert.match(photo,/function renderTextLayers\(\)/);
 assert.match(photo,/aria-label":"محتوى النص"/);
 assert.match(photo,/aria-label":"لون النص"/);
 assert.match(photo,/aria-label":"حجم النص"/);
 assert.match(photo,/textLayers\.splice\(index,1\)/);
});

test("Photo Studio supports non-destructive hide and reveal masks",()=>{
 assert.match(photo,/photoModel\.maskStrokes=photoModel\.maskStrokes\.filter/);
 assert.match(photo,/تفعيل وضع القناع/);
 assert.match(photo,/إخفاء أجزاء من الصورة/);
 assert.match(photo,/استعادة الأجزاء المخفية/);
 assert.match(photo,/function drawPhotoMask\(target\)/);
 assert.match(photo,/globalCompositeOperation="destination-in"/);
 assert.match(photo,/activeMaskStroke/);
 assert.match(photo,/photoModel\.maskStrokes\.pop\(\)/);
 assert.match(photo,/photoModel\.maskStrokes=\[\]/);
});

test("Photo Studio supports draggable area selection and committed crop export",()=>{
 assert.match(photo,/تفعيل تحديد وقص المنطقة/);
 assert.match(photo,/function drawSelection\(target\)/);
 assert.match(photo,/function applySelectedCrop\(\)/);
 assert.match(photo,/قص المنطقة المحددة/);
 assert.match(photo,/selectionStart=point/);
 assert.match(photo,/selectionRect=\{x,y,width:Math\.abs\(point\.x-selectionStart\.x\),height:Math\.abs\(point\.y-selectionStart\.y\)\}/);
 assert.match(photo,/out\.getContext\("2d"\)\.drawImage\(source,sx,sy,sw,sh,0,0,sw,sh\)/);
 assert.match(photo,/photoModel\.maskStrokes=\[\]/);
 assert.match(photo,/تم القص ودمج التعديلات الحالية/);
});


test("Photography specialty advertises the implemented editing workflow",()=>{
 const editor=source.match(/\{id:"photo",name:"LOVA Photography Studio"[\\s\\S]*?specialties:\["photography"\]\}/)?.[0]||"";
 for(const capability of ["فرشاة رسم وممحاة مستقلة","أقنعة إخفاء واستعادة غير إتلافية","طبقات نصية قابلة للتحرير","حدة التفاصيل وتظليل الحواف","تراجع وإعادة وحفظ المشروع محلياً","تصدير PNG"])assert.ok(editor.includes(capability),capability);
});
