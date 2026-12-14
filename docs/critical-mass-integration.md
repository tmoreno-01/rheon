# Critical Mass integration notes

## Rheon 0.3.0 integration contract

Critical Mass is the first artwork being migrated to the standalone Rheon engine. The artwork already generates a volumetric cage, including explicit tetrahedron connectivity and an outer surface triangle list.

The integration should create each body using:

```js
const body = Rheon.createBody(data.positions, data.tetrahedra, data.surface);
```

The visible skin must be driven directly from `body.pos`. Do not keep a separate, unsynchronised position array.

Each frame, the artwork calculates pressure, neighbour influence, gesture charge and target scale, then calls:

```js
Rheon.step(bodies, dt, {
  iterations: 3,
  soft,
  bulk,
  viscosity,
  rate,
  rounding,
  friction,
  restitution,
  wx,
  wy,
  wz,
  selfCollision: true
});
```

The Rheon repository is the source of truth. The browser runtime copy in TheLab must be copied from the same source revision whenever Rheon changes.

## Physics model

- Each tetrahedron has a volume constraint.
- Unique tetrahedral edges resist stretch and shear.
- Target linear scale controls target tetrahedral volume cubically.
- Inflation rounding blends the rest radial profile towards a rounder profile as the body expands.
- 3D contact combines directional support-point vertex/triangle queries with a support-plane fallback and local edge-edge fallback.
- Sampled self-collision excludes the vertex's immediate surface neighbourhood.
- Contact velocity response provides friction and low restitution.
- Adaptive substeps increase temporal resolution when surface velocity is high.

## Known limits

Rheon 0.3.0 is not a full Houdini Vellum equivalent. Exact continuous triangle-triangle CCD, robust arbitrary non-star-shaped tetrahedralisation, and a GPU-resident solver/render path remain future work. The current engine is CPU XPBD and must be profiled with the actual Critical Mass population and browser before increasing mesh resolution or solver iterations.

