# Roadmap

This is a research roadmap, not a promise that every item is already implemented.

## 0.1.0 — extracted prototype

- [x] Move the pressure-shell core into a standalone public repository.
- [x] Add a small, validated ES-module API.
- [x] Add tests for mesh validation, volume response, contacts and finite state.
- [x] Add a browser example and document the Critical Mass integration point.
- [ ] Prove the example and tests on the first public CI run.

## 0.2 — stability and contact

- Improve angular momentum handling; prevent persistent unearned spin.
- Test volume preservation under dense contact and rapid target changes.
- Improve collision response and release so bodies do not stick, tunnel or hover apart.
- Add reproducible stress scenes and performance budgets.
- Separate pressure, shape stiffness, damping and collision controls cleanly.

## 0.3 — artwork interaction

- Make pointer and hand interaction drive a clear, measurable volume response.
- Support local pressure fields and controlled neighbour propagation.
- Add deterministic seeds and stable spawn packing.
- Build a versioned Critical Mass adapter and compare it against the v.17 baseline.

## 0.4 — solver architecture

- Evaluate true volumetric tetrahedral constraints and robust self/body contact.
- Evaluate a GPU/WebGPU backend against the existing NeDO implementation used by Flock and Pressure Field.
- Keep the public API independent of the chosen backend where practical.

## 1.0 — production candidate

Only consider 1.0 after numerical tests, dense-contact tests, visual regression scenes, browser compatibility and performance targets are passing. A working demo alone is not enough.
