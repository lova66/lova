# LOVA Drafting Studio — Implementation Record

## Status
First native program in the architecture suite. It is implemented as an independent LOVA workspace and uses its own editable document schema in `drafting-engine.mjs`; it does not open or embed third-party CAD software.

## Implemented
- A4, A3, and A2 sheet presets in landscape or portrait orientation, with selectable drawing scales (1:20, 1:50, 1:100, 1:200). Physical SVG export uses the selected paper size and refuses drawings that do not fit at the chosen scale.
- Independent construction, dimensions, and annotation layers, each with visibility, lock, create, rename, delete, and safe entity-migration controls.
- Native SVG drafting entities: freehand pencil paths, editable polylines, sampled smooth curves, center/radius quarter-circle arcs with pointer-directed start angle, straight construction lines, rectangles, ellipses, linear dimensions, and text annotations. Polyline and curve points remain editable as path geometry; arc center, radius, and angles are editable properties.
- Pointer/touch drawing on a responsive viewport, with wheel zoom, zoom buttons, fit-to-drawing, and drag-pan mode.
- Selection and deletion of entities; eraser interaction; per-entity stroke color and weight at creation.
- Project-local persistence through the existing LOVA specialty workspace save path.
- SVG and JSON export.
- Domain engine validation, duplicate-ID protection, finite-coordinate checks, and enforcement of locked layers.
- Automated engine tests cover document creation, edit lifecycle, layer locking, invalid input, snapping, grips, associative dimensions, DXF exchange, arc/path geometry, and CAD modification commands.

## Deliberate limitations
- Roof elements now support editable flat, mono-pitch, gable, and hip surface profiles in the axonometric view. Users can set the roof profile and rise above the eaves; profile faces are generated from the footprint and element rotation, with unit tests for geometry and validation. The 2D plan continues to show the roof footprint, while front/section views remain simplified bounding projections. This is a geometric surface preview, not a structural roof-framing, drainage, waterproofing, or code-compliance design.
- Architecture elements can store a selectable material preset (concrete, brick, glass, timber, stone, metal, plaster/paint, or exterior finish); the axonometric view uses the selected preset color and the value is saved with the element. This is a material-class preview, not physically based rendering or a texture/UV system.
- The axonometric preview supports selecting visible 3D-projected building elements and editing their existing properties through the shared inspector; geometry creation and repositioning remain in the 2D plan view. This is an editable projected massing preview, not a full solid-modeling or BIM kernel.
- The quality review panel checks unhosted openings, openings exceeding a plausible host-wall height, axis-aligned room bounding-box overlaps, and incomplete room finish metadata; it exports a CSV report. These are targeted model hygiene checks, not a full geometric clash detector, code compliance review, or structural analysis.
- A structural element schedule lists columns, beams, slabs, and stairs per level with plan dimensions, vertical height, footprint area, and a clearly labelled bounding-envelope volume; it supports CSV export. The envelope is not a net material takeoff or structural calculation.
- Editable room finish schedules now store floor, wall, and ceiling finish selections on each room and let the user set a room-specific wall-finish height; estimated wall finish area is perimeter × selected height. The schedule can be exported to CSV. These areas are gross estimates and do not deduct openings or intersections.
- The door/window schedule now reports opening head elevation relative to the project level and gross opening area, with shared tested calculations for its on-screen table and CSV export.
- Front elevations and vertical sections now annotate each projected wall with automatic horizontal span and vertical height dimensions in metres. These are derived from editable wall geometry and height properties; review crowded or overlapping annotations manually before issuing drawings.
- The scale selector drives calibrated A3 SVG sheet export; this is not a certified plotter/PDF pipeline.
- Entity selection and drag-to-move are implemented, including translation of freehand path geometry.
- Direct SVG grip handles resize line/dimension endpoints, rectangle/ellipse corners, arc centers/radii/end angles, and every editable M/L path vertex. Path vertices can also be inserted at segment midpoints or removed while retaining at least two points. Grip edits pass through the drafting engine and respect locked layers.
- Grid snapping is available at 1 m increments; disabling snapping retains tenths of the internal drawing unit.
- Line and linear-dimension creation supports free, horizontal, vertical, 45-degree, and user-defined fixed-angle geometric constraints.
- Optional object snapping targets visible entity endpoints, line midpoints, rectangle corners, centers, and finite intersections between line segments. A tested geometry service ignores hidden layers and validates snap inputs.
- A live dashed marker shows the current object-snap target while the pointer moves.
- Associative dimensions can link to a line entity and follow its endpoint edits, grip resizing, and translation; deleting the line detaches the dimension while retaining its last geometry.
- Dimensions can be associated with a line from the property inspector. Their endpoints follow line edits and retain their last geometry if the source line is deleted.
- A property inspector edits entity coordinates, dimensions, color, line weight, annotation text, and layer assignment. Layer reassignment rejects locked or missing target layers. Arrow keys move a selected entity; Shift increases the movement increment. Delete removes it; Ctrl+Z/Ctrl+Y navigate the current editor history.
- The scale selector now drives a calibrated A3 SVG sheet export. The exporter maps model units (10 units = 1 m) to physical millimetres at 1:20, 1:50, 1:100, or 1:200, centers the visible drawing, keeps annotation text and line weights physically consistent, and refuses drawings that exceed the printable A3 area rather than silently shrinking them. Print at 100% / Actual size with Fit to page disabled. This is a calibrated vector sheet, not a certified plotter/PDF pipeline.
- DXF import/export supports LINE, ARC, CIRCLE, rectangular and general LWPOLYLINE paths (including closed/open flags), axis-aligned ELLIPSE, TEXT, and simple single-loop polyline-boundary HATCH entities. SOLID, ANSI31 (diagonal), and CROSS patterns are exported/imported for rectangles and closed polyline paths; HATCH import can also create a closed editable polyline when its boundary is supplied independently. Unsupported/custom patterns, multiple hatch loops, island detection, gradient fills, elliptical hatch boundaries, and advanced pattern scaling remain unsupported. DXF layer names are preserved by mapping to existing layers or creating corresponding editable layers on import. True-color (420) and common lineweight (370) values are preserved on entity round trips. Dimensions export as a line plus text rather than associative DXF DIMENSION objects. Spline, block, rotated-ellipse, bulged-polyline, and full layer/style mapping remain unsupported. LOVA arcs are editable center/radius/angle entities; freeform curves and fillets are sampled paths rather than analytic spline/arc entities.
- The inspector calculates selected entity length/perimeter and closed polygon/ellipse area in metres and square metres. Native edit commands include duplicate, rotate, scale, mirror, parallel line offset, rectangular array, line trim/extend at finite-segment intersections, line chamfer, and line fillet; operations reject intersections that only exist on infinite line extensions. Fillets are generated as editable sampled curve paths. Layer management includes adding, renaming, locking, hiding, and deleting layers with explicit migration of their entities. Rectangle and ellipse rotation is stored as a visual rotation. Advanced constraint solving, analytic spline editing (curves are sampled editable polylines), full CAD topology operations, and browser-verified print output remain future work.
- This is a developing drafting workspace, not a replacement for mature CAD systems and not a certified construction-documentation tool.

## Verification
The GitHub Actions workflow includes JavaScript syntax validation, a dedicated drafting-engine test suite, and static architecture gates for these capabilities. A program is not considered production-complete until the resulting workflow run succeeds and its browser interaction is manually checked on desktop and mobile.


## BIM hosted-opening elevation update
- Door and window objects retain an explicit `wallId` host relationship; removing a host wall is rejected until hosted openings are reassigned or removed.
- The native architecture engine now derives wall-elevation solid panels from explicit hosted opening spans and sill/head heights. The axonometric preview uses these panels to leave visible voids for doors and windows on unrotated walls.
- The panel generator is unit-tested for horizontal and vertical walls, hosted versus unhosted openings, and window sill/head zones.
- Limitation: this is a front-face elevation cutout preview for axis-aligned walls, not a watertight Boolean solid operation. Rotated walls retain the simplified face preview; full BIM topology, wall joins, and clash detection remain future work.


## Native 3D solid geometry foundation
- Added `architecture-mesh.mjs`: parametric architectural elements can be converted into closed 8-vertex / 6-face prism meshes in metres, including element rotation and floor elevation.
- The axonometric view now renders ordinary architectural elements from these mesh faces rather than only three projected bounding faces. Roof surfaces remain generated by the dedicated roof-profile engine; walls retain hosted-opening face panels.
- The geometry service validates finite vertices, face indices, and non-degenerate faces; it supports immutable vertex movement, solid translation, surface area, bounds, and signed-volume-derived volume metrics.
- Automated tests cover mesh construction, rotated/elevated geometry, vertex editing, invalid/degenerate edits, translation, and volume preservation.
- The 3D camera can be orbited horizontally by dragging the empty viewport; the numeric azimuth field remains available for exact adjustment. Escape or pointer cancellation restores the starting angle.
- The 3D viewport now displays direct vertex grips for selected columns, slabs, beams, stairs, rooms, doors, and windows. Dragging a grip edits the selected mesh vertex in world metres, validates the resulting mesh, and stores the editable mesh data in the architecture project; Escape or pointer cancellation restores the original mesh. The numeric vertex inspector remains available as a precision alternative. Walls are excluded from direct mesh grips to preserve their hosted-opening cutout preview. Roofs continue to use their dedicated profile editor. Scope boundary: this is a native parametric prism mesh editor, not yet a general-purpose arbitrary topology editor, Boolean kernel, or curved-surface modeller.
- BIM QA now checks whether a door/window lies inside the explicit host wall span and flags rotated-host cutout preview limitations rather than implying full cut geometry.


## Multi-view architectural sheet output
- Added a native A3/A2 vector sheet composer with plan, front elevation, side elevation, project/level metadata, and title block.
- The selected drawing scale (1:20, 1:50, 1:100, 1:200) is applied as a real metric conversion. The composer refuses views that exceed their assigned viewport instead of silently shrinking them.
- The Architecture Studio export controls now let users choose A3/A2 and scale, then download an SVG sheet. This is vector output, not a certified PDF plotting pipeline; users must inspect the output and print at actual size.
- Automated tests cover A3/A2 layouts, included views and title block, invalid scales/formats, and overflow refusal.


## Architectural preview lighting
- The 3D preview now exposes sunlight azimuth, sunlight elevation, and ambient-light controls. Directional face shading is calculated from each mesh/roof face normal, so changing the light direction changes the rendered face values.
- Material presets remain editable and saved on model elements. This is a lightweight architectural visualization preview; it is not physically based rendering, global illumination, shadow mapping, or a photorealistic renderer.

- The plan viewport includes a north arrow rotated from the saved project site-north angle and a one-metre metric scale bar tied to the active drawing scale.

- The plan-sheet north arrow now rotates using the project's site north-angle setting rather than assuming north-up. The one-metre scale bar remains metric and is tied to the selected drawing scale.


## Adjustable metric grid snapping
- Added a selectable grid snap interval to the Drafting Studio toolbar: 10 cm, 20 cm, 50 cm, 1 m, 2 m, and 5 m. The selected interval controls both X and Y coordinates during drawing and placement; disabling grid snapping retains 0.1 drawing-unit precision. Object snapping remains an independent option and can be used alongside or separately from grid snapping.

- The chosen grid interval is stored in the Drafting document itself, so it remains with the project when the document is saved and reopened.

- The visible minor and major grid lines update with the selected snap interval, so the visual drafting grid matches the active metric precision.


## Two-point measurement ruler
- Added a dedicated non-destructive ruler tool. Choose two snapped points in the drawing to display a temporary measured segment and its metric length (drawing units are millimetres; 10 units = 1 metre).
- The measurement overlay is visual-only: it is not inserted into the project entities, does not alter geometry, and is replaced when a new measurement begins.


## Drafting Studio — center-radius compass
- Added a dedicated compass drawing mode. The user clicks the circle centre, drags to set the radius, and releases to create a native editable ellipse entity with equal width and height.
- A live circular preview follows the pointer; the centre and radius respect the active grid/object snapping settings.
- The resulting circle remains selectable, movable, resizable through grips, measurable, layer-aware, and included in the existing SVG/DXF/JSON export paths. It is stored as an ordinary editable ellipse, not a raster overlay.
- This is a 2D drafting compass tool; it does not claim physical instrument simulation.


## Drafting templates and line conventions
- Added a drag-defined triangular drafting stencil. It creates a closed native editable polyline (three vertices), not a static symbol.
- Added continuous, dashed, centerline, and dotted line styles for new drafting entities. SVG rendering reflects the selected convention.
- DXF export writes standard linetype names (CONTINUOUS, DASHED, CENTER, DOT); DXF import maps those names back into editable LOVA line-style properties. Receiving CAD applications may apply their own linetype scale.


## Closed-shape fill and architectural hatch patterns
- Added a fill-style selector to the Drafting Studio toolbar: no fill, solid fill, diagonal hatch, and cross hatch.
- New rectangles, ellipses, compass circles, and closed triangle/polygon paths store the selected fill style in the editable entity. The SVG workspace renders the fill as vector patterns; JSON project saves preserve the fill property.
- Open paths and line entities reject hatch fills. Closed rectangles and editable closed polylines export/import as DXF HATCH entities using SOLID, ANSI31, and CROSS pattern names. Import matches a HATCH boundary to its existing closed boundary entity when possible, avoiding duplicate geometry; otherwise it creates an editable closed polyline. Complex nested loops, islands, custom pattern definitions, and ellipse hatch boundaries are not yet supported.


## Technical inking and plotted line weights
- Added six print line-weight presets (0.13, 0.18, 0.25, 0.35, 0.50, and 0.70 mm) for newly drawn entities, plus per-entity adjustment in the properties panel.
- The plotted weight is stored separately from the on-screen stroke width, used when generating scaled print SVG sheets, and exported/imported through DXF group code 370 in hundredths of a millimetre.
- Existing layer visibility and locking controls remain active; hidden layers are excluded from the drawing and print sheet, while locked layers cannot be edited.


## Adjustable architectural print sheet and live preview
- The sheet composer supports A0/A1/A2/A3 in landscape or portrait orientation, with selectable 8/10/12/15/20 mm page margins and a printable frame.
- The title block contains project, drawing title, drawing number, designer, issue date, level/elevation, paper size, orientation, and drawing scale.
- A live inline SVG preview is rendered inside the same Architecture Studio workspace before export. The fourth panel is explicitly a horizontal plan cut at the selected height (not a vertical building section); it filters walls, openings, and columns by their vertical intersection. The output remains vector SVG; this update does not claim native PDF generation or certified plotting.
- The composer validates supported orientation/margin presets and escapes user-entered title-block text. Viewport overflow is rejected rather than silently rescaled.


## Preliminary 3D spatial conflict review
- Model QA now performs an oriented-rectangle (OBB/SAT) footprint intersection check for walls, columns, beams, slabs, and stairs, then filters candidate conflicts by vertical interval and project level.
- Findings are labelled as review warnings, not definitive errors: intersections at beam-column or wall junctions can be intentional, and this check does not replace a solid-kernel Boolean clash detector. Rotated plan footprints are accounted for; openings, roof solids, and detailed mesh-face intersections are outside this check.
- Regression tests cover overlap detection, rotated footprints, vertical separation, and level separation.
