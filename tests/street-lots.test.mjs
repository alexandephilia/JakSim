import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { STREET_LOTS } from '../src/data/street-lots.js';
import { lotLayout } from '../src/world/landmarks/street-lots.js';
import { JKT_BRANDS, pickRukoBrand, rukoTenant } from '../src/world/buildings/jakarta-retail-kits.js';

const REC = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const byId = new Map(REC.filter(r => r.k === 'b').map(r => [r.id, r]));

test('every street lot is a real OSM building, used once, and a verified brand is the OSM name', () => {
  assert.equal(new Set(STREET_LOTS.map(l => l.id)).size, STREET_LOTS.length);
  for (const l of STREET_LOTS) {
    const b = byId.get(l.id); assert.ok(b, l.id);
    if (l.real) assert.match(b.n, /alfamart|alfamidi|indomaret|kopi kenangan|padang|warteg/i); else assert.ok(!b.n, l.id);
  }
});

test('the store stays inside its own lot and inferred brands never crowd together', () => {
  for (const l of STREET_LOTS) {
    const L = lotLayout(l);
    assert.ok(Math.abs(L.su) + L.sw / 2 <= l.w / 2 + 0.01, l.id + ' width');
    assert.ok(L.sv - L.sd / 2 >= -l.d / 2 && L.front <= l.d / 2, l.id + ' depth');
    if (!l.real) assert.ok(L.yard >= 3, l.id + ' has no parking yard');
  }
  for (const a of STREET_LOTS) for (const b of STREET_LOTS) if (a.id < b.id && !a.real && !b.real && a.kind === b.kind && a.brand === b.brand) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 400, a.id + ' ' + b.id);
});

test('a drawn ruko unit is never a minimarket or a chain cafe', () => {
  for (const b of JKT_BRANDS.filter(Boolean)) for (let i = 0; i < 40; i++) assert.doesNotMatch(rukoTenant(b, i / 40).kit, /indomaret|alfamart|modern_mini|kopi_kenangan|janji_jiwa|fore_coffee|starbucks/);
  const seen = new Set(); for (let i = 0; i < 400; i++) { const b = pickRukoBrand(i / 400, (i * 7 % 400) / 400, {}); if (b) seen.add(b.kit); }
  for (const k of seen) assert.doesNotMatch(k, /^(indomaret|alfamart|modern_mini|kopi_kenangan|janji_jiwa|fore_coffee|starbucks)/);
});
