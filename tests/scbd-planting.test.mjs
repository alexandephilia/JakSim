import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const kit = fs.readFileSync(new URL('../src/world/landmarks/scbd-site-kit.js', import.meta.url), 'utf8');

test('no blanket no-tree rect swallows the SCBD planting', () => {
  const at = kit.indexOf('ctx.CUSTOM_NO_TREE_RECTS =');
  const stmt = kit.slice(at, kit.indexOf(';', at));
  for (const m of stmt.matchAll(/\[\s*(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+)/g)) {
    const [x0, x1, z0, z1] = m.slice(1).map(Number);
    assert.ok((x1 - x0) * (z1 - z0) < 20000, `no-tree rect ${m[0]} covers a whole block`);
  }
});

test('SCBD trees ask for a fixed road pad, not a random rotation', () => {
  const at = kit.indexOf('const entry = [x, z, species');
  assert.ok(at > 0);
  assert.doesNotMatch(kit.slice(at, kit.indexOf(';', at)), /6\.28|Math\.PI/);
});
