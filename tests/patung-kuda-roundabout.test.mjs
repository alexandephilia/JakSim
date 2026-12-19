import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initRoads } from '../src/world/roads.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { THAMRIN_PRECINCT_NO_TREE_RECTS } from '../src/world/landmarks/thamrin-precinct-plan.js';

const PK_BUSWAYS = [
  'w449670348', 'w449670349', 'w453475577', 'w1239781922', 'w1239781923',
  'w1239781924', 'w1239781925', 'w1249398754', 'w1249398755', 'w1249895907',
  'w1249895908', 'w1249895909', 'w1249895910',
];

const PK_OMITTED_WAYS = [
  'w1369662485', 'w1369662486', 'w1369662487', 'w1369662488', 'w1369662489',
  'w1379383686', 'w1451248422', 'w1451248423', 'w1485764785', 'w1485764786',
  'w1485764787', 'w1485764788', 'w1485819708', 'w1485819709',
];

async function runRoadsFixture(suffix) {
  const data = JSON.parse(gunzipSync(readFileSync(new URL(`../public/compiled/world${suffix}.json.gz`, import.meta.url))));
  const q = data[0].q;
  const pts2 = p => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i] * q, p[2 * i + 1] * q]);
  const local = data.filter(r => r.k === 'r' && pts2(r.p).some(([x, z]) => x > -680 && x < -340 && z > -450 && z < 871));
  const DX = Object.fromEntries(data.filter(r => ['sigMeta', 'xw', 'xwMeta', 'stop'].includes(r.k)).map(r => [r.k, r]));
  const ctx = {
    Qd: q, pts2, REC: { b: [], l: [], w: [], a: [], r: local }, DX,
    SX0: -720, SX1: -270, SZ0: -440, SZ1: 1020,
    loaderSet() {}, tick0() {}, scene: new THREE.Scene(), CFG: {}, state: {}, PICK: [],
    patch: m => m, groundMat: k => k, WORLD_ANCHORS: { crosswalks: [] },
  };
  initMath(ctx);
  const win = globalThis.window;
  globalThis.window = {};
  const paint = [];
  const captured = [];
  const end = Symbol('zebra-flush');
  ctx.addFeat = (k, r) => r.id ?? '';
  ctx.Buckets = class { add() {} flush(k) { if (k === 10) throw end; return []; } };
  ctx.GB = class { add() {} put() {} slopedWall() {} box() {} cyl() {} beam() {} };
  ctx.groundAttrs = g => { g.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; };
  ctx.ribbon = (pl, w, y, road, rd2, id, yfn, wfn, normal, asym) => {
    if (id === -1 && w === 3.2 && y > 0.60) paint.push(pl.p);
    const r = local.find(item => item.id === id);
    if (r) captured.push({ r, pl, y0: y, yfn, asym, finish: rd2[1], flags: road[2] });
    return new THREE.BufferGeometry();
  };
  try {
    await assert.rejects(initRoads(ctx), err => err === end);
  } finally {
    globalThis.window = win;
  }
  const byId = new Map(captured.map(rd => [rd.r.id, rd]));
  const index = createRoadCorridorIndex(captured);
  return { ctx, byId, paint, index };
}

for (const suffix of ['', '-canonical']) {
  test(`Patung Kuda roundabout busways & crossings (${suffix || 'legacy'})`, async t => {
    const { ctx, byId, paint, index } = await runRoadsFixture(suffix);

    // Duplicate buried w1249398754 must not emit a conflicting visual ribbon on Bs.
    assert.equal(byId.get('w1249398754'), undefined, 'w1249398754 must stay suppressed visually');

    // All other 12 Patung Kuda & approach busways must be normalized to single-lane 3.6 m.
    for (const id of PK_BUSWAYS) {
      if (id === 'w1249398754') continue;
      const entry = byId.get(id);
      assert.ok(entry, `missing busway ${id}`);
      assert.deepEqual([entry.r.w, entry.r.ln], [3.6, 1], `${id} must stay 3.6m 1-lane`);
    }

    // Ring BRT segments must use strictly distinct ordered heights (zero coplanar flicker).
    const pkRingIds = ['w1239781922', 'w453475577', 'w1249895907', 'w1249398755', 'w1249895909'];
    const pkRingYs = pkRingIds.map(id => byId.get(id).y0).sort((a, b) => a - b);
    for (let i = 1; i < pkRingYs.length; i++) {
      assert.ok(pkRingYs[i] - pkRingYs[i - 1] >= 0.002, `coplanar PK ring busways: ${pkRingYs}`);
    }
    for (const id of ['w449670349', 'w1239781923', 'w1239781924', 'w1249895908']) {
      const e = byId.get(id);
      assert.equal(e.flags & 2, 0, `${id} must not paint red X-ribbon across roundabout`);
      assert.ok(e.flags & 64, `${id} must suppress duplicate lane dashes`);
      assert.ok(e.y0 < 0.52, `${id} must sit below red BRT ring`);
    }

    // All 9 primary roundabout arcs must use strictly distinct ordered heights (zero dash Z-fighting).
    const prIds = ['w450695556', 'w1058786384', 'w1058776741', 'w1086152178', 'w1092811622', 'w1504956866', 'w1249398756', 'w1249895912', 'w1252511139'];
    const prYs = prIds.map(id => byId.get(id).y0).sort((a, b) => a - b);
    for (let i = 1; i < prYs.length; i++) {
      assert.ok(prYs[i] - prYs[i - 1] >= 0.002, `coplanar PK primary ring segments: ${prYs}`);
    }

    // All 14 curved/diagonal perimeter footway arcs must be omitted and replaced by 4 clean arms.
    const plan = ctx.thamrinFrontage;
    assert.ok(plan, 'thamrinFrontage must initialize');
    for (const id of PK_OMITTED_WAYS) {
      assert.ok(plan.owned.has(id), `expected perimeter arc ${id} owned/omitted`);
    }
    const pkArms = ctx.WORLD_ANCHORS.crosswalks.filter(a => a.crossingArm?.startsWith('patung-kuda-'));
    assert.equal(pkArms.length, 4, `expected 4 Patung Kuda arms, got ${pkArms.map(a => a.crossingArm).join(', ')}`);
    assert.equal(new Set(pkArms.map(a => a.crossingArm)).size, 4);

    // Every emitted zebra run inside Patung Kuda bbox must be orthogonal (no diagonal chords)
    // and sit on drivable asphalt.
    const pkPaint = paint.filter(([a, b]) => {
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      return mx >= -575 && mx <= -455 && mz >= -390 && mz <= -275;
    });
    assert.ok(pkPaint.length >= 4, `expected >=4 Patung Kuda paint runs, got ${pkPaint.length}`);
    for (const [a, b] of pkPaint) {
      const dx = Math.abs(b[0] - a[0]), dz = Math.abs(b[1] - a[1]);
      assert.ok(Math.min(dx, dz) < 0.12 * Math.max(dx, dz), `diagonal zebra at ${JSON.stringify([a, b])}`);
      for (const [x, z] of [a, b, [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5]]) {
        assert.ok(index.minGroundEdgeClearance(x, z, { maxDist: 5 }) < 0.15, `zebra off asphalt at ${x},${z}`);
      }
    }
    t.diagnostic(`pkPaint=${pkPaint.length} arms=${pkArms.map(a => a.crossingArm).join(',')}`);
  });
}

test('Patung Kuda single-owner fountain rim & tree exclusion invariants', () => {
  const monasSrc = readFileSync(new URL('../src/world/landmarks/monas-ring-outer-blocks.js', import.meta.url), 'utf8');
  assert.doesNotMatch(monasSrc, /new THREE\.TorusGeometry\(23\.5/, 'duplicate offset marble torus must stay removed');
  assert.doesNotMatch(monasSrc, /new THREE\.TorusGeometry\(24\.6/, 'duplicate offset red torus must stay removed');
  assert.doesNotMatch(monasSrc, /putStreetLamp\(px \+ Math\.cos\(a\) \* 26\.8/, 'busway-blocking lamps must stay removed');
  assert.doesNotMatch(monasSrc, /putZebraCross\(-515\.0, -372\.0/, 'fake Patung Kuda north zebra must stay removed');
  assert.doesNotMatch(monasSrc, /putZebraCross\(-468\.0, -334\.0/, 'fake Patung Kuda east zebra must stay removed');

  const detailSrc = readFileSync(new URL('../src/world/landmarks/thamrin-precinct-detail.js', import.meta.url), 'utf8');
  assert.match(detailSrc, /const ax = -515\.25, az = -330\.25;/, 'fountain must align with OSM pond w256807121');
  assert.doesNotMatch(detailSrc, /RingGeometry\(23\.2, 26\.8/, 'oversized terracotta ring under busway must stay removed');
  assert.match(detailSrc, /TorusGeometry\(23\.44, 0\.30/, 'stepped terracotta coping collar must clear 23.78m busway');
  assert.match(detailSrc, /TorusGeometry\(23\.44, 0\.24/, 'white coping rim must clear 23.78m busway');
  assert.match(detailSrc, /const emitJetArc =/, 'Air Mancur Thamrin must use smooth parabolic jet arcs');
  assert.match(detailSrc, /const pkPoolRing =/, 'Patung Kuda pool w256807122 must have watertight coping rim');

  const pkTreeRect = THAMRIN_PRECINCT_NO_TREE_RECTS.find(([l, r, t, b]) => l <= -562 && r >= -468 && t <= -424 && b >= -278);
  assert.ok(pkTreeRect, 'THAMRIN_PRECINCT_NO_TREE_RECTS must cover Patung Kuda roundabout and south splitter island');
  assert.ok(pkTreeRect[1] <= -468, 'M.H. Thamrin statue (-460.5, -331.5) must stay outside no-tree rect');
});
