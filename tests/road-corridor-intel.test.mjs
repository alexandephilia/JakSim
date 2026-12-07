import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  classifyMedianProfile,
  createRoadCorridorIndex,
  samplePolylineAt,
} from '../src/world/road-corridor-intel.js';

function loadRealOsmRoads() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  return raw.slice(1).filter((d) => d.k === 'r').map((r) => ({ ...r, pts: pts2(r.p) }));
}

test('grade separation isolates elevated flyovers from ground carriageway envelopes', () => {
  const roads = [
    { id: 'gnd_mw', c: 'motorway', w: 12, y: 0, pts: [[0, 0], [100, 0]] },
    // Elevated flyover crossing perpendicularly at x=50, y=7.2 m
    { id: 'fly_over', c: 'motorway', w: 10, y: 1, bk: 'fly', pts: [[50, -40], [50, 40]] },
    // Ramp that rises continuously from y=0.5m (s=0) to y=6.5m (s=60)
    {
      r: { id: 'ramp_var', c: 'motorway_link', w: 7, y: 1 },
      pl: { p: [[0, 30], [30, 30], [60, 30]] },
      yfn: (s) => 0.5 + (s / 60) * 6.0,
    },
  ];
  const idx = createRoadCorridorIndex(roads);

  // Ground motorway is protected inside half-width (6 m)
  assert.equal(idx.isOnGroundCarriageway(50, 0, 0.0), true);
  // Under the elevated flyover away from the ground motorway MUST remain free!
  assert.equal(idx.isOnGroundCarriageway(50, 20, 0.0), false);
  // Lower touchdown segment of variable ramp (y < 2.2 m at s=0..15) IS ground carriageway
  assert.equal(idx.isOnGroundCarriageway(8, 30, 0.0), true);
  // Elevated segment of variable ramp (y > 3.5 m at s=30..60) is NOT ground carriageway
  assert.equal(idx.isOnGroundCarriageway(52, 30, 0.0), false);
});

test('oriented footprint span guard catches turf corner overhang onto highway shoulder', () => {
  const idx = createRoadCorridorIndex([
    { id: 'mw1', c: 'motorway', w: 12, y: 0, pts: [[0, 0], [100, 0]] },
  ]);
  // Road edge is at z = 6.0 m. A 5.15x5.15 m tile centered at z = 8.4 m has edge at z = 5.825 m -> intrudes!
  assert.equal(idx.checkSegmentSpanClear(50, 8.4, 1, 0, 2.575, 2.575, 0.0), false);
  // Shifted cleanly to z = 9.0 m -> inner edge at z = 6.425 m -> completely clear!
  assert.equal(idx.checkSegmentSpanClear(50, 9.0, 1, 0, 2.575, 2.575, 0.0), true);
});

test('classifyMedianProfile enforces Jakarta toll center median zero-tree rule', () => {
  assert.equal(classifyMedianProfile(0.40, 'toll_center'), 'none');
  assert.equal(classifyMedianProfile(0.95, 'toll_center'), 'jersey_only');
  assert.equal(classifyMedianProfile(1.80, 'toll_center'), 'toll_potted_median');
  assert.equal(classifyMedianProfile(4.50, 'toll_center'), 'toll_potted_median');
  assert.equal(classifyMedianProfile(1.80, 'toll_separator'), 'curbed_shrub_berm');
  assert.equal(classifyMedianProfile(3.60, 'toll_separator'), 'columnar_palm_berm');
  assert.equal(classifyMedianProfile(6.50, 'toll_separator'), 'landscaped_island');
});

test('real OSM Tol Dalam Kota & S. Parman corridor extraction guarantees zero carriageway overlaps + mutation proof', () => {
  const roads = loadRealOsmRoads();
  const idx = createRoadCorridorIndex(roads);

  const TOL_W = ['w320149213'];
  const TOL_E = ['w413471396', 'w1487818717', 'w1487818718'];
  const BUS_W = ['w514166622', 'w719899977', 'w334448293'];
  const TRK_W = ['w1288756516', 'w320147640', 'w765614258', 'w759836188', 'w413471399'];
  const BUS_E = ['w708010955', 'w1265757790', 'w1236956471', 'w560008940'];
  const TRK_E = ['w687482125', 'w687482124', 'w687482123', 'w692805666', 'w687482122', 'w687482121', 'w687482120', 'w761841242', 'w761841241'];

  const centerRuns = idx.extractParallelMedianStrips({
    leftIds: TOL_W, rightIds: TOL_E, role: 'toll_center', step: 3.6, maxPairGap: 9.5, minClearW: 0.65, edgeMargin: 0.22,
  });
  const centerLen = centerRuns.reduce((acc, r) => acc + r.length, 0);
  assert.ok(centerLen > 700, `Expected >700m continuous Tol Dalam Kota center median, got ${centerLen.toFixed(1)}m`);

  for (const run of centerRuns) {
    for (const s of run.samples) {
      assert.ok(
        s.profile === 'toll_potted_median' || s.profile === 'jersey_only',
        `Center median must never emit tall-tree profile, got ${s.profile}`,
      );
      const clr = idx.minGroundEdgeClearance(s.x, s.z);
      assert.ok(clr >= 0.20, `Center median sample [${s.x.toFixed(1)},${s.z.toFixed(1)}] overlaps road (clear=${clr.toFixed(2)}m)`);
    }
  }

  for (const [label, spec] of [
    ['westSep', { leftIds: TOL_W, rightIds: [...BUS_W, ...TRK_W], role: 'toll_separator', step: 4.0, maxPairGap: 16.0, minClearW: 0.85, edgeMargin: 0.24 }],
    ['eastSep', { leftIds: TOL_E, rightIds: [...BUS_E, ...TRK_E, 'w164123495'], role: 'toll_separator', step: 4.0, maxPairGap: 16.0, minClearW: 0.85, edgeMargin: 0.24 }],
  ]) {
    const runs = idx.extractParallelMedianStrips(spec);
    assert.ok(runs.length >= 1, `Expected >=1 ${label} run`);
    for (const run of runs) {
      for (const s of run.samples) {
        const clr = idx.minGroundEdgeClearance(s.x, s.z);
        assert.ok(clr >= 0.20, `${label} sample [${s.x.toFixed(1)},${s.z.toFixed(1)}] overlaps road (clear=${clr.toFixed(2)}m)`);
      }
    }
  }

  // JPO Tanjung Duren (w436537361) safe piers must ALL clear ground roads >= 0.65 m
  const piers = idx.findSafePierPositions(-3918.0, -828.5, -3842.5, -905.5, { minClear: 0.65, minSpacing: 11.0 });
  assert.ok(piers.length >= 2, `Expected >=2 road-safe JPO piers, got ${piers.length}`);
  for (const p of piers) {
    assert.ok(p.clearance >= 0.65, `JPO pier [${p.x.toFixed(1)},${p.z.toFixed(1)}] clear=${p.clearance.toFixed(2)}m < 0.65m`);
  }

  // East S. Parman outer verge ribbon must stay 100% off carriageway
  const eastVerge = idx.extractOuterRoadsideRibbon({
    wayIds: ['w687482122', 'w687482121', 'w687482120', 'w761841242'],
    towardXZ: [0.70, -0.70],
    offsetFromEdge: 3.1,
    step: 6.5,
    minOtherRoadClear: 1.4,
    minSelfClear: 2.2,
  });
  assert.ok(eastVerge.length >= 1, 'Expected >=1 East S. Parman outer verge run');
  for (const run of eastVerge) {
    for (const s of run.samples) {
      assert.equal(idx.isOnGroundCarriageway(s.x, s.z, 1.0), false);
    }
  }

  // Highway tree allowance rejects trunks inside asphalt and forces columnar clamping near Tol Dalam Kota
  const tolW = idx.getRoad('w320149213');
  const spMid = samplePolylineAt(tolW.pts, tolW.cumLen, tolW.totalLen * 0.4);
  assert.equal(idx.classifyHighwayTreeAllowance(spMid.x, spMid.z, 4.0).allowed, false);

  // MUTATION PROOF: legacy broken hardcoded coords MUST be caught as carriageway overlaps!
  assert.equal(idx.isOnGroundCarriageway(-3955, -948, 0.20), true, 'Old westBermPts [-3955,-948] must fail road guard');
  assert.equal(idx.isOnGroundCarriageway(-4192, -1242, 0.20), true, 'Old tomang vergePts [-4192,-1242] must fail road guard');
  assert.equal(idx.isOnGroundCarriageway(-3896, -894, 0.20), true, 'Old KM post [-3896,-894] must fail road guard');

  // JPO Z-jog clearance proof: JPO Neo Soho (w1103666910 + w1316970112) jog [-4099,-1062]->[-4083.5,-1047.5] MUST reject trees!
  assert.ok(idx.jpoSegmentCount > 0, 'Expected elevated JPO segments indexed from real OSM data');
  assert.equal(idx.isNearJpo(-4091.2, -1054.8, 3.6), true, 'Tree piercing Z-shaped JPO Neo Soho jog must be rejected');
  assert.equal(idx.isNearJpo(-4083.5, -1047.5, 3.6), true, 'Tree at JPO Neo Soho corner landing must be rejected');
  assert.equal(idx.isNearJpo(-4040.0, -1000.0, 3.6), false, 'Clear point away from JPO must remain allowed');
});
