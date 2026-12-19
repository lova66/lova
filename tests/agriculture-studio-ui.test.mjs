import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
test("agriculture workbench exposes crop water balance and saves its inputs",()=>{
 assert.match(source,/calculateCropWaterRequirement/);
 assert.match(source,/\["crop-water","الاحتياج المائي للمحصول"\]/);
 assert.match(source,/referenceEt0MmPerDay/);
 assert.match(source,/effectiveRainfallMmPerDay/);
 assert.match(source,/seasonalGrossVolumeM3/);
 assert.match(source,/activeEditorId==="agriculture"\)return\{calculator:/);
});

test("agriculture workbench exposes pump scheduling inputs and results",()=>{
 assert.match(source,/\["schedule","جدولة تشغيل المضخة"\]/);
 assert.match(source,/calculateIrrigationSchedule/);
 assert.match(source,/requiredRuntimeHours/);
 assert.match(source,/lastDayRuntimeHours/);
});
