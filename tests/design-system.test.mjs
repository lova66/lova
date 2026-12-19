import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const pages = ["index.html","specialties.html","projects.html","workspace.html","account.html","owner.html"];

test("all primary LOVA surfaces load the shared design system and experience layer last", () => {
  for (const page of pages) {
    const html = read(page);
    const links = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+>/g)].map(match => match[0]);
    const shared = links.findIndex(link => /href=["']\.\/design-system\.css["']/.test(link));
    const experience = links.findIndex(link => /href=["']\.\/lova-experience\.css["']/.test(link));
    assert.ok(shared >= 0, page + " must load design-system.css");
    assert.ok(experience > shared, page + " must load the experience layer after shared tokens");
    assert.equal(experience, links.length - 1, page + " must load the experience layer last");
    assert.ok(html.includes('<script src="./theme.js"></script>'), page + " must load the theme control");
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

test("experience layer supports responsive layouts and an explicit dark theme", () => {
  const css = read("lova-experience.css");
  const theme = read("theme.js");
  assert.match(css, /max-width:\s*700px/);
  assert.match(css, /data-lova-theme="dark"/);
  assert.match(theme, /localStorage/);
  assert.match(theme, /lv-theme-toggle/);
});