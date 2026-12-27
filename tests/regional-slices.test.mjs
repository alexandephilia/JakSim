import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { regionalDetail, runRegionalSlices } from '../src/world/landmarks/regional-slices.js';
import { collectLocalFootprints, regionalInputs } from '../src/world/landmarks/regional-inputs.js';
import { clearance, GROGOL, planStreets } from '../src/world/landmarks/grogol-campus-plan.js';
import { ZONE, planJatibaru } from '../src/world/landmarks/jatibaru-plan.js';
import { AREA, planRasuna } from '../src/world/landmarks/rasuna-epicentrum-plan.js';
import { GARDEN_AREA, GARDEN_HOSTS, planGarden } from '../src/world/landmarks/scbd-garden-plan.js';

test('packed bounds retain through roads, enclosing parcels and distant named hosts', () => {
  const REC = {
    r: [{ p: [-1000, 0, 1000, 0] }],
    b: [{ id: 'anchor', r: [[800, 800, 900, 800, 900, 900]] }],
    a: [{ t: 'pa', r: [[-1000, -1000, 1000, -1000, 0, 1000]] }],
  };
  const zone = { x: [-1, 1], z: [-1, 1] };
  const result = runRegionalSlices({}, regionalInputs({ REC, Qd: 1, pts2: p => p }, [zone], { anchors: new Set(['anchor']) }));
  assert.equal(result.roads[0].l, REC.r[0].p);
  assert.equal(result.lots[0], REC.a[0].r[0]);
  assert.equal(result.rings.get('anchor'), REC.b[0].r[0]);
  assert.deepEqual(result.blds, []);
});

test('local footprint filtering agrees across cached, packed and unscaled atlas inputs', () => {
  const b = [
    { id: 'outside', r: [[-80, -60, -60, -60, -80, -40]] },
    { id: 'enclosing', r: [[-40, -40, 40, -40, 40, 40, -40, 40]] },
    { id: 'boundary', r: [[2, 0, 8, 0, 2, 8]] },
  ];
  const cached = [[-40, -30, -30, -20], [-20, -20, 20, 20], [1, 0, 4, 4]];
  for (const mode of ['decoded', 'packed', 'cached']) {
    const rows = [];
    let decoded = 0;
    const ctx = { REC: { b }, Qd: mode === 'packed' ? 0.5 : undefined, pts2: flat => {
      decoded++;
      return Array.from({ length: flat.length / 2 }, (_, i) => [flat[2*i] / 2, flat[2*i+1] / 2]);
    } };
    if (mode === 'cached') b.forEach((record, i) => { record._bb = cached[i]; });
    runRegionalSlices({}, collectLocalFootprints(ctx, -1, -1, 1, 1, (record, ring, ...bounds) => rows.push([record.id, ring.length, ...bounds])));
    assert.deepEqual(rows, [['enclosing', 4, -20, 20, -20, 20], ['boundary', 3, 1, 4, 0, 4]]);
    assert.equal(decoded, mode === 'decoded' ? 3 : 2);
  }
});

test('late offline callbacks and immediate streamed callbacks emit the same detail once', async () => {
  let stored;
  const events = [];
  function* emit(id) { events.push(id); yield true; events.push(id + 1); }
  runRegionalSlices({}, regionalDetail({}, fn => { stored = fn; }, emit));
  assert.deepEqual(events, []);
  stored(7);
  const ctx = { _syncEmitRegion: 'south', yieldStreamSlice: () => {
    assert.equal(ctx._syncEmitRegion, null);
    events.push('frame');
  } };
  await runRegionalSlices(ctx, regionalDetail(ctx, fn => fn(7), emit));
  assert.deepEqual(events, [7, 8, 7, 'frame', 8]);
  assert.equal(ctx._syncEmitRegion, 'south');
});

test('four district plans match full-atlas output in source order', t => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const REC = { b: [], r: [], a: [] }, q = raw[0].q;
  for (const r of raw) REC[r.k]?.push(r);
  const pts2 = flat => {
    const pairs = [];
    for (let i = 0; i < flat.length; i += 2) pairs.push([flat[i] * q, flat[i + 1] * q]);
    return pairs;
  };
  const roads = REC.r.map(r => ({ w: r.w || 3, c: r.c, n: r.n, l: pts2(r.p) }));
  const rings = new Map(REC.b.map(b => [b.id, pts2(b.r[0])]));
  const blds = [...rings.values()].filter(r => r.length >= 3);
  const garden = (roads, blds, lots, rings) =>
    planGarden(roads, blds, lots, id => rings.get(id), clearance(roads, blds, GARDEN_AREA));
  for (const [zone, plan, opts] of [
    [GROGOL, planStreets, { lotTypes: null }],
    [ZONE, planJatibaru, { lotTypes: /^(pa|pi|pv)$/ }],
    [AREA, planRasuna, { keepRoad: r => /Riverside Rasuna/.test(r.n) }],
    [GARDEN_AREA, garden, { anchors: GARDEN_HOSTS }],
  ]) {
    const lots = REC.a.filter(a => (opts.lotTypes ?? /^(pa|pi|pv|wa)$/).test(a.t)).map(a => pts2(a.r[0]));
    const local = runRegionalSlices({}, regionalInputs({ REC, Qd: q, pts2 }, [zone], opts));
    const { K: fullIndex, ...full } = plan(roads, blds, lots, rings);
    const { K: localIndex, ...actual } = plan(local.roads, local.blds, local.lots, local.rings);
    assert.deepEqual(actual, full, plan.name);
    assert.ok(local.blds.length < blds.length / 10);
    t.diagnostic(`${plan.name}: ${local.blds.length}/${blds.length} footprints`);
  }
});

test('regional work resumes in order, releases scene ownership and respects frame deadlines', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const output = [];
  const ctx = {
    state: { presentationReady: true },
    _syncEmitRegion: 'west',
    async yieldStreamSlice() {
      assert.equal(ctx._syncEmitRegion, null);
      output.push('frame');
      now += 32;
    },
  };
  function* emit() {
    for (let i = 0; i < 7; i++) {
      assert.equal(ctx._syncEmitRegion, 'west');
      output.push(i);
      now++;
      yield;
    }
    return 'complete';
  }
  assert.equal(await runRegionalSlices(ctx, emit()), 'complete');
  assert.deepEqual(output, [0, 1, 2, 'frame', 3, 4, 5, 'frame', 6]);
  output.length = 0;
  assert.equal(runRegionalSlices({}, emit()), 'complete');
  assert.deepEqual(output, [0, 1, 2, 3, 4, 5, 6]);
});

test('failed frame handoff closes the builder without emitting the tail or losing ownership', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const ctx = { _syncEmitRegion: 'south', yieldStreamSlice: async () => { throw new Error('interrupted'); } };
  let closed = false;
  function* emit() {
    try {
      now += 20;
      yield;
      assert.fail('must not resume');
    } finally {
      closed = true;
    }
  }
  await assert.rejects(runRegionalSlices(ctx, emit()), /interrupted/);
  assert.equal(closed, true);
  assert.equal(ctx._syncEmitRegion, 'south');
});
