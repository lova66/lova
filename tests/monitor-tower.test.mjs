import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../monitor/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../monitor/monitor.js", import.meta.url), "utf8");

test("standalone tower is a separate Arabic RTL page", () => {
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /LOVA CONTROL TOWER/);
  assert.match(html, /monitor\.js/);
});

test("monitor requires owner verification before reading status", () => {
  assert.match(js, /\/api\/v1\/owner\/access-check/);
  assert.match(js, /get_lova_monitoring_status/);
  assert.ok(js.indexOf("ownerSession()") < js.indexOf('supabase.rpc("get_lova_monitoring_status")'));
});

test("capacity cells are explicitly marked as not provisioned", () => {
  assert.match(js, /غير منشأة/);
  assert.match(js, /لا يوجد خادم فعلي مربوط/);
});

test("no production repair or traffic switching controls are exposed", () => {
  assert.doesNotMatch(html, /إصلاح تلقائي|تبديل المسار الآن|نشر الإصلاح/);
  assert.doesNotMatch(js, /deploy|delete|update\(/i);
});
