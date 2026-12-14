export const MODEL_MAKING_VERSION = 1;

const finite = (value, name) => {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new TypeError(`${name} must be a finite number`);
  return number;
};

export function createModelMakingDocument({ name = "Untitled maquette", scale = 100, unit = "mm", material = "foam-board", thickness = 2 } = {}) {
  const safeScale = finite(scale, "scale");
  const safeThickness = finite(thickness, "thickness");
  if (safeScale <= 0 || safeThickness <= 0) throw new RangeError("Scale and thickness must be greater than zero");
  if (!["mm", "cm", "m"].includes(unit)) throw new RangeError("Unsupported unit");
  return {
    type: "LOVA-MODEL-MAKING",
    version: MODEL_MAKING_VERSION,
    name: String(name),
    scale: safeScale,
    unit,
    defaultMaterial: String(material),
    defaultThickness: safeThickness,
    parts: [],
    updatedAt: new Date().toISOString()
  };
}

export function addModelPart(document, input) {
  if (!document || document.type !== "LOVA-MODEL-MAKING" || !Array.isArray(document.parts)) throw new TypeError("Invalid model-making document");
  const width = finite(input.width, "width");
  const height = finite(input.height, "height");
  const thickness = finite(input.thickness ?? document.defaultThickness, "thickness");
  const quantity = Math.trunc(finite(input.quantity ?? 1, "quantity"));
  if (width <= 0 || height <= 0 || thickness <= 0 || quantity < 1) throw new RangeError("Part dimensions and quantity must be positive");
  let generatedIndex = 1;
  while (document.parts.some(item => item.id === `part-${generatedIndex}`)) generatedIndex++;
  const part = {
    id: String(input.id || `part-${generatedIndex}`),
    name: String(input.name || `Part ${generatedIndex}`),
    kind: String(input.kind || "panel"),
    width, height, thickness, quantity,
    material: String(input.material || document.defaultMaterial),
    foldAllowance: Math.max(0, finite(input.foldAllowance ?? 0, "foldAllowance")),
    notes: String(input.notes || "")
  };
  if (document.parts.some(item => item.id === part.id)) throw new RangeError("Part id must be unique");
  document.parts.push(part);
  document.updatedAt = new Date().toISOString();
  return part;
}

export function calculateModelPartMetrics(document, part) {
  const scale = finite(document.scale, "scale");
  const factor = scale;
  const area = part.width * part.height * part.quantity;
  return {
    realWidth: part.width * factor,
    realHeight: part.height * factor,
    sheetArea: area,
    realArea: area * factor * factor,
    cutWidth: part.width + part.foldAllowance,
    cutHeight: part.height + part.foldAllowance
  };
}

export function createModelCutList(document) {
  if (!document || document.type !== "LOVA-MODEL-MAKING") throw new TypeError("Invalid model-making document");
  return document.parts.map(part => ({ ...part, ...calculateModelPartMetrics(document, part) }));
}

export function summarizeModelMaterials(document) {
  const totals = new Map();
  for (const part of createModelCutList(document)) {
    const key = `${part.material}|${part.thickness}`;
    const current = totals.get(key) || { material: part.material, thickness: part.thickness, pieces: 0, area: 0 };
    current.pieces += part.quantity;
    current.area += part.cutWidth * part.cutHeight * part.quantity;
    totals.set(key, current);
  }
  return [...totals.values()].sort((a, b) => a.material.localeCompare(b.material));
}

export function layoutModelCutSheet(document, { sheetWidth, sheetHeight, margin = 5, gap = 2 } = {}) {
  const width = finite(sheetWidth, "sheetWidth");
  const height = finite(sheetHeight, "sheetHeight");
  const safeMargin = finite(margin, "margin");
  const safeGap = finite(gap, "gap");
  if (width <= 0 || height <= 0 || safeMargin < 0 || safeGap < 0) throw new RangeError("Invalid sheet dimensions or spacing");
  const placements = [];
  let x = safeMargin, y = safeMargin, rowHeight = 0;
  for (const part of createModelCutList(document)) {
    for (let index = 0; index < part.quantity; index++) {
      let w = part.cutWidth, h = part.cutHeight, rotated = false;
      if (x + w > width - safeMargin && x + h <= width - safeMargin && y + w <= height - safeMargin) {
        [w, h] = [h, w]; rotated = true;
      }
      if (x + w > width - safeMargin) { x = safeMargin; y += rowHeight + safeGap; rowHeight = 0; }
      if (y + h > height - safeMargin) return { fits: false, sheetWidth: width, sheetHeight: height, placements, unplaced: { partId: part.id, remaining: part.quantity - index }, usedHeight: y + h };
      placements.push({ partId: part.id, name: part.name, x, y, width: w, height: h, rotated });
      x += w + safeGap;
      rowHeight = Math.max(rowHeight, h);
    }
  }
  return { fits: true, sheetWidth: width, sheetHeight: height, placements, unplaced: null, usedHeight: placements.length ? Math.max(...placements.map(p => p.y + p.height)) : safeMargin };
}
