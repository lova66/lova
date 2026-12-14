# LOVA Architecture Studio

## Current implemented workspace

The architecture workspace is a native LOVA 2D metric drafting editor.

### Drawing and editing
- Draw walls using a centerline gesture and a metric thickness value.
- Draw rooms, doors, windows, columns, slabs, beams, stairs, dimensions, and text annotations. Door/window elements aligned with a wall cut a corresponding opening in the 2D plan view; overlapping openings are merged and openings are limited to their own level.
- Select and drag elements; edit X/Y, width, height, rotation, label, and layer.
- Duplicate, delete, rotate by 15-degree increments, undo, and redo (up to 60 in-session states).
- Keyboard shortcuts when the drawing surface has focus: Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+D, Delete/Backspace, Escape.
- Grid snapping with configurable 0.1m, 0.2m, 0.5m, and 1m spacing; zoom levels from 50% to 200%.

### Levels and layers
- Add, rename, and remove building levels with metric elevations.
- A level containing elements cannot be deleted without choosing a destination level.
- Six default layers: walls, openings, spaces, structure, dimensions, and annotations.
- Show/hide and lock/unlock each layer; assign selected elements to a layer. Locked layers are enforced by the model engine for creation, editing, reassignment, and deletion.
- Site metadata includes a project name and north orientation. Named X/Y grid axes snap to the active metric grid.
- Existing saved models are migrated to the layer schema when opened.

### Quantities and output
- Per-level summary for element count, room count and area, room perimeter, approximate wall length, slab area, and estimated volume.
- Each element carries an editable vertical height (Z) in metres. Windows also carry an editable sill height.
- Five display modes: 2D plan, front elevation from either X or Y direction, a horizontal section-cut plan at an editable Z height, a vertical section projection along an X or Y cut plane, and an axonometric massing preview with adjustable camera angle and zoom. Front elevations show walls and aligned openings plus intersecting columns/beams/slabs and stair profiles. The axonometric view draws stair treads as stepped surfaces. The horizontal section plan filters elements by their vertical intersection with the cut plane and only shows openings intersected by that plane. The vertical section projection shows walls, openings and structural elements intersecting the selected vertical plane. Elevation, section and axonometric modes are previews, not coordinated BIM drawings.
- Export editable model data as JSON.
- Export a CSV element schedule with level, layer, type, label, coordinates, plan dimensions, vertical height, rotation, room/slab area, and estimated volume.
- Export the current drawing as SVG and use browser print to save a PDF.

## Explicit scope limits

This is a 2D drafting and quantity-assistance tool, not a complete commercial CAD/BIM platform. It does not currently provide parametric wall joins, automatic wall openings in the axonometric 3D preview, true section-cut generation, dimension constraints, IFC exchange, structural calculations, code compliance, a navigable 3D camera, or a coordinated 3D BIM model. Quantity values are geometric estimates based on the drawn rectangles and should be checked by a qualified designer before construction use.

## Verification

The GitHub Actions workflow runs JavaScript syntax validation, architecture/interior engine tests, and project-structure checks before publishing GitHub Pages. These checks do not replace manual end-to-end testing in a real browser on desktop and mobile.

## Interface naming standard

The toolbar is divided into visibly titled groups so a new user can distinguish the purpose of each control:
- **أدوات الرسم** — choose the element to draw (wall, room, door, window, column, slab, beam, stair, dimension, or text).
- **الشبكة والعرض** — grid spacing, zoom, and display mode.
- **إعدادات الواجهة والقطاعات** — facade direction/position, section height, and 3D preview camera controls.
- **إدارة الطوابق** — level selection, naming, elevation, moving elements, adding, renaming, and removing levels.
- **تعديل العنصر المحدد** — delete, duplicate, undo, redo, and rotation.
- **استيراد وتصدير وطباعة** — import model JSON, export SVG/model JSON/quantity CSV, and print to PDF.

Every control retains its own Arabic visible label or descriptive accessible name. The groups are responsive and become a two-column control layout on narrow screens. These labels describe the current function; they do not imply capabilities outside the scope limits above.


The toolbar now adapts to the selected display mode: facade direction/position appears only for front elevation and vertical section; horizontal cut height appears only for the horizontal section plan; camera angle and zoom appear only for the 3D preview. This keeps unrelated controls out of the user's way.


## Property inspector and layer assignment

The selected-element inspector is divided into named sections: geometric position and dimensions; element label and vertical properties; and element classification/layer. The drawing-layer selector is now visible and writes the selected layer back to the model. Wall thickness is shown only for walls, and window sill height only for windows. This avoids presenting irrelevant properties as if they applied to every object.


## Rotated geometry in facade and vertical-section selection

Facade and vertical-section plane selection now uses each element's rotated axis-aligned half-extent rather than its unrotated width/height band. This prevents a rotated long wall or component from disappearing from a section simply because its unrotated narrow side is close to the cutting plane. The selector still uses a small metric tolerance and remains a geometric projection, not a code-certified construction section.


## Door and window placement on walls

When drawing a door or window, LOVA now searches visible walls on the active level, chooses the closest compatible wall within the snapping tolerance, aligns the opening to the wall centerline, and clamps its along-wall length to the wall span. If no suitable wall is found, the opening is not created and the user receives a clear instruction to draw/place the wall first. Snapping and front-face opening previews now support rotated wall runs by projecting opening footprints into the host wall's local coordinate frame. This remains a face-panel preview, not a watertight Boolean solid or automatic wall-join solver.


## Rotated BIM quality checks

The model quality checker now evaluates hosted opening footprints in the host wall's local coordinate frame, so rotated doors/windows are checked against the actual rotated wall footprint and wall height. Rotated rooms are checked using oriented rectangular footprints rather than unrotated bounding boxes. These remain geometry QA hints, not construction approval.


## Standalone LOVA BIM Studio

A dedicated BIM workspace is now available within the Architecture suite. It edits the same architecture model, creates and removes validated element relationships (connected, supported-by, contained-in-room, and reference links), displays a relationship graph summary and element schedule, runs model QA, and exports relationship JSON and element CSV. BIM edits are synchronized back to the Architecture model record so switching between the two programs does not fork the project model. The relationship graph is a native model-data graph, not a full IFC/BIM coordination server.


## Standalone LOVA Rendering Studio

A dedicated rendering-preview workspace now reads the shared Architecture model, renders native prism mesh faces and roof profile faces, applies editable material presets and face-normal directional/ambient lighting, supports camera azimuth/elevation and level filtering, and exports the current vector scene as SVG. This is a lightweight geometric rendering preview, not a photorealistic path tracer; hosted wall openings are still face-panel previews rather than Boolean solid cuts.


## Standalone LOVA Sheets & Documentation Studio

A dedicated sheet-preparation workspace now uses the shared architecture model and the existing SVG sheet generator. It supports A0–A3 paper, portrait/landscape, supported margins and scales, level selection, section cut height, project/title-block metadata, a live four-view SVG sheet preview, and export of the actual SVG at its paper dimensions. It does not claim native PDF generation; SVG is the supported export format.


## True wall opening meshes in Rendering Studio

Rendering Studio now generates an actual closed boundary mesh for walls with hosted doors and windows. The mesh is built from the wall footprint and the hosted opening footprints/sill heights, so the door/window areas are omitted from the wall volume rather than merely drawn as overlay rectangles. The mesh engine validates the generated faces, and unit tests verify the remaining volume for door/window combinations and for rotated wall/opening pairs. Door/window inserts are shown translucently in the preview; the opening itself is the real void in the wall mesh. This is a geometric wall mesh, not a general-purpose Boolean engine for arbitrary solids.


## Standalone LOVA 3D Modeling Studio

A dedicated mesh-editing workspace now reads and writes the same Architecture model. It can generate closed meshes from supported architectural elements (including walls with hosted openings), edit any mesh vertex in metric X/Y/Z coordinates, translate the whole mesh, validate the resulting geometry, calculate surface area and volume, preview the faces in an isometric SVG view, regenerate from source element dimensions, and export the mesh JSON. Mesh changes are stored in the source element's meshData and synchronized back to the shared architecture model. This is a focused architectural mesh editor, not a general sculpting or arbitrary CAD Boolean package.


## Existing 2D Decor and 3D Scene tools in the Architecture suite

The Architecture suite also exposes the shared 2D Decor editor and the Three.js-based 3D scene editor. The 2D tool supports selectable/movable/resizable room objects, rotations, color and floor-material presets, imported texture images, layering, duplication, deletion, and local project saving. The 3D tool supports primitive furniture models, a small on-demand GLB asset library with license/credit metadata, local GLB import (20 MB cap), object selection and translate/rotate/scale controls, color and texture edits, duplication/deletion, project serialization, and GLB export. Their current automated coverage is source/UI contract and syntax validation; a real browser/WebGL interaction pass has not yet been executed in this workflow.


## Standalone LOVA Quantities & Schedules Studio

A dedicated quantity-takeoff workspace reads the shared Architecture model and uses the tested opening, room-finish, structural, BIM-element, and model-diagnostic calculation engines. It filters by level, displays opening areas, floor/wall/ceiling finish areas, structural footprint/envelope quantities, relationship counts, and QA notes, and exports each schedule as CSV. The tool deliberately reports quantities rather than fabricated costs or rates; dimensions are preliminary model takeoffs and require professional verification before procurement or construction.


The quantity export action creates one combined UTF-8 CSV file with a section column and padded data columns, avoiding multiple simultaneous browser downloads. Structural and BIM schedule rows include stable level IDs so level filters return the correct records.


## Interior floor material editing

The Interior Design Studio now supports editable floor material patterns (solid, tile grid, wood planks, herringbone, terrazzo), color, and repeat density. Pattern and density are stored in the project's interior material record and rendered as SVG patterns in the plan preview; unsupported pattern identifiers and invalid repeat values are rejected by the engine.


## Interior rug orientation

Rugs support independent pattern direction and physical rug rotation. Both values are stored in the interior project model, validated from 0 to 360 degrees for the pattern direction, and rendered in the SVG floor plan. The inspector's rotation field rotates the rug footprint; the pattern-angle control rotates the repeat motif without changing the rug boundary.


## Rotated interior object bounds

Interior furniture and rugs are now checked using their rotated rectangular footprints, not only their unrotated width/depth boxes. Adding or editing an item outside the room is rejected; dragging clamps the full rotated footprint inside the room; shrinking the room is blocked if any rotated item would extend beyond the new boundary.


## Interior wall finish editing

The Interior Design Studio also supports editable wall finish patterns (paint, tile cladding, wood cladding, stone, and wallpaper) with color and repeat density. The wall material data is validated and rendered as a patterned SVG wall boundary in the plan preview.


## Civil road geometry calculator

The Civil & Structural Studio now includes a simple horizontal circular-curve calculator for radius and deflection angle, returning tangent length, arc length, external distance, and long chord. The calculation validates its geometric domain and states that transition curves, superelevation, sight distance, and design-speed checks are outside this simplified tool. The existing earthwork and surveying calculations are explicitly imported into the UI bundle so their controls execute rather than failing at runtime.


## Standalone Brand Identity Studio

LOVA now includes a dedicated brand identity editor for the brand-identity specialty. It creates an editable vector identity board from a brand name, tagline, geometric mark, horizontal/stacked lockup, font family, and four color tokens. It exports the board as SVG, design tokens as CSS, and the complete editable identity model as JSON. It is a brand-system builder, not an automatic trademark search or font licensing service.


## Local Photography Studio

A dedicated Photography Studio imports a local image through the browser FileReader (12 MB input limit), applies crop aspect ratios, rotation and flips, exposure, brightness, contrast, saturation, temperature and tint using pixel-level canvas processing, and exports PNG. Image pixels are processed in the browser and are not sent to an external image service. Large images are downsampled for preview; export renders at the cropped source resolution.


## LOVA Mechanical Engineering Studio

A standalone mechanical engineering calculator workspace covers external gear-drive ratios with efficiency, solid circular-shaft torsion (maximum shear stress and twist), helical spring rate/deflection/Wahl-corrected shear stress, and shaft mechanical power from torque and RPM. Inputs are unit-labelled and exported with assumptions as JSON. These are simplified educational calculations, not full machine-design verification.


## LOVA Electrical & Electronics Studio

A standalone electrical/electronics calculator workspace covers Ohm's law and DC power, series/parallel resistor networks, LED series-resistor sizing with an E12 recommendation, first-order RC time constants, and single-phase AC real/apparent/reactive power. Inputs are unit-labelled and results can be exported with assumptions as JSON. These are simplified educational calculations, not circuit simulation or electrical installation approval.


## Agriculture Studio

A dedicated Agriculture Studio includes tested calculations for plant population per hectare, net/gross irrigation volume from area and application depth, nitrogen fertilizer requirement from target nutrient rate and product percentage, and seed-rate correction for germination and purity. It exports a JSON calculation report and labels assumptions and agronomic limitations in the interface.
