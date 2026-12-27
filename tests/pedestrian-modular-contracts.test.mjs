/**
 * Modular Pedestrian Architecture Contracts, 8 Non-Negotiable Invariants & GPU Prop-Socket Parity Suite.
 *
 * Enforces:
 *   - 10-folder modular decomposition under `src/sim/pedestrian/` (zero god-files, zero Math.random)
 *   - GPU-parity bone-socket attachment for handheld bags, extended upper tracks 9..12 (suitcase/coffee),
 *     crossbody sling bags (tas selempang), over-shoulder work bags, and strapped backpacks (0 floating!)
 *   - All 8 architectural invariants on a 420-agent Gambir validation run:
 *     1) Identity persistence  2) Spatial continuity  3) Physical occupancy  4) Adaptive navigation
 *     5) Semantic awareness    6) Autonomous intent   7) Clock independence  8) Render independence
 *   - Global coordinates & Inter-Regional Connectivity Graph (Gambir -> Harmoni/Thamrin/Menteng/Senayan)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { createTripTransactionManager } from '../src/sim/trip-transactions.js';

import {
  bakeHumanAnimationTexture,
  createHumanPropGeometries,
  sampleBatSocketWorldInto,
  computeBatUpperPhase,
  CLIP_IDLE,
  CLIP_WALK,
  UPPER_NONE,
  UPPER_LUGGAGE_PULL,
  UPPER_FOOD_DRINK,
  UPPER_PHONE,
  SOCKET_HAND_R,
  SOCKET_HAND_L,
  SOCKET_CHEST_SLING,
  SOCKET_SHOULDER_R,
  packAgeBuildRain,
} from '../src/sim/human-rig-bat.js';
import { createNavWorldTiles } from '../src/sim/pedestrian/spatial/nav-field-tiles.js';
import {
  createPedestrianSystem,
  PROP_NONE,
  PROP_SLING,
  PROP_SHOULDER_BAG,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_SOCKET_MAP,
  VALID_INTENTS,
  verifyIdentityPersistence,
  evaluatePedestrianInvariants,
  REGIONAL_CONNECTIVITY_GRAPH,
  getConnectedRegions,
} from '../src/sim/pedestrian/index.js';
import { resolveJakartaRoleAndGear } from '../src/sim/pedestrian/lifecycle/population-manager.js';
import { composePropWorldMatrix } from '../src/sim/pedestrian/rendering/prop-sockets.js';
import { createNavDebugOverlay } from '../src/sim/pedestrian/rendering/nav-debug-overlay.js';
import { createPedestrianRouteMemory } from '../src/sim/pedestrian/navigation/route-memory.js';

function makeSyntheticGambirCtx() {
  const ROADS = [
    { id: 'w_mmt', hw: 6.5, bus: false, tp: 'primary', pts: [[300, -1080], [300, -450]] },
    { id: 'w_bus', hw: 3.6, bus: true,  tp: 'primary', pts: [[286, -1080], [286, -450]] },
    { id: 'w_ew',  hw: 6.0, bus: false, tp: 'primary', pts: [[-560, -760], [440, -760]] },
  ];
  const BLD = [
    { id: 'w_gambir_demo', h: 18, t: 'train_station', p: [[340, -830], [385, -830], [385, -715], [340, -715]] },
    { id: 'w_off_1',       h: 22, t: 'office',        p: [[235, -820], [268, -820], [268, -775], [235, -775]] },
  ];
  const GREEN = [
    { t: 'park', p: [[-220, -1100], [220, -1100], [220, -680], [-220, -680]] },
  ];
  const WORLD_ANCHORS = {
    crosswalks: [
      { x: 300, z: -760, tx: 0, tz: 1, len: 16, width: 4.0, isBus: false },
      { x: 286, z: -760, tx: 0, tz: 1, len: 10, width: 3.5, isBus: true },
    ],
    halteDecks: [
      { kind: 'poly', cx: 286, cz: -840, y: 0.95, name: 'Halte Gambir 1', ring: [[282, -856], [290, -856], [290, -824], [282, -824]] },
    ],
    halteEvents: {
      gates: [{ x: 286, z: -840, name: 'Gate Gambir 1' }],
      doors: [{ x: 286, z: -840, deckId: 0 }],
    },
    seats: [
      { x: 180, z: -775, y: 0.24, appX: 182, appZ: -775, yaw: 0 },
      { x: 184, z: -775, y: 0.24, appX: 186, appZ: -775, yaw: 0 },
    ],
    parkedVehicles: [{ x: 322, z: -745 }],
  };
  return {
    ROADS,
    BLD,
    GREEN,
    DX: { bar: { d: [] } },
    WORLD_ANCHORS,
    CFG: { mobileLite: false },
    ENV: { hour: 10.5 },
    U: { uCel: { value: 0 }, uTime: { value: 12.0 } },
    state: { simT: 0, BUS_DWELLS: [] },
    TRAINS: [],
  };
}

test('1. Modular 10-folder architecture under src/sim/pedestrian/ (no monster JS, zero Math.random)', () => {
  const root = path.resolve('src/sim/pedestrian');
  const requiredDirs = [
    'contracts', 'spatial', 'navigation', 'cognition', 'locomotion',
    'lifecycle', 'activities', 'mobility', 'rendering', 'diagnostics',
  ];
  for (const d of requiredDirs) {
    const full = path.join(root, d);
    assert.ok(fs.existsSync(full) && fs.statSync(full).isDirectory(), `missing subsystem directory: ${d}`);
    const jsFiles = fs.readdirSync(full).filter(f => f.endsWith('.js'));
    assert.ok(jsFiles.length >= 1, `empty subsystem directory: ${d}`);
    for (const f of jsFiles) {
      const fp = path.join(full, f);
      const src = fs.readFileSync(fp, 'utf8');
      const lines = src.split('\n').length;
      assert.ok(lines <= 460, `${d}/${f} has ${lines} lines (> 460 line anti-monster budget!)`);
      assert.doesNotMatch(src, /Math\.random\s*\(/, `${d}/${f} must be deterministic (zero Math.random)`);
    }
  }
});

test('2. GPU-parity bone sockets & bag variety: extended upper tracks (suitcase/coffee), sling & shoulder bags (0 floating)', () => {
  const bat = bakeHumanAnimationTexture({ keepFloatCopy: false });
  const props = createHumanPropGeometries();
  assert.ok(props.slingGeo && props.slingGeo.attributes.position.count > 20, 'crossbody slingGeo built');
  assert.ok(props.shoulderBagGeo && props.shoulderBagGeo.attributes.position.count > 20, 'over-shoulder bagGeo built');

  // Every prop type 1..13 must bind to a valid bone socket
  for (let p = 1; p <= 13; p++) {
    assert.ok(PROP_SOCKET_MAP[p] >= 0, `propType ${p} missing socket binding`);
  }

  // Right palm in walk vs extended UPPER_FOOD_DRINK (11) & UPPER_LUGGAGE_PULL (10)
  const pWalk = new Float32Array(3);
  const pCoffee = new Float32Array(3);
  const pSuitcase = new Float32Array(3);
  const qOut = new Float32Array(4);
  const uPhCoffee = computeBatUpperPhase(2.1, 1.0, UPPER_FOOD_DRINK, 42);
  const uPhSuit   = computeBatUpperPhase(2.1, 1.0, UPPER_LUGGAGE_PULL, 42);

  sampleBatSocketWorldInto(bat.halfData, SOCKET_HAND_R, CLIP_WALK, 0.25, 0, 0, 0, 0, 1, 1, 1, pWalk, qOut, UPPER_NONE, 0);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_HAND_R, CLIP_WALK, 0.25, 0, 0, 0, 0, 1, 1, 1, pCoffee, qOut, UPPER_FOOD_DRINK, 1.0, -1, 0, uPhCoffee);
  sampleBatSocketWorldInto(bat.halfData, SOCKET_HAND_R, CLIP_WALK, 0.25, 0, 0, 0, 0, 1, 1, 1, pSuitcase, qOut, UPPER_LUGGAGE_PULL, 1.0, -1, 0, uPhSuit);

  assert.ok(pWalk[1] > 0.72 && pWalk[1] < 0.90, `walk palm height should be ~0.83m (not wrist 0.90+), got ${pWalk[1]}`);
  assert.ok(pCoffee[1] > pWalk[1] + 0.14, `UPPER_FOOD_DRINK must lift coffee socket to chest/hand (${pCoffee[1]} vs ${pWalk[1]})`);
  assert.ok(pSuitcase[0] < pWalk[0] - 0.05, `UPPER_LUGGAGE_PULL must pull suitcase socket behind hip (${pSuitcase[0]} vs ${pWalk[0]})`);

  // Crossbody sling socket tracks chest tightly with valid unit quaternion & build scale
  const mOut = new THREE.Matrix4();
  const vP = new THREE.Vector3(), vS = new THREE.Vector3();
  const qM = new THREE.Quaternion();
  const abWide = packAgeBuildRain(1, 0.95, 0);
  composePropWorldMatrix(
    bat.halfData, PROP_SLING, CLIP_WALK, 0.4, CLIP_WALK, 0,
    UPPER_NONE, 0, 5.0, 1.0, 99, 0, abWide, 0,
    10, 0.24, -20, 0.5, 1.05, 1.05, 1.05, 1.0,
    vP, qM, vS, mOut
  );
  assert.ok(Math.abs(vP.x - 10) < 0.15 && Math.abs(vP.z - (-20)) < 0.15, 'sling bag stays locked to torso XZ');
  assert.ok(vP.y > 1.35 && vP.y < 1.72, `sling bag torso Y aligned to chest, got ${vP.y}`);
  assert.ok(vS.x > 1.08, `wide-build sling scales horizontally to hug chest (${vS.x})`);

  // Rich Jakarta variety & zero double-bag clipping across 300 deterministic citizens
  const roles = ['office', 'executive', 'resident', 'traveler', 'student', 'ojol', 'courier', 'satpam', 'waiter', 'jogger', 'elder', 'pkl', 'cleaner', 'child', 'musician'];
  const seenStyles = new Set();
  const seenProps = new Set();
  for (let i = 0; i < 300; i++) {
    const r = resolveJakartaRoleAndGear(roles[i % roles.length], (i + 1) * 2654435761 >>> 0, () => 0.5);
    seenStyles.add(r.styleId);
    seenProps.add(r.propType);
    if (r.propType === PROP_SLING || r.propType === PROP_SHOULDER_BAG) {
      assert.equal(r.wantBackpack, false, 'crossbody/shoulder bag must never clip with backpack');
    }
  }
  assert.ok(seenStyles.size >= 14, `expected >= 14 Jakarta visual profiles, got ${seenStyles.size}`);
  assert.ok(seenProps.size >= 10, `expected >= 10 distinct bone-socketed bag/prop types, got ${seenProps.size}`);
  bat.texture.dispose();
  for (const g of Object.values(props)) g.dispose();
});

test('3. All 8 Architectural Invariants enforced on 420-agent Gambir validation run + frozen ToD + render independence', () => {
  const ctx = makeSyntheticGambirCtx();
  const tx = ctx.tripTransactions = createTripTransactionManager(ctx);
  const navWorld = createNavWorldTiles(ctx, { maxTiles: 64 });
  const CITY_INTEL = {
    items: [
      { id: 0, osmId: 'w_off_1', name: 'Menara Merdeka', kind: 'office', x: 250, z: -795, outX: 1, outZ: 0, _accessPoints: [{ outX: 274, outZ: -795 }] },
      { id: 1, osmId: 'w_gambir_demo', name: 'Stasiun Gambir', kind: 'station', x: 355, z: -775, outX: -1, outZ: 0, _accessPoints: [{ outX: 326, outZ: -775 }] },
    ],
    hasFreeCapacity: () => true,
  };
  const citizenLedger = {
    count: 600,
    posX: new Float32Array(600).fill(315),
    posZ: new Float32Array(600).fill(-770),
    locMode: new Uint8Array(600),
    workAffId: new Int32Array(600).fill(0),
    homeAffId: new Int32Array(600).fill(1),
    enterBuilding: () => true,
    exitBuilding: () => true,
  };
  const wCtx = { hour: 17.5, rain: 0, sampleHazard: (_x, _y, _z, out) => { out.severity = 0; out.overpressure = 0; out.thermalFlux = 0; } };

  // Render Independence: run with `presenter: null` (ZERO Three.js rendering attached!)
  const sim = createPedestrianSystem(ctx, {
    navWorld, wCtx, CITY_INTEL, citizenLedger,
    localCrowdNav: null,
    presenter: null,
    PED_SPATIAL: null,
    population: 420,
  });
  assert.equal(sim.PEDS.length, 420);

  // Snapshot persistent identities before stepping
  const idSnapshots = sim.PEDS.map(h => ({
    id: h.id, citizenId: h.citizenId, seed: h.seed, role: h.role,
    traitWord: h.traitWord, propType: h.propType, styleId: h.styleId,
    x0: h.x, z0: h.z,
  }));

  // Clock Independence & Extended Soak: wCtx.hour stays strictly frozen at 17.5 across 400 ticks (20.0 sim seconds)
  // including repeated building exits, border re-entries & live TransJakarta bus dwell boarding/alighting!
  ctx.state.BUS_DWELLS = [{ id: 901, x: 286, z: -840, doorOpen: true, dwell: 6.0 }];
  for (let tick = 0; tick < 400; tick++) {
    ctx.state.simT = tick * 0.05;
    if (tick === 120) ctx.state.BUS_DWELLS.length = 0;
    tx.beginBusFrame(ctx.state.BUS_DWELLS);
    sim.stepPeds(0.05);
  }
  assert.equal(wCtx.hour, 17.5, 'ToD clock remained frozen');

  // Verify Identity Persistence & real motion under frozen ToD + zero rendering
  let movedCount = 0;
  for (let i = 0; i < sim.PEDS.length; i++) {
    const h = sim.PEDS[i];
    const snap = idSnapshots[i];
    assert.ok(verifyIdentityPersistence(h, snap).ok, `identity mutated for agent ${h.id}`);
    assert.ok(VALID_INTENTS.has(h.intentKind), `agent ${h.id} missing autonomous intentKind`);
    if (Math.hypot(h.x - snap.x0, h.z - snap.z0) > 0.5) movedCount++;
  }
  assert.ok(movedCount > sim.PEDS.length * 0.45, `frozen ToD must keep locomotion moving (${movedCount}/${sim.PEDS.length})`);

  const audit = sim.getAudit();
  assert.equal(audit.outsideCertifiedRegion, 0, 'zero humans outside certified Gambir region');
  assert.equal(audit.buswayIntrusions, 0, 'zero busway intrusions');
  assert.equal(audit.carriagewayIntrusions, 0, 'zero carriageway intrusions');
  assert.equal(audit.solidClips, 0, 'zero solid clips');
  assert.equal(audit.floatingCount, 0, 'zero vertical floating');
  assert.equal(audit.silentTeleports, 0, 'zero silent teleports');
  assert.equal(audit.overlapPairs, 0, `zero physical occupancy overlaps, got ${audit.overlapPairs}`);
  assert.equal(audit.invariantsPassed, '8/8', `all 8 architectural invariants must pass, got ${audit.invariantsPassed} (${JSON.stringify(audit.invariants)})`);
  assert.ok(audit.transitBoardings > 0, `real TransJakarta bus dwell should board waiting Gambir commuters (got ${audit.transitBoardings})`);
  assert.equal(tx.getBusState(901).passengers.size, audit.transitBoardings);
  assert.ok(tx.getConservationAudit().conserved);
});

test('a moving camera and read-only presenter cannot change the same city replay', () => {
  function city(presenter) {
    const ctx = makeSyntheticGambirCtx();
    ctx.tripTransactions = createTripTransactionManager(ctx);
    const sim = createPedestrianSystem(ctx, {
      navWorld: createNavWorldTiles(ctx, { maxTiles: 64 }), population: 96,
      wCtx: { hour: 17.5 }, CITY_INTEL: { items: [] }, presenter,
    });
    return { ctx, sim };
  }
  const presenter = { beginFrame() {}, pushHuman() {} };
  const a = city(null), b = city(presenter);
  const state = h => [h.id, h.x, h.y, h.z, h.st, h.goalType, h.goalX, h.goalZ, h.stT, h.animPhase, h.busId];
  for (let tick = 0; tick < 160; tick++) {
    b.ctx.CAM = { cur: tick % 9 < 4 ? {x: 300, z: -800} : {x: -3900, z: 4200} };
    for (const {ctx, sim} of [a, b]) {
      ctx.state.BUS_DWELLS = tick < 100 ? [{ id: 901, x: 286, z: -840, doorOpen: true, dwell: 6 }] : [];
      ctx.tripTransactions.beginBusFrame(ctx.state.BUS_DWELLS);
      sim.stepPeds(1 / [20, 15, 12][Math.floor(tick / 60)]);
    }
    assert.deepEqual(a.sim.PEDS.map(state), b.sim.PEDS.map(state), `tick ${tick}`);
    assert.deepEqual(a.ctx.tripTransactions.passengerOwners, b.ctx.tripTransactions.passengerOwners);
  }
  assert.ok(a.ctx.tripTransactions.passengerOwners.size);
  assert.ok(b.sim.getAudit().invariants.renderIndependence);
  presenter.pushHuman = h => { h.x += 1; };
  b.sim.stepPeds(0.05);
  assert.equal(b.sim.getAudit().invariants.renderIndependence, false);
});

test('4. Adaptive Navigation Memory & Global Regional Connectivity Graph (Gambir -> Harmoni/Thamrin/Menteng/Senayan)', () => {
  // Regional Connectivity Graph links Gambir to all neighboring Jakarta regions
  const neighbors = getConnectedRegions('gambir_core').map(x => x.region);
  for (const req of ['thamrin_hi', 'harmoni_grogol', 'menteng_cikini', 'tanah_abang_cideng', 'senen_kemayoran', 'senayan_scbd']) {
    assert.ok(neighbors.includes(req), `Gambir connectivity graph missing regional link to ${req}`);
  }
  assert.ok(REGIONAL_CONNECTIVITY_GRAPH.edges.length >= 10, 'global regional graph has multimodal edges');

  // Verify NavDebugOverlay executes cleanly on real baked NavField tiles (zero tile.hCm crash!)
  const dbgNav = createNavWorldTiles(makeSyntheticGambirCtx(), { maxTiles: 16 });
  const dbgScene = new THREE.Scene();
  const dbgOverlay = createNavDebugOverlay(dbgScene, dbgNav, { CAM: { cur: { x: 300, z: -760 } } });
  assert.equal(dbgOverlay.setEnabled(true), true);
  dbgOverlay.refresh(true);
  dbgOverlay.dispose();

  // Adaptive route memory penalizes blocked cells and expires cleanly
  const mem = createPedestrianRouteMemory();
  assert.equal(mem.getCellPenalty(100, -800, 10), 0);
  mem.markBlockedCell(100, -800, 10, 20);
  assert.ok(mem.getCellPenalty(101, -799, 15) > 10, 'blocked cell applies detour penalty to A*');
  assert.equal(mem.getCellPenalty(101, -799, 35), 0, 'blocked cell penalty expires cleanly after TTL');
});
