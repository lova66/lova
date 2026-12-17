# LOVA Desktop + Local AI Architecture Preparation

Status: preparation/design only. This document does not change the production website, database schema, authentication, subscription rules, or deployed application.

## Product decision

- Keep the existing LOVA website and its fixed public URL.
- Build a separate installable desktop application, initially targeting Windows unless the owner chooses another first target.
- Keep the 24-specialty workspace and olive/beige/orange identity.
- Project content and assets are stored on the user's own computer; cloud storage is not required for normal project work.
- Keep Supabase for account identity, subscription state, signed license issuance/validation, and owner administration only. Do not store project payloads there.
- A local AI model is the default AI path so users do not incur per-request API fees.

## Repository audit (read-only inspection)

- The repository currently has a static multi-page HTML/CSS/JavaScript frontend; root `package.json` and `src-tauri/` were not found during this inspection.
- The current web app already uses IndexedDB for local projects/assets, with localStorage as a compatibility fallback, and registers a service worker for offline app-shell caching.
- Browser storage is not equivalent to unrestricted native disk storage: it remains subject to browser/origin storage behavior and quota/eviction constraints.
- The workspace still contains cloud-project integration references and legacy ImageKit labels. The media client currently blocks new cloud uploads and refuses deletion of legacy media, while cloud-project code/tests still contain ImageKit assumptions. This mismatch must be resolved carefully; legacy user data must not be deleted or made inaccessible.
- The existing website must remain available during desktop development. No production deployment or database migration is part of this preparation.

## Proposed desktop shell

Use Tauri 2 as the desktop wrapper around the existing static frontend. Tauri supports static HTML/CSS/JS frontends and exposes native capabilities through a Rust backend. This avoids rewriting the entire interface just to make a desktop app.

Official references:
- Tauri overview: https://v2.tauri.app/start/
- Static frontend configuration: https://v2.tauri.app/start/frontend/
- Windows prerequisites: https://v2.tauri.app/start/prerequisites/
- Filesystem plugin and permission scopes: https://v2.tauri.app/plugin/file-system/

Proposed native project layout:
- App-managed data directory for settings, indexes, logs, local AI state, and recovery metadata.
- User-selected LOVA workspace directory for project folders and large assets.
- Each project stored as a folder with a versioned manifest, project data, assets, and recovery snapshots.
- Portable `.lova` export/import package for moving a project between devices.
- SQLite may be used for a local project index and metadata; project assets remain ordinary files. This is local-only and does not require a cloud database.

Migration rule:
1. Detect existing browser IndexedDB projects.
2. Export/copy them into the desktop project store.
3. Verify counts, IDs, file sizes, and checksums.
4. Keep the original browser data untouched until the user confirms the migrated projects open correctly.
5. Never silently delete or overwrite a project during migration.

## Local AI preparation

Candidate runtime: Ollama, installed locally on the user's computer.
Candidate initial model for evaluation: Qwen3.5 4B quantized. The official Ollama library currently lists a 4B model around 3.3–4.0 GB and marks it as tool-capable; its listed model license is Apache 2.0. This is a candidate, not yet a proven best model for all 24 specialties.

Official references:
- Ollama quickstart: https://docs.ollama.com/quickstart
- Ollama API and tool calling: https://docs.ollama.com/api
- Qwen3.5 4B model listing: https://ollama.com/library/qwen3.5:4b
- Qwen3.5 license information: https://github.com/go-ai/Qwen3.5

First-run flow:
1. Detect operating system, RAM, available disk, and CPU/GPU capability.
2. Detect whether Ollama is installed and running.
3. If missing, offer a clear installer/setup step; do not silently install software.
4. Recommend a model size based on hardware; download the selected model only after user consent.
5. Verify the model with Arabic instruction-following and structured tool-call tests.
6. Cache the selected model locally. Once downloaded, basic AI operation can work offline.

Do not promise that every laptop can run the same model at the same speed. Benchmark a small, medium, and capable device before selecting default model tiers. The model is free to run locally, but consumes disk, memory, CPU/GPU, battery, and electricity.

## Safe command execution design

The model must never receive unrestricted shell, filesystem, or operating-system access.

Flow:
1. AI converts the user's request into a typed JSON action.
2. A strict schema validates the action and its parameters.
3. LOVA's trusted command registry checks permissions, project ownership, file scope, and subscription entitlement.
4. Low-risk reversible actions may run automatically.
5. Destructive, external, system-level, overwrite, dependency-install, or high-impact actions require explicit confirmation.
6. Before edits, create a recovery snapshot.
7. Run the relevant specialty checks/tests.
8. Keep the change only if validation passes; otherwise restore the snapshot.
9. Record the action, changed files, validation results, and rollback status in a local audit log.

The model proposes actions; the LOVA application executes only approved registered commands.

## Error diagnosis and repair

- Capture structured application errors and project-specific diagnostics.
- Ask the AI to identify the likely cause and produce a minimal patch.
- Show a preview of changed items.
- Snapshot first, apply the patch in a sandboxed project scope, and run tests.
- Auto-accept only low-risk changes that pass tests and fit the user's permissions.
- Require confirmation for high-impact edits.
- Roll back automatically when validation fails.
- For medical, structural, electrical-safety, and other high-stakes domains, the AI may flag and explain issues but cannot certify safety or replace qualified human review.

## Subscription and offline licensing

- Supabase remains the authority for subscription status and license signing.
- The desktop app stores a signed license token locally.
- Follow the agreed 48-hour offline verification window; define exact boundary behavior and clock-tampering defenses during implementation.
- On expiry/dormancy, preserve local projects and allow viewing/export according to the agreed policy; lock paid tools and paid AI capabilities.
- Do not rely only on the device clock. Use signed server timestamps, monotonic-time checks where available, and server-side validation on reconnection.
- No database schema change until a separate reviewed proposal is approved.

## Build and rollout phases

1. **Compatibility audit:** identify every browser-only API, cloud upload path, ImageKit reference, and storage assumption.
2. **Desktop shell proof:** wrap the existing frontend in Tauri without changing the public website.
3. **Native storage adapter:** implement project folders, asset I/O, autosave, version snapshots, import/export, and recovery.
4. **Migration utility:** migrate existing local browser projects without data loss.
5. **Ollama connector:** detect runtime, model, health, and hardware; provide first-run model setup.
6. **AI command registry:** implement typed, permission-checked tools for one pilot specialty first.
7. **Repair pipeline:** snapshot, patch preview, tests, rollback, and audit log.
8. **License client:** implement signed offline license and dormant mode after the policy is finalized.
9. **Windows CI installer:** build and sign/package the desktop installer through GitHub Actions where possible; signing requirements and costs must be checked before release.
10. **Pilot testing:** test on low-, mid-, and high-spec computers before enabling all specialties.

## Major changes requiring an explanation before implementation

- Adding Tauri/Rust desktop infrastructure and a desktop build pipeline.
- Moving project storage from browser IndexedDB to native folders/files.
- Introducing a local SQLite index if needed.
- Migrating old cloud/ImageKit project references while preserving access.
- Introducing Ollama and downloading multi-gigabyte local models.
- Changing subscription/license enforcement for desktop/offline use.

No production files, database schema, secrets, or live deployment were changed as part of this preparation.
