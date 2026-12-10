import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

import {
  VEH_KINEMATICS,
  LAYER_GROUND,
  LAYER_ELEVATED,
  evaluateWorldContext,
  stepVehicleKinematics,
  stepNonholonomicLaneChange,
  stepArticulatedTrailer,
  evaluateMotoSublaneFilter,
  stepHumanKinematics,
  WALK_STRIDE_LEN_M,
} from '../src/sim/unified-agent-kernel.js';

import {
  CitywideAffordanceRegistry,
  classifyBuildingAffordance,
  computeBuildingEntrance,
  normalizeSeatAnchor,
  bindPersistentCitizenProfile,
  planCitizenNextActivity,
  build3DWalkConnectors,
  isAffordanceOpen,
  AFF_MALL,
  AFF_PARK,
  AFF_MOSQUE,
  AFF_HOME,
  AFF_MINIMARKET,
} from '../src/sim/citywide-world-intelligence.js';

/* Load real JakSim world dataset (51.48 km² Jakarta) once for genuine citywide empirical audits */
const RAW = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString());
const META = RAW.find(f => f.k === 'meta');
const Qd = META.q || 0.5;
const BLDGS = RAW.filter(f => f.k === 'b');
const ROADS = RAW.filter(f => f.k === 'r');
const PARKS = RAW.filter(f => f.k === 'p');
const STOPS = RAW.find(f => f.k === 'stop')?.d || [];

const decodePts = (arr) => {
  const out = [];
  if (!arr || arr.length < 4) return out;
  for (let i = 0; i < arr.length; i += 2) out.push([arr[i] * Qd, arr[i + 1] * Qd]);
  return out;
};

test('Citywide coverage audit: zero 240-portal cap, indexes ALL 96k+ real Jakarta buildings, parks & transit across 500+ spatial cells', () => {
  const reg = new CitywideAffordanceRegistry(256);
  const modbLike = [];
  for (let i = 0; i < BLDGS.length; i++) {
    const b = BLDGS[i];
    const r0 = b.r && b.r[0];
    if (!r0 || r0.length < 6) continue;
    const ring = decodePts(r0);
    modbLike.push({ r: b, ring, A: 120, top: b.h || 8 });
  }
  const bAdded = reg.ingestBuildings(modbLike, null);
  const pRings = PARKS.map(p => ({ id: p.id, n: p.n, ring: decodePts(p.r?.[0]) })).filter(p => p.ring.length >= 3);
  const pAdded = reg.ingestParks(pRings);
  const sAdded = reg.ingestTransit([], [], STOPS.map(s => [s[0] * Qd, s[1] * Qd, s[2] || 'Halte']));

  const audit = reg.getCoverageAudit();
  assert.ok(bAdded > 90000, `Expected >90,000 real Jakarta buildings indexed, got ${bAdded}`);
  assert.ok(pAdded > 100, `Expected >100 real Jakarta parks indexed, got ${pAdded}`);
  assert.ok(sAdded > 300, `Expected >300 real transit stops indexed, got ${sAdded}`);
  assert.ok(audit.spatialCellsCovered > 500, `Expected citywide coverage across >500 256m cells, got ${audit.spatialCellsCovered}`);

  /* Verify entrance threshold lies outside facade face with unit outward normal */
  const ent = computeBuildingEntrance([[0, 0], [20, 0], [20, 12], [0, 12]], 0);
  assert.ok(Math.abs(Math.hypot(ent.outX, ent.outZ) - 1.0) < 1e-6);
  assert.ok(ent.z < 0, `Front edge y=0 outward normal should step outside building (z < 0), got z=${ent.z}`);

  /* Verify malformed landmark seat normalization (missing yaw/kind/occ -> clean canonical schema) */
  const norm = normalizeSeatAnchor({ x: -3220, z: 6210, dir: 1.57, y: 0.28 });
  assert.equal(norm.yaw, 1.57);
  assert.equal(norm.kind, 'bench');
  assert.equal(norm.occ, -1);
});

test('3D Layer-Aware Walkable Navigation: ingests real Jakarta JPOs, kali footbridges & kampung alleys + traverses ground -> JPO -> ground', () => {
  const roadObjs = [];
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    const pts = decodePts(r.p);
    if (pts.length < 2) continue;
    let L = 0;
    for (let k = 0; k < pts.length - 1; k++) L += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    roadObjs.push({ r, pl: { p: pts, L }, y0: r.y || 0.24 });
  }
  const { nav, stats } = build3DWalkConnectors({
    roads: roadObjs,
    jpoStairs: [
      { gx: 0, gy: 0.24, gz: 0, tx: 10, ty: 5.4, tz: 0, name: 'Tangga JPO Barat' },
      { gx: 45, gy: 0.24, gz: 0, tx: 35, ty: 5.4, tz: 0, name: 'Tangga JPO Timur' },
    ],
  });
  assert.ok(stats.jpoDecks >= 150, `Expected >=150 real elevated JPO decks, got ${stats.jpoDecks}`);
  assert.ok(stats.kampungAlleys >= 2500, `Expected >=2500 kampung living_street/narrow alleys, got ${stats.kampungAlleys}`);

  /* Connect synthetic test JPO bridge span (10 -> 35 at y=5.4m) and verify 3D A* path across layers! */
  const nWestTop = nav.findNearestNode(10, 0, LAYER_ELEVATED, 3);
  const nEastTop = nav.findNearestNode(35, 0, LAYER_ELEVATED, 3);
  assert.ok(nWestTop && nEastTop, 'JPO stair top nodes must exist on LAYER_ELEVATED');
  nav.addEdge(nWestTop.id, nEastTop.id, 'jpo');
  nav.addEdge(nEastTop.id, nWestTop.id, 'jpo');

  const nStart = nav.findNearestNode(0, 0, LAYER_GROUND, 3);
  const nGoal = nav.findNearestNode(45, 0, LAYER_GROUND, 3);
  assert.ok(nStart && nGoal, 'Ground stair foot nodes must exist on LAYER_GROUND');
  const path = nav.findPath(nStart.id, nGoal.id);
  assert.ok(path && path.length >= 4, `Expected continuous 3D ground->stair->JPO->stair->ground path, got ${JSON.stringify(path)}`);
  /* Verify middle nodes are truly elevated at y=5.4m */
  assert.ok(nav.nodes[path[1]].y > 4.5 && nav.nodes[path[2]].y > 4.5, 'JPO deck nodes must be at elevated height ~5.4m');
});

test('Physically Constrained Vehicles: ZERO stationary lateral slip, C2 quintic lane change, correct brake-dive pitch, wheel-ground consistency & 5th-wheel trailer', () => {
  /* 1) Stationary lane change MUST have EXACTLY 0.0 lateral slip */
  const lc = { active: true, u: 0, dist: 16.0, startOff: 3.2, endOff: 0, curOff: 3.2, latVel: 0 };
  for (let i = 0; i < 60; i++) {
    const off = stepNonholonomicLaneChange(lc, 0.0, 1 / 30);
    assert.equal(off, 3.2, 'Stationary vehicle must NEVER slide sideways!');
    assert.equal(lc.latVel, 0, 'Stationary lateral velocity must be strictly 0');
  }
  /* Moving lane change completes smoothly over exact arc-length dist */
  let maxCurvJump = 0, prevLatVel = 0;
  for (let i = 0; i < 80; i++) {
    stepNonholonomicLaneChange(lc, 10.0, 1 / 30);
    if (lc.active) {
      maxCurvJump = Math.max(maxCurvJump, Math.abs(lc.latVel - prevLatVel));
      prevLatVel = lc.latVel;
    }
  }
  assert.equal(lc.active, false);
  assert.equal(lc.curOff, 0);
  assert.ok(maxCurvJump < 0.8, `Quintic lane-change S-curve must have smooth lateral acceleration, got jump ${maxCurvJump}`);

  /* 2) Stationary motorcycle MUST have EXACTLY 0.0 lateral filtering slip */
  const mOut = {};
  evaluateMotoSublaneFilter({
    curLat: 0.1, curSplit: false, curSide: 1, speed: 0.0,
    leadGap: 3.0, leadV: 0.0, leadIsMoto: false, canSplitRoad: true,
    laneIdx: 0, numLanes: 2, leftClear: true, rightClear: true,
    baseLaneLat: 0, dt: 1 / 30, out: mOut,
  });
  assert.equal(mOut.lat, 0.1, 'Stopped motorcycle must NEVER crab sideways in place!');
  assert.equal(mOut.latVel, 0);

  /* Rolling motorcycle filters smoothly within physical slip-angle bound |latVel / speed| <= 0.35 */
  evaluateMotoSublaneFilter({
    curLat: 0.0, curSplit: false, curSide: 1, speed: 4.0,
    leadGap: 5.0, leadV: 1.0, leadIsMoto: false, canSplitRoad: true,
    laneIdx: 0, numLanes: 2, leftClear: true, rightClear: true,
    baseLaneLat: 0, dt: 1 / 30, out: mOut,
  });
  assert.equal(mOut.split, true);
  assert.ok(Math.abs(mOut.latVel) <= 4.0 * 0.35 + 1e-6, `Moto slip ratio exceeded physical limit: ${mOut.latVel}`);

  /* 3) Suspension pitch physics: braking dives nose DOWN (pit < 0), accel squats nose UP (pit > 0) */
  const vBrake = { yaw: 0, steer: 0, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  for (let i = 0; i < 15; i++) stepVehicleKinematics(vBrake, 0, 10, -4.5, 1 / 30, VEH_KINEMATICS.car, false, 0);
  assert.ok(vBrake.pit < -0.01, `Braking must dive nose DOWN (pit < 0), got ${vBrake.pit}`);

  const vAccel = { yaw: 0, steer: 0, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
  for (let i = 0; i < 15; i++) stepVehicleKinematics(vAccel, 0, 8, +3.2, 1 / 30, VEH_KINEMATICS.car, false, 0);
  assert.ok(vAccel.pit > 0.01, `Acceleration must squat nose UP (pit > 0), got ${vAccel.pit}`);

  /* 4) Wheel-ground consistency: delta(wheelPh) * wheelR === speed * dt across vehicle classes */
  for (const cls of ['car', 'bus', 'container', 'moto']) {
    const kin = VEH_KINEMATICS[cls];
    const st = { yaw: 0, steer: 0, pit: 0, pv: 0, rol: 0, rv: 0, wheelPh: 0 };
    const spd = 9.0, dt = 0.04;
    stepVehicleKinematics(st, 0, spd, 0, dt, kin, cls === 'moto', 0);
    const rollDist = st.wheelPh * kin.wheelR;
    assert.ok(Math.abs(rollDist - spd * dt) < 1e-5, `Wheel-ground slip on ${cls}: ${rollDist} vs ${spd * dt}`);
  }

  /* 5) Articulated trailer 5th-wheel pivot & jackknife bound */
  const trOut = {};
  stepArticulatedTrailer(0, 100, 50, 0.5, 8.0, 0.05, 8.35, trOut, 1.58);
  const distFromHitch = Math.hypot(trOut.x - trOut.hitchX, trOut.z - trOut.hitchZ);
  assert.ok(Math.abs(distFromHitch - (8.35 - 1.58)) < 1e-5, `Trailer must orbit physical 5th-wheel hitch at exact length 6.77m, got ${distFromHitch}`);
  assert.ok(Math.abs(trOut.articAngle) <= 0.90 + 1e-6);
});

test('Deterministic 24-Hour Citywide Citizen Schedule, Opening Hours, Indoor Occupancy & Stride-Locked Human Kinetics', () => {
  /* Build a representative real citywide registry from sampled Jakarta neighborhoods */
  const reg = new CitywideAffordanceRegistry(256);
  const modbSample = [];
  for (let i = 0; i < BLDGS.length; i += 10) {
    const b = BLDGS[i];
    const r0 = b.r && b.r[0];
    if (!r0 || r0.length < 6) continue;
    modbSample.push({ r: b, ring: decodePts(r0), A: 140, top: b.h || 9 });
  }
  reg.ingestBuildings(modbSample, null);
  reg.ingestParks(PARKS.map(p => ({ id: p.id, n: p.n, ring: decodePts(p.r?.[0]) })).filter(p => p.ring.length >= 3));
  reg.ingestTransit([], [], STOPS.map(s => [s[0] * Qd, s[1] * Qd, s[2] || 'Halte']));

  /* Opening hours check */
  assert.equal(isAffordanceOpen(AFF_MALL, 3.0), false, 'Malls must be closed at 03:00 WIB');
  assert.equal(isAffordanceOpen(AFF_MALL, 14.0), true, 'Malls must be open at 14:00 WIB');
  assert.equal(isAffordanceOpen(AFF_MINIMARKET, 3.0), true, '24h minimarkets stay open at 03:00 WIB');
  assert.equal(isAffordanceOpen(AFF_PARK, 10.0, { disaster: 0.8 }), false, 'Parks must close during extreme storm/disaster');

  /* Deterministic 24-hour stress test with 300 persistent citizens across Jakarta */
  const run24h = () => {
    let seed = 1337;
    const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const agents = [];
    for (let i = 0; i < 300; i++) {
      const it = reg.items[Math.floor(rng() * reg.items.length)];
      const a = { id: i, x: it.x, z: it.z, archetype: i % 9 };
      bindPersistentCitizenProfile(a, reg, rng);
      agents.push(a);
    }
    const wCtx = {};
    const mosquesVisited = new Set();
    let indoorPeak = 0;
    for (let h = 0; h < 24; h += 0.5) {
      const dayMode = h >= 11.5 && h <= 13.0 ? 'friday' : 'work';
      evaluateWorldContext(h, dayMode, 0, 0.3, wCtx, 0);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        const plan = planCitizenNextActivity(a, reg, wCtx, rng());
        if (!plan || !plan.target) continue;
        if (plan.activity === 'mosque') mosquesVisited.add(plan.target.id);
        if (plan.activity === 'home_rest' || plan.activity === 'work') {
          reg.enterBuilding(a.id, plan.target.id);
        } else if (reg.agentInside.has(a.id)) {
          reg.exitBuilding(a.id);
        }
      }
      indoorPeak = Math.max(indoorPeak, reg.agentInside.size);
    }
    /* Clean exit all indoor agents -> occupancy ledger must return to 0 with zero leaks! */
    for (let i = 0; i < agents.length; i++) reg.exitBuilding(agents[i].id);
    return { indoorPeak, mosquesCount: mosquesVisited.size, leakedIndoor: reg.agentInside.size, entries: reg.stats.totalEntries };
  };

  const r1 = run24h();
  const r2 = run24h();
  assert.ok(r1.indoorPeak > 100, `Expected >100 persistent citizens indoors during night/work peak, got ${r1.indoorPeak}`);
  assert.equal(r1.leakedIndoor, 0, 'Indoor occupancy ledger must have ZERO leaked agents after exit!');
  assert.equal(r1.indoorPeak, r2.indoorPeak, '24-hour simulation must be 100% deterministic!');
  assert.equal(r1.mosquesCount, r2.mosquesCount, 'Mosque routing must be 100% deterministic!');
  assert.ok(r1.mosquesCount >= 2, `Jumat prayer must route across MULTIPLE citywide mosques (not only Istiqlal), got ${r1.mosquesCount}`);

  /* Stride-locked fluid human kinetics + uphill stair-climb anticipation lean */
  const hk = { speed: 0, acc: 0, yaw: 0, stridePh: 0, mvSmooth: 0, lean: 0, pitchLean: 0 };
  stepHumanKinematics(hk, 0.0, 0.0, 0, 0.05, false, { slope: 0 });
  assert.equal(hk.stridePh, 0, 'Stopped human must have 0 foot sliding!');
  const disp = 0.065;
  stepHumanKinematics(hk, disp, 1.3, 0, 0.05, false, { slope: 0.45 });
  assert.ok(Math.abs(hk.stridePh - (disp / WALK_STRIDE_LEN_M) * Math.PI) < 1e-6, 'Stride phase must lock strictly to displacement!');
  assert.ok(hk.pitchLean > 0.02, `Uphill stair climb must produce forward anticipation lean (> 0.02), got ${hk.pitchLean}`);
});
