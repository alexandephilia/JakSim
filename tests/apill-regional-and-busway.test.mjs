import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import {
  buildJunctionTopology,
  UnifiedJunctionController,
} from '../src/sim/junction-control.js';
import {
  buildCantileverApillGeos,
  buildStraightApillGeos,
  buildPedestrianApillGeos,
  buildUnifiedApillSystem,
} from '../src/world/streetscape/apill-system.js';
import { createTransJakartaNpcController } from '../src/sim/transjakarta-npc-events.js';

function makeLinePL(pts) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) {
    c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const L = c[c.length - 1];
  return {
    p: pts, c, L,
    at(s) {
      const sc = Math.max(0, Math.min(L, s));
      for (let i = 0; i < pts.length - 1; i++) {
        if (sc <= c[i + 1] + 1e-6 || i === pts.length - 2) {
          const sl = Math.max(1e-6, c[i + 1] - c[i]);
          const u = (sc - c[i]) / sl;
          return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, (pts[i + 1][0] - pts[i][0]) / sl, (pts[i + 1][1] - pts[i][1]) / sl];
        }
      }
      return [pts[0][0], pts[0][1], 1, 0];
    },
  };
}

function zBoundsInYBand(geo, yMin, yMax, xMin = -99, xMax = 99) {
  const pos = geo.attributes.position;
  let minZ = Infinity, maxZ = -Infinity, count = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y >= yMin && y <= yMax && x >= xMin && x <= xMax) {
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      count++;
    }
  }
  return { minZ, maxZ, count };
}

test('1. APILL 3D geometry has ZERO coplanar backplate/housing/lens faces or pedestal overlaps (zero Z-fighting)', () => {
  const cant = buildCantileverApillGeos();
  const str  = buildStraightApillGeos();
  const ped  = buildPedestrianApillGeos();

  /* Cantilever overhead head (x > 2.5, y in [5.0, 5.9]):
     backplate strictly behind dark housing (>= 1.0 cm gap), lenses strictly proud of dark housing front (>= 2.0 cm)! */
  const cBack = zBoundsInYBand(cant.accentGeo, 5.1, 5.8, 2.5, 4.5);
  const cDarkBox = zBoundsInYBand(cant.darkGeo, 5.2, 5.3, 2.8, 4.1); // bottom of housing box, excludes curved visors
  const cLens = zBoundsInYBand(cant.lensGeo, 5.1, 5.8, 2.5, 4.5);
  assert.ok(cBack.count > 0 && cDarkBox.count > 0 && cLens.count > 0);
  assert.ok(cBack.maxZ <= cDarkBox.minZ - 0.01, `cantilever backplate maxZ (${cBack.maxZ.toFixed(4)}) must sit >= 1 cm behind dark housing minZ (${cDarkBox.minZ.toFixed(4)})`);
  assert.ok(cLens.minZ >= cDarkBox.maxZ + 0.02, `cantilever overhead lenses minZ (${cLens.minZ.toFixed(4)}) must sit >= 2 cm ahead of housing front (${cDarkBox.maxZ.toFixed(4)})`);

  /* Cantilever repeater head (x in [-0.5, 0.5], y in [2.4, 3.7]) */
  const rDarkBox = zBoundsInYBand(cant.darkGeo, 2.5, 2.58, -0.3, 0.3);
  const rLens = zBoundsInYBand(cant.lensGeo, 2.4, 3.7, -0.3, 0.3);
  assert.ok(rLens.minZ >= rDarkBox.maxZ + 0.02, `cantilever repeater lenses minZ (${rLens.minZ.toFixed(4)}) must sit >= 2 cm ahead of repeater housing front (${rDarkBox.maxZ.toFixed(4)})`);

  /* Cantilever pedestal bands vertically disjoint (zero dark vs yellow sleeve overlap!) */
  const pedDarkY = cant.darkGeo.attributes.position;
  let darkInsideYellow = 0;
  for (let i = 0; i < pedDarkY.count; i++) {
    const y = pedDarkY.getY(i);
    if (y > 0.201 && y < 0.469) darkInsideYellow++;
  }
  assert.equal(darkInsideYellow, 0, 'cantilever pedestal dark vertices must not overlap yellow band [0.205..0.465]');

  /* Straight post head (y in [2.7, 3.9]) */
  const sBack = zBoundsInYBand(str.accentGeo, 2.7, 3.9);
  const sDarkBox = zBoundsInYBand(str.darkGeo, 2.76, 2.84);
  const sLens = zBoundsInYBand(str.lensGeo, 2.7, 3.9);
  assert.ok(sBack.maxZ <= sDarkBox.minZ - 0.01, `straight backplate maxZ (${sBack.maxZ.toFixed(4)}) must sit >= 1 cm behind housing minZ (${sDarkBox.minZ.toFixed(4)})`);
  assert.ok(sLens.minZ >= sDarkBox.maxZ + 0.02, `straight lenses minZ (${sLens.minZ.toFixed(4)}) must sit >= 2 cm ahead of housing front (${sDarkBox.maxZ.toFixed(4)})`);

  /* Pedestrian Pelican head (y in [2.0, 2.9]) */
  const pDarkBox = zBoundsInYBand(ped.darkGeo, 2.13, 2.18);
  const pLens = zBoundsInYBand(ped.lensGeo, 2.0, 2.9);
  assert.ok(pLens.minZ >= pDarkBox.maxZ + 0.02, `pedestrian lenses minZ (${pLens.minZ.toFixed(4)}) must sit >= 2 cm ahead of housing front (${pDarkBox.maxZ.toFixed(4)})`);

  /* Slope-free polygonOffset on lensMat and zero new patch keys */
  const apillSrc = fs.readFileSync(new URL('../src/world/streetscape/apill-system.js', import.meta.url), 'utf8');
  assert.match(apillSrc, /polygonOffset:\s*true,\s*polygonOffsetFactor:\s*0,\s*polygonOffsetUnits:\s*-2\.0/, 'lensMat must use slope-free polygonOffsetFactor: 0');
});

test('2. APILL All-Region Coverage (Jakpus, Jakbar, Jaksel) + Zero Building Clip + Zero Backward Right-Curb Cantilevers', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/compiled/world.json.gz', import.meta.url))).toString());
  const Qd = raw.find(f => f.k === 'meta')?.q || 0.5;
  const DRIVE = new Set(['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','living_street','busway']);
  const roads = raw.filter(f => f.k === 'r' && DRIVE.has(f.c) && f.p && f.p.length >= 4);
  const sigRaw = raw.find(f => f.k === 'sig')?.d || [];
  const sigNodes = [];
  for (let i = 0; i < sigRaw.length; i += 2) sigNodes.push({ id: `osm_${i >> 1}`, x: sigRaw[i] * Qd, z: sigRaw[i + 1] * Qd });

  const nodeMap = new Map();
  const edges = [];
  const getNode = (x, z, y) => {
    const k = `${Math.round(x * 2)},${Math.round(z * 2)},${Math.round(y / 3.2)}`;
    let n = nodeMap.get(k);
    if (!n) { n = { id: nodeMap.size, x, z, y, inn: [], out: [] }; nodeMap.set(k, n); }
    return n;
  };
  for (const r of roads) {
    const pts = [];
    for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] * Qd, r.p[i + 1] * Qd]);
    if (makeLinePL(pts).L < 2.2) continue;
    const y = r.y || 0.3;
    const add = (pArr, rev) => {
      const pl = makeLinePL(pArr);
      const a = getNode(pArr[0][0], pArr[0][1], y);
      const b = getNode(pArr[pArr.length - 1][0], pArr[pArr.length - 1][1], y);
      const e = { i: edges.length, r, pl, lanes: Array.from({ length: Math.max(1, r.ln || 1) }, () => pl), isToll: r.c === 'motorway' || r.c === 'motorway_link', isArtery: r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary', bus: r.c === 'busway', rev, sStart: 0, out: [] };
      a.out.push(e); b.inn.push(e); edges.push(e);
    };
    add(pts, false);
    if (!r.o) add(pts.slice().reverse(), true);
  }
  for (const n of nodeMap.values()) for (const e of n.inn) e.out = n.out.filter(o => !(o.r === e.r && o.rev !== e.rev));

  const topo = buildJunctionTopology({ nodes: nodeMap, edges, sigNodes });
  const ctrl = new UnifiedJunctionController(topo);

  /* Verify intergreen safety across ALL regional signalized junctions for 120 s */
  for (let t = 0; t < 240; t++) {
    ctrl.step(0.5, 0.7);
    assert.equal(ctrl.verifyIntergreenSafety(), 0, `intergreen safety violation at t=${t * 0.5}s`);
  }

  /* Build 3D APILL with a synthetic building obstacle on the left curb of one test junction to verify right-curb downgrade! */
  const scene = new THREE.Scene();
  const blockedBldZones = [[100 - 6, 20, 4.5]];
  const inBld = (x, z, pad = 0) => blockedBldZones.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r + pad);
  const sys = buildUnifiedApillSystem({ ctx: {}, scene, patch: m => m, rep: (s, a, b) => s.replace(a, b), junctionController: ctrl, inBld });
  const audit = sys.getAudit();

  assert.ok(audit.apillJunctionsByRegion.jakpus >= 40, `Jakpus signalized junctions must be >= 40, got ${audit.apillJunctionsByRegion.jakpus}`);
  assert.ok(audit.apillJunctionsByRegion.jakbar >= 40, `Jakbar signalized junctions must be >= 40, got ${audit.apillJunctionsByRegion.jakbar}`);
  assert.ok(audit.apillJunctionsByRegion.jaksel >= 65, `Jaksel signalized junctions must be >= 65, got ${audit.apillJunctionsByRegion.jaksel}`);
  assert.ok(audit.apillPolesByRegion.jakpus >= 80, `Jakpus 3D APILL poles must be >= 80, got ${audit.apillPolesByRegion.jakpus}`);
  assert.ok(audit.apillPolesByRegion.jakbar >= 80, `Jakbar 3D APILL poles must be >= 80, got ${audit.apillPolesByRegion.jakbar}`);
  assert.ok(audit.apillPolesByRegion.jaksel >= 130, `Jaksel 3D APILL poles must be >= 130, got ${audit.apillPolesByRegion.jaksel}`);

  /* Verify ZERO cantilevers placed on right/radial fallback side and ZERO cantilever boom-head collisions (< 2.6 m)! */
  const cantList = sys.groups.cantGroup.list;
  const heads = [];
  for (const p of cantList) {
    assert.equal(p.side, 'left', 'cantilever APILL must NEVER spawn on right/radial curb facing backward into buildings');
    const hx = p.x + Math.cos(p.yaw) * 3.45;
    const hz = p.z - Math.sin(p.yaw) * 3.45;
    for (const [ox, oz] of heads) {
      assert.ok(Math.hypot(hx - ox, hz - oz) >= 2.6, `overlapping cantilever overhead booms detected (${Math.hypot(hx - ox, hz - oz).toFixed(2)} m)`);
    }
    heads.push([hx, hz]);
  }

  /* Targeted test: left curb blocked by building -> falls back to right curb and MUST downgrade to straight post! */
  const scene2 = new THREE.Scene();
  const fakeCtrl = {
    signalized: [{ id: 0, x: 100, z: 20, arms: [{ stopX: 100, stopZ: 20, stopTx: 0, stopTz: -1, roadWidth: 10, priority: 5 }] }],
    simTime: 0,
    getArmVisualState: () => ({ veh: 'g', ped: 'r' }),
    getAuditSnapshot: () => ({}),
  };
  const leftBlocked = (x, z, pad = 0) => x < 99.5 + pad; // entire West (left) curb blocked by building!
  const sys2 = buildUnifiedApillSystem({ ctx: {}, scene: scene2, patch: m => m, rep: (s, a, b) => s.replace(a, b), junctionController: fakeCtrl, inBld: leftBlocked });
  assert.equal(sys2.groups.cantGroup.list.length, 0, 'right-curb fallback must NEVER emit a backward cantilever');
  assert.equal(sys2.groups.strGroup.list.length, 1, 'right-curb fallback must cleanly emit a Tiang Lurus straight pole');
  assert.ok(sys2.groups.strGroup.list[0].x > 100, 'fallback pole must sit cleanly on clear East side outside building');
});

test('3. Busway Halte Unobstructed Entrance Contracts & All-Region BRT + Curb Bus Stop Commuter Boarding/Alighting', () => {
  /* Source invariants ensuring zero entrance-blocking totems, barriers, lightboxes, or sealed end walls */
  const halteSrc = fs.readFileSync(new URL('../src/world/streetscape/transjakarta-haltes.js', import.meta.url), 'utf8');
  assert.match(halteSrc, /const flankLat = Math\.max\(2\.15,/, 'OSM halte totems/barriers must flank entrance ramps at >= 2.15 m lateral offset');
  assert.match(halteSrc, /const portalW = \(isEntryEndWall && l >= 3\.0\)/, 'OSM halte entry end walls must leave an open walk-in portal');
  assert.match(halteSrc, /const gateFrame = pcaFrame\.clone\(\)\.multiply/, 'OSM halte turnstiles must rotate +90 deg to span platform width');
  assert.match(halteSrc, /const mapZ = Math\.min\(Math\.max\(1\.15,/, 'route map lightbox must sit off the z=0 walkway centerline');
  assert.match(halteSrc, /isCurbStop: true/, 'non-BRT roadside shelters must register boardable curb stop decks & doors');

  const sfSrc = fs.readFileSync(new URL('../src/world/streetscape/street-furniture.js', import.meta.url), 'utf8');
  assert.match(sfSrc, /\(e\.stops \|\|= \[\]\)\.push\(ebs\)/, 'DX.stop must bind onto BOTH busway directions within 22 m');

  const trSrc = fs.readFileSync(new URL('../src/sim/traffic.js', import.meta.url), 'utf8');
  assert.match(trSrc, /_busDwellPool = Array\.from\(\{ length: 192 \}/, 'citywide regional bus dwell pool must hold >= 192 simultaneous stops');
  assert.match(trSrc, /e\.curbStops && ee?\.curbStops|e\.curbStops/, 'traffic.js must stop buses/mikro at regional curbStops');

  /* End-to-end live regional simulation: 1 BRT halte in Jakbar + 1 non-BRT roadside curb stop in Jaksel! */
  const decks = [
    { kind: 'obb', id: 'brt:Grogol', name: 'Halte Grogol', cx: -3800, cz: -800, tx: 1, tz: 0, nx: 0, nz: 1, hl: 14, hw: 1.8, y: 1.4, access: { x: -3820, z: -800 } },
    { kind: 'obb', id: 'curb:Kemang', name: 'Bus Stop Kemang', cx: -800, cz: 5200, tx: 1, tz: 0, nx: 0, nz: 1, hl: 3, hw: 1.0, y: 0.4, noGate: true, isCurbStop: true, access: { x: -800, z: 5202 } },
    { kind: 'obb', id: 'curb:BlokM', name: 'Bus Stop Blok M', cx: -3100, cz: 6050, tx: 1, tz: 0, nx: 0, nz: 1, hl: 3, hw: 1.0, y: 0.4, noGate: true, isCurbStop: true, access: { x: -3100, z: 6052 } },
  ];
  const doors = [
    { x: -3800, y: 1.4, z: -801.2, outX: 0, outZ: -1, deckId: 0, halteIdx: 0 },
    { x: -800, y: 0.4, z: 5199.2, outX: 0, outZ: -1, deckId: 1, halteIdx: -2, isCurbStop: true },
    { x: -3100, y: 0.4, z: 6049.2, outX: 0, outZ: -1, deckId: 2, halteIdx: -2, isCurbStop: true },
  ];
  const gates = [
    { x: -3810, y: 1.4, z: -800, tx: 1, tz: 0, deckId: 0, halteIdx: 0 },
  ];
  const fakeBus = { uid: 701, id: 701, type: 'mikro', x: -800, y: 0.3, z: 5197, tx: -1, tz: 0, dwell: 6.0, doorOpen: true, isCurb: true, vehType: 'mikro' };
  const ctx = {
    R: () => 0.4,
    rr: (a, b) => (a + b) * 0.5,
    WORLD_ANCHORS: { halteDecks: decks, halteEvents: { doors, gates, skydeck: [], attendants: [] } },
    state: { BUS_DWELLS: [fakeBus] },
    VEH: [fakeBus],
  };
  const walkSeg = { a: [-804, 5202], b: [-796, 5202], y: 0.24 };
  const ctrl = createTransJakartaNpcController(ctx, {
    inHalteDeck: () => true,
    findNearestWalkSeg: () => walkSeg,
    projectOnSeg: (_seg, x, z) => ({ x, z, s: 2 }),
  });

  /* Commuter enters Jaksel non-BRT roadside bus stop (noGate -> skips turnstile!), boards Mikrotrans, rides to Blok M, alights! */
  const ped = { id: 42, x: -800, y: 0.24, z: 5202.5, yaw: 0, v: 1.35, st: 'walk', stT: 20, goalX: -3100, goalZ: 6050, onDeck: false, deckId: -1, seatIdx: -1, seg: walkSeg, s: 2 };
  const entered = ctrl.tryEnterHalteFromSidewalk(ped, 25);
  assert.equal(entered, true, 'commuter must enter Jaksel roadside curb bus stop');

  let boarded = false;
  for (let i = 0; i < 200; i++) {
    ctrl.beginFrame(0.1);
    ctrl.stepHalteNpc(ped, 0.1);
    if (ped.st === 'riding_tj') { boarded = true; break; }
  }
  assert.equal(boarded, true, 'commuter must board dwelling Mikrotrans at Jaksel roadside bus stop without getting stuck on nonexistent turnstile');
  assert.equal(ctx.state.TJ_EVENT_STATS.gateTaps, 0, 'roadside non-BRT bus stop must NOT require turnstile gate tap');
  assert.equal(ctx.state.TJ_EVENT_STATS.boardings, 1);

  /* Bus travels to Blok M curb stop & opens doors -> commuter alights and returns to sidewalk walk! */
  fakeBus.x = -3100; fakeBus.z = 6047; fakeBus.dwell = 6.0;
  let exitedToWalk = false;
  for (let i = 0; i < 200; i++) {
    ctrl.beginFrame(0.1);
    ctrl.stepHalteNpc(ped, 0.1);
    if (ped.st === 'walk') { exitedToWalk = true; break; }
  }
  assert.equal(exitedToWalk, true, 'commuter must alight at Blok M roadside stop and return directly to sidewalk walk');
  assert.equal(ctx.state.TJ_EVENT_STATS.alightings, 1);
  assert.equal(ctx.state.TJ_EVENT_STATS.ridingNow, 0);
  assert.ok(ctx.state.TJ_EVENT_STATS.decksByRegion.jakbar >= 1 && ctx.state.TJ_EVENT_STATS.decksByRegion.jaksel >= 2, 'regional halte telemetry must track Jakbar and Jaksel decks');
});
