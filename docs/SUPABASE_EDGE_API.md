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
| POST | `/api/v1/sessions` | Requires a valid user token; returns 503 until a real isolated desktop compute pool exists |

The function has gateway JWT verification disabled only because it performs explicit user-token verification itself on protected routes. Public health and catalog routes do not need a user session. Never add privileged service-role credentials to this function or browser code.

## Limits and honest capability boundary

This is serverless edge compute, not a persistent Linux VM or Docker host. It is suitable for short HTTP requests, API routing, catalog responses and authentication checks. It does not keep Node processes running, host GUI applications, run desktop sessions, or provide a durable background worker. Blender, GIMP, FreeCAD, QGIS and similar desktop applications remain unavailable as hosted sessions until a separate compute host and secure session controller are deployed.

Usage is subject to the existing Supabase project's plan quotas and limits. Do not assume unlimited invocations or storage, and do not enable paid usage or billing to exceed quotas.

## Smoke tests

`.github/workflows/edge-api-smoke.yml` checks the live health endpoint, the 16-item catalog, and rejection of unauthenticated access to the identity route. A passing GitHub Actions run is required before marking the API smoke-tested.
