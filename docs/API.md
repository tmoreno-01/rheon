# API

Rheon 0.3.0 is an ES module:

```js
import Rheon from './src/rheon.js';
```

## `Rheon.createBody(positions, tetrahedra, surfaceTriangles)`

Creates a volumetric body from a flat XYZ position array, a flat tetrahedron-index array and a flat triangle-index array.

- `positions`: three finite numbers per vertex.
- `tetrahedra`: four indices per tetrahedron. Rheon validates non-degenerate elements and corrects their winding.
- `surfaceTriangles`: three indices per surface face. The surface must be closed and consistently oriented.
- Returns a mutable body with `pos`, `vel`, `center`, `scale`, `goal`, `charge`, `ax`, `ay`, `az`, `bound`, `measured`, `restVolume`, `tets` and `edges`.

Compatibility overload: `Rheon.createBody(positions, surfaceTriangles)` creates a centroid-fan tetrahedral fill. This is suitable only for star-shaped surfaces. Use explicit tetrahedra for non-star-shaped meshes or production artwork.

## `Rheon.step(bodies, dt, options?)`

Advances all bodies by `dt` seconds and returns the number of contact corrections.

The solver uses adaptive substeps based on velocity and contact thickness. A fixed outer timestep around `1 / 60` or `1 / 120` seconds is recommended.

| Option | Default | Meaning |
|---|---:|---|
| `iterations` | 3 | XPBD constraint iterations (2–7). |
| `soft` | 0.72 | Stretch compliance control; higher values are softer. |
| `spin` | 0 | Tangential/angular velocity damping. |
| `bulk` | 0.43 | Volume preservation strength. |
| `viscosity` | 0.22 | Velocity damping. |
| `rate` | 1 | Target-scale response rate. |
| `glob` | 0.28 | Shape regularisation contribution. |
| `rounding` | 0.72 | Inflation-driven radial rounding. |
| `wx`, `wy`, `wz` | 0.9, 0.3, 0.18 | Half extents of the 3D simulation bounds. |
| `friction` | 0.52 | Tangential contact friction. |
| `restitution` | 0.02 | Contact bounce. |
| `rebound` | 0.35 | Wall rebound; also contributes a small contact restitution. |
| `release` | 0.2 | Scales the contact reach for pressure-release behaviour. |
| `collision` | true | Enable 3D body contacts. |
| `strict` | false | Adds one solver iteration and refreshes body contacts every frame. |
| `selfCollision` | true | Enable sampled self-contact. |
| `drag` | 0.04 | Additional velocity damping. |

## Pressure and interaction helpers

- `Rheon.setTargetScale(body, scale)` sets a linear scale target.
- `Rheon.setTargetVolumeRatio(body, ratio)` sets target volume relative to rest volume; linear scale is derived using the cube root.
- `Rheon.setCharge(body, charge)` sets the charge control.
- `Rheon.setAcceleration(body, x, y, z)` sets XYZ acceleration.
- `Rheon.setPlanarAcceleration(body, x, y)` is the XY convenience form.

## Measurement and contacts

- `Rheon.volume(body)` returns signed volume in cubic world units.
- `Rheon.collide(a, b)` performs one 3D pair-contact pass and returns the number of corrections.
- `Rheon.backend` currently reports `cpu-xpbd`.
- `Rheon.capabilities` reports the implemented solver features.

## Implementation notes

The current contact pipeline combines directional support-point vertex/triangle contact, a 3D support-plane fallback and local edge-edge fallback for difficult overlaps. Contact velocity response applies friction and low restitution. Adaptive substeps reduce tunnelling risk, but this is not exact continuous triangle-triangle collision detection.

The CPU backend is intentional for this release. Critical Mass currently uses a WebGL render path; a separate GPU solver that requires per-frame readback may be slower than CPU XPBD for these relatively small meshes. GPU work should be benchmark-led and should ideally keep simulation and render buffers resident on the GPU.
