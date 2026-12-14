import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showInterior()");
const end=source.indexOf("\nfunction ",start+20);
const interior=source.slice(start,end>start?end:undefined);

test("Interior Studio canvas is keyboard accessible",()=>{
 assert.match(interior,/role:"application"/);
 assert.match(interior,/"tabindex":"0"/);
});
test("Interior Studio supports keyboard delete, duplicate and constrained movement",()=>{
 assert.match(interior,/key==="delete"\|\|key==="backspace"/);
 assert.match(interior,/key==="d"/);
 assert.match(interior,/\["arrowup","arrowdown","arrowleft","arrowright"\]/);
 assert.match(interior,/updateInteriorItem\(interiorModel/);
});

test("Interior Studio exposes visible duplicate and quarter-turn rotation controls",()=>{
 assert.match(interior,/btn\("نسخ العنصر",duplicateSelected\)/);
 assert.match(interior,/btn\("تدوير \+90°",\(\)=>rotateSelected\(90\)\)/);
 assert.match(interior,/btn\("تدوير -90°",\(\)=>rotateSelected\(-90\)\)/);
 assert.match(interior,/function duplicateSelected\(\)/);
 assert.match(interior,/function rotateSelected\(delta\)/);
});

test("Interior Studio includes expanded furniture and fixture presets with collision-aware placement",()=>{
 for(const id of ["sectional","armchair","single-bed","dresser","nightstand","coffee-table","desk","office-chair","bookcase","tv-unit","fridge","oven","washing-machine","bathtub","mirror","floor-lamp"]) assert.ok(interior.includes('["'+id+'"'),"missing preset "+id);
 assert.match(interior,/function findOpenPlacement\(width,depth\)/);
 assert.match(interior,/interiorModel\.data\.objects\.some\(item=>x<item\.x\+item\.width/);
 assert.match(interior,/لا توجد مساحة فارغة كافية لهذا العنصر/);
});

test("Interior Studio exports editable furniture, rug and material schedules as CSV",()=>{
 assert.match(interior,/تصدير جدول العناصر CSV/);
 assert.match(interior,/lova-interior-schedule\.csv/);
 assert.match(interior,/interiorModel\.data\.objects\.map/);
 assert.match(interior,/interiorModel\.data\.rugs\.map/);
 assert.match(interior,/interiorModel\.data\.materials\.map/);
});
