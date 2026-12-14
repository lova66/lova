# LOVA Native Software Architecture

## Product direction
LOVA builds and owns its own professional software tools for all 24 specialties. The workspace must not depend on launching, embedding, or remotely streaming third-party desktop programs as its product experience. External programs may be studied only as capability and workflow references; their interfaces, names, assets, or code are not copied without appropriate rights.

## Non-negotiable quality standard
Every specialty and every tool must meet the same acceptance gates defined in `QUALITY_STANDARD_24_SPECIALTIES.md`. A tool is not complete because it has a card, toolbar, mockup, or static image. It must implement its declared workflows, data model, editing operations, persistence, import/export, error handling, responsive interaction, security boundaries, and automated/manual tests.

## Native application architecture
- **Workspace shell:** one project workspace with specialty selector, project context, tool navigation, autosave state, and import/export.
- **Native tool modules:** independent, maintainable modules with explicit contracts, typed/validated project state, commands/operations, undo/redo where appropriate, and versioned document formats.
- **Rendering and geometry:** choose domain-appropriate 2D/3D/rendering engines; do not pretend one generic canvas replaces specialist CAD, DCC, GIS, simulation, medical, or scientific systems.
- **Domain engines:** implement and validate real domain calculations, constraints, units, coordinate systems, materials, layers, timelines, nodes, or datasets as applicable.
- **Project data:** each tool stores editable source data, not only flattened previews. Preview/render outputs are derived artifacts.
- **Persistence:** use the project storage adapter with schema versioning, migration, recovery, and explicit local/cloud status. Never promise capacity or sync that is not available.
- **Security:** validate imported files, isolate execution, enforce user ownership, keep secrets server-side, and audit privileged actions.
- **Responsive UI:** support touch, keyboard, accessible controls, and phone/desktop layouts. Heavy workloads must disclose device requirements.

## Reference parity process
For each specialty, identify the essential professional workflows of the relevant category of established software. Define a capability matrix with input/output formats, precision requirements, algorithms, editing operations, shortcuts, and test fixtures. Implement equivalent workflows in LOVA's own design and interaction model, then compare outputs against trusted reference fixtures. Do not claim exact parity until objective tests support it. Where legal or technical constraints prevent parity, state the limitation and keep the feature unapproved.

## Current implementation truth
The existing workspace contains a limited set of native browser editors and foundational tools. They are a starting codebase, not proof of professional parity across the 24 specialties. Existing third-party runtime catalog/launcher functionality is deprecated and must not be presented as a required product feature. Preserve useful internal editing code only where it passes the quality gates; rebuild inadequate tools rather than relabeling them.

## Specialty specifications
The complete 24-specialty native program blueprints, including modules, editable document models, precision requirements, validation, and file-format strategy, are maintained in `SPECIALTY_PROGRAM_BLUEPRINTS_24.md`. These are specifications only; implementation and test evidence must be tracked separately for each tool.

## Delivery gates
1. Capability specification and workflow map per tool.
2. Domain model, precision/unit rules, and file-format strategy.
3. Functional implementation with editable source state.
4. Unit, integration, regression, import/export, and recovery tests.
5. Touch and desktop usability tests.
6. Performance, security, and data-isolation tests.
7. Documented evidence before marking a tool or specialty ready.

No paid infrastructure, external API, or billable provider may be enabled without explicit authorization. Free-tier limits and compute constraints must be disclosed honestly.


## دراسة البرامج المرجعية للتخصصات الـ24
راجع `docs/REFERENCE_SOFTWARE_RESEARCH_24.md` لدراسة سير العمل والأدوات ونماذج البيانات ومعايير التحقق لكل برنامج مرجعي، وتحويلها إلى تصميمات LOVA أصلية. الدراسة مواصفات مرجعية وليست دليلاً على اكتمال تنفيذ البرامج.
