# LOVA Unified Workspace — implementation contract

This shared frame is the approved interface standard for all 24 specialties. The frame remains stable; only the domain tool groups, viewport, libraries, inspector fields, and bottom-panel content change.

## Layout and anti-clutter rules
- Fixed top brand/header row with project identity and save state.
- A shared command bar for common actions such as undo/redo and workspace-level status.
- A compact specialty/mode switcher; do not scatter mode-specific controls across the page.
- Left project/tool navigation uses clearly named, collapsible groups. Keep related actions together and avoid long ungrouped button lists.
- Central viewport receives the largest available area. Do not let tool palettes or inspectors consume its working space.
- Context-sensitive properties belong in a dedicated inspector area; show only properties relevant to the selected object or active tool.
- Bottom panels are collapsible and reserved for layers, object tree, history, measurements, calculations, timelines, or diagnostics as appropriate.
- Use spare horizontal space for organized tool groups and useful inspectors, not decorative whitespace or duplicate controls.
- Mobile layout converts side panels into compact, touch-friendly collapsible sections; preserve a clear viewport and avoid horizontal page overflow.
- Keep olive, beige, and orange as the visual system. Maintain Arabic-first RTL layout and accessible labels.
- A control must be connected to a real action before it is presented as an active tool. Do not add placeholder or dummy controls.

## Implementation status
The common command bar and ordered, responsive frame are now integrated into `workspace.html` and `workspace.css`. Specialty-specific editors continue to use their existing domain engines and contracts; this frame does not imply that every specialty tool is complete.


## The 24 native programs

### 01. LOVA Architecture Studio — Architecture
**Workspace:** plan/section/elevation tabs with linked 3D BIM viewport; level and grid navigator; building-element tree; properties inspector.
**Tools:** grids, levels, walls, doors, windows, columns, beams, slabs, roofs, stairs, rooms, dimensions, annotations, sections, elevations, schedules, materials, clash review.
**Domain model:** parametric building elements with constraints, levels, host relationships, quantities, and view references.
**Engine gates:** geometric constraints, room/area calculations, linked-view consistency, valid openings/hosts. IFC/DXF only after interoperability tests.

### 02. LOVA Interior Studio — Interior Design
**Workspace:** measured floor plan + 3D room view; room/material browser; furniture catalog; finish schedule and lighting inspector.
**Tools:** room boundaries, walls, openings, floor/ceiling, skirting, furniture placement and resizing, rug/carpet boundary and pattern editor, fabric/material editor, PBR parameters, lighting, camera, circulation clearance, area and finish takeoff.
**Domain model:** rooms, surfaces, furniture assemblies, material instances, rug geometry/pattern parameters, lights and camera presets.
**Engine gates:** metric scale, collision/clearance checks, area totals, pattern repeat and material mapping.

### 03. LOVA Civil & Structures — Civil/Structural
**Workspace:** grid/level modeler, structural 3D viewport, load-case manager, analysis results and member schedule.
**Tools:** nodes, beams, columns, slabs, walls, supports, releases, sections, materials, load cases/combinations, mesh controls, reactions, displacement and force diagrams, concrete/steel quantity schedules.
**Domain model:** structural graph, member sections, material properties, boundary conditions, loads and combinations.
**Engine gates:** solver verification against analytical cases, equilibrium checks, unit tests and code-specific validation. Never label preliminary analysis as certified design.

### 04. LOVA Graphic Studio — Graphic Design
**Workspace:** multi-artboard infinite canvas, layers panel, vector/raster tool rail, typography and color inspector.
**Tools:** selection, pen/Bezier nodes, shapes, text, image placement, masks, clipping, grouping, alignment, guides, grids, blend/opacity, non-destructive adjustments, artboards, export presets.
**Domain model:** vector paths, raster assets, text runs, masks, groups, effects and artboards.
**Engine gates:** editable source retention, correct bounds, font handling and raster export DPI.

### 05. LOVA Brand Foundry — Brand Identity
**Workspace:** logo construction board, identity system navigator, variants preview, brand-guideline page builder.
**Tools:** Bézier logo construction, boolean paths, construction grids, safe-area guides, responsive variants, mono/reverse versions, palette tokens, type scale, contrast checks, stationery/mockup layouts, guideline export.
**Domain model:** logo geometry, variants, design tokens, typography rules, usage constraints and brand pages.
**Engine gates:** ratio preservation, clear-space checks, small-size legibility and vector exports.

### 06. LOVA Code Forge — Software Development
**Workspace:** file explorer, multi-tab code editor, preview/browser, terminal/output, tests and diagnostics panels.
**Tools:** syntax-aware editing, search/replace, symbols, formatter, package manifest, dependency audit, isolated preview/runtime, test runner, logs, Git diff/history and project ZIP.
**Domain model:** files, directories, dependencies, tasks, test results and runtime configuration.
**Engine gates:** sandbox/resource boundaries, reproducible tests, no server-side arbitrary execution without isolation.

### 07. LOVA AgroLab — Agriculture
**Workspace:** farm map and field layers, crop calendar, soil/sample records, irrigation planner and operations dashboard.
**Tools:** field boundaries, plots, soil tests, crop rotation, planting/harvest calendar, irrigation estimates, seed/fertilizer calculators, pest observation log, equipment/inventory, cost and yield analysis.
**Domain model:** farm, geospatial plots, crop cycles, soil samples, operations, inventory and observations.
**Engine gates:** explicit units, regional assumptions and cited agronomic formulas; no unsupported chemical prescriptions.

### 08. LOVA Clinical Research & Learning Studio — Health Sciences
**Workspace:** study builder, de-identified cohort table, survey designer, variable dictionary, descriptive analytics and audit panel.
**Tools:** research protocol, forms, validation rules, cohort/timepoint tables, de-identification helpers, lab-value import, descriptive charts, consent-document templates, access/audit log.
**Domain model:** study, participants with pseudonymous IDs, variables, observations, forms, consent metadata and provenance.
**Engine gates:** privacy by default; educational/research scope only, no diagnosis or treatment recommendations.

### 09. LOVA Science Lab — Natural Sciences
**Workspace:** lab notebook, equation/unit panel, experiment data grid, chart/fit view and uncertainty report.
**Tools:** hypotheses, procedure log, SI unit conversion, dimensional checks, chemistry molarity/dilution/stoichiometry, physics models, curve fitting, uncertainty propagation, calibration and source records.
**Domain model:** experiment, variables, measurements, units, equations, calibration and analysis.
**Engine gates:** significant figures, dimensional consistency, benchmark datasets and uncertainty tests.

### 10. LOVA Mechanical Design — Mechanical Engineering
**Workspace:** parametric sketch/part editor, assembly tree, 3D viewport, feature history and drawing sheet.
**Tools:** constrained sketches, dimensions, extrude, revolve, pattern, fillet, chamfer, shell, holes, assemblies, joints, interference, material properties, BOM and manufacturing drawings.
**Domain model:** feature graph, sketches, constraints, bodies, assemblies, joints and materials.
**Engine gates:** robust geometry kernel and reference-model tests before claiming STEP/IGES or simulation support.

### 11. LOVA Circuit & Electrical Studio — Electrical/Electronics
**Workspace:** schematic sheet, component browser, net inspector, PCB stackup/route view and ERC/DRC results.
**Tools:** symbols, wires, labels, power nets, component properties, footprints, board outline, copper layers, tracks, vias, zones, design rules, BOM and circuit simulation.
**Domain model:** components, pins, nets, footprints, board layers, constraints and simulation models.
**Engine gates:** netlist consistency, ERC/DRC fixtures and validated circuit solver scope.

### 12. LOVA Industrial Systems — Industrial Engineering
**Workspace:** process-flow canvas, facility layout, production-line timeline, resource utilization and KPI dashboard.
**Tools:** process nodes, routing, cycle times, takt time, capacity, bottleneck analysis, workstations, shift calendars, inventory/WIP, queue models, OEE, lean value-stream maps and scenario comparison.
**Domain model:** process graph, resources, jobs, schedules, queues, constraints and KPI definitions.
**Engine gates:** reproducible discrete-event simulation fixtures and conservation of flow.

### 13. LOVA EcoEnergy Studio — Environment & Energy
**Workspace:** site/environment map, energy-system diagram, consumption time series, emissions and scenario comparison.
**Tools:** energy balance, load profile, solar/wind resource inputs, storage sizing estimates, carbon factors, water/waste ledgers, environmental sampling, scenario assumptions and report builder.
**Domain model:** site, meters, resources, equipment, factors, samples, scenarios and time series.
**Engine gates:** transparent factor provenance, unit checks and sensitivity ranges; estimates clearly labeled.

### 14. LOVA Product Design Studio — Industrial/Product Design
**Workspace:** concept board, parametric product 3D viewport, component tree, materials/finish library and technical drawing.
**Tools:** sketch profiles, dimensions, solid primitives/features, surface finish, material selection, ergonomics envelopes, exploded view, assembly, product variants, rendering setup and BOM.
**Domain model:** product, components, geometry features, variants, materials, finish and assembly relations.
**Engine gates:** geometry validity, dimensional consistency and manufacturing/export compatibility.

### 15. LOVA Fashion Atelier — Fashion Design
**Workspace:** moodboard, garment flat-pattern workspace, fabric/material inspector, colorway manager and 3D fitting preview.
**Tools:** body measurement table, garment blocks, pattern pieces, seam allowance, darts, notches, grading sizes, fabric drape properties, print/pattern repeat, colorways, technical flats and bill of materials.
**Domain model:** garment, pattern pieces, measurements, seams, sizes, fabrics, trims and colorways.
**Engine gates:** pattern closure, seam-length checks and size-grade consistency; 3D drape only when a validated solver exists.

### 16. LOVA Photo Lab — Photography
**Workspace:** image library/lighttable, non-destructive edit stack, histogram, crop/straighten viewport and export queue.
**Tools:** import, crop, rotate, exposure, white balance, curves, levels, HSL, sharpening, noise reduction, lens correction, masks, metadata and batch export.
**Domain model:** source asset plus ordered non-destructive adjustment operations and export profile.
**Engine gates:** preserve original, color-space disclosure, deterministic adjustment stack and output checks.

### 17. LOVA Motion & Film Studio — Film/Visual Production
**Workspace:** media bin, storyboard, multitrack timeline, preview monitor, audio meters and export settings.
**Tools:** clips, trims, tracks, transitions, titles, subtitles, keyframes, audio levels, storyboard cards, shot list, proxy/media relink and render queue.
**Domain model:** media assets, sequences, tracks, clips, effects, keyframes, captions and render profile.
**Engine gates:** timeline frame-rate/timecode correctness, media relinking and render tests before promising codec support.

### 18. LOVA Learning Design Studio — Education
**Workspace:** course map, lesson/storyboard editor, assessment builder, learning-objective map and learner preview.
**Tools:** course modules, lessons, outcomes, content blocks, quizzes, rubrics, question banks, branching scenarios, accessibility checks, progress rules and SCORM/xAPI export only after conformance tests.
**Domain model:** course, modules, lessons, objectives, activities, assessments and completion rules.
**Engine gates:** scoring correctness, accessible navigation and validated package exports.

### 19. LOVA Business & Marketing Studio — Business/Marketing
**Workspace:** business canvas, campaign planner, funnel map, budget/forecast sheet, content calendar and KPI dashboard.
**Tools:** business model canvas, segments/personas, value proposition, campaign calendar, channel plan, budget allocation, funnel stages, SWOT, KPI formulas, scenario forecasts and report builder.
**Domain model:** business plan, segments, campaigns, channels, budgets, activities, KPIs and scenarios.
**Engine gates:** formula transparency, currency/date handling and traceable assumptions.

### 20. LOVA GeoUrban Studio — Geography/Urban Planning
**Workspace:** layered map, geospatial data table, drawing/measurement tools, thematic symbology and layout composer.
**Tools:** point/line/polygon layers, coordinate systems, attribute tables, spatial filters, buffers, area/distance, choropleths, network analysis, map legends and print layouts.
**Domain model:** feature collections, geometries, CRS, attributes, styles, analysis outputs and map layouts.
**Engine gates:** CRS correctness, geometry validity, known-distance/area fixtures and GeoJSON validation.

### 21. LOVA Art Studio — Arts & Drawing
**Workspace:** pressure-aware canvas, brush library, layers, color mixer, reference dock and export panel.
**Tools:** pencil/brush/eraser, pressure/tilt where supported, stabilizer, selection, transform, layers, blend modes, gradients, symmetry, palettes, reference images and animation-ready frames.
**Domain model:** raster/vector layers, brush parameters, strokes, selections, palettes and references.
**Engine gates:** stroke persistence, touch/stylus behavior and non-destructive layer operations.

### 22. LOVA Game Forge — Game Development
**Workspace:** scene hierarchy, 2D/3D viewport, asset browser, node/script editor, inspector and playtest console.
**Tools:** scenes, entities, transforms, sprites/meshes, tilemaps, collision shapes, animation state, visual scripting, script files, input maps, physics settings and build/export profiles.
**Domain model:** scenes, nodes, components, assets, scripts, input and build settings.
**Engine gates:** deterministic scene serialization, sandboxed preview and target-platform build validation.

### 23. LOVA Mobility & Automotive Studio — Transport/Automotive
**Workspace:** vehicle/system schematic, route/track map, component 3D view, performance calculator and maintenance planner.
**Tools:** vehicle dimensions, component assemblies, gear/drive calculations, energy/fuel consumption estimates, route profiles, fleet schedules, maintenance intervals, transport network diagrams and parts list.
**Domain model:** vehicle, components, drivetrain, route, operating cycle, fleet and maintenance records.
**Engine gates:** assumptions and units explicit; engineering calculations benchmarked and not certified safety advice.

### 24. LOVA Landscape Studio — Gardens/Landscape
**Workspace:** scaled site plan, terrain/contour view, planting layers, irrigation zones, hardscape palette and area schedule.
**Tools:** terrain points/contours, grading estimates, paths, walls, planting symbols, plant database, spacing, seasonal calendar, irrigation zones, lighting, material takeoff and 3D preview.
**Domain model:** site, terrain, zones, plants, hardscape objects, irrigation, materials and seasonal metadata.
**Engine gates:** scale/area checks, plant spacing validation and transparent terrain interpolation limits.

## Delivery sequence
1. Shared document core and test suite.
2. Professional workspace shell and project-type routing.
3. Two-dimensional/vector and plan-based engines.
4. 3D parametric scene foundation.
5. Data, science, mapping, code, timeline and domain-specific engines.
6. Specialty-by-specialty acceptance tests and status reporting.

Do not mark all 24 programs ready by shipping a shared shell. Each specialty is accepted independently against its domain-specific test fixtures.
