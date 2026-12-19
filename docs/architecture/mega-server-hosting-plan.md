# LOVA MEGA Connector — Server Hosting and Runtime Plan

Status: proposed implementation plan; no server or MEGA account is connected yet.

## Decision

Use a containerized MEGA connector service on Railway Free for an initial integration and compatibility test. The account is connected to Railway, but currently has no Railway projects. Do not create a service until its source, build, and security checks are ready.

Railway Free currently provides $5 of monthly usage without a credit card. Container services sleep after roughly 5–10 minutes without outbound traffic and wake on the next request. The free service allowance is therefore suitable only for a low-traffic prototype and must not be described as guaranteed always-on production hosting. The monthly usage allowance can be exhausted, at which point workloads stop until the next billing cycle.

The free Railway service advertises up to 1 vCPU, 0.5 GB RAM, and a 0.5 GB volume. The volume is for small runtime state only; it is not LOVA or MEGA file storage. Build the SDK image in CI rather than relying on the small runtime instance to compile the full SDK.

## Runtime architecture

1. LOVA authenticates the user with its existing Supabase identity.
2. LOVA calls the connector over HTTPS with a short-lived, audience-restricted access token.
3. The connector verifies the token server-side and derives the user ID from the verified claims. It never trusts a user ID supplied in the request body.
4. The connector uses the official MEGA C++ SDK inside the server container. Do not use the abandoned MEGAJS package.
5. The user enters MEGA credentials only in a dedicated LOVA connection flow. Credentials are sent directly to the connector over HTTPS, are never sent to ChatGPT, and are never written to logs or persisted as plaintext.
6. After successful authentication, persist only the minimum session material needed by the SDK, encrypted with an application key held in the server's secret environment and stored in the approved encrypted vault. Associate every session with the verified LOVA user ID.
7. Uploads and downloads stream through the connector. Temporary files must be bounded, permission-restricted, and deleted after completion or failure. Never use the Railway volume as durable file storage.
8. LOVA receives operation status, file metadata, and errors; it does not receive MEGA session secrets.

## Required API surface

- GET /health — liveness only; no secrets or account data.
- GET /v1/mega/status — status for the authenticated user only.
- POST /v1/mega/connect — authenticate with MEGA credentials and optional 2FA; redact all credential fields from logs.
- POST /v1/mega/disconnect — revoke and delete the authenticated user's stored session.
- POST /v1/mega/files/upload — stream an upload with size and timeout limits.
- GET /v1/mega/files/{id}/download — authorize ownership before streaming.
- GET /v1/mega/files — list only the authenticated user's files.

Do not expose generic MEGA commands, arbitrary remote paths, or cross-user identifiers.

## Security and reliability gates

- HTTPS only; strict CORS allowlist for LOVA origins.
- Verify Supabase JWT signature, issuer, audience, expiry, and user identity.
- Per-user session isolation and authorization on every operation.
- Encrypt session material at rest; keep encryption keys outside source control and outside client code.
- Never log passwords, 2FA codes, session tokens, file contents, or signed URLs.
- Rate-limit connect, list, upload, download, and disconnect operations.
- Enforce upload/download size limits, request timeouts, streaming backpressure, and cleanup on cancellation.
- Add audit events that contain user ID, operation, outcome, and timestamp only.
- Test cross-user isolation, invalid/expired tokens, 2FA, reconnect, revocation, interrupted transfers, checksum integrity, retry behavior, and secret leakage.
- Confirm the official SDK build and runtime memory requirements fit Railway Free before enabling the integration.

## Hosting limitations and fallback

Railway Free is a prototype host, not a 24/7 guarantee. Its sleeping behavior can delay the first request, and the $5 monthly usage allowance can stop the service when exhausted. If the official SDK cannot fit within the available memory, or the free allowance is insufficient, stop and report the limitation; do not silently switch to a paid plan.

Render Free is not selected: its web services sleep after 15 minutes without inbound traffic, and its local filesystem is ephemeral. Cloudflare Workers are not selected as the MEGA SDK host because the official connector requires a native C++ runtime rather than a short-lived edge JavaScript function.

## Current state

- Railway account connection: verified.
- Railway projects: none found.
- Cloudflare account connection: verified; no Worker scripts found.
- MEGA account: not connected.
- Proton Drive: not connected and not part of this server.
- No server, bucket, database migration, credential, or user file was created or changed by this plan.
- Do not deploy, merge, or publish without a separate explicit approval.
## Existing LOVA backend inspection

The repository already contains a modular Node backend. The root `Dockerfile` starts `backend/start.mjs`, which launches the catalog, session-control, and gateway processes. The gateway currently verifies Supabase users for `/api/v1/auth/me` and the session endpoint, but there are no MEGA routes or MEGA SDK bindings. The current backend is therefore the integration point; a second unrelated API server is not needed.

An isolated compatibility spike has been added under `backend/mega-connector/`. It pins the official MEGA SDK and vcpkg revisions and provides a CMake link-smoke target. The workflow `.github/workflows/mega-sdk-compatibility.yml` builds this target on an Ubuntu GitHub runner. This checks upstream build/link compatibility only; it is not a running connector and does not authenticate to MEGA.

## Current Railway Free limits checked against official documentation

- $0 plan with $5 of resource usage each month; no credit card required.
- One project with up to three services.
- Per service maximum: 1 vCPU and 0.5 GB RAM.
- One 0.5 GB volume and one 10 GB bucket per Free workspace.
- Container services sleep after 5–10 minutes without outbound activity and wake on the next request.
- When the $5 allowance is exhausted, services stop until the next billing cycle.
- A service that sends periodic outbound traffic can stay awake, but that consumes the same monthly allowance and is not an acceptable always-on guarantee.

Official reference: https://docs.railway.com/pricing/free-plan

## Next implementation gate

1. Run the pinned SDK compatibility workflow and retain the result.
2. Measure the built SDK/runtime memory footprint on a realistic host; do not infer Railway compatibility from GitHub runner success.
3. Implement a native SDK worker with explicit MFA login, session dump/restore, listing, streaming upload/download, cancellation, and logout. Confirm SDK session semantics before persisting anything.
4. Add a Node gateway adapter that authenticates LOVA users and maps each verified user to a separate encrypted session record. Never accept a caller-supplied user ID as authority.
5. Add integration tests for per-user isolation, MFA, revocation, transfer integrity, cancellation, and secret redaction.
6. Only after those gates pass, provision the Railway project/service and test its free resource limits. No paid upgrade or card-based plan is allowed.

At the time of this update, no Railway project/service has been provisioned and no MEGA API route has been enabled.