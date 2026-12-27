import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { emitAtlasSiteEnvironments } from '../src/world/buildings/tpu-rth-kits.js';

const hosts = ['w506380007', 'w483365888', 'w483365886'];
const streetIds = ['w755769006', 'w654671456', 'w1107190588', 'w594905122', 'w1494634753'];

function fixture(atlas) {
  const rows = JSON.parse(gunzipSync(readFileSync(new URL(
    `../public/compiled/${atlas}.json.gz`, import.meta.url
  ))));
  const q = rows[0].q;
  assert.deepEqual(rows[0].slab, [-4450, -1985, 1185, 7150]);
  const targetRows = hosts.map(id => rows.find(row => row.k === 'b' && row.id === id));
  for (const row of targetRows) {
    assert.equal(row?.t, 'apartments');
    assert.ok(row.h >= 18 && !(row.mh > 0.5));
  }
  const roads = streetIds.map(id => rows.find(row => row.k === 'r' && row.id === id));
  assert.ok(roads.every(road => road?.p?.length >= 4));
  const rptra = rows.find(row => row.k === 'a' && row.id === 'w487370072');
  if (atlas === 'world') assert.equal(rptra?.n, 'RPTRA Kebon Sirih');
  const buildings = targetRows.map(r => ({
    r,
    typ: 'apartemen',
    ring: Array.from({ length: r.r[0].length / 2 }, (_, k) => [
      r.r[0][k * 2] * q, r.r[0][k * 2 + 1] * q,
    ]),
  }));
  return { buildings, roads, rptra };
}

function run(buildings) {
  const quads = [], props = [], walk = [], smart = [];
  // Exercise the admission decision even if every spatial probe of the north strip succeeds.
  // This models the collision-clear candidate, not a surveyed parcel boundary.
  const ctx = {
    WORLD_ANCHORS: { parkedVehicles: [], seats: [] },
    roadIntel: { isOnGroundCarriageway: (x, z) => z > -73 || z < -94 },
    worldSimRegistry: { emitWalkSurface: v => walk.push(v) },
    spatialAwareness: { registerSmartObject: v => smart.push(v) },
  };
  const builder = { addSiteQuad: (...v) => quads.push(v), addPrim: (...v) => props.push(v) };
  const stats = emitAtlasSiteEnvironments(ctx, buildings, () => builder);
  return { stats, quads, props, walk, smart, ...ctx.WORLD_ANCHORS };
}

for (const atlas of ['world', 'world-canonical']) {
  test(`${atlas}: Kwitang known false yard never emits physical or simulated objects, independent of input order`, () => {
    const { buildings, roads, rptra } = fixture(atlas);
    const readSource = () => JSON.stringify([buildings, roads, rptra]);
    const before = readSource();
    for (const list of [buildings, [...buildings].reverse(), ...buildings.map(b => [b])]) {
      const out = run(list);
      assert.equal(out.stats.aptYardsMounted, 0);
      for (const k of ['quads', 'props', 'walk', 'smart', 'parkedVehicles', 'seats']) {
        assert.deepEqual(out[k], [], k);
      }
    }
    assert.equal(readSource(), before, 'existing source footprints, roads, and park must not be mutated');
  });

  test(`${atlas}: the local hold does not blanket-suppress the existing macro yard emitter`, () => {
    const { buildings: [host] } = fixture(atlas);
    const nearbyControl = { ...host, r: { ...host.r, id: 'kwitang-fixture-control' } };
    const out = run([host, nearbyControl]);
    assert.equal(out.stats.aptYardsMounted, 1);
    assert.ok(out.quads.some(q => q[11][2] === 0.76));
    assert.equal(out.props.length, 5);
    assert.equal(out.walk[0].owner, nearbyControl.r.id);
    assert.equal(out.smart[0].id, `so_apt_yard_${nearbyControl.r.id}`);
    assert.equal(out.seats[0].source, `apt_pool_${nearbyControl.r.id}`);
    assert.equal(out.parkedVehicles.length, 1);
  });
}
