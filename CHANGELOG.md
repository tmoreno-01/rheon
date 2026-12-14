# Changelog

## 0.1.0 — 2026-12-14

- Extract the existing CPU pressure-shell prototype into a standalone ES module.
- Add closed-surface validation and a small integration API.
- Add initial tests, a browser example, Critical Mass integration notes and a development roadmap.
- Explicitly document the current 2.5D contact and collision limitations.

## 0.2.0 — 2026-12-14

- Add an inflation-rounding control that gradually regularises irregular forms as they expand.
- Make high-softness presets retain more elastic motion through softness-aware damping.
- Broaden contact deformation across the support region to soften body-to-body compression.
- Add regression tests for high-rounding and rounding-disabled simulation stability.

## 0.3.0 — 2026-12-14

- Replace the surface-shell prototype with tetrahedral XPBD volume and edge constraints.
- Add pressure-driven volumetric scaling and inflation rounding.
- Add directional 3D vertex/triangle contacts, support-plane fallback and local edge-edge fallback.
- Add sampled self-collision, friction, restitution and adaptive substeps.
- Add angular/tangential damping and a strict-contact mode with an extra constraint iteration and per-frame contact refresh.
- Add support-plane contact fallback for overlaps missed by the local surface-triangle query.
- Add 3D bounds and volumetric regression tests.
- Document the CPU-first decision and GPU integration requirements.
