import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createGroundLattice } from '../src/world/ground-lattice.js';
import { createTerrainEngine, RELIEF_FADE_M } from '../src/world/terrain-engine.js';

const height = (x, z) => { const d = Math.abs(x * 0.8 + z * 0.6 - 200), canal = d < 10 ? -1.75 : d < 13 ? -1.75 * (13 - d) / 3 : 0; return canal + (x > 420 ? 0.5 * Math.sin((x - 420) * 0.02) ** 2 * Math.sin(z * 0.01) ** 2 : 0); };
const make = () => createGroundLattice({ slab: [0, 0, 840, 840], chunk: 420, height, pickSub: x0 => x0 < 400 ? 96 : 16 });
const tri = [[30, 40], [700, 120], [260, 760]];

test('a draped lawn lies exactly on the ground mesh, over canals and chunk seams', () => {
  const L = make(), pieces = L.drape(tri); let area = 0, checked = 0;
  for (const p of pieces) {
    for (let k = 2; k < p.length; k++) {
      const [a, b, c] = [p[0], p[k - 1], p[k]], A = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
      assert.ok(A > -1e-6, 'piece faces up'); area += A; if (A < 0.05) continue;
      for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.1, 0.8, 0.1]]) { const at = q => a[q] * w[0] + b[q] * w[1] + c[q] * w[2]; assert.ok(Math.abs(at(1) - L.yAt(at(0), at(2))) < 2e-3, `off by ${at(1) - L.yAt(at(0), at(2))}`); checked++; }
    }
  }
  const want = Math.abs((700 - 30) * (760 - 40) - (260 - 30) * (120 - 40)) / 2;
  assert.ok(Math.abs(area - want) < want * 1e-4, `area ${area} of ${want}`); assert.ok(checked > 1000);
});

test('chunks of different resolution share one seam', () => {
  const L = make(), side = (m, x) => { const out = []; for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i] - x) < 1e-4) out.push([m.pos[i + 2], m.pos[i + 1]]); return out.sort((a, b) => a[0] - b[0]); };
  const fine = side(L.mesh(0, 0), 420), coarse = side(L.mesh(1, 0), 420);
  for (const [z, y] of fine) { const i = Math.max(1, coarse.findIndex(c => c[0] >= z - 1e-6)), [a, b] = [coarse[i - 1], coarse[i]], t = (z - a[0]) / (b[0] - a[0] || 1); assert.ok(Math.abs(y - (a[1] + (b[1] - a[1]) * t)) < 1e-3); }
});

test('park relief fades out at flattened boxes instead of stepping', () => {
  const w = 64, data = new Uint8Array(w * w * 4).fill(255); for (let i = 1; i < data.length; i += 4) data[i] = 0;
  const T = createTerrainEngine({ slab: [0, 0, 1000, 1000], envSdf: { w, h: w, data }, flatBoxes: [[0, 0, 500, 1000]] });
  assert.equal(T.getParkRelief(499, 500), 0); assert.ok(T.getParkRelief(500 + RELIEF_FADE_M + 1, 500) > 0.1);
  for (let x = 490; x < 560; x += 0.5) assert.ok(Math.abs(T.getGroundY(x + 0.5, 500) - T.getGroundY(x, 500)) < 0.06, `step at ${x}`);
});

test('ground shader paints no hash-per-cell lots', () => {
  const s = readFileSync(new URL('../src/world/ground.js', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /lotCell|hash12\(\s*lot/);
  const lawn = s.match(/lawnShade = vec3\(([^)]+)\)/)[1].replace(/\s/g, ''); assert.ok(s.split('\n').filter(l => l.includes(`vec3(${lawn})`)).length >= 2, 'park and ground share one lawn palette');
});
