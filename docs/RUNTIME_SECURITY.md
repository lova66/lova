# LOVA Runtime Security and Session Lifecycle

## Current implementation

- The API Gateway validates user access tokens by calling the Supabase Auth `/auth/v1/user` endpoint with the bearer token and the project's public anon/publishable key.
- The gateway never trusts a user ID supplied by the browser. The identity returned by Supabase Auth is the source of the authenticated user ID.
- `GET /api/v1/auth/me` returns the verified user identity.
- `POST /api/v1/sessions` requires a verified bearer token. It currently returns an explicit `503` and creates no session because there is no provisioned compute pool and no provider adapter.
- The `lova_runtime_sessions` table is server-managed. RLS is enabled, all privileges are revoked from `public`, `anon`, and `authenticated`, and privileges are granted only to `service_role`.
- The migration records user ownership, optional project association, application ID, provider, lifecycle status, provider session ID, non-secret launch metadata, failure code, and expiry timestamps.
- No Supabase `service_role` key is needed by the current gateway and none belongs in GitHub, a browser bundle, or `.env.example`.

## Server environment

Set these variables only on the backend host:

- `SUPABASE_URL`: project API URL.
- `SUPABASE_ANON_KEY`: public anon/publishable key used for Auth token verification.
- `DESKTOP_POOL_ENABLED=false` until an isolated compute provider is deployed and tested.
- `DESKTOP_POOL_ENDPOINT`: leave empty until a trusted private provider endpoint exists.

The public anon key is not a service credential. It does not replace user authentication. The bearer access token is verified against Supabase Auth on every protected request.

## Not implemented yet

- Persistent session creation/list/stop API backed by a trusted server-side database client.
- Provider adapter for containerized or remote desktop sessions.
- Per-user CPU/RAM quotas, image allowlists, egress policy, TTL reaper, and worker isolation.
- Production rate limiting and abuse controls.
- A live desktop compute host.

Never mount the Docker socket into the public API Gateway. A future compute controller must be a separate private service with authenticated internal calls, strict image allowlists, non-privileged containers, resource limits, per-user isolation, restricted networking, and automatic session expiry.
