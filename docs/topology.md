# Rheon experimental rest topology

The experimental mode changes the nodes, tetrahedra, edges, contact faces and volume weights passed to the existing solver. The separate surface subdivision setting controls rendering. Classic Standard retains the original physical cages.

## Solid construction

Ruffled originally used latitude rings, a second scaled copy of each ring and a central fan. The experimental builder divides each solid icosahedral sector into a tetrahedral and octahedral lattice. It welds sector boundaries, spaces directions with sine weights and splits each octahedron along its shortest internal diagonal. A layer nearer the centre has fewer nodes. This avoids crowding the core with a scaled copy of the entire surface. Boundary triangles come from cancelling internal tetrahedron faces.

| Ruffled experimental preset | Frequency | Surface nodes | Total nodes | Surface triangles | Tetrahedra |
|---|---:|---:|---:|---:|---:|
| Standard | 3 | 92 | 147 | 180 | 540 |
| Fine | 4 | 162 | 309 | 320 | 1,280 |
| Ultra | 5 + boundary split | 1,002 | 1,311 | 2,000 | 4,400 |

In 0.47, `geodesic(5, true)` adds a single shared midpoint on every exterior edge and projects it to the unit sphere. It splits a cell with a boundary face into four and a cell with just a boundary edge into two. Untouched core cells retain their original vertices. The new nodes have mass and elastic, volume and collision constraints. The cost is a wider range of cell shapes. On the unit sphere the minimum cell quality is 0.486. The original frequency-five mesh is still available via `geodesic(5)`.

Rest-space ray intersection captures three barycentric weights for each display direction and fur guide. The same weights sample deformed positions and normals without a new search each frame.

Pressure Field and Chain Reaction already use geodesic control directions on many shapes. For those shapes, the experimental mode transfers their original material coordinates onto the volumetric lattice and compensates for chord shortening. Rounded cubes and crosses use cell decompositions with alternating parity so adjacent cells agree on their shared diagonal. A swept central spine follows curved tubes, with staggered exterior rings and closed caps. Surface nodes occupy the first part of every node array, allowing the existing render subdivision to bind to the exterior alone. Each incident tetrahedron contributes a quarter of its rest volume to the nodal mass before density and whole-body normalization.

For larger populations Ultra uses the same boundary split on frequency-three and frequency-four organic volumes. This gives 720 or 1,280 exterior triangles. Rounded blocks use eight cells per side, cross arms use six across and five along each extension, and tubes use nineteen staggered rings of eighteen vertices. Classic templates remain separate. Physical resolution is explicit. Higher values increase buffer size, upload time and contact costs.

## Bake checks and limits

The signed determinant tests orientation. A tetrahedron's mean ratio is 12 times (3 times its volume) to the power 2/3, divided by the sum of its six squared edge lengths. It reaches 1 for a regular tetrahedron. When a deeply pinched experimental shape falls below 0.19 or inverts a rest cell, the bake progressively blends it towards a valid reference solid. This can soften extreme features. The guard acts only at rest and cannot guarantee a deformed element will never invert during a hard impact.

Measured coefficients of variation on Ruffled's unit sphere, using one sample per surface triangle and three edge measurements per triangle, are shown below. The two modes have different node counts. These measurements describe spacing, without establishing a speed or motion-quality advantage.

| Preset | Classic edge lengths | Experimental edge lengths | Classic triangle areas | Experimental triangle areas |
|---|---:|---:|---:|---:|
| Standard | 30.30% | 5.56% | 36.70% | 5.91% |
| Fine | 31.46% | 5.36% | 40.79% | 5.43% |
| Ultra | 32.02% | 5.28% | 42.76% | 5.30% |

Run `node --test tests/topology.test.js` to check oriented boundary cancellation, volume-weighted mass, shape fitting, capture across seams and poles, and compatibility with the Rheon body constructor. Templates are cached by frequency or lattice type. The adapter expects the Lab artwork families and their original material coordinate conventions. It is not a general constrained mesher for arbitrary uploaded solids.
