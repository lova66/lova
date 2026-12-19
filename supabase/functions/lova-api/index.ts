const apps = [
  {
    "id": "penpot",
    "name": "Penpot",
    "category": "design",
    "execution": "web_app",
    "state": "not_provisioned",
    "integration": "requires_verified_web_host_and_embedding_policy"
  },
  {
    "id": "inkscape",
    "name": "Inkscape",
    "category": "vector_design",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "desktop_session_or_file_import_export"
  },
  {
    "id": "gimp",
    "name": "GIMP",
    "category": "image_editing",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "desktop_session_or_file_import_export"
  },
  {
    "id": "krita",
    "name": "Krita",
    "category": "digital_painting",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "desktop_session_or_file_import_export"
  },
  {
    "id": "blender",
    "name": "Blender",
    "category": "3d",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "freecad",
    "name": "FreeCAD",
    "category": "cad",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "librecad",
    "name": "LibreCAD",
    "category": "cad",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "sweet-home-3d",
    "name": "Sweet Home 3D",
    "category": "interior_design",
    "execution": "desktop_or_web",
    "state": "not_provisioned",
    "integration": "verified_web_or_remote_desktop_required"
  },
  {
    "id": "openscad",
    "name": "OpenSCAD",
    "category": "parametric_cad",
    "execution": "desktop_or_webassembly",
    "state": "not_provisioned",
    "integration": "verified_runtime_required"
  },
  {
    "id": "kicad",
    "name": "KiCad",
    "category": "electronics",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "qgis",
    "name": "QGIS",
    "category": "geospatial",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "godot",
    "name": "Godot",
    "category": "game_development",
    "execution": "desktop",
    "state": "not_provisioned",
    "integration": "isolated_remote_desktop_session_required"
  },
  {
    "id": "blockly",
    "name": "Blockly",
    "category": "programming",
    "execution": "embedded",
    "state": "already_in_lova",
    "integration": "existing_workspace_editor"
  },
  {
    "id": "jupyterlite",
    "name": "JupyterLite",
    "category": "scientific_computing",
    "execution": "web_app",
    "state": "not_provisioned",
    "integration": "web_runtime_and_storage_validation_required"
  },
  {
    "id": "onlyoffice",
    "name": "ONLYOFFICE Community",
    "category": "documents",
    "execution": "server_application",
    "state": "not_provisioned",
    "integration": "document_server_host_required"
  },
  {
    "id": "excalidraw",
    "name": "Excalidraw",
    "category": "diagrams",
    "execution": "web_app",
    "state": "not_provisioned",
    "integration": "verified_web_host_or_library_integration_required"
  },
  {
    "id": "mermaid",
    "name": "Mermaid Diagram Studio",
    "category": "diagrams",
    "execution": "embedded",
    "state": "available",
    "integration": "lova_workspace_mermaid_editor"
  },
  {
    "id": "pyodide",
    "name": "Python Browser Runtime",
    "category": "scientific_computing",
    "execution": "embedded",
    "state": "available",
    "integration": "isolated_pyodide_webassembly_runtime"
  }
];
const allowedOrigins = new Set(["https://lova66.github.io","https://zyndawd63-ops.github.io","http://localhost:5173","http://localhost:8080"]);
function respond(data: unknown, status = 200, origin = "") {
  const headers = new Headers({
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://lova66.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  return new Response(JSON.stringify(data), { status, headers });
}
async function getUser(req: Request) {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  if (!token || token.length > 8192 || !base || !key) return null;
  try {
    const r = await fetch(new URL("/auth/v1/user", base), {
      headers: { apikey: key, Authorization: "Bearer " + token, Accept: "application/json" },
      signal: AbortSignal.timeout(4500)
    });
    if (!r.ok) return null;
    const u = await r.json();
    if (typeof u.id !== "string" || !u.id) return null;
    return { id: u.id, email: typeof u.email === "string" ? u.email : null };
  } catch { return null; }
}

async function accountOverview(req: Request, userId: string) {
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  const token = (req.headers.get("Authorization") ?? "").slice(7).trim();
  if (!base || !key || !token) throw new Error("account_service_unavailable");
  const headers = { apikey: key, Authorization: "Bearer " + token, Accept: "application/json" };
  const root = base.endsWith("/") ? base.slice(0, -1) : base;
  const accountUrl = new URL(root + "/rest/v1/storage_accounts");
  accountUrl.search = new URLSearchParams({
    select: "plan,used_bytes,reserved_bytes,quota_override_bytes",
    user_id: "eq." + userId,
    limit: "1"
  }).toString();
  const accountResponse = await fetch(accountUrl, { headers, signal: AbortSignal.timeout(5000) });
  if (!accountResponse.ok) throw new Error("account_read_failed");
  const accounts = await accountResponse.json();
  const account = Array.isArray(accounts) ? accounts[0] : null;
  if (!account) return { account_ready: false, project_count: 0, max_projects: 2, used_bytes: 0, reserved_bytes: 0, quota_bytes: 104857600 };
  const plan = typeof account.plan === "string" ? account.plan : "free";
  const quotaUrl = new URL(root + "/rest/v1/storage_quotas");
  quotaUrl.search = new URLSearchParams({ select: "max_projects,quota_bytes", plan: "eq." + plan, limit: "1" }).toString();
  const quotaResponse = await fetch(quotaUrl, { headers, signal: AbortSignal.timeout(5000) });
  if (!quotaResponse.ok) throw new Error("quota_read_failed");
  const quotas = await quotaResponse.json();
  const quota = Array.isArray(quotas) ? quotas[0] : null;
  const projectsUrl = new URL(root + "/rest/v1/lova_projects");
  projectsUrl.search = new URLSearchParams({
    select: "id",
    user_id: "eq." + userId,
    status: "neq.deleted"
  }).toString();
  const projectsResponse = await fetch(projectsUrl, {
    method: "HEAD",
    headers: { ...headers, Prefer: "count=exact", Range: "0-0" },
    signal: AbortSignal.timeout(5000)
  });
  if (!projectsResponse.ok) throw new Error("project_count_failed");
  const range = projectsResponse.headers.get("Content-Range") ?? "";
  const countText = range.slice(range.lastIndexOf("/") + 1);
  const projectCount = /^\d+$/.test(countText) ? Number(countText) : 0;
  const used = Number(account.used_bytes ?? 0);
  const reserved = Number(account.reserved_bytes ?? 0);
  const override = account.quota_override_bytes == null ? null : Number(account.quota_override_bytes);
  return {
    account_ready: true,
    plan,
    project_count: projectCount,
    max_projects: Number(quota?.max_projects ?? 2),
    used_bytes: Number.isFinite(used) ? used : 0,
    reserved_bytes: Number.isFinite(reserved) ? reserved : 0,
    quota_bytes: override ?? Number(quota?.quota_bytes ?? 104857600)
  };
}

async function ownerMembership(req: Request) {
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  const token = (req.headers.get("Authorization") ?? "").slice(7).trim();
  if (!base || !key || !token) throw new Error("owner_auth_unavailable");
  const response = await fetch(new URL("/rest/v1/rpc/is_lova_owner", base), {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: "{}",
    signal: AbortSignal.timeout(4500)
  });
  if (!response.ok) throw new Error(response.status === 401 ? "unauthorized" : "owner_check_unavailable");
  return (await response.json()) === true;
}

async function ownerDashboard(req: Request) {
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  const token = (req.headers.get("Authorization") ?? "").slice(7).trim();
  if (!base || !key || !token) throw new Error("owner_auth_unavailable");
  const response = await fetch(new URL("/rest/v1/rpc/get_lova_owner_dashboard", base), {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: "{}",
    signal: AbortSignal.timeout(6000)
  });
  if (response.status === 401 || response.status === 403) throw new Error("owner_only");
  if (!response.ok) {
    const body = await response.text();
    if (response.status === 401 || response.status === 403 || body.includes("owner_only")) throw new Error("owner_only");
    throw new Error("owner_metrics_unavailable");
  }
  return await response.json();
}


async function storageProviderReport(req: Request, origin: string) {
  const user = await getUser(req);
  if (!user) return respond({ error: "unauthorized" }, 401, origin);
  const checks = [
    {
      id: "supabase",
      label: "Supabase Storage",
      configured: true,
      required: [],
      status: "private_bucket_and_owner_policies_present_upload_readback_pending",
      tested: false
    },
    {
      id: "imagekit",
      label: "ImageKit Media CDN",
      configured: Boolean(Deno.env.get("IMAGEKIT_PRIVATE_KEY") && Deno.env.get("IMAGEKIT_PUBLIC_KEY") && Deno.env.get("IMAGEKIT_URL_ENDPOINT")),
      required: ["IMAGEKIT_PRIVATE_KEY", "IMAGEKIT_PUBLIC_KEY", "IMAGEKIT_URL_ENDPOINT"],
      role: "optional_media_optimization_and_delivery_only",
      tested: false
    },
    {
      id: "tigris",
      label: "Tigris",
      role: "optional_s3_compatible_object_storage",
      configured: Boolean(Deno.env.get("TIGRIS_ACCESS_KEY_ID") && Deno.env.get("TIGRIS_SECRET_ACCESS_KEY") && Deno.env.get("TIGRIS_BUCKET")),
      required: ["TIGRIS_ACCESS_KEY_ID", "TIGRIS_SECRET_ACCESS_KEY", "TIGRIS_BUCKET"]
    },
    {
      id: "yeap",
      label: "Yeap Cloud",
      role: "optional_s3_compatible_object_storage",
      configured: Boolean(Deno.env.get("YEAP_ACCESS_KEY_ID") && Deno.env.get("YEAP_SECRET_ACCESS_KEY") && Deno.env.get("YEAP_ENDPOINT") && Deno.env.get("YEAP_BUCKET")),
      required: ["YEAP_ACCESS_KEY_ID", "YEAP_SECRET_ACCESS_KEY", "YEAP_ENDPOINT", "YEAP_BUCKET"]
    }
  ].map(item => ({
    ...item,
    status: item.id === "supabase" ? item.status :
      (item.id === "imagekit"
        ? (item.configured ? "credentials_present_upload_and_delivery_test_pending" : "not_configured")
        : (item.configured ? "credentials_present_connection_not_yet_verified" : "not_configured")),
    tested: item.tested === true
  }));
  return respond({
    generated_at: new Date().toISOString(),
    policy: "Project state and canonical project assets remain in Supabase Postgres/private Storage with quota reservation and completion checks. ImageKit is an optional media optimization/delivery provider; legacy ImageKit references remain readable. Provider configuration is not proof of a successful upload or readback.",
    providers: checks,
    note: "A provider is not reported as working until a real authenticated write/read/delete test succeeds."
  }, 200, origin);
}



function storageProviderCredentials(provider: "box" | "dropbox") {
  if (provider === "box") return {
    clientId: Deno.env.get("BOX_CLIENT_ID") ?? "",
    clientSecret: Deno.env.get("BOX_CLIENT_SECRET") ?? ""
  };
  return {
    clientId: Deno.env.get("DROPBOX_APP_KEY") ?? "",
    clientSecret: Deno.env.get("DROPBOX_APP_SECRET") ?? ""
  };
}
function storageRedirectUri(provider: "box" | "dropbox") {
  const base = Deno.env.get("SUPABASE_URL")?.replace(/\/$/, "");
  if (!base) throw new Error("storage_oauth_unavailable");
  return base + "/functions/v1/lova-api/api/v1/storage/" + provider + "/callback";
}
function storageTokenName(provider: "box" | "dropbox", userId: string) {
  return "lova_" + provider + "_token_" + userId.toLowerCase();
}
async function sha256Hex(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
}
function serviceHeaders() {
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!base || !key) throw new Error("storage_vault_unavailable");
  return { base: base.replace(/\/$/, ""), key, headers: {
    apikey: key, Authorization: "Bearer " + key,
    "Content-Type": "application/json", Accept: "application/json"
  }};
}
async function vaultRpc(name: string, body: Record<string, unknown>) {
  const svc = serviceHeaders();
  const response = await fetch(svc.base + "/rest/v1/rpc/" + name, {
    method: "POST", headers: svc.headers, body: JSON.stringify(body),
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error("storage_vault_operation_failed");
  return await response.json().catch(() => null);
}
async function saveStorageToken(provider: "box" | "dropbox", userId: string, token: Record<string, unknown>) {
  await vaultRpc("lova_vault_put_secret", {
    p_name: storageTokenName(provider, userId),
    p_secret: JSON.stringify(token),
    p_description: "LOVA " + provider + " OAuth tokens for user " + userId
  });
}
async function loadStorageToken(provider: "box" | "dropbox", userId: string) {
  const result = await vaultRpc("lova_vault_get_secret", { p_name: storageTokenName(provider, userId) });
  if (typeof result !== "string" || !result) return null;
  try {
    const value = JSON.parse(result);
    return value && typeof value.access_token === "string" ? value as Record<string, unknown> : null;
  } catch { return null; }
}

async function storageAccessToken(provider: "box" | "dropbox", userId: string) {
  const token = await loadStorageToken(provider, userId);
  if (!token || typeof token.access_token !== "string") throw new Error("storage_provider_not_connected");
  const expiresAt = typeof token.expires_at === "number" ? token.expires_at : 0;
  if (expiresAt && expiresAt > Date.now() + 60_000) return token.access_token;
  if (typeof token.refresh_token !== "string" || !token.refresh_token) throw new Error("storage_provider_reauthorization_required");
  const credentials = storageProviderCredentials(provider);
  if (!credentials.clientId || !credentials.clientSecret) throw new Error("provider_credentials_missing");
  const form = new URLSearchParams({
    grant_type: "refresh_token", refresh_token: token.refresh_token,
    client_id: credentials.clientId, client_secret: credentials.clientSecret
  });
  const tokenUrl = provider === "box" ? "https://api.box.com/oauth2/token" : "https://api.dropboxapi.com/oauth2/token";
  const refreshed = await fetch(tokenUrl, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: form.toString(), signal: AbortSignal.timeout(12000)
  });
  if (!refreshed.ok) throw new Error("storage_provider_token_refresh_failed");
  const data = await refreshed.json().catch(() => null);
  if (!data || typeof data.access_token !== "string") throw new Error("storage_provider_token_refresh_invalid");
  const next = {
    ...token, access_token: data.access_token,
    refresh_token: typeof data.refresh_token === "string" ? data.refresh_token : token.refresh_token,
    token_type: typeof data.token_type === "string" ? data.token_type : "Bearer",
    expires_at: typeof data.expires_in === "number" ? Date.now() + data.expires_in * 1000 : null,
    scope: typeof data.scope === "string" ? data.scope : token.scope ?? null
  };
  await saveStorageToken(provider, userId, next);
  return next.access_token as string;
}
async function startStorageOAuth(provider: "box" | "dropbox", req: Request, origin: string) {
  const user = await getUser(req);
  if (!user) return respond({ error: "unauthorized" }, 401, origin);
  const credentials = storageProviderCredentials(provider);
  if (!credentials.clientId || !credentials.clientSecret) {
    return respond({ error: "provider_credentials_missing", provider }, 503, origin);
  }
  const stateBytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(stateBytes).map(x => x.toString(16).padStart(2, "0")).join("");
  const stateHash = await sha256Hex(state);
  const svc = serviceHeaders();
  const insert = await fetch(svc.base + "/rest/v1/lova_storage_oauth_states", {
    method: "POST",
    headers: { ...svc.headers, Prefer: "return=minimal" },
    body: JSON.stringify({
      state_hash: stateHash, user_id: user.id, provider,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    }),
    signal: AbortSignal.timeout(7000)
  });
  if (!insert.ok) return respond({ error: "oauth_state_store_failed" }, 503, origin);
  const redirectUri = storageRedirectUri(provider);
  const authorize = new URL(provider === "box"
    ? "https://account.box.com/api/oauth2/authorize"
    : "https://www.dropbox.com/oauth2/authorize");
  authorize.searchParams.set("client_id", credentials.clientId);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("state", state);
  if (provider === "dropbox") authorize.searchParams.set("token_access_type", "offline");
  return respond({ provider, authorization_url: authorize.toString(), redirect_uri: redirectUri, expires_in: 600 }, 200, origin);
}
async function finishStorageOAuth(provider: "box" | "dropbox", req: Request) {
  const url = new URL(req.url);
  const frontend = Deno.env.get("LOVA_FRONTEND_URL") || "https://lova66.github.io/lova/";
  const finish = (ok: boolean, reason?: string) => {
    const target = new URL(frontend);
    target.searchParams.set("storage_provider", provider);
    target.searchParams.set("storage_connected", ok ? "1" : "0");
    if (reason) target.searchParams.set("storage_error", reason);
    return Response.redirect(target.toString(), 303);
  };
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code") ?? "";
  if (!state || !code || url.searchParams.has("error")) return finish(false, "authorization_cancelled");
  const stateHash = await sha256Hex(state);
  const consumed = await vaultRpc("lova_consume_storage_oauth_state", {
    p_state_hash: stateHash, p_provider: provider
  });
  const userId = Array.isArray(consumed) && typeof consumed[0]?.user_id === "string" ? consumed[0].user_id : "";
  if (!userId) return finish(false, "invalid_or_expired_state");
  const credentials = storageProviderCredentials(provider);
  if (!credentials.clientId || !credentials.clientSecret) return finish(false, "provider_credentials_missing");
  const redirectUri = storageRedirectUri(provider);
  const form = new URLSearchParams({
    grant_type: "authorization_code", code,
    client_id: credentials.clientId,
    client_secret: credentials.clientSecret,
    redirect_uri: redirectUri
  });
  const tokenUrl = provider === "box"
    ? "https://api.box.com/oauth2/token"
    : "https://api.dropboxapi.com/oauth2/token";
  let tokenResponse: Response;
  try {
    tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(), signal: AbortSignal.timeout(12000)
    });
  } catch { return finish(false, "token_exchange_unavailable"); }
  if (!tokenResponse.ok) return finish(false, "token_exchange_failed");
  const tokenData = await tokenResponse.json().catch(() => null);
  if (!tokenData || typeof tokenData.access_token !== "string") return finish(false, "invalid_token_response");
  const token = {
    access_token: tokenData.access_token,
    refresh_token: typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : null,
    token_type: typeof tokenData.token_type === "string" ? tokenData.token_type : "Bearer",
    expires_at: typeof tokenData.expires_in === "number" ? Date.now() + tokenData.expires_in * 1000 : null,
    account_id: typeof tokenData.account_id === "string" ? tokenData.account_id : null,
    scope: typeof tokenData.scope === "string" ? tokenData.scope : null
  };
  try { await saveStorageToken(provider, userId, token); }
  catch { return finish(false, "secure_token_storage_failed"); }
  return finish(true);
}


function hex(bytes: Uint8Array) {
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
async function digestHex(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(bytes))));
}
async function hmac(key: Uint8Array, value: string) {
  const imported = await crypto.subtle.importKey("raw", toArrayBuffer(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, toArrayBuffer(new TextEncoder().encode(value))));
}
async function s3SigningKey(secret: string, date: string, region: string) {
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), date);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, "s3");
  return await hmac(kService, "aws4_request");
}
function encodeS3Path(path: string) {
  return path.split("/").map(part => encodeURIComponent(part).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
}
async function signedS3Request(provider: "tigris" | "yeap", method: "PUT" | "GET" | "DELETE", key: string, body?: Uint8Array) {
  const config = provider === "tigris" ? {
    access: Deno.env.get("TIGRIS_ACCESS_KEY_ID") ?? "",
    secret: Deno.env.get("TIGRIS_SECRET_ACCESS_KEY") ?? "",
    endpoint: Deno.env.get("TIGRIS_ENDPOINT") ?? "https://t3.storage.dev",
    bucket: Deno.env.get("TIGRIS_BUCKET") ?? "",
    region: Deno.env.get("TIGRIS_REGION") ?? "auto"
  } : {
    access: Deno.env.get("YEAP_ACCESS_KEY_ID") ?? "",
    secret: Deno.env.get("YEAP_SECRET_ACCESS_KEY") ?? "",
    endpoint: Deno.env.get("YEAP_ENDPOINT") ?? "",
    bucket: Deno.env.get("YEAP_BUCKET") ?? "",
    region: Deno.env.get("YEAP_REGION") ?? "slc1"
  };
  if (!config.access || !config.secret || !config.bucket || !config.endpoint) throw new Error("provider_not_configured");
  const endpoint = new URL(config.endpoint);
  if (endpoint.protocol !== "https:") throw new Error("provider_endpoint_must_use_https");
  const canonicalUri = (endpoint.pathname.replace(/\/$/, "") + "/" + encodeS3Path(config.bucket + "/" + key)).replace(/\/{2,}/g, "/");
  const url = new URL(endpoint.origin + canonicalUri);
  const payload = body ?? new Uint8Array();
  const payloadHash = await digestHex(payload);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const canonicalHeaders = "host:" + url.host + "\n" + "x-amz-content-sha256:" + payloadHash + "\n" + "x-amz-date:" + amzDate + "\n";
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [method, url.pathname, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = date + "/" + config.region + "/s3/aws4_request";
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, await digestHex(canonicalRequest)].join("\n");
  const signingKey = await s3SigningKey(config.secret, date, config.region);
  const signature = hex(await hmac(signingKey, stringToSign));
  const authorization = "AWS4-HMAC-SHA256 Credential=" + config.access + "/" + scope + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;
  const headers = new Headers({
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization
  });
  if (method === "PUT") headers.set("Content-Type", "text/plain; charset=utf-8");
  return await fetch(url, { method, headers, body: method === "PUT" ? toArrayBuffer(payload) : undefined, signal: AbortSignal.timeout(15000) });
}
async function smokeTestS3(provider: "tigris" | "yeap", userId: string) {
  const enabled = provider === "yeap" ? Deno.env.get("YEAP_SMOKE_TEST_ENABLED") : Deno.env.get("TIGRIS_SMOKE_TEST_ENABLED");
  if (enabled !== "true") throw new Error("provider_test_requires_explicit_enable");
  const body = new TextEncoder().encode("LOVA provider verification " + crypto.randomUUID());
  const key = "lova-smoke/" + userId + "/" + crypto.randomUUID() + ".txt";
  let uploaded = false;
  try {
    const put = await signedS3Request(provider, "PUT", key, body);
    if (!put.ok) throw new Error("provider_upload_failed");
    uploaded = true;
    const get = await signedS3Request(provider, "GET", key);
    if (!get.ok) throw new Error("provider_read_failed");
    const downloaded = new Uint8Array(await get.arrayBuffer());
    if (await digestHex(downloaded) !== await digestHex(body)) throw new Error("provider_integrity_check_failed");
    const del = await signedS3Request(provider, "DELETE", key);
    if (!del.ok) throw new Error("provider_delete_failed");
    uploaded = false;
    return { configured: true, tested: true, upload: "success", readback: "success", integrity: "matched", delete: "success" };
  } finally {
    if (uploaded) {
      try { await signedS3Request(provider, "DELETE", key); } catch { /* leave provider state explicit in result */ }
    }
  }
}
async function smokeTestImageKit(userId: string) {
  if (Deno.env.get("IMAGEKIT_SMOKE_TEST_ENABLED") !== "true") throw new Error("provider_test_requires_explicit_enable");
  const privateKey = Deno.env.get("IMAGEKIT_PRIVATE_KEY") ?? "";
  const endpoint = Deno.env.get("IMAGEKIT_URL_ENDPOINT") ?? "";
  if (!privateKey || !Deno.env.get("IMAGEKIT_PUBLIC_KEY") || !endpoint) throw new Error("provider_not_configured");
  const name = "lova-smoke-" + crypto.randomUUID() + ".txt";
  const body = "LOVA ImageKit verification " + crypto.randomUUID();
  const form = new FormData();
  form.set("file", new Blob([body], { type: "text/plain" }), name);
  form.set("fileName", name);
  form.set("folder", "/lova-smoke/" + userId);
  const authorization = "Basic " + btoa(privateKey + ":");
  const uploaded = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST", headers: { Authorization: authorization }, body: form, signal: AbortSignal.timeout(20000)
  });
  if (!uploaded.ok) throw new Error("provider_upload_failed");
  const file = await uploaded.json().catch(() => null);
  if (!file || typeof file.fileId !== "string") throw new Error("provider_upload_response_invalid");
  let deleted = false;
  try {
    const read = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(file.fileId), {
      headers: { Authorization: authorization }, signal: AbortSignal.timeout(15000)
    });
    if (!read.ok) throw new Error("provider_readback_failed");
    const metadata = await read.json().catch(() => null);
    if (!metadata || metadata.name !== name || typeof metadata.fileId !== "string" || typeof metadata.url !== "string") throw new Error("provider_integrity_check_failed");
    const delivered = await fetch(metadata.url, { signal: AbortSignal.timeout(15000) });
    if (!delivered.ok || await delivered.text() !== body) throw new Error("provider_integrity_check_failed");
    const remove = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(file.fileId), {
      method: "DELETE", headers: { Authorization: authorization }, signal: AbortSignal.timeout(15000)
    });
    if (!remove.ok) throw new Error("provider_delete_failed");
    deleted = true;
    return { configured: true, tested: true, upload: "success", readback: "success", integrity: "metadata_matched", delete: "success" };
  } finally {
    if (!deleted) {
      try {
        await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(file.fileId), {
          method: "DELETE", headers: { Authorization: authorization }, signal: AbortSignal.timeout(10000)
        });
      } catch { /* best-effort cleanup; no credentials or provider body are returned */ }
    }
  }
}
async function runStorageProviderSmokeTest(provider: string, userId: string, origin: string) {
  try {
    const result = provider === "imagekit"
      ? await smokeTestImageKit(userId)
      : await smokeTestS3(provider as "tigris" | "yeap", userId);
    return respond({ provider, ...result, generated_at: new Date().toISOString() }, 200, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "provider_test_failed";
    const status = ["provider_not_configured", "provider_test_requires_explicit_enable"].includes(message) ? 409 : 502;
    return respond({ provider, configured: message !== "provider_not_configured", tested: false, error: message, generated_at: new Date().toISOString() }, status, origin);
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://lova66.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin"
  }});
  const path = new URL(req.url).pathname;
  const marker = path.indexOf("lova-api");
  const suffix = marker >= 0 ? path.slice(marker + "lova-api".length) : path;
  const route = suffix.replace(/\/$/, "") || "/";
  if (req.method === "GET" && ["/","/health/live","/health/ready"].includes(route))
    return respond({ ok: true, service: "lova-api-edge", hosting: "supabase-edge-functions" }, 200, origin);
  if (req.method === "GET" && route === "/api/v1/storage/status") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    const baseReport = await storageProviderReport(req, origin);
    const providers = [];
    for (const provider of ["box", "dropbox"] as const) {
      const credentials = storageProviderCredentials(provider);
      let connected = false;
      try { connected = Boolean(await loadStorageToken(provider, user.id)); } catch { /* report unavailable without leaking details */ }
      providers.push({
        id: provider, label: provider === "box" ? "Box" : "Dropbox",
        configured: Boolean(credentials.clientId && credentials.clientSecret),
        connected, tested: false,
        status: connected ? "oauth_connected_storage_test_pending" :
          (credentials.clientId && credentials.clientSecret ? "ready_to_authorize" : "not_configured")
      });
    }
    const originalData = await baseReport.json().catch(() => ({}));
    return respond({ ...originalData, providers: [...(Array.isArray(originalData.providers) ? originalData.providers : []), ...providers] }, 200, origin);
  }
  const smokeMatch = route.match(/^\/api\/v1\/storage\/providers\/(imagekit|tigris|yeap)\/smoke-test$/);
  if (smokeMatch && req.method === "POST") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    try {
      const owner = await ownerMembership(req);
      if (!owner) return respond({ error: "owner_only" }, 403, origin);
    } catch (error) {
      const unauthorized = error instanceof Error && error.message === "unauthorized";
      return respond({ error: unauthorized ? "unauthorized" : "owner_check_unavailable" }, unauthorized ? 401 : 503, origin);
    }
    return await runStorageProviderSmokeTest(smokeMatch[1], user.id, origin);
  }

  const cloudFilesMatch = route.match(/^\/api\/v1\/storage\/(box|dropbox)\/files$/);
  const cloudDownloadMatch = route.match(/^\/api\/v1\/storage\/(box|dropbox)\/files\/([^/]+)\/content$/);
  if ((cloudFilesMatch && ["GET", "POST"].includes(req.method)) || (cloudDownloadMatch && req.method === "GET")) {
    const provider = (cloudFilesMatch?.[1] ?? cloudDownloadMatch?.[1]) as "box" | "dropbox";
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    let accessToken: string;
    try { accessToken = await storageAccessToken(provider, user.id); }
    catch (error) {
      const code = error instanceof Error ? error.message : "storage_provider_unavailable";
      const status = code === "storage_provider_not_connected" || code === "storage_provider_reauthorization_required" ? 409 : 503;
      return respond({ error: code, provider }, status, origin);
    }
    const headers = { Authorization: "Bearer " + accessToken, Accept: "application/json" };
    if (cloudFilesMatch && req.method === "GET") {
      const upstream = provider === "box"
        ? await fetch("https://api.box.com/2.0/folders/0/items?limit=100&fields=id%2Cname%2Csize%2Cmodified_at%2Ctype", { headers, signal: AbortSignal.timeout(15000) })
        : await fetch("https://api.dropboxapi.com/2/files/list_folder", { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ path: "", recursive: false, include_deleted: false, limit: 100 }), signal: AbortSignal.timeout(15000) });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return respond({ error: "storage_provider_list_failed", provider }, 502, origin);
      return respond({ provider, items: provider === "box" ? (data.entries ?? []) : (data.entries ?? []), has_more: Boolean(data.next_marker || data.has_more), cursor: data.next_marker ?? data.cursor ?? null }, 200, origin);
    }
    if (cloudFilesMatch && req.method === "POST") {
      const contentLength = Number(req.headers.get("Content-Length") || 0);
      if (!Number.isFinite(contentLength) || contentLength < 1) return respond({ error: "content_length_required" }, 411, origin);
      if (contentLength > 55 * 1024 * 1024) return respond({ error: "file_too_large", max_bytes: 50 * 1024 * 1024 }, 413, origin);
      let form: FormData;
      try { form = await req.formData(); } catch { return respond({ error: "multipart_form_required" }, 400, origin); }
      const file = form.get("file");
      if (!(file instanceof File) || file.size < 1) return respond({ error: "file_required" }, 400, origin);
      if (file.size > 50 * 1024 * 1024) return respond({ error: "file_too_large", max_bytes: 50 * 1024 * 1024 }, 413, origin);
      const cleanName = Array.from(file.name.normalize("NFKC")).filter(char => { const code = char.charCodeAt(0); return code >= 32 && code !== 127 && char !== "/" && char !== "\\"; }).join("").replaceAll("..", "_").slice(0, 150) || "upload.bin";
      const name = "LOVA_" + user.id.slice(0, 8) + "_" + crypto.randomUUID().slice(0, 8) + "_" + cleanName;
      let upstream: Response;
      if (provider === "box") {
        const payload = new FormData();
        payload.set("attributes", new Blob([JSON.stringify({ name, parent: { id: "0" } })], { type: "application/json" }));
        payload.set("file", file, name);
        upstream = await fetch("https://upload.box.com/api/2.0/files/content", { method: "POST", headers: { Authorization: "Bearer " + accessToken }, body: payload, signal: AbortSignal.timeout(30000) });
      } else {
        const args = { path: "/" + name, mode: "add", autorename: true, mute: true, strict_conflict: false };
        upstream = await fetch("https://content.dropboxapi.com/2/files/upload", { method: "POST", headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/octet-stream", "Dropbox-API-Arg": JSON.stringify(args) }, body: new Uint8Array(await file.arrayBuffer()), signal: AbortSignal.timeout(30000) });
      }
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return respond({ error: "storage_provider_upload_failed", provider }, 502, origin);
      const item = provider === "box" ? (data.entries?.[0] ?? null) : data;
      if (!item) return respond({ error: "storage_provider_upload_response_invalid", provider }, 502, origin);
      return respond({ provider, uploaded: true, item }, 201, origin);
    }
    if (cloudDownloadMatch) {
      const rawId = decodeURIComponent(cloudDownloadMatch[3]);
      if (!rawId || rawId.length > 512 || /[\\r\\n]/.test(rawId)) return respond({ error: "invalid_file_id" }, 400, origin);
      const upstream = provider === "box"
        ? await fetch("https://api.box.com/2.0/files/" + encodeURIComponent(rawId) + "/content", { headers: { Authorization: "Bearer " + accessToken }, redirect: "follow", signal: AbortSignal.timeout(30000) })
        : await fetch("https://content.dropboxapi.com/2/files/download", { method: "POST", headers: { Authorization: "Bearer " + accessToken, "Dropbox-API-Arg": JSON.stringify({ path: rawId }) }, signal: AbortSignal.timeout(30000) });
      if (!upstream.ok) return respond({ error: "storage_provider_download_failed", provider }, 502, origin);
      const downloadLength = Number(upstream.headers.get("Content-Length") || 0);
      if (downloadLength > 50 * 1024 * 1024) return respond({ error: "file_too_large", max_bytes: 50 * 1024 * 1024 }, 413, origin);
      const downloadBody = await upstream.arrayBuffer();
      if (downloadBody.byteLength > 50 * 1024 * 1024) return respond({ error: "file_too_large", max_bytes: 50 * 1024 * 1024 }, 413, origin);
      const contentType = upstream.headers.get("Content-Type") || "application/octet-stream";
      const disposition = upstream.headers.get("Content-Disposition") || "attachment";
      return new Response(downloadBody, { status: 200, headers: {
        "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://lova66.github.io",
        "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin", "Cache-Control": "no-store",
        "Content-Type": contentType, "Content-Disposition": disposition
      }});
    }
  }
  const oauthMatch = route.match(/^\/api\/v1\/storage\/(box|dropbox)\/(connect|callback)$/);
  if (oauthMatch && req.method === "GET") {
    const provider = oauthMatch[1] as "box" | "dropbox";
    return oauthMatch[2] === "connect"
      ? await startStorageOAuth(provider, req, origin)
      : await finishStorageOAuth(provider, req);
  }
  if (req.method === "GET" && route === "/api/v1/system")
    return respond({ name: "LOVA", architecture: "supabase-edge-api", services: { api: "online", catalog: "online", auth: "available", desktop_runtime: "not_provisioned" }, compute: { desktop_pool_configured: false }, note: "Serverless API only; no persistent desktop applications or long-running workers." }, 200, origin);
  if (req.method === "GET" && route === "/api/v1/apps")
    return respond({ items: apps, generated_at: new Date().toISOString() }, 200, origin);
  if (route === "/api/v1/auth/me" && req.method === "GET") {
    const user = await getUser(req);
    return user ? respond({ user }, 200, origin) : respond({ error: "unauthorized" }, 401, origin);
  }
  if (["/api/v1/owner/access-check","/api/v1/owner/mfa-check"].includes(route) && req.method === "GET") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    try {
      const owner = await ownerMembership(req);
      if (!owner) return respond({ error: "owner_only" }, 403, origin);
      return respond({ owner: true }, 200, origin);
    } catch (error) {
      const unauthorized = error instanceof Error && error.message === "unauthorized";
      return respond({ error: unauthorized ? "unauthorized" : "owner_check_unavailable" }, unauthorized ? 401 : 503, origin);
    }
  }
  if (route === "/api/v1/owner/dashboard" && req.method === "GET") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    try {
      return respond(await ownerDashboard(req), 200, origin);
    } catch (error) {
      const ownerDenied = error instanceof Error && error.message === "owner_only";
      return respond({ error: ownerDenied ? "owner_only" : "owner_dashboard_unavailable" }, ownerDenied ? 403 : 503, origin);
    }
  }
  if (route === "/api/v1/account/overview" && req.method === "GET") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    try {
      const overview = await accountOverview(req, user.id);
      return respond(overview, 200, origin);
    } catch (error) {
      return respond({ error: "account_overview_unavailable", message: error instanceof Error ? error.message : "Could not read account overview." }, 503, origin);
    }
  }
  if (req.method === "POST" && route.startsWith("/api/v1/media/")) {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    return respond({ error: "not_found" }, 404, origin);
  }
  if (route === "/api/v1/sessions" && req.method === "POST") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    return respond({ error: "desktop_pool_unavailable", message: "No isolated desktop compute pool is provisioned; no session was created.", user_id: user.id }, 503, origin);
  }
  return respond({ error: "not_found" }, 404, origin);
});
