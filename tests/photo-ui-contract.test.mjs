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
