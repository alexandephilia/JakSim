import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* SMAN 25 gate booth (Dec 2026): `/ Math.max(1e-6, v1 - v0)` turned a mirrored span of -2.2 m into 1e-6 and pushed a roof
   panel 572 km into the sky. A span guard must keep its sign; this bans the pattern everywhere. */
test('no division by Math.max(eps, b - a): a negative span collapses to eps and explodes the geometry', () => {
  const bad = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/\/\s*Math\.max\(\s*1e-\d+\s*,\s*\w+1\s*-\s*\w+0\s*\)/.test(l)) bad.push(`${p}:${i + 1}`); }); } };
  walk(fileURLToPath(new URL('../src', import.meta.url)));
  assert.deepEqual(bad, []);
});
