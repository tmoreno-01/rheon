import assert from 'node:assert/strict';
import test from 'node:test';
import {materials, populateMaterials} from 'rheon-soft-body/materials';

test('shared profiles retain stable keys and progressively softer responses', () => {
  assert.deepEqual(Object.keys(materials), ['original','alien','foam','jelly','latex','ultra','putty','classic','pudding','extreme']);
  let soft = 0, jelly = 0;
  for (const p of Object.values(materials)) {
    assert.ok(Object.isFrozen(p));
    assert.ok(p.soft > soft && p.soft <= 4.5);
    assert.ok(p.jelly >= jelly && p.jelly <= 1.4);
    assert.ok(p.bulk >= .16 && p.bulk <= .475);
    assert.ok(p.weight >= .5 && p.weight <= 2);
    for (const k of ['friction', 'restitution', 'spin', 'drag', 'viscosity', 'rebound', 'release', 'wallBounce']) {
      assert.ok(Number.isFinite(p[k]) && p[k] >= 0 && p[k] <= 1, p.label+' '+k);
    }
    soft = p.soft;
    jelly = p.jelly;
  }
});

test('material links use a known preset and cannot select an uninitialised custom profile', () => {
  for (const query of ['original','jelly','ultra','custom','constructor','unknown','']) {
    const select = {
      ownerDocument: {URL: 'https://example.org/?material='+query, createElement: () => ({})},
      replaceChildren(...options) { this.options = options; }
    };
    populateMaterials(select);
    assert.deepEqual(select.options.map(o=>o.value), ['custom', ...Object.keys(materials)]);
    assert.equal(select.value, Object.hasOwn(materials, query) ? query : 'extreme');
    populateMaterials(select, 'alien');
    assert.equal(select.value,'alien');
    assert.equal(select.options.length,11);
  }
});

test('material response sliders stay bounded and distinguish firm and soft skins',()=>{
 const names=['hardening','buckling','redistribution','coupling','intake','exhaust'];
 for(const key of names) {
   const settings=Object.values(materials).map(m=>m[key]);
   assert.ok(settings.every(x=>Number.isFinite(x)&&x>=0&&x<=1),key);
   assert.ok(new Set(settings).size>=3,key);
 }
 assert.ok(materials.extreme.buckling>materials.original.buckling);
 assert.ok(materials.extreme.hardening<materials.original.hardening);
});
