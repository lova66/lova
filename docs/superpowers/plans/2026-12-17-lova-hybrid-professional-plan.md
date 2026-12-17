# LOVA Hybrid Professional — Implementation Plan

**Branch:** `feature/hybrid-professional-olive`  
**Base:** `main` at `ea8705a987b890ee011e84d93e908af33e409a7a`  
**Execution rule:** work only on this branch. Do not merge or deploy without a new explicit approval.

## Task 1 — Shared visual foundation
- Add regression tests asserting the shared stylesheet is loaded by the six main product surfaces and that its tokens define the approved Olive palette and common focus/touch behavior.
- Add `design-system.css` with tokens and conservative shared primitives; avoid overriding existing component-specific layout.
- Link it after page-specific styles on home, specialties, projects, workspace, account, and owner pages.
- Expected: focused visual-foundation tests pass; existing page contract tests remain green.

## Task 2 — Home, specialty directory, and project library
- Inspect complete HTML/CSS/JS for these pages before editing.
- Add tests for key navigation, 24-specialty rendering contract, project actions, and responsive card behavior before changing markup/styles.
- Refine page hierarchy, card rhythm, photo treatment, filters and empty/loading states while retaining all existing IDs and event handlers.
- Expected: existing project, backup, catalog, and specialty tests pass.

## Task 3 — Professional workspace
- Preserve the existing editor state, project snapshot, IndexedDB save path, import/export functions, undo/redo, activity log, specialty switching, and export format profiles.
- Add tests first for accessible panel toggles, keyboard operation, and responsive panel states.
- Improve ribbon grouping and add mobile panel toggles/drawers without removing desktop three-zone layout.
- Validate DXF/SVG/PNG/JSON exports and project recovery hooks.
- Expected: workspace layout/contract, editor-core, bridge, and specialty-engine tests pass.

## Task 4 — Account settings and owner console
- Preserve Supabase auth, account preferences, cloud sync, Box/Dropbox OAuth status/connect actions, and all current owner membership checks.
- Add tests first for section navigation and mobile layout; verify owner navigation remains separate and protected.
- Apply shared components and improve spacing, hierarchy, and table overflow.
- Expected: account settings, owner dashboard/access, storage/OAuth contract tests pass.

## Task 5 — Quality and handoff
- Run all repository Node tests with `node --test tests/*.test.mjs` plus syntax validation for changed JS modules.
- Run a complete diff review against the recorded base commit.
- Check no changes to migrations, secrets, auth/storage behavior, user data handling, or production workflow triggers.
- Provide the exact changed-file list, Actions run URLs, test counts/results, known gaps, and screenshots/browser checks if available.
- Open/maintain a draft PR for review. Do not merge or publish.

## Verification constraints
- The existing `.github/workflows/deploy-pages.yml` deploys Pages only from `main`; leave its deployment trigger unchanged.
- Add a separate pull-request validation workflow with no deployment permissions or deploy steps.
- GitHub Actions is the available remote test runner. If the branch workflow cannot run, report that limitation and do not claim tests passed.


## Baseline test-suite note
The repository-wide glob `node --test tests/*.test.mjs` includes two legacy studio-preview tests that reference the intentionally removed `studio-preview.html`. The pull-request workflow therefore mirrors the explicit supported regression commands from the existing Pages workflow and adds the new design-system test, rather than running the stale glob. The two legacy tests remain untouched.

The PR validation workflow now mirrors the exact 42 test invocations from the current Pages validation workflow, plus the new shared-design-system contract test; this avoids the two obsolete preview tests and preserves the repository's supported test matrix.

Task 2 RED: added `tests/primary-pages.test.mjs` first. It specifies the approved homepage promise, specialty search/count, project search/source filter, removal of stale ImageKit messaging, and accessible horizontally scrollable mobile navigation. Implementation follows only after the failing run is confirmed.

## Execution status — 2026-12-17

- [x] Task 1 — shared Olive design foundation loaded after page-specific styles on all six primary surfaces.
- [x] Task 2 — homepage promise, specialty search/count, project search/source filter, and visible mobile navigation.
- [x] Task 3 — light Olive workspace finish, accessible mobile panel controls, keyboard Escape close; existing save/export/editor contracts preserved.
- [x] Task 4 — responsive Pro account section navigation; public account header no longer exposes the owner route; owner console access logic left intact.
- [x] Offline shell — cache version advanced to v12 and now precaches specialties/projects plus all new page styles.
- [x] Task 5 — final regression and structure checks passed on the latest implementation commit.

### Verified checks
- PR validation: 600 tests passed, 0 failed; JavaScript syntax validation passed.
- Unified workspace validation: success.
- Offline shell tests: success.
- Owner dashboard PR validation: success.
- Specialty/architecture engine tests: success.
- Scheduled repository integrity scan: success.
- Latest PR validation run: https://github.com/lova66/lova/actions/runs/50035578702

### Diff review and deployment gate
- 21 files changed; branch is 39 commits ahead of main and 0 commits behind.
- No database migrations, Edge Function secrets, OAuth handlers, account authentication logic, project data, or storage-provider integration code were changed.
- No production Pages deployment was run. The PR validation workflow has no deploy step; the existing production Pages workflow remains unchanged.
- Browser screenshots/manual device rendering have not been captured in this execution environment, so pixel-level visual acceptance remains a review item.
- PR remains draft and unmerged. Merge and production deployment require a separate explicit owner approval after visual review.
