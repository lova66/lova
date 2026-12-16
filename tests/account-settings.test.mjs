import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("signed-in users have a responsive account settings area", () => {
  const html = read("account.html");
  for (const id of ["signedInPanel","userPreferences","displayName","preferredSpecialty","saveUserPreferences","accountSecurity","newEmail","changeEmail","newPassword","newPasswordConfirm","changePassword","accountSync","syncProjects","signOut"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing account setting " + id);
  }
  assert.match(html, /dir="rtl"/);
  assert.match(html, /account-section-title/);
});

test("profile preferences persist to the authenticated Supabase user profile", () => {
  const js = read("account.js");
  assert.match(js, /supabase\.auth\.updateUser\(\{data:\{display_name:prefs\.displayName,preferred_specialty:prefs\.preferredSpecialty\}\}\)/);
  assert.match(js, /user\.user_metadata/);
  assert.match(js, /preferred_specialty/);
  assert.match(js, /lova\.user\.preferences\./);
});

test("account email and password changes use Supabase Auth and require explicit user action", () => {
  const js = read("account.js");
  assert.match(js, /async function requestEmailChange/);
  assert.match(js, /supabase\.auth\.updateUser\(\{email\}\)/);
  assert.match(js, /async function applyPasswordUpdate/);
  assert.match(js, /supabase\.auth\.updateUser\(\{ password \}\)/);
  assert.match(js, /changeEmail.*addEventListener/);
  assert.match(js, /changePassword.*addEventListener/);
  assert.doesNotMatch(js, /localStorage\.setItem\([^,]*password/i);
});
