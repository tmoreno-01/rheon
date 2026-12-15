# Rheon

**LifeAfterLogic's volumetric soft-body engine for real-time interactive artwork.**

Rheon is developed as a reusable engine, with Critical Mass as its first serious application. It is an original tetrahedral XPBD solver and GPU compute/render path.

## Status

**Version 0.4.0 — volumetric XPBD refinement and experimental GPU-resident rendering.**

The CPU engine is Rheon 0.15.0. The WebGPU compute/render implementation is Rheon WebGPU 0.14. Both are used by Critical Mass V.38.

## What changed in 0.4.0

- Final collision resolution now runs after signed-volume acceptance, avoiding the previous ordering where the accepted gel pose could reintroduce overlaps after contact correction.
- Eight final bilateral surface/edge contact projections after gel acceptance, with a low-cost support-plane fallback for parallel face overlaps, near-field self-contact and multi-direction inside-mesh classification.
- Additional adaptive CPU substeps for highly compliant and fast-moving bodies.
- Independent travelling flex forces on structured arms and tubes, plus reduced extreme-softness shape memory and tetrahedral stiffness, so crossed forms can bend and wobble at their ends instead of moving as a rigid junction.
- Freeform gel preset uses lower volume retention, lower viscosity and spin damping, and more compliant movement.
- WebGPU blob rendering now uses a GGX microfacet BRDF, energy-conserving diffuse/specular response, Fresnel, hemispherical ambient light, contact occlusion, and studio softbox reflections.
- Higher-quality rendering retains optional 4× MSAA and more detailed specular response.

## API

- Default package entry: `rheon-soft-body` (CPU XPBD engine).
- Experimental WebGPU entry: `rheon-soft-body/webgpu`.
- The GPU solver keeps simulation and render buffers resident on the device; it does not read vertex buffers back to the CPU every frame.

## Current limitations

This is a developing real-time solver, not a claim of full Houdini Vellum parity.

- WebGPU is still experimental and needs validation on target browsers and graphics hardware. The GPU and CPU solvers are not yet numerically identical.
- Surface and edge-edge contacts are sampled and iteratively projected; this is not exact continuous triangle-triangle collision detection. Deep overlaps and extreme high-speed crossings still need stress testing.
- Self-collision is near-field sampled and can miss pathological folds.
- The WebGPU renderer uses analytic studio panels and contact occlusion rather than a full HDR environment map with ray-traced shadows.
- The initial mesh must be a closed, consistently oriented surface with a valid tetrahedral fill. Automatic centroid fan tetrahedralisation is only appropriate for star-shaped meshes; use explicit tetrahedra for production meshes.

## Development

- `npm test` runs the CPU test suite.
- `npm run check` syntax-checks both CPU and WebGPU JavaScript entry points.
