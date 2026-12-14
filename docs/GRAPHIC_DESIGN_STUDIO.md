# LOVA Graphic Design Studio

## Functions
The standalone Graphic Design Studio creates editable SVG groups for rectangles, ellipses, lines, triangles, freehand paths and text. It supports selection and dragging, fill and stroke colors, stroke width, text content and size, duplication, front/back ordering, deletion, SVG export, and raster PNG export at 2400 × 1600.

## Data and safety
The editor stores only its SVG item groups in the project workspace. On reload, imported saved SVG fragments are parsed and cloned through a strict SVG element/attribute allowlist; scripts, event-handler attributes, embedded images and foreign objects are not restored.
