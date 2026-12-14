# LOVA — Internal Architecture Baseline

This document records implemented behavior and remaining verification gaps. A committed feature is not considered production-ready until its real runtime path is tested.

## Stage status

1. **Catalog:** 24 active specialties and 179 specialty-tool links are present in the existing Supabase database. The current inventory resolves to 132 unique external destinations.
2. **Application services:** local project lifecycle, workspace persistence, 16 internal editors, project exports, and a bidirectional cloud-sync module are implemented. Automated tests run before deployment.
3. **Identity and authorization:** Supabase email/password UI and RLS-backed data tables exist. Real signup/login, recovery, redirect configuration, owner bootstrap hardening, and MFA are not yet verified or complete.
4. **Storage and synchronization:** IndexedDB is the local primary store. Cloud sync stores the full project state, moves large embedded data URLs to private Storage after quota reservation, and restores them on another device. Concurrent edits are detected and are not silently overwritten. Real two-device verification remains open.
5. **Specialization workspaces:** 16 internal editors are mapped across all 24 specialties; every specialty currently maps to at least five relevant editors. These are useful embedded tools, not full replacements for professional desktop software.
6. **External interface:** final public landing page, account experience, workspace visual system, and owner dashboard remain deferred until the internal stage is closed.

## Current data sources

- Existing Supabase project; do not create a replacement.
- lova_specializations: canonical active specialty list.
- lova_specialty_tools: 179 specialty links across all 24 active specialties (6–8 records per specialty).
- lova_projects: account-owned project records, subject to RLS and server quota rules.
- Private Storage bucket: lova-cloud; uploads go through reservation/completion functions.
- Browser storage: IndexedDB is primary, with localStorage compatibility/migration. OPFS helpers exist but are not yet the primary asset store.

## Tool catalog contract

Each tool record contains:
- specialty slug
- Arabic and English display names
- Arabic purpose/description
- official HTTPS destination
- supported platform label
- free/open-source flags
- access type and ordering

The catalog lists official destinations; it does not mean external software is embedded inside LOVA. A self-hosted open-source application may require a server and maintenance. Hosted tiers, usage limits, and licensing must be checked before promising unlimited free use. Catalog flags are descriptive data, not a guarantee of unlimited free service.

## Local and cloud project state

- Projects are saved locally in IndexedDB. A compatibility migration copies legacy localStorage records and does not delete the originals.
- The account page offers explicit, user-triggered two-way synchronization.
- Cloud project state uses version 2 and includes the project object and specialty editor states.
- Data URLs larger than 64 KiB are uploaded to the private lova-cloud bucket using begin_lova_project_upload and complete_upload; smaller data URLs remain embedded in project JSON.
- Large cloud assets are referenced by private storage keys and downloaded only for the authenticated owner.
- Local and remote update markers detect simultaneous changes. When both sides changed since the last sync, the project is marked as a conflict and neither copy is automatically overwritten.
- Legacy version-1 cloud project records are upgraded while preserving their existing notes and drawing when available.
- Automated Node tests use mocked Supabase and Storage responses. They do not prove that a real user's Auth session, email confirmation, or live upload works.
- Clearing browser/site data can remove local projects. Users should keep exported backups until live cloud synchronization has been verified.

## Current application quota settings — not provider capacity

The existing application-level settings were inspected on 2026-12-14:
- Platform application ceiling: 1 GiB (base_bytes=1073741824).
- Additional capacity: 0 bytes; reserved backup capacity: 0 bytes.
- Automatic expansion: disabled; monthly spend cap: USD 0.
- Free account quota: 100 MiB (quota_bytes=104857600).
- Free plan project limit: 2; max_file_bytes is unset in the application quota row.
- The private bucket has no bucket-level file-size cap configured and currently contains 0 objects.
- One storage account row exists and currently reports 0 used bytes.

These are application database settings, not proof of the actual Supabase provider plan or its available storage. Do not advertise 1 GiB of provider capacity, 100 MiB for every account beyond the configured quota rules, or automatic growth until the provider plan and billing limits are verified. No storage expansion is enabled.

## Security boundaries

- Browser code may contain only the Supabase publishable key.
- Never put service-role keys, database passwords, or provider secrets in static frontend files.
- User-owned rows must be protected by RLS with explicit ownership checks.
- Owner actions must rely on server-verified authorization, not editable user metadata or hidden UI.
- Private file access must use authenticated policies and quota-aware upload procedures.
- Never expose private storage objects through public URLs.

## Known gaps to close before a production launch

- Run live signup/login/logout/session-refresh and private asset upload/download with a real test account, then verify synchronization between two separate devices.
- Confirm Supabase Auth Site URL, email confirmation templates, and allowed redirect URLs for the GitHub Pages path.
- Enable leaked-password protection in Supabase Auth settings; the security advisor currently reports it disabled.
- Review the seven authenticated SECURITY DEFINER RPC warnings individually. The upload/account functions inspected check auth.uid() and enforce account ownership/quota, but grants and every function body still require a complete security review.
- The legacy fixed-email owner bootstrap trigger and function have been removed. The existing single owner record remains and was verified against the sole Auth user. Require MFA/AAL2 for owner access and define a secure recovery/rotation process before exposing owner controls.
- Test on Android mobile browsers and desktop browsers; syntax, static architecture, and mocked sync tests are not runtime UI tests.
- Verify the actual Supabase provider storage plan, request limits, database capacity, and egress before estimating supported users or increasing application quotas.

## Non-goals in this phase

No final redesign of the public homepage, account screen, login form, owner dashboard, or visual identity until the internal contracts and live integration checks are stable.


## User-growth and database capacity baseline — 2026-12-14

### Measured in the connected project

- Supabase project status: ACTIVE_HEALTHY; region: eu-central-1.
- Auth users currently registered: 1; users with a sign-in in the last 30 days: 1.
- Project database size: approximately 12 MB (12,850,867 bytes) at the time of measurement.
- LOVA project rows: 0; storage account rows: 1; recorded storage use: 0 bytes.
- Active specialties: 24; specialty-tool links: 179; unique official destinations: 132.
- These are current counts only. They are not a concurrency benchmark or a promise of a maximum user count.

### Database performance work completed

- Rewrote 12 RLS policy expressions across lova_activity, lova_project_files, lova_projects, and university_projects to wrap auth.uid() and row-independent is_lova_owner() calls in scalar SELECT expressions. This allows PostgreSQL to evaluate those request-scoped functions once per statement rather than once per candidate row.
- Added lova_activity_user_created_idx on (user_id, created_at DESC) to support per-user activity history queries.
- Re-ran the Supabase performance advisor: the auth_rls_initplan findings for these policies no longer appear.
- Seven multiple-permissive-policy findings remain. They include overlapping owner-management and ordinary-user/public policies. They have not been removed because merging them without a full authorization review could change access rights.

### Free-tier planning reference — provider plan not yet confirmed

Supabase's published Free plan currently lists 50,000 monthly active users, a 500 MB database per project, 1 GB file storage, 5 GB uncached egress plus 5 GB cached egress, 500,000 Edge Function invocations, and 200 peak Realtime connections. Free projects may pause after one week of inactivity. These are provider-published plan limits, not verified entitlements or live usage for this specific project. MAU is a monthly unique-user metric; it is not the number of people who can be online simultaneously.

Reference: https://supabase.com/pricing
Reference: https://supabase.com/docs/guides/platform/billing-on-supabase

### Capacity claims and next verification gates

- Do not claim that LOVA supports a fixed number of simultaneous users until representative concurrent-load tests have been run against the actual deployed application and database.
- The next user-growth checks are live signup/login/session tests with multiple test accounts, RLS isolation checks between accounts, query latency under increasing concurrency, and monitoring of database size, egress, Auth MAU, Edge Function invocations, and Realtime connections.
- Keep the $0 spend cap / no-upgrade constraint. If the free provider limits are reached, stop or degrade the affected feature safely; do not silently enable paid usage or promise unlimited capacity.
