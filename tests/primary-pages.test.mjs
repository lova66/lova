import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("home page leads with the approved LOVA promise and keeps clear entry points", () => {
  const html = read("index.html");
  assert.match(html, /<h1>فكرة تدخل المنصة،<br><span>ومشروع متكامل يخرج منها\\.<\\/span><\\/h1>/);
  for (const href of ["./specialties.html","./create.html","./projects.html"]) assert.ok(html.includes(href));
});

test("specialty directory exposes accessible search and a live result count", () => {
  const html = read("specialties.html");
  const js = read("app.js");
  assert.match(html, /id="specialtySearch"/);
  assert.match(html, /type="search"/);
  assert.match(html, /id="specialtyResults"/);
  assert.match(js, /specialtySearch.*addEventListener\("input"/s);
  assert.match(js, /name_ar.*name_en.*slug/s);
  assert.match(js, /function normalizeSearch\(value\)/);
});

test("project library exposes search and a source filter without removing project actions", () => {
  const html = read("projects.html");
  const js = read("app.js");
  assert.match(html, /id="projectSearch"/);
  assert.match(html, /id="projectFilter"/);
  assert.match(js, /projectSearch.*addEventListener\("input"/s);
  assert.match(js, /projectFilter.*addEventListener\("change"/s);
  for (const action of ["فتح مساحة العمل","تصدير نسخة","حذف"]) assert.ok(js.includes(action));
  assert.doesNotMatch(js, /ImageKit/);
});

test("mobile navigation remains visible as a horizontally scrollable row", () => {
  const css = read("design-system.css");
  assert.match(css, /@media\s*\(max-width:\s*700px\)/);
  assert.match(css, /\.lv-site \.lv-nav\s*\{[^}]*display:\s*flex/s);
  assert.match(css, /\.lv-site \.lv-nav\s*\{[^}]*overflow-x:\s*auto/s);
});
