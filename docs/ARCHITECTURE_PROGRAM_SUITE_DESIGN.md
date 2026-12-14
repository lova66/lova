# LOVA Architecture Suite — Product & Interface Design

> Design contract for the complete native architecture tool family. These are LOVA-built programs, not links, embeds, wrappers, or claims of compatibility with commercial applications. The professional names below describe established disciplines and workflows; each implementation must be independently engineered and verified.

## 1. Suite architecture

The Architecture specialty opens a dedicated **Architecture Suite** launcher. It is not a single editor with a dropdown of modes. Every tile opens a separate program with its own workspace, domain model, toolset, inspector, file schema, undo history, and import/export rules. Programs may exchange explicitly mapped project data through the shared project navigator.

### Shared visual language

- Brand tokens: olive `#687747`, orange `#E98235`, warm beige `#F3EBDD`, deep ink `#30352B`, white work surfaces.
- Professional, quiet interface: neutral work canvas; olive for structure and active tools; orange reserved for primary actions, warnings, and active handles. Avoid decorative gradients, random icons, excessive cards, and dense ungrouped controls.
- Desktop frame: top application bar; left vertical tool rail and expandable tool options; central canvas/viewport; right contextual Properties / Materials / Constraints inspector; bottom status, object tree, layers, console, or schedules as appropriate.
- Mobile frame: compact top bar; viewport-first layout; tool rail becomes a labelled bottom dock; properties and project tree open as bottom sheets; touch targets at least 44 px; no hover-only actions.
- Consistent selection language: olive outline for selected objects, orange grips for active handles, muted dashed guides for snapping, clear locked/hidden states.
- Every panel has a clear heading, logical grouping, empty state, validation state, and accessible labels. Tooltips explain purpose and units.
- Use real domain icons consistently. Do not use emoji as production tool icons.

### Shared application chrome

1. **Top bar:** program name, project/file name, save state, undo, redo, import, export, help, and overflow.
2. **Project navigator:** project files, levels/sheets/scenes, references, linked program outputs, and version history.
3. **Tool rail:** selection, creation, modification, annotation, measurement, and view tools relevant to the specific program.
4. **Viewport:** a measured, navigable work surface with scale, axes, snapping, guides, selection feedback, and context menus.
5. **Inspector:** properties for the selected entity only; fields are type-aware and validated.
6. **Bottom workspace panel:** layers, object tree, warnings, quantity schedule, console, or render queue depending on program.
7. **Status strip:** units, scale, cursor coordinates, active level, selection count, and save/sync status.

## 2. Independent programs

### A. LOVA Architecture Studio — Building design & BIM authoring
**Purpose:** coordinate the building model and its architectural drawings.

**Workspace:** project/level navigator; plan, elevation, section, and 3D view tabs; building object tree; contextual properties inspector; warnings and schedules panel.

**Tool groups**
- Project setup: units, project north, levels, grids, view templates.
- Building elements: walls, doors, windows, columns, beams, slabs, roofs, stairs, railings, rooms, ceilings.
- Relationships: host wall, level association, opening association, room boundary, constraints.
- Documentation: dimensions, tags, room labels, section markers, elevation markers, detail callouts.
- Coordination: object visibility, category filters, view range, schedules, model validation.

**Native model:** levels, grids, building elements, host relationships, view definitions, dimensions, materials, and schedules.

**Design rule:** plan/elevation/section/3D views must reference the same source model. Never imply full BIM, parametric wall joins, IFC, or construction compliance until implemented and tested.

### B. LOVA Drafting Studio — Manual architectural drafting
**Purpose:** a precise digital drafting table for freehand and instrument-based drawing.

**Workspace:** sheet/canvas with configurable paper size; left instrument rail; top scale and drawing settings; right pen/line properties; bottom layer and sheet controls.

**Tool groups**
- Instruments: pencil, technical pen, marker, eraser, straightedge, parallel ruler, set square, protractor, compass, divider, circle and curve templates.
- Drawing: freehand stroke, line, polyline, arc, circle, ellipse, rectangle, hatch, construction line.
- Drafting aids: snap, orthogonal mode, angle lock, parallel/perpendicular guides, grid, scale ruler.
- Annotation: lettering, leaders, dimensions, symbols, title block.
- Sheet output: paper formats, margins, line weights, print preview, PDF/SVG export.

**Native model:** strokes and geometric primitives with instrument settings, layers, units, scale, and sheet metadata.

**Visual signature:** drafting-board canvas with subtle paper tone, fine grid, precise rulers, and restrained tool palettes—not a generic paint app.

### C. LOVA CAD Studio — 2D technical CAD
**Purpose:** coordinate-based technical drawing with exact geometry and reusable components.

**Workspace:** command/search bar, drawing canvas, layer manager, properties inspector, command history, coordinate/status bar.

**Tool groups**
- Draw: line, polyline, circle, arc, ellipse, rectangle, spline, hatch, point.
- Modify: move, copy, rotate, mirror, scale, trim, extend, offset, fillet, chamfer, array, stretch, explode, join.
- Precision: absolute/relative coordinates, polar tracking, object snaps, ortho, construction axes, constraints, dynamic input.
- Annotation: linear/aligned/angular/radius dimensions, leaders, text styles, blocks, attributes.
- Sheet: model space, layouts, viewports, line types, line weights, plotting presets.

**Native model:** units-aware geometric entities, layers, blocks, constraints, dimension styles, layouts, and plot settings.

**Acceptance:** exact coordinate entry and deterministic geometry tests before presenting the program as precision CAD. Do not market the first SVG-based stage as a full CAD kernel.

### D. LOVA Model Making Studio — Physical model & maquette planning
**Purpose:** design physical architectural models, cut sheets, assembly plans, and scale studies.

**Workspace:** model overview, part list, material/thickness library, 2D cutting sheet, exploded assembly view, scale inspector.

**Tool groups**
- Scale setup: model scale, real-world dimensions, unit conversion.
- Parts: base, wall panels, floors, roofs, terrain plates, openings, custom profiles.
- Fabrication: cut lines, fold lines, tabs, joints, kerf allowance, material thickness compensation.
- Materials: card, foam board, wood, acrylic, sheet stock, texture and colour swatches.
- Assembly: part numbering, exploded view, assembly sequence, material takeoff.
- Output: dimensioned sheets, part labels, SVG/DXF only after format validation, PDF assembly guide.

**Native model:** physical parts, material stock, thickness, joints, scale, cut/fold paths, and assembly graph.

**Visual signature:** workshop-style light canvas, clean part numbering, material swatches, and a dedicated cutting-sheet view.

### E. LOVA 3D Modeling Studio — Architectural geometry
**Purpose:** construct and edit three-dimensional building and site geometry.

**Workspace:** 3D viewport with perspective/orthographic cameras; object hierarchy; transform gizmo; geometry/material inspector; view cube and navigation controls.

**Tool groups**
- Primitives: box, plane, cylinder, sphere, cone, custom profile.
- Geometry: extrude, inset, bevel, loop cut, bridge, face/edge/vertex selection, mesh edit.
- Architectural forms: wall mass, floor plate, roof form, stair mass, opening cutter, terrain mass.
- Transform: move, rotate, scale, pivot, align, duplicate, mirror.
- Scene: collections, visibility, camera, clipping, orthographic/perspective, section box.
- Interchange: GLB import/export only after round-trip validation; retain editable native geometry.

**Native model:** scene graph, meshes, transforms, object metadata, materials, cameras, and modifiers/features.

**Acceptance:** stable camera navigation, real mesh editing, reliable selection, and tested serialization. A decorative 3D preview is not a modeling program.

### F. LOVA BIM Studio — Building information management
**Purpose:** manage information-rich building components and coordinated project data.

**Workspace:** model view, element tree, type catalogue, property sets, level navigator, schedules, issue panel.

**Tool groups**
- Components: wall, door, window, slab, column, beam, roof, stair, railing, room, space.
- Information: type/instance properties, classifications, material layers, fire/acoustic/thermal fields where defined.
- Relationships: host, containment, adjacency, room boundary, level, system membership.
- Data: schedules, quantities, element IDs, parameters, filters, property-set editor.
- Coordination: model checks, missing-property checks, duplicate IDs, unresolved hosts, issue tracking.

**Native model:** typed components, parameter definitions, relationships, classification, schedules, and validation findings.

**Acceptance:** schema-driven components and relationship validation first. IFC import/export and multi-discipline federation remain unavailable until interoperability tests pass. No false claim of Revit parity.

### G. LOVA Rendering Studio — Architectural visualization
**Purpose:** prepare and render architectural scenes from LOVA's own 3D model.

**Workspace:** large image/viewport preview; scene and camera list; material browser; lighting/environment controls; render settings and output queue.

**Tool groups**
- Camera: perspective, orthographic, focal length, framing, exposure.
- Lighting: sun direction, time of day, sky, ambient light, area/point lights.
- Materials: base colour, roughness, metallic, opacity, texture maps, UV scale.
- Environment: sky, ground, vegetation proxies, background, atmospheric settings.
- Output: resolution, aspect ratio, quality preset, preview/final queue, image export.

**Native model:** render scene references, cameras, lights, material instances, environment, and render profiles.

**Acceptance:** output must be generated from the actual LOVA scene. Label real-time preview versus final rendering accurately; never imply photorealistic path tracing if unavailable.

### H. LOVA Architectural Presentation Studio — Boards & post-production
**Purpose:** assemble drawings, rendered views, diagrams, and text into professional presentation sheets.

**Workspace:** multi-page artboard; layout guides; asset tray; layer stack; typography and colour inspector; export preflight.

**Tool groups**
- Layout: page sizes, grids, columns, margins, alignment, guides.
- Assets: linked plans, elevations, sections, renders, images, diagrams, legends.
- Graphics: vector shapes, masks, fills, line styles, callouts, north arrows, scale bars.
- Typography: text styles, hierarchy, paragraph spacing, labels, captions.
- Output: PDF, SVG, PNG; font and image resolution checks.

**Native model:** pages, placed assets, vector objects, text styles, guides, and export profiles.

**Visual signature:** editorial layout system with disciplined typography and spacing, not a random collage builder.

### I. LOVA Site & Landscape Studio — Site planning
**Purpose:** plan the architectural plot, access, landscape, and outdoor elements.

**Workspace:** scaled site plan; terrain/contour layers; planting palette; hardscape/material panel; area and schedule panel.

**Tool groups**
- Site: boundary, setbacks, access, paths, parking, service zones.
- Terrain: spot levels, contours, slope arrows, grading zones.
- Landscape: trees, shrubs, ground cover, planting beds, spacing.
- Hardscape: paving, steps, retaining walls, decks, water features, site furniture.
- Irrigation/lighting: zones, routes, fixture placement, preliminary schedules.
- Quantities: areas, lengths, plant counts, surface takeoff.

**Native model:** site boundary, terrain points, zones, landscape objects, hardscape, irrigation, and quantities.

**Acceptance:** terrain interpolation and grading outputs must expose assumptions and accuracy limits.

### J. LOVA Environmental Analysis Studio — Climate & passive design
**Purpose:** assess environmental design factors using explicit project inputs.

**Workspace:** building orientation view, sun-path diagram, wind/solar inputs, room-by-room result panels, scenario comparison.

**Tool groups**
- Context: north, location coordinates, date/time, surrounding obstructions (user-provided).
- Sun: sun path, shadow study, façade exposure, daylight opening ratios.
- Climate: user-entered temperature/wind/rain datasets, seasonal comparison.
- Passive design: orientation scenarios, shading devices, ventilation paths, envelope assumptions.
- Reports: assumptions, input provenance, comparative charts, limitations.

**Native model:** site context, climate datasets, scenario assumptions, analysis runs, and result provenance.

**Acceptance:** every result shows formula, units, input source, and assumptions. No fabricated weather data or certified energy-compliance claims.

### K. LOVA Quantity & Documentation Studio — Schedules and technical sets
**Purpose:** turn coordinated project geometry into auditable quantities and drawing documentation.

**Workspace:** sheet index; drawing register; quantity tables; classification/filter panel; revision and issue log.

**Tool groups**
- Quantities: wall lengths/areas, room areas, slab areas, opening counts, component counts, material takeoff.
- Schedules: doors, windows, rooms, finishes, materials, components.
- Documentation: sheet numbering, title blocks, legends, notes, detail references.
- Revisions: revision clouds, issue dates, drawing status, change log.
- Validation: missing labels, duplicate marks, unassigned levels, incomplete schedule fields.
- Output: CSV, PDF, SVG; consistent units and visible calculation basis.

**Native model:** schedules, quantity formulas, sheet records, revisions, issue metadata, and source-element references.

**Acceptance:** quantities must trace back to source elements and clearly distinguish measured values from estimates.

## 3. Program-to-program handoff

The suite shares one project identity but never silently merges unrelated files. Each program owns a typed native document and can publish a versioned output to the project navigator.

| Source program | Handoff | Receiving program |
|---|---|---|
| Drafting Studio | scaled sketch / reference underlay | CAD Studio |
| CAD Studio | plans, profiles, dimensions | Architecture Studio |
| Architecture Studio | levels, elements, room/host relationships | BIM Studio |
| BIM Studio | validated building component model | 3D Modeling Studio |
| 3D Modeling Studio | scene geometry, cameras, materials | Rendering Studio |
| Rendering Studio | rendered images and camera metadata | Architectural Presentation Studio |
| Site & Landscape Studio | site objects, terrain, planting schedule | Architecture Studio / Presentation |
| Environmental Analysis Studio | analysis diagrams and scenario report | Architecture Studio / Presentation |
| Architecture + BIM | element schedules and quantities | Quantity & Documentation Studio |
| Model Making Studio | scaled cut sheets and assembly guide | Presentation Studio |

All handoffs require explicit user action, source version, units, and a visible conversion report. Original source documents remain intact.

## 4. Suite launcher design

The Architecture Suite landing page uses a compact professional grid with three groups:

1. **Design & Drafting:** Drafting Studio, CAD Studio, Architecture Studio.
2. **Model & Build:** Model Making Studio, 3D Modeling Studio, BIM Studio.
3. **Visualize & Deliver:** Rendering Studio, Architectural Presentation Studio, Site & Landscape Studio, Environmental Analysis Studio, Quantity & Documentation Studio.

Each program card contains: official program name, one-sentence purpose, concise tool-group preview, readiness state, and a single **Open workspace** action. Readiness labels are honest: **Design specified**, **In development**, **Partially ready**, **Ready after verification**. A design specification must never be shown as a working program.

## 5. Implementation order and release gates

1. Finalize the Architecture Suite launcher and shared professional chrome.
2. Complete Architecture Studio core: linked plan/elevation/section views, openings, object relationships, stable undo/redo, and a genuinely editable 3D model path.
3. Build CAD Studio as a separate exact-geometry program with its own engine and tests.
4. Build Drafting Studio as a separate instrument-based program.
5. Build 3D Modeling Studio with real editable geometry and camera navigation.
6. Build BIM Studio on a versioned schema and validated element relationships.
7. Build Rendering Studio from actual scene data.
8. Build Architectural Presentation Studio.
9. Build Site & Landscape Studio.
10. Build Environmental Analysis Studio.
11. Build Quantity & Documentation Studio.
12. Build Model Making Studio and validate cutting/assembly exports.

A program may be called **ready** only after:
- independent module and document schema exist;
- all visible tools have implemented behavior;
- import/export round trips preserve editable data;
- unit and domain tests pass;
- desktop and mobile interaction checks pass;
- empty, error, and recovery states are designed;
- the limitations are documented.

## 6. Non-negotiable quality rules

- No fake buttons, decorative tools, dead menus, or unimplemented controls.
- No single editor disguised as several programs by changing a title or dropdown.
- No external application links or embedded external editors as the user-facing workspace.
- No invented compatibility, file format support, solver, rendering quality, BIM, structural, or regulatory capability.
- Use explicit metric/imperial units and preserve precision.
- Use contextual properties; never show irrelevant fields for the selected object.
- Preserve editable native source data; exports are deliverables, not substitutes for source files.
- Keep the interface consistent across programs while giving each discipline its own appropriate viewport and interaction model.
- Maintain responsive layouts for Android, iPhone, tablets, laptops, and desktop.
