# LOVA Hybrid Professional — Design Specification

**Status:** Approved by the project owner on 2026-12-17  
**Target branch:** `feature/hybrid-professional-olive`  
**Base:** `main` at `ea8705a987b890ee011e84d93e908af33e409a7a`

## Intent

Elevate LOVA into a coherent professional work platform by combining the structured navigation and project management of an enterprise workspace with the focused three-zone editing layout of a professional studio. The approved visual identity remains olive, beige, and orange. The system serves the existing 24 specialties and must remain usable on mobile and desktop.

## Goals

- Establish one consistent visual language across home, specialties, projects, workspace, account settings, and owner console.
- Preserve all current application behavior, project data, authentication, local IndexedDB storage, cloud sync, OAuth integrations, and owner authorization.
- Make the workspace's left tools/explorer, central work surface, and right inspector feel like one professional application.
- Improve mobile behavior through collapsible/drawer panels and horizontally grouped toolbars without removing editing capabilities.
- Keep specialty-specific tools and labels contextual; do not imply that a named commercial application is integrated unless its engine is actually connected and verified.
- Keep accessible RTL Arabic layout, keyboard focus, readable contrast, and responsive behavior.

## Non-goals and anti-goals

- No database or schema changes.
- No changes to authentication, Supabase policies, Vault, Box/Dropbox OAuth, storage retention, or account entitlements.
- No deletion or migration of existing user projects or files.
- No paid services, paid APIs, or new mandatory third-party runtime dependencies.
- No replacement of the current application with a static mockup.
- No fake buttons, fake integrations, unsupported native-format claims, or blanket 3D styling.
- No direct commits to `main`, and no merge or production deployment without a separate explicit decision after review.

## Approved approach

1. **Shared design-system layer over existing page styles (selected).** Add shared design tokens and reusable surface primitives while retaining each page's existing CSS and behavior. This is the least risky route for a multi-page app with working features.
2. **Independent redesign of every page.** Rejected because it duplicates tokens and increases drift and regression risk.
3. **Full framework rewrite.** Rejected because it would put existing storage, auth, editor, and owner behavior at unnecessary risk and conflicts with the zero-cost/static deployment constraints.

## Visual and interaction rules

- Palette: olive primary, warm beige/ivory surfaces, restrained orange accents, dark readable text, quiet borders.
- Home: concise introduction and clear paths into specialties, projects, and project creation; not a wall of tools.
- Specialty directory: 24 consistent photo-led cards, with each specialty opening its own contextual workspace configuration.
- Projects: professional library with clear status, recent activity, open, import/export, and deletion actions; existing behavior and confirmation safeguards remain.
- Workspace: top command ribbon; left specialty tools and project explorer; central canvas/work surface; right inspector/layers/properties; bottom status/measurement area. Toolbar groups remain horizontal. Mobile uses accessible collapsible panels and scrollable tool groups.
- Account: sectioned Pro-style navigation while preserving all current auth and storage controls.
- Owner: visually consistent but independent owner-only console; preserve current server-side access checks and never expose owner data to regular users.
- Components must have visible focus, sufficient touch targets, responsive layouts, and RTL-safe spacing.

## Implementation decisions left to the builder

- Keep current vanilla HTML/CSS/JS and existing build/deploy approach.
- Add a shared stylesheet only where it can be loaded after page-specific styles without overriding functional states.
- Add regression tests before each behavioral or structural change.
- Use a separate pull-request validation workflow; the existing Pages deployment workflow remains restricted to `main`.
- Treat unavailable visual/browser checks as unverified and report them rather than claiming success.
