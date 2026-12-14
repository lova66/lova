# LOVA — Internal Architecture Baseline

This document describes the current implementation boundary. It is not a claim that every planned capability is complete.

## Build order

1. Data model and catalog: 24 active specialties and 179 specialty-tool links are present in the existing database.
2. Application services: local project lifecycle, workspace persistence, 16 internal editors, export formats, and a bidirectional cloud-sync module are implemented; automated checks run before deployment.
3. Identity and authorization: Supabase email/password UI and RLS-backed tables exist; live signup/login testing, redirect settings, account recovery, owner bootstrap hardening, and MFA remain open.
4. Storage and synchronization: IndexedDB is primary; cloud sync uploads large data URLs through quota-reserved private Storage objects and restores them on another device. Concurrent changes are detected and not overwritten. Live two-device verification remains open.
5. Specialization workspaces: 16 internal editors are mapped across all 24 specialties. They are useful embedded tools, not complete replacements for professional desktop software.
6. External interface: final public landing page, account experience, workspace visual system, and owner dashboard remain deferred until the internal stage is closed.

## Current data sources

- Supabase project: existing LOVA project; do not create a replacement.
- `lova_specializations`: canonical active specialty list.
- `lova_specialty_tools`: catalog of software/services and official destination links. Latest verified inventory: 179 records across all 24 active specialties (6–8 records per specialty).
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

The catalog currently contains 179 records across 24 active specialties. The catalog lists official destinations; it does not mean the external software is embedded inside LOVA. A self-hosted open-source application may require a server and maintenance. Hosted tiers, usage limits, and licensing must be checked before promising unlimited free use.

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
- Run live signup/login and private asset upload/download with a real test account, then verify synchronization between two separate devices.
- Confirm Supabase Auth Site URL, email confirmation templates, and allowed redirect URLs for the GitHub Pages path.
- Enable leaked-password protection in Supabase Auth settings; this is currently reported disabled by the security advisor.
- Review the seven authenticated SECURITY DEFINER RPC warnings individually. The upload/account functions inspected check `auth.uid()` and enforce account ownership/quota, but grants and every function body still require a complete security review.
- Replace the current fixed-email first-owner bootstrap with a one-time secure owner setup and MFA before building the owner UI.
- Test on Android mobile browsers and desktop browsers; syntax and mocked synchronization tests are not runtime UI tests.

## Non-goals in this phase

No redesign of the public homepage, account screen, login form, owner dashboard, or visual identity until the internal contracts are stable.
