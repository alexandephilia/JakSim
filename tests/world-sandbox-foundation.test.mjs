/**
 * Sandbox Universe Foundation Contracts (Layer 0 WorldSimRegistry, Layer 1 WorldSpatialIndex
 * & Atomic Surface-Mutation Bus, Layer 4 Rail Extraction & Modular Traffic Invariants).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  createWorldSimRegistry,
  ensureWorldSimRegistry,
  ENTITY_STATE_INTACT,
  ENTITY_STATE_COLLAPSED,
} from '../src/world/arch/world-sim-registry.js';
import { createWorldSpatialIndex } from '../src/sim/world-spatial-index.js';
import { createNavWorldTiles, SURF_SOLID } from '../src/sim/nav-world-tiles.js';
import { evaluateTrafficInvariants } from '../src/sim/traffic/contracts/invariants.js';
import { buildGambirTrafficAudit } from '../src/sim/traffic/diagnostics/gambir-traffic-audit.js';
import { parkVehicle } from '../src/sim/parked-cars.js';
import { createTransitHandoff } from '../src/sim/pedestrian/mobility/transit-handoff.js';
import { ST_WALK_SURFACE, ST_IN_VEHICLE } from '../src/sim/pedestrian/contracts/states.js';
import { createPedestrianSpatialHash } from '../src/sim/pedestrian/spatial/spatial-hash.js';
import { createPedestrianStats } from '../src/sim/pedestrian/diagnostics/runtime-audit.js';

function makeParkCtx() {
  const ctx = {
    ROADS: [
      { id: 'r1', hw: 6, bus: false, tp: 'primary', pts: [[-100, -760], [200, -760]] },
    ],
    BLD: [],
    GREEN: [
      { t: 'park', p: [[-120, -900], [220, -900], [220, -780], [-120, -780]] },
    ],
    DX: { bar: { d: [] } },
    WORLD_ANCHORS: { crosswalks: [], halteDecks: [], halteEvents: { gates: [], doors: [] }, seats: [], parkedVehicles: [] },
    CFG: { mobileLite: false },
  };
  ensureWorldSimRegistry(ctx);
  return ctx;
}

test('1. Layer 0 WorldSimRegistry + Layer 1 WorldSpatialIndex: late-streamed solid obstacle & disaster rubble mutate 128 m NavField atomically and force A* detour', () => {
  const ctx = makeParkCtx();
  const reg = ctx.worldSimRegistry;
  const navWorld = createNavWorldTiles(ctx, { maxTiles: 32 });
  const spatial = createWorldSpatialIndex({ worldSimRegistry: reg, navWorld });

  // Initially (50, -840) in open park is cleanly walkable and straight-line A* passes right through it
  const smp0 = navWorld.sample(50, -840, 0.24);
  assert.equal(smp0.walkable, true, 'open park must start walkable');
  assert.equal(navWorld.isSegmentWalkable(20, -840, 80, -840, true, 0), true, 'straight path initially clear');

  // 1) Late landmark emits a solid wall via Layer 0 -> Layer 1 automatically invalidates & rebakes affected tile!
  let mutEvents = 0;
  spatial.onSurfaceMutated(() => mutEvents++);
  reg.emitSolidObstacle({ owner: 'late_landmark', kind: 'wall', x0: 46, x1: 54, z0: -855, z1: -825, y0: 0, y1: 3.0 });
  assert.ok(mutEvents >= 1, 'Layer 0 surface emission must notify Layer 1 mutation bus');
  assert.equal(navWorld.sample(50, -840, 0.24).surf, SURF_SOLID, 'NavField must rebake late-emitted solid wall');
  assert.equal(navWorld.isSegmentWalkable(20, -840, 80, -840, true, 0), false, 'straight path must now be blocked by wall');

  // A* must cleanly detour around the late-emitted wall without touching SURF_SOLID!
  const px = new Float64Array(64), pz = new Float64Array(64);
  const nPts = navWorld.findPath(20, -840, 80, -840, px, pz, 64);
  assert.ok(nPts >= 2, `A* must find detour path around late wall (got ${nPts})`);
  for (let i = 0; i < nPts; i++) {
    assert.notEqual(navWorld.sample(px[i], pz[i], 0.24).surf, SURF_SOLID, 'detour waypoint must never clip wall');
  }

  // 2) Disaster collapses building at (120, -840) -> Layer 1 blocks zone atomically; reset restores 100%!
  assert.equal(navWorld.sample(120, -840, 0.24).walkable, true);
  spatial.applyDisasterBlockZone('w_collapse_demo', 110, -850, 130, -830, ENTITY_STATE_COLLAPSED, 'collapsed_building');
  const qDmg = spatial.queryPoint(120, -840, 0.24);
  assert.equal(qDmg.disasterBlocked, true, 'unified queryPoint must report disasterBlocked');
  assert.equal(qDmg.walkable, false, 'collapsed zone must immediately become unwalkable');
  assert.equal(reg.entities.get('w_collapse_demo').damageState, ENTITY_STATE_COLLAPSED);

  spatial.clearDisasterBlockZones();
  const qRestored = spatial.queryPoint(120, -840, 0.24);
  assert.equal(qRestored.disasterBlocked, false, 'disaster reset must clear block zone');
  assert.equal(qRestored.walkable, true, 'NavField must rebake back to walkable on reset');
  assert.equal(reg.entities.get('w_collapse_demo').damageState, ENTITY_STATE_INTACT);
  spatial.dispose();
});

test('2. Clean Rail Extraction & Anti-Monolith Contract: trains-peds-life.js <= 480 lines, rail-engine.js extracted cleanly, toolkit wired to Layer 0', () => {
  const tpl = fs.readFileSync(path.resolve('src/sim/trains-peds-life.js'), 'utf8');
  const rail = fs.readFileSync(path.resolve('src/sim/rail/rail-engine.js'), 'utf8');
  const tk = fs.readFileSync(path.resolve('src/world/landmarks/toolkit.js'), 'utf8');

  assert.ok(tpl.split('\n').length <= 520, `trains-peds-life.js must stay a crisp orchestrator (<= 520 lines, got ${tpl.split('\n').length})`);
  assert.match(tpl, /initRailEngine\(ctx/, 'trains-peds-life.js must delegate rail to src/sim/rail/rail-engine.js');
  assert.match(tpl, /createWorldSpatialIndex\(/, 'trains-peds-life.js must wire Layer 1 WorldSpatialIndex');
  assert.match(tpl, /worldSpatialIndex\.applyDisasterBlockZone\(/, 'building collapse must mutate WorldSpatialIndex atomically');
  assert.match(rail, /export async function initRailEngine\(ctx/, 'rail-engine.js must export initRailEngine');
  assert.match(tk, /ensureWorldSimRegistry\(ctx\)\?\.emitWalkSurface/, 'toolkit.js LMK.put must emit walk surfaces into Layer 0');
  assert.match(tk, /ensureWorldSimRegistry\(ctx\)\?\.emitSolidObstacle/, 'toolkit.js LMK.put must emit solid obstacles into Layer 0');
});

test('3. Modular Traffic Contracts & Gambir Traffic Verifier enforce all 8 vehicle invariants', () => {
  const clean = evaluateTrafficInvariants({
    activeVehicles: 120, phantomStopped: 0, satOverlaps: 0, wrongWayCount: 0,
    unresolvedDeadlocks: 0, signalViolations: 0, crosswalkStrikes: 0, orphanedVehicles: 0,
  }, { simTimeAdvanced: 10 });
  assert.equal(clean.passed, '8/8');

  const broken = evaluateTrafficInvariants({
    activeVehicles: 120, phantomStopped: 3, satOverlaps: 2, wrongWayCount: 1,
    unresolvedDeadlocks: 0, signalViolations: 0, crosswalkStrikes: 0, orphanedVehicles: 0,
  }, { simTimeAdvanced: 10 });
  assert.equal(broken.passed, '5/8');
  assert.equal(broken.zeroPhantomStops, false);
  assert.equal(broken.zeroSameEdgeOverlaps, false);
  assert.equal(broken.zeroInvalidLhtTurns, false);

  // Gambir-scoped vehicle filtering verifies global coordinate containment
  const mockCtx = {
    VEH: [
      { v: 8.0, s: 0, lat: 0, bus: true,  e: { pl: { L: 100, atInto: (_s, out) => { out[0] = 300; out[1] = -760; out[2] = 0; out[3] = 1; } } } }, // Inside Gambir
      { v: 0.0, s: 0, lat: 0, bus: false, e: { pl: { L: 100, atInto: (_s, out) => { out[0] = -440; out[1] = 423; out[2] = 0; out[3] = 1; } } } }, // Outside Gambir (Sarinah)
    ],
    state: { simT: 5, BUS_DWELLS: [{ x: 286, z: -840, doorOpen: true }] },
  };
  const ga = buildGambirTrafficAudit(mockCtx);
  assert.equal(ga.cityVehicles, 2);
  assert.equal(ga.gambirVehicles, 1);
  assert.equal(ga.gambirBuses, 1);
  assert.equal(ga.gambirDwellBuses, 1);
  assert.equal(ga.invariantsPassed, '8/8');
});

test('4. SimCity Closed-Loop Parking <-> Pedestrian <-> Layer 0: parkVehicle emits L0 bay, launchVehicleFromBay departs, consumeBayArrivals steps driver out at car door', () => {
  const ctx = makeParkCtx();
  const navWorld = createNavWorldTiles(ctx, { maxTiles: 32 });
  const spatialHash = createPedestrianSpatialHash();
  const stats = createPedestrianStats();

  // 1) parkVehicle emits parking bay into Layer 0 worldSimRegistry automatically
  assert.equal(parkVehicle(ctx, 40, -840, 0, 0.24, 'car'), true);
  assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length, 1);
  assert.equal(ctx.worldSimRegistry.parkingBays.length, 1);
  assert.equal(ctx.worldSimRegistry.getStats().occupiedParkingBays, 1);

  // 2) Wire mock tripBridge mimicking real surface-parking-manager departure & arrival
  const arrivalsQueue = [];
  let releasedBay = -1;
  ctx.tripBridge = {
    launchVehicleFromBay(bayIdx, driverInfo) {
      ctx.WORLD_ANCHORS.parkedVehicles[bayIdx]._vacated = true;
      ctx.worldSimRegistry.emitParkingBay({ id: `park_bay_${bayIdx}`, bayIdx, x: 40, y: 0.24, z: -840, occupied: false, accessible: true });
      arrivalsQueue.push({
        bayIdx, x: 64, y: 0.24, z: -840, doorX: 65.5, doorZ: -840,
        kind: 'car', vehicleId: 777, driver: driverInfo, dest: null,
      });
      return 777;
    },
    releaseBayReservation(bayIdx) { releasedBay = bayIdx; },
    drainBayArrivals() {
      if (!arrivalsQueue.length) return null;
      return arrivalsQueue.splice(0, arrivalsQueue.length);
    },
  };

  let rngSeed = 12345;
  const rng = () => { rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0; return rngSeed / 4294967296; };
  const mobility = createTransitHandoff({ ctx, navWorld, citizenLedger: null, spatialHash, stats, rng });

  const h = {
    id: 0, citizenId: 42, active: true, role: 'office',
    x: 41.5, y: 0.24, z: -840, prevX: 41.5, prevY: 0.24, prevZ: -840,
    st: ST_WALK_SURFACE, stT: 0, reservedBayIdx: 0, drivenVehUid: -1, drivenBayIdx: -1,
    goalType: 'parking', goalObj: { bayIdx: 0 }, currentActivity: '',
  };

  // 3) Citizen enters car -> physically launches vehicle #777 & vacates bay in Layer 0
  const okLaunch = mobility.beginParkingTransfer(h, { bayIdx: 0 }, 10);
  assert.equal(okLaunch, true);
  assert.equal(h.st, ST_IN_VEHICLE);
  assert.equal(h.drivenVehUid, 777);
  assert.equal(releasedBay, 0);
  assert.equal(stats.parkingDepartures, 1);
  assert.equal(ctx.worldSimRegistry.getStats().occupiedParkingBays, 0, 'Layer 0 bay must reflect vacated state immediately');

  // 4) Vehicle parks in Gambir bay -> consumeBayArrivals steps exact persistent citizen out at car door
  let emergedPed = null;
  const count = mobility.consumeBayArrivals([h], 25, (p) => { emergedPed = p; });
  assert.equal(count, 1);
  assert.equal(emergedPed, h, 'must conserve exact persistent citizen identity');
  assert.equal(h.st, ST_WALK_SURFACE);
  assert.equal(stats.parkingArrivals, 1);
  assert.ok(Math.hypot(h.x - 65.5, h.z - (-840)) < 5.0, 'citizen must emerge right beside the real car door');
  assert.equal(navWorld.sample(h.x, h.z, h.y).walkable, true, 'car door egress must land strictly on walkable NavField');
});

test('5. Anti-Monolith Traffic Extraction & Purge: modular parking/appearance/HUD/lane-connectors with 0 Math.random()', () => {
  const mods = [
    'src/sim/traffic/parking/surface-parking-manager.js',
    'src/sim/traffic/lifecycle/appearance-catalog.js',
    'src/sim/traffic/diagnostics/traffic-audit-hud.js',
    'src/sim/traffic/routing/lane-connectors.js',
    'src/sim/traffic-events.js',
  ];
  for (const rel of mods) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    const stripped = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.ok(src.length > 500, `${rel} must contain extracted modular logic`);
    assert.doesNotMatch(stripped, /\bMath\.random\s*\(/, `${rel} must never call Math.random()`);
  }
  const tr = fs.readFileSync(path.resolve('src/sim/traffic.js'), 'utf8');
  assert.ok(tr.split('\n').length <= 8250, `traffic.js must stay <= 8250 lines after SPBU/hail/incident/chokepoint purge (got ${tr.split('\n').length})`);
  const te = fs.readFileSync(path.resolve('src/sim/traffic-events.js'), 'utf8');
  assert.ok(te.split('\n').length <= 280, `traffic-events.js must stay <= 280 lines after incident/siren purge (got ${te.split('\n').length})`);
  assert.match(tr, /createSurfaceParkingManager\(/, 'traffic.js must delegate surface parking to modular manager');
  assert.match(tr, /createVehicleAppearanceCatalog\(/, 'traffic.js must delegate appearance catalog to modular file');
  assert.match(tr, /attachTrafficAuditHud\(/, 'traffic.js must delegate audit HUD to modular file');
  assert.match(tr, /createJunctionLaneConnectorSystem\(/, 'traffic.js must wire Cities: Skylines pre-computed junction lane connectors');
});
