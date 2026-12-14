# Critical Mass integration notes

## Current source state

The current archived artwork is [Critical Mass v.17](https://github.com/tmoreno-01/thelab/blob/main/critical-mass/versions/v.17/index.html).

It loads [`interactive-screens/pressure-shell.js`](https://github.com/tmoreno-01/thelab/blob/main/interactive-screens/pressure-shell.js) and creates each body with:

```js
PressureShell.make(pos, data.surface, data.n)
```

The frame update calls `PressureShell.step(shells, dt, options)` after computing gesture charge, neighbour propagation, target scale and planar acceleration.

The current gesture path is already intended to affect inflation: cursor/hand influence is sampled into a charge value, propagated to nearby bodies, and used to raise each body's `goal`. The volume solver then aims for `V0 * scale^3`.

## Structural limitations visible in the current solver

The present implementation is a useful prototype, but it is not a full volumetric soft-body solver:

- Pair contacts are resolved in XY using support directions and a broad-phase circle bound.
- Z is clamped to a thin slab.
- There is no triangle-triangle continuous collision detection.
- There is no surface self-contact.
- Angular damping is a lightweight planar correction, not a full angular constraint system.
- The mesh stretch and volume constraints are solved positionally on the CPU.

These limitations are real in the source. They are plausible areas to investigate against the reported endless spinning, weak interaction response and lack of convincing squish, but they are **not a verified root-cause diagnosis**.

## Safe integration plan

1. Keep the current Critical Mass artwork version intact as a baseline.
2. Test Rheon independently against the included closed-mesh, volume-response, contact and finite-state tests.
3. Add a Critical Mass adapter that maps the artwork's existing `PressureShell` calls to the Rheon API.
4. Test the adapter in a new artwork version, not by overwriting v.17.
5. Only replace the solver after checking cursor/hand inflation, dense packing, body separation, rotation, frame time and desktop/mobile behaviour.

Rheon 0.1.0 is currently a packaged starting point for the same pressure-shell core. It does not yet resolve the Critical Mass issues.
