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
