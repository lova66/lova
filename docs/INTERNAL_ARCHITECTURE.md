# LOVA — Internal Architecture Baseline

This document describes the current implementation boundary. It is not a claim that every planned capability is complete.

## Build order

1. Data model and catalog (current phase): specializations, tool registry, project metadata, local workspace persistence.
2. Application services: catalog access, project lifecycle, file lifecycle, import/export, and validation.
3. Identity and authorization: sign-up/sign-in, verified sessions, owner authorization, account recovery and MFA.
4. Storage and synchronization: local-first storage plus explicit opt-in cloud sync; quota checks must be server-side.
5. Specialization workspaces: connect real editors or local modules only where technically supported.
6. External interface: public landing page, account screens, workspace navigation, owner dashboard, and responsive visual system.

## Current data sources

- Supabase project: existing LOVA project; do not create a replacement.
- `lova_specializations`: canonical active specialty list.
- `lova_specialty_tools`: catalog of software/services and official destination links. Latest verified inventory: 172 records across all 24 active specialties (5–8 records per specialty).
- `lova_projects`: account-owned project records, subject to RLS and server quota rules.
- Private Storage bucket: `lova-cloud`; uploads must go through reservation/completion functions.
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

The catalog currently contains 172 records across 24 active specialties. The catalog lists official destinations; it does not mean the external software is embedded inside LOVA. A self-hosted open-source application may require a server and maintenance. Hosted tiers, usage limits, and licensing must be checked before promising unlimited free use.

## Security boundaries

- Browser code may contain only the Supabase publishable key.
- Never put service-role keys, database passwords, or provider secrets in static frontend files.
- User-owned rows must be protected by RLS with explicit ownership checks.
- Owner actions must rely on server-verified authorization, not editable user metadata or hidden UI.
- Private file access must use authenticated policies and quota-aware upload procedures.
- Never expose private storage objects through public URLs.

## Known gaps to close before a production launch

- Validate all database columns and RLS paths used by account sync against the live schema.
- Confirm Auth email-confirmation and redirect allowlist settings.
- Test signup, login, logout, session refresh, project sync, and private upload with a real test account.
- Review remaining SECURITY DEFINER advisor warnings individually.
- Add conflict-safe two-way synchronization only after local/remote version rules are designed.
- Add owner setup/MFA and administrative functions before building their UI.
- Test on Android mobile browsers and desktop browsers; syntax checks are not runtime UI tests.

## Non-goals in this phase

No redesign of the public homepage, account screen, login form, owner dashboard, or visual identity until the internal contracts are stable.
