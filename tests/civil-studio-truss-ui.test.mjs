import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showCivilStudio()");
const end=source.indexOf("\nfunction ",start+20);
const studio=source.slice(start,end);
test("civil workbench exposes editable planar truss analysis",()=>{
 assert.match(source,/import \{ solvePlanarTruss \} from "\.\/civil-structural-engine\.mjs"/);
 assert.match(studio,/تحليل الجمالونات المستوية 2D/);
 assert.match(studio,/civilTrussNodes/);
 assert.match(studio,/civilTrussMembers/);
 assert.match(studio,/solvePlanarTruss\(values\)/);
 assert.match(studio,/قوى القضبان والإجهادات/);
 assert.match(studio,/خطأ الاتزان الرأسي/);
});
test("truss model inputs are included in project workspace persistence",()=>{
 assert.match(studio,/priorInputs\.truss=prior\.truss/);
 assert.match(source,/truss:\{nodesText:/);
});

test("civil workbench exposes the ETABS and SAP2000-style 2D frame solver",()=>{
 assert.match(source,/import \{ solvePlanarFrame \} from "\.\/civil-frame-engine\.mjs"/);
 assert.match(studio,/تحليل الإطارات المستوية 2D — ETABS \/ SAP2000/);
 assert.match(studio,/civilFrameNodes/);
 assert.match(studio,/civilFrameMembers/);
 assert.match(studio,/solvePlanarFrame\(values\)/);
 assert.match(studio,/قوى نهايات العناصر/);
});
