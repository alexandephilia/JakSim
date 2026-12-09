import test from 'node:test';
import assert from 'node:assert/strict';
import { createCityBuildField } from '../src/core/city-build-field.js';

test('city-build-field: lockRevealedRadius permanently prevents boot cells from re-building', () => {
  const bf = createCityBuildField({ x0: -2000, z0: -2000, w: 4000, d: 4000, size: 32, riseDurationSec: 0.8 });
  bf.lockRevealedRadius(0, 0, 500);

  const centerIdx = bf.centerCell(0, 0);
  assert.equal(bf.isRevealed(centerIdx), true);
  assert.equal(bf.val[centerIdx], 1.0);

  const box = bf.sphereToCellBox(0, 0, 220);
  // Zero neighbor bleed: exact center cell
  assert.equal(box[0], box[2]);
  assert.equal(box[1], box[3]);

  // Subsequent background ColdStore pack must NOT reset revealed boot cell
  const dirty = bf.markColdOffscreen(box);
  assert.equal(dirty, false);
  assert.equal(bf.val[centerIdx], 1.0);
  assert.equal(bf.data[centerIdx], 255);
  assert.equal(bf.getActiveCount(), 0);
});

test('city-build-field: markColdOffscreen ignores protected in-frustum cells', () => {
  const bf = createCityBuildField({ x0: -2000, z0: -2000, w: 4000, d: 4000, size: 32 });
  const box = bf.sphereToCellBox(800, 800, 100);
  const idx = bf.centerCell(800, 800);

  const blocked = bf.markColdOffscreen(box, () => true);
  assert.equal(blocked, false);
  assert.equal(bf.val[idx], 1.0);
  assert.equal(bf.getActiveCount(), 0);
});

test('city-build-field: unvisited cell rises once, triggers shadow milestone at >=0.74, then locks permanently', () => {
  const bf = createCityBuildField({ x0: -2000, z0: -2000, w: 4000, d: 4000, size: 32, riseDurationSec: 0.5 });
  const box = bf.sphereToCellBox(1200, -1200, 80);
  const idx = bf.centerCell(1200, -1200);

  assert.equal(bf.markColdOffscreen(box, () => false), true);
  assert.equal(bf.val[idx], 0);
  assert.equal(bf.isRevealed(idx), false);
  assert.equal(bf.consumeShadowMilestone(), false);

  // Advance partway (< 0.74): still rising, no premature shadow milestone
  bf.beginFrame();
  bf.noteVisibleMesh(box, false);
  let res = bf.step(0.10, () => true);
  assert.equal(res.activeInView, true);
  assert.ok(bf.val[idx] > 0.1 && bf.val[idx] < 0.74);
  assert.equal(bf.consumeShadowMilestone(), false);

  // Cross 0.74 finalized building height -> shadow milestone fires cleanly
  res = bf.step(0.10, () => true);
  res = bf.step(0.10, () => true);
  res = bf.step(0.10, () => true);
  assert.ok(bf.val[idx] >= 0.74);
  assert.equal(bf.consumeShadowMilestone(), true);
  assert.equal(bf.consumeShadowMilestone(), false);

  // Finish rise -> permanently revealed
  for (let k = 0; k < 5; k++) {
    bf.beginFrame();
    res = bf.step(0.08, () => true);
  }
  assert.equal(res.activeInView, false);
  assert.equal(bf.val[idx], 1.0);
  assert.equal(bf.data[idx], 255);
  assert.equal(bf.isRevealed(idx), true);
  assert.equal(bf.getActiveCount(), 0);

  // Re-packing / re-evicting that cell later MUST NEVER re-trigger rebuild!
  const resetAgain = bf.markColdOffscreen(box, () => false);
  assert.equal(resetAgain, false);
  assert.equal(bf.val[idx], 1.0);
  assert.equal(bf.getActiveCount(), 0);
});
