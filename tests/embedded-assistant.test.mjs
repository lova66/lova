import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {buildLocalProjectDraft,formatLocalProjectDraft,listSupportedAssistantSpecialties} from "../embedded-assistant.mjs";

test("local assistant supports all 24 LOVA specialties",()=>{
  assert.equal(listSupportedAssistantSpecialties().length,24);
});

test("architecture description extracts dimensions without inventing values",()=>{
  const draft=buildLocalProjectDraft({idea:"تصميم منزل بمساحة 150 متر مربع من طابقين ويضم 3 غرف نوم في مدينة دمشق",specialtySlug:"architecture"});
  assert.ok(draft.extractedFacts.includes("المساحة المذكورة: 150 م²"));
  assert.ok(draft.extractedFacts.includes("عدد الطوابق المذكور: 2"));
  assert.ok(draft.extractedFacts.includes("عدد الغرف/الوحدات المذكور: 3"));
  assert.equal(draft.numericTokens.join(","),"150,3");
  assert.equal(draft.mode,"offline-rule-based");
});

test("assistant output discloses local rules and non-execution limits",()=>{
  const draft=buildLocalProjectDraft({idea:"تصميم شعار لمتجر قهوة بألوان ترابية",specialtySlug:"brand-identity"});
  const output=formatLocalProjectDraft(draft);
  assert.match(output,/قواعد محلية/);
  assert.match(output,/لا ينشئ رسومات أو نماذج تخصصية تلقائياً/);
  assert.match(output,/المخرجات المقترحة/);
});

test("unsupported specialties and short descriptions are rejected",()=>{
  assert.throws(()=>buildLocalProjectDraft({idea:"مشروع",specialtySlug:"unknown"}),/قصير جداً/);
  assert.throws(()=>buildLocalProjectDraft({idea:"وصف مشروع كافٍ للاختبار",specialtySlug:"unknown"}),/غير موجود/);
});

test("medical and structural plans carry their domain safety notes",()=>{
  const medical=buildLocalProjectDraft({idea:"خطة بحث تعليمي لتحليل بيانات مجهلة في مختبر جامعي",specialtySlug:"health-sciences"});
  const structural=buildLocalProjectDraft({idea:"دراسة أولية لمبنى في موقع محدد مع أحمال ومواد",specialtySlug:"civil-structural"});
  assert.match(medical.safetyNote,/لا يقدم تشخيصاً أو علاجاً/);
  assert.match(structural.safetyNote,/ليست تصميماً معتمداً/);
});

test("LOVA project and reference tools do not call an external AI provider",async()=>{
  const createSource=await readFile(new URL("../create.js",import.meta.url),"utf8");
  const toolsSource=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
  assert.doesNotMatch(createSource,/aihorde\.net|aihorde\.net/);
  assert.doesNotMatch(toolsSource,/aihorde\.net|AI Horde/);
  assert.match(toolsSource,/const cameraDefaults=/);
  assert.doesNotMatch(toolsSource,/^>\{/m,"orphaned editor fragments must not remain");
  assert.doesNotMatch(toolsSource,/\\n\s*(?:const|function|let|if|for|return|stage|controls|window|document)/,"escaped line breaks must not split JavaScript statements");
});

test("workspace exposes the specialty program hub through an on-demand loader",async()=>{
  const html=await readFile(new URL("../workspace.html",import.meta.url),"utf8");
  const loader=await readFile(new URL("../workspace-program-loader.mjs",import.meta.url),"utf8");
  assert.match(html,/id="specialtyToolsSelect"/);
  assert.match(html,/id="specialtyToolsGrid"/);
  assert.match(html,/workspace-program-loader\.mjs/);
  assert.match(loader,/import\("\.\/specialty-tools\.js"\)/);
  assert.doesNotMatch(html,/src="\.\/specialty-tools\.js"/);
});

test("specialty editors mount the local assistant within each program",async()=>{
  const toolsSource=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
  assert.match(toolsSource,/mountEmbeddedAssistant\(stage,editor\)/);
  assert.match(toolsSource,/assistantPlans\[selectedSlug\]/);
  assert.match(toolsSource,/buildLocalProjectDraft/);
  assert.doesNotMatch(toolsSource,/aihorde\.net/);
});
