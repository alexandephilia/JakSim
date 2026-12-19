import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  stepCitizenDisasterPhysics,
  resetCitizenDisasterPhysics,
} from '../src/sim/pedestrian/locomotion/disaster-physics.js';
import { evaluateCitizenDisasterReaction } from '../src/sim/pedestrian/cognition/disaster-brain.js';
import {
  createHumanGeometry,
  PED_BAT_FRAG_COLOR_CHUNK,
  PED_BAT_FRAG_AO_CHUNK,
} from '../src/sim/human-rig-bat.js';
import { HEALTH_ALIVE, HEALTH_INJURED, HEALTH_CASUALTY } from '../src/sim/citizen-ledger.js';
import { SURF_SIDEWALK, SURF_SOLID } from '../src/sim/pedestrian/contracts/states.js';

function makeNav({ wallAt = null } = {}) {
  return {
    sample(x, z, _y, out) {
      const hitWall = wallAt ? wallAt(x, z) : false;
      out.walkable = !hitWall;
      out.surf = hitWall ? SURF_SOLID : SURF_SIDEWALK;
      out.y = 0.24;
      out.isRoad = false;
      out.isBusway = false;
      return out;
    },
  };
}

test('1. Nuclear Zone 0 disintegration: white-gold flash -> scale down -> DISINTEGRATED + ash VFX', () => {
  const vfxCalls = [];
  const ctx = {
    state: { simT: 1.0 },
    disaster: {
      ledger: { impacts: [{ nuclear: true }] },
      effects: { igniteFuel: (...args) => vfxCalls.push(args) },
    },
  };
  const stats = { disintegrated: 0 };
  const h = { id: 11, seed: 111, x: 0, y: 0.24, z: 0 };

  const m0 = stepCitizenDisasterPhysics(h, { thermalFlux: 1.65, overpressure: 1.3 }, ctx, makeNav(), 0.05, 0, stats);
  assert.equal(m0, 'disintegrating');
  assert.equal(h._charAmt, 1.0);
  assert.equal(h._ashAmt, 1.0);

  for (let i = 0; i < 12; i++) {
    ctx.state.simT += 0.05;
    stepCitizenDisasterPhysics(h, { thermalFlux: 1.65 }, ctx, makeNav(), 0.05, 0, stats);
  }
  assert.equal(h._disintegrated, true);
  assert.equal(h._disScale, 0);
  assert.equal(h.healthState, HEALTH_CASUALTY);
  assert.equal(stats.disintegrated, 1);
  assert.equal(vfxCalls.length, 1);
  assert.equal(vfxCalls[0][6], 'ash');

  resetCitizenDisasterPhysics(h);
  assert.equal(h._disintegrated, false);
  assert.equal(h._disScale, 1.0);
  assert.equal(h.healthState, HEALTH_ALIVE);

  // Calibrated realistic Nuclear thermalFlux (hazard-field caps at 1.20) must still trigger Zone-0 vaporization
  const hCal = { id: 12, seed: 112, x: 0, y: 0.24, z: 0 };
  assert.equal(stepCitizenDisasterPhysics(hCal, { thermalFlux: 0.95, overpressure: 0.65 }, ctx, makeNav(), 0.05, 0, stats), 'disintegrating');

  // Alien Rift overpressure must NOT hijack inward suction into outward ballistic launch
  const hRift = { id: 13, seed: 113, x: 5, y: 0.24, z: 0 };
  const mRift = stepCitizenDisasterPhysics(hRift, { eventId: 'rift:1', overpressure: 0.55, sourceX: 0, sourceZ: 0 }, { state: { simT: 1.5 } }, makeNav(), 0.05, 0, stats);
  assert.equal(Boolean(hRift._physActive), false, 'Alien Rift eventId must not trigger outward ballistic launch');
  assert.notEqual(mRift, 'ballistic');

  // Reset with navWorld must re-ground displaced/airborne citizen onto certified walkable surface
  const hDisp = { id: 14, seed: 114, x: 999, y: 12.5, z: -999, st: 'walk_surface', _physActive: true };
  const snapNav = {
    isInCertifiedRegion: (x, z) => x >= 200 && x <= 500 && z >= -900 && z <= -600,
    sample(x, z, _y, out) { out.walkable = false; out.surf = SURF_SOLID; out.y = 0.24; out.isRoad = false; out.isBusway = false; return out; },
    findNearestWalkable(_x, _z, _r, _c, out) { out.found = true; out.x = 335; out.z = -765; out.y = 0.24; return out; },
  };
  resetCitizenDisasterPhysics(hDisp, snapNav);
  assert.equal(hDisp.x, 335);
  assert.equal(hDisp.z, -765);
  assert.equal(hDisp.y, 0.24);
  assert.equal(hDisp._portalTransitionTick, true);
  assert.equal(hDisp._physActive, false);
});

test('2. Ballistic 3D blast launch, tumble spin, wall stop, bounce & lethal/non-lethal settlement', () => {
  const ctx = { state: { simT: 2.0 }, getGroundY: () => 0.24, disaster: { ledger: { impacts: [{ nuclear: true }] } } };
  const stats = { ballisticLaunches: 0 };
  const h = { id: 4, seed: 404, x: 12, y: 0.24, z: 0 };

  const m = stepCitizenDisasterPhysics(h, { eventId: 'n1', overpressure: 0.48, sourceX: 0, sourceZ: 0 }, ctx, makeNav(), 0.05, 0, stats);
  assert.equal(m, 'ballistic');
  assert.equal(stats.ballisticLaunches, 1);
  assert.ok(h._physVy > 3.0, 'Blast must impart upward ballistic velocity');
  assert.ok(h.x > 12.2, 'Blast must throw citizen radially outward');
  assert.ok(Math.abs(h.tumblePitch) > 0.2, 'Ballistic flight must rotate citizen in 3D pitch');

  let maxY = h.y;
  let maxPitch = Math.abs(h.tumblePitch);
  for (let i = 0; i < 80 && h._physActive; i++) {
    ctx.state.simT += 0.05;
    stepCitizenDisasterPhysics(h, { eventId: 'n1', overpressure: 0.02, sourceX: 0, sourceZ: 0 }, ctx, makeNav(), 0.05, 0, stats);
    if (h.y > maxY) maxY = h.y;
    if (Math.abs(h.tumblePitch) > maxPitch) maxPitch = Math.abs(h.tumblePitch);
  }
  assert.ok(maxY > 1.0, `Expected visible airborne arc > 1.0m, got ${maxY}`);
  assert.ok(maxPitch > 0.5, `Expected full 3D tumble > 0.5 rad, got ${maxPitch}`);
  assert.equal(h._physActive, false, 'Citizen must settle cleanly after bounce');
  assert.equal(h.y, 0.24, 'Settled citizen must rest cleanly on ground');
  assert.equal(h.healthState, HEALTH_CASUALTY);
});

test('3. Meteor fire ignition -> flickering fire shader band -> rain quench vs dry burnout casualty', () => {
  const ctx = { state: { simT: 3.0 }, disaster: { effects: { igniteFuel: () => {} } } };
  const stats = { burningIgnitions: 0 };

  const pRain = { id: 1, seed: 99, x: 0, y: 0.24, z: 0 };
  const mBurn = stepCitizenDisasterPhysics(pRain, { fireHeat: 0.55 }, ctx, makeNav(), 0.05, 0, stats);
  assert.equal(mBurn, 'burning');
  assert.ok(pRain._burningT > 0);
  assert.ok(pRain._charAmt >= 0.79 && pRain._charAmt <= 0.92, `Fire shader char band must be [0.79..0.92], got ${pRain._charAmt}`);
  assert.ok(pRain._ashAmt > 0.80 && pRain._ashAmt < 0.94, `Fire shader ash band must stay < 0.94 (distinct from nuke flash), got ${pRain._ashAmt}`);
  assert.equal(stats.burningIgnitions, 1);

  for (let i = 0; i < 80 && pRain._burningT > 0; i++) {
    ctx.state.simT += 0.1;
    stepCitizenDisasterPhysics(pRain, {}, ctx, makeNav(), 0.1, 0.9, stats);
  }
  assert.equal(pRain._burningT, 0);
  assert.equal(pRain.disasterPose, 'injured_limp', 'Heavy Jakarta rain must extinguish burning citizen into injured survivor');
  assert.equal(pRain.healthState, HEALTH_INJURED);

  const pDry = { id: 2, seed: 101, x: 0, y: 0.24, z: 0 };
  stepCitizenDisasterPhysics(pDry, { fireHeat: 0.55 }, ctx, makeNav(), 0.05, 0, stats);
  for (let i = 0; i < 200 && pDry._burningT > 0; i++) {
    ctx.state.simT += 0.1;
    stepCitizenDisasterPhysics(pDry, {}, ctx, makeNav(), 0.1, 0, stats);
  }
  assert.equal(pDry._burningT, 0);
  assert.equal(pDry.healthState, HEALTH_CASUALTY, 'Unextinguished fire burnout must collapse citizen as casualty');
});

test('4. Alien Rift _inVoidPull visibility, early EMERGENCE panic, indoor quake evac, train Rift pull & driver egress', () => {
  const ctx = { state: { simT: 4.0 } };
  const h = { id: 5, seed: 55, x: 10, y: 4.2, z: 10, _inVoidPull: true };
  assert.equal(stepCitizenDisasterPhysics(h, {}, ctx, makeNav(), 0.1, 0, {}), 'void_pull');
  assert.ok(Math.abs(h.tumblePitch) > 0.1 && Math.abs(h.tumbleRoll) > 0.1);
  assert.equal(h.disasterPose, 'airborne_flail');

  const pedIdxSrc = fs.readFileSync(path.resolve('src/sim/pedestrian/index.js'), 'utf8');
  assert.equal(pedIdxSrc.includes('h._inVoidPull) continue;'), false, 'pedestrian/index.js must NEVER skip _inVoidPull citizens before pushHuman()');
  assert.ok(pedIdxSrc.includes('forceEvac'), 'ST_INDOOR citizens must evacuate during earthquakes/hazards');
  assert.ok(pedIdxSrc.includes('resetDisasterStates'), 'pedestrian/index.js must expose resetDisasterStates()');

  const alienCtx = { disaster: { alien: { units: [{ rig: { state: { phase: 'EMERGENCE', emergeSite: { x: 100, z: 0 } } } }] } } };
  const pA = { id: 2, seed: 22, x: 0, y: 0.24, z: 0 };
  const out = {};
  evaluateCitizenDisasterReaction(pA, {}, alienCtx, 0.1, out);
  assert.equal(out.pose, 'sky_awe');
  pA._disTimer = 3.0;
  evaluateCitizenDisasterReaction(pA, {}, alienCtx, 0.1, out);
  assert.equal(out.pose, 'sprint');
  assert.equal(out.shelterPref, 'indoor_bunker');

  const mobSrc = fs.readFileSync(path.resolve('src/disaster/mobility.js'), 'utf8');
  assert.equal(mobSrc.includes("occ.st = 'walk';"), false, 'mobility.js onBuildingDamaged must use walk_surface instead of legacy walk');
  assert.ok(mobSrc.includes('pushDisasterEgress'), 'mobility.js must trigger driver egress on non-lethal vehicle wreck');

  const railSrc = fs.readFileSync(path.resolve('src/sim/rail/rail-engine.js'), 'utf8');
  assert.ok(railSrc.includes('k?.absorbed') && railSrc.includes('k?.pulled'), 'rail-engine.js must render pulled & hide absorbed Alien Rift train cars');

  const trafficSrc = fs.readFileSync(path.resolve('src/sim/traffic.js'), 'utf8');
  assert.ok(trafficSrc.includes('pushDisasterEgress'), 'traffic.js tripBridge must expose pushDisasterEgress');
});

test('5. Jalur A Sculpt v3 geometry budgets, facial/fabric/fire shaders & strict line/determinism contracts', () => {
  const geo = createHumanGeometry();
  const verts = geo.attributes.position.count;
  const tris = geo.index.count / 3;
  assert.ok(tris >= 600 && tris <= 1100, `Expected 600..1100 tris, got ${tris}`);
  assert.ok(verts < 825, `Expected verts < 825, got ${verts}`);
  assert.equal(geo.attributes.uv, undefined, 'uv attribute must remain omitted');

  // Verify 0 degenerate & 0 flipped CCW triangles
  const pos = geo.attributes.position.array;
  const nrm = geo.attributes.normal.array;
  const idx = geo.index.array;
  let degen = 0, flipped = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
    const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
    const cx = e1y * e2z - e1z * e2y;
    const cy = e1z * e2x - e1x * e2z;
    const cz = e1x * e2y - e1y * e2x;
    const area2 = Math.hypot(cx, cy, cz);
    if (area2 < 1e-8) { degen++; continue; }
    const nx = nrm[a] + nrm[b] + nrm[c];
    const ny = nrm[a + 1] + nrm[b + 1] + nrm[c + 1];
    const nz = nrm[a + 2] + nrm[b + 2] + nrm[c + 2];
    if (cx * nx + cy * ny + cz * nz < -1e-6) flipped++;
  }
  assert.equal(degen, 0);
  assert.equal(flipped, 0);

  // Verify shader upgrades (soft eyes/lips/brows, woven grain, live fire rim + nuclear flash, zero uTime)
  assert.ok(PED_BAT_FRAG_COLOR_CHUNK.includes('_eye') && PED_BAT_FRAG_COLOR_CHUNK.includes('_lip'));
  assert.ok(PED_BAT_FRAG_AO_CHUNK.includes('vec3(4.2, 3.6, 2.4)') && PED_BAT_FRAG_AO_CHUNK.includes('_fWave'));
  assert.equal(PED_BAT_FRAG_AO_CHUNK.includes('uTime'), false, 'PED_BAT_FRAG_AO_CHUNK must not depend on undeclared fragment uTime');

  // Verify hard line budgets & zero Math.random()
  const budgets = [
    ['src/sim/pedestrian/locomotion/disaster-physics.js', 280],
    ['src/sim/pedestrian/index.js', 460],
    ['src/sim/trains-peds-life.js', 520],
    ['src/sim/traffic.js', 8250],
  ];
  for (const [rel, maxL] of budgets) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    const lines = src.split('\n').length;
    assert.ok(lines <= maxL, `${rel} exceeded line budget: ${lines} > ${maxL}`);
    assert.equal(/\bMath\.random\s*\(/.test(src), false, `${rel} must not use Math.random()`);
  }

  // Verify 1,400-citizen Gambir density upgrade, 1,600 slot capacity & hotspot distribution
  const idxSrc = fs.readFileSync(path.resolve('src/sim/pedestrian/index.js'), 'utf8');
  const presSrc = fs.readFileSync(path.resolve('src/sim/pedestrian/rendering/presenter.js'), 'utf8');
  const lifeSrc = fs.readFileSync(path.resolve('src/sim/trains-peds-life.js'), 'utf8');
  const popSrc = fs.readFileSync(path.resolve('src/sim/pedestrian/lifecycle/population-manager.js'), 'utf8');
  assert.ok(idxSrc.includes('1400') && idxSrc.includes('Math.min(2000') && idxSrc.includes('isMacro'), 'index.js must default 1400 desktop + 5 Hz macro LOD');
  assert.ok(presSrc.includes('1600'), 'presenter.js maxPeds must support >= 1600 citizens');
  assert.ok(lifeSrc.includes('1600') && lifeSrc.includes('maxTiles: CFG.mobileLite ? 144 : 256'), 'trains-peds-life.js must support >= 1600 citizens & 256 nav tiles (zero Gambir LRU thrash)');
  assert.ok(popSrc.includes('GAMBIR_HOTSPOTS') && popSrc.split('\n').length <= 460, 'population-manager.js must include GAMBIR_HOTSPOTS within 460 lines');
});
