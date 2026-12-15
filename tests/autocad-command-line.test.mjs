import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("AutoCAD workbench exposes executable coordinate command line", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  const start = source.indexOf("function showDrafting()");
  const end = source.indexOf("\\nlet architectureModel", start);
  assert.ok(start >= 0 && end > start, "AutoCAD workbench must exist");
  const cad = source.slice(start, end);
  for (const token of [
    'aria-label":"سطر أوامر الرسم الهندسي"',
    'LINE:{count:4,type:"line"}',
    'RECTANGLE:{count:4,type:"rectangle"}',
    'CIRCLE:{count:3,type:"ellipse"}',
    'command==="UNDO"',
    'command==="REDO"',
    'addDraftingEntity(draftingDocument',
    'checkpoint();render();renderProperties();save()'
  ]) assert.ok(cad.includes(token), "Missing executable CAD command support: " + token);
});
