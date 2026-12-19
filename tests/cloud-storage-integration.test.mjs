import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const media = await readFile(new URL("../media-client.mjs", import.meta.url), "utf8");
const projects = await readFile(new URL("../cloud-projects.mjs", import.meta.url), "utf8");
const sync = await readFile(new URL("../cloud-sync.mjs", import.meta.url), "utf8");
const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
const create = await readFile(new URL("../create.js", import.meta.url), "utf8");
const workspace = await readFile(new URL("../workspace.js", import.meta.url), "utf8");
const api = await readFile(new URL("../supabase/functions/lova-api/index.ts", import.meta.url), "utf8");
const account = await readFile(new URL("../account.js", import.meta.url), "utf8");
const accountHtml = await readFile(new URL("../account.html", import.meta.url), "utf8");
const apiClient = await readFile(new URL("../api-client.mjs", import.meta.url), "utf8");

test("large workspace assets use the private LOVA Supabase bucket and quota lifecycle", () => {
  assert.match(sync, /begin_lova_project_upload/);
  assert.match(sync, /supabase\.storage\.from\("lova-cloud"\)\.upload/);
  assert.match(sync, /complete_upload/);
  assert.match(sync, /cancel_lova_project_upload/);
});

test("project creation, opening, and workspace saves use the cloud project service", () => {
  assert.match(create, /saveCloudProject\(project\)/);
  assert.match(workspace, /getCloudProject/);
  assert.match(workspace, /saveCloudProject/);
});

test("project saves require an authenticated owner and persist cloud state", () => {
  assert.match(projects, /\.eq\("user_id", session\.user\.id\)/);
  assert.match(projects, /workspace_state: \{ version: 2, pending: true, local_project_id: project\.id \}/);
  assert.match(projects, /cloudSyncInternals\.externalizeAssets/);
  assert.match(projects, /workspace_state: \{[\s\S]*version: 2,[\s\S]*project: cloudProject/);
});

test("large assets are externalized once and their private references are restored safely", () => {
  assert.match(projects, /tenant\/lova\/user\/.*userId/);
  assert.match(projects, /restoreEmbeddedAssets/);
  assert.match(sync, /cloudAssetCache/);
  assert.match(sync, /context\.cache\[hash\]/);
  assert.match(sync, /supabase\.storage\.from\("lova-cloud"\)\.download/);
});

test("cloud asset references are restricted to the authenticated user's storage prefix", () => {
  assert.match(sync, /assertAssetOwner/);
  assert.match(sync, /context\.userId/);
  assert.match(sync, /marker\.key\.includes\("\.\."\)/);
  assert.match(sync, /supabase\.auth\.getSession\(\)/);
  assert.match(projects, /userId: session\.user\.id/);
});

test("legacy ImageKit project files remain readable without new ImageKit writes", () => {
  assert.match(projects, /LEGACY_FORMAT = "lova-imagekit-project-v1"/);
  assert.match(projects, /https:\/\/ik\.imagekit\.io/);
  assert.doesNotMatch(projects, /uploadMedia/);
});

test("project library does not advertise cloud deletion before safe deletion is available", () => {
  assert.match(app, /الحذف السحابي غير متاح حالياً/);
  assert.match(app, /remove\.disabled=true/);
});

test("cloud deletion remains fail-closed until quota-aware deletion is implemented", () => {
  assert.match(media, /export async function deleteMedia\(\)[\s\S]*throw new Error/);
  assert.match(projects, /const deleted = await deleteMedia\(file\)/);
});


test("ImageKit is reported as an optional media provider without claiming a live connection", () => {
  assert.match(api, /id: "imagekit"/);
  assert.match(api, /IMAGEKIT_PRIVATE_KEY/);
  assert.match(api, /IMAGEKIT_PUBLIC_KEY/);
  assert.match(api, /IMAGEKIT_URL_ENDPOINT/);
  assert.match(api, /optional_media_optimization_and_delivery_only/);
  assert.match(api, /credentials_present_upload_and_delivery_test_pending/);
  assert.match(api, /tested: false/);
});

test("ImageKit, Tigris, and Yeap have authenticated upload/readback/integrity/delete smoke-test routes", () => {
  assert.match(api, /smokeTestImageKit/);
  assert.match(api, /upload\.imagekit\.io\/api\/v1\/files\/upload/);
  assert.match(api, /api\.imagekit\.io\/v1\/files/);
  assert.match(api, /signedS3Request/);
  assert.match(api, /TIGRIS_ACCESS_KEY_ID/);
  assert.match(api, /YEAP_ACCESS_KEY_ID/);
  assert.match(api, /x-amz-content-sha256/);
  assert.match(api, /provider_integrity_check_failed/);
  assert.match(api, /provider_delete_failed/);
  assert.match(api, /smokeMatch/);
  assert.match(api, /imagekit\|tigris\|yeap/);
  assert.match(api, /smoke-test/);
  assert.match(api, /getUser\(req\)/);
  assert.match(api, /ownerMembership\(req\)/);
  assert.match(api, /IMAGEKIT_SMOKE_TEST_ENABLED/);
  assert.match(api, /TIGRIS_SMOKE_TEST_ENABLED/);
  assert.match(api, /YEAP_SMOKE_TEST_ENABLED/);
  assert.match(api, /provider_test_requires_explicit_enable/);
});

test("account settings expose secure optional-provider smoke tests without browser secrets", () => {
  assert.match(apiClient, /testStorageProvider/);
  assert.match(apiClient, /timeout: 60000/);
  assert.match(account, /runProviderTest/);
  assert.match(account, /testStorageProvider\(session\.access_token, provider\)/);
  assert.match(accountHtml, /id="testImagekit"/);
  assert.match(accountHtml, /id="testTigris"/);
  assert.match(accountHtml, /id="testYeap"/);
  assert.match(accountHtml, /id="connectBox"/);
  assert.match(accountHtml, /id="connectDropbox"/);
});
