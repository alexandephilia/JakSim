import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlaceCellCache, encodePlaceCell, decodePlaceCell } from '../src/core/place-cell-cache.js';
import { PlaceStreamer } from '../src/world/buildings/place-streamer.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createPredictiveWorldStreamer, REGION_STATE } from '../src/core/world-streamer.js';
import { createCitizenLedger } from '../src/sim/citizen-ledger.js';
import { CitywideAffordanceRegistry } from '../src/sim/citywide-world-intelligence.js';
import { createWorldContext } from '../src/sim/world-context.js';

const drain = () => new Promise(resolve => setImmediate(resolve));

test('a failed place write is never reported as a durable hit on retry', async () => {
  const cache = createPlaceCellCache('no-storage');
  const save = () => cache.save('0,0', 0, 1, { res: { matResults: [] } });
  assert.deepEqual(await Promise.all([save(), save()]), [false, false]);
  assert.equal(await save(), false);
});

test('an evicted facade returns from the cache written after the original miss', async () => {
  const ctx = { scene: new THREE.Scene(), resources: createResourceRegistry(), state: {}, ptrs: new Set() };
  const store = new Map();
  let emits = 0;
  const s = new PlaceStreamer(ctx, {
    cellSize: 210, maxCells: 1, pre: {}, mats: {},
    emitBuildingDetail() { emits++; },
    cellCache: {
      async load(key) { return store.get(key); },
      async save(key, version, count, value) { store.set(key, value); return true; },
    },
  });
  s._packPool = {
    size: 1, cancelWhere: () => 0, dispose() {},
    submit(_, job) { job.onDone({ ok: true, matResults: [{ mi: 0 }] }); },
  };
  s.indexBuildings([{ c: [105, 105] }, { c: [2205, 105] }]);
  for (const x of [105, 2205, 105]) {
    for (let i = 0; i < 6; i++) {
      ctx.state._frameStreamBudgetMs = 4;
      s.update(x, 105, 1.5, false, 720);
      await drain();
    }
    assert.ok(s.active.has(`${Math.floor(x / 210)},0`));
  }
  assert.equal(emits, 2, 'returning to the same version must not rebuild the first cell');
  assert.equal(s.stats().cacheHits, 1);
  s.disposeAll();
});

test('parcel and site variants never alias behind a common world digest', () => {
  const world = 'a'.repeat(64);
  const revisions = ['base_0', 'base_120', '1234567890abcdef_120', '1234567890abcdef_121'];
  const tags = revisions.map(v => createPlaceCellCache(`${world}_${v}`).revision);
  assert.equal(new Set(tags).size, revisions.length);
});

test('encodePlaceCell/decodePlaceCell preserves all packed geometry, siteRes, brandData, and affordances bit-exact and rejects corruption or stale revisions', () => {
  const pos = new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const nrm = new Int8Array([0, 127, 0, 0, 127, 0, 0, 127, 0]);
  const col = new Uint8Array([255, 128, 64, 200, 100, 50, 10, 20, 30]);
  const orig = new Int16Array([40, 0, -40, 40, 0, -40, 40, 0, -40]);
  const fade = new Uint8Array([62, 0, 62, 0, 62, 255]);
  const role = new Uint8Array([2, 2, 2]);
  const idx = new Uint16Array([0, 1, 2]);

  const sPos = new Float32Array([0, 0, 0, 5, 0, 0, 5, 0, 5]);
  const sNrm = new Int8Array([0, 127, 0, 0, 127, 0, 0, 127, 0]);
  const sUv = new Float32Array([0, 0, 1, 0, 1, 1]);
  const sEdge = new Float32Array([5, 5, 5, 5, 5, 5]);
  const sCol = new Uint8Array([180, 180, 180, 180, 180, 180, 180, 180, 180]);
  const sTile = new Float32Array([1, 0, 1, 0, 1, 0]);
  const sRole = new Uint8Array([1, 1, 1]);
  const sIdx = new Uint32Array([0, 1, 2]);

  const brandData = new Float32Array([10, 4, -20, 0.5, 3, 1.2, 7]);
  const seats = [{ x: 12, y: 0.45, z: -8, yaw: 1.2, kind: 'cafe_chair', tableId: 't1', tableX: 12, tableZ: -7, elevated: false }];
  const interactions = [{ kind: 'atm', x: 15, y: 0, z: -9, yaw: 0, capacity: 2, label: 'ATM' }];

  const blob = encodePlaceCell({
    res: {
      ok: true,
      matResults: [{
        mi: 0, tris: 1, idx32: false, sphere: [4, 5, 6, 12],
        posBuf: pos.buffer, nrmBuf: nrm.buffer, colBuf: col.buffer,
        origBuf: orig.buffer, fadeBuf: fade.buffer, roleBuf: role.buffer, idxBuf: idx.buffer,
      }],
      siteRes: {
        tris: 1, idx32: true, sphere: [2.5, 0, 2.5, 5],
        posBuf: sPos.buffer, nrmBuf: sNrm.buffer, uvBuf: sUv.buffer, edgeBuf: sEdge.buffer,
        colBuf: sCol.buffer, tileBuf: sTile.buffer, roleBuf: sRole.buffer, idxBuf: sIdx.buffer,
      },
    },
    brandData,
    brandLen: brandData.length,
    seats,
    interactions,
  }, 'rev_abc123');

  const dec = decodePlaceCell(blob, 'rev_abc123');
  assert.ok(dec && dec.res.ok);
  assert.equal(dec.res.matResults.length, 1);
  assert.deepEqual([...new Float32Array(dec.res.matResults[0].posBuf)], [...pos]);
  assert.deepEqual([...new Int16Array(dec.res.matResults[0].origBuf)], [...orig]);
  assert.deepEqual([...new Uint16Array(dec.res.matResults[0].idxBuf)], [...idx]);
  assert.equal(dec.res.siteRes.idx32, true);
  assert.deepEqual([...new Uint32Array(dec.res.siteRes.idxBuf)], [...sIdx]);
  assert.deepEqual([...dec.brandData], [...brandData]);
  assert.deepEqual(dec.seats, seats);
  assert.deepEqual(dec.interactions, interactions);

  // Stale revision must be rejected cleanly
  assert.equal(decodePlaceCell(blob, 'rev_different'), null);

  // Single-bit corruption in payload must fail FNV-1a checksum
  const corrupt = blob.slice();
  corrupt[corrupt.length - 5] ^= 0x01;
  assert.equal(decodePlaceCell(corrupt, 'rev_abc123'), null);
});

test('PlaceStreamer loads from persistent cellCache without re-emitting and bypasses stale cache on invalidation', async () => {
  const store = new Map();
  let emitCalls = 0;
  const ctx = {
    scene: new THREE.Scene(),
    resources: createResourceRegistry(),
    state: { _frameStreamBudgetMs: 4 },
    ptrs: new Set(),
    CAM: { cur: { x: 105, z: 105 }, vel: { x: 0, z: 0 } },
    WORLD_ANCHORS: { seats: [], interactions: [] },
  };
  const cellCache = {
    async load(key, ver, cnt) {
      const blob = store.get(`${key}_v${ver}_n${cnt}`);
      return blob ? decodePlaceCell(blob, 'test') : null;
    },
    async save(key, ver, cnt, payload) {
      store.set(`${key}_v${ver}_n${cnt}`, encodePlaceCell(payload, 'test'));
      return true;
    },
  };

  // Pre-seed cached cell 0,0 v0 n1
  const pos = new Float32Array([100, 0, 100, 102, 0, 100, 102, 4, 100]);
  const nrm = new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]);
  const col = new Uint8Array([220, 220, 220, 220, 220, 220, 220, 220, 220]);
  const orig = new Int16Array([400, 0, 400, 400, 0, 400, 400, 0, 400]);
  const fade = new Uint8Array([60, 0, 60, 0, 60, 0]);
  const role = new Uint8Array([1, 1, 1]);
  const idx = new Uint16Array([0, 1, 2]);
  await cellCache.save('0,0', 0, 1, {
    res: {
      ok: true,
      matResults: [{
        mi: 0, tris: 1, idx32: false, sphere: [101, 2, 100, 4],
        posBuf: pos.buffer, nrmBuf: nrm.buffer, colBuf: col.buffer,
        origBuf: orig.buffer, fadeBuf: fade.buffer, roleBuf: role.buffer, idxBuf: idx.buffer,
      }],
      siteRes: null,
    },
    brandData: null,
    brandLen: 0,
    seats: [{ x: 101, y: 0.45, z: 101, yaw: 0, kind: 'bench', elevated: false }],
    interactions: [{ kind: 'atm', x: 102, y: 0, z: 101, yaw: 0, capacity: 2, label: 'ATM' }],
  });

  const s = new PlaceStreamer(ctx, {
    cellSize: 210,
    maxCells: 8,
    pre: {},
    mats: { conc: new THREE.MeshBasicMaterial() },
    cellCache,
    emitBuildingDetail() { emitCalls++; },
  });
  s.indexBuildings([{ c: [105, 105] }]);

  // Tick 1 kicks async OPFS cache load; Tick 2 activates ready cached cell
  s.update(105, 105, 1.5, false, 720);
  await drain();
  ctx.state._frameStreamBudgetMs = 4;
  s.update(105, 105, 1.5, false, 720);

  assert.equal(s.active.has('0,0'), true, 'cached cell must mount');
  assert.equal(s.stats().cacheHits, 1, 'must record persistent cache hit');
  assert.equal(emitCalls, 0, 'cached cell must skip emitBuildingDetail completely');
  assert.equal(ctx.WORLD_ANCHORS.seats.length, 1, 'cached cell must replay procedural seats');
  assert.equal(ctx.WORLD_ANCHORS.interactions.length, 1, 'cached cell must replay procedural interactions');

  // Late deferred building invalidates cell to v1 -> must bypass stale v0 cache and emit live
  s.indexBuildings([{ c: [106, 106] }]);
  ctx.state._frameStreamBudgetMs = 4;
  s.update(105, 105, 1.5, false, 720);
  await drain();
  ctx.state._frameStreamBudgetMs = 4;
  s.update(105, 105, 1.5, false, 720);
  assert.equal(emitCalls, 2, 'invalidated v1 cell must emit both hosts cleanly');
});

test('PlaceStreamer prefetches all unique site pages for a cell in parallel instead of serially', async () => {
  const requested = [];
  const resolvers = [];
  const ctx = {
    scene: new THREE.Scene(),
    resources: createResourceRegistry(),
    state: { _frameStreamBudgetMs: 4 },
    ptrs: new Set(),
    CAM: { cur: { x: 105, z: 105 }, vel: { x: 0, z: 0 } },
  };
  let emitted = 0;
  const s = new PlaceStreamer(ctx, {
    cellSize: 210,
    maxCells: 4,
    pre: {},
    mats: {},
    loadSitePage(key) {
      requested.push(key);
      return new Promise(r => resolvers.push(() => r({})));
    },
    emitBuildingDetail() { emitted++; },
  });
  s.indexBuildings([
    { c: [100, 100], siteFrontage: [0, 0, 0, 0, 10, 10] },
    { c: [110, 110], siteFrontage: [0, 0, 0, 0, 220, 10] },
  ]);

  s.update(105, 105, 1.5, false, 720);
  assert.deepEqual(requested.sort(), ['0_0', '1_0'], 'both distinct site pages must fire concurrently in 1 batch');
  for (const r of resolvers) r();
  await drain();
  ctx.state._frameStreamBudgetMs = 4;
  s.update(105, 105, 1.5, false, 720);
  assert.equal(emitted, 2, 'both hosts emit once parallel site-page batch completes');
});

test('PredictiveWorldStreamer idleBuild calmly hydrates unloaded regions at rest, yields on motion, and builds on settled overview', async () => {
  const built = [];
  let moving = false;
  const regions = [
    { id: 'near_zone', bundle: 'west', cx: 1200, cz: 0, r: 200, tasks: ['w1'] },
    { id: 'far_zone', bundle: 'south', cx: 3600, cz: 0, r: 200, tasks: ['s1'] },
  ];
  const s = createPredictiveWorldStreamer({
    regions,
    idlePrefetch: true,
    idleBuild: true,
    isMotionBusy: () => moving,
    loadBundle: async (b) => b === 'west' ? [['w1', () => built.push('w1')]] : [['s1', () => built.push('s1')]],
    buildTask: async (_r, _n, fn) => fn(),
    flushSubzone: async () => {},
  });

  // Camera sits calmly at (0, 0, zoom 1.5) -> after idle window, nearest zone (west) prefetches & builds automatically!
  for (let i = 0; i < 35; i++) {
    s.update(0, 0, 1.5, 1000 + i * 100);
    await drain();
  }
  assert.equal(s.getRegionState('near_zone'), REGION_STATE.RESIDENT, 'idleBuild must hydrate nearest unloaded zone while at rest');
  assert.equal(s.getRegionState('far_zone'), REGION_STATE.RESIDENT, 'idleBuild must continue hydrating remaining zones while still at rest');

  // Settled wide overview (zoom 0.45, stationary) over a region MUST build instead of getting stuck at base building!
  const ovBuilt = [];
  const s2 = createPredictiveWorldStreamer({
    regions: [{ id: 'scbd', bundle: 'south', cx: -1650, cz: 4850, r: 500, tasks: ['scbd1'] }],
    loadBundle: async () => [['scbd1', () => ovBuilt.push('scbd1')]],
    buildTask: async (_r, _n, fn) => fn(),
    flushSubzone: async () => {},
  });
  // Active zoom-out motion skips build...
  s2.update(-1650, 4850, 1.2, 1000);
  s2.update(-1650, 4850, 0.45, 1100);
  await drain();
  assert.deepEqual(ovBuilt, [], 'rapid zoom-out must defer speculative CPU build');
  // ...then once settled at overview zoom 0.45, it builds immediately!
  s2.update(-1650, 4850, 0.45, 1300);
  s2.update(-1650, 4850, 0.45, 1500);
  await drain();
  assert.deepEqual(ovBuilt, ['scbd1'], 'settled overview camera over SCBD must build region immediately');
});

test('CitizenPopulationLedger.syncActiveWindow respects opt-in maxPromote cap while amortizing camera jumps smoothly', () => {
  const reg = new CitywideAffordanceRegistry(256);
  const bldgs = Array.from({ length: 24 }, (_, i) => {
    const ox = ((i % 6) - 2.5) * 45;
    const oz = (Math.floor(i / 6) - 1.5) * 45;
    const arch = i % 3 === 0 ? 'house' : i % 3 === 1 ? 'tower' : 'mall';
    return {
      id: `b${i}`,
      cx: ox, cz: oz,
      h: arch === 'house' ? 7 : 36,
      ring: [[ox - 10, oz - 10], [ox + 10, oz - 10], [ox + 10, oz + 10], [ox - 10, oz + 10]],
      arch,
      name: `b_${arch}_${i}`,
    };
  });
  reg.ingestBuildings(bldgs);
  const wCtx = createWorldContext({ hour: 12.0, dayMode: 'work' });
  const ledger = createCitizenLedger({ capacity: 800, maxActiveSlots: 256, registry: reg, baseSeed: 12345 });
  ledger.seedCitywide(reg, wCtx, { simT: 0 });
  const r1 = ledger.syncActiveWindow(0, 0, 10, { microRadius: 220, mesoRadius: 650, maxActive: 256, maxPromote: 24 });
  assert.ok(r1.promoted > 0 && r1.promoted <= 24, `expected 1..24 promoted on tick 1, got ${r1.promoted}`);
  const r2 = ledger.syncActiveWindow(0, 0, 10.1, { microRadius: 220, mesoRadius: 650, maxActive: 256, maxPromote: 24 });
  assert.ok(r2.promoted <= 24, `expected <= 24 promoted on tick 2, got ${r2.promoted}`);
  assert.ok(r2.activeCount >= r1.activeCount, 'second tick should continue amortizing promotions smoothly');
});
