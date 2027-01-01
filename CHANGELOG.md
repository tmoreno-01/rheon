# Changelog

## 0.49 · Crowded contacts and Restless Matter

* Add [Dense cages](docs/dense-crowds.md), hierarchical WebGPU contact queries, parallel group refits and separate face, link and cell loops. Keep Experimental Ultra resolution and material settings.
* Add [Rheon Grains](docs/grains.md) bounds, grab constraints, travelling pressure fronts and centreline capture for the tendrils of Restless Matter v.02.
* Exercise packed Ultra bodies, topology ordering, Grains interaction and viewport containment.

## 0.48 · Ultra surface stability

* Resist spurious fine-scale folds on experimental cages while allowing the whole body to squeeze, turn and expand.
* Parallelise repeated bounds, rotation and pressure measurements across 64 GPU lanes per body. Reuse face samples and omit unneeded edge box updates.
* Add a [GPU regression test](docs/ultra-stability.md) for sharp folds, lost compression, volume error, inversion and inter-body crossings.

## 0.47 · Contact response and physical Ultra meshes

* Extend Super squishy contact travel and lateral flow under compression. Keep the volume projection and inversion guard.
* Refine the boundary of geodesic volumes, increase Ultra sampling on tubes and blocks, and refit collision bounds in WebGPU.
* Add the [paired impact test](docs/squish.md). Aiming to Present V.40 selects Experimental by default.

## 0.46 · Physical topology and Rheon Grains

* Add conforming geodesic, swept and lattice solids. Use volume-weighted mass and incident volume weighting in the experimental Jacobi projection.
* Store offsets as integer words, pack adjacency once, share repeated local skin weights and exclude connected self-contact pairs with compact neighbour tables.
* Add on-demand surface and cutaway inspection of live cells, plus opt-in dispatch counters and an equal-load comparison.
* Add a separate cohesive grain solver with point deformation, cluster controls and verification fixtures.


## 0.1.0 — 2026-12-14

- Extract the existing CPU pressure-shell prototype into a standalone ES module.
- Add closed-surface validation and a small integration API.
- Add initial tests, a browser example, Critical Mass integration notes and a development roadmap.
- Explicitly document the current 2.5D contact and collision limitations.

## 0.2.0 — 2026-12-14

- Add an inflation-rounding control that gradually regularises irregular forms as they expand.
- Make high-softness presets retain more elastic motion through softness-aware damping.
- Broaden contact deformation across the support region to soften body-to-body compression.
- Add regression tests for high-rounding and rounding-disabled simulation stability.

## 0.3.0 — 2026-12-14

- Replace the surface-shell prototype with tetrahedral XPBD volume and edge constraints.
- Add pressure-driven volumetric scaling and inflation rounding.
- Add directional 3D vertex/triangle contacts, support-plane fallback and local edge-edge fallback.
- Add sampled self-collision, friction, restitution and adaptive substeps.
- Add angular/tangential damping and a strict-contact mode with an extra constraint iteration and per-frame contact refresh.
- Add support-plane contact fallback for overlaps missed by the local surface-triangle query.
- Add 3D bounds and volumetric regression tests.
- Document the CPU-first decision and GPU integration requirements.
