import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");

test("shared interface polish is loaded on all approved non-workspace pages",()=>{
 for(const page of ["index.html","specialties.html","projects.html","create.html","account.html","owner.html"]){
  assert.match(read(page),/lova-interface-system\.css/,"missing shared interface layer on "+page);
 }
 assert.ok(existsSync(new URL("../lova-interface-system.css",import.meta.url)));
});

test("cinematic home hero remains outside the shared interface styling scope",()=>{
 const css=read("lova-interface-system.css"),home=read("index.html");
 assert.doesNotMatch(css,/\.lv-home-hero|\.hy-hero-visual|\.hy-hero-image/);
 assert.match(home,/<section class="lv-home-hero lv-wrap">/);
 assert.match(home,/مشهد معماري حديث/);
});

test("shared interface styling preserves functional page containers and navigation",()=>{
 for(const page of ["specialties.html","projects.html","create.html","account.html","owner.html"]){
  const html=read(page);
  assert.match(html,/href="\.\/index\.html"/);
 }
 const css=read("lova-interface-system.css");
 for(const token of [".lv-directory .specialty-item",".lv-projects .project-card",".lv-create-page .setup-card",".lv-account .account-settings-layout",".owner-page .owner-panel","@media(max-width:560px)"]) assert.ok(css.includes(token),"missing "+token);
});
