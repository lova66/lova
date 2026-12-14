import test from "node:test";
import assert from "node:assert/strict";
import { createModelMakingDocument, addModelPart, createModelCutList, summarizeModelMaterials, layoutModelCutSheet } from "../model-making-engine.mjs";

test("creates a validated, editable scaled maquette document", () => {
  const doc = createModelMakingDocument({ name: "House study", scale: 100, unit: "mm", thickness: 3 });
  assert.equal(doc.type, "LOVA-MODEL-MAKING");
  assert.equal(doc.scale, 100);
  assert.throws(() => createModelMakingDocument({ scale: 0 }), RangeError);
});

test("adds parts and derives scaled dimensions and cut allowances", () => {
  const doc = createModelMakingDocument({ scale: 50, thickness: 2 });
  addModelPart(doc, { id: "wall-a", name: "North wall", width: 80, height: 40, quantity: 2, foldAllowance: 3 });
  const [part] = createModelCutList(doc);
  assert.equal(part.realWidth, 4000);
  assert.equal(part.realHeight, 2000);
  assert.equal(part.cutWidth, 83);
  assert.equal(part.sheetArea, 6400);
  assert.throws(() => addModelPart(doc, { id: "wall-a", width: 2, height: 3 }), RangeError);
  assert.throws(() => addModelPart(doc, { width: -1, height: 3 }), RangeError);
});

test("groups material takeoff by material and thickness", () => {
  const doc = createModelMakingDocument({ thickness: 2, material: "card" });
  addModelPart(doc, { width: 10, height: 20, quantity: 3 });
  addModelPart(doc, { width: 5, height: 5, material: "wood", thickness: 4 });
  const rows = summarizeModelMaterials(doc);
  assert.equal(rows.length, 2);
  assert.equal(rows.find(x => x.material === "card").pieces, 3);
});

test("cut-sheet layout places parts or reports the first unplaced part", () => {
  const doc = createModelMakingDocument();
  addModelPart(doc, { id: "a", width: 20, height: 10, quantity: 2 });
  const fit = layoutModelCutSheet(doc, { sheetWidth: 60, sheetHeight: 30, margin: 2, gap: 2 });
  assert.equal(fit.fits, true);
  assert.equal(fit.placements.length, 2);
  const overflow = layoutModelCutSheet(doc, { sheetWidth: 15, sheetHeight: 15, margin: 2 });
  assert.equal(overflow.fits, false);
  assert.equal(overflow.unplaced.partId, "a");
});

test("rejects invalid cut-sheet geometry", () => {
  const doc = createModelMakingDocument();
  assert.throws(() => layoutModelCutSheet(doc, { sheetWidth: 0, sheetHeight: 20 }), RangeError);
});


test("generated part ids remain unique after removing an earlier part", () => {
  const doc = createModelMakingDocument();
  const first = addModelPart(doc, { width: 10, height: 10 });
  addModelPart(doc, { width: 20, height: 10 });
  doc.parts = doc.parts.filter(part => part.id !== first.id);
  const next = addModelPart(doc, { width: 30, height: 10 });
  assert.equal(new Set(doc.parts.map(part => part.id)).size, 2);
  assert.equal(next.id, "part-1");
});
