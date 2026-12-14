# LOVA Architecture Studio

## Current implemented workspace

The architecture workspace is a native LOVA 2D metric drafting editor.

### Drawing and editing
- Draw walls using a centerline gesture and a metric thickness value.
- Draw rooms, doors, windows, columns, slabs, beams, stairs, dimensions, and text annotations.
- Select and drag elements; edit X/Y, width, height, rotation, label, and layer.
- Duplicate, delete, rotate by 15-degree increments, undo, and redo (up to 60 in-session states).
- Keyboard shortcuts when the drawing surface has focus: Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+D, Delete/Backspace, Escape.
- Grid snapping with configurable 0.1m, 0.2m, 0.5m, and 1m spacing; zoom levels from 50% to 200%.

### Levels and layers
- Add, rename, and remove building levels with metric elevations.
- A level containing elements cannot be deleted without choosing a destination level.
- Six default layers: walls, openings, spaces, structure, dimensions, and annotations.
- Show/hide and lock/unlock each layer; assign selected elements to a layer.
- Existing saved models are migrated to the layer schema when opened.

### Quantities and output
- Per-level summary for element count, room count and area, room perimeter, approximate wall length, and slab area.
- Export editable model data as JSON.
- Export a CSV element schedule with level, layer, type, label, coordinates, dimensions, rotation, and room/slab area.
- Export the current drawing as SVG and use browser print to save a PDF.

## Explicit scope limits

This is a 2D drafting and quantity-assistance tool, not a complete commercial CAD/BIM platform. It does not currently provide parametric wall joins, automatic door/window openings cut into walls, dimension constraints, linked elevations/sections, IFC exchange, structural calculations, code compliance, or a coordinated 3D BIM model. Quantity values are geometric estimates based on the drawn rectangles and should be checked by a qualified designer before construction use.

## Verification

The GitHub Actions workflow runs JavaScript syntax validation, architecture/interior engine tests, and project-structure checks before publishing GitHub Pages. These checks do not replace manual end-to-end testing in a real browser on desktop and mobile.
