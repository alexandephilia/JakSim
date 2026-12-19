import test from 'node:test';
import assert from 'node:assert/strict';

import { createNavWorldTiles } from '../src/sim/nav-world-tiles.js';
import {
  createPedestrianSystem as createHumanSim,
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
  ST_WAIT_GATE,
  ST_SEATED,
  ST_BOARDING_TRANSIT,
  INTENT_EVACUATE,
} from '../src/sim/pedestrian/index.js';
import { createWorldContext } from '../src/sim/world-context.js';
import { createHazardField } from '../src/disaster/hazard-field.js';
import { stepPhysicsGait } from '../src/sim/pedestrian/locomotion/gait-physics.js';
import {
  CLIP_IDLE,
  CLIP_SPRINT,
  CLIP_DUCK_COVER,
  CLIP_QUAKE_BRACE,
  CLIP_CASUALTY_CRUMPLED,
  CLIP_SKY_AWE_PANIC,
} from '../src/sim/human-rig-bat.js';
import { WAIT_CROSSWALK_SIGNAL, WAIT_TRANSIT_ARRIVAL } from '../src/sim/citizen-ledger.js';

function makeGambirCtx(mockDisaster = null) {
  const roads = [
    { r: { id: 'w_mmb', c: 'primary', w: 12, y: 0 }, pl: { p: [[-520, -1400], [-520, -200]], L: 1200, at: (s) => [-520, -1400 + s, 0, 1] }, y0: 0.24 },
    { r: { id: 'w_bus1', c: 'busway', w: 3.8, y: 0 }, pl: { p: [[-511, -1400], [-511, -200]], L: 1200, at: (s) => [-511, -1400 + s, 0, 1] }, y0: 0.24 },
    { r: { id: 'w_mms', c: 'primary', w: 12, y: 0 }, pl: { p: [[-650, -340], [500, -340]], L: 1150, at: (s) => [-650 + s, -340, 1, 0] }, y0: 0.24 },
    { r: { id: 'w_mmt', c: 'primary', w: 10, y: 0 }, pl: { p: [[405, -1500], [405, -220]], L: 1280, at: (s) => [405, -1500 + s, 0, 1] }, y0: 0.24 },
  ];
  const crosswalks = [
    { p0: [-532, -360], p1: [-500, -360], w: 3.6, kind: 'patung-kuda-north' },
    { p0: [92, -352], p1: [92, -328], w: 3.6, kind: 'balaikota' },
  ];
  const modb = [
    { r: { id: 'w_bi_test' }, ring: [[-565, -420], [-538, -420], [-538, -370], [-565, -370]] },
    { r: { id: 'w_bk_test' }, ring: [[60, -295], [130, -295], [130, -245], [60, -245]] },
  ];
  const parkRing = [[-490, -1300], [360, -1300], [360, -465], [-490, -465]];
  const seats = [
    { x: -42, y: 0.25, z: -768, yaw: 0, kind: 'monas' },
    { x: -34, y: 0.25, z: -768, yaw: 0, kind: 'monas' },
    { x: 92, y: 0.24, z: -318, yaw: 1.57, kind: 'bench' },
  ];
  return {
    CFG: { mobileLite: false },
    CAM: { cur: { x: 450, z: -150 } }, // > 450 m away from Monas to exercise macro-LOD disaster responsiveness!
    ROADS: roads,
    MODB: modb,
    REC: {
      a: [{ id: 'w628537709', t: 'pk', n: 'Taman Monas', r: [parkRing] }],
      b: [],
      f: [],
      w: [],
    },
    pts2: (pts) => pts,
    WORLD_ANCHORS: {
      crosswalks,
      seats,
      halteDecks: [{ kind: 'obb', name: 'Halte Monas', cx: -508, cz: -815, tx: 0, tz: 1, hl: 14, hw: 2.2, y: 0.95 }],
      halteEvents: { gates: [{ x: -508, z: -830, name: 'Halte Monas' }], doors: [{ x: -510, z: -815 }] },
      parkedVehicles: [],
    },
    disaster: mockDisaster,
    state: { simT: 0 },
  };
}

function makeMockIntel() {
  return {
    items: [
      { id: 0, osmId: 'w_bk_test', name: 'Balai Kota DKI', kind: 'civic', x: 92, z: -270, outX: 0, outZ: -1, _accessPoints: [{ x: 92, z: -298, outX: 92, outZ: -315 }] },
      { id: 1, osmId: 'w_bi_test', name: 'Bank Indonesia', kind: 'office', x: -550, z: -395, outX: 1, outZ: 0, _accessPoints: [{ x: -537, z: -395, outX: -531, outZ: -395 }] },
    ],
    hasFreeCapacity: () => true,
  };
}

function createScenarioSim(kind, population = 1400) {
  const baseSim = {
    time: 0,
    ledger: { impacts: [], fires: [], craters: [], zones: [], debris: [], wrecks: [], entities: new Map(), trees: new Map(), props: new Map() },
    projectiles: [],
    gravityWells: [],
    quake: null,
    alien: null,
  };
  const hazardField = createHazardField(baseSim);
  baseSim.hazardField = hazardField;
  const ctx = makeGambirCtx(baseSim);
  const nav = createNavWorldTiles(ctx);
  const wCtx = createWorldContext({ hour: 10.5, dayMode: 'work' });
  const sim = createHumanSim(ctx, {
    navWorld: nav, wCtx, CITY_INTEL: makeMockIntel(),
    citizenLedger: null, localCrowdNav: null, presenter: null, PED_SPATIAL: null,
    population,
  });

  if (kind === 'quake') {
    baseSim.quake = {
      main: {
        shaking: { x: 0, z: -800, until: 40 },
        current: { x: 0, z: -800 },
        q: { seed: 1, kind: 'crustal', hypo: { x: 0, z: -800 }, target: { x: 0, z: -800 } },
      },
      // Simulate P-wave / strong shaking mix across Gambir (high MMI >= 7 near center)
      shakingAt: (x, z) => (Math.hypot(x, z + 800) < 220 ? 7.2 : 5.6),
      pgaAt: () => 0.34,
      blocked: () => false,
    };
  } else if (kind === 'meteor_flight') {
    baseSim.projectiles.push({ id: 1, x: 20, z: -820, impacted: false, done: false });
  } else if (kind === 'meteor_impact') {
    baseSim.ledger.impacts.push({ id: 2, nuclear: false, secondary: false, quake: false, x: 0, z: -800, time: 0, reach: 260, crater: 30 });
  } else if (kind === 'nuclear_postflash') {
    baseSim.time = 10;
    baseSim.ledger.impacts.push({ id: 3, nuclear: true, secondary: false, quake: false, x: 0, z: -800, time: 0, reach: 500, outer: 1200, lifetime: 180 });
  } else if (kind === 'alien_tripod') {
    baseSim.alien = {
      hasActive: () => true,
      units: [{ id: 1, rig: { state: { phase: 'EMERGENCE', emergeSite: { x: 50, z: -820 }, dead: false, done: false } } }],
      rifts: [],
    };
  } else if (kind === 'alien_rift') {
    baseSim.alien = {
      hasActive: () => true,
      units: [],
      rifts: [{ id: 9, x: -20, z: -790, active: true }],
    };
  }

  return { ctx, nav, wCtx, baseSim, hazardField, sim };
}

test('1. hazard-field.js detects active Alien units and gravity wells immediately', () => {
  const active = { value: false };
  const mockSim = {
    time: 0,
    ledger: { impacts: [], fires: [], craters: [], zones: [], debris: [], wrecks: [], entities: new Map(), trees: new Map(), props: new Map() },
    alien: { hasActive: () => active.value },
    gravityWells: [],
  };
  const hf = createHazardField(mockSim);
  assert.equal(hf.hasActiveHazards(), false);
  assert.equal(hf.citySeverity(), 0);

  active.value = true;
  assert.equal(hf.hasActiveHazards(), true);
  assert.ok(hf.citySeverity() >= 0.85);

  active.value = false;
  mockSim.gravityWells.push({ active: true, x: 0, z: -700, pullRadius: 120, strength: 0.7 });
  assert.equal(hf.hasActiveHazards(), true);
  assert.ok(hf.citySeverity() >= 0.85);
});

test('2. 1,400 citizens (incl. boot needsReplan & >450m macro camera) react immediately with zero starvation across all 4 disaster families', () => {
  for (const kind of ['quake', 'meteor_flight', 'meteor_impact', 'nuclear_postflash', 'alien_tripod', 'alien_rift']) {
    const { ctx, wCtx, baseSim, hazardField, sim } = createScenarioSim(kind, 1400);
    const startPos = sim.PEDS.map(p => [p.x, p.z]);
    const freezeStreak = new Int32Array(sim.PEDS.length);
    let maxSprintFreezeTicks = 0;

    // Step 5 ticks (0.5 s) -> assert immediate reaction (>= 95% outdoor citizens reacting & non-IDLE clip!)
    for (let tick = 0; tick < 5; tick++) {
      baseSim.time += 0.1;
      ctx.state.simT = baseSim.time;
      wCtx.update({ dt: 0.1, simTimeSec: baseSim.time, hazardField, disasterSeverity: hazardField.citySeverity(), activeDisasterCount: 1 });
      sim.stepPeds(0.1);
    }

    let outdoor5 = 0, reacted5 = 0, nonIdle5 = 0;
    for (const p of sim.PEDS) {
      if (p.st === ST_INDOOR || p.st === 'in_vehicle' || p._disintegrated) continue;
      outdoor5++;
      if (p.disasterPose && p.disasterPose !== 'none') reacted5++;
      if (p.clipB !== CLIP_IDLE || p.clipA !== CLIP_IDLE) nonIdle5++;
    }
    assert.ok(outdoor5 > 800, `${kind}: expected >800 outdoor citizens, got ${outdoor5}`);
    assert.ok(reacted5 / outdoor5 >= 0.95, `${kind}: expected >=95% reacted at 0.5s, got ${(reacted5 / outdoor5 * 100).toFixed(1)}% (${reacted5}/${outdoor5})`);
    assert.ok(nonIdle5 / outdoor5 >= 0.95, `${kind}: expected >=95% non-IDLE clip at 0.5s, got ${(nonIdle5 / outdoor5 * 100).toFixed(1)}%`);

    // Step to t = 6.5 s (60 more ticks) -> verify real displacement & zero mannequin freeze & zero ping-pong
    for (let tick = 5; tick < 65; tick++) {
      baseSim.time += 0.1;
      ctx.state.simT = baseSim.time;
      wCtx.update({ dt: 0.1, simTimeSec: baseSim.time, hazardField, disasterSeverity: hazardField.citySeverity(), activeDisasterCount: 1 });
      sim.stepPeds(0.1);
      for (let i = 0; i < sim.PEDS.length; i++) {
        const p = sim.PEDS[i];
        if (p.st === ST_WALK_SURFACE && p.clipB === CLIP_SPRINT && p.speed < 0.05) {
          freezeStreak[i]++;
          if (freezeStreak[i] > maxSprintFreezeTicks) maxSprintFreezeTicks = freezeStreak[i];
        } else {
          freezeStreak[i] = 0;
        }
      }
    }

    let mobile = 0, moved3m = 0, waitGateStuck = 0;
    for (let i = 0; i < sim.PEDS.length; i++) {
      const p = sim.PEDS[i];
      if (p.st === ST_INDOOR || p.st === 'in_vehicle' || p._disintegrated || p._disState === 'casualty') continue;
      if (p.st === ST_WAIT_GATE) waitGateStuck++;
      if (p.disasterPose === 'sprint' || p.disasterPose === 'stumble' || p.disasterPose === 'injured_limp') {
        mobile++;
        if (Math.hypot(p.x - startPos[i][0], p.z - startPos[i][1]) > 3.0) moved3m++;
      }
    }
    const audit = sim.getAudit();
    assert.equal(waitGateStuck, 0, `${kind}: citizens stuck in ST_WAIT_GATE during disaster: ${waitGateStuck}`);
    assert.ok(mobile > 400, `${kind}: expected >400 mobile fleeing citizens at 6.5s, got ${mobile}`);
    assert.ok(moved3m / mobile >= 0.85, `${kind}: expected >=85% mobile citizens moved >3m at 6.5s, got ${(moved3m / mobile * 100).toFixed(1)}% (${moved3m}/${mobile})`);
    assert.ok(maxSprintFreezeTicks <= 6, `${kind}: detected CLIP_SPRINT mannequin freeze for ${maxSprintFreezeTicks} ticks`);
    assert.equal(audit.outsideCertifiedRegion, 0, `${kind}: outsideCertifiedRegion=${audit.outsideCertifiedRegion}`);
    assert.equal(audit.buswayIntrusions, 0, `${kind}: buswayIntrusions=${audit.buswayIntrusions}`);
    assert.equal(audit.carriagewayIntrusions, 0, `${kind}: carriagewayIntrusions=${audit.carriagewayIntrusions}`);
    assert.equal(audit.solidClips, 0, `${kind}: solidClips=${audit.solidClips}`);
    assert.equal(audit.silentTeleports, 0, `${kind}: silentTeleports=${audit.silentTeleports}`);
  }
});

test('3. ST_SEATED, ST_WAIT_GATE (crosswalk & halte), ST_BOARDING_TRANSIT & ST_INDOOR all release cleanly on disaster and reset recovers to peacetime', () => {
  const { ctx, wCtx, baseSim, hazardField, sim } = createScenarioSim('quake', 120);
  const pSeat = sim.PEDS.find(p => p.st === ST_WALK_SURFACE);
  const pCross = sim.PEDS.find(p => p.st === ST_WALK_SURFACE && p !== pSeat);
  const pHalte = sim.PEDS.find(p => p.st === ST_WALK_SURFACE && p !== pSeat && p !== pCross);
  const pBoard = sim.PEDS.find(p => p.st === ST_WALK_SURFACE && p !== pSeat && p !== pCross && p !== pHalte);
  const pIn = sim.PEDS.find(p => p.st === ST_INDOOR);

  pSeat.st = ST_SEATED; pSeat.stT = 120;
  pCross.st = ST_WAIT_GATE; pCross.waitReasonCode = WAIT_CROSSWALK_SIGNAL; pCross.waitMaxT = 60;
  pHalte.st = ST_WAIT_GATE; pHalte.waitReasonCode = WAIT_TRANSIT_ARRIVAL; pHalte.waitMaxT = 60;
  pBoard.st = ST_BOARDING_TRANSIT; pBoard.stT = 5;
  if (pIn) pIn.stT = 120;

  // Step 4 ticks (0.4 s) with active earthquake
  for (let tick = 0; tick < 4; tick++) {
    baseSim.time += 0.1;
    ctx.state.simT = baseSim.time;
    wCtx.update({ dt: 0.1, simTimeSec: baseSim.time, hazardField, disasterSeverity: 0.95, activeDisasterCount: 1 });
    sim.stepPeds(0.1);
  }
  for (const p of [pSeat, pCross, pHalte, pBoard]) {
    assert.equal(p.st, ST_WALK_SURFACE, `Citizen id=${p.id} must release to ST_WALK_SURFACE on earthquake`);
    assert.notEqual(p.disasterPose, 'none');
  }
  if (pIn) assert.ok(pIn.stT <= 2.0, `ST_INDOOR citizen must accelerate evacuation timer, got stT=${pIn.stT}`);

  // Step past quake brace/cover hold and confirm evacuation continues (no pauseAtLandmark ST_WAIT_GATE trap!)
  for (let tick = 4; tick < 55; tick++) {
    baseSim.time += 0.1;
    ctx.state.simT = baseSim.time;
    wCtx.update({ dt: 0.1, simTimeSec: baseSim.time, hazardField, disasterSeverity: 0.95, activeDisasterCount: 1 });
    sim.stepPeds(0.1);
  }
  for (const p of [pSeat, pCross, pHalte, pBoard]) {
    assert.equal(p.intentKind, INTENT_EVACUATE);
    assert.notEqual(p.st, ST_WAIT_GATE);
  }

  // Clear disaster & call resetDisasterStates() -> verify clean peacetime recovery
  baseSim.quake = null;
  sim.resetDisasterStates();
  for (let tick = 0; tick < 20; tick++) {
    baseSim.time += 0.1;
    ctx.state.simT = baseSim.time;
    wCtx.update({ dt: 0.1, simTimeSec: baseSim.time, hazardField, disasterSeverity: 0, activeDisasterCount: 0 });
    sim.stepPeds(0.1);
  }
  for (const p of [pSeat, pCross, pHalte, pBoard]) {
    assert.notEqual(p.intentKind, INTENT_EVACUATE, 'Post-reset citizen must clear stale INTENT_EVACUATE');
    assert.equal(p.disasterPose, 'none', 'Post-reset citizen must clear disasterPose');
  }
});

test('4. gait-physics.js prevents frozen sprint mannequins and maps mobility.js casualty/startled poses', () => {
  const mk = () => ({ id: 1, seed: 7, scaleY: 1, speed: 0, clipA: CLIP_IDLE, clipB: CLIP_IDLE, clipBlend: 0, animPhase: 0 });
  const p = mk();
  for (let i = 0; i < 6; i++) stepPhysicsGait(p, 0.1, { inDisaster: true, disasterPose: 'sprint', actualDs: 0 });
  assert.equal(p.clipB, CLIP_DUCK_COVER, 'Blocked sprint >0.4s must fall back to animated duck_cover clip');

  const pSt = mk();
  for (let i = 0; i < 6; i++) stepPhysicsGait(pSt, 0.1, { inDisaster: true, disasterPose: 'stumble', actualDs: 0 });
  assert.equal(pSt.clipB, CLIP_QUAKE_BRACE, 'Blocked stumble >0.4s must fall back to animated quake_brace clip');

  const pCas = mk();
  stepPhysicsGait(pCas, 0.1, { inDisaster: true, disasterPose: 'casualty', actualDs: 0 });
  assert.equal(pCas.clipB, CLIP_CASUALTY_CRUMPLED);

  const pStart = mk();
  stepPhysicsGait(pStart, 0.1, { inDisaster: true, disasterPose: 'startled', actualDs: 0 });
  assert.equal(pStart.clipB, CLIP_SKY_AWE_PANIC);
});
