import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

test("retired workspace interface is not part of the deployed platform", async () => {
  await assert.rejects(access(new URL("../workspace.html", import.meta.url)));
  await assert.rejects(access(new URL("../workspace-v2.css", import.meta.url)));
  const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  assert.doesNotMatch(home, /workspace\.html/);
  assert.doesNotMatch(app, /workspace\.html/);
});
