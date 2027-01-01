# Rheon Grains 0.2

Grains is an experimental WebGPU solver for deforming an indexed, closed mesh from inside. It runs independently of the tetrahedral Rheon solver. Restless Matter uses this backend. There is no CPU simulation fallback.

## Quick start

Load `src/rheon-grains.js` as a browser script, or import it for its side effect. The API lives on `globalThis.RheonGrains`.

```js
import './src/rheon-grains.js';

const adapter = await navigator.gpu.requestAdapter();
if (!adapter) throw new Error('WebGPU adapter unavailable');
const device = await adapter.requestDevice();

// Both arrays describe the original high-resolution triangle mesh.
const mesh = {positions: packedXYZ, indices: triangleIndices};
const model = RheonGrains.prepare(mesh, {
  spacing: .14, clusterSize: .52, seed: 42, distribution: 'uniform'
});
const sim = RheonGrains.create(device, model);
const index = device.createBuffer({
  size: triangleIndices.length * 4, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST
});
device.queue.writeBuffer(index, 0, Uint32Array.from(triangleIndices));

function frame(dt, renderPassDescriptor, pipeline, pointers = []) {
  const encoder = device.createCommandEncoder();
  sim.step(encoder, dt, {
    force: 8, frequency: 5, recovery: 18, damping: 4,
    glue: .6, bridge: .25, volume: .25, pointers
  });
  const pass = encoder.beginRenderPass(renderPassDescriptor);
  pass.setPipeline(pipeline);
  pass.setVertexBuffer(0, sim.surface);
  pass.setIndexBuffer(index, 'uint32');
  pass.drawIndexed(triangleIndices.length);
  pass.end();
  device.queue.submit([encoder.finish()]);
}
```

Call `step` once per queue submission per instance. The time delta is in seconds. Controls are uploaded once for the frame. The frame is split into at least the requested number of substeps, each at most 1/120 s. Deltas above 1/15 s after scaling are capped to avoid a backlog on tab restoration. A zero delta refreshes just the render buffers.

`create(device,mesh,options)` also performs preparation directly. The returned handle includes `count`, `spacing`, `vertexCount`, `clusterCount`, `clusters`, `linkCount`, `rest`, `surface`, `particles`, `constraints`, `reset()` and `destroy()`. Reset restores rest coordinates, live bonds, zero velocities and phase. Destroy the previous handle when changing a mesh or disposing a scene. The caller owns its device, index buffer and render pipeline. Cache the prepared data, or prepare it in a worker, if regenerating the same artwork.

## Surface and simulation data

- `surface` is an interleaved vertex buffer. At byte offset 0, `float32x4` gives position xyz and nearest rest cluster ID. At offset 16, `float32x4` gives a unit normal and signed relative mean edge extension. The stride is 32 bytes. Preserve the original triangle indices and use a separate buffer for UVs and colours.
- `particles` is a 16-byte-stride buffer of positions xyz and cluster ID. These are the simulated particles. Each integer ID is encoded as a float for a vertex input.
- `constraints` stores directed entries `[neighbour, restDistance, multiplier, alive]` in row order. The first two fields of `model.meta` at stride 4 give begin/end offsets in entries. Each bond has two directed entries. Divide broken-entry counts by two.
- Readback is unnecessary for normal rendering. The GPU buffers support copying into a staging buffer for diagnostics.

## Mesh preparation

Use consistently wound, nonintersecting, watertight triangles. Every vertex must belong to a face. Near-coincident UV seam vertices are welded for connectivity. Disjoint components use separate glue graphs and independent skin bindings. An enclosed shell at odd nesting depth defines an empty cavity. Avoid touching shells, overlapping solids, open borders or nonmanifold meshes. Scanline parity can catch some open inputs but is not a complete mesh validator.

- `spacing` sets nominal nearest-neighbour separation in mesh units. The default is 0.14 for objects with a radius around 1. Use at least several spacings across narrow features. A component yielding fewer than four grains is rejected. Halving spacing typically costs eight times as many particles.
- `clusterSize` sets the approximate linear size in mesh units. Smaller clusters expose more inter-cluster contacts. `distribution` selects `uniform` for farthest-point seeds with two centroid relaxations, `random` for random distinct seeds or `grid` for cells. `seed` repeats the jittered volume scatter and seed choices.
- `flipNormals` reverses the default automatically outward orientation. Render face culling still uses the original index order.

The volume fill intersects a staggered body-centred cubic lattice with odd/even triangle scanlines, applying small random offsets before the inclusion test. The spacing is approximately uniform. Local rest neighbours within 1.72 spacings form glue bonds.

Point deformation uses up to 16 nearby particle displacements per vertex. At bind time, a regularised, spatially weighted affine fit produces scalar coefficients. They reproduce translation exactly to floating-point accuracy and approximate rotation, shear and stretch. Excessive extrapolation near under-resolved features blends towards positive distance weights. A compute pass applies the displacement coefficients to the original vertices. A second pass derives normals and strain from the resulting triangles. The render mesh has no independent procedural wobble.

## Runtime controls

Options passed to `create` supply defaults. Per-frame values in `step` override them for that frame.

| Key | Default | Behaviour |
| --- | ---: | --- |
| glue | .8 | Intra-cluster bond strength, 0–1 |
| bridge | .4 | Inter-cluster bond strength, 0–1 |
| attraction | .2 | Short-range cohesion, 0–1 |
| friction | .25 | Tangential contact limit, 0–1 |
| damping | 3 | Exponential velocity decay per second, 0–60 |
| volume | .45 | Local rest-density projection, 0–1 |
| recovery | 10 | Rest-position acceleration coefficient per second squared, 0–300 |
| force | 4 | Internal acceleration scale, 0–100 |
| frequency | 3 | Spatial angular frequency in inverse mesh units, 0–50 |
| speed | 1 | Internal phase rate, 0–24 |
| gravity | [0,0,0] | Optional constant acceleration |
| breaking | 0 | Positive extension ratio at which to break a link, 0 disables |
| reform | 0 | Allow healing inside this absolute strain window, 0 disables |
| substeps | 2 | Minimum substeps per frame, 1–12 |
| iterations | 4 | Jacobi projections per substep, 1–12 |
| timeScale | 1 | Simulated time per elapsed second, 0–4 |
| pointers | [] | Up to 32 interactions in solver space |

Each pointer accepts `{x,y,z,radius,strength,vx,vy,vz}`. Omit z for an XY projection through the volume. Positive strength repels and negative attracts. Velocity entrains nearby particles, with a smooth spatial falloff. The velocity components are in mesh units per second.

## Solver and limitations

An animated sum of transverse Fourier modes drives internal acceleration without gravity. Each mode is divergence-free in its field coordinates. Drag and independent rest tethers counter free drift. Glue uses relaxed, compliant XPBD distance projections. Cluster membership changes only bond compliance. There is no rigid cluster transform. At the start of each substep, overstretched bonds may break and inactive rest neighbours may reattach. Keep `reform` lower than `breaking` to prevent chatter.

Particle contacts use a GPU spatial hash, coordinate checks for hash collisions, and a buffered neighbour list shared across two iterations. Its safety margin covers the maximum relative projection in one iteration. A crowded particle whose list overflows falls back to an exhaustive search. Friction bounds the tangential correction by normal penetration. Optional position-based fluid density constraints preserve local bulk relative to each particle's initial same-body neighbourhood. Distinct bodies can still collide and attract one another.

This is a sampled material model. Volume preservation is approximate. Thin walls, very narrow gaps, or nearby folds within one connected component can share skin influences or glue across the gap. Contacts act on particles, so visible skins can overlap when spacing is coarse. Glue failure does not cut render triangles. No automatic remeshing, exact surface collision detection, or arbitrary external solid colliders are included. Test the intended mesh, scale and frame rates on installation hardware.

## Frame and gesture controls in 0.2

Use `bounds: {x: 3, y: 1, padding: .10, rebound: .48}` in step options to surround a scene with screen-aligned soft walls. Width and height are half-extents about the origin. A nonpositive extent disables its axis. Approaching grains feel progressive inward pressure. At the limit, projected grains reverse the outward velocity component, preserving lateral slide. The deformed surface has a separate inset before normals are calculated. A zero-duration step refreshes the surface after a paused resize.

Pass `{x, y, anchorX, anchorY, radius, grip}` for a damped grab around a rest-space patch or `{x, y, radius, strength, front}` for a pressure pulse. Advance the nonnegative front distance each frame to carry the pulse through the material. Restless Matter uses the same front for the luminous response.

A mesh can supply a packed `Float32Array` called `capture` with one xyz guide point per render vertex. Each vertex keeps its original rest coordinates, and samples displacement at the guide point in the same component. Restless Matter uses this to share displacement across the width of each fine tendril. Set `bindingDamping` between 0 and .98 to taper distant influences and regularise extrapolation when preparing a thin volume. Omit both for ordinary affine binding.

## Checks

`node --test tests/grains.test.js` checks a torus, nested cavity, disjoint bodies, reproducible distributions, symmetric links, affine bindings and invalid input. Serve the repository from localhost or HTTPS and open `tests/grains-gpu.html` on a WebGPU browser for a two-body movement, gesture, breakage, release, reset, grab, pressure pulse and frame containment check. GPU timing depends on the machine.
