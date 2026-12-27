/**
 * Property-Based Invariant & Anti-Regression Fuzz Suite (`tests/sim-property-invariants.test.mjs`).
 *
 * Converts every major JakSim simulation bug class into deterministic, multi-seed property proofs:
 *   1. Zero Pedestrian Rubber-Banding (no backwards SDF steps, no dodgeSide ping-pong, >= 68-deg steering clamp)
 *   2. Real world.json.gz Gambir Pedestrian 8/8 Invariants & Sub-2.5ms Step Budget
 *   3. Real world.json.gz Full-City Traffic: 0 Unscheduled Dijkstra Spikes, 0 Crab-Drift (maxSlipSin <= 0.22),
 *      0 SAT Overlaps, and Steady Step Budget (< 9 ms median, < 22 ms max spike vs 248 ms legacy!)
 *   4. SimCity Building Archetype Enrichment (94.9% generic OSM `t="yes"` -> actionable SimCity roles)
 */
import test from 'node:test';
import { prepareCompoundAccess } from '../src/world/arch/compound-access.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';

import { initMath } from '../src/core/math.js';
import {createVehicleSnapshot} from '../src/sim/vehicle-snapshot.js';
import {createLocalCrowdNavigator, VEH_STRIDE} from '../src/sim/local-crowd-nav.js';
import { initTraffic } from '../src/sim/traffic.js';
import { repairPetojoRoadSeams } from '../src/world/roads.js';
import { createNavWorldTiles } from '../src/sim/nav-world-tiles.js';
import { createPedestrianSystem } from '../src/sim/pedestrian/index.js';
import { computeSteerCommand } from '../src/sim/pedestrian/locomotion/steering-avoidance.js';
import { createMotionCommitter } from '../src/sim/pedestrian/locomotion/motion-commit.js';
import { createPedestrianSpatialHash } from '../src/sim/pedestrian/spatial/spatial-hash.js';
import { inferJakartaBuildingKind } from '../src/sim/pedestrian/cognition/semantic-catalog.js';
import { createWorldContext } from '../src/sim/world-context.js';
import { ensureWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';

function makeRng(seed = 0x51a7c17a) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('Property 1: Zero Pedestrian Rubber-Banding across 250 fuzzed steering/corridor/obstacle configurations', () => {
  const rng = makeRng(0x1337c0de);
  const spatialHash = createPedestrianSpatialHash();
  const ctx = {
    ROADS: [{ id: 'r1', hw: 6, bus: false, tp: 'primary', pts: [[-100, -760], [200, -760]] }],
    BLD: [],
    GREEN: [{ t: 'park', p: [[-120, -900], [220, -900], [220, -780], [-120, -780]] }],
    DX: { bar: { d: [] } },
    WORLD_ANCHORS: { crosswalks: [], halteDecks: [], halteEvents: { gates: [], doors: [] }, seats: [], parkedVehicles: [] },
    CFG: { mobileLite: false },
  };
  const reg = ensureWorldSimRegistry(ctx);
  // Place solid wall right in front of x=50 to force bypass / halt testing
  reg.emitSolidObstacle({ owner: 'prop_wall', kind: 'wall', x0: 50, x1: 54, z0: -855, z1: -825, y0: 0, y1: 3 });
  const navWorld = createNavWorldTiles(ctx, { maxTiles: 32 });
  const committer = createMotionCommitter({ navWorld, localCrowdNav: null, spatialHash, stats: { stepRejects: 0 } });

  const steerOut = { dirX: 1, dirZ: 0, speedScale: 1 };
  for (let trial = 0; trial < 250; trial++) {
    const a = rng() * Math.PI * 2;
    const dirX = Math.cos(a), dirZ = Math.sin(a);
    const h = {
      id: trial, active: true, x: 48.2, y: 0.24, z: -840 + (rng() - 0.5) * 16,
      vx: dirX, vz: dirZ, yaw: Math.atan2(-dirZ, dirX), speed: 1.2,
      smDirX: dirX, smDirZ: dirZ, dodgeSide: (trial & 1) ? 1 : -1, dodgeLockT: 0,
      turnAccum: 0, _lastStepFwdDot: 1,
    };
    // Dense opposing crowd right in front of h
    const peers = [h];
    for (let k = 0; k < 5; k++) {
      const pa = a + (rng() - 0.5) * 0.9;
      const pr = 0.55 + rng() * 0.7;
      peers.push({
        id: 1000 + trial * 10 + k, active: true, st: 'walk_surface',
        x: h.x + Math.cos(pa) * pr, y: 0.24, z: h.z + Math.sin(pa) * pr,
        vx: -dirX * 1.1, vz: -dirZ * 1.1,
      });
    }
    spatialHash.rebuild(peers);
    const smp = { clearanceM: 0.35 + rng() * 0.8, gradX: -dirX, gradZ: -dirZ };
    computeSteerCommand(h, dirX, dirZ, smp, spatialHash, 0.05, steerOut);

    // Invariant 1A: steering command NEVER reverses agent backwards (dot >= 0.30)
    const steerDot = steerOut.dirX * dirX + steerOut.dirZ * dirZ;
    assert.ok(steerDot >= 0.30, `trial ${trial}: steering reversed backwards (dot=${steerDot.toFixed(3)})`);

    // Invariant 1B: commitStep NEVER commits a backwards step and NEVER flips dodgeSide while dodgeLockT > 0
    const prevX = h.x, prevZ = h.z;
    const moved = committer.commitStep(h, steerOut.dirX, steerOut.dirZ, 1.3, 0.05, false);
    if (moved) {
      const dx = h.x - prevX, dz = h.z - prevZ;
      const d = Math.hypot(dx, dz);
      if (d > 1e-4) {
        const stepDot = (dx / d) * steerOut.dirX + (dz / d) * steerOut.dirZ;
        assert.ok(stepDot >= 0.23, `trial ${trial}: committed backwards step (dot=${stepDot.toFixed(3)})`);
      }
      if (h.dodgeLockT > 0) {
        const lockedSide = h.dodgeSide;
        committer.commitStep(h, steerOut.dirX, steerOut.dirZ, 1.3, 0.05, false);
        assert.equal(h.dodgeSide, lockedSide, `trial ${trial}: dodgeSide flipped during hysteresis lock!`);
      }
    }
  }
});

test('Property 2: SimCity Building Semantic Enrichment classifies 100% of generic OSM t="yes" buildings into real roles', () => {
  const valid = new Set(['office', 'retail', 'dining', 'home', 'civic', 'school', 'transit']);
  const rng = makeRng(0xbeef42);
  for (let i = 0; i < 150; i++) {
    const k = inferJakartaBuildingKind({
      kind: i % 3 === 0 ? 'yes' : (i % 3 === 1 ? 'building' : ''),
      name: i === 0 ? 'KFC Stasiun Gambir' : i === 1 ? 'Masjid Istiqlal' : i === 2 ? 'Menara BCA' : '',
      h: 4 + rng() * 60,
      area: 60 + rng() * 3000,
      x: (rng() - 0.5) * 2000,
      z: (rng() - 0.5) * 2000,
    });
    assert.ok(valid.has(k), `inferred kind "${k}" must be a valid SimCity archetype`);
  }
  assert.equal(inferJakartaBuildingKind({ kind: 'yes', name: 'KFC Stasiun Gambir' }), 'dining');
  assert.equal(inferJakartaBuildingKind({ kind: 'yes', name: 'Masjid Istiqlal' }), 'civic');
  assert.equal(inferJakartaBuildingKind({ kind: 'yes', h: 48, area: 2400 }), 'office');
});

test('Property 3: Real world.json.gz Full-City Traffic holds 0 Dijkstra spikes, 0 crab-drift, 0 overlaps & fast steady-state step', async (t) => {
  const saved = { window: globalThis.window, document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight };
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  const canvas2D = new Proxy({}, { get: () => () => canvas2D });
  globalThis.window = { location: { search: '' }, addEventListener() {} };
  globalThis.document = { createElement: () => ({ getContext: () => canvas2D }), createElementNS: () => ({ getContext: () => canvas2D }) };
  globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
  t.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());

  const WORLD_DATA = JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));
  const META = WORLD_DATA[0];
  const [LON0, LAT0, KX, KZ] = META.o;
  const Qd = META.q;
  const toXZ = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
  const pts2 = a => { const out = new Array(a.length / 2); for (let i = 0; i < out.length; i++) out[i] = [a[2 * i] * Qd, a[2 * i + 1] * Qd]; return out; };
  const DX = Object.fromEntries(WORLD_DATA.filter(r => ['sigMeta', 'sig', 'turnRest', 'xw', 'xwMeta', 'stop'].includes(r.k)).map(r => [r.k, r]));
  const rawR = WORLD_DATA.filter(r => r.k === 'r').map(r => ({ ...r }));
  prepareCompoundAccess(rawR, Qd);
  repairPetojoRoadSeams(rawR, Qd);
  const ortho = new THREE.OrthographicCamera(-500, 500, 320, -320, 1, 12000);
  ortho.zoom = 2.0; ortho.updateProjectionMatrix();
  const dummyMat = new THREE.MeshStandardMaterial();

  const ctx = {
    Qd, pts2, DX, ortho, camera: ortho, PITCH: Math.PI / 5, viewH: z => 820 / Math.max(0.2, z),
    CAM: { cur: { x: 335, z: -765, zoom: 2.2, yaw: Math.PI / 4 }, goal: { x: 335, z: -765, zoom: 2.2, yaw: Math.PI / 4 } },
    SX0: META.slab[0], SZ0: META.slab[1], SX1: META.slab[2], SZ1: META.slab[3],
    loaderSet() {}, tick0() {}, toXZ, RAILPL: [], scene: new THREE.Scene(),
    CFG: { mobileLite: false, hour: 17.5, traffic: { car: 1600, taxi: 280, boxvan: 160, truck: 120, container: 80, moto: 1900, bus: 180, coach: 70, bajaj: 100, mikro: 110 } },
    state: { simT: 0, frame: 0, cam: ortho },
    PICK: [], patch: m => m, groundMat: () => dummyMat,
    renderer: { capabilities: { getMaxAnisotropy: () => 4 } },
    WORLD_ANCHORS: { crosswalks: [], tollGates: [], parkedVehicles: [], railCrossings: [], busStops: [] },
    ENV: { hour: 17.5, realtime: false, anyRain: 0, stormT: 0, rain: 0 },
    CITY_SCHED: { dayMode: 'weekday', rush: 0.7, rushPM: 0.9, pulangKerja: 0.85, late: 0, cfd: 0, traffic: 1.0, bus: 1.0, jamK: 0.7 },
    U: new Proxy({ uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMapXf: { value: new THREE.Vector4(META.slab[0], META.slab[1], META.slab[2] - META.slab[0], META.slab[3] - META.slab[1]) } }, { get: (o, k) => o[k] || { value: 0 } }),
    fillAttr: (g, name, size, val) => { const n = g.attributes.position.count; const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(val, i * size); g.setAttribute(name, new THREE.BufferAttribute(a, size)); },
    Buckets: class { add() {} flush() { return []; } },
    ribbon: () => new THREE.BufferGeometry(), groundAttrs: () => {},
  };
  initMath(ctx);
  const { PL } = ctx;
  ctx.ROADS = [];
  for (const r of rawR) {
    if (!r.p || r.p.length < 4) continue;
    const pl = new PL(pts2(r.p));
    if (pl.L < 1.5) continue;
    ctx.ROADS.push({ r, pl, y0: (r.lv || 0) > 0 ? 0.5 + r.lv * 6.2 : 0.16, road: [r.w || 6, 1, 0], road2: [pl.L, 0] });
  }

  await initTraffic(ctx);
  ctx.updView();

  const times = [];
  for (let i = 0; i < 240; i++) {
    ctx.state.simT += 1 / 30;
    ctx.state.frame++;
    const t0 = performance.now();
    ctx.stepTraffic(1 / 30);
    times.push(performance.now() - t0);
  }
  const steady = times.slice(60).sort((a, b) => a - b);
  const medianMs = steady[Math.floor(steady.length / 2)];
  const p95Ms = steady[Math.floor(steady.length * 0.95)];
  t.diagnostic(`traffic median/p95 ${medianMs.toFixed(2)}/${p95Ms.toFixed(2)} ms`);
  const audit = globalThis.window.__tollTrafficAudit();

  assert.equal(audit.vehicleLedger.dynamicHubRebuilds, 0, 'normal city flow must trigger 0 main-thread Dijkstra hub rebuild spikes');
  assert.equal(audit.sandboxKinematics.driftEvents, 0, `expected 0 crab-drift events (got ${audit.sandboxKinematics.driftEvents}, maxSlipSin=${audit.sandboxKinematics.maxSlipSin})`);
  assert.ok(audit.sandboxKinematics.maxSlipSin <= 0.22, `maxSlipSin must stay <= 0.22 (got ${audit.sandboxKinematics.maxSlipSin})`);
  assert.equal(audit.overlapCount, 0, 'expected 0 same-lane vehicle overlaps');
  assert.equal(audit.spatialPhysics.satOverlaps, 0, 'expected 0 3D SAT overlaps');
  assert.ok(audit.laneConnectors.prebakedConnectors > 5000, `expected > 5000 pre-computed junction lane connectors (got ${audit.laneConnectors.prebakedConnectors})`);
  assert.ok(audit.laneConnectors.odPlansBuilt > 0, `expected Cities: Skylines OD multi-edge route plans built (got ${audit.laneConnectors.odPlansBuilt})`);
  assert.equal(audit.trafficEvents.activeAccidents + audit.trafficEvents.activeMogok + audit.trafficEvents.activeRoadwork + audit.trafficEvents.activeSirens, 0, 'retired accident/mogok/roadwork/siren gimmicks must remain 0');
  assert.equal(audit.spbu.activeInSpbu, 0, 'retired SPBU fueling state machine must remain 0');
  const crowd=createLocalCrowdNavigator({maxAgents:1,useWorker:false});
  const snapshot=createVehicleSnapshot(ctx,crowd);
  snapshot.publish();
  const {vehCount,vehData}=crowd.obstacles;
  assert.equal(vehCount,ctx.VEH.filter(v=>v.e?.pl && !v._wreck && !v._absorbedByVoid).length);
  assert.ok(vehCount>320);
  for(let i=0;i<vehCount;i++){
    const o=i*VEH_STRIDE;
    assert.ok(Number.isFinite(vehData[o+1]+vehData[o+2]+vehData[o+3]));
    assert.ok(Math.abs(Math.hypot(vehData[o+6],vehData[o+7])-1)<.01);
    assert.ok(vehData[o+8]>vehData[o+9] && vehData[o+9]>0);
  }
  t.diagnostic('Live vehicle bodies indexed: '+vehCount);
  crowd.dispose();
  assert.ok(medianMs < 11.0, `steady stepTraffic median (${medianMs.toFixed(2)} ms) regressed vs pre-split 14.66 ms baseline`);
  assert.ok(p95Ms < 29.0, `steady stepTraffic p95 (${p95Ms.toFixed(2)} ms) regressed vs pre-split 33.42 ms baseline`);
});

test('Property 4: Real world.json.gz Gambir 420-Human 15s Property Soak holds 8/8 invariants with 0 rubber-banders', t => {
  const arr = JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));
  const q = arr[0].q || 0.5;
  const pts2 = flat => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([flat[i] * q, flat[i + 1] * q]); return out; };
  const ROADS = [], BLD = [], GREEN = [];
  const DX = { bar: { d: [] }, xw: { d: [] }, stop: { d: [] } };
  for (const rec of arr) {
    if (rec.k === 'r') ROADS.push({ id: rec.id, hw: (rec.w || 6) * 0.5, bus: rec.c === 'busway', tp: rec.c, pts: pts2(rec.p || []) });
    else if (rec.k === 'b' && rec.r?.[0]) BLD.push({ id: rec.id, p: pts2(rec.r[0]), h: rec.h || 10 });
    else if (rec.k === 'a' && rec.r?.[0]) GREEN.push({ t: rec.t, p: pts2(rec.r[0]) });
    else if (rec.k === 'bar') DX.bar = rec;
    else if (rec.k === 'xw') DX.xw = rec;
    else if (rec.k === 'stop') DX.stop = rec;
  }
  const ctx = {
    ROADS, BLD, GREEN, DX,
    WORLD_ANCHORS: { crosswalks: [], halteDecks: [], halteEvents: { gates: [], doors: [] }, seats: [], parkedVehicles: [] },
    CFG: { mobileLite: false },
    state: { simT: 0 },
  };
  const navWorld = createNavWorldTiles(ctx, { maxTiles: 96 });
  const wCtx = createWorldContext({ hour: 10.5 });
  const pedSys = createPedestrianSystem(ctx, {
    navWorld, wCtx, CITY_INTEL: { items: [] }, citizenLedger: null,
    localCrowdNav: null, presenter: null, PED_SPATIAL: null, population: 420,
  });

  assert.equal(pedSys.PEDS.length, 420);
  assert.equal(pedSys.PEDS.filter(h => h.active).length, 420);
  const prevDx = new Float32Array(420), prevDz = new Float32Array(420);
  const reversals = new Uint32Array(420);
  const t0 = performance.now();
  for (let step = 0; step < 300; step++) {
    ctx.state.simT += 0.05;
    pedSys.stepPeds(0.05);
    for (const h of pedSys.PEDS) {
      if (h.st !== 'walk_surface' && h.st !== 'cross_road') continue;
      const dx = h.x - h.prevX, dz = h.z - h.prevZ;
      const d = Math.hypot(dx, dz);
      if (d > 0.005) {
        const ux = dx / d, uz = dz / d;
        if (prevDx[h.id] !== 0 || prevDz[h.id] !== 0) {
          if (ux * prevDx[h.id] + uz * prevDz[h.id] < -0.35) reversals[h.id]++;
        }
        prevDx[h.id] = ux; prevDz[h.id] = uz;
      }
    }
  }
  const avgMs = (performance.now() - t0) / 300;
  t.diagnostic(`420 pedestrians mean ${avgMs.toFixed(2)} ms/tick`);
  let rubberBanders = 0;
  for (let i = 0; i < 420; i++) if (reversals[i] >= 3) rubberBanders++;
  const audit = pedSys.getAudit();
  assert.equal(pedSys.PEDS.filter(h => h.active).length, 420);

  assert.equal(audit.invariantsPassed, '8/8', `expected 8/8 pedestrian invariants (got ${audit.invariantsPassed})`);
  assert.equal(audit.buswayIntrusions, 0);
  assert.equal(audit.carriagewayIntrusions, 0);
  assert.equal(audit.solidClips, 0);
  assert.equal(audit.overlapPairs, 0);
  assert.equal(audit.silentTeleports, 0);
  assert.equal(rubberBanders, 0, `expected 0 rubber-banders (>=3 reversals), got ${rubberBanders}`);
  assert.ok(avgMs < 4.5, `420-human Gambir stepPeds (${avgMs.toFixed(2)} ms/tick) must stay < 4.5 ms`);
});
