import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../monitor/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../monitor/monitor.js", import.meta.url), "utf8");

test("standalone tower is a separate Arabic RTL operations center", () => {
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /LOVA CONTROL/);
  assert.match(html, /monitor\.js/);
  assert.match(html, /page-overview/);
  assert.match(html, /page-events/);
  assert.match(html, /page-services/);
  assert.match(html, /page-capacity/);
});

test("owner authorization happens before private monitoring data is read", () => {
  assert.match(js, /\/api\/v1\/owner\/access-check/);
  assert.match(js, /get_lova_monitoring_status/);
  assert.ok(js.indexOf("const session=await ownerSession()") < js.indexOf('supabase.rpc("get_lova_monitoring_status")'));
});

test("operator controls have real event handlers and implementations", () => {
  for (const id of ["refreshBtn","pauseBtn","runDiagnostics","runDiagnostics2","copyReport","exportJson","exportCsv","eventSearch","eventFilter","goLogin","logoutBtn"]) {
    assert.match(html, new RegExp('id="'+id+'"'));
  }
  for (const action of ["refresh","setAutoRefresh","diagnostics","copyReport","exportJson","exportCsv","exportEventsJson","renderEvents"]) {
    assert.match(js, new RegExp(action));
  }
  assert.match(js, /addEventListener\("click"/);
  assert.match(js, /addEventListener\("input"/);
  assert.match(js, /addEventListener\("change"/);
});

test("diagnostics perform real site, API, owner and database checks", () => {
  assert.match(js, /\/health\/ready/);
  assert.match(js, /\/api\/v1\/owner\/access-check/);
  assert.match(js, /supabase\.rpc\("get_lova_monitoring_status"\)/);
  assert.match(js, /timedProbe\("واجهة LOVA"/);
});

test("event filtering and report exports use returned monitoring data", () => {
  assert.match(js, /filteredEvents/);
  assert.match(js, /application\/json/);
  assert.match(js, /text\/csv/);
  assert.match(js, /recent_checks/);
});

test("six capacity cells are honestly marked as unprovisioned", () => {
  assert.match(js, /غير منشأة/);
  assert.match(js, /لا يوجد خادم فعلي/);
  assert.match(html, /أهداف تصميمية|هدف تصميمي/);
});

test("source contains no escaped newline tokens that could break browser parsing", () => {\n  assert.doesNotMatch(js, /\\\\nfunction/);\n  assert.doesNotMatch(js, /\\\\n\\$\\(/);\n});\n\ntest("the tower does not expose unimplemented production repair or failover actions", () => {
  assert.doesNotMatch(html, /إصلاح تلقائي|تبديل المسار الآن|نشر الإصلاح/);
  assert.doesNotMatch(js, /deploy|delete|update\(/i);
});
