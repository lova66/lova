import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("AutoCAD workbench exposes executable coordinate command line", async () => {
  const source = await readFile(new URL("../specialty-tools.js", import.meta.url), "utf8");
  const start = source.indexOf("function showDrafting()");
  const commandInput = source.indexOf("drafting-command-input", start);
  assert.ok(start >= 0 && commandInput > start, "AutoCAD workbench and command line must exist");
  const commandEnd = source.indexOf("cadCommandInput.addEventListener", commandInput);\n  assert.ok(commandEnd > commandInput, "Command execution handler must be wired");\n  const cad = source.slice(start, commandEnd);
  for (const token of [
    'aria-label":"سطر أوامر الرسم الهندسي"',
    'LINE:{count:4,type:"line"}',
    'RECTANGLE:{count:4,type:"rectangle"}',
    'raw.split(/[\\s,]+/)',
    'CIRCLE:{count:3,type:"ellipse"}',
    'ARC:{count:5,type:"arc"}',
    'type:"arc",cx,cy,radius,startAngle,endAngle',
    'command==="UNDO"',
    'command==="REDO"',
    '["TRIM","EXTEND","CHAMFER","FILLET"].includes(command)',
    'trimDraftingLine(draftingDocument,selectedId,cutterId,side)',
    'extendDraftingLine(draftingDocument,selectedId,cutterId,side)',
    'chamferDraftingLines(draftingDocument,selectedId,cutterId,distance)',
    'filletDraftingLines(draftingDocument,selectedId,cutterId,distance)',
    'addDraftingEntity(draftingDocument',
    'checkpoint();render();renderProperties();save()'
  ]) assert.ok(cad.includes(token), "Missing executable CAD command support: " + token);
});
