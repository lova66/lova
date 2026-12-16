import test from "node:test";
import assert from "node:assert/strict";
import { createLocalBackup, parseLocalBackup } from "../backup-utils.mjs";

const project = {
  id: "local-project-1",
  name: "مشروع معماري",
  specialty: "الهندسة المعمارية",
  specialtySlug: "architecture",
  updatedAt: "2026-12-16T00:00:00.000Z",
  specialtyWorkspace: { architecture: { layers: [{ id: "walls", color: "#687747" }] } }
};

test("local backup round-trips complete project state and metadata", () => {
  const backup = createLocalBackup([project], { ideaDraft: { description: "فكرة" } });
  const restored = parseLocalBackup(JSON.stringify(backup));
  assert.deepEqual(restored.projects, [project]);
  assert.deepEqual(restored.metadata, { ideaDraft: { description: "فكرة" } });
});

test("local backup rejects unsupported formats and incomplete projects", () => {
  assert.throws(() => parseLocalBackup({ format: "other", version: 1, projects: [] }), /غير مدعومة/);
  assert.throws(() => parseLocalBackup({ format: "lova-local-backup", version: 1, projects: [{ id: "x" }] }), /ناقص البيانات/);
});

test("local backup rejects duplicate project identifiers", () => {
  assert.throws(() => parseLocalBackup({ format: "lova-local-backup", version: 1, projects: [project, project] }), /معرف مشروع مكرر/);
});
