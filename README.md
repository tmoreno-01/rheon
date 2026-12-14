# Rheon

**An experimental soft-body simulation project.**

Rheon is a standalone home for the pressure-shell and soft-body physics work being developed alongside LifeAfterLogic's interactive artworks. The aim is to evolve it into a reusable, well-tested simulation core rather than keep physics code buried inside individual artwork pages.

## Status

**Version 0.2.0 — inflation-rounding and jelly-response refinement.** This first release packages the CPU pressure-shell prototype currently used by Critical Mass. It gives the code a stable home, a small public API, tests, an example and an explicit development roadmap.

It is not yet a production-ready general-purpose soft-body engine, and this release does **not** fix the known Critical Mass behaviour by itself.

## What is in 0.2.0

- Closed triangulated surface initialisation and validation.
- Animated target volume, solved as a positional volume constraint.
- Compliant edge stretch and shape regularisation.
- Inflation-driven radial rounding, blending irregular silhouettes towards a fuller, softer profile as they expand.
- Reduced damping at high softness settings for a more elastic, jelly-like response.
- Broader, smoother support-contact distribution for more convincing squashing.
- Approximate body-to-body support contacts.
- Basic controls for target volume, charge and planar acceleration.
- Node test suite and a browser wireframe example.

## Current limitations

Be clear about what this version does and does not do:

- The volume constraint is 3D, but body-to-body contact is currently resolved in the **XY plane** using support directions.
- Z is constrained to a thin slab; this is a **2.5D** solver in its current use.
- There is no surface self-collision.
- There is no triangle-triangle continuous collision detection.
- Contact response is an approximation, not a Houdini Vellum equivalent.
- The solver is CPU-based and intended for relatively modest body counts.

These are known architectural limits, not things to hide behind a version number.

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
const triangles = [
  0,2,1, 0,1,3, 0,3,2, 1,2,3
];

const body = Rheon.createBody(positions, triangles);

// The argument is a volume ratio relative to the body's rest volume.
Rheon.setTargetVolumeRatio(body, 1.35);

Rheon.step([body], 1 / 60, {
  iterations: 5,
  wx: 1,
  wy: 1
});

console.log(Rheon.volume(body));
```

The public API and default options are documented in [docs/API.md](docs/API.md).

## Run locally

Requires Node.js 20 or newer.

```sh
npm test
npm run check
```

To view the browser example, serve the repository root over HTTP (ES modules do not work reliably from `file://`):

```sh
python -m http.server 8000
```

Then open `http://localhost:8000/examples/minimal.html`.

## Relationship to the LifeAfterLogic projects

- [Critical Mass v.18](https://github.com/tmoreno-01/thelab/blob/main/critical-mass/versions/v.17/index.html) currently loads the legacy `PressureShell` script and calls its `make()` and `step()` methods. See [the integration notes](docs/critical-mass-integration.md).
- [Flock v.23](https://github.com/tmoreno-01/thelab/blob/main/flock/versions/v.23/index.html) and [Pressure Field v.21](https://github.com/tmoreno-01/thelab/blob/main/pressure-field/versions/v.21/index.html) use a separate NeDO WebGPU tetrahedral simulation path. That implementation is not bundled into this initial Rheon release.
- The first Rheon source snapshot comes from [The Lab's pressure-shell module](https://github.com/tmoreno-01/thelab/blob/main/interactive-screens/pressure-shell.js).

The plan is to compare approaches properly and evolve the engine around the requirements of the artworks, not blindly transplant code between them.

## Development priorities

See [the roadmap](docs/roadmap.md). The important goals are reliable volume-driven inflation, convincing soft contact, stable separation, controllable angular motion, and predictable performance.

## Licensing

The repository is public, but **no open-source licence has been selected yet**. Until a licence is added, the code remains under its default copyright; public visibility does not grant permission to reuse or redistribute it.
