import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showInterior()"),end=source.indexOf("\nfunction ",start+20),studio=source.slice(start,end);
test("Chief Architect is available as a dedicated interior-design workbench",()=>{assert.match(source,/from "\.\/chief-architect-engine\.mjs"/);for(const token of ["Chief Architect — مخطط المنزل السكني","إضافة جدار داخلي","إضافة غرفة","إضافة باب \/ نافذة","تطبيق السقف","إضافة درج","إضافة خزانة","تطبيق التشطيب على العنصر المحدد","نوع الخامة","لون التشطيب","إضافة تجهيز مطبخ / حمام","نوع تجهيز المطبخ أو الحمام","renderChiefArchitectPlanSvg"])assert.ok(studio.includes(token),token)});
test("Chief Architect residential plan is persisted with the interior project",()=>{assert.match(source,/cadModel:interiorCadModel,chiefPlan/);assert.match(studio,/chiefPlan\};save\(\)/);assert.match(studio,/toolbar\.append\(btn\("Chief Architect/)});

test("offers independent finish targets and imports the finish engine",()=>{assert.match(source,/updateChiefFinish/);for(const token of ["room-floor","room-ceiling","wall","cabinet","roof"])assert.ok(studio.includes(token),token)});

test("Chief Architect UI exposes kitchen and bathroom fixture controls",()=>{assert.match(source,/addChiefFixture/);for(const token of ["sink","toilet","shower","bathtub","cooktop","fridge","dishwasher","washing-machine","kitchen-island","fixture"])assert.ok(studio.includes(token),token)});
