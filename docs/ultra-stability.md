# Ultra cage stability in Rheon WebGPU 0.48

A single 0.47 Ultra sphere developed a corrugated surface as it rebounded after a squeeze. It kept its volume to within 0.09% and all its tetrahedra retained positive volume. No other body, wall, fur or render mesh was needed to trigger the problem. Checking for crossings and lost volume alone missed it.

![The two cages start alike and compress strongly. At frame 50 the old cage has serrated ridges and the new cage has a smooth exterior.](ultra-rebound.png)

The diagram plots the simulated vertex positions and faces in the pulse test. Both rows use the same orthographic projection. Face shading and edge outlines show the physical triangles.

## Physical change

During setup, each surface vertex gets the mean of its outgoing rest edges, expressed in the dual basis of the rest covariance. Each oriented incident triangle contributes exactly one outgoing edge. The rest coordinates are centred over the surface vertices. For a vertex with rest position r, let Lr be its mean neighbour position minus r. With rest vectors R and current centred positions X as columns, the expected differential is

    A Lr = (X Rᵀ) (R Rᵀ)⁻¹ Lr

Only the rightmost product is precomputed. The left product is already part of the rotating frame fit. During Pressure Field deflation the dual vector follows the inverse transpose of the changing material axes. Singular rest fits skip this constraint.

The solver adds a local correction proportional to Lx − A Lr and damps the corresponding relative displacement over the step. A translation, a rotation, uniform inflation or even an affine squash contributes zero in exact arithmetic. Short alternating folds produce large residuals. The gain ramps with the number of surface faces. The projection acts on the experimental simulation vertices before contact, with the same displacement limit as the other elastic terms. Classic has no new bending constraint. Physical and display subdivision stay independent.

Each repeated bounds and material fit uses a 64-lane reduction per body. The rotation, rate and volume terms share a vertex walk. The elastic pass gathers the pressure gradient and bending terms together. Only edge-pair passes request the full set of edge bounds. Contact checks, volume protection and the 2,000-triangle Ruffled Ultra cage remain enabled.

## Reproduction

Serve the repository over localhost. Open [the test](../tests/ultra-contact.html) in a WebGPU browser. To reproduce the baseline, use the same fixture with the WebGPU module from 03be565 and append `?report`. Try `?steps=1&iterations=6` for a single substep with more projection passes.

The fixture uses Super squishy, 50 frames at a simulated 60 Hz, two substeps and a total iteration budget of four per frame. The pulse starts with a compressive velocity along X and outward velocity along Y and Z. The wall and pair start with translation only. Each row reports the worst single-body frame for each metric. A sharp edge has adjacent outward face normals more than 45° apart. P95 is the 95th percentile of those angles. Compression is the maximum fractional loss of width along X.

| Test | Sharp edges 0.47 → 0.48 | P95 0.47 → 0.48 | Peak compression 0.47 → 0.48 | Max volume error 0.48 |
| --- | ---: | ---: | ---: | ---: |
| Free rebound | 1,047 → 0 | 94.4° → 11.5° | 53.8% → 53.9% | 0.09% |
| Wall | 1,517 → 0 | 88.4° → 8.8° | 38.0% → 45.1% | 0.31% |
| Head-on pair | 359 → 0 | 59.9° → 11.7° | 45.8% → 56.3% | 0.17% |

The same three tests with one substep and six passes per frame ran for 55 frames each. No edge exceeded 45°. Peak compression was 52.9% on free rebound, 41.6% at the wall and 54.3% in the pair. The largest volume error across those runs was 0.74% when rounded up.

No measured tet inverted and the independent edge-triangle test detected no crossings between the two bodies. These limits test smooth spheres under specific loads. A deliberately folded, deflated shape or a rest mesh with sharp corners requires separate tolerances. A discrete test can miss crossings between samples. Chromium used software Vulkan for WebGPU. Do not extrapolate frame rates to an installation GPU.

## Performance check

For the head-on pair, open `?m=pair&steps=1&iterations=6&frames=45&report`. Measure the time to await the simulation step and batched readback, excluding the first frame and the independent mesh analysis. Run the two versions sequentially, then reverse their order.

| WebGPU version | First comparison | Reverse order | Mean | Maximum sharp edges | Maximum volume error |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.47 | 529 ms | 441 ms | 485 ms | 646 | 8.10% |
| 0.48 | 388 ms | 418 ms | 403 ms | 0 | 0.23% |

The mean step took 17% less time on this two-CPU software Vulkan environment. The individual differences ranged from 5% to 27%. This small sample does not predict hardware GPU performance, exhibition frame pacing or the cost of rendering fur. For installation checks, test all three pieces at the target display resolution and full body count, with tracking enabled.

## References and design choices

* SideFX documents [tetrahedral stretch and volume constraints](https://www.sidefx.com/docs/houdini/nodes/sop/vellumconstraints.html) separately. The [Vellum solver](https://www.sidefx.com/docs/houdini/nodes/sop/vellumsolver.html) also discusses how residual error can concentrate after an incomplete solve. Here we keep the existing volume and contact stages and constrain the surface residual directly.
* The [NVIDIA FleX manual](https://docs.nvidia.com/gameworks/content/gameworkslibrary/physx/flex/manual.html) describes separate bending control through longer-range connections. Rheon reuses the oriented triangles and fitted bulk deformation, avoiding extra springs and rest-length tuning.
* Müller et al., [Position Based Dynamics](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf), discuss damping relative motion. Here the removed velocity field also includes affine stretch, so compression and reinflation can continue.
* Macklin et al., [Small Steps in Physics Simulation](https://matthias-research.github.io/pages/publications/smallsteps.pdf), motivate checking substeps separately from projection counts. The regression test exposes both controls.
