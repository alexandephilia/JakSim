import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';

import { initMath } from '../src/core/math.js';
import { createWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';
import {
  createBarrierCompoundGraph,
  VERIFIED_COMPOUND_GATES,
  segmentsIntersectOrClose,
} from '../src/sim/spatial/barrier-compound-graph.js';
import {
  createSimSemanticsRuntime,
  isVenueOpenAtHour,
} from '../src/sim/spatial/sim-semantics-runtime.js';
import { createSurfaceParkingManager } from '../src/sim/traffic/parking/surface-parking-manager.js';
import { evalPortalPathInto } from '../src/sim/vehicle-portals.js';
import { evaluateCarAccessAndExit } from '../src/sim/traffic/physics/three-brain-controller.js';
import { assignParkingIntent, prepareParkingApproach } from '../src/sim/traffic/parking/parking-intent-router.js';
import { inferJakartaBuildingKind } from '../src/sim/pedestrian/cognition/semantic-catalog.js';
import { computeSteerCommand } from '../src/sim/pedestrian/locomotion/steering-avoidance.js';

const WORLD_DATA = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));
const SIM_SEMANTICS_JSON = JSON.parse(fs.readFileSync('public/compiled/sim-semantics.json', 'utf8'));

test('semantic hydration waits for the manifest and requests only the resolved asset', async t => {
  const runtime = createSimSemanticsRuntime();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    return { ok: true, json: async () => SIM_SEMANTICS_JSON };
  });
  const { promise, resolve } = Promise.withResolvers();
  const loaded = runtime.loadAsync({ assetManager: {
    manifestPromise: promise,
    resolveUrl: path => `/assets/${path.replace('.json', '.rev.json')}`,
  } });
  await Promise.resolve();
  assert.deepEqual(requests, []);
  resolve();
  assert.equal(await loaded, true);
  assert.deepEqual(requests, ['/assets/compiled/sim-semantics.rev.json']);
});

test('1. Unified Barrier & Compound Gate Graph blocks cross-fence Gambir arcs and binds all 7 real Gambir gates', () => {
  const q = WORLD_DATA[0].q;
  const barRec = WORLD_DATA.find((r) => r.k === 'bar');
  const reg = createWorldSimRegistry();
  const ctx = {
    Qd: q,
    DX: { bar: barRec },
    worldSimRegistry: reg,
  };
  initMath(ctx);
  const bg = createBarrierCompoundGraph(ctx);
  assert.ok(bg.segments.length > 50, `must index real OSM barriers (got ${bg.segments.length})`);

  // Real Gambir east perimeter fence runs ~x=386..396, z=-769.5..-721:
  // A motorbike inside Gambir (376, -745) MUST be blocked from crossing to Jl. Medan Merdeka Timur (408, -745)!
  assert.equal(bg.segmentCrossesBarrier(376, -745, 408, -745, 0.25), true, 'must block cross-fence motorbike jump to Jl. Medan Merdeka Timur');
  // Meanwhile, binding to Gambir internal service aisle on the SAME side (358, -745) must be CLEAR!
  assert.equal(bg.segmentCrossesBarrier(376, -745, 358, -745, 0.25), false, 'must allow clear access to internal Gambir aisle on same side of fence');
  // Verified east waterfall wall (382..387.5, -769.2..-751) must also block!
  assert.equal(bg.segmentCrossesBarrier(378, -760, 392, -760, 0.25), true, 'must block crossing Gambir east waterfall wall');

  // Dynamic Layer 0 solid obstacle (e.g. planter/event wreck) must also block!
  reg.emitSolidObstacle({ id: 'test_planter', x0: 10, z0: 10, x1: 14, z1: 12, y0: 0, y1: 1.5 });
  assert.equal(bg.segmentCrossesBarrier(12, 6, 12, 16, 0.2), true, 'Layer 0 solidObstacle must block vehicle portal chords');
  reg.removeSolidObstacle('test_planter');
  assert.equal(bg.segmentCrossesBarrier(12, 6, 12, 16, 0.2), false, 'removing Layer 0 obstacle restores portal clearance');

  // Bind against real OSM road edges from world.json.gz -> all 7 verified Gambir vehicle gates bind cleanly
  const mockEdges = [];
  for (const r of WORLD_DATA) {
    if (r.k !== 'r' || !r.p) continue;
    mockEdges.push({ i: mockEdges.length, r, in: [], out: [], bus: false, isToll: false });
  }
  const st = bg.bindEdges(mockEdges);
  assert.equal(st.verifiedGatesBound, VERIFIED_COMPOUND_GATES.length, `all ${VERIFIED_COMPOUND_GATES.length} verified Gambir gates must bind`);
  assert.ok(bg.findNearestCompoundGate(350, -800, 300, true), 'must resolve nearest entry gate for Stasiun Gambir');
});

test('2. Fence-safe SurfaceParkingManager rejects closer arterial across fence and binds motorbike strictly to internal service aisle', () => {
  const ctx = {
    Qd: 0.5,
    DX: {
      bar: {
        // Fence strictly at x = 0 from z = -40 to +40 separating internal lot (x < 0) from outside arterial (x > 0)
        d: [{ id: 'gambir_fence_test', k: 'fence', p: [0, -80, 0, 80] }],
      },
    },
    WORLD_ANCHORS: {
      parkedVehicles: [
        // Motorbike parked INSIDE compound at x = -4, z = 0:
        // Arterial road outside fence is ONLY 8 m away (x = +4), while internal service aisle is 11 m away (x = -15)!
        { x: -4, y: 0.14, z: 0, yaw: Math.PI, kind: 'motoParked' },
      ],
    },
    state: { simT: 0 },
  };
  initMath(ctx);
  const bg = createBarrierCompoundGraph(ctx);
  ctx.barrierGraph = bg;

  const arterialPl = new ctx.PL([[4, -30], [4, 30]]);
  const servicePl = new ctx.PL([[-15, -30], [-15, 30]]);
  const arterialEdge = { i: 0, r: { id: 'w_art', c: 'primary', w: 9 }, pl: arterialPl, lanes: [arterialPl], midX: 4, midZ: 0, yA: 0.14, yB: 0.14, yat: () => 0.14, isToll: false, bus: false, isTinyAlley: false };
  const serviceEdge  = { i: 1, r: { id: 'w_srv', c: 'service', w: 5 }, pl: servicePl,  lanes: [servicePl],  midX: -15, midZ: 0, yA: 0.14, yB: 0.14, yat: () => 0.14, isToll: false, bus: false, isTinyAlley: false };

  const _etMap = new Map();
  const EDGE_TILE_SZ = 200, SX0 = -500, SZ0 = -500;
  const gx = Math.floor((-4 - SX0) / EDGE_TILE_SZ), gz = Math.floor((0 - SZ0) / EDGE_TILE_SZ);
  _etMap.set(((gx + 256) << 12) | (gz + 256), { edges: [arterialEdge, serviceEdge] });

  const mgr = createSurfaceParkingManager({
    ctx, SX0, SZ0, EDGE_TILE_SZ, _etMap,
    VT: { moto: { v0: 11, front: 1.0, rear: 1.0 } },
    VMESH: { moto: true }, PARK_MESH: { motoParked: true },
    VEH: [], PORTAL_VEH: [], VEH_CAP: 100,
    R: () => 0.5, rr: (a) => a,
    syncParkedGrid: () => new Map(),
    canUseEdge: () => true,
    pickVehicleAppearance: () => ({ baseCol: new THREE.Color(1, 1, 1), trailerCol: null, rainCol: null, fleetRow: 0 }),
    setNextEdge: () => {}, chooseNext: () => null,
    allocVehUid: () => 1, vehAdd: () => {}, portalVehAdd: () => {},
    markParkMeshDirty: () => {}, getVehicleLedger: () => null,
    barrierGraph: bg,
  });

  const bp = mgr.ensureBayResolved(ctx.WORLD_ANCHORS.parkedVehicles, 0, new Map());
  assert.ok(bp, 'motorbike bay must resolve cleanly');
  assert.equal(bp.edge.i, serviceEdge.i, 'motorbike bay MUST reject closer arterial across fence and bind strictly to internal service aisle');
  assert.equal(bg.curveCrossesBarrier(bp, true, evalPortalPathInto, 10, 0.2), false, 'entry Hermite arc must never cross fence');
  assert.equal(bg.curveCrossesBarrier(bp, false, evalPortalPathInto, 10, 0.2), false, 'exit Hermite arc must never cross fence');
});

test('3. 3-Brain compound gate attraction + ParkingIntentRouter routes cars through gates & pre-sorts lane 0', () => {
  const srvEdge = { i: 42, r: { id: 'w760144824', c: 'service' }, pl: { L: 60 }, midX: 338, midZ: -960, isToll: false, bus: false, isArtery: false, in: [], out: [] };
  const artEdge = { i: 10, r: { id: 'w_art', c: 'primary' }, pl: { L: 120 }, midX: 360, midZ: -900, isToll: false, bus: false, isArtery: true, in: [], out: [srvEdge] };
  const bg = createBarrierCompoundGraph({ DX: { bar: { d: [] } } });
  bg.bindEdges([artEdge, srvEdge]);
  assert.equal(bg.isCompoundGateEdge(42), true, 'w760144824 must be tagged as verified compound gate edge');

  // Through-traffic car (not wanting to park, far destination) is still strictly blocked from service shortcuts
  const thruCar = { uid: 7, type: 'car', e: artEdge, _wantPark: false, dest: { x: -1800, z: 2500 } };
  const rThru = evaluateCarAccessAndExit(thruCar, srvEdge, null, null, bg);
  assert.equal(rThru.allowed, false, 'non-parking through-traffic must remain blocked from service shortcuts');

  // Parking-bound car targeting Gambir compound gate gets strong POSITIVE attraction (>= 2.0x) instead of 0.35x penalty!
  const parkCar = { uid: 8, type: 'car', e: artEdge, s: 85, lane: 2, v: 11.0, nx: srvEdge, _wantPark: true, _parkGoalEdgeId: 42, dest: { x: 338, z: -960 } };
  const rPark = evaluateCarAccessAndExit(parkCar, srvEdge, null, null, bg);
  assert.equal(rPark.allowed, true);
  assert.ok(rPark.penalty >= 2.5, `parking-bound car must receive strong positive gate attraction (got ${rPark.penalty})`);

  // Pre-gate approach helper shifts multi-lane car into lane 0, activates left blinker, and caps speed
  const mockSp = { bayVacatedCount: 5, findFreeBayAhead: () => null, findNearestVacantBayEdge: () => ({ edgeId: 42, edge: srvEdge, bayIdx: 3, x: 338, z: -960, dist: 65 }) };
  const prepped = prepareParkingApproach(parkCar, artEdge, 10, mockSp, bg);
  assert.equal(prepped, true);
  assert.equal(parkCar._wantLane, 0, 'must pre-sort into Indonesian LHT curb lane 0 before compound gate');

  // Eligible Gambir visitor automatically acquires `_wantPark` + `_parkGoalEdgeId`
  const sem = createSimSemanticsRuntime(SIM_SEMANTICS_JSON);
  const visCar = { uid: 0, type: 'car', e: artEdge, dest: { x: 340, z: -800 }, _wantPark: false };
  const assigned = assignParkingIntent(visCar, artEdge, 10, 0, mockSp, bg, sem, 10.5);
  assert.equal(assigned, true);
  assert.equal(visCar._wantPark, true);
  assert.equal(visCar._parkGoalEdgeId, 42);
});

test('4. Compiled Multi-Source Semantic World (Overture + RDTR + OSM) enriches buildings & respects Indonesian opening hours', () => {
  assert.ok(SIM_SEMANTICS_JSON.meta.sources.includes('overture-places'));
  assert.ok(SIM_SEMANTICS_JSON.meta.sources.includes('rdtr-dki'));
  assert.ok(SIM_SEMANTICS_JSON.meta.counts.rdtrCells >= 600, `expected >= 600 RDTR cells (got ${SIM_SEMANTICS_JSON.meta.counts.rdtrCells})`);
  assert.ok(SIM_SEMANTICS_JSON.meta.counts.poisCompiled >= 3000, `expected >= 3000 Overture POIs (got ${SIM_SEMANTICS_JSON.meta.counts.poisCompiled})`);
  const byteSize = fs.statSync('public/compiled/sim-semantics.json').size;
  assert.ok(byteSize < 450 * 1024, `sim-semantics.json must stay compact < 450 KB (got ${(byteSize / 1024).toFixed(1)} KB)`);

  const sem = createSimSemanticsRuntime(SIM_SEMANTICS_JSON);
  assert.equal(sem.getStats().hydratedFromCompiled, true);

  // Generic OSM `t="yes"` building near Stasiun Gambir or RDTR-zoned central Jakarta resolves real role via Overture/RDTR
  const gambirRole = inferJakartaBuildingKind({ kind: 'yes', x: 338, z: -977, h: 12, area: 400 }, sem, 10.5);
  assert.equal(gambirRole, 'transit', 'Stasiun Gambir area must resolve to transit via multi-source evidence');
  const rdtrProbe = sem.queryBuildingSemantics(-180, -450, null, 11.0);
  assert.ok(rdtrProbe && ['overture_verified', 'rdtr_zoned', 'compound_verified'].includes(rdtrProbe.provenance));

  // Opening hours gate: schools closed at 20:30, stations & hotels open at 20:30
  assert.equal(isVenueOpenAtHour(6.5, 15.5, 20.5), false, 'schools closed at 20:30');
  assert.equal(isVenueOpenAtHour(5.0, 23.5, 20.5), true, 'Stasiun Gambir open at 20:30');
  assert.equal(isVenueOpenAtHour(0.0, 24.0, 2.0), true, 'hotels/hospitals open 24h');

  const tgt = sem.findParkingTargetForArea(340, -760, 'car', 11.0, 123);
  assert.ok(tgt && Number.isFinite(tgt.x) && tgt.name.length > 0, 'must pick named open Gambir destination');
});

test('5. Determinism (0 Math.random()) across all new modules & sticky keep-left anti-spin steering', () => {
  const files = [
    'scripts/compile-sim-semantics.mjs',
    'src/sim/spatial/barrier-compound-graph.js',
    'src/sim/spatial/sim-semantics-runtime.js',
    'src/sim/traffic/parking/parking-intent-router.js',
    'src/sim/pedestrian/cognition/semantic-catalog.js',
    'src/sim/pedestrian/locomotion/steering-avoidance.js',
  ];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.equal(/\bMath\.random\s*\(/.test(src), false, `banned nondeterminism found in ${f}`);
  }

  // Head-on pedestrian encounter must lock keep-left side (prevents bilateral flip-flop spin!)
  const h = { id: 10, x: 0, y: 0.24, z: 0, vx: 0, vz: -1.2, smDirX: 0, smDirZ: -1 };
  const oncoming = { id: 2, x: 0.1, y: 0.24, z: -0.9, vx: 0, vz: 1.2 };
  const hash = { forEachNeighbor: (_x, _z, _r, fn) => fn(oncoming) };
  const out = { dirX: 0, dirZ: 0, speedScale: 1 };
  computeSteerCommand(h, 0, -1, { clearanceM: 0.9, gradX: 0, gradZ: 0 }, hash, 0.05, out);
  assert.equal(h._passSide, 1, 'head-on encounter must lock Indonesian keep-left passing lane');
  assert.ok(h._passLockT > 0.9, 'sticky passing lock must hold across frames to kill spin oscillation');
  assert.ok(out.dirX < 0, 'facing North (-Z), keep-left must steer West (-X)');
  assert.equal(segmentsIntersectOrClose(0, 0, 10, 0, 5, -5, 5, 5, 0.1), true);
  assert.equal(segmentsIntersectOrClose(0, 0, 10, 0, 20, -5, 20, 5, 0.1), false);
});
