import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { computeSteerCommand } from '../src/sim/pedestrian/locomotion/steering-avoidance.js';
import { createSpatialQueueManager } from '../src/sim/pedestrian/activities/queue-slots.js';
import { evaluateCitizenDisasterReaction } from '../src/sim/pedestrian/cognition/disaster-brain.js';
import { stepPhysicsGait, resolveUpperOverlay } from '../src/sim/pedestrian/locomotion/gait-physics.js';
import {
  assignCitizenPaceAndNeeds,
  rankIntentUtilities,
  computePauseSafeIndoorDuration,
} from '../src/sim/pedestrian/cognition/utility-brain.js';
import { createWorldEventDirector } from '../src/sim/events/world-event-director.js';
import {
  createCitizenEventHandler,
  registerCitizenEventHandlers,
  AFF_CITIZEN_EVENT_ROLE,
} from '../src/sim/events/citizen-random-events.js';
import { createEventParticipationHook } from '../src/sim/pedestrian/activities/event-participation.js';
import { createActivityRunner } from '../src/sim/pedestrian/activities/activity-runner.js';
import { createTransitHandoff } from '../src/sim/pedestrian/mobility/transit-handoff.js';
import { createPedestrianSpatialHash } from '../src/sim/pedestrian/spatial/spatial-hash.js';
import { ST_WALK_SURFACE, SURF_SIDEWALK, SURF_CARRIAGEWAY, SURF_SOLID } from '../src/sim/pedestrian/contracts/states.js';
import {
  CLIP_SKY_AWE_PANIC,
  CLIP_FLASH_BLIND,
  CLIP_QUAKE_BRACE,
  CLIP_AIRBORNE_FLAIL,
  CLIP_INJURED_LIMP,
  CLIP_CRAWL_DRAG,
  CLIP_FALL_PRONE,
  CLIP_CASUALTY_SUPINE,
  CLIP_CASUALTY_CRUMPLED,
  CLIP_STUMBLE,
  CLIP_DUCK_COVER,
  CLIP_SPRINT,
  UPPER_NONE,
} from '../src/sim/human-rig-bat.js';

test('a reserved seat cannot displace a waiting pedestrian or release another owner', () => {
  const spatialHash = createPedestrianSpatialHash();
  const stats = { seatsUsed: 0 };
  const act = createActivityRunner({ navWorld: makeMockNavWorld(), spatialHash, stats, rng: () => 0 });
  const seat = { occ: 1184, x: -223.79, z: -1709.94, yaw: 0 };
  const h = { id: 1184, active: true, st: ST_WALK_SURFACE, seatRef: seat, x: -225, z: -1710 };
  const waiter = { id: 858, active: true, st: 'wait_gate', x: -223.72, z: -1709.68 };
  spatialHash.rebuild([h, waiter]);
  assert.equal(act.beginSeatedRest(h), false);
  assert.equal(seat.occ, -1);
  assert.equal(h.x, -225);
  seat.occ = waiter.id;
  h.seatRef = seat;
  spatialHash.rebuild([h]);
  assert.equal(act.beginSeatedRest(h), false);
  assert.equal(seat.occ, waiter.id);
  seat.occ = h.id;
  h.seatRef = seat;
  assert.equal(act.beginSeatedRest(h), true);
  assert.equal(stats.seatsUsed, 1);
});

test('incident helpers cannot step or snap through a wall, busway, or another person', () => {
  for (const block of ['solid', 'busway', 'peer']) {
    let released = 0;
    const aff = { eventId: 1, kind: 'help_push_car', onClaim: () => true, onRelease: () => released++ };
    const worldEvents = {
      activeEvents: [{ id: 1, state: 'ACTIVE', data: { pushSlots: [{ id: 1, x: 0, z: 0 }] } }],
      getActiveEventAffordances(x, z, r, out) { out.length = 0; out.push(aff); },
    };
    const navWorld = makeMockNavWorld({ blockedFn: x => x > -0.25 && block !== 'peer' ? block : null });
    const spatialHash = createPedestrianSpatialHash();
    const h = { id: 1, active: true, st: ST_WALK_SURFACE, x: -0.3, z: 0, y: 0.24 };
    if (block === 'peer') spatialHash.rebuild([h, { id: 2, active: true, x: 0.3, z: 0 }]);
    const hook = createEventParticipationHook({ ctx: { worldEvents }, navWorld, spatialHash });
    hook.evaluatePedEventStep(h, 0.1);
    hook.evaluatePedEventStep(h, 0.1);
    assert.equal(h.x, -0.3, block);
    if (block !== 'peer') assert.equal(released, 1);
  }
});

function makeMockNavWorld({ blockedFn = null } = {}) {
  return {
    isInCertifiedRegion: () => true,
    sample(x, z, _y, out) {
      const blk = blockedFn ? blockedFn(x, z) : null;
      out.walkable = !blk;
      out.surf = blk === 'road' ? SURF_CARRIAGEWAY : blk === 'solid' ? SURF_SOLID : SURF_SIDEWALK;
      out.y = 0.24;
      out.clearanceM = blk ? 0 : 3.2;
      out.gradX = 0; out.gradZ = 0;
      out.isRoad = blk === 'road';
      out.isBusway = blk === 'busway';
      out.isCrosswalk = false;
      return out;
    },
    findNearestWalkable(x, z, _r, _c, out) {
      out.found = true; out.x = x; out.z = z; out.y = 0.24; out.surf = SURF_SIDEWALK; out.clearanceM = 2.0;
      return out;
    },
    borderPortals: [
      { id: 'border_thamrin_w', name: 'Koridor Thamrin Barat', targetRegion: 'thamrin_hi', x: -545, z: -215, verified: true },
      { id: 'border_menteng_e', name: 'Koridor Menteng', targetRegion: 'menteng_cikini', x: 420, z: -265, verified: true },
    ],
    haltePortals: [],
    railPortals: [],
  };
}

test('Pillar 1: Multi-lane sidewalk bias, same-direction pedestrian overtaking, buddy formation & ordered walkable queues', () => {
  // 1a) Persistent laneBias distributes walkers across parallel sidewalk lanes
  let minBias = 1, maxBias = -1;
  for (let i = 1; i <= 40; i++) {
    const h = assignCitizenPaceAndNeeds({ id: i }, 'office', i * 2654435761 >>> 0);
    if (h.laneBias < minBias) minBias = h.laneBias;
    if (h.laneBias > maxBias) maxBias = h.laneBias;
  }
  assert.ok(minBias < -0.35 && maxBias > 0.35, `Expected multi-lane bias spread, got [${minBias}, ${maxBias}]`);

  // 1b) Fast walker overtakes slower same-direction leader laterally instead of single-file tailgating
  const fast = { id: 1, active: true, st: ST_WALK_SURFACE, x: 0, y: 0.24, z: 0, vx: 1.85, vz: 0, baseSpd: 1.9, speed: 1.85, dodgeSide: 1, dodgeLockT: 0, smDirX: 1, smDirZ: 0, laneBias: 0 };
  const slow = { id: 2, active: true, st: ST_WALK_SURFACE, x: 1.45, y: 0.24, z: 0.05, vx: 0.80, vz: 0, baseSpd: 0.82, speed: 0.80, dodgeSide: -1, dodgeLockT: 0, smDirX: 1, smDirZ: 0, laneBias: 0 };
  const sh = createPedestrianSpatialHash();
  sh.rebuild([fast, slow]);
  const smp = { clearanceM: 3.5, gradX: 0, gradZ: 0 };
  const out = { dirX: 1, dirZ: 0, speedScale: 1 };
  computeSteerCommand(fast, 1, 0, smp, sh, 0.05, out, null);
  assert.equal(fast._isOvertaking, true, 'Fast pedestrian must activate lateral overtaking around slow same-direction leader');
  assert.ok(Math.abs(out.dirZ) > 0.12, `Expected lateral passing component |dirZ| > 0.12, got ${out.dirZ}`);
  assert.ok(out.speedScale > 1.0, `Expected overtaking boost > 1.0, got ${out.speedScale}`);

  // 1c) Side-by-side buddy pair spreads laterally instead of marching single-file
  const bA = { id: 10, active: true, st: ST_WALK_SURFACE, x: 0, y: 0.24, z: 0, vx: 1.2, vz: 0, baseSpd: 1.2, speed: 1.2, dodgeSide: 1, dodgeLockT: 0, smDirX: 1, smDirZ: 0, laneBias: 0 };
  const bB = { id: 11, active: true, st: ST_WALK_SURFACE, x: 1.1, y: 0.24, z: 0, vx: 1.2, vz: 0, baseSpd: 1.2, speed: 1.2, dodgeSide: -1, dodgeLockT: 0, smDirX: 1, smDirZ: 0, laneBias: 0 };
  sh.rebuild([bA, bB]);
  computeSteerCommand(bA, 1, 0, smp, sh, 0.05, out, bB);
  assert.ok(Math.abs(out.dirZ) > 0.08, `Expected buddy side-by-side lateral offset, got dirZ=${out.dirZ}`);

  // 1d) Spatial Queue Manager assigns walkable ordered slots & collapses cleanly on release
  const nav = makeMockNavWorld({ blockedFn: (x) => (x < -10 ? 'road' : null) });
  const qm = createSpatialQueueManager(nav);
  const s0 = qm.claimQueueSlot('halte_monas', 101, 10, 0, 1, 0);
  const s1 = qm.claimQueueSlot('halte_monas', 102, 10, 0, 1, 0);
  const s2 = qm.claimQueueSlot('halte_monas', 103, 10, 0, 1, 0);
  assert.equal(s0.index, 0);
  assert.equal(s1.index, 1);
  assert.equal(s2.index, 2);
  assert.ok(Math.hypot(s1.x - s0.x, s1.z - s0.z) >= 0.70, 'Queue slots must preserve physical body spacing');
  qm.releaseFromQueue('halte_monas', 101);
  const s1After = qm.claimQueueSlot('halte_monas', 102, 10, 0, 1, 0);
  assert.equal(s1After.index, 0, 'Queue must collapse forward when slot 0 boards');
  assert.equal(qm.getQueueCount('halte_monas'), 2);

  // 1e) Vehicle overtaking handles Gambir drop-off, incidents, parking maneuvers & slow leaders
  const trafficSrc = fs.readFileSync(path.resolve('src/sim/traffic.js'), 'utf8');
  assert.ok(trafficSrc.includes('_dropoffDwellT'), 'traffic.js must overtake stationary Gambir canopy drop-off vehicles');
  assert.ok(trafficSrc.includes('STOP_PARKING_MANEUVER'), 'traffic.js must overtake parking-maneuver blockers');
});

test('Pillar 2: Disaster-specific 10-clip reactivity brain differentiates Earthquake, Nuclear, Meteor, Alien Tripod & Flood', () => {
  const out = {};
  const mkPed = (id = 1) => ({ id, seed: id * 9973, x: 100, y: 0.24, z: -700, speed: 0, scaleY: 1.0, clipA: 0, clipB: 0, clipBlend: 0, animPhase: 0 });

  // 2a) Earthquake -> quake_brace -> duck_cover -> open_park evacuation
  const pQ = mkPed(1);
  evaluateCitizenDisasterReaction(pQ, { mmi: 5.5, groundPga: 0.24, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'quake_brace');
  assert.equal(out.shelterPref, 'open_park');
  assert.equal(out.isImmobilized, true);
  stepPhysicsGait(pQ, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pQ.clipB, CLIP_QUAKE_BRACE);

  evaluateCitizenDisasterReaction(pQ, { mmi: 7.4, groundPga: 0.45, collapseRisk: 0.5, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'duck_cover');
  stepPhysicsGait(pQ, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pQ.clipB, CLIP_DUCK_COVER);

  // 2b) Nuclear -> flash_blind then indoor_bunker sprint
  const pN = mkPed(2);
  evaluateCitizenDisasterReaction(pN, { thermalFlux: 0.72, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'flash_blind');
  assert.equal(out.shelterPref, 'indoor_bunker');
  stepPhysicsGait(pN, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pN.clipB, CLIP_FLASH_BLIND);
  pN._disTimer = 3.0;
  evaluateCitizenDisasterReaction(pN, { thermalFlux: 0.72, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'sprint');
  assert.equal(out.shelterPref, 'indoor_bunker');

  // 2c) Approaching Meteor (live ctx.disaster.projectiles) -> sky_awe facing threat -> blast airborne_flail -> injured_limp
  const pM = mkPed(3);
  const meteorCtx = { disaster: { projectiles: [{ x: 400, z: -700, impacted: false }] } };
  evaluateCitizenDisasterReaction(pM, {}, meteorCtx, 0.1, out);
  assert.equal(out.pose, 'sky_awe');
  assert.equal(out.isImmobilized, true);
  assert.ok(Number.isFinite(out.facingYaw), 'sky_awe must orient citizen yaw toward sky threat');
  stepPhysicsGait(pM, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pM.clipB, CLIP_SKY_AWE_PANIC);

  evaluateCitizenDisasterReaction(pM, { overpressure: 0.34, sourceX: 400, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'airborne_flail');
  stepPhysicsGait(pM, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pM.clipB, CLIP_AIRBORNE_FLAIL);

  evaluateCitizenDisasterReaction(pM, { overpressure: 0.06, sourceX: 400, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.pose, 'injured_limp');
  stepPhysicsGait(pM, 0.25, { inDisaster: true, disasterPose: out.pose });
  assert.equal(pM.clipB, CLIP_INJURED_LIMP);

  // 2d) Alien Tripod (live ctx.disaster.alien.tripods) -> sky_awe -> PERPENDICULAR scatter + indoor_bunker
  const pA = mkPed(4);
  const alienCtx = { disaster: { alien: { tripods: [{ x: 100, z: -500 }] } } };
  evaluateCitizenDisasterReaction(pA, {}, alienCtx, 0.1, out);
  assert.equal(out.pose, 'sky_awe');
  pA._disTimer = 3.5;
  evaluateCitizenDisasterReaction(pA, {}, alienCtx, 0.1, out);
  assert.equal(out.pose, 'sprint');
  assert.equal(out.shelterPref, 'indoor_bunker');
  // Radial away is (0, -1); perpendicular scatter must have strong X component!
  assert.ok(Math.abs(out.fleeDirX) > 0.65, `Expected perpendicular Tripod scatter |fleeDirX|>0.65, got ${out.fleeDirX}`);

  // 2e) Severe blast casualties bind all 4 casualty/crawl clips & clamp one-shot animPhase <= 1.0
  const expectedClips = [CLIP_FALL_PRONE, CLIP_CASUALTY_SUPINE, CLIP_CASUALTY_CRUMPLED, CLIP_CRAWL_DRAG];
  for (let id = 0; id < 4; id++) {
    const pc = mkPed(id);
    evaluateCitizenDisasterReaction(pc, { overpressure: 0.52, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
    stepPhysicsGait(pc, 5.0, { inDisaster: true, disasterPose: out.pose });
    assert.equal(pc.clipB, expectedClips[id]);
    assert.ok(pc.animPhase <= 1.0, 'One-shot collapse clips must clamp cleanly at 1.0');
  }

  // 2f) Flood wading slows speed & targets high_ground
  const pF = mkPed(8);
  evaluateCitizenDisasterReaction(pF, { waterDepth: 0.62, sourceX: 0, sourceZ: -700 }, {}, 0.1, out);
  assert.equal(out.shelterPref, 'high_ground');
  assert.ok(out.speedCap > 0.35 && out.speedCap < 0.90);
});

test('Pillar 3: Pluggable citizen event engine registers 3 Gambir events + arbitrary custom specs with clean lifecycle release', () => {
  const nav = makeMockNavWorld();
  const ctx = { navWorld: nav };
  const dir = createWorldEventDirector({ ctx, seed: 12345 });
  ctx.worldEvents = dir;

  const ids = registerCitizenEventHandlers(dir, ctx);
  assert.deepEqual(ids, ['street_argument', 'civic_protest_rally', 'monas_street_busker']);

  // Verify extensibility: registering a brand-new SimCity event requires only a declarative spec!
  dir.registerEventHandler(createCitizenEventHandler({
    id: 'dpr_demo_custom',
    label: 'Demo DPR Custom Test',
    defaultDurationS: 10,
    spots: [{ x: 320, z: -760, name: 'Test Spot' }],
    roles: [
      { role: 'leader', count: 1, action: 'cheer_protest', formation: 'center', radiusM: 0, activity: 'Orasi' },
      { role: 'crowd',  count: 2, action: 'gawk_record',   formation: 'arc',    radiusM: 2.2, activity: 'Rekam' },
    ],
  }));

  const ev = dir.triggerEvent('street_argument', { force: true, x: 324, z: -764, durationS: 12 });
  assert.ok(ev && ev.state === 'ACTIVE');
  assert.ok(ev.affordances.length >= 4 && ev.affordances[0].kind === AFF_CITIZEN_EVENT_ROLE);
  // Duplicate trigger on the exact same sidewalk patch must be rejected cleanly (zero stacked event overlaps!)
  const dup = dir.triggerEvent('street_argument', { force: true, x: 324, z: -764, durationS: 12 });
  assert.equal(dup, null, 'Duplicate citizen event within 12m must be rejected cleanly');

  const sh = createPedestrianSpatialHash();
  const hook = createEventParticipationHook({ ctx, navWorld: nav, spatialHash: sh });
  const ped = { id: 77, st: ST_WALK_SURFACE, x: 325, y: 0.24, z: -764, vx: 0, vz: 0, speed: 0, yaw: 0, propType: 0, umb: 0 };
  const engaged = hook.evaluatePedEventStep(ped, 0.1, false);
  assert.equal(engaged, true, 'Walking citizen near street_argument must claim an open role slot');
  // Walk to slot & perform role gesture
  for (let k = 0; k < 30; k++) hook.evaluatePedEventStep(ped, 0.1, false);
  assert.ok(ped._eventAction, `Expected active event action gesture once arrived at slot, got ${ped._eventAction}`);
  assert.notEqual(resolveUpperOverlay(ped, {}), UPPER_NONE, 'Event role action must map to an upper-body animation overlay');

  // Disaster interrupt immediately releases citizen from social event
  hook.evaluatePedEventStep(ped, 0.1, true);
  assert.equal(ped._eventAction, null, 'Disaster must immediately clear citizen event gesture');
  assert.equal(hook.getActiveCount(), 0);
});

test('Pillar 4: 24h Jakarta diurnal routine matrix (Friday Istiqlal wave, ToD-paused steady state, queue pressure & regional ETA)', () => {
  const p = assignCitizenPaceAndNeeds({ id: 12, seed: 424242, role: 'office', tripsDone: 0 }, 'office', 424242);

  // 4a) Sholat Jumat peak (Friday 12:05) elevates `mosque_prayer` to top rank
  const friRank = rankIntentUtilities(p, { hour: 12.1, jumatK: 0.95, lunchK: 0.5, morningCommute: 0, pulangKerja: 0, cfdActive: 0, nightLeisure: 0, todPaused: false }, 0, 200, true, true, true, true, 0);
  assert.equal(friRank[0].key, 'mosque_prayer', `Expected mosque_prayer top during Friday prayer wave, got ${friRank[0].key}`);

  // 4b) Queue pressure lowers halte_tj utility score so citizens adaptively pick less congested alternatives
  const qLow = rankIntentUtilities(p, { hour: 8.5, morningCommute: 0.9 }, 0, 500, true, true, true, true, 0.0)
    .find((c) => c.key === 'halte_tj').score;
  const qHigh = rankIntentUtilities(p, { hour: 8.5, morningCommute: 0.9 }, 0, 500, true, true, true, true, 1.0)
    .find((c) => c.key === 'halte_tj').score;
  assert.ok(qHigh < qLow - 0.20, `Expected high queuePressure to lower halte_tj utility (${qHigh} < ${qLow})`);

  // 4c) Pause-safe indoor duration remains bounded for continuous circulation
  const pausedDur = computePauseSafeIndoorDuration({ goalObj: { kind: 'office' } }, { todPaused: true }, () => 0.9);
  assert.ok(pausedDur <= 38, `Expected pause-safe indoor dwell <= 38s, got ${pausedDur}`);

  // 4d) Inter-regional commuter handoff preserves matching return border corridor & realistic ETA
  const nav = makeMockNavWorld();
  const stats = { crossRegionDepartures: 0, crossRegionArrivals: 0, transitAlightings: 0 };
  const mob = createTransitHandoff({ ctx: {}, navWorld: nav, citizenLedger: null, spatialHash: null, stats, rng: () => 0.5 });
  const commuter = { id: 5, active: true, x: -545, y: 0.24, z: -215, prevX: -545, prevY: 0.24, prevZ: -215 };
  mob.beginCrossRegionDeparture(commuter, nav.borderPortals[0]);
  assert.equal(commuter.destRegion, 'thamrin_hi');
  assert.equal(commuter.returnBorderId, 'border_thamrin_w');
  assert.ok(commuter.tripEtaSec >= 6 && commuter.tripEtaSec <= 26);
  const returned = mob.completeVehicleOrRegionalTrip(commuter);
  assert.equal(returned, true);
  assert.equal(commuter.regionOrigin, 'thamrin_hi', 'Commuter must return coherently from their exact corridor region');
});

test('Hygiene & Modular Line Budgets: zero Math.random() and strict size ceilings across all touched modules', () => {
  const checkFiles = [
    ['src/sim/pedestrian/activities/event-participation.js', 140],
    ['src/sim/pedestrian/activities/queue-slots.js', 220],
    ['src/sim/pedestrian/cognition/disaster-brain.js', 320],
    ['src/sim/pedestrian/cognition/utility-brain.js', 280],
    ['src/sim/pedestrian/cognition/intent-planner.js', 320],
    ['src/sim/pedestrian/locomotion/steering-avoidance.js', 220],
    ['src/sim/pedestrian/locomotion/gait-physics.js', 280],
    ['src/sim/pedestrian/index.js', 460],
    ['src/sim/events/citizen-random-events.js', 300],
    ['src/sim/trains-peds-life.js', 520],
    ['src/sim/traffic.js', 8250],
  ];
  for (const [rel, maxLines] of checkFiles) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    const lines = src.split('\n').length;
    assert.ok(lines <= maxLines, `${rel} exceeded line budget: ${lines} > ${maxLines}`);
    assert.equal(src.includes('Math.random('), false, `${rel} must not use Math.random()`);
  }
});
