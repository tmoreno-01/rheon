# Dense and Ultra cages in WebGPU 0.49

All four physical levels change simulation vertices. Display subdivision is independent. The three artworks use Experimental Rheon and Super squishy by default. Select **Physical cage → Dense** to try the intermediate resolution. Choose **Ultra** for the full shell. Adaptive settings can still change the display mesh and the iteration budget.

| Ruffled physical level | Surface nodes | All nodes | Triangles | Tetrahedra |
| --- | ---: | ---: | ---: | ---: |
| Standard | 92 | 147 | 180 | 540 |
| Fine | 162 | 309 | 320 | 1,280 |
| Dense | 642 | 789 | 1,280 | 2,480 |
| Ultra | 1,002 | 1,311 | 2,000 | 4,400 |

Pressure Field and Chain Reaction size their lattices for each family. A Dense tube has 13 sides and 13 rings. A Dense rounded cube uses six cells per side. Organic forms use a subdivided geodesic boundary. When comparing levels, use the surface count for contact resolution. A denser shell can have fewer interior cells. The topology API accepts auto, fine, dense and ultra as names. Numeric level 2 retains its original meaning. The Classic menu uses its previous high setting for Dense and offers a larger top level.

## Where the time went

In a packed scene, edge contacts, self-contact and the elasticity solve dominated the first WebGPU timestamp profile. Several changes target these costs.

* Partition contact primitives in rest space along the longest axis. Vertex order, public triangle lists, skin bindings and elastic adjacency stay intact. Compute the bounds again on the GPU from each new pose, including after a recovery step.
* Reject groups of 64 primitives before checking eight-primitive leaves. Compute both levels in one dispatch. Cull signed-distance rays against current boxes. When there is no current box fit, use the original full ray query.
* Enclose all triangle vertices in a conservative sphere calculated during the bounds reduction. Test points and segments against the sphere before searching its mesh. A stretched or asymmetric body simply gets a wider bound.
* Process face, edge and volume records in separate ranges. This removes unnecessary branches and skips irrelevant records during the strain checks. The solver still applies both directions of contact, pressure, bending, restitution and inversion recovery.

Ruffled also shares indexed skin vertices and batches inspection uploads. Pressure Field and Chain Reaction can reuse identical skin bindings across resets, subject to a 16 MiB cache limit. Once uploaded, only the CPU connectivity needed to open the inspector is retained for those two artworks.

## Reproduce the crowded test

Serve the repository over HTTP on localhost. Open [ultra-crowd.html](../tests/ultra-crowd.html) in a browser with WebGPU. Repeat with the 0.48 WebGPU module from d423d4d. The default scene drives 16 Ultra spheres together, with 20,976 simulated nodes, 32,000 surface triangles and 70,400 tetrahedra. Run seven steps at a simulated 60 Hz, one substep and four iterations. The timing includes batched readback and excludes the first step and CPU measurement of the pose.

| Software Vulkan, no timestamp instrumentation | 0.48 | 0.49 |
| --- | ---: | ---: |
| Median step, six samples | 4,786 ms | 3,069 ms |
| Minimum body width, starting diameter 0.15 | 0.130599 | 0.130601 |

This short comparison on a shared CPU took about 36% less time at the median. Other processes can affect the measurements. Both runs were far below interactive speed on the software adapter. Test the intended population, camera input, frame pacing and thermal stability on the installation GPU. For a longer run use `?n=25&frames=120&iterations=6`. The [contact fixture](ultra-stability.md) separately measures squeeze, rebound, fold angles and inter-body crossings.

## Contact check

On the 50-frame Ultra contact fixture, Super squishy compressed by 53.9% in free rebound, 45.1% at the wall and 55.7% in the pair. The free rebound overshot the original width by 19.7% at frame 50. The largest volume error across the three runs was 0.31%. No adjacent face normals diverged by more than 45°, all measured tetrahedra had positive volume, and the edge-triangle check reported zero inter-body crossings. These are specific test cases, with no guarantee against penetration for arbitrary inputs.
