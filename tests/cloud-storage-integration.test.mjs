import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const media = await readFile(new URL("../media-client.mjs", import.meta.url), "utf8");
const projects = await readFile(new URL("../cloud-projects.mjs", import.meta.url), "utf8");
const sync = await readFile(new URL("../cloud-sync.mjs", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");

test("workspace media uploads use the private LOVA Supabase bucket", () => {
  assert.match(media, /const BUCKET = "lova-cloud"/);
  assert.match(media, /begin_lova_project_upload/);
  assert.match(media, /supabase\.storage\s*\.from\(BUCKET\)\s*\.upload/);
  assert.match(media, /complete_upload/);
});

test("project uploads are tied to an existing owned project and a matching session", () => {
  assert.match(media, /active\.user\.id !== session\.user\.id/);
  assert.match(media, /p_project_id:\s*projectId/);
  assert.match(projects, /workspace_state:\s*\{ format: FORMAT, pending: true \}/);
  assert.match(projects, /uploadMedia\(file, session, project\.id\)/);
  assert.match(projects, /cloudSyncInternals\.externalizeAssets/);
});

test("new project records use private Supabase object references and retain legacy read support", () => {
  assert.match(projects, /storage: uploaded\.storage/);
  assert.match(projects, /bucket: uploaded\.bucket/);
  assert.match(projects, /filePath: uploaded\.filePath/);
  assert.match(projects, /tenant\/lova\/user\/.*project\/.*\/object\//);
  assert.match(projects, /https:\/\/ik\.imagekit\.io/);
});

test("legacy ImageKit projects and version-2 cloud-sync projects remain readable", () => {
  assert.match(projects, /LEGACY_FORMAT = "lova-imagekit-project-v1"/);
  assert.match(projects, /state\.version === 2 && state\.project/);
  assert.match(projects, /restoreEmbeddedAssets/);
  assert.match(sync, /supabase\.storage\.from\("lova-cloud"\)\.download/);
});

test("project library does not advertise cloud deletion before safe deletion is available", () => {
  assert.match(app, /الحذف السحابي غير متاح حالياً/);
  assert.match(app, /remove\.disabled = true/);
});

test("cloud deletion remains fail-closed until quota-aware deletion is implemented", () => {
  assert.match(media, /export async function deleteMedia\(\)[\s\S]*throw new Error/);
  assert.match(projects, /const deleted = await deleteMedia\(file\)/);
});
