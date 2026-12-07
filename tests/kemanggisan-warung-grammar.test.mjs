import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import {
  resolveKemanggisanTdSubzone,
  hydrateKemanggisanTanjungDuren,
  KM_TD_VERIFIED_BUILDINGS,
} from '../src/world/buildings/regional-grammars/kemanggisan-tanjung-duren-grammar.js';
import { JKT_BRANDS } from '../src/world/buildings/jakarta-retail-kits.js';
import { createExtraArchGeometries, EXTRA_LODC, EXTRA_MAT_KIND } from '../src/world/buildings/arch-primitives.js';

test('Neighborhood Warung, Warteg, Warkop & Gang primitives and 8x8 brand atlas slots 58..63 exist and are grounded', () => {
  for (const id of [13, 27, 58, 59, 60, 61, 62, 63]) {
    assert.ok(JKT_BRANDS.some(b => b.id === id), `Expected JKT_BRANDS id ${id}`);
  }
  const extra = createExtraArchGeometries();
  const lod = EXTRA_LODC({ tier: 2 });
  for (const key of ['wartegEtalase', 'warungSachetRack', 'wartegBenchTable', 'gangPortalSign']) {
    assert.ok(extra[key], `Missing primitive geometry ${key}`);
    assert.ok(extra[key].attributes.position.count > 12, `Empty geometry ${key}`);
    assert.ok(lod[key], `Missing EXTRA_LODC entry for ${key}`);
    assert.ok(EXTRA_MAT_KIND[key], `Missing EXTRA_MAT_KIND entry for ${key}`);
    // Verify grounded embed down to PLINTH_EMBED_Y (-0.15 m)
    const pos = extra[key].attributes.position.array;
    let minY = Infinity;
    for (let i = 1; i < pos.length; i += 3) if (pos[i] < minY) minY = pos[i];
    assert.ok(minY <= -0.14 && minY >= -0.20, `Expected ${key} grounded to -0.15 m, got minY=${minY}`);
  }
});

test('Kemanggisan & Tanjung Duren Selatan grammar recovers pitched roofs and pins verified POIs without touching non-zone buildings', () => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const Qd = raw[0].q;
  const pts2 = a => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  const centroid = rg => {
    let sx = 0, sz = 0;
    for (const [x, z] of rg) { sx += x; sz += z; }
    return [sx / rg.length, sz / rg.length];
  };
  const REC = { b: raw.filter(r => r.k === 'b').map(r => ({ ...r })) };

  // Verify morphological subzones map cleanly to satellite-verified quadrants
  assert.equal(resolveKemanggisanTdSubzone(-4140, -200), 'TD-KAMPUNG');
  assert.equal(resolveKemanggisanTdSubzone(-4360, -200), 'TD-PERUMAHAN');
  assert.equal(resolveKemanggisanTdSubzone(-4260, 420), 'KM-KOMPLEK-BI');
  assert.equal(resolveKemanggisanTdSubzone(-3960, 420), 'KM-KAMPUNG-JAYA');
  assert.equal(resolveKemanggisanTdSubzone(-3950, 680), 'KM-UTAMA-COMMERCIAL');
  assert.equal(resolveKemanggisanTdSubzone(-3805, 450), 'KM-GOLKAR-SEKNEG');
  assert.equal(resolveKemanggisanTdSubzone(0, -900), null); // Monas untouched

  const stats = hydrateKemanggisanTanjungDuren(REC, { placeInfill: null, pts2, centroid, Qd });
  assert.ok(stats.hydrated > 1500, `Expected >1500 hydrated buildings across Zones A & B, got ${stats.hydrated}`);
  assert.ok(stats.pitchedRecovered > 800, `Expected >800 pitched roofs recovered from rf=0, got ${stats.pitchedRecovered}`);
  assert.equal(stats.pinned, Object.keys(KM_TD_VERIFIED_BUILDINGS).length);

  // Verify SPBU Pertamina 34.114.07 converts to open fuel canopy (rf=2), Indomaret pinned, & Masjid Al Hidayah gets dome
  const pertamina = REC.b.find(r => r.id === 'w504683558');
  assert.equal(pertamina.rf, 2);
  assert.equal(pertamina.t, 'fuel');
  const indo = REC.b.find(r => r.id === 'w504921264');
  assert.equal(indo.brandHint, 'indomaret');
  const hidayah = REC.b.find(r => r.id === 'w162929136');
  assert.equal(hidayah.dome, 1);
});
