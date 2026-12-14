# LOVA Civil & Structural Studio

## Implemented workspace tools
The Civil & Structural Studio opens inside the shared LOVA project workbench and provides:
- Simply supported beam analysis with full-span uniformly distributed load and one point load at a user-selected position along the span.
- Left/right support reactions, sampled shear and bending-moment diagrams, midspan deflection, and sampled maximum absolute deflection.
- Engine-level support for multiple point loads at arbitrary positions, with load-position validation and equilibrium-based support reactions.
- Rectangular concrete volume and quantity calculation.
- Reinforcement bar mass estimate using the stated d²/162 approximation.
- Average concentric footing bearing pressure and comparison with a user-entered allowable pressure.
- Gross-section axial column stress.
- Average-end-area earthwork volume.
- Survey coordinate conversion from azimuth and distance.
- Simple horizontal circular road-curve geometry.
- JSON report export and shared project-local input persistence.

## Beam model
The beam is a prismatic, linearly elastic, simply supported member. The model supports a full-span uniform load and point loads at arbitrary positions. The solver derives support reactions from static equilibrium and evaluates moment, shear, and elastic deflection along sampled stations. The single point-load UI exposes its position directly; the engine also accepts an array of point loads for programmatic use.

## Units
Beam span and concrete dimensions use metres; loads use kN and kN/m; elastic modulus uses GPa; second moment of area uses cm⁴; reinforcement diameter uses mm; pressure uses kPa; column section dimensions use mm and axial stress is returned in MPa. Survey azimuth is measured clockwise from north.

## Verification
- `tests/civil-engine.test.mjs` covers simply supported beam reactions, diagrams, off-centre and multiple point loads, concrete volume, reinforcement mass, footing pressure, column stress, earthwork volume, survey coordinates, road curves, and invalid inputs.
- The UI exposes beam span, distributed load, point-load magnitude and position, material stiffness and section inertia, then renders shear/moment diagrams and exports a JSON report.

## Limits and safety
This remains a bounded educational/estimating toolset, not a full structural-analysis or design system. It does not perform general frame/finite-element analysis, load combinations, code-compliant member design, seismic/wind analysis, buckling checks, reinforcement detailing, settlement, sliding, overturning, soil investigation, construction tolerances, or professional verification. The beam deflection maximum is sampled along the span. The footing pressure comparison is only a uniform average-pressure comparison against a user-entered allowable value. Do not use these results as construction approval or safety certification.
