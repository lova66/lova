import test from "node:test";
import assert from "node:assert/strict";
import { createModelingScene, addModelingObject, validateModelingScene } from "../modeling-3d-engine.mjs";
import { extrudeBlenderFace, insetBlenderFace } from "../blender-engine.mjs";

test("Blender face extrusion builds a closed editable side-wall topology", () => {
  const scene = addModelingObject(createModelingScene(), { id: "cube", primitive: "box" });
  const before = scene.objects[0].vertices.length;
  const edited = extrudeBlenderFace(scene, "cube", 1, 0.75);
  const object = edited.objects[0];
  assert.equal(object.vertices.length, before + 4);
  assert.equal(object.faces.length, scene.objects[0].faces.length + 4);
  assert.equal(validateModelingScene(edited).valid, true);
  assert.equal(scene.objects[0].vertices.length, before, "source mesh remains immutable");
});

test("Blender inset creates a retained rim and inner face", () => {
  const scene = addModelingObject(createModelingScene(), { id: "cube", primitive: "box" });
  const edited = insetBlenderFace(scene, "cube", 1, 0.2);
  assert.equal(edited.objects[0].vertices.length, scene.objects[0].vertices.length + 4);
  assert.equal(edited.objects[0].faces.length, scene.objects[0].faces.length + 4);
  assert.equal(validateModelingScene(edited).valid, true);
  const inner = edited.objects[0].vertices.slice(-4);
  assert.ok(inner.every(p => Math.abs(p.x) < 0.5 && Math.abs(p.y) < 0.5));
});

test("Blender mesh editing rejects invalid faces, distances and inset values", () => {
  const scene = addModelingObject(createModelingScene(), { id: "cube", primitive: "box" });
  assert.throws(() => extrudeBlenderFace(scene, "cube", 99, 1), /Face index/);
  assert.throws(() => extrudeBlenderFace(scene, "cube", 0, 0), /non-zero/);
  assert.throws(() => insetBlenderFace(scene, "cube", 0, 0.9), /less than 0.9/);
  assert.throws(() => insetBlenderFace(scene, "missing", 0, 0.2), /Object not found/);
});


test("Blender triangulation converts polygon faces into triangles without changing vertices", async () => {
  const { triangulateBlenderMesh } = await import("../blender-engine.mjs");
  const scene = addModelingObject(createModelingScene(), { id: "cube", primitive: "box" });
  const result = triangulateBlenderMesh(scene, "cube");
  assert.ok(result.objects[0].faces.every(face => face.length === 3));
  assert.equal(result.objects[0].vertices.length, scene.objects[0].vertices.length);
  assert.equal(validateModelingScene(result).valid, true);
});

test("Blender merge-by-distance welds coincident vertices and rejects unsafe tolerance", async () => {
  const { mergeBlenderVertices } = await import("../blender-engine.mjs");
  const scene = addModelingObject(createModelingScene(), { id: "cube", primitive: "box" });
  const object = scene.objects[0];
  object.vertices.push({ ...object.vertices[0] });
  const result = mergeBlenderVertices(scene, "cube", 0.0001);
  assert.equal(result.objects[0].vertices.length, object.vertices.length - 1);
  assert.equal(validateModelingScene(result).valid, true);
  assert.throws(() => mergeBlenderVertices(scene, "cube", 0), /greater than zero/);
});
