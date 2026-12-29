# Checking Super Squishy in WebGPU 0.33

Serve the repository over HTTP on localhost. Open the following fixtures with WebGPU enabled. They read back simulation buffers to make failures reproducible. Their runtimes include those transfers.

| Fixture | What to inspect |
| --- | --- |
| tests/stroke.html | One moving contact on a resting gel. The RMS fractional change of 30 surface edge lengths excludes translation and rigid rotation. Check the peak and the recovery after release. |
| tests/inflation-jitter.html | Two compressed chambers. Compare the RMS second difference in physical edge lengths and the sampled outline separately. |
| tests/loaded-corner.html?stress&tracking | Five bodies with two intermittent inputs. Check accepted cage crossings, volume floors and stalled steps. |
| tests/field-motion.html?stress&tracking | Autonomous pressure cycles and intermittent pushing. Check that the bodies keep moving through collapse and refill. |
| tests/super-squishy.html?preset=extreme | A volume-neutral initial squeeze with the force-driven API used by Ruffled. Check minimum width and rebound. |
| tests/packed.html | Twelve bodies. Check signed volumes, volume recovery and sampled vertex intrusions. |

The tracking tests sample the input every third frame and integrate at a fixed 22 ms. The motion audit reports RMS displacement and RMS second difference per vertex in world units per step and per step squared. It measures physical vertices independently of the presentation filter. Smaller second differences can also result from less motion, so inspect speed and peak inflation with them. The thresholds are specific to these scenes.

## Design notes

The [SideFX Vellum solver documentation](https://www.sidefx.com/docs/houdini/nodes/sop/vellumsolver.html) describes substeps, interleaved collisions and smoothing iterations. Rheon keeps Jacobi updates on the GPU. In the loaded-corner test, two shorter substeps with reduced collision passes caused rejected steps. Responsive mode retains its existing step count.

The tighter local volume floor now ramps up as the chamber fills the available width, height or depth. Restoration depends on local strain instead of a body-wide jump after a shortened step. Lower shear resistance permits flattening, while the existing inversion guard still checks every signed tetrahedral volume. A gesture applies a larger differential force to the touched region. The external API uses less edge damping to avoid suppressing the rebound.

These checks do not certify arbitrary mesh topology, continuous collision detection or hardware frame rate.
