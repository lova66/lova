# MEGA and Proton Drive integration decision

Date: 2026-12-19
Repository: lova66/lova
Target branch: feature/lova-creative-studio-workspace

## Status

Research complete; no provider connection is implemented. Do not display either provider as connected or usable until a real authenticated upload, download, integrity check, and delete test has passed for an isolated test account/folder.

## MEGA

- Do not use the unofficial `megajs` package as the production adapter. Its own project site marks the project abandoned.
- The official MEGA SDK is a C++ client-access engine. It requires a separately built and operated worker/service; it is not a drop-in Supabase Edge Function dependency.
- The MEGA developer portal's Operator API / Remote MCP documentation does not establish OAuth authorization for a user's personal MEGA Cloud Drive account.
- Do not collect a user's MEGA password in ChatGPT, in frontend JavaScript, or in a third-party hosted form.
- A future adapter must run in a controlled server environment over HTTPS, isolate each user's session and filesystem/process state, encrypt persisted session material with a server-side key, redact credentials/tokens from logs, enforce per-user authorization and quotas, and support revocation.

## Proton Drive

- Do not enable a production connector using the current public Drive SDK.
- Proton's current developer guide states that authentication/session dependencies are not yet integrated as a stable third-party module and that the SDK is not ready for commercial or production third-party apps.
- Re-evaluate only after Proton publishes a supported third-party authentication/session integration and production-readiness statement.

## Required infrastructure before implementation

1. A persistent server/worker host with HTTPS and a deployment path controlled by LOVA.
2. A dedicated MEGA worker built from the official SDK, with per-user isolation (not one shared login process).
3. A server-side encrypted secret/session vault and a documented key-rotation/revocation procedure.
4. Authenticated LOVA API routes for connect, status, list, upload, download, and disconnect.
5. Tests proving cross-user isolation, expired/revoked session handling, file integrity, interrupted transfer recovery, and no secret leakage.
6. A real end-to-end test before any UI reports the provider as connected.

## Current user-facing truth

MEGA: not connected; secure integration blocked on a suitable persistent worker.
Proton Drive: not connected; third-party production integration unsupported by the current SDK.

No credentials, sessions, database records, or user files were changed by this decision record.
