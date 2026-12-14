# Rheon

**A custom volumetric soft-body engine for real-time interactive artwork.**

Rheon is LifeAfterLogic's own physics engine. It is being developed as a reusable engine, with Critical Mass as its first serious application. It is not a wrapper around NeDO, and it is not intended to depend on another soft-body product.

## Status

**Version 0.3.0 — volumetric tetrahedral XPBD foundation.**

This is the first Rheon release that solves a genuinely volumetric tetrahedral mesh rather than treating the body as a surface shell.

## What is in 0.3.0

- Tetrahedral elements with per-element volume constraints.
- Unique volumetric edge constraints for stretch and shear resistance.
- Pressure-driven linear scale targets, with target volume scaling cubically.
- Inflation-driven radial rounding that blends irregular silhouettes towards a fuller profile.
- Three-dimensional vertex/triangle contacts, a 3D support-plane fallback and local edge-edge fallback for difficult intersections.
- Sampled surface self-collision, excluding adjacent topology.
- Contact friction and restitution.
- Adaptive time substeps based on surface velocity and contact thickness.
- Three-dimensional simulation bounds and body measurements.
- A CPU XPBD solver with an API designed to keep the engine independent from individual artwork pages.

## Current limitations

This is a serious new foundation, not a claim that Rheon is already equivalent to Houdini Vellum.

- The current solver is CPU-based.
- Surface contact is sampled (support-point vertex/triangle, support-plane and local edge-edge fallback); it is not exact continuous triangle-triangle collision detection.
- Self-collision is sampled and uses a local surface neighbourhood. It needs further stress testing on heavily folded meshes.
- The initial mesh must be a closed, consistently oriented surface with a valid tetrahedral fill. The automatic centroid fan is only appropriate for star-shaped meshes; use explicit tetrahedra for production meshes.
- GPU acceleration is not included in 0.3.0. Critical Mass currently renders through Three.js WebGL; transferring simulation results back from a separate WebGPU device every frame could cost more than it saves. A GPU backend should be added only with a benchmarked GPU-resident simulation/render path.

## Quick start

Rheon is an ES module and has no runtime dependencies.

```js
import Rheon from './src/rheon.js';

const positions = [
   .12,  .12,  .12,
  -.12, -.12,  .12,
  -.12,  .12, -.12,
   .12, -.12, -.12
];
const surface = [0,2,1, 0,1,3, 0,3,2, 1,2,3];

// For a star-shaped closed surface, Rheon can create a centroid fan.
const body = Rheon.createBody(positions, surface);

// Production integrations should pass their actual tetrahedral fill:
/// const body = Rheon.createBody(positions, tetrahedra, surface);

Rheon.setTargetVolumeRatio(body, 1.35);
Rheon.step([body], 1 / 120, {
  iterations: 3,
  wx: 1, wy: 1, wz: 1,
  friction: .5,
  selfCollision: true
});
```

## Run locally

Requires Node.js 20 or newer.

```sh
npm test
npm run check
```

Serve the repository root over HTTP to view the browser example.

## Relationship to LifeAfterLogic

- Critical Mass is the first artwork being migrated to Rheon. The artwork supplies its existing tetrahedral mesh directly to the engine.
- Flock and Pressure Field are not being migrated as part of this release.
- The standalone Rheon repository is the source of truth. The browser runtime copy in TheLab is kept in sync for deployment.

## Development priorities

1. Improve contact robustness and self-collision under large deformation.
2. Profile dense Critical Mass scenes in real browsers and tune mesh/iteration budgets.
3. Add a GPU backend only when end-to-end benchmarks show a real gain and the render path can avoid costly readback.

## Licensing

The repository is public, but no open-source licence has been selected. Public visibility does not grant permission to reuse or redistribute the code.
