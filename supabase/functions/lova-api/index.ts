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
  }
];
const allowedOrigins = new Set(["https://zyndawd63-ops.github.io","http://localhost:5173","http://localhost:8080"]);
function respond(data: unknown, status = 200, origin = "") {
  const headers = new Headers({
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://zyndawd63-ops.github.io",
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
    return typeof u.id === "string" && u.id ? { id: u.id, email: typeof u.email === "string" ? u.email : null } : null;
  } catch { return null; }
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://zyndawd63-ops.github.io",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin"
  }});
  const path = new URL(req.url).pathname;
  const marker = path.indexOf("lova-api");
  const suffix = marker >= 0 ? path.slice(marker + "lova-api".length) : path;
  const route = suffix.replace(/\/$/, "") || "/";
  if (req.method === "GET" && ["/","/health/live","/health/ready"].includes(route))
    return respond({ ok: true, service: "lova-api-edge", hosting: "supabase-edge-functions" }, 200, origin);
  if (req.method === "GET" && route === "/api/v1/system")
    return respond({ name: "LOVA", architecture: "supabase-edge-api", services: { api: "online", catalog: "online", auth: "available", desktop_runtime: "not_provisioned" }, compute: { desktop_pool_configured: false }, note: "Serverless API only; no persistent desktop applications or long-running workers." }, 200, origin);
  if (req.method === "GET" && route === "/api/v1/apps")
    return respond({ items: apps, generated_at: new Date().toISOString() }, 200, origin);
  if (route === "/api/v1/auth/me" && req.method === "GET") {
    const user = await getUser(req);
    return user ? respond({ user }, 200, origin) : respond({ error: "unauthorized" }, 401, origin);
  }
  if (route === "/api/v1/sessions" && req.method === "POST") {
    const user = await getUser(req);
    if (!user) return respond({ error: "unauthorized" }, 401, origin);
    return respond({ error: "desktop_pool_unavailable", message: "No isolated desktop compute pool is provisioned; no session was created.", user_id: user.id }, 503, origin);
  }
  return respond({ error: "not_found" }, 404, origin);
});
