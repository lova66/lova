# LOVA Unified Application Runtime

## Goal
Provide one project workspace and one launch surface for browser editors, WebAssembly runtimes, and full desktop applications. The launcher must report verified runtime state and must never equate a catalog entry with an installed or running application.

## Runtime classes

1. **LOVA-native browser editors** — code shipped with the LOVA frontend and executed in the user's browser. Current verified entries: Blockly editor, Mermaid editor, and the Pyodide Python runtime. These are browser-side capabilities, not hosted desktop sessions.
2. **LOVA-native alternatives** — purpose-built lightweight editors such as 2D CAD, SVG, image, drawing, diagram, document, and simplified 3D tools. They are useful project tools but are not feature-equivalent replacements for Inkscape, GIMP, Blender, FreeCAD, QGIS, KiCad, Godot, or other desktop suites.
3. **Dedicated web applications** — Penpot, ONLYOFFICE Document Server, JupyterLite, and Excalidraw require a separately deployed and verified web runtime or a supported library integration. They must not be marked ready until health checks, authentication, save/export, and embedding policy checks pass.
4. **Isolated desktop sessions** — Blender, FreeCAD, LibreCAD, Sweet Home 3D, OpenSCAD, KiCad, QGIS, Godot, Inkscape, GIMP, and Krita require an actual application image and a per-user isolated session exposed through a secure remote desktop gateway (for example noVNC over WSS). A VNC URL alone is not a provisioned application service.

## Target architecture

- **Workspace shell:** GitHub Pages frontend; project identity, tool launcher, import/export, and editor navigation remain in one LOVA workspace.
- **Identity:** Supabase Auth access token. The gateway validates tokens with Supabase Auth and derives the user ID from the validated token. Never trust a browser-supplied user ID.
- **Control plane:** authenticated API gateway and session controller. The controller owns session creation, expiry, quotas, lifecycle, and audit records. Current code exposes readiness/capability information only; session launch is intentionally disabled until a provider adapter is deployed and tested.
- **Desktop data plane:** one isolated container or microVM per user session; no shared writable home directory. A reverse proxy routes a short-lived, signed session ticket to the correct desktop. Do not expose raw VNC ports publicly.
- **Web application plane:** each server application has a dedicated deployment, health endpoint, authenticated reverse proxy, and explicit project save/export adapter.
- **Project data:** project metadata and ownership in Supabase; working files in a private, quota-enforced storage adapter. Until a provider is configured, browser-local IndexedDB remains the available local path and users must export backups.
- **Observability:** health checks, per-session CPU/RAM limits, launch/stop audit events, idle timeout, storage accounting, and provider error reporting.

## Session lifecycle (required before enabling launch)

1. User signs in; gateway validates the Supabase access token.
2. Gateway checks project ownership, plan limit, runtime allowlist, and account status.
3. Control plane creates a random session ID and short-lived one-time connection ticket.
4. Provider starts an isolated workload with CPU, memory, process, network, and disk limits.
5. The gateway proxies browser traffic over TLS/WSS; application ports remain private.
6. Session is stopped on explicit exit, idle timeout, expiry, or quota violation.
7. Project files are exported through an authenticated adapter; ephemeral session disks are destroyed after verified save/export.
8. Audit events record lifecycle metadata, not passwords or raw user document contents.

## Application resource profiles

- **General 2D desktop (Inkscape, GIMP, Krita, LibreCAD, Sweet Home 3D):** start planning at 2-4 vCPU and 4 GB RAM per active session; validate real memory use before setting concurrency.
- **Heavy 3D/CAD/GIS/electronics/game workloads (Blender, FreeCAD, OpenSCAD, KiCad, QGIS, Godot):** start planning at 4-8 vCPU and 8 GB RAM; GPU acceleration is workload-dependent and cannot be promised on a CPU-only host.
- **Penpot:** multi-service deployment, database, object storage, HTTPS reverse proxy, and application-specific auth/storage integration.
- **ONLYOFFICE:** dedicated Document Server, server-side JWT secret, and an authenticated document storage callback/API.
- **JupyterLite:** static build, supported browser kernels, and explicit project import/export. Pyodide alone is not JupyterLite.
- **Excalidraw:** supported library or verified hosted app, CSP/license review, and project save/export adapter.

These are initial planning envelopes, not measured capacity or a concurrency promise. Capacity must be benchmarked on the actual host.

## Security requirements

- Never place provider credentials, VNC passwords, service-role keys, or signing secrets in frontend code or URLs.
- Never accept arbitrary image names, shell commands, Docker options, or container images from a user.
- Use an administrator-maintained application allowlist and pinned image digests.
- Enforce per-user isolation, outbound network policy, filesystem quotas, session expiry, and short-lived single-use tickets.
- Keep desktop control ports private; terminate TLS/WSS at the gateway.
- Use CSRF/origin checks on browser control endpoints and strict CORS.
- Require an owner-approved provider configuration and successful health checks before setting any runtime to `ready`.

## Current deployment truth

- LOVA frontend is a static GitHub Pages deployment.
- Supabase Edge API and catalog are available.
- Blockly, Mermaid, and Pyodide are browser-side editors/runtimes in the LOVA workspace.
- The remote desktop UI is only a client for a user-supplied WSS/noVNC endpoint; LOVA currently has no managed desktop host or session launch adapter.
- Penpot, ONLYOFFICE, JupyterLite, and Excalidraw are not provisioned as managed applications.
- No unlimited compute, GPU, desktop sessions, or cloud storage is implied by this catalog.
- Do not enable a paid provider or create billable infrastructure without explicit user authorization.

## Enablement gate

An application may move to `ready` only after all of the following pass: provider deployment exists, health check passes, authentication is enforced, per-user isolation is tested, save/export is tested, session termination is verified, and the frontend has successfully opened a real session. Until then the UI must display `awaiting_host`, `awaiting_web_deployment`, or `local_alternative` accurately.
