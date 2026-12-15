import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showPhotoStudio()");
const end=source.indexOf("\nlet brandModel",start);
const photo=source.slice(start,end);
test("Photography Studio exposes sharpening and vignette sliders",()=>{
 assert.match(photo,/sharpen:\["حدة التفاصيل",0,100,1\]/);
 assert.match(photo,/vignette:\["تظليل الحواف",0,100,1\]/);
 assert.match(photo,/applyPhotoAdjustments\(pixels,photoModel\.settings\)/);
 assert.match(photo,/createPhotoHistory\(photoModel\.settings,50\)/);
});

test("Photography Studio waits for the processed canvas before PNG export",()=>{
 assert.match(photo,/function drawTo\(target,maxDimension=Infinity,onReady=null\)/);
 assert.match(photo,/if\(typeof onReady==="function"\)onReady\(target\)/);
 assert.match(photo,/drawTo\(out,Infinity,\(\)=>out\.toBlob/);
 assert.doesNotMatch(photo,/const img=new Image\(\);img\.onload=finish/);
});


test("Photography Studio exposes percentile auto levels as an export-consistent filter",()=>{
 assert.match(photo,/\["auto-levels","مستويات تلقائية"\]/);
 assert.match(photo,/if\(preset==="auto-levels"\)return applyPhotoAutoLevels\(imageData\)/);
 assert.match(source,/applyPhotoAutoLevels/);
});


test("Photography Studio exposes independent shadow, midtone and highlight controls",()=>{
 assert.match(photo,/shadows:\["الظلال",-100,100,1\]/);
 assert.match(photo,/midtones:\["الدرجات المتوسطة",-100,100,1\]/);
 assert.match(photo,/highlights:\["الإضاءات",-100,100,1\]/);
 assert.match(photo,/tonePoints=\[0,64\+\(settings\.shadows\|\|0\)\*\.55,128\+\(settings\.midtones\|\|0\)\*\.55,192\+\(settings\.highlights\|\|0\)\*\.55,255\]/);
});

test("Photography Studio shows RGB and luminance histogram with clipping diagnostics",()=>{
 assert.match(photo,/photo-histogram-panel/);
 assert.match(photo,/drawHistogram\(ctx\.getImageData\(0,0,target\.width,target\.height\)\)/);
 assert.match(photo,/shadowClipPercent\.toFixed\(1\)/);
 assert.match(photo,/highlightClipPercent\.toFixed\(1\)/);
});


test("Photography Studio supports press-and-hold before and after comparison",()=>{
 assert.match(photo,/معاينة قبل التعديل/);
 assert.match(photo,/function drawOriginal\(target\)/);
 assert.match(photo,/pointerdown/);
 assert.match(photo,/pointerup/);
 assert.match(photo,/معاينة الأصل قبل تعديلات الإضاءة والألوان والطبقات والرسم والقناع/);
});
