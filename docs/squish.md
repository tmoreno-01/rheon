# Rheon 0.47 · Super squishy

The added travel starts above 3.96 on the softness slider and reaches its maximum at 4.5. Super squishy is the only shared preset in that range. Both Classic and Experimental use this material response. The Aiming to Present V.40 artworks start in Experimental at Standard resolution.

* A loaded body yields in shear until the outer cells approach their high-strain limits. The existing volume projection, untangling and crossing guard remain enabled. The load decays after separation.
* The accepted normal impulse drives axial compression and lateral spread about the centre of mass. A trace-free strain tensor excludes uniform scaling. A correction removes the angular impulse. The extra response decreases with confinement, impact rate and simultaneous contacts. Steady translation supplies no impulse.
* The wall oscillator for this material has 70% of its previous frequency. Local hand traction increases while the chamber has room to deform. Ruffled also distributes its external gesture across the physical nodes before removing the mean of the additional force.
* Ultra uses [more physical cells](topology.md). For lists of at least 256 triangles or edges, a WebGPU pass builds bounds for blocks of 16 primitives on each new contact pose. Vertex, edge, self and crossing tests can skip entire blocks. Bounds are transient. No GPU readback or change in strand density is needed for this pass.

## Head-on test

Serve the repository over localhost or HTTPS and open the [matched-pair test](../tests/squish.html?f=2,3,4&m=1&frames=42). Each sphere has a radius of 0.075 and approaches at 0.24 units/s. The external WebGPU solver uses 60 Hz, two substeps and four iterations. Compression is the maximum fractional width reduction along the impact axis. This measures cage motion, independently of the render mesh and coat.

| Experimental sphere | 0.46 peak compression | 0.47 peak compression |
|---|---:|---:|
| 80 triangles | 39.6% | 50.2% |
| 180 triangles | 40.0% | 51.8% |
| 320 triangles | 35.3% | 49.5% |

The original run sampled 42 frames. The updated run sampled 62, with all three peaks in the first 42. Across these three and three corresponding central-fan controls the updated contact model had zero detected inter-body edge/triangle crossings or inverted tetrahedra. The largest absolute relative volume error was 1.05% rounded up. The contact run preceded block culling. Repeating the 320-triangle experimental case with culling matched the first 42 rounded samples. The Classic controls isolate a change of interior on matched skin meshes, rather than duplicating Ruffled's legacy polar mesh.

## Ruffled Ultra comparison

The [previous Ultra](../tests/squish.html?f=5&m=1&frames=36) used a frequency-five surface. The [new Ultra](../tests/squish.html?f=5&m=1&frames=36&refined=1) splits the exterior layer. To reproduce the earlier measurement use the 0.46 WebGPU module from commit bfb3ae6 with the first link's geometry. Both tests used the same velocities, mass density, timestep and 36 steps. This compares the complete releases, including the material change.

| Version | Triangles | Tetrahedra | Peak compression | Lateral expansion | Peak volume error |
|---|---:|---:|---:|---:|---:|
| 0.46 | 500 | 2,500 | 32.5% | 18.6% | 0.135% |
| 0.47 | 2,000 | 4,400 | 45.8% | 39.5% | 0.073% |

No cell inversion or inter-body triangle crossing was detected. The last step was still in recovery. The minimum projected gap can be negative on tilted or folded patches, so the independent test checks edge/triangle crossings in three dimensions.

These are short headless Chromium software Vulkan tests. They do not establish hardware frame rates, long-term recovery or stability of every shape combination. Use Standard for initial setup. Ultra requires more storage and more contact work, especially in high-population fields. Test on the target device before exhibition.
