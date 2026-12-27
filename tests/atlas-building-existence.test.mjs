import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateContextualZoneLots, planAtlasParcelEnvironment } from '../src/world/buildings/zone-block-fabric.js';

const REC = {
  r: [{ id:'wRoad', w:8, p:[-100,0,100,0], c:'residential' }],
  b: [{ id:'w39202', k:'b', n:'Mapped house', r:[[142,142,156,142,156,156,142,156]], h:5.2 }],
  a: [], w: [],
};
const opts = { REC, Qd:1, slab:[-350,-350,350,350], cfg:{ MAX_LOTS:28, MAX_INTERIOR_LOTS:0 } };

test('sparse real-world street may propose synthetic lots but never returns a live building for admission',()=> {
  const preserved = structuredClone(REC);
  const plan = generateContextualZoneLots(opts); // separate simulated planner stays available
  assert.ok(plan.lots.length>5);
  const atlas = planAtlasParcelEnvironment(opts);
  assert.equal(atlas.stats.buildingAdmission,'source-backed-only');
  assert.equal(atlas.stats.lotsGenerated,0);
  assert.equal(atlas.stats.interiorLots,0);
  assert.equal(atlas.stats.proposalsNotMaterialized,plan.lots.length);
  assert.ok(!('lots' in atlas));
  assert.deepEqual(atlas.openSpacePockets,[]);
  assert.equal(atlas.stats.openPocketProposalsNotMaterialized,plan.openSpacePockets.length);
  assert.deepEqual(atlas.promenadeSeats,plan.promenadeSeats);
  assert.deepEqual(REC,preserved);
});

test('the production atlas builder does not call drafted plot-placement hooks before geometry/feature registration',()=> {
  const text = readFileSync(new URL('../src/world/buildings/osm-buildings.js',import.meta.url),'utf8');
  assert.match(text,/\bplanAtlasParcelEnvironment\(\s*\{/);
  assert.doesNotMatch(text,/\bREC\.b\.push\b/);
  assert.doesNotMatch(text,/\.planShopfronts\s*\(/);
  assert.match(text,/hydrateKyaiTapaCorridor\(REC,\s*\{\s*pts2, centroid, Qd\s*\}\)/);
  assert.match(text,/hydrateKemanggisanTanjungDuren\(REC,\s*\{\s*pts2, centroid, Qd\s*\}\)/);
});
