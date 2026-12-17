import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const pages = ["index.html","specialties.html","projects.html","workspace.html","account.html","owner.html"];

test("all primary LOVA surfaces load the shared design system after their page styles", () => {
  for (const page of pages) {
    const html = read(page);
    const links = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+>/g)].map(match => match[0]);
    const shared = links.findIndex(link => /href=["']\.\/design-system\.css["']/.test(link));
    assert.ok(shared >= 0, page + " must load design-system.css");
    assert.equal(shared, links.length - 1, page + " must load shared tokens after page-specific styles");
  }
});

test("shared design system defines the approved palette and accessible common focus treatment", () => {
  const css = read("design-system.css");
  for (const token of ["--lova-olive:","--lova-beige:","--lova-orange:","--lova-ink:","--lova-surface:"]) {
    assert.ok(css.includes(token), "missing design token " + token);
  }
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
});
