import { validateModelingScene } from "./modeling-3d-engine.mjs";

const clone = value => structuredClone(value);
const finite = Number.isFinite;

function selectedFace(object, faceIndex) {
  if (!object || !Number.isInteger(faceIndex) || faceIndex < 0 || faceIndex >= object.faces.length) {
    throw new RangeError("Face index is outside the selected mesh.");
  }
  const face = object.faces[faceIndex];
  if (!Array.isArray(face) || face.length < 3) throw new TypeError("A polygon face is required.");
  return face;
}

function faceNormal(vertices, face) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < face.length; i++) {
    const a = vertices[face[i]], b = vertices[face[(i + 1) % face.length]];
    x += (a.y - b.y) * (a.z + b.z);
    y += (a.z - b.z) * (a.x + b.x);
    z += (a.x - b.x) * (a.y + b.y);
  }
  const length = Math.hypot(x, y, z);
  if (!finite(length) || length < 1e-9) throw new TypeError("Cannot edit a degenerate face.");
  return { x: x / length, y: y / length, z: z / length };
}

function prepare(scene, id, faceIndex) {
  const check = validateModelingScene(scene);
  if (!check.valid) throw new TypeError(check.errors.join(" "));
  const next = clone(scene);
  const object = next.objects.find(item => item.id === id);
  if (!object) throw new Error("Object not found.");
  const face = selectedFace(object, faceIndex);
  return { next, object, face };
}

/** Extrudes one polygon face along its computed normal and creates side walls. */
export function extrudeBlenderFace(scene, id, faceIndex, distance = 1) {
  if (!finite(distance) || distance === 0 || Math.abs(distance) > 10000) {
    throw new RangeError("Extrusion distance must be finite, non-zero and within ±10000.");
  }
  const { next, object, face } = prepare(scene, id, faceIndex);
  const normal = faceNormal(object.vertices, face);
  const start = object.vertices.length;
  for (const index of face) {
    const point = object.vertices[index];
    object.vertices.push({
      x: point.x + normal.x * distance,
      y: point.y + normal.y * distance,
      z: point.z + normal.z * distance
    });
  }
  const sides = face.map((index, i) => [
    index,
    face[(i + 1) % face.length],
    start + (i + 1) % face.length,
    start + i
  ]);
  object.faces.splice(faceIndex, 1, ...sides, face.map((_, i) => start + i));
  next.revision++;
  const result = validateModelingScene(next);
  if (!result.valid) throw new TypeError(result.errors.join(" "));
  return next;
}

/** Insets a polygon face by a normalized fraction, retaining a closed rim. */
export function insetBlenderFace(scene, id, faceIndex, amount = 0.15) {
  if (!finite(amount) || amount <= 0 || amount >= 0.9) {
    throw new RangeError("Inset amount must be greater than zero and less than 0.9.");
  }
  const { next, object, face } = prepare(scene, id, faceIndex);
  const center = face.reduce((sum, index) => {
    const p = object.vertices[index];
    return { x: sum.x + p.x / face.length, y: sum.y + p.y / face.length, z: sum.z + p.z / face.length };
  }, { x: 0, y: 0, z: 0 });
  const start = object.vertices.length;
  for (const index of face) {
    const p = object.vertices[index];
    object.vertices.push({
      x: p.x + (center.x - p.x) * amount,
      y: p.y + (center.y - p.y) * amount,
      z: p.z + (center.z - p.z) * amount
    });
  }
  const rim = face.map((index, i) => [
    index,
    face[(i + 1) % face.length],
    start + (i + 1) % face.length,
    start + i
  ]);
  object.faces.splice(faceIndex, 1, ...rim, face.map((_, i) => start + i));
  next.revision++;
  const result = validateModelingScene(next);
  if (!result.valid) throw new TypeError(result.errors.join(" "));
  return next;
}


/** Triangulates polygon faces with a stable fan while preserving mesh vertices. */
export function triangulateBlenderMesh(scene, id) {
  const check = validateModelingScene(scene);
  if (!check.valid) throw new TypeError(check.errors.join(" "));
  const next = clone(scene);
  const object = next.objects.find(item => item.id === id);
  if (!object) throw new Error("Object not found.");
  const triangles = [];
  for (const face of object.faces) {
    if (!Array.isArray(face) || face.length < 3) throw new TypeError("Invalid polygon face.");
    for (let i = 1; i < face.length - 1; i++) triangles.push([face[0], face[i], face[i + 1]]);
  }
  object.faces = triangles;
  next.revision++;
  const result = validateModelingScene(next);
  if (!result.valid) throw new TypeError(result.errors.join(" "));
  return next;
}

/** Welds vertices within a finite tolerance and removes collapsed faces. */
export function mergeBlenderVertices(scene, id, tolerance = 0.0001) {
  if (!finite(tolerance) || tolerance <= 0 || tolerance > 1) {
    throw new RangeError("Merge tolerance must be greater than zero and at most 1.");
  }
  const check = validateModelingScene(scene);
  if (!check.valid) throw new TypeError(check.errors.join(" "));
  const next = clone(scene);
  const object = next.objects.find(item => item.id === id);
  if (!object) throw new Error("Object not found.");
  const kept = [], remap = [];
  for (let i = 0; i < object.vertices.length; i++) {
    const point = object.vertices[i];
    let match = -1;
    for (let j = 0; j < kept.length; j++) {
      const other = kept[j];
      if (Math.hypot(point.x - other.x, point.y - other.y, point.z - other.z) <= tolerance) {
        match = j; break;
      }
    }
    if (match < 0) { match = kept.length; kept.push(point); }
    remap[i] = match;
  }
  const faces = [];
  for (const face of object.faces) {
    const mapped = face.map(index => remap[index]);
    const unique = [...new Set(mapped)];
    if (unique.length >= 3) faces.push(unique);
  }
  object.vertices = kept;
  object.faces = faces;
  next.revision++;
  const result = validateModelingScene(next);
  if (!result.valid) throw new TypeError(result.errors.join(" "));
  return next;
}
