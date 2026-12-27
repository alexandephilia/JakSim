/**
 * 5-Phase SimCity / Cities: Skylines 2026 Sandbox Overhaul Contracts & Mutation-Proof Tests.
 *
 * Covers:
 *   1. Phase 1: Strict Border Conservation Law (0 post-boot mid-city spawns/despawns).
 *   2. Phase 2: Offline Clean Road Metadata + 3-Brain Vehicle AI (4W access-only service,
 *      2W RHK + >= 1.05 m sub-lane gap, TJ BRT anti-bunching).
 *   3. Phase 3: Reusable World Event Engine + Citizen-Unified Road Incidents (`mogok_push`
 *      physical shoulder push with citizens, wet-curve `speed_rollover`, `rain_underpass_shelter`).
 *   4. Phase 4: Venue Life, Sports Courts & GBK Mega-Event (`gbk_concert`/`gbk_match` OD surge,
 *      pure ShaderMaterial searchlights, `0` literal `patch()` keys).
 *   5. Phase 5: Progressive Inter-Regional Precinct Certification (`gambir_core <-> thamrin_hi <-> senayan_scbd`).
 *   6. Code hygiene: `0 Math.random()` across all new modules + strict line-count budgets.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';
import { createWorldSpatialIndex } from '../src/sim/world-spatial-index.js';
import { createNavWorldTiles, SURF_SOLID } from '../src/sim/nav-world-tiles.js';
import { buildJunctionTopology, UnifiedJunctionController, TURN_RIGHT, TURN_STRAIGHT } from '../src/sim/junction-control.js';

import { createBorderConservationManager } from '../src/sim/traffic/spawner/border-conservation.js';
import {
  evaluateCarAccessAndExit,
  evaluateMotoRhkAndSublane,
  evaluateBuswayAntiBunching,
  MOTO_FILTER_MIN_GAP_M,
  BUS_BUNCH_THRESHOLD_M,
} from '../src/sim/traffic/physics/three-brain-controller.js';
import { createWorldEventDirector, EVENT_ACTIVE, EVENT_RESOLVING, EVENT_CLEARED } from '../src/sim/events/world-event-director.js';
import { registerTrafficIncidentHandlers, AFF_HELP_PUSH_CAR, MOGOK_SHOULDER_SLIDE_M } from '../src/sim/events/traffic-incidents.js';
import { createEventParticipationHook } from '../src/sim/pedestrian/activities/event-participation.js';
import { createPedestrianSpatialHash } from '../src/sim/pedestrian/spatial/spatial-hash.js';
import { registerVenueLifeHandlers, isCourtActiveWindow, OUTDOOR_SPORTS_COURTS, SUGBK_CENTER, sugbkRoofTopY, evaluateGbkChoreography } from '../src/sim/events/venue-life-events.js';
import {
  CERTIFIED_REGIONS,
  INTER_REGIONAL_PORTALS,
  setCertifiedRegionActive,
  isPointInCertifiedRegion,
} from '../src/sim/pedestrian/spatial/regional-graph.js';

function makeEdge(i, x0, z0, x1, z1, opts = {}) {
  const dx = x1 - x0, dz = z1 - z0;
  const L = Math.hypot(dx, dz) || 1;
  const tx = dx / L, tz = dz / L;
  const pl = {
    L,
    p: [[x0, z0], [x1, z1]],
    atInto(s, out) {
      const u = Math.max(0, Math.min(1, s / L));
      out[0] = x0 + dx * u; out[1] = z0 + dz * u; out[2] = tx; out[3] = tz;
      return out;
    },
  };
  return {
    i,
    pl,
    lanes: [pl],
    midX: (x0 + x1) * 0.5,
    midZ: (z0 + z1) * 0.5,
    w: opts.w ?? 10,
    bus: Boolean(opts.bus),
    isToll: Boolean(opts.isToll),
    isArtery: Boolean(opts.isArtery),
    isEntry: Boolean(opts.isEntry),
    atSlab: Boolean(opts.atSlab),
    r: { c: opts.cls ?? 'primary', w: opts.rw ?? 8 },
  };
}

test('1. Phase 1 Border Conservation catalogs N/S/E/W perimeter cuts and tracks zero mid-city violations', () => {
  const edges = [
    makeEdge(1, -4445, 0, -4320, 0, { isArtery: true }), // West inbound
    makeEdge(2, -4340, 20, -4448, 20, { isArtery: true }), // West outbound
    makeEdge(3, 1180, 100, 1060, 100, { isToll: true }), // East toll inbound
    makeEdge(4, 1080, 120, 1182, 120, { isToll: true }), // East toll outbound
    makeEdge(5, 0, -1980, 0, -1840, { isArtery: true }), // North inbound
    makeEdge(6, 0, 7140, 0, 7010, { bus: true }), // South bus inbound
    makeEdge(7, -1000, 1000, -900, 1000, { isArtery: true }), // Pure interior edge
  ];
  const mgr = createBorderConservationManager({
    edges, sx0: -4450, sx1: 1185, sz0: -1985, sz1: 7150,
  });

  const snap0 = mgr.getSnapshot();
  assert.equal(snap0.inboundCount, 4);
  assert.equal(snap0.outboundCount, 2);
  assert.equal(snap0.bySideIn.W, 1);
  assert.equal(snap0.bySideIn.E, 1);
  assert.equal(snap0.bySideIn.N, 1);
  assert.equal(snap0.bySideIn.S, 1);
  assert.equal(mgr.isOutboundCutEdge(edges[1]), true);
  assert.equal(mgr.isOutboundCutEdge(edges[6]), false);

  const pickToll = mgr.pickBorderEntryEdge('container', null, 'toll');
  assert.equal(pickToll.i, 3, 'toll preference must select inbound toll cut');
  const nearOut = mgr.findNearestOutboundBorder(-4100, 10, 'car');
  assert.equal(nearOut.edgeId, 2);
  assert.equal(nearOut.side, 'W');

  mgr.recordColdBootSeed(200);
  mgr.recordBorderEntry(12);
  mgr.recordBorderExit(10);
  mgr.recordBayDeparture(4);
  mgr.recordBayArrival(3);
  const snap1 = mgr.getSnapshot();
  assert.equal(snap1.conservationViolations, 0);
  assert.equal(snap1.midCitySpawns, 0);
  assert.equal(snap1.midCityDespawns, 0);
});

test('2. Phase 2 Clean Road Metadata (<120 KB) + 3-Brain Vehicle AI invariants', () => {
  const metaPath = path.resolve('public/compiled/road-network-meta.json');
  assert.ok(fs.existsSync(metaPath), 'road-network-meta.json must be compiled by npm run compile:roads');
  const raw = fs.readFileSync(metaPath);
  assert.ok(raw.byteLength < 120 * 1024, `road-network-meta.json must be <120 KB (got ${raw.byteLength})`);
  const meta = JSON.parse(raw.toString('utf8'));
  assert.ok(meta.totals.drivableRoads > 15000);
  assert.ok(meta.totals.serviceAccessRoads > 5000);
  assert.ok(meta.perimeter.inboundTotal > 400);
  assert.ok(meta.perimeter.outboundTotal > 400);

  // Brain 1: 4W / Heavy forbids service shortcuts far from destination
  const art = makeEdge(10, 0, 0, 100, 0, { cls: 'primary', isArtery: true });
  const srv = makeEdge(11, 100, 0, 140, 0, { cls: 'service' });
  const carFar = { type: 'car', e: art, dest: { x: 800, z: 0 }, _wantPark: false };
  assert.equal(evaluateCarAccessAndExit(carFar, srv).allowed, false, '4W must not shortcut service driveways');
  const carPark = { type: 'car', e: art, dest: { x: 120, z: 0 }, _wantPark: true };
  assert.equal(evaluateCarAccessAndExit(carPark, srv).allowed, true, '4W parking may enter service access');
  const motoFar = { type: 'moto', e: art, dest: { x: 800, z: 0 } };
  assert.equal(evaluateCarAccessAndExit(motoFar, srv).allowed, true);

  // Brain 2: 2W RHK staging stays strictly behind crosswalk + >= 1.05 m sub-lane gap
  const motoOut = {};
  evaluateMotoRhkAndSublane(motoOut, {
    isStoppedAtRed: true, stopLineS: 48, crosswalkStartS: 46, curS: 43, frontM: 1.0,
    leftGapM: 0.75, rightGapM: MOTO_FILTER_MIN_GAP_M + 0.15, laneHalfWidthM: 1.65,
  });
  assert.equal(motoOut.canFilter, true);
  assert.equal(motoOut.filterDir, -1);
  assert.ok(motoOut.rhkAdvanceM <= 1.65 + 1e-6, 'RHK advance must stop strictly behind crosswalkStartS - 0.35');
  assert.ok(motoOut.maxLateralOffsetM <= 1.03 + 1e-6, 'Moto lateral filter must stay inside carriageway');

  evaluateMotoRhkAndSublane(motoOut, { isStoppedAtRed: false, leftGapM: 0.9, rightGapM: 0.8 });
  assert.equal(motoOut.canFilter, false, 'Moto must not filter through gaps < 1.05 m');

  // Brain 3: TJ BRT anti-bunching slows & holds trailing bus
  const busOut = {};
  evaluateBuswayAntiBunching(busOut, { sameBusAheadDist: BUS_BUNCH_THRESHOLD_M + 20, baseDwellS: 6, isAtBusStop: true });
  assert.equal(busOut.bunching, false);
  assert.equal(busOut.speedMul, 1.0);
  evaluateBuswayAntiBunching(busOut, { sameBusAheadDist: 20, baseDwellS: 6, isAtBusStop: true });
  assert.equal(busOut.bunching, true);
  assert.ok(busOut.speedMul < 0.85);
  assert.ok(busOut.targetDwellS > 6 && busOut.targetDwellS <= 14.0);
});

test('camera motion cannot select an incident victim or a shelter, nor can a recycled car inherit an incident', () => {
  function run(x, z) {
    const VEH = [0, 1].map(uid => ({
      uid, type: 'car', lane: 0, s: 20, v: 8, _vehIdx: uid,
      e: makeEdge(uid, 0, uid * 100, 150, uid * 100),
    }));
    const director = createWorldEventDirector({ ctx: { VEH, CAM: { cur: { x, z } } } });
    registerTrafficIncidentHandlers(director);
    const incident = director.triggerEvent('mogok_push');
    const shelter = director.triggerEvent('rain_underpass_shelter');
    const car = incident.data.vehRef;
    car.uid = 999;
    car._worldEvent = { eventId: 99 };
    car.v = 7;
    director.step(0.1);
    assert.equal(incident.state, EVENT_CLEARED);
    assert.equal(car._worldEvent.eventId, 99);
    assert.equal(car.v, 7);
    return [incident.data.vehUid, shelter.data.shelterName];
  }
  assert.deepEqual(run(345, -760), run(-492, 340));
});

test('automatic incidents require reachable helpers or actual overspeed on a tight curve', () => {
  const veh = { uid: 11, type: 'car', lane: 0, s: 20, v: 7, _vehIdx: 0, e: makeEdge(0, 0, 0, 100, 0) };
  const spatialHash = createPedestrianSpatialHash();
  const navWorld = { isInCertifiedRegion: () => true, isSegmentWalkable: () => false };
  const director = createWorldEventDirector({ ctx: { VEH: [veh], humanSim: { spatialHash }, navWorld } });
  registerTrafficIncidentHandlers(director);
  assert.equal(director.triggerEvent('mogok_push'), null);
  spatialHash.rebuild([{ active: true, st: 'walk_surface', x: 12, z: 0 }]);
  assert.equal(director.triggerEvent('mogok_push'), null);
  navWorld.isSegmentWalkable = () => true;
  assert.ok(director.triggerEvent('mogok_push'));
  director.clearAll();
  veh.v = 7;
  assert.equal(director.triggerEvent('speed_rollover'), null);
  veh._nxCurveV = 7;
  assert.equal(director.triggerEvent('speed_rollover'), null);
  veh.v = 8;
  assert.ok(director.triggerEvent('speed_rollover'));
  director.clearAll();
});

test('3. Phase 3 WorldEventDirector + real Layer 0/1 obstacle revert + mogok_push + smooth rollover recovery', () => {
  // Use REAL WorldSimRegistry + WorldSpatialIndex + NavField (no mock!) to guarantee zero ghost obstacle leaks
  const reg = createWorldSimRegistry();
  const navCtx = {
    ROADS: [{ id: 'r_evt', hw: 6, bus: false, tp: 'primary', pts: [[-100, -760], [200, -760]] }],
    BLD: [],
    GREEN: [{ t: 'park', p: [[-120, -900], [220, -900], [220, -780], [-120, -780]] }],
    DX: { bar: { d: [] } },
    WORLD_ANCHORS: { crosswalks: [], halteDecks: [], halteEvents: { gates: [], doors: [] }, seats: [], parkedVehicles: [] },
    CFG: { mobileLite: false },
    worldSimRegistry: reg,
  };
  const navWorld = createNavWorldTiles(navCtx, { maxTiles: 16 });
  const spatial = createWorldSpatialIndex({ worldSimRegistry: reg, navWorld });
  assert.equal(navWorld.sample(50, -840, 0.24).walkable, true, 'tile must start walkable');

  const mockEdge = makeEdge(20, 30, -840, 110, -840, { cls: 'primary', isArtery: true });
  const veh = { uid: 77, type: 'car', e: mockEdge, lane: 0, s: 20, v: 9.0, laneSlide: 0, brake: 0, rol: 0, pit: 0, _vehIdx: 0 };
  const ctx = {
    VEH: [veh],
    CAM: { cur: { x: 50, z: -840 } },
    ENV: { anyRain: 0.6 },
    worldSimRegistry: reg,
  };
  const director = createWorldEventDirector({ ctx, autoRollIntervalS: 999 });
  registerTrafficIncidentHandlers(director);

  const ev = director.triggerEvent('mogok_push', { veh, force: true });
  assert.ok(ev);
  assert.equal(ev.state, EVENT_ACTIVE);
  assert.equal(reg.solidObstacles.length, 1, 'mogok_push must register real Layer 0 solid obstacle');
  assert.equal(navWorld.sample(50, -840, 0.24).surf, SURF_SOLID, 'real NavField must rebake incident obstacle');
  assert.equal(veh._worldEvent.hazardOn, true);

  const affs = director.getActiveEventAffordances(ev.x, ev.z, 30);
  assert.equal(affs.length, 1);
  assert.equal(affs[0].kind, AFF_HELP_PUSH_CAR);
  ctx.worldEvents = director;
  const spatialHash = createPedestrianSpatialHash();
  const hook = createEventParticipationHook({ ctx, navWorld, spatialHash });
  const helpers = [101, 102].map((id, i) => ({
    id, st: 'walk_surface', active: true, x: 45, y: 0.24, z: -840 + (i ? 0.4 : -0.4),
  }));
  spatialHash.rebuild(helpers);
  for (const h of helpers) assert.equal(hook.evaluatePedEventStep(h, 0.1), true);
  assert.equal(affs[0].onClaim(103, { id: 103 }), false, 'mogok_push helper cap must stay at 2 citizens');
  for (let i = 0; i < 160; i++) director.step(0.25);
  assert.equal(ev.state, EVENT_ACTIVE, 'elapsed time alone cannot remove the obstruction');
  assert.equal(reg.solidObstacles.length, 1);
  assert.equal(veh.s, 20);
  assert.equal(veh.laneSlide, 0, 'reserving a position is not contact');
  assert.equal(veh._worldEvent.helpers, 0);

  // Step until citizens physically push the stalled car to the shoulder and event clears
  let peak = 0;
  for (let i = 0; i < 60; i++) {
    for (const h of helpers) {
      hook.evaluatePedEventStep(h, 0.1);
      assert.ok(navWorld.sample(h.x, h.z, h.y).walkable);
    }
    assert.ok(Math.hypot(helpers[0].x - helpers[1].x, helpers[0].z - helpers[1].z) >= 0.56);
    const before = veh.laneSlide;
    director.step(0.1);
    if (veh.laneSlide !== before) {
      assert.ok(veh._worldEvent.helpers > 0);
      assert.ok(Math.abs(ev.z - (-840 - veh.laneSlide)) < 1e-6);
    }
    peak = Math.max(peak, veh._worldEvent.helpers);
  }
  assert.equal(peak, 2);
  assert.equal(veh.v, 0);
  assert.ok(veh.laneSlide >= MOGOK_SHOULDER_SLIDE_M - 0.05, `stalled car must slide to shoulder (got ${veh.laneSlide})`);
  assert.equal(ev.state, EVENT_RESOLVING);
  for (let i = 0; i < 70; i++) director.step(0.1);
  assert.equal(ev.state, EVENT_CLEARED);
  assert.equal(reg.solidObstacles.length, 0, 'resolved mogok_push must remove real Layer 0 obstacle (zero ghost leak)');
  assert.equal(navWorld.sample(50, -840, 0.24).walkable, true, 'NavField must rebake back to walkable after cleanup');
  assert.equal(veh._worldEvent, null);

  // Wet-curve rollover settles roll physically, enters smooth RESOLVING recovery (no instant snap), & clears obstacle
  const evR = director.triggerEvent('speed_rollover', { veh, force: true, durationS: 4.0 });
  assert.ok(evR);
  assert.equal(reg.solidObstacles.length, 1);
  for (let i = 0; i < 20; i++) director.step(0.1); // t=2.0s active
  const peakRoll = Math.abs(veh._rollover.roll);
  assert.ok(peakRoll > 0.9, 'rollover must rotate chassis toward side rest');
  for (let i = 0; i < 15; i++) director.step(0.1); // t=3.5s resolving (smooth righting)
  assert.equal(evR.state, EVENT_RESOLVING);
  assert.equal(evR.data.responderPhase, 'clearing');
  assert.ok(Math.abs(veh._rollover.roll) < peakRoll * 0.65, 'RESOLVING must smoothly right chassis toward 0 instead of snapping');
  for (let i = 0; i < 10; i++) director.step(0.1); // t=4.5s cleared
  assert.equal(evR.state, EVENT_CLEARED);
  assert.equal(reg.solidObstacles.length, 0, 'resolved rollover must clear Layer 0 obstacle');
  assert.equal(veh._rollover, null);
  assert.equal(veh.rol, 0);
  spatial.dispose();
});

test('4. Phase 4 & 5 Architectural GBK Roof Rig (16 mounted heads, multi-color choreography) & ATCS APILL Sync', () => {
  assert.equal(isCourtActiveWindow(7.5, 0.1), true);
  assert.equal(isCourtActiveWindow(12.5, 0.0), false);
  assert.equal(isCourtActiveWindow(18.0, 0.5), false, 'rain >= 0.35 suppresses outdoor courts');
  assert.ok(OUTDOOR_SPORTS_COURTS.length >= 6);
  assert.ok(Math.abs(SUGBK_CENTER.x - (-2757.55)) < 0.5);
  assert.ok(Math.abs(SUGBK_CENTER.z - 3865.07) < 0.5);

  const ctx = { state: { simT: 2.0 }, ENV: { hour: 20.5, anyRain: 0 }, scene: new THREE.Scene(), resources: createResourceRegistry() };
  const director = createWorldEventDirector({ ctx, autoRollIntervalS: 999 });
  const venueApi = registerVenueLifeHandlers(director, ctx);

  // Reset to Gambir-only default first
  setCertifiedRegionActive('all', false);
  setCertifiedRegionActive('gambir_core', true);
  assert.equal(isPointInCertifiedRegion(200, -760), true);
  assert.equal(isPointInCertifiedRegion(SUGBK_CENTER.x, SUGBK_CENTER.z), false);

  // Triggering GBK concert mounts 16 roof-bolted fixtures on exact Temu Gelang yRoofTop(th) & animates choreography
  const ev = director.triggerEvent('gbk_concert', { force: true, durationS: 20 });
  assert.ok(ev);
  assert.equal(ctx.state._gbkEventSurge.active, true);
  assert.equal(ctx.state._gbkEventSurge.mode, 'gbk_concert');
  assert.equal(isPointInCertifiedRegion(SUGBK_CENTER.x, SUGBK_CENTER.z), true);
  assert.ok(INTER_REGIONAL_PORTALS.some((p) => p.fromRegion === 'thamrin_hi' && p.targetRegion === 'senayan_scbd'));

  const rig = venueApi.getRig();
  assert.ok(rig && rig.group, 'GBK concert must create architectural stadium light rig');
  assert.equal(rig.mounts.length, 16, 'must mount 16 stadium roof fixtures (8 inner + 8 outer)');
  assert.equal(rig.group.visible, true);
  for (const m of rig.mounts) {
    const expY = sugbkRoofTopY(m.th);
    assert.ok(Math.abs(m.y - expY) <= 0.25, `fixture ${m.idx} must sit flush on Temu Gelang roof y=${expY.toFixed(2)} (got ${m.y.toFixed(2)})`);
    const du = (m.x - SUGBK_CENTER.x) * SUGBK_CENTER.ux + (m.z - SUGBK_CENTER.z) * SUGBK_CENTER.uz;
    const dv = -(m.x - SUGBK_CENTER.x) * SUGBK_CENTER.uz + (m.z - SUGBK_CENTER.z) * SUGBK_CENTER.ux;
    const rxE = m.isInner ? SUGBK_CENTER.innerRx : SUGBK_CENTER.outerRx;
    const rzE = m.isInner ? SUGBK_CENTER.innerRz : SUGBK_CENTER.outerRz;
    const ell = (du / rxE) ** 2 + (dv / rzE) ** 2;
    assert.ok(Math.abs(ell - 1.0) < 0.01, `fixture ${m.idx} must lie strictly on SUGBK roof ellipse (ell=${ell.toFixed(4)})`);
  }
  rig.beamMesh.geometry.computeBoundingBox();
  const bb = rig.beamMesh.geometry.boundingBox;
  assert.ok(bb.min.y >= -0.01 && bb.min.y <= 0.01 && bb.max.y >= 200, `beam frustum must start at lens aperture y=0 and reach >=200m for full Beer-Lambert sky fade (got y=${bb.min.y}..${bb.max.y})`);
  assert.equal(rig.beamMat.side, THREE.FrontSide, 'volumetric beam must use FrontSide to avoid double-drawn tube silhouette rims');
  assert.ok(rig.spillMesh && rig.spillMesh.count === 16, 'must include 16 grounded stadium roof-spill light halos');
  assert.ok(rig.beamMat.fragmentShader.includes('exp(-r2') && rig.beamMat.fragmentShader.includes('exp(-d'), 'beam shader must use Gaussian radial + Beer-Lambert longitudinal extinction');
  const bm = new THREE.Matrix4();
  rig.beamMesh.getMatrixAt(0, bm);
  const m0 = rig.mounts[0];
  const pose0 = evaluateGbkChoreography(0, m0.isInner, m0.th, ctx.state.simT, true);
  const distToLens = Math.hypot(
    bm.elements[12] - (m0.x + pose0.dirX * 2.28),
    bm.elements[13] - (m0.y + pose0.dirY * 2.28),
    bm.elements[14] - (m0.z + pose0.dirZ * 2.28),
  );
  assert.ok(distToLens < 0.05, `beam origin must sit flush inside tilted lens barrel (err=${distToLens.toFixed(4)}m)`);

  // Verify real multi-color palette (>= 4 distinct hues across 16 heads), visible cue delta,
  // AND strict C2 continuous looping across all 4 cue boundaries (8s, 16s, 24s, 32s wrap — ZERO sudden resets!)
  const pA = evaluateGbkChoreography(0, true, 0, 2.0, true);
  const pB = evaluateGbkChoreography(0, true, 0, 12.0, true);
  const dotMove = pA.dirX * pB.dirX + pA.dirY * pB.dirY + pA.dirZ * pB.dirZ;
  assert.ok(dotMove < 0.99, `choreography must visibly animate beam direction between cues (dot=${dotMove.toFixed(4)})`);
  let maxAngStep = 0;
  let maxColStep = 0;
  for (let i = 0; i < 16; i++) {
    const isIn = i < 8;
    const th = (((i & 7) + (isIn ? 0 : 0.5)) / 8) * Math.PI * 2;
    let prev = evaluateGbkChoreography(i, isIn, th, 0, true);
    for (let step = 1; step <= 800; step++) {
      const cur = evaluateGbkChoreography(i, isIn, th, step * 0.05, true);
      const dot = Math.max(-1, Math.min(1, prev.dirX * cur.dirX + prev.dirY * cur.dirY + prev.dirZ * cur.dirZ));
      const ang = Math.acos(dot);
      if (ang > maxAngStep) maxAngStep = ang;
      const dc = Math.hypot(cur.r - prev.r, cur.g - prev.g, cur.b - prev.b);
      if (dc > maxColStep) maxColStep = dc;
      prev = cur;
    }
  }
  assert.ok(maxAngStep < 0.07, `choreography must loop seamlessly without sudden cue snaps (maxAngStep=${maxAngStep.toFixed(4)} rad/50ms)`);
  assert.ok(maxColStep < 0.04, `choreography color cycle must blend seamlessly (maxColStep=${maxColStep.toFixed(4)}/50ms)`);
  const hues = new Set();
  for (let i = 0; i < 16; i++) {
    const p = evaluateGbkChoreography(i, i < 8, (i / 8) * Math.PI * 2, 2.0, true);
    hues.add(`${Math.round(p.r * 5)},${Math.round(p.g * 5)},${Math.round(p.b * 5)}`);
  }
  assert.ok(hues.size >= 4, `concert rig must display multi-color choreography (got ${hues.size} hues)`);

  // Verify ATCS coordinate-safe pedestrian signal query + demand recording on real UnifiedJunctionController
  const jMock = {
    id: 0, x: -490, z: 300, boxRadius: 18, control: 'signalized', blackout: false,
    phaseIdx: 0, subState: 'G', phaseElapsed: 2, curGreenTarget: 16, phaseVersion: 1,
    atcsCorridor: 'thamrin_sudirman', dischargeCount: 0,
    arms: [{ armIdx: 0, stopX: -490, stopZ: 290, isToll: false, apillBound: true, demotedUnbound: false }],
    crosswalks: [{ xw: { mid: [-490, 292] }, armIdx: 0, dist: 8 }],
    plan: {
      totalCycle: 40,
      phases: [
        { id: 0, kind: 'protected_right', protectedArms: [0], protectedRightOnly: true, pedSafe: false, pedSafeArms: [], minGreen: 5, baseGreen: 8, maxGreen: 13, yellowSec: 3, allRedSec: 2 },
        { id: 1, kind: 'axis', protectedArms: [1], pedSafe: true, pedSafeArms: [0], minGreen: 6, baseGreen: 16, maxGreen: 26, yellowSec: 3, allRedSec: 2 },
      ],
    },
  };
  const jc = new UnifiedJunctionController({ junctions: [jMock], signalizedJunctions: [jMock], unsignalizedJunctions: [], audit: {} });
  assert.equal(jc.getMovementSignal(0, 0, TURN_RIGHT), 'G', 'protected_right phase gives G to right turns');
  assert.equal(jc.getMovementSignal(0, 0, TURN_STRAIGHT), 'r', 'protected_right phase holds straight traffic red');
  const pedQ = jc.queryPedestrianSignalAt(-490, 293, 16);
  assert.equal(pedQ.found, true);
  assert.equal(pedQ.signal, 'r');
  assert.equal(jc.recordPedestrianDemandAt(-490, 293, 2), true);
  assert.equal(jMock.armPedDemand[0], 2);
  const jcAudit = jc.getAuditSnapshot();
  assert.equal(jcAudit.atcsCoordinatedJunctions, 1);
  assert.equal(jcAudit.protectedRightPhases, 1);

  for (let i = 0; i < 210; i++) director.step(0.1);
  assert.equal(ctx.state._gbkEventSurge, null);
  assert.equal(rig.group.visible, false, 'stadium beams must hide once event clears');
  venueApi.dispose();

  // Restore default Gambir-only state for downstream tests
  setCertifiedRegionActive('all', false);
  setCertifiedRegionActive('gambir_core', true);
  assert.equal(CERTIFIED_REGIONS.filter((r) => r.active).length, 1);
});

test('5. Determinism (0 Math.random()), 0 patch() keys & strict line-count contracts', () => {
  const checked = [
    'src/sim/traffic/spawner/border-conservation.js',
    'src/sim/traffic/physics/three-brain-controller.js',
    'src/sim/events/world-event-director.js',
    'src/sim/events/traffic-incidents.js',
    'src/sim/events/venue-life-events.js',
    'src/sim/pedestrian/activities/event-participation.js',
    'scripts/compile-road-network.mjs',
  ];
  for (const rel of checked) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(/\bMath\.random\s*\(/.test(src), false, `${rel} must not call Math.random()`);
    assert.equal(/\bpatch\s*\(/.test(src), false, `${rel} must not introduce literal patch() shader keys`);
  }
  const pedIdx = fs.readFileSync(path.resolve('src/sim/pedestrian/index.js'), 'utf8').split('\n').length;
  assert.ok(pedIdx <= 460, `pedestrian/index.js must be <= 460 lines (got ${pedIdx})`);
  const evHook = fs.readFileSync(path.resolve('src/sim/pedestrian/activities/event-participation.js'), 'utf8').split('\n').length;
  assert.ok(evHook <= 140, `event-participation.js must be <= 140 lines (got ${evHook})`);
  const tpl = fs.readFileSync(path.resolve('src/sim/trains-peds-life.js'), 'utf8').split('\n').length;
  assert.ok(tpl <= 520, `trains-peds-life.js must be <= 520 lines (got ${tpl})`);
});
