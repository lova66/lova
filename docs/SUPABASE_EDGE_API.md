# LOVA API — Supabase Edge deployment

## Deployed endpoint

The lightweight LOVA API is deployed as a Supabase Edge Function in the existing LOVA project:

- Base URL: `https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api`
- Function slug: `lova-api`
- Deployment state at release: `ACTIVE`
- Source of truth: `supabase/functions/lova-api/index.ts`

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health/live` | Liveness response |
| GET | `/health/ready` | Lightweight readiness response |
| GET | `/api/v1/system` | Reports API/catalog availability and explicitly reports desktop runtime as not provisioned |
| GET | `/api/v1/apps` | Returns the 16-entry application manifest |
| GET | `/api/v1/auth/me` | Validates the supplied Supabase access token against Auth and returns the user identity |
| GET | `/api/v1/account/overview` | Returns the signed-in user's plan, non-deleted cloud project count, project limit, and storage usage under RLS |
| GET | `/api/v1/owner/dashboard` | Returns global platform metrics only after owner-only database authorization |
| POST | `/api/v1/sessions` | Requires a valid user token; returns 503 until a real isolated desktop compute pool exists |

The function has gateway JWT verification disabled only because it performs explicit user-token verification itself on protected routes. Public health and catalog routes do not need a user session. Account overview reads Supabase REST using the caller's access token and publishable/anon key, so row-level security continues to scope results to the signed-in user. Never add privileged service-role credentials to this function or browser code.

Cloud project limits are also enforced inside Postgres by `enforce_lova_project_limit()`. The trigger takes a transaction-scoped advisory lock per user before counting non-deleted projects, preventing simultaneous inserts from bypassing the plan limit. The browser sync check is a usability guard; the database trigger is authoritative.

## Limits and honest capability boundary

This is serverless edge compute, not a persistent Linux VM or Docker host. It is suitable for short HTTP requests, API routing, catalog responses and authentication checks. It does not keep Node processes running, host GUI applications, run desktop sessions, or provide a durable background worker. Blender, GIMP, FreeCAD, QGIS and similar desktop applications remain unavailable as hosted sessions until a separate compute host and secure session controller are deployed.

Usage is subject to the existing Supabase project's plan quotas and limits. Do not assume unlimited invocations or storage, and do not enable paid usage or billing to exceed quotas.

## Smoke tests

`.github/workflows/edge-api-smoke.yml` checks the live health endpoint, the 16-item catalog, and rejection of unauthenticated access to the identity route. A passing GitHub Actions run is required before marking the API smoke-tested.


The owner dashboard at `/owner.html` reads global metrics through `get_lova_owner_dashboard()`. The RPC checks the caller's authenticated user ID against `lova_owners` inside the database and is not executable by anonymous users. The browser never receives a service-role key. Metrics include registered users, registrations and sign-ins in the last 30 days, cloud projects, storage accounting totals, database size, runtime-session rows, and account-plan distribution. Runtime-session rows are records, not proof of active desktop sessions.
