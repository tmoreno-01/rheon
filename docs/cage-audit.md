# Rheon 0.46 physical mesh audit

## Before and after

All three existing artworks run a single WebGPU Jacobi implementation. The shared CPU module builds the rest constraints. In 0.45, Pressure Field and Chain Reaction used coarse geodesic, tube and cube skins with a fan to one centre. Crosses stretched that fan around narrow lobes. Ruffled used latitude rings with polar concentrations and two shells. Long radial elements and polar valence affect the distribution of stiffness and contact impulses. They cannot by themselves explain every incident of jitter.

Classic Standard keeps those layouts. See [topology](topology.md) for the other rest constructions. All modes project signed cell volume, edge strain, inversion repair and co-rotated memory with the existing material presets. Brace edges and fold-dependent compression give bend resistance. This path has no independent dihedral XPBD constraint. In Experimental the incident volume correction is weighted by the cube root of each reference cell's volume relative to its body mean, clamped between 0.5 and 2.0 and normalized over incident weights. Small cells no longer contribute the same weight as large cells merely because they meet at a vertex. The inversion guard is independent of that average. The existing timestep-normalized compliance and substep policy remain in force. This is a compliant Jacobi approximation with finite iteration error.

The new exterior faces drive vertex-triangle, self and edge contact. Pressure Field and Chain Reaction bind subdivision stencils to those faces. Ruffled maps the same accepted surface motion to its coat and its render texture. Its WebGL renderer still needs a single batched WebGPU readback. The other two artworks use device-resident geometry. Their diagnostic surface views fetch positions by physical vertex index. Cutaways reject tetrahedra in the front half of each body's centre plane by centroid. The visible boundary is stepped because whole cells are displayed. These are physical cells even when the smooth display surface differs.

## Cost

At rest bake, the engine preallocates a packed integer table and shares repeated local subdivision weights. Integer addressing avoids rounding offsets after 16 million words. Self-contact exclusions use a compact neighbourhood per vertex. For inspection, each triangle or tetrahedron is instanced once using cached indices. These buffers are created on first inspection. Above device storage limits, reduce physical resolution or population.

The contact broad phase rejects separate body boxes. For overlapping bodies the narrow phase still scans candidate triangles and edges. Strict edge self-contact can be quadratic in surface size, as can self-contact scans. The rest bake is cached per topology, but shape fitting, adjacency, materials and bindings are rebuilt on reseed. The counters returned by the optional diagnostics argument count dispatches and requested invocations. They do not measure milliseconds per GPU pass. Profiling on target hardware is still needed to rank costs. Rendering quality was held independent from solver load in the experimental runs.

## Reproducible comparison

Serve this repository locally and open [the comparison](../tests/cage-comparison.html?frames=18&quick=1). The quick fixture uses three spherical bodies, matched outer triangles per level, an approaching pair, repeated opposing compression on the third body, 60 Hz requested steps and two substeps. It isolates changing a centre fan to a volumetric interior. It does not measure every artwork family or give a frame-rate guarantee. The longer fixture omits the quick parameter and adds walls, close packing, more impacts and strict self-contact. [Grains verification](../tests/grains-gpu.html) checks coherent motion, glue failure, reconnection and release with two moving input points.

The following short run used headless Chromium with software Vulkan in a shared two-core environment. Hz includes the batched readback, excludes the first step and is not hardware throughput. The measured volume error is the worst absolute relative change across all subjects and frames. Mean edge strain is the mean absolute fractional length change, including intentional compression. A positive minimum volume ratio indicates no inverted sampled cells.

| Interior | Level | Peak compression | Worst volume error | Mean edge strain | Min cell ratio | Update Hz | Elastic invocations |
|---|---|---:|---:|---:|---:|---:|---:|
| Classic | Standard | 64.6% | 2.28% | 11.2% | 0.300 | 4.07 | 9,288 |
| Experimental | Standard | 60.6% | 2.39% | 12.3% | 0.299 | 5.87 | 11,880 |
| Classic | Fine | 66.2% | 2.13% | 11.2% | 0.300 | 3.05 | 20,088 |
| Experimental | Fine | 62.0% | 2.79% | 12.5% | 0.214 | 2.86 | 31,752 |
| Classic | Ultra | 65.5% | 2.15% | 11.1% | 0.298 | 1.58 | 35,208 |
| Experimental | Ultra | 50.6% | 2.51% | 12.6% | 0.161 | 1.00 | 66,744 |

No sampled cells inverted. The new interior resists peak flattening more strongly in this fixture, particularly at Ultra. Fine and Ultra do not consistently reduce volume or edge error. The numerical difference between levels warrants more calibration. Classic remains the default. Real hands, long-running exhibition stability, a MacBook Pro M3 Pro and Windows RTX 3090 have not been verified in this environment.

## Seven-body impact test

[Run the strict comparison](../tests/cage-comparison.html?frames=42) in a WebGPU browser. Seven bodies share a chamber over 42 steps at a simulated 60 Hz, with two compression pulses, a head-on impact, a close group and a wall approach. Strict contact includes edge and self-contact passes. The fixture tracks signed cell volumes at the end of each step. It does not test every triangle pair for crossings.

| Interior | Level | Peak compression | Worst volume error | Mean edge strain | Min cell ratio | Update Hz | Self-contact invocations |
|---|---|---:|---:|---:|---:|---:|---:|
| Classic | Standard | 65.7% | 2.94% | 13.2% | 0.300 | 0.72 | 101,136 |
| Experimental | Standard | 60.9% | 2.57% | 13.5% | 0.282 | 1.51 | 129,360 |
| Classic | Fine | 67.3% | 2.20% | 14.1% | 0.299 | 0.33 | 218,736 |
| Experimental | Fine | 62.6% | 3.06% | 13.2% | 0.162 | 0.32 | 345,744 |
| Classic | Ultra | 67.0% | 2.90% | 13.8% | 0.286 | 0.10 | 383,376 |
| Experimental | Ultra | 55.0% | 2.26% | 12.8% | 0.161 | 0.17 | 726,768 |

All 252 sampled steps had finite coordinates and positive cell volumes. These results cover 0.7 simulated seconds per case. The centre body was still rebounding at the end, so this is insufficient to establish full settling or freedom from jitter. The combined software Vulkan run hit a 15-minute harness limit during the final case. Experimental Ultra ran separately from a fresh initialization with the same scene, loads and solver settings. CPU contention varied across runs, so use the update rates as diagnostics only. To compare devices, run each case under equivalent load and record the browser, adapter and GPU driver.

## References

* [SideFX Vellum constraints](https://www.sidefx.com/docs/houdini/nodes/sop/vellumconstraints.html) describes tetrahedral stretch, volume and glue as distinct behaviours.
* [Point Deform](https://www.sidefx.com/docs/houdini/nodes/sop/pointdeform.html) describes capture at rest and motion transfer. Grains uses local affine weights, with a regularized fallback for poorly conditioned captures.
* [XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf) and [Small Steps in Physics Simulation](https://matthias-research.github.io/pages/publications/smallsteps.pdf) motivate timestep-aware compliance and bounded substeps.
