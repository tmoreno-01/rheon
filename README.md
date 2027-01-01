# Rheon

**LifeAfterLogic's volumetric soft-body engine for real-time interactive artwork.**

Rheon is developed as a reusable engine, with Critical Mass as its first serious application. It is an original tetrahedral XPBD solver and GPU compute/render path.

## Status

Aiming to Present V.42 uses two simulation paths. Both require WebGPU.

* Ruffled v.70, Pressure Field v.55 and Chain Reaction v.72 default to Experimental Rheon, Standard physical resolution and Super squishy. [Rheon WebGPU 0.49](docs/dense-crowds.md) adds Dense cages and hierarchical collision queries. It retains [bending and strain-rate control](docs/ultra-stability.md) to the [tetrahedral cages](docs/topology.md). Switch between the actual surface and an interior cutaway with Show Rheon cage. The separate surface subdivision setting only changes rendering.
* Restless Matter v.02 uses a pulsing jellyfish, interactive tendrils and frame constraints. It runs [Rheon Grains](docs/grains.md), a cohesive volumetric particle solver with rest-bound point deformation. Its solver, velocity, contacts and rendering data stay on the GPU after the initial bake.

See the [contact comparison](docs/squish.md) and [0.46 audit and benchmark protocol](docs/cage-audit.md). Both new workflows are experimental. Start with Standard or the default grain spacing and test on the installation computer.

## Playground and contact tests

Serve the repository over localhost or HTTPS and open [Rheon Playground](examples/playground.html) in a WebGPU browser. Drag across the stage to push and inflate. Compare the free scene with the loaded corner, change pressure, gravity, friction, material and lighting, then reset to the same layout. Submitted frames per second count accepted queue submissions. This is not a display timing measurement.

WebGPU 0.24 evaluates signed distance directly against the deformed triangles inside the candidate boxes. Ambiguous closest features use a parity check. This avoids a voxel grid per balloon. Distances are sampled at simulation substeps, so fast motion can still tunnel. Edge intersection checks remain enabled.

When fallback separation is necessary the solver accumulates the mass-weighted reactions of every crossed surface instead of choosing a neighbour by index. A bounded directional compression lets a corner give under load. After a failed step, the solver defers translation of blocked vertices to the whole cage. If the simultaneous update cannot advance, a GPU thread works on the affected body in its unused output buffer. It tries a quarter step and then, only if needed, a sixteenth step. Each attempt allows up to eight sequential sweeps of the local length and signed volume constraints, exiting early when feasible. Wall-facing gradients exclude blocked coordinates. A final validation checks the length and orientation bounds before the corrected pose is used. A failed retry retains the existing conservative fallback. The fallback can still engage on untested geometries.

Check [loaded corner](tests/loaded-corner.html?stress) and [balloon motion](tests/field-motion.html?stress) after changes. Both include release and track surface movement separately from centre translation. These are five-body regression scenes, not an exhibition hardware benchmark.

## What changed in 0.23

Breathing Room separates the linear velocity and fitted angular velocity of each balloon from local deformation. A least-squares rotation fit stabilises thin shapes. Small residual vibrations dissipate faster than impacts. The current carries each centre while contact, pressure and gesture loads can still deform individual vertices. Pressure cycles advance on accepted simulation time, with a smooth slope at cycle boundaries.

Swell and Breathing Room track directional shortening along the surface mesh. A change in compression feeds a damped wave across connected edges. Two GPU buffers separate the prior wave from the new one. The rendering skin can crease even when inflated, with narrower contact folds giving way to larger fibre-aligned folds as a balloon loses pressure. This is a display layer and does not add collision triangles. Soft Orbit applies its strain response to the fur carrier.

Run `tests/field-motion.html` for a seeded five-shape field with a sweeping gesture. Use `?still&stop=22` to check the same shapes with movement, contact and pressure cycling disabled. Test with a WebGPU browser over HTTPS or localhost.

For the two-input stress cases, append `?stress` to either `tests/field-motion.html` or `tests/loaded-corner.html`. These run at pressure 2.4 and 6 respectively. They exercise 144 held frames followed by 36 release frames with a 22 ms timestep. The field test tracks centre travel and the loaded corner test subtracts translation before checking the deformation of the four loaded shapes. These small scenes catch regressions but cannot certify all possible configurations.

## What changed in 0.22

Critical Mass builds each cross from welded cells with six tetrahedra per cell. This gives a bent arm internal support along its length. The old hub connected every triangle directly to the centre. Rheon now projects edge crossings back onto the incident face, distributes the reaction across its vertices and limits local strain before testing the entire body. Critical Mass splits longer, high-pressure interaction steps in two. When the first separation attempt meets a wall, a sufficiently full cage can give up to 3.8% of its linear size while retaining the pressure target. The final rollback remains a safety measure for unresolved contacts. A zero acceptance fraction in a snapshot means the proposed deformation was rejected even if the centre moved.

At rest, smoothing curved surfaces introduced force on the arms. The new solver removes that curvature force and the timed whole-body impact squeeze. Pressure Field uses extra skin detail within a triangle budget, with folds driven by pressure loss and local strain. These render folds do not create separate collision faces.

### Reference points

| System | What matters here |
| --- | --- |
| [NeDO Web Sim 0.5.0](https://registry.npmjs.org/nedo-web-sim/-/nedo-web-sim-0.5.0.tgz) in Flock v.38 | Stable Neo-Hookean tetrahedra, local step truncation and feature contacts. The Super Squishy test compares the width over 60 frames against a recorded NeDO sphere squeeze. It tests one load and shape. |
| [SideFX Vellum](https://www.sidefx.com/docs/houdini/nodes/sop/vellumsolver.html) | Alternating constraint and collision passes help a growing object transfer pressure through a group. [Volume-based mass](https://www.sidefx.com/docs/houdini/nodes/sop/vellumconstraints.html) keeps mesh detail from defining weight. |
| [PhysX FEM](https://nvidia-omniverse.github.io/PhysX/physx/5.4.1/docs/SoftBodies.html) | Separate simulation and collision tetrahedra allow different resolutions. Rheon uses one tetrahedral cage with a collision surface and subdivided display skin. |
| Rheon WebGPU | Parallel Jacobi constraints, pressure and bounded contact impulses run on the GPU. A finite pass budget can leave residual overlap or shorten a step during severe compression. |

## WebGPU 0.22

All three works and Aiming to Present v.19 share the ten profiles in `rheon-soft-body/materials`. The host passes the selected profile to the solver. Each artwork keeps its own interaction and visual settings.

- At upload, each node gets a quarter of the volume of each incident tetrahedron, or the supplied `masses`. The total comes from `mass`, the sum of `masses`, or rest volume in that order. We limit extreme mass ratios to 0.125–8 times the scene median. Inflation preserves material mass. The `weight` control (0.5–2) scales resistance to applied forces and wall response time.
- Contact samples accumulate a common normal for each touching pair. Two parallel velocity projections distribute impact and expansion using opposing mass shares. Degree weighting limits summed impulses in packed clusters. Correcting centre velocity separately keeps local compression and shear. This is an approximate centre impulse model and does not solve full angular momentum.
- Wall contact accumulates normal compression over multiple steps with bounded friction. The loaded face slows first. Flock uses two smaller steps for long frames with one readback, inspired by [Small Steps in Physics Simulation](https://matthias-research.github.io/pages/publications/smallsteps.pdf). See also [Detailed Rigid Body Simulation with XPBD](https://matthias-research.github.io/pages/publications/PBDBodies.pdf) for velocity-level impact response.

- `soft` ranges from 0 to 4.5 and controls edge compliance, resistance to shear and recovery toward the rotated rest shape. `bulk` ranges from 0.16 to 0.475 and controls whole-piece volume recovery.
- Each elastic pass measures the deformed surface after the preceding contacts. Pressure acts along the surface volume gradient. Blocked vertices suppress pressure into their contacts, allowing exposed parts of the shape to expand. A fraction of the contact displacement spreads to adjacent surface vertices.
- The solver limits requested volume to a share of the chamber when several areas inflate together. A rejected deformation can still contract uniformly, preserving normalized strain and signed tetrahedral volume.
- Gesture points use stable keys and optional millisecond timestamps for swept contact. A direct hit starts a continuous ramp in log radius. Its speed depends on free space and recent compression. When a contact blocks one deformation it no longer switches off the pump. Release includes a short grace period and exponential decay. Contact transfers force without propagating inflation.
- Elastic gel uses the earlier 2.2 softness profile. Above 2.2, progressively relax shear and rotational recovery, apply more of the gesture locally and limit excessive strain. Classic jelly preserves the old 3.3 setting. Super squishy uses 4.5. The extra range weakens the rest spring and shear constraints while preserving pressure and inversion correction. Local support ramps back up at large distortions. Compare `tests/super-squishy.html?preset=classic` and `?preset=extreme` using the same impulse. The unparameterized test retains the historical NeDO reference. The reference check uses a 60-frame Living jelly impulse on a double-layer sphere at jelly 1.15. The artwork presets add compliance and retain tangential movement for longer.
- Pass `field` with `enabled`, `clock` (seconds), `seed`, `collapse` (0–1) and `frequency` (0–2) to select push-only interaction and autonomous pressure. With `enabled` false the target stays at 0.72. The optional body vectors `collapseAxis` and `collapseNormal` specify the retained length and flattened direction in material space. They must be independent. The solver orthonormalises them at upload. The three principal stretches multiply to one before uniform scaling. A bounded fraction of the inward velocity continues through deflation. The surface then responds to pressure, flow and contact without a prescribed twist or bend. Omit `field` for direct inflation.
- GPU body-pair lists narrow the contact search. A parallel per-vertex strain check limits the accepted fraction for each body. A two-pass segment–triangle check first attempts to slide the deformed cage clear. A remaining conflict rejects intersecting distortion while retaining contraction and wall-constrained sliding. This lets a body release pressure while pushing clear of a jam. Start with disjoint cages. Critical Mass also projects strained tetrahedra locally when a body spans the chamber and checks pairs affected by rollback a third time. A longer contact cascade, fast tunnelling or a smoothed skin outside its cage can still produce overlap.
- `wallBounce` ranges from 0 to 1 and defaults to 0.66. The solver records incoming wall speed separately on each screen axis. It preserves sliding velocity and consolidates impacts across multiple nodes of the same body. Centre motion and internal damping are independent.
- Chain Reaction and Pressure Field use local gestures, pressure changes and contact impulses to deform the cage. The Critical Mass skin deepens locally concave, compressed regions. Pressure Field estimates slack from directional edge shortening as pressure drops. The renderer adds no clock-driven ripples.
- Extra surface subdivision increases visible detail independently of the physical cage. Both canvas artworks reuse skin weights for identical mesh connectivity and cap requested levels at high populations. Flock handles fine mesh detail and fur in its own renderer.

A short temporal filter smooths the visible skin. Collision detection uses the current cage. The display path allows at most two outstanding submissions.

The design draws on SideFX's [Vellum pressure and tetrahedral constraints](https://www.sidefx.com/docs/houdini/nodes/sop/vellumconstraints.html), [interleaved collision passes](https://www.sidefx.com/docs/houdini/nodes/sop/vellumsolver.html) and [surface refinement](https://www.sidefx.com/docs/houdini/nodes/sop/vellumpostprocess.html). Rheon implements its own GPU solver.

## API

- Default package entry: `rheon-soft-body` (CPU XPBD engine).
- Experimental WebGPU entry: `rheon-soft-body/webgpu`.
- The built-in WebGPU renderer keeps vertices on the device. For an external renderer, use `createRheonGPU(null, objects)` and await `step(options)` once per simulation frame. Each object supplies a shell, optional initial velocity, and per-node forces with masses. Flock reads one batch of positions and velocities per completed step for its separate fur renderer. Simulation stays on WebGPU.

## Current limitations

This is a developing real-time solver, not a claim of full Houdini Vellum parity.

- WebGPU is experimental and needs validation on target browsers and graphics hardware. The GPU and CPU solvers are not yet numerically identical.
- Surface and edge-edge contacts are sampled and iteratively projected; this is not exact continuous triangle-triangle collision detection. Deep overlaps and extreme high-speed crossings still need stress testing.
- Self-collision is near-field sampled and can miss pathological folds.
- The WebGPU renderer uses analytic studio panels and contact occlusion rather than a full HDR environment map with ray-traced shadows.
- The initial mesh must be a closed, consistently oriented surface with a valid tetrahedral fill. Automatic centroid fan tetrahedralisation is only appropriate for star-shaped meshes; use explicit tetrahedra for production meshes.

## Development

- `npm test` runs the CPU test suite.
- `npm run check` syntax-checks both CPU and WebGPU JavaScript entry points.

Serve the repository on localhost and open the WebGPU checks in a supported browser.

- `tests/webgpu-smoke.html` compiles the shaders and exercises both render quality levels.
- `tests/gel-response.html` compares normalized axial deformation at five softness values for the same compressed test mesh.
- `tests/gel-recovery.html` checks signed volume, strain, impacts and recovery over 240 frames. Diagnostic snapshots are disabled in the artwork.
- `tests/pressure-sources.html` verifies local inflation, monotonic release and identical automatic targets with and without gestures.
- `tests/corner-release.html` starts with a crossed pair at a wall and checks motion and pressure recovery at zero friction in both modes.
- `tests/living-jelly.html` compares the time and magnitude of compression and rebound against a recorded Flock impulse response.
- `tests/balloon-cycle.html` checks a round-ended tube for sustained flattening, rejected deformation steps and rapid refill.
- `tests/wall-rebound.html` compares left and right impacts with bounce disabled and enabled, including tangential travel.
- `tests/weighted-contact.html` checks mass ratios, momentum and kinetic energy against free flight, overtaking impacts and a growing chain at the wall.
- `tests/loaded-corner.html` drives four shapes including a cross into a shallow corner and checks deformation separately from centre movement over 113 frame transitions.
- `tests/super-squishy.html` compares a two-substep squeeze against the archived NeDO jelly setting at 1.40.

### WebGPU material response (0.27)

The profiles exported by the materials module now supply six additional normalised controls. They can also be set directly on the frame options. Changes apply without rebuilding the cage.

| Option | Effect of increasing it |
| --- | --- |
| hardening | Taut edges resist extension and the material recovers more strongly from large shear. |
| buckling | Compressed surface edges yield sooner. The embedded skin folds along local directional shortening. |
| redistribution | A blocked pressure correction moves more of the exposed surface. |
| coupling | A local collision transfers more displacement to adjacent vertices and the centre. |
| intake | Air flows in faster when commanded volume increases. |
| exhaust | Air flows out faster when commanded volume falls. |

External force-driven bodies use the first four controls. Fur follows the cage. The two air controls are for pressure-driven bodies only. The field reserves resting core volume before sharing spare chamber space. The limit is a geometric estimate and cannot guarantee a feasible arrangement of every shape.

Serve the repository over localhost and open `tests/packed.html` in a WebGPU browser. The test measures vertex inclusion in neighbouring tetrahedra, volume error relative to the commanded size, recovery, signed cell volume and motion in twelve crowded cages. Inclusion samples do not count all possible edge or display-skin intersections. The strain-based render folds do not add collision geometry.

Use `tests/packed.html?matched` for the lower fixed brush target of 1.16. The normal test requests 1.376, deliberately exceeding the estimated capacity of this particular chamber. The audit requires peak scale above 1.10, mean loaded volume error below 4%, recovery error below 1%, fewer than 0.2% of sampled vertices inside another cage, fewer than eight fully rejected body steps and no completely stationary cages during the sweep. These are regression limits for this fixture only. `tests/valves.html` compares filling and venting at two conductance settings and verifies both reach the same resting sizes.

### Impact and bending in 0.29

The velocity transfer pass weights the impact toward the loaded side about the mass centroid. Net linear impulse is unchanged by this weighting. The wall response also loads the leading side. Pressure Field keeps rotational damping separate from internal damping and dissipates small residual motion faster than large deformations.

The frame option `flow` (0–2) scales drag on the centre velocity of a body. The artwork default is 1. External solvers default to 0 unless requested. Zero leaves cursor and collision response enabled. This is a bounded drag model, not a fluid solve. Render folds use a minimum directional shortening threshold on taut skins. Travelling waves can modulate existing folds but cannot cut new ones into an unstrained surface.

- `tests/bending.html` compares a glancing collision against a free-flight control using RMS relative surface edge strain over 150 frames.
- `tests/field-motion.html?gesture` sweeps a single cross without ambient motion or pressure cycling. It checks that local motion decays after release.
- `tests/field-motion.html?still&stop=22` checks for self-excited deformation at rest.

The WebGPU renderer filters vertex normals and computes slopes of compressed folds over each cage's welded edge neighbourhood before interpolating onto the display surface. Frame settings include `metallic`, `clearcoat`, `scatter` and `grain` (0–1), plus `roughness` as an offset. Clearcoat uses a second GGX lobe. Scattering uses a wrapped diffuse approximation. No ray tracing or volumetric transport is performed.

### 0.30 contact and frame timing

Responsive mode keeps one simulation step when a pointer enters or leaves the screen. Strict high-pressure scenes reserve two steps at intervals of 12 ms or longer. Explicit two-step external solvers remain supported. Compute dispatches now share a pass until a clear, transfer or draw needs the encoder. Inflation uses a bounded growth increment and a second separation attempt before reverting a crossed proposal.

The displayed Loop skin follows the accepted position in the same frame. For each contact, the renderer blends the local patch toward the original triangle with coefficients derived from its subdivision tree. The rest of the skin uses smooth weights. This requires the four-child triangle order used by buildSkin. It does not guarantee that all possible drawn triangles stay separate.

- `tests/contact-skin.html` measures the minimum horizontal background gap near the centre of two expanding objects in nine framebuffer samples. The test reads the texture directly. A zero pixel gap alone cannot establish absence of intersection.
- `tests/loaded-corner.html?stress` checks signed tetrahedral volumes, edge/triangle crossings between accepted cages, rejected moves and deformation stalls. It logs median and 95th percentile time for a submitted frame including diagnostic readback, excluding the first eight steps and the release. This is not exhibition FPS.

### 0.33 material response

See [Super Squishy tests and design notes](docs/pressure-recovery.md) for physical movement, deformation and recovery checks. The presentation filter introduced in 0.32 is unchanged.

### 0.34 contact clearance and Super Squishy

Super Squishy now yields more under moderate shear and regains support near rest and under large strain. The signed volume guard stays active. Ruffled uses these mechanics through the external force API.

The canvas renderer in Chain Reaction and Pressure Field measures opposing support points on the filtered cages. Each body stores up to six local separating planes. A smooth clamp on the final subdivision vertices keeps the rounded surfaces on their respective sides, with the shading normal following the flattened patch. The query starts before physical contact and adds no CPU readbacks. Deeply interlocking shapes fade back to the solver's triangle contacts. Multiple simultaneous planes and concave shapes can still intersect. This pass does not apply to Ruffled's external fur renderer.

Run `tests/clearance.html` over localhost on a WebGPU browser. The diagnostic renders the two facing skins into separate depth maps along the squeeze axis. Negative separation indicates overlap in this fixture. The test requires all 25 samples to stay nonnegative and the mean clearance to stay below 0.004 world units. Pair it with `tests/contact-skin.html` for the front-view gap and `tests/loaded-corner.html?stress&tracking` for physical cage crossings.

### 0.35 contact stability

The renderer now ranks up to twelve neighbouring planes by clearance. Each vertex takes the most restrictive correction along its ray from the displayed centre. This prevents a correction for one neighbour from undoing an earlier correction when all planes contain the centre. Plane fitting is approximate for interlocking concavities and exceptionally dense clusters. Ruffled uses a separate eight-plane display constraint calculated from its interpolated coat cages.

The strict contact mode uses hysteresis to switch between one and two substeps. The solver and the force API share the accepted substep duration, including the initial velocity seed. Contact damping acts on motion relative to mass-weighted translation, so a moving body can continue to travel through a collision.

Run `tests/lobe.html` to sample the angled cross and offset sphere. A diagnostic pipeline captures the actual post-fold vertex positions in a float texture before projection. The test counts strict edge/triangle crossings on the physical, filtered and subdivided surfaces separately. This complements the facing depth test. Neither test proves that arbitrary contacts remain intersection-free between samples. No diagnostic readbacks run in the artworks.

### 0.36 directional deformation

Super Squishy responds to an applied push by compressing along its direction and displacing material onto both transverse axes. The added acceleration has zero trace and vanishes without a push. The volume and inversion constraints remain active. Ruffled's force-driven cages have lower restoring stiffness at moderate strains, retaining support for highly distorted elements.

The new `tests/sweep.html` measures an inflating sweep using Chain Reaction's combined interaction. It divides edge lengths by the accepted scale to exclude uniform growth, checks signed cell volume and samples deformation through release. Pair it with the isolated press test, the angled crossing probe and the crowded corner and field tests.

### 0.37 inflated surfaces and rebound

The first subdivision pass retains the cage blend. Later passes use Loop edge and vertex weights, including the valence-dependent rule at extraordinary vertices. These sparse weights are baked once. Triangle counts and solver topology are unchanged. The GPU eases curvature recovery through its limits and blends contact normals over a wider region than the collision margin.

The solver damps relative edge motion under multiple simultaneous contacts. Free Super Squishy bodies have less edge damping. The display filter averages successive accepted poses before applying a time-dependent low-pass filter to the centre and vertices. The filter has about 1.4 frames of delay at 60 Hz. It does not feed back into physical positions.

Run the stress variants of `field-motion.html` and `loaded-corner.html` with `?stress&tracking` to compare physical and displayed second differences alongside retained travel. Use `bending.html` and `stroke.html` to check recovery, and `lobe.html` to sample crossings after reconstruction.

### 0.38 free flight and contact reversals

Steering and flow resistance now act uniformly across the body. The solver stores the incident displacement of each vertex for one substep. When an edge reverses its axial motion, only the retraced component receives additional damping. Cursor-driven inflation retains a decaying estimate of neighbour support between intermittent contacts. Autonomous pressure keeps its own damping. Ruffled applies its drift to the whole cage and gates its additional inertial load on gestures or wall proximity.

The built-in renderer filters the midpoint of successive accepted poses in two stages with the same coefficients for every vertex and the centre. This adds about two frames of delay at 60 Hz, up to three for automatic pressure. It is separate from the physical state and the external Ruffled renderer.

Run `tests/flight.html` and `tests/flight.html?cross` to measure edge strain while the body travels under ambient steering. The motion audit also reports RMS retraced displacement per sample for the physical and display cages. Compare these results at the same frame interval. Slow changes of direction can contribute to this measure.


### 0.39 pressure reversal and rolling

In Chain Reaction, the inlet tapers over the last 50 ms of the tracking grace period. The exhaust opens progressively after a release and the flow integrator carries signed velocity through a change of target. A change in pump speed applies a bounded radial load to Super Squishy. No periodic force is added. Pressure Field retains its own autonomous clock and flow envelope.

During contact, the GPU fits angular displacement about the mass centre. The damping pass subtracts part of that rigid rotation from the deformation velocity. A cluster retains more damping than a single glancing contact. In automatic Pressure Field cycles, a wall blocks outward impulses while allowing a separating impulse.

Run `tests/inflation-flow.html` for a held gesture, a pressure brush and a release followed by an early second press. The reversal test checks the sign of the flow in both directions and the peak rate of change of log-radius velocity under uneven frame intervals.

Run `tests/loaded-corner.html?stress&tracking&both` to combine displacement and inflation against a confined cluster. The display filter keeps a minimum memory of 0.43 at slow frame rates to reduce alternating pose noise. The physical state remains independent of this filter.

### 0.40 loaded inflation and soft shear

If the volume or contact guard shortens a growing step, the next inlet speed relaxes toward the accepted log-radius rate over 42 ms. This happens in the existing contact pass without a readback. Free growth and exhaust keep their own response.

At maximum softness in Chain Reaction and Ruffled, the restoring forces toward the fitted shape drop by 32% and the edge correction by 22% at small to moderate strain. Automatic Pressure Field keeps support near rest and yields by up to 36% during deformation. With automatic pressure disabled it retains more support after a push. In that mode, switching on the inflation brush retains the 0.39 shear response to keep held contacts steady. The original support returns progressively from 21% through 45% local displacement relative to the scaled body radius. Chamber volume, inversion protection and the high-strain repair pass remain independent. This also applies to the externally driven cages in Ruffled.

Run [release and re-grip](tests/loaded-corner.html?stress&tracking&both&regrip) for a 60 Hz simulation with two overlapping presses, a 25-frame lift and a second press in the same corner. It checks for shrinkage and renewed expansion, tracks motion separately from translation and tests accepted surface edges against neighbouring triangles. Compare measurements at the same simulation interval. The timing is prescribed and does not measure hardware frame rate.

### 0.41 mutual compression

The centre of a soft body can still move toward a neighbour while their contacting faces are nearly stationary. The pair solver now uses the velocity change produced by the accepted contact corrections when computing how much momentum to exchange. Both sides share the same normal and material response. Wall proximity and multiple supports reduce the contribution from any one face.

For each touching cage the GPU compares the second moments of the current surface and the rotated rest surface at its current inflation. Projecting the difference along a contact normal estimates how far that axis has shortened. A bounded restoring impulse helps separate the bodies as the load comes off, even if two opposite forces cancel at the centre. This term fades during fast inflation. The calculation reuses the completed mesh checkpoint and adds no solver dispatch or CPU readback.

- [Mutual contact](tests/mutual-contact.html) measures compression of both cages when their facing surfaces are within 5% of a diameter. A wobble after separation cannot pass on its own.
- [Inflating pair](tests/inflating-pair.html) and [pressure brush](tests/inflating-pair.html?field) check axial compression, transverse expansion, clearance and release.
- [Opposed load](tests/opposed-load.html) checks that a third cage between two approaching neighbours compresses with minimal centre drift and then releases on both sides.

These controlled fixtures measure the simulation cage. Display subdivision, material and fur can change the silhouette.

### 0.42 material response in shallow rooms

Each contact now tests support along its own normal. A depth wall can resist motion into the wall while two shapes still compress sideways. Each side contributes according to its inverse mass. If one body is backed by a wall, the other can still yield.

The material model tracks loading from a contact, a wall or a directed push. Under load the edge, local volume and shape springs relax at moderate strain. Direct strokes on a passive chamber apply traction without a second reduction in stiffness. The springs regain support as the load fades or a region becomes severely distorted. The pressure chamber and signed-volume checks stay active. Rubber, silicone and foam now use a wider range of deformation while the custom zero setting retains the rigid endpoint.

In Pressure Field, a body spanning the chamber along two axes retains support under pressure. A smooth limit on the length of a venting membrane keeps long tubes from stretching into slivers. Reciprocal thickness adjustment preserves the volume at the selected pressure.

Contact damping fits an affine displacement to the mass distribution. After removing translation, spin and inflation, the remaining coherent change in shape can carry on through the contact. Local velocity reversals and multiply supported surfaces retain stronger damping. This runs on the GPU using the existing momentum reduction.

The WebGPU renderer uses the second moments of the displayed cages to find a better separating plane when a centre-line cut would distort a passing neighbour. A single extra compute dispatch fits the cages. Only pairs with overlapping projections need the alternative support scan. A single plane remains an approximation for interlocking concave surfaces. Ruffled uses its own coat renderer.

- [Shallow impact](tests/shallow-impact.html) compares lateral compression and release near a depth wall.
- [Preset contact](tests/preset-contact.html) runs the rounded cube cage through every material in a shallow layer. The projected widths of two tilted faces can overlap. The test checks edge and triangle crossings independently.
- [Glancing tubes](tests/glancing.html) reads the rendered vertex positions at rest and compares each nearby shape against an isolated copy in two orientations.

### 0.43 under unequal and opposing loads

The GPU tracks the direction and share of each normal impulse during both velocity exchanges. Opposing pushes can cancel the net force on a body while still compressing it. The trace-free part of the accumulated tensor moves material sideways, leaving overall volume to the existing pressure constraints. The mode is centred on the mass centroid and its angular component is removed using the existing regularized inertia fit. Sliding friction, free flight and unloading alone supply no new compression.

Compliant presets now have more travel at low strain. The return impulse increases with measured shortening relative to the smaller body, with a speed cap to limit rebound. The change uses two more entries in the existing per-cage checkpoint after contact validation. No new dispatches, storage buffers or readbacks are required.

[Unequal shape contact](tests/mixed-contact.html) drives a rounded cube into a lighter, offset oval. It checks the projected compression and lateral expansion of both cages during contact, travel, separation, residual width error and edge-triangle crossings. As with the equal-cube fixture, these are measurements of the cages in a controlled scene. Rotation can affect projected widths.

### 0.44 first touch and slow compression

Direct pointer samples follow a shorter path through the input and display filters. Camera observations keep their own smoothing. On contact, an initial push accelerates the centre of mass until it catches up with the sweep. The pump builds flow faster where there is room to expand. The fixed chamber budget, maximum step size and automatic pressure cycle still apply.

Super Squishy allows more travel on a gradual squeeze. The extra travel fades under fast impact, high pump rates and multiple supports. Slow contacts distribute some compression laterally, with a smaller effect for unequal masses. The GPU reuses the per-body centre gesture across vertices and reuses the neighbour buffer for a conservative lighting search once physics is finished.

- [First touch](tests/first-touch.html) measures the displayed cage under a 60 Hz pointer sweep with no ambient motion. It records the step at which width or centre displacement first changes by 1% of the starting width. This is a simulation response measurement and excludes input hardware, GPU queue time and display scanout.
- [Slow squeeze](tests/preset-contact.html?keys=extreme&slow) checks Super Squishy at under half of the usual impact speed, including sideways spread, residual width error and triangle crossings.

### 0.45 sustained contact

A closest point near a triangle edge can switch faces while the bodies slide. At distances below half the contact margin the solver used to infer the sign from the winning face. Inflating and multiply supported cages now use a parity vote at those seams too. The first two rays share one triangle traversal. A third breaks ties.

The crossing guard estimates penetration along the intersected face normal. The deepest crossing per cage controls the initial slide and compression. With inflation alone, this correction includes a share of the actual radial growth. A free impact between two externally driven bodies keeps the full sliding response. Every subsequent guard still checks the resulting geometry. A failed slide can still trigger conservative recovery.

Venting and external forces have their own limits on axial damping. A field cage spanning most of the room recovers the full damping response. Chain Reaction retains the full damping response in compressed clusters. The chamber scale, material compliance and contact guard stay independent of display reconstruction.

A direct stroke opens the fast response path in the canvas renderer. As the pointer slows, its influence on the display filter decays over 75 ms. Motion is measured relative to the brush reach on accepted steps. All vertices and centres share the same phase. The external renderer still receives the original positions and velocities. Ruffled reconstructs the skin and fur attachment pose across two completed solves before calculating normals.

- [Chain Reaction](tests/direct-contact.html) and [Pressure Field](tests/direct-contact.html?field) exercise a three-body press, sweep, hold and release with Super Squishy selected. Each measures the raw and displayed motion separately. The outline measurement uses projected pixel coverage along both axes. Immediate reversals include genuine changes in direction, so these figures are useful for comparing identical inputs at the same resolution.
- [External load](tests/sustained-load.html) applies forces to opposing bodies, measures the central squeeze and recovery, and checks for edge/triangle crossings. This exercises the physics API used by Ruffled independently of the fur renderer.

#### Replaying 0.44 and 0.45

Chromium used WebGPU on a software Vulkan adapter for these checks. Each cell shows the RMS distance immediately retraced by a node in millionths of a world unit per step, rounded to one decimal place. Compare versions within a row because step lengths and loads vary across fixtures.

| Replay | Raw 0.44 | Raw 0.45 | Display 0.44 | Display 0.45 |
| --- | ---: | ---: | ---: | ---: |
| [Pointer inflation](tests/direct-contact.html) | 22.2 | 22.2 | 11.0 | 8.6 |
| [Pointer field](tests/direct-contact.html?field) | 39.2 | 39.2 | 23.3 | 19.3 |
| [Corner inflation](tests/loaded-corner.html?stress&tracking) | 363.9 | 331.9 | 42.6 | 34.4 |
| [Corner with touch](tests/loaded-corner.html?stress&tracking&both) | 423.7 | 474.7 | 44.7 | 31.6 |
| [Release and regrip](tests/loaded-corner.html?stress&tracking&both&regrip) | 312.3 | 269.2 | 35.4 | 29.0 |
| [Cycling field](tests/field-motion.html?stress&tracking) | 170.9 | 197.9 | 45.2 | 43.4 |

The display cage retraced less motion in these replays. Raw motion varied under load. In particular, a touch in a packed corner and a cycling field showed more raw reversals. The direct pointer outline also retraced slightly more pixel coverage on both axes combined, from 0.260 to 0.267 pixels in Chain Reaction and 0.602 to 0.610 in Pressure Field. The first-touch threshold was reached on steps two and four respectively in both versions.

Under sustained external load, peak centre compression changed from 54.4% to 54.6%. The external test recorded zero crossings in both runs. Per-component RMS backtracking rose from 25.1 to 26.3 millionths before Ruffled's display processing. These are motion diagnostics. Exhibition frame pacing needs a separate hardware measurement.

In standalone Super Squishy replays, the 18-body Chain Reaction sweep had no stationary centre samples among 315 observations above scale 0.5. At 350% size with 24 bodies and contact inflation enabled in Pressure Field, 10 of 1,205 such observations used conservative pose recovery, compared with 4 of 1,205 previously. No centre moved less than one millionth of a world unit in either Pressure Field run. Recovery is a safety fallback and can still interrupt deformation under extreme load.
