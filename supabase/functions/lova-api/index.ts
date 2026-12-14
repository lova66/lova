const corsHeaders = {
  "Access-Control-Allow-Origin": "https://zyndawd63-ops.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Vary": "Origin",
};

const apps = [
  { id: "penpot", name: "Penpot", category: "design", execution: "web_app", state: "not_provisioned", integration: "requires_verified_web_host_and_embedding_policy" },
  { id: "inkscape", name: "Inkscape", category: "vector_design", execution: "desktop", state: "not_provisioned", integration: "desktop_session_or_file_import_export" },
  { id: "gimp", name: "GIMP", category: "image_editing", execution: "desktop", state: "not_provisioned", integration: "desktop_session_or_file_import_export" },
  { id: "krita", name: "Krita", category: "digital_painting", execution: "desktop", state: "not_provisioned", integration: "desktop_session_or_file_import_export" },
  { id: "blender", name: "Blender", category: "3d", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "freecad", name: "FreeCAD", category: "cad", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "librecad", name: "LibreCAD", category: "cad", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "sweet-home-3d", name: "Sweet Home 3D", category: "interior_design", execution: "desktop_or_web", state: "not_provisioned", integration: "verified_web_or_remote_desktop_required" },
  { id: "openscad", name: "OpenSCAD", category: "parametric_cad", execution: "desktop_or_webassembly", state: "not_provisioned", integration: "verified_runtime_required" },
  { id: "kicad", name: "KiCad", category: "electronics", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "qgis", name: "QGIS", category: "geospatial", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "godot", name: "Godot", category: "game_development", execution: "desktop", state: "not_provisioned", integration: "isolated_remote_desktop_session_required" },
  { id: "blockly", name: "Blockly", category: "programming", execution: "embedded", state: "already_in_lova", integration: "existing_workspace_editor" },
  { id: "jupyterlite", name: "JupyterLite", category: "scientific_computing", execution: "web_app", state: "not_provisioned", integration: "web_runtime_and_storage_validation_required" },
  { id: "onlyoffice", name: "ONLYOFFICE Community", category: "documents", execution: "server_application", state: "not_provisioned", integration: "document_server_host_required" },
  { id: "excalidraw", name: "Excalidraw", category: "diagrams", execution: "web_app", state: "not_provisioned", integration: "verified_web_host_or_library_integration_required" },
];

function json(data: unknown, status = 200, origin = "") {
  const headers = new Headers(corsHeaders);
  if (origin === "https://zyndawd63-ops.github.io" || origin === "http://localhost:5173" || origin === "http://localhost:8080") {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers });
}

async function authenticatedUser(req: Request) {
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!token || token.length > 8192 || !supabaseUrl || !anonKey) return null;
  try {
    const response = await fetch(new URL("/auth/v1/user", supabaseUrl), {
      headers: { apikey: anonKey, Authorization: "Bearer " + token, Accept: "application/json" },
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return null;
    const user = await response.json();
    return typeof user.id === "string" && user.id ? { id: user.id, email: typeof user.email === "string" ? user.email : null } : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\\/functions\\/v1\\/lova-api/, "").replace(/\\/$/, "") || "/";
  if (req.method === "GET" && (route === "/health/live" || route === "/health/ready")) {
    return json({ ok: true, service: "lova-api-edge", hosting: "supabase-edge-functions" }, 200, origin);
  }
  if (req.method === "GET" && route === "/api/v1/system") {
    return json({
      name: "LOVA",
      architecture: "supabase-edge-api",
      services: { api: "online", catalog: "online", auth: "available", desktop_runtime: "not_provisioned" },
      compute: { desktop_pool_configured: false },
      note: "This serverless API does not host persistent desktop applications or long-running workers.",
    }, 200, origin);
  }
  if (req.method === "GET" && route === "/api/v1/apps") {
    return json({ items: apps, generated_at: new Date().toISOString() }, 200, origin);
  }
  if (route === "/api/v1/auth/me" && req.method === "GET") {
    const user = await authenticatedUser(req);
    if (!user) return json({ error: "unauthorized", message: "A valid LOVA sign-in session is required." }, 401, origin);
    return json({ user }, 200, origin);
  }
  if (route === "/api/v1/sessions" && req.method === "POST") {
    const user = await authenticatedUser(req);
    if (!user) return json({ error: "unauthorized", message: "A valid LOVA sign-in session is required." }, 401, origin);
    return json({
      error: "desktop_pool_unavailable",
      message: "The API is online, but no isolated desktop compute pool is provisioned. No session was created.",
      user_id: user.id,
    }, 503, origin);
  }
  return json({ error: "not_found" }, 404, origin);
});
