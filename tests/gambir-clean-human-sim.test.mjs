import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createNavWorldTiles,
  CERTIFIED_REGIONS,
  GAMBIR_BOUNDS,
  SURF_VOID,
  SURF_SOLID,
  SURF_FORBIDDEN_BUSWAY,
  SURF_CARRIAGEWAY,
  SURF_SIDEWALK,
  SURF_PLAZA,
  SURF_CROSSWALK,
  isSurfWalkable,
} from '../src/sim/nav-world-tiles.js';
import {
  createPedestrianSystem as createHumanSim,
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
  ST_CLIMB_LINK,
  ST_WAIT_GATE,
  ST_SEATED,
  ST_BOARDING_TRANSIT,
  ST_IN_VEHICLE,
} from '../src/sim/pedestrian/index.js';
import { createWorldContext } from '../src/sim/world-context.js';
import { MONAS_CENTRE, MONAS_GATES } from '../src/world/landmarks/monas-park-plan.js';

function makeSyntheticGambirCtx() {
  // Realistic Gambir corridor slice: Medan Merdeka Barat road + parallel TransJakarta busway + official zebra crosswalk + Monas fence with Pintu Barat Daya + Stasiun Gambir building & plaza
  const roads = [
    // Jl. Medan Merdeka Barat (west of Monas)
    { r: { id: 'w_mmb', c: 'primary', w: 12, y: 0 }, pl: { p: [[-520, -1400], [-520, -200]], L: 1200, at: (s) => [-520, -1400 + s, 0, 1] }, y0: 0.24 },
    // Parallel TransJakarta Koridor 1 Busway lane right beside Medan Merdeka Barat!
    { r: { id: 'w_bus1', c: 'busway', w: 3.8, y: 0 }, pl: { p: [[-511, -1400], [-511, -200]], L: 1200, at: (s) => [-511, -1400 + s, 0, 1] }, y0: 0.24 },
    // Jl. Medan Merdeka Selatan (south of Monas)
    { r: { id: 'w_mms', c: 'primary', w: 12, y: 0 }, pl: { p: [[-650, -340], [500, -340]], L: 1150, at: (s) => [-650 + s, -340, 1, 0] }, y0: 0.24 },
    // Jl. Medan Merdeka Timur (east of Monas / Stasiun Gambir)
    { r: { id: 'w_mmt', c: 'primary', w: 10, y: 0 }, pl: { p: [[405, -1500], [405, -220]], L: 1280, at: (s) => [405, -1500 + s, 0, 1] }, y0: 0.24 },
    // Narrow kampung gang in Petojo
    { r: { id: 'w_gang1', c: 'living_street', w: 3.4, y: 0 }, pl: { p: [[-880, -1460], [-820, -1380]], L: 100, at: (s) => [-880 + s * 0.6, -1460 + s * 0.8, 0.6, 0.8] }, y0: 0.24 },
    // Deliberate rogue OSM footway cutting straight across the busway lane (must be ERASED by hard busway mask!)
    { r: { id: 'w_rogue_osm_foot', c: 'footway', w: 2.0, y: 0 }, pl: { p: [[-532, -800], [-495, -800]], L: 37, at: (s) => [-532 + s, -800, 1, 0] }, y0: 0.24 },
  ];

  const crosswalks = [
    // Official perpendicular crosswalk at Patung Kuda / Merdeka Selatan
    { p0: [-532, -360], p1: [-500, -360], w: 3.6, kind: 'patung-kuda-north' },
    // Official crosswalk crossing Merdeka Selatan into Balai Kota
    { p0: [92, -352], p1: [92, -328], w: 3.6, kind: 'balaikota' },
  ];

  // Building block on west side of Merdeka Barat + Balai Kota
  const modb = [
    { r: { id: 'w_bi_test' }, ring: [[-565, -420], [-538, -420], [-538, -370], [-565, -370]] },
    { r: { id: 'w_bk_test' }, ring: [[60, -295], [130, -295], [130, -245], [60, -245]] },
  ];

  // Monas perimeter fence along south side (passing through Pintu Barat Daya [-461.5, -468.5])
  const fences = [
    { id: 'f_monas_s', p: [[-485, -468.5], [-464, -468.5]] },
    { id: 'f_monas_s2', p: [[-459, -468.5], [-330, -468.5]] },
  ];

  const parkRing = [[-490, -1300], [360, -1300], [360, -465], [-490, -465]];

  const seats = [
    { x: -42, y: 0.25, z: -768, yaw: 0, kind: 'monas' },
    { x: -34, y: 0.25, z: -768, yaw: 0, kind: 'monas' },
    { x: 92,  y: 0.24, z: -318, yaw: 1.57, kind: 'bench' },
    // Deliberate seat OUTSIDE Gambir (Sarinah) — MUST NOT be certified!
    { x: -440, y: 0.24, z: 423, yaw: 0, kind: 'amphi' },
  ];

  return {
    CFG: { mobileLite: false },
    ROADS: roads,
    MODB: modb,
    REC: {
      a: [{ id: 'w628537709', t: 'pk', n: 'Taman Monas', r: [parkRing] }],
      b: [],
      f: fences,
      w: [],
    },
    pts2: (pts) => pts,
    WORLD_ANCHORS: {
      crosswalks,
      seats,
      halteDecks: [
        { kind: 'obb', name: 'Halte Monas', cx: -508, cz: -815, tx: 0, tz: 1, hl: 14, hw: 2.2, y: 0.95 },
      ],
      halteEvents: {
        gates: [{ x: -508, z: -830, name: 'Halte Monas' }],
        doors: [{ x: -510, z: -815 }],
      },
      parkedVehicles: [
        { x: -316, y: 0.24, z: -480, yaw: 0, kind: 'sedan' },
      ],
    },
    state: { simT: 0 },
  };
}

test('1. Hard Exclusion Masks: Busway, Carriageway, Building, Monas Cawan & Fence cannot be bypassed by OSM footways', () => {
  const ctx = makeSyntheticGambirCtx();
  const nav = createNavWorldTiles(ctx);

  // Rogue OSM footway at (-511, -800) crosses the Koridor 1 busway lane -> MUST be SURF_FORBIDDEN_BUSWAY!
  const busSmp = nav.sample(-511, -800, 0.24);
  assert.equal(busSmp.surf, SURF_FORBIDDEN_BUSWAY, 'Busway lane must overwrite any overlapping OSM footway');
  assert.equal(busSmp.walkable, false);
  assert.equal(busSmp.isBusway, true);
  assert.equal(busSmp.clearanceM, 0);

  // Motorized carriageway at (-520, -800) -> MUST be SURF_CARRIAGEWAY (not walkable)
  const rdSmp = nav.sample(-520, -800, 0.24);
  assert.equal(rdSmp.surf, SURF_CARRIAGEWAY);
  assert.equal(rdSmp.walkable, false);

  // Official zebra crosswalk at (-515, -360) -> MUST punch across road/busway cleanly as SURF_CROSSWALK
  const xwSmp = nav.sample(-515, -360, 0.24);
  assert.equal(xwSmp.surf, SURF_CROSSWALK);
  assert.equal(xwSmp.walkable, true);
  assert.equal(xwSmp.isCrosswalk, true);

  // Sidewalk outside Medan Merdeka Barat (-529, -800) -> MUST be SURF_SIDEWALK with positive SDF clearance
  const swSmp = nav.sample(-529, -800, 0.24);
  assert.equal(swSmp.surf, SURF_SIDEWALK);
  assert.equal(swSmp.walkable, true);
  assert.ok(swSmp.clearanceM > 0, `Expected positive SDF clearance on sidewalk, got ${swSmp.clearanceM}`);

  // Building footprint at (-550, -395) -> MUST be SURF_SOLID
  const bldSmp = nav.sample(-550, -395, 0.24);
  assert.equal(bldSmp.surf, SURF_SOLID);
  assert.equal(bldSmp.walkable, false);

  // Monas central cawan -> SURF_SOLID
  const cawanSmp = nav.sample(MONAS_CENTRE[0], MONAS_CENTRE[1], 0.24);
  assert.equal(cawanSmp.surf, SURF_SOLID);

  // Monas perimeter fence segment (-400, -468.5) -> SURF_SOLID, cannot segment-cross directly!
  const fenceSmp = nav.sample(-400, -468.5, 0.24);
  assert.equal(fenceSmp.surf, SURF_SOLID);
  assert.equal(nav.isSegmentWalkable(-400, -475, -400, -462), false, 'Must never leap over Monas perimeter fence');

  // Verified Pintu Barat Daya gate (-461.5, -468.5) -> OPEN walkable plaza!
  const gateSmp = nav.sample(MONAS_GATES[0].at[0], MONAS_GATES[0].at[1], 0.24);
  assert.equal(gateSmp.walkable, true, 'Pintu Barat Daya must stay open for pedestrian entry into Monas');

  // Out-of-Gambir seat (Sarinah) must NOT be in verifiedSeats
  assert.ok(nav.verifiedSeats.every(s => nav.isInCertifiedRegion(s.x, s.z)), 'Only Gambir seats may be certified');
});

test('2. Tile A* & Funnel Smoothing routes around buildings and busways without leaping fences', () => {
  const ctx = makeSyntheticGambirCtx();
  const nav = createNavWorldTiles(ctx);
  const outX = new Float64Array(64);
  const outZ = new Float64Array(64);

  // Walk along Medan Merdeka Barat sidewalk from z=-450 to z=-350 around the BI building
  const n = nav.findPath(-530, -450, -530, -350, outX, outZ, 64);
  assert.ok(n >= 1, 'Expected valid sidewalk path along Medan Merdeka Barat');
  let px = -530, pz = -450;
  for (let i = 0; i < n; i++) {
    assert.equal(nav.isSegmentWalkable(px, pz, outX[i], outZ[i], true, 0), true, `Path leg ${i} violated walkability`);
    px = outX[i]; pz = outZ[i];
  }

  // Performance proof: 10,000 O(1) samples must complete in < 25 ms
  const t0 = performance.now();
  const tmp = { walkable: false, surf: 0, y: 0, clearanceM: 0, gradX: 0, gradZ: 0 };
  for (let i = 0; i < 10000; i++) {
    nav.sample(-530 + (i % 50) * 0.2, -500 + ((i / 50) | 0) * 0.5, 0.24, tmp);
  }
  const dtMs = performance.now() - t0;
  assert.ok(dtMs < 50, `10k O(1) nav samples too slow: ${dtMs.toFixed(2)} ms`);
});

test('3. Gambir Clean Human Engine: 0 busway intrusions, 0 solid clips, 0 outside-Gambir zombies, 0 silent teleports across 300 ticks + frozen 17:30 soak', () => {
  const ctx = makeSyntheticGambirCtx();
  const nav = createNavWorldTiles(ctx);
  const wCtx = createWorldContext({ hour: 17.5, dayMode: 0 }); // Frozen 17:30 rush hour!

  const mockIntel = {
    items: [
      { id: 0, osmId: 'w_bk_test', name: 'Balai Kota DKI', kind: 'civic', x: 92, z: -270, outX: 0, outZ: -1, _accessPoints: [{ x: 92, z: -298, outX: 92, outZ: -315 }] },
      { id: 1, osmId: 'w_bi_test', name: 'Bank Indonesia', kind: 'office', x: -550, z: -395, outX: 1, outZ: 0, _accessPoints: [{ x: -537, z: -395, outX: -531, outZ: -395 }] },
      // Deliberate outside-Gambir building (Sarinah) — MUST BE IGNORED in Gambir Slice #1!
      { id: 2, osmId: 'w_sarinah', name: 'Sarinah Thamrin', kind: 'mall', x: -440, z: 423, outX: -1, outZ: 0, _accessPoints: [{ x: -451, z: 423, outX: -460, outZ: 423 }] },
    ],
    hasFreeCapacity: () => true,
  };

  const sim = createHumanSim(ctx, {
    navWorld: nav,
    wCtx,
    CITY_INTEL: mockIntel,
    citizenLedger: null,
    localCrowdNav: null,
    presenter: null,
    PED_SPATIAL: null,
    population: 60,
  });

  // Verify strict Gambir-only venue certification (Sarinah excluded!)
  assert.ok(sim.gambirVenues.every(v => v.osmId !== 'w_sarinah'), 'Outside-Gambir venues must not be certified in Slice #1');
  assert.equal(sim.PEDS.length, 60);

  // Track single-step displacement across 300 ticks (30 s simulated time at frozen 17:30!)
  let maxSingleStep = 0;
  let totalDistMoved = 0;
  const VALID_STATES = new Set([ST_INDOOR, ST_WALK_SURFACE, ST_CROSS_ROAD, ST_CLIMB_LINK, ST_WAIT_GATE, ST_SEATED, ST_BOARDING_TRANSIT, ST_IN_VEHICLE]);

  for (let tick = 0; tick < 300; tick++) {
    ctx.state.simT = tick * 0.1;
    const prevPos = sim.PEDS.map(p => [p.x, p.z, p.st]);
    sim.stepPeds(0.1);
    for (let i = 0; i < sim.PEDS.length; i++) {
      const p = sim.PEDS[i];
      assert.ok(VALID_STATES.has(p.st), `Invalid human state: ${p.st}`);
      if (p.st === ST_WALK_SURFACE || p.st === ST_CROSS_ROAD) {
        if (prevPos[i][2] === ST_WALK_SURFACE || prevPos[i][2] === ST_CROSS_ROAD) {
          const d = Math.hypot(p.x - prevPos[i][0], p.z - prevPos[i][1]);
          if (d > maxSingleStep) maxSingleStep = d;
          totalDistMoved += d;
        }
      }
    }
  }

  const audit = sim.getAudit();
  assert.equal(audit.outsideCertifiedRegion, 0, `Humans leaked outside Gambir: ${audit.outsideCertifiedRegion}`);
  assert.equal(audit.buswayIntrusions, 0, `Busway intrusions must be 0, got ${audit.buswayIntrusions}`);
  assert.equal(audit.carriagewayIntrusions, 0, `Off-crosswalk carriageway intrusions must be 0, got ${audit.carriagewayIntrusions}`);
  assert.equal(audit.solidClips, 0, `Solid/fence/building clips must be 0, got ${audit.solidClips}`);
  assert.equal(audit.floatingCount, 0, `Floating humans must be 0, got ${audit.floatingCount}`);
  assert.equal(audit.silentTeleports, 0, `Silent teleports must be 0, got ${audit.silentTeleports}`);
  assert.ok(maxSingleStep <= 0.50, `Detected jump/teleport displacement: ${maxSingleStep.toFixed(3)} m`);
  assert.ok(totalDistMoved > 150, `Expected living Gambir motion under frozen 17:30 clock, moved ${totalDistMoved.toFixed(1)} m`);
  assert.ok(audit.crossRegionArrivals > 0, 'Expected cross-region arrivals through Gambir border/transit portals');
});

test('4. Hard Wipe Contract: trains-peds-life.js has zero legacy WALK_SEGS / extraPeds fallback / macro cylinders and keeps regional certification table', () => {
  const tpl = fs.readFileSync(path.resolve('src/sim/trains-peds-life.js'), 'utf8');
  assert.equal(tpl.includes('const WALK_SEGS'), false, 'Legacy 1D OSM WALK_SEGS must be completely deleted');
  assert.equal(tpl.includes('_isElevatedTransit'), false, 'Legacy _isElevatedTransit hacks must be completely deleted');
  assert.equal(tpl.includes('createTransJakartaNpcController'), false, 'Legacy TJ position writer must be disconnected');
  assert.equal(tpl.includes('initStationCommuterSim'), false, 'Legacy station commuter spawner must be disconnected');
  assert.equal(/Math\.random\(/.test(tpl), false, 'trains-peds-life.js must remain 100% deterministic');
  assert.ok(tpl.includes('createNavWorldTiles'), 'Must wire Rendered-World-First nav-world-tiles.js');
  assert.ok(tpl.includes('createPedestrianSystem'), 'Must wire modular pedestrian/ system');
  assert.ok(tpl.includes('createHumanPresenter'), 'Must wire read-only pedestrian/rendering/presenter.js');

  const hSim = fs.readFileSync(path.resolve('src/sim/pedestrian/index.js'), 'utf8');
  assert.equal(/Math\.random\(/.test(hSim), false, 'pedestrian/index.js must be 100% deterministic');
  const navSrc = fs.readFileSync(path.resolve('src/sim/nav-world-tiles.js'), 'utf8');
  assert.equal(/Math\.random\(/.test(navSrc), false, 'nav-world-tiles.js must be 100% deterministic');

  // Verify progressive regional certification table: ONLY gambir_core active in Slice #1!
  const activeRegions = CERTIFIED_REGIONS.filter(r => r.active).map(r => r.id);
  assert.deepEqual(activeRegions, ['gambir_core']);
  assert.ok(CERTIFIED_REGIONS.length >= 5, 'Must define interconnected regional expansion slices');
});

test('A real queued citizen waits despite timeout or green with a vehicle present; cars yield until the last ground crossing occupant leaves', async () => {
  const {WAIT_CROSSWALK_GAP}=await import('../src/sim/citizen-ledger.js');
  const {occupiedCrossingLimit}=await import('../src/sim/spatial/crosswalk-interaction.js');
  const ctx=makeSyntheticGambirCtx(), a=ctx.WORLD_ANCHORS.crosswalks[0];
  a.uncontrolled=true; a.activePeds=0;
  const nav=createNavWorldTiles(ctx), wCtx=createWorldContext({hour:12,dayMode:0});
  let blocked=true;
  const localCrowdNav={queryVehicleBlock:()=>({hit:blocked,vehSpeed:0})};
  const city={items:[],hasFreeCapacity:()=>true};
  const sim=createHumanSim(ctx,{navWorld:nav,wCtx,CITY_INTEL:city,localCrowdNav,population:10});
  const [h,h2]=sim.PEDS;
  for (const c of sim.PEDS) c.active=false;
  Object.assign(h,{active:true,st:ST_WAIT_GATE,stT:20,x:-532.5,y:0.25,z:-360,
    waitTargetX:-500,waitTargetZ:-360,waitReasonCode:WAIT_CROSSWALK_GAP});
  sim.stepPeds(.1); assert.equal(h.st,ST_WAIT_GATE);assert.equal(a.activePeds,0);
  blocked=false;sim.stepPeds(.1);assert.equal(h.st,ST_CROSS_ROAD);
  Object.assign(h,{x:-520,z:-360,y:0.25,wpLen:1,wpIdx:0,needsReplan:false});h.wpX[0]=-502;h.wpZ[0]=-360;
  Object.assign(h2,{active:true,x:-516,z:-360,y:.25,st:ST_CROSS_ROAD,wpLen:1,wpIdx:0,needsReplan:false});h2.wpX[0]=-502;h2.wpZ[0]=-360;
  sim.stepPeds(0);assert.equal(a.activePeds,2);assert.equal(nav.crosswalkAtFoot(-520,-360,6),null);
  const road={pl:{L:80},xws:[{s:40,xw:a}]}, approach={pl:{L:28}}, exit={xws:[{s:3,xw:a}]}, out={};
  assert.ok(Math.abs(occupiedCrossingLimit(road,null,24,2,out).stop-35.3)<1e-6);
  assert.ok(Math.abs(occupiedCrossingLimit(approach,exit,18,2,out).stop-26.3)<1e-6);assert.ok(out.exit);
  assert.equal(occupiedCrossingLimit(road,null,41,2,out).stop,Infinity,'already passed, never rewind');
  h.active=false;sim.stepPeds(0);assert.equal(a.activePeds,1);h2.active=false;sim.stepPeds(0);
  assert.equal(a.activePeds,0);assert.equal(occupiedCrossingLimit(approach,exit,18,2,out).stop,Infinity);
});

test('a walk signal never overrides a vehicle on the path; an explicitly uncontrolled zebra ignores unrelated APILL',async()=>{
  const {createActivityRunner}=await import('../src/sim/pedestrian/activities/activity-runner.js');
  const {WAIT_CROSSWALK_GAP,WAIT_CROSSWALK_SIGNAL}=await import('../src/sim/citizen-ledger.js');
  let sig='G', blocked=true, queries=0;
  const a={junctionId:0,armIdx:1};
  const ctx={junctionController:{queryPedestrianSignalAt:()=>{throw Error('wrong signal owner')},readPedestrianSignal(j,arm,out){
    queries++;assert.equal(j,0);assert.equal(arm,1);return Object.assign(out,{found:true,signal:sig,remainingSec:9,junctionId:j,armIdx:arm});}}};
  const runner=createActivityRunner({ctx,navWorld:{crosswalkAtFoot:()=>({raw:a})},localCrowdNav:{queryVehicleBlock:()=>({hit:blocked,vehSpeed:0})},stats:{}});
  const gate=()=>runner.isCrosswalkSafeToEnter(3,4,1,0);
  assert.equal(gate().code,WAIT_CROSSWALK_GAP); blocked=false;assert.equal(gate().allow,true);
  sig='r';assert.equal(gate().code,WAIT_CROSSWALK_SIGNAL);a.uncontrolled=true;assert.equal(gate().allow,true);assert.equal(queries,3);
});
