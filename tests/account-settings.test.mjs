import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("signed-in users have a compact account settings area without avatar or biography", () => {
  const html = read("account.html");
  for (const id of ["signedInPanel","userPreferences","displayName","phoneNumber","saveUserPreferences","accountSecurity","newEmail","changeEmail","newPassword","newPasswordConfirm","changePassword","accountSync","syncProjects","signOut"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing account setting " + id);
  }
  assert.match(html, /dir="rtl"/);
  assert.doesNotMatch(html, /avatar|biography|السيرة الذاتية|صورة شخصية/i);
  assert.doesNotMatch(html, /حالة خادم LOVA|ملخص حسابك السحابي/);
});

test("name and mobile number persist to the authenticated Supabase user profile", () => {
  const js = read("account.js");
  assert.match(js, /supabase\.auth\.updateUser\(\{data:\{display_name:prefs\.displayName,phone_number:prefs\.phoneNumber\}\}\)/);
  assert.match(js, /metadata\.phone_number/);
  assert.match(js, /lova\.user\.preferences\./);
  assert.match(js, /Supabase Storage: الحاوية الخاصة مهيأة/);
});

test("email and password changes use Supabase Auth without storing plaintext passwords", () => {
  const js = read("account.js");
  assert.match(js, /async function requestEmailChange/);
  assert.match(js, /supabase\.auth\.updateUser\(\{email\}\)/);
  assert.match(js, /async function applyPasswordUpdate/);
  assert.match(js, /supabase\.auth\.updateUser\(\{ password \}\)/);
  assert.match(js, /changeEmail.*addEventListener/);
  assert.match(js, /changePassword.*addEventListener/);
  assert.doesNotMatch(js, /localStorage\.setItem\([^,]*password/i);
});

test("signed-in account settings use responsive Pro navigation without exposing the owner route", () => {
  const html=read("account.html"), css=read("account-create-redesign.css");
  assert.match(html, /class="account-settings-nav"/);
  for (const id of ["userPreferences","accountSecurity","accountSync","cloudStorage"]) {
    assert.ok(html.includes('href="#' + id + '"'), "missing account section link " + id);
  }
  assert.doesNotMatch(html, /href="\.\/owner\.html"/);
  assert.match(css, /\.account-settings-layout/);
  assert.match(css, /\.account-settings-nav/);
  assert.match(css, /@media\(max-width:760px\)/);
});
