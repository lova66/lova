import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const ui=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const css=readFileSync(new URL("../styles.css",import.meta.url),"utf8");
test("Archicad is routed to its own persistent native workbench",()=>{assert.match(ui,/function showArchicadStudio\(editorId="archicad",profileName="Archicad"\)/);assert.match(ui,/editor\.kind==="archicad"\)showArchicadStudio/);assert.match(ui,/activeEditorId==="archicad"\|\|activeEditorId==="chiefArchitect"\)return\{model:archicadModel\}/);assert.match(ui,/saved\(editorId\)/)});
test("Archicad workbench exposes stories, BIM elements, composites, zones, renovation, views, schedules and JSON interchange",()=>{for(const phrase of ["إضافة قصة مبنى","إضافة عنصر BIM","تحديث خصائص العنصر المحدد","إنشاء مركب بطبقة","إضافة منطقة وحساب مساحتها","مرحلة التجديد","إنشاء مشهد","إنشاء لوحة توثيق","تصدير جدول العناصر CSV","تصدير الواجهة SVG","تصدير القطاع SVG","تصدير المنظور الثلاثي SVG","نوع المعاينة","previewType.addEventListener","renderArchicad3dSvg(archicadModel)","استيراد مشروع Archicad JSON"])assert.ok(ui.includes(phrase),phrase)});
test("Archicad layout is responsive on tablet and phone",()=>{assert.match(css,/\.archicad-controls/);assert.match(css,/@media\(max-width:850px\)/);assert.match(css,/@media\(max-width:560px\)/)});
