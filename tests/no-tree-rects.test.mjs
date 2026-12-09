import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Every consumer (inStage1NoRect, _noTreeRects in trees-wind-bakes.js) reads [x0, x1, z0, z1].
// A rect written as [x0, z0, x1, z1] still passes x0 < x1 and z0 < z1, but spans kilometres
// and silently wipes every tile LOD tree under it, so the span cap is the real guard.
const MAX_SPAN_M = 1600; // Padang Golf Senayan, the longest real rect, is 368 x 1266 m
const LANDMARKS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'world', 'landmarks');

const planFiles = fs.readdirSync(LANDMARKS).filter(f => f.endsWith('-plan.js'));

test('every exported *_NO_TREE_RECTS is [x0, x1, z0, z1] with a local, non-inverted span', async () => {
  let checked = 0;
  for (const file of planFiles) {
    const mod = await import(pathToFileURL(path.join(LANDMARKS, file)).href);
    for (const [name, rects] of Object.entries(mod)) {
      if (!/NO_TREE_RECTS$/.test(name)) continue;
      assert.ok(Array.isArray(rects) && rects.length > 0, `${file}:${name} must be a non-empty array`);
      rects.forEach((r, i) => {
        const where = `${file}:${name}[${i}] = ${JSON.stringify(r)}`;
        assert.equal(r.length, 4, `${where} must have 4 numbers`);
        assert.ok(r.every(Number.isFinite), `${where} has a non-finite value`);
        const [x0, x1, z0, z1] = r;
        assert.ok(x0 < x1 && z0 < z1, `${where} is inverted; expected [x0, x1, z0, z1]`);
        assert.ok(x1 - x0 <= MAX_SPAN_M && z1 - z0 <= MAX_SPAN_M,
          `${where} spans ${x1 - x0} x ${z1 - z0} m; likely written as [x0, z0, x1, z1]`);
      });
      checked++;
    }
  }
  assert.ok(checked >= 12, `expected at least 12 NO_TREE_RECTS exports, found ${checked}`);
});
