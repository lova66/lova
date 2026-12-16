/**
 * LOVA Editor Core — versioned, editable project documents.
 * Framework-free and safe to import in browsers or Node tests.
 */
export const DOCUMENT_VERSION = 1;
export const CORE_SCHEMA = "lova.editor-document";

const clone = value => value == null ? value : structuredClone(value);
const now = () => new Date().toISOString();
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function createDocument({ id, specialty, title = "مشروع جديد", units = "metric", data = {} } = {}) {
  if (!id || !specialty) throw new TypeError("Document id and specialty are required.");
  return {
    schema: CORE_SCHEMA, version: DOCUMENT_VERSION, id: String(id),
    specialty: String(specialty), title: String(title), units,
    createdAt: now(), updatedAt: now(), revision: 0,
    metadata: { app: "LOVA", format: "native-editable" },
    data: clone(data), assets: [], history: { undo: [], redo: [] }
  };
}

export function validateDocument(doc) {
  const errors = [];
  if (!isObject(doc)) return { valid: false, errors: ["Document must be an object."] };
  if (doc.schema !== CORE_SCHEMA) errors.push("Unsupported document schema.");
  if (doc.version !== DOCUMENT_VERSION) errors.push("Unsupported document version.");
  if (typeof doc.id !== "string" || !doc.id) errors.push("Missing document id.");
  if (typeof doc.specialty !== "string" || !doc.specialty) errors.push("Missing specialty slug.");
  if (typeof doc.title !== "string") errors.push("Title must be a string.");
  if (!isObject(doc.data)) errors.push("Document data must be an object.");
  if (!Array.isArray(doc.assets)) errors.push("Assets must be an array.");
  if (!isObject(doc.history) || !Array.isArray(doc.history.undo) || !Array.isArray(doc.history.redo)) errors.push("Invalid history state.");
  return { valid: errors.length === 0, errors };
}

function snapshot(doc) {
  const copy = clone(doc);
  copy.history = { undo: [], redo: [] };
  return copy;
}

export function applyOperation(doc, operation) {
  const checked = validateDocument(doc);
  if (!checked.valid) throw new TypeError(checked.errors.join(" "));
  if (!isObject(operation) || typeof operation.type !== "string" || typeof operation.path !== "string")
    throw new TypeError("Operation requires a type and path.");
  const parts = operation.path.split(".").filter(Boolean);
  if (!parts.length || ["history", "schema", "version", "id", "revision"].includes(parts[0]))
    throw new TypeError("Operation path is reserved or empty.");
  if (parts.some(part => ["__proto__", "prototype", "constructor"].includes(part)))
    throw new TypeError("Operation path contains a forbidden prototype property.");
  const next = clone(doc);
  let parent = next.data;
  for (const part of parts.slice(0, -1)) {
    const current = Object.prototype.hasOwnProperty.call(parent, part) ? parent[part] : undefined;
    if (!isObject(current) && !Array.isArray(current)) parent[part] = {};
    parent = parent[part];
  }
  const key = parts.at(-1);
  const exists = Object.prototype.hasOwnProperty.call(parent, key);
  const before = exists ? clone(parent[key]) : undefined;
  let removed;
  if (operation.type === "set") parent[key] = clone(operation.value);
  else if (operation.type === "delete") delete parent[key];
  else if (operation.type === "insert") {
    if (!Array.isArray(parent[key])) parent[key] = [];
    const index = operation.index == null ? parent[key].length : operation.index;
    if (!Number.isInteger(index) || index < 0 || index > parent[key].length) throw new RangeError("Invalid insert index.");
    parent[key].splice(index, 0, clone(operation.value));
  } else if (operation.type === "remove") {
    if (!Array.isArray(parent[key]) || !Number.isInteger(operation.index) || operation.index < 0 || operation.index >= parent[key].length)
      throw new RangeError("Invalid remove index.");
    removed = clone(parent[key][operation.index]);
    parent[key].splice(operation.index, 1);
  } else throw new TypeError("Unsupported operation type.");
  next.revision += 1;
  next.updatedAt = now();
  next.history.undo.push({ operation: clone(operation), before, existed: exists, removed });
  if (next.history.undo.length > 100) next.history.undo.shift();
  next.history.redo = [];
  return next;
}

export function undoDocument(doc) {
  if (!doc.history?.undo?.length) return doc;
  const next = clone(doc), entry = next.history.undo.pop(), parts = entry.operation.path.split(".");
  let parent = next.data;
  for (const part of parts.slice(0, -1)) parent = parent?.[part];
  const key = parts.at(-1), op = entry.operation;
  if (op.type === "insert") parent[key].splice(op.index ?? parent[key].length - 1, 1);
  else if (op.type === "remove") parent[key].splice(op.index, 0, clone(entry.removed));
  else if (entry.existed) parent[key] = clone(entry.before);
  else delete parent[key];
  next.history.redo.push(entry);
  next.revision += 1; next.updatedAt = now();
  return next;
}

export function redoDocument(doc) {
  if (!doc.history?.redo?.length) return doc;
  const next = clone(doc), entry = next.history.redo.pop();
  next.history.undo.push(entry);
  const op = entry.operation, parts = op.path.split(".");
  let parent = next.data;
  for (const part of parts.slice(0, -1)) {
    if (!isObject(parent[part]) && !Array.isArray(parent[part])) parent[part] = {};
    parent = parent[part];
  }
  const key = parts.at(-1);
  if (op.type === "set") parent[key] = clone(op.value);
  else if (op.type === "delete") delete parent[key];
  else if (op.type === "insert") { if (!Array.isArray(parent[key])) parent[key] = []; parent[key].splice(op.index ?? parent[key].length, 0, clone(op.value)); }
  else if (op.type === "remove") parent[key].splice(op.index, 1);
  next.revision += 1; next.updatedAt = now();
  return next;
}

export function serializeDocument(doc) {
  const checked = validateDocument(doc);
  if (!checked.valid) throw new TypeError(checked.errors.join(" "));
  return JSON.stringify({ ...doc, history: { undo: [], redo: [] } }, null, 2);
}

export function deserializeDocument(source) {
  const parsed = typeof source === "string" ? JSON.parse(source) : clone(source);
  const checked = validateDocument(parsed);
  if (!checked.valid) throw new TypeError(checked.errors.join(" "));
  parsed.history = { undo: [], redo: [] };
  return parsed;
}

export function createAutosave({ save, delay = 500, onState = () => {} } = {}) {
  if (typeof save !== "function") throw new TypeError("Autosave requires a save function.");
  let timer = null, sequence = 0, saved = 0;
  return {
    schedule(document) {
      const current = ++sequence;
      onState("pending");
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await save(serializeDocument(document));
          if (current >= saved) { saved = current; onState("saved"); }
        } catch (error) { onState("error", error); }
      }, delay);
    },
    async flush(document) {
      clearTimeout(timer);
      const current = ++sequence;
      onState("saving");
      try { await save(serializeDocument(document)); saved = current; onState("saved"); return true; }
      catch (error) { onState("error", error); throw error; }
    },
    cancel() { clearTimeout(timer); timer = null; }
  };
}
