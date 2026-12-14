# API

Rheon 0.2.0 is an ES module:

```js
import Rheon from './src/rheon.js';
```

## `Rheon.createBody(positions, triangles)`

Creates a body from a flat XYZ position array and a flat triangle-index array.

- `positions`: at least four vertices, three finite numbers per vertex.
- `triangles`: triangle indices, three integers per face.
- The surface must be closed and consistently oriented. Each undirected edge must appear exactly twice, once in each direction.
- The function copies the supplied arrays into `Float32Array` and `Uint32Array` storage.

Returns a mutable body object. The simulation state is exposed for integration: `pos`, `vel`, `center`, `scale`, `goal`, `charge`, `ax`, `ay`, `bound`, and `measured`.

## `Rheon.step(bodies, dt, options?)`

Advances an array of bodies by `dt` seconds. Returns the number of contact corrections performed during the step.

Recommended starting point: fixed steps around `1 / 60` seconds, with smaller substeps for fast motion or strong pressure changes.

Options (all optional):

| Option | Default | Meaning |
|---|---:|---|
| `iterations` | 5 | Constraint/contact iterations (internally limited to 2–10). |
| `soft` | 0.55 | Stretch compliance control. |
| `spin` | 0.15 | Planar angular damping. |
| `bulk` | 0.55 | Volume-constraint strength. |
| `viscosity` | 0.45 | Velocity damping. |
| `rate` | 1 | Target-scale response rate. |
| `glob` | 0.28 | Shape regularisation blend. |
| `rounding` | 0.72 | Inflation-driven radial rounding, blended in progressively as the body expands. |
| `wx`, `wy` | 0.9, 0.3 | Half-width and half-height of the planar simulation bounds. |
| `strict` | false | Selects the stronger of the two approximate contact responses. |
| `drag` | 0.04 | Additional velocity damping. |
| `release` | 0.2 | Contact release adjustment. |
| `rebound` | 0.35 | Contact rebound response. |

## Pressure and interaction helpers

- `Rheon.setTargetScale(body, scale)` sets the linear scale target (clamped to 0.70–2.85).
- `Rheon.setTargetVolumeRatio(body, ratio)` sets a target volume relative to rest volume. Internally, volume scales with the cube of the linear scale.
- `Rheon.setCharge(body, charge)` sets the internal shape/charge control (clamped to 0–1.25).
- `Rheon.setPlanarAcceleration(body, x, y)` sets the body's XY acceleration.

## Measurement and contacts

- `Rheon.volume(body)` refreshes the body's centre and returns its signed volume in cubic world units.
- `Rheon.collide(a, b, strict?, release?, rebound?)` performs one approximate pair-contact correction and returns the overlap amount.

## Important implementation note

This API deliberately exposes the body state because the artwork integrations need to drive pressure and forces from external input. That also means callers can put the solver into unstable states. Keep inputs finite, use sensible target ranges, and substep large time deltas.
