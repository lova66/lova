import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("interior design has a dedicated SketchUp workbench and isolated project snapshot", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /id:"interiorSketchUp",name:"LOVA Interior SketchUp Studio"/);
  assert.match(source, /function showSketchUpStudio\(editorId="sketchup"\)/);
  assert.match(source, /const interiorMode=editorId==="interiorSketchUp"/);
  assert.match(source, /const prior=saved\(editorId\)/);
  assert.match(source, /interiorMode\?"-interior-sketchup":""/);
  assert.match(source, /activeEditorId==="sketchup"\|\|activeEditorId==="interiorSketchUp"/);
  assert.match(source, /editor.kind==="interiorSketchUp"\)showSketchUpStudio\("interiorSketchUp"\)/);
  assert.match(source, /name:"SketchUp",editor:"interiorSketchUp"/);
  assert.match(source, /نمذجة فراغات التصميم الداخلي/);
});

test("interior SketchUp is not presented as the commercial SketchUp application", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /هذه ليست نسخاً أصلية من البرامج التجارية/);
  assert.match(source, /قائمة مرجعية وليست دليلاً على دمجها أو تشغيلها/);
});

test("interior SketchUp exposes room dimensions, optional ceiling and furniture placement controls", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /addInteriorSketchUpRoom, addInteriorSketchUpFurniture/);
  assert.match(source, /إنشاء غرفة داخلية كاملة/);
  assert.match(source, /إضافة قطعة أثاث/);
  assert.match(source, /عرض الغرفة/);
  assert.match(source, /سماكة الجدار/);
  assert.match(source, /إضافة سقف/);
  assert.match(source, /أريكة/);
  assert.match(source, /خزانة/);
});

test("interior SketchUp exposes real wall-opening controls and calls the geometric cutter", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  assert.match(source, /cutInteriorSketchUpWallOpening/);
  assert.match(source, /إنشاء فتحة فعلية في الجدار/);
  assert.match(source, /الجدار المراد فتحه/);
  assert.match(source, /نوع الفتحة/);
  assert.match(source, /ارتفاع جلسة النافذة/);
});
