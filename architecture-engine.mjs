import { createDocument, validateDocument } from "./editor-core.mjs";

export const ARCHITECTURE_SCHEMA = "lova.architecture-model";
const finite = n => Number.isFinite(n);
const clone = v => structuredClone(v);

export function createArchitectureModel({ id, title = "مخطط معماري", units = "m", grid = 0.1 } = {}) {
  if (!id) throw new TypeError("Architecture project id is required.");
  if (!finite(grid) || grid <= 0) throw new RangeError("Grid spacing must be positive.");
  const document = createDocument({
    id, specialty: "architecture", title, units,
    data: {
      domainSchema: ARCHITECTURE_SCHEMA, grid,
      levels: [{ id: "level-1", name: "الطابق الأرضي", elevation: 0 }],
      elements: [], views: [{ id: "plan-ground", type: "plan", levelId: "level-1", name: "المسقط الأرضي" }]
    }
  });
  return document;
}

function ensureArchitecture(doc) {
  const valid = validateDocument(doc);
  if (!valid.valid) throw new TypeError(valid.errors.join(" "));
  if (doc.specialty !== "architecture" || doc.data.domainSchema !== ARCHITECTURE_SCHEMA)
    throw new TypeError("Not a LOVA Architecture Studio document.");
}

export function snapCoordinate(value, grid) {
  if (!finite(value) || !finite(grid) || grid <= 0) throw new RangeError("Invalid coordinate or grid.");
  return Math.round(value / grid) * grid;
}

export function addArchitectureElement(doc, element) {
  ensureArchitecture(doc);
  if (!element || !["wall", "door", "window", "column", "room"].includes(element.type))
    throw new TypeError("Unsupported architecture element.");
  const { x, y, width, height } = element;
  if (![x, y, width, height].every(finite) || width <= 0 || height <= 0)
    throw new RangeError("Element geometry must use finite coordinates and positive dimensions.");
  const grid = doc.data.grid;
  const normalized = {
    id: element.id || globalThis.crypto?.randomUUID?.() || "element-" + (doc.data.elements.length + 1),
    type: element.type,
    levelId: element.levelId || doc.data.levels[0].id,
    x: snapCoordinate(x, grid), y: snapCoordinate(y, grid),
    width: Math.max(grid, snapCoordinate(width, grid)), height: Math.max(grid, snapCoordinate(height, grid)),
    rotation: finite(element.rotation) ? element.rotation : 0,
    properties: clone(element.properties || {})
  };
  if (normalized.width <= 0 || normalized.height <= 0) throw new RangeError("Element is smaller than the active grid.");
  const next = clone(doc);
  if (next.data.elements.some(item => item.id === normalized.id)) throw new Error("Duplicate architecture element id.");
  next.data.elements.push(normalized);
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

export function updateArchitectureElement(doc, id, patch) {
  ensureArchitecture(doc);
  const next = clone(doc), index = next.data.elements.findIndex(item => item.id === id);
  if (index < 0) throw new Error("Architecture element not found.");
  const current = next.data.elements[index], merged = { ...current, ...clone(patch), id: current.id };
  for (const key of ["x", "y", "width", "height"]) if (!finite(merged[key])) throw new TypeError("Invalid geometry field: " + key);
  if (merged.width <= 0 || merged.height <= 0) throw new RangeError("Element dimensions must be positive.");
  for (const key of ["x", "y", "width", "height"]) merged[key] = snapCoordinate(merged[key], next.data.grid);
  next.data.elements[index] = merged;
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

export function removeArchitectureElement(doc, id) {
  ensureArchitecture(doc);
  const next = clone(doc), before = next.data.elements.length;
  next.data.elements = next.data.elements.filter(item => item.id !== id);
  if (next.data.elements.length === before) throw new Error("Architecture element not found.");
  next.revision += 1; next.updatedAt = new Date().toISOString();
  return next;
}

export function calculateRoomArea(doc, roomId) {
  ensureArchitecture(doc);
  const room = doc.data.elements.find(item => item.id === roomId && item.type === "room");
  if (!room) throw new Error("Room not found.");
  return room.width * room.height;
}

export function validateArchitectureModel(doc) {
  ensureArchitecture(doc);
  const errors = [], ids = new Set(), levels = new Set(doc.data.levels.map(level => level.id));
  for (const element of doc.data.elements) {
    if (ids.has(element.id)) errors.push("Duplicate element id: " + element.id);
    ids.add(element.id);
    if (!levels.has(element.levelId)) errors.push("Unknown level for element: " + element.id);
    if (![element.x, element.y, element.width, element.height].every(finite) || element.width <= 0 || element.height <= 0)
      errors.push("Invalid geometry: " + element.id);
  }
  return { valid: errors.length === 0, errors, elementCount: doc.data.elements.length };
}
