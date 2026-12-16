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
      id: "tigris",
      label: "Tigris",
      configured: Boolean(Deno.env.get("TIGRIS_ACCESS_KEY_ID") && Deno.env.get("TIGRIS_SECRET_ACCESS_KEY") && Deno.env.get("TIGRIS_ENDPOINT") && Deno.env.get("TIGRIS_BUCKET")),
      required: ["TIGRIS_ACCESS_KEY_ID", "TIGRIS_SECRET_ACCESS_KEY", "TIGRIS_ENDPOINT", "TIGRIS_BUCKET"]
    },
    {
      id: "yeap",
      label: "Yeap Cloud",
      configured: Boolean(Deno.env.get("YEAP_ACCESS_KEY_ID") && Deno.env.get("YEAP_SECRET_ACCESS_KEY") && Deno.env.get("YEAP_ENDPOINT") && Deno.env.get("YEAP_BUCKET")),
      required: ["YEAP_ACCESS_KEY_ID", "YEAP_SECRET_ACCESS_KEY", "YEAP_ENDPOINT", "YEAP_BUCKET"]
    }
  ].map(item => ({
    ...item,
    status: item.configured ? "credentials_present_connection_not_yet_verified" : "not_configured",
    tested: false
  }));
  return respond({
    generated_at: new Date().toISOString(),
    policy: "ImageKit uploads disabled; local-first remains active. Existing ImageKit project files are preserved for legacy reads.",
    providers: checks,
    note: "A provider is not reported as working until a real authenticated write/read/delete test succeeds."
  }, 200, origin);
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
  if (route === "/api/v1/media/auth" && req.method === "POST") return imagekitUploadAuth(req, origin);
  if (route === "/api/v1/media/delete" && req.method === "POST") return imagekitDelete(req, origin);
  if (route === "/api/v1/owner/imagekit-usage" && req.method === "GET") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    try {
      if (!(await ownerMembership(req))) return respond({ error: "owner_only" }, 403, origin);
      return await ownerImageKitUsage(origin);
    } catch (error) {
      const denied = error instanceof Error && error.message === "unauthorized";
      return respond({ error: denied ? "unauthorized" : "owner_check_unavailable" }, denied ? 401 : 503, origin);
    }
  }
  if (req.method === "GET" && route === "/api/v1/storage/status") return storageProviderReport(req, origin);\n  if (req.method === "GET" && route === "/api/v1/system")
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
  if (route === "/api/v1/sessions" && req.method === "POST") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    return respond({ error: "desktop_pool_unavailable", message: "No isolated desktop compute pool is provisioned; no session was created.", user_id: user.id }, 503, origin);
  }
  return respond({ error: "not_found" }, 404, origin);
});
