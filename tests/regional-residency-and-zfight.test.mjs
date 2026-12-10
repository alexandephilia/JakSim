import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createCityBuildField } from '../src/core/city-build-field.js';
import { pickEvictions } from '../src/core/geo-codec.js';

test('content-agnostic regional rise: regionCellBox covers large procedural chunks without bleeding into protected boot cells', () => {
  const bf = createCityBuildField({ x0: -4000, z0: -4000, w: 8000, d: 8000, size: 64, riseDurationSec: 0.78 });
  bf.lockRevealedRadius(0, 0, 600);

  // Small landmark keeps single-cell box (zero neighbor bleed)
  const smallBox = bf.regionCellBox(1800, 1800, 120);
  assert.equal(smallBox[0], smallBox[2]);
  assert.equal(smallBox[1], smallBox[3]);

  // 420 m procedural building chunk (radius ~300 m) covers multi-cell regional footprint coherently
  const bigBox = bf.regionCellBox(2000, 2000, 300);
  assert.ok(bigBox[2] > bigBox[0] && bigBox[3] > bigBox[1], '420 m procedural chunk must span >1x1 cells');
  assert.equal(bf.markColdOffscreen(bigBox, () => false), true);

  // Step until fully revealed -> permanently locks every cell in the procedural chunk
  for (let i = 0; i < 60; i++) bf.step(0.05, () => true, false);
  for (let iz = bigBox[1]; iz <= bigBox[3]; iz++) {
    for (let ix = bigBox[0]; ix <= bigBox[2]; ix++) {
      assert.equal(bf.isRevealed(iz * 64 + ix), true);
    }
  }
  // Revisiting or re-packing must NEVER reset revealed regional cells
  assert.equal(bf.markColdOffscreen(bigBox, () => false), false);
});

test('zoom-out residency decoupling: in-view resident REAL_BLDG refreshed by spatial check is NOT evicted before off-screen chunks', () => {
  // Simulate budget pressure where in-view chunk is hidden by OVERVIEW_SKYLINE (`needed: false`)
  // but its `last` frame was preserved by `e.gpu && isSpatiallyInView(e)`.
  const inViewHidden = { gpu: true, blob: [new Uint8Array(8)], needed: false, pinned: false, busy: null, bytes: 100, last: 500 };
  const offscreenOld = { gpu: true, blob: [new Uint8Array(8)], needed: false, pinned: false, busy: null, bytes: 100, last: 120 };
  const evict = pickEvictions([inViewHidden, offscreenOld], 200, 120, 505);
  assert.equal(evict.length, 1);
  assert.equal(evict[0], offscreenOld, 'off-screen stale chunk must be evicted first, never the in-view zoom-out chunk');
});

test('anti-Z-fighting glass recess invariant: zero coplanar Glass*scaleR(ring, 0.995..1.01) wrappers in audited landmarks', () => {
  const re = /(w1SkyGlass|matDarkGlass)\s*,\s*ext\(\s*\[\s*scaleR\(\s*ring\s*,\s*(0\.99\d|1\.00\d)\s*\)/g;
  for (const file of ['src/world/landmarks/tanah-abang-slipi.js', 'src/world/landmarks/monas-merdeka-corridors.js']) {
    const src = fs.readFileSync(file, 'utf8');
    const hits = [...src.matchAll(re)];
    assert.equal(hits.length, 0, `${file} must not wrap glass coplanarly outside solid walls (${hits.length} violation(s))`);
  }
});

test('single spatial ownership invariant: zero duplicate addDet(osmId) overlapping building shells across all landmarks', () => {
  const dir = 'src/world/landmarks';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  const owners = new Map();
  const re = /addDet\(\s*['"](w\d+)['"]/g;
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(re)) {
      const id = m[1];
      if (!owners.has(id)) owners.set(id, []);
      owners.get(id).push(f);
    }
  }
  const dups = [...owners.entries()].filter(([, arr]) => arr.length > 1);
  assert.deepEqual(dups, [], `Duplicate addDet() overlapping building shells found: ${JSON.stringify(dups)}`);
});
