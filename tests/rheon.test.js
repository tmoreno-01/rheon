import test from 'node:test';
import assert from 'node:assert/strict';
import Rheon from '../src/rheon.js';

const base = [
   .12,  .12,  .12,
  -.12, -.12,  .12,
  -.12,  .12, -.12,
   .12, -.12, -.12
];
const faces = [0,2,1, 0,1,3, 0,3,2, 1,2,3];
const options = { ...Rheon.defaults, wx: 1.2, wy: 1.2, wz: 1.2 };

function bodyAt(x = 0) {
  const positions = base.map((v, i) => v + (i % 3 === 0 ? x : 0));
  return Rheon.createBody(positions, faces);
}

test('creates a closed, consistently oriented tetrahedral body', () => {
  const body = bodyAt();
  assert.equal(body.n, 5); // four surface vertices plus the generated volume-centre node
  assert.ok(Number.isFinite(Rheon.volume(body)));
  assert.ok(Math.abs(Rheon.volume(body)) > 1e-8);
});

test('rejects an open surface', () => {
  const openSurface = [...faces.slice(0, 9), ...faces.slice(0, 3)];
  assert.throws(() => Rheon.createBody(base, openSurface), /closed and consistently oriented/);
});

test('rejects non-finite positions', () => {
  const bad = base.slice();
  bad[0] = Number.NaN;
  assert.throws(() => Rheon.createBody(bad, faces), /finite numbers/);
});

test('target volume helper converts volume ratio to linear scale', () => {
  const body = bodyAt();
  Rheon.setTargetVolumeRatio(body, 1.5);
  assert.ok(Math.abs(body.goal ** 3 - 1.5) < 1e-6);
});

test('inflation target produces a measurable volume increase', () => {
  const body = bodyAt();
  const rest = Math.abs(Rheon.volume(body));
  Rheon.setTargetVolumeRatio(body, 1.35);
  for (let i = 0; i < 240; i++) Rheon.step([body], 1 / 120, options);
  const ratio = Math.abs(Rheon.volume(body)) / rest;
  assert.ok(ratio > 1.08, `expected volume to increase, got ${ratio.toFixed(3)}x`);
});

test('overlapping bodies receive a separating contact correction', () => {
  const a = bodyAt(-.08);
  const b = bodyAt(.08);
  const before = Math.abs(b.center[0] - a.center[0]);
  const overlap = Rheon.collide(a, b, false, .2, .35);
  const after = Math.abs(b.center[0] - a.center[0]);
  assert.ok(overlap > 0);
  assert.ok(after > before);
});

test('simulation remains finite during sustained motion and pressure changes', () => {
  const body = bodyAt();
  Rheon.setCharge(body, .65);
  Rheon.setPlanarAcceleration(body, .015, -.01);
  Rheon.setTargetVolumeRatio(body, 1.2);
  for (let i = 0; i < 360; i++) Rheon.step([body], 1 / 120, options);
  for (const value of body.pos) assert.ok(Number.isFinite(value));
  for (const value of body.vel) assert.ok(Number.isFinite(value));
});


test('inflation rounding option remains stable for irregular bodies', () => {
  const body = bodyAt();
  Rheon.setTargetScale(body, 1.8);
  for (let i = 0; i < 360; i++) Rheon.step([body], 1 / 120, {
    ...Rheon.defaults, wx: 1.2, wy: 1.2, soft: 1.4, rounding: 1,
    viscosity: .02, bulk: .46, rate: 1.2, glob: .1
  });
  for (const value of body.pos) assert.ok(Number.isFinite(value));
  assert.ok(Number.isFinite(Rheon.volume(body)));
});

test('rounding can be disabled without changing finite solver behaviour', () => {
  const body = bodyAt();
  Rheon.setTargetScale(body, 1.4);
  for (let i = 0; i < 240; i++) Rheon.step([body], 1 / 120, {
    ...Rheon.defaults, wx: 1.2, wy: 1.2, rounding: 0
  });
  for (const value of body.pos) assert.ok(Number.isFinite(value));
});

test('explicit tetrahedral mesh preserves volumetric connectivity', () => {
  const body = Rheon.createBody(base, [0,1,2,3], faces);
  assert.equal(body.tets.length, 4);
  assert.equal(body.surface.length, faces.length);
  assert.ok(body.edges.length >= 6);
  assert.ok(body.restVolume > 0);
});

test('3D contacts detect overlap along the depth axis', () => {
  const a = bodyAt(0);
  const shifted = base.map((v, i) => v + (i % 3 === 2 ? .08 : 0));
  const b = Rheon.createBody(shifted, faces);
  const before = a.pos.slice();
  const contacts = Rheon.collide(a, b);
  assert.ok(contacts > 0);
  assert.notDeepEqual([...a.pos], [...before]);
  assert.ok(Number.isFinite(a.center[2]));
  assert.ok(Number.isFinite(b.center[2]));
});

test('adaptive 3D contact stepping remains finite under overlapping motion', () => {
  const a = bodyAt(0);
  const shifted = base.map((v, i) => v + (i % 3 === 2 ? .08 : 0));
  const b = Rheon.createBody(shifted, faces);
  for (let i = 0; i < 120; i++) Rheon.step([a, b], 1 / 120, {
    ...options, iterations: 4, friction: .6, restitution: .02
  });
  for (const body of [a, b]) {
    for (const value of body.pos) assert.ok(Number.isFinite(value));
    for (const value of body.vel) assert.ok(Number.isFinite(value));
    assert.ok(Number.isFinite(Rheon.volume(body)));
  }
});
