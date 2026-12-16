import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

test("the unified workspace is deployed and legacy preview assets are absent", async () => {
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const workspace = await readFile(new URL("../workspace.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.match(home, /href="\.\/workspace\.html"/);
  assert.match(workspace, /workspace\.js/);
  assert.match(workspace, /owner-preview-guard\.js/);
  assert.match(app, /workspace\.html\?id=/);
  for (const path of ["../studio-preview.html", "../studio-preview.js", "../studio-preview.css", "../workspace-v2.css", "../workspace-cloud-sync.mjs"]) {
    await assert.rejects(access(new URL(path, import.meta.url)), path + " must remain absent");
  }
  assert.doesNotMatch(home, /studio-preview/);
});
