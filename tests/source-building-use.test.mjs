import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { explicitNonResidentialType, isResidentialShellTag, classifyOvertureCategory, INFERRED_TYP, INFERRED_TYP_NAME } from '../src/world/buildings/civic-taxonomy.js';
import { resolveSourceRoofStack, seatSourceRoofStack } from '../src/world/buildings/source-roof-stacks.js';
import { hostHeight, idSeed } from '../src/world/buildings/host-frame.js';
import { classifyOsmBuildings } from '../scripts/audit-osm-quarantine.mjs';

const variants = ['world', 'world-canonical'];
const atlas = base => JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/'+base+'.json.gz')));

test('source uses are exact, not a guessed subtype or a substring of warehouse', ()=>{
  for (const t of ['warehouse','industrial','hangar','factory']) assert.equal(explicitNonResidentialType(t), 'industri');
  for (const t of ['museum','sports_hall','sports_centre','grandstand','fire_station']) assert.equal(explicitNonResidentialType(t), 'institusi');
  assert.equal(explicitNonResidentialType('power_substation'), 'ancillary');
  assert.equal(isResidentialShellTag('warehouse'), false);
  assert.equal(isResidentialShellTag('semidetached_house'), true);
  assert.equal(isResidentialShellTag('terrace'), true);
  assert.equal(explicitNonResidentialType('house'), '');
  assert.equal(explicitNonResidentialType('yes'), '');
  assert.equal(explicitNonResidentialType('retail'), '');
  assert.notEqual(classifyOvertureCategory('', 'warehouse').typ, INFERRED_TYP.RUMAH);
  assert.equal(INFERRED_TYP_NAME[INFERRED_TYP.INDUSTRI], 'industri');
});

for (const v of variants) test(v + ': shared upper roof preserves exact lower footprints; legacy duplicates do not reappear', ()=>{
  const w = atlas(v), geom = w.filter(r=>r.k==='b' && r.id.startsWith('w11932743'));
  const stack = resolveSourceRoofStack(geom);
  assert.ok(stack);
  assert.equal(stack.roof.id, 'w1193274355');
  assert.deepEqual([...stack.ids], ['w1193274348', 'w1193274349']);
  assert.equal(resolveSourceRoofStack(geom.filter(r=>r!==stack.roof)), null);
  assert.equal(resolveSourceRoofStack(geom.map(r=> r===stack.roof ? {...r, t:'house'} : r)), null);
  assert.equal(resolveSourceRoofStack(geom.map(r=> r===stack.lower[0] ? {...r, siteRole:'held'} : r)), null);
  assert.equal(resolveSourceRoofStack(geom.map(r=> r===stack.lower[0]
    ? {...r, r:r.r.map(rg=>rg.map((val,i)=>(i & 1) ? val : val+300))} : r)), null);
  const diff = classifyOsmBuildings({buildings:geom, coordScale:w[0].q});
  assert.equal(diff.topDuplicates.some(r=>stack.ids.has(r.id)), false);
  assert.equal(diff.strictSuppressIds.some(id=>stack.ids.has(id)), false);
  const originalRings = structuredClone([stack.roof, ...stack.lower].map(r=>r.r));
  seatSourceRoofStack(stack);
  assert.equal(stack.roof.rf, 2);
  assert.equal(stack.roof.heightSource, 'estimated_seat_from_osm_layer_2');
  assert.ok(stack.roof.h - stack.roof.mh > .39 && stack.roof.h - stack.roof.mh < .41);
  for (const r of stack.lower) {
    assert.equal(r._underSourceRoof, true);
    assert.equal(r.rf, 0);
    assert.ok(stack.roof.mh - hostHeight(r.h, idSeed(r.id)) >= .0399);
  }
  assert.deepEqual([stack.roof, ...stack.lower].map(r=>r.r), originalRings);
  // Future evidence-backed dimensions take precedence over the fitted fallback.
  stack.roof.mh = 7; stack.roof.h = 8; stack.roof.heightSource = 'osm_explicit';
  seatSourceRoofStack(stack);
  assert.equal(stack.roof.mh, 7);
  assert.equal(stack.roof.h, 8);
  assert.equal(stack.roof.heightSource, 'osm_explicit');
});
