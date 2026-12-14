# LOVA Drafting Studio — Implementation Record

## Status
First native program in the architecture suite. It is implemented as an independent LOVA workspace and uses its own editable document schema in `drafting-engine.mjs`; it does not open or embed third-party CAD software.

## Implemented
- A3 landscape sheet model (420 × 297 mm) and selectable drawing scales (1:20, 1:50, 1:100, 1:200).
- Independent construction, dimensions, and annotation layers, each with visibility and lock controls.
- Native SVG drafting entities: freehand pencil paths, straight construction lines, rectangles, ellipses, linear dimensions, and text annotations.
- Pointer/touch drawing on a responsive viewport.
- Selection and deletion of entities; eraser interaction; per-entity stroke color and weight at creation.
- Project-local persistence through the existing LOVA specialty workspace save path.
- SVG and JSON export.
- Domain engine validation, duplicate-ID protection, finite-coordinate checks, and enforcement of locked layers.
- Automated engine tests cover document creation, edit lifecycle, layer locking, invalid input, snapping, grips, associative dimensions, DXF supported entities, and transform commands.

## Deliberate limitations
- The scale selector drives calibrated A3 SVG sheet export; this is not a certified plotter/PDF pipeline.
- Entity selection and drag-to-move are implemented, including translation of freehand path geometry.
- Direct SVG grip handles resize line/dimension endpoints and rectangle/ellipse corners. Grip edits pass through the drafting engine and respect locked layers.
- Grid snapping is available at 1 m increments; disabling snapping retains tenths of the internal drawing unit.
- Line and linear-dimension creation supports free, horizontal, vertical, and 45-degree geometric constraints.
- Optional object snapping targets visible entity endpoints, line midpoints, rectangle corners, centers, and finite intersections between line segments. A tested geometry service ignores hidden layers and validates snap inputs.
- A live dashed marker shows the current object-snap target while the pointer moves.
- Associative dimensions can link to a line entity and follow its endpoint edits, grip resizing, and translation; deleting the line detaches the dimension while retaining its last geometry.
- Dimensions can be associated with a line from the property inspector. Their endpoints follow line edits and retain their last geometry if the source line is deleted.
- A property inspector edits entity coordinates, dimensions, color, line weight, annotation text, and layer assignment. Layer reassignment rejects locked or missing target layers. Arrow keys move a selected entity; Shift increases the movement increment. Delete removes it; Ctrl+Z/Ctrl+Y navigate the current editor history.
- The scale selector now drives a calibrated A3 SVG sheet export. The exporter maps model units (10 units = 1 m) to physical millimetres at 1:20, 1:50, 1:100, or 1:200, centers the visible drawing, keeps annotation text and line weights physically consistent, and refuses drawings that exceed the printable A3 area rather than silently shrinking them. Print at 100% / Actual size with Fit to page disabled. This is a calibrated vector sheet, not a certified plotter/PDF pipeline.
- DXF import/export support is implemented for LINE, rectangular LWPOLYLINE, CIRCLE, axis-aligned ELLIPSE, LWPOLYLINE paths, and TEXT. Dimensions export as a line plus text rather than associative DXF DIMENSION objects. Arc, spline, hatch, block, rotated-ellipse, and full layer/style mapping remain unsupported.
- Native edit commands include duplicate, rotate, mirror, and parallel offset for line entities. Rectangle and ellipse rotation is stored as a visual rotation; richer geometric constraint solving and browser-verified print output remain future work.
- This is a developing drafting workspace, not a replacement for mature CAD systems and not a certified construction-documentation tool.

## Verification
The GitHub Actions workflow now includes syntax validation and a dedicated test command for this engine. A program is not considered production-complete until the resulting workflow run succeeds and its browser interaction is manually checked on desktop and mobile.
