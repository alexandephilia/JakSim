import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector4 } from 'three';
import { setMushTint } from '../src/disaster/optics.js';
import { MUSHROOM_SHAPES } from '../src/disaster/nuclear-tuning.js';
import { meteorFieldGLSL } from '../src/post/meteor-field.js';

test('thermal profiles survive reordering and reuse of visible mushroom slots', () => {
  const tint = key => setMushTint(new Vector4(), key);
  const { tower, vortex, pyro } = Object.fromEntries(Object.keys(MUSHROOM_SHAPES).map(k => [k, tint(k)]));
  assert.ok(vortex.y > tower.y && tower.y > pyro.y);
  assert.ok(vortex.z > tower.z && tower.z > pyro.z);
  assert.ok(pyro.w < vortex.w && vortex.w < tower.w);
  const slot = new Vector4();
  for (const key of ['pyro','vortex','tower','pyro',undefined]) {
    assert.equal(setMushTint(slot, key), slot);
    assert.deepEqual(slot, key ? tint(key) : tower);
    assert.ok(slot.toArray().every(x => Number.isFinite(x) && x > 0));
  }
});

test('only the matching nuclear event can illuminate its fluid slot', () => {
  assert.match(meteorFieldGLSL, /info\.x == 1\. && uMushCount/);
  assert.match(meteorFieldGLSL, /if \(uSweepEvent\[i\] != uMushEvent\[m\]\) continue;[^}]+mushLight\(uMushTint\[m\]\.rgb/);
});
