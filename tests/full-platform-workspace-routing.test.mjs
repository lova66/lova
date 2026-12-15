import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [home, app, create, workspace] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../app.js", import.meta.url), "utf8"),
  readFile(new URL("../create.html", import.meta.url), "utf8"),
  readFile(new URL("../workspace.html", import.meta.url), "utf8")
]);

test("full LOVA homepage opens the unified workspace from primary navigation and hero", () => {
  assert.match(home, /<a href="\.\/workspace\.html">مختبر المشاريع<\/a>/);
  assert.match(home, /<a class="text-link" href="\.\/workspace\.html">افتح مساحة العمل/);
  assert.match(home, /<a class="visual-card card-front" href="\.\/workspace\.html"/);
  assert.match(workspace, /class="app-page lova-workspace-fresh"/);
});

test("project creation continues into the unified workspace without replacing project storage", () => {
  assert.match(create, /بعد الحفظ ستنتقل إلى مساحة عمل LOVA الموحدة/);
  assert.match(app, /open\.href="\.\/workspace\.html\?id="/);
  assert.match(app, /location\.href="\.\/create\.html\?specialty="/);
});
