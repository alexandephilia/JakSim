import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

import {
  createRoadSpatialAwareness,
  CORRIDOR_TOLL_EXPRESS,
  CORRIDOR_BUSWAY_BRT,
  CORRIDOR_ARTERIAL,
  CORRIDOR_COLLECTOR,
  CORRIDOR_RESIDENTIAL,
  CORRIDOR_GANG_ALLEY,
  CORRIDOR_PEDESTRIAN_ONLY,
  CORRIDOR_BLOCK_DISASTER,
} from '../src/sim/spatial/road-spatial-awareness.js';
import { CERTIFIED_REGIONS, findRegionAt } from '../src/sim/pedestrian/spatial/regional-graph.js';
import { createWorldSpatialIndex } from '../src/sim/world-spatial-index.js';
import { createPedestrianPathPlanner } from '../src/sim/pedestrian/navigation/path-planner.js';
import { createLocalCrowdNavigator, OBS_PROP, OBS_WALL } from '../src/sim/local-crowd-nav.js';
import { computeSteerCommand } from '../src/sim/pedestrian/locomotion/steering-avoidance.js';
import { createMotionCommitter } from '../src/sim/pedestrian/locomotion/motion-commit.js';
import { SURF_SIDEWALK } from '../src/sim/pedestrian/contracts/states.js';

let _atlasCache = null;
async function loadAtlas() {
  if (_atlasCache) return _atlasCache;
  const gz = await readFile(new URL('../public/compiled/world.json.gz', import.meta.url));
  const rows = JSON.parse(gunzipSync(gz).toString('utf8'));
  const meta = rows[0];
  const roads = rows.filter((r) => r.k === 'r');
  const xwRow = rows.find((r) => r.k === 'xw');
  const q = meta.q || 0.5;
  const crosswalks = [];
  if (xwRow?.d?.length) {
    for (let i = 0; i + 1 < xwRow.d.length; i += 2) {
      const mx = xwRow.d[i] * q, mz = xwRow.d[i + 1] * q;
      crosswalks.push({ mid: [mx, mz], p0: [mx - 2, mz], p1: [mx + 2, mz], w: 3.2 });
    }
  }
  _atlasCache = { meta, roads, crosswalks, q };
  return _atlasCache;
}

test('Citywide road spatial awareness scans all 23,174 compiled Jakarta roads with 0 uncovered regions & strict grade separation', async () => {
  const { roads, crosswalks, q } = await loadAtlas();
  const ra = createRoadSpatialAwareness({ roads, crosswalks }, { q });
  const audit = ra.getAudit();

  assert.equal(audit.totalRoads, roads.length, 'Every road in compiled atlas must be scanned');
  assert.ok(audit.totalRoads > 20000, `Expected >20k Jakarta roads, got ${audit.totalRoads}`);
  assert.equal(audit.uncoveredRoads, 0, `Every Jakarta road must map to a named region (uncovered=${audit.uncoveredRoads})`);
  assert.equal(CERTIFIED_REGIONS.filter((r) => r.active).length, 1, 'Gambir remains sole default active certification region');
  assert.ok(audit.synthesizedCrosswalks > 2000, `Expected >2000 synthesized intersection crossings, got ${audit.synthesizedCrosswalks}`);
  assert.ok(audit.giantComponentSharePct > 70, `Giant walkable component must span >70% of walkable nodes, got ${audit.giantComponentSharePct}%`);

  // Verify zero motorway/busway roads leak into pedestrian walkable graph
  for (const rd of ra.roads) {
    if (rd.role === CORRIDOR_TOLL_EXPRESS || rd.role === CORRIDOR_BUSWAY_BRT) {
      assert.equal(rd.pedAllowed, false, `Forbidden corridor ${rd.osmId} (${rd.roleName}) must never allow pedestrians`);
    }
  }

  // Verify Kebon Kacang context query (-6.18546, 106.82090 -> XZ -732.8, 203.5) returns real street semantics
  const kk = ra.queryRoadContext(-732.8, 203.5, 0.24, {});
  assert.equal(kk.found, true, 'Kebon Kacang coordinate must resolve road spatial context');
  assert.notEqual(kk.regionId, 'uncovered');
  assert.ok(kk.pedPriorityScore > 0.5, `Expected walkable Kebon Kacang street priority > 0.5, got ${kk.pedPriorityScore}`);
  assert.ok(Number.isFinite(kk.distToJunctionM) && kk.distToJunctionM < 80, `Expected nearby Kebon Kacang junction, got ${kk.distToJunctionM}`);
  assert.ok(Number.isFinite(kk.nearestCrossingDistM) && kk.nearestCrossingDistM < 80, `Expected nearby topology crossing in Kebon Kacang, got ${kk.nearestCrossingDistM}`);

  // Verify West & South Jakarta previously uncovered coordinates now map to real regions
  assert.equal(findRegionAt(-3950, 150)?.id, 'kemanggisan_slipi_barat');
  assert.equal(findRegionAt(-2100, 6600)?.id, 'kebayoran_senayan_selatan');
});

test('Citywide corridor A* routes citizens across multi-kilometer Jakarta corridors and dynamically detours around disaster blocks', async () => {
  const { roads, crosswalks, q } = await loadAtlas();
  const ra = createRoadSpatialAwareness({ roads, crosswalks }, { q });

  const outX = new Float64Array(48);
  const outZ = new Float64Array(48);
  const meta = { streets: null, totalDistM: 0, crossingCount: 0, nodesExpanded: 0 };

  // Kebon Kacang (-692, 1113) -> Patung Kuda / Monas South (-510, -334): ~1.5 km cross-district walk
  const n = ra.planCorridorRoute(-692, 1113, -510, -334, outX, outZ, 48, { outMeta: meta });
  assert.ok(n >= 4, `Expected multi-waypoint citywide corridor route, got ${n}`);
  assert.ok(meta.totalDistM > 1400 && meta.totalDistM < 4500, `Expected realistic route distance 1.4..4.5 km, got ${meta.totalDistM}`);
  assert.ok((meta.streets?.length || 0) >= 2, `Expected named street itinerary, got ${JSON.stringify(meta.streets)}`);

  // Block a midpoint corridor with a disaster crater and confirm dynamic detour rerouting
  const midIdx = Math.floor(n / 2);
  const bx = outX[midIdx], bz = outZ[midIdx];
  const blockedRoads = ra.blockRadius(bx, bz, 36, CORRIDOR_BLOCK_DISASTER, false);
  assert.ok(blockedRoads > 0, 'Blocking route midpoint must mark road edges blocked');

  const outX2 = new Float64Array(48);
  const outZ2 = new Float64Array(48);
  const meta2 = { streets: null, totalDistM: 0, crossingCount: 0, nodesExpanded: 0 };
  const n2 = ra.planCorridorRoute(-692, 1113, -510, -334, outX2, outZ2, 48, { outMeta: meta2 });
  assert.ok(n2 >= 4, 'Citizen AI must find a valid corridor detour around blocked street');
  // Every waypoint on detour route must stay outside the inner blocked core
  for (let i = 0; i < n2; i++) {
    const qMid = ra.queryRoadContext(outX2[i], outZ2[i], 0.24, {});
    if (Math.hypot(outX2[i] - bx, outZ2[i] - bz) < 18) {
      assert.equal(qMid.blockedMask, 0, 'Detour waypoint must not traverse blocked disaster corridor');
    }
  }
  ra.clearBlocks();
  assert.equal(ra.getAudit().blockedRoads, 0, 'clearBlocks must restore all blocked corridors');
});

test('WorldSpatialIndex & Two-Tier Pedestrian PathPlanner integrate roadAwareness cleanly with zero-clutter streetscape gates', async () => {
  const { roads, crosswalks, q } = await loadAtlas();
  const ra = createRoadSpatialAwareness({ roads, crosswalks }, { q });
  const wsi = createWorldSpatialIndex({ roadAwareness: ra });

  const pt = wsi.queryPoint(-732.8, 203.5, 0.24, {});
  assert.equal(pt.roadFound, true);
  assert.ok(pt.corridorRole >= 0);
  assert.ok(pt.pedPriorityScore > 0);

  wsi.applyDisasterBlockZone('test_crater', -750, 185, -714, 221, 3, 'crater');
  assert.ok(ra.getAudit().blockedRoads > 0, 'WorldSpatialIndex disaster block must propagate into roadAwareness');
  wsi.clearDisasterBlockZones();
  assert.equal(ra.getAudit().blockedRoads, 0, 'WorldSpatialIndex reset must clear roadAwareness blocks');

  // Verify two-tier path planner invokes corridor A* on long routes (> 165 m) and tags citizen street awareness
  const fakeNav = {
    findPath: () => 0, // simulate local raster exhaustion on long-range trip
    findNearestWalkable: (x, z, _r, _c, out) => {
      out.found = true; out.x = x; out.z = z; out.y = 0.24; out.surf = 4; out.clearanceM = 1.5;
      return out;
    },
  };
  const stats = { pathPlans: 0, pathFails: 0, corridorRoutePlans: 0 };
  const planner = createPedestrianPathPlanner(fakeNav, stats, ra);
  planner.beginTick(4);
  const agent = {
    x: -732.8, y: 0.24, z: 203.5,
    wpX: new Float64Array(64), wpZ: new Float64Array(64),
    wpLen: 0, wpIdx: 0,
  };
  const ok = planner.planPath(agent, -510, -334, 10);
  assert.equal(ok, true, 'Two-tier planner must succeed on long-range Jakarta trip via corridor A*');
  assert.equal(stats.corridorRoutePlans, 1);
  assert.ok(agent.wpLen >= 4);
  assert.ok(Array.isArray(agent.routeStreets) && agent.routeStreets.length >= 2);
  assert.notEqual(agent.corridorRole, 'none');

  // Lock remaining streetscape Clean-Slate clutter gates
  const tv = await readFile(new URL('../src/world/streetscape/thamrin-verge.js', import.meta.url), 'utf8');
  const je = await readFile(new URL('../src/world/streetscape/jaksel-env-details.js', import.meta.url), 'utf8');
  assert.match(tv, /isCleanSlateRoadside\(/);
  assert.match(je, /isCleanSlateRoadside\(/);
});

test('Unified Obstacle Bus + Continuous Tangential Sliding prevents pole/sign/fence clipping AND eliminates stuck spin', async () => {
  const nav = createLocalCrowdNavigator({ maxAgents: 1, useWorker: false });
  // Place a thin street signage pole directly in front of the citizen at (4.0, 0.0) on a sidewalk
  nav.obstacles.addStaticCircle(4.0, 0.0, 0.18, OBS_PROP, -0.2, 3.0, 0);
  // Place a solid perimeter fence running parallel along z = +2.4 m
  nav.obstacles.addStaticCapsule(0.0, 2.4, 12.0, 2.4, 0.26, OBS_WALL, -0.2, 2.2, 0);

  const mockNavWorld = {
    isInCertifiedRegion: () => true,
    sample: (_x, _z, _y, out) => {
      out.walkable = true; out.surf = SURF_SIDEWALK; out.y = 0.24;
      out.clearanceM = 1.4; out.gradX = 0; out.gradZ = 0;
      out.isBusway = false; out.isRoad = false; out.isCrosswalk = false; out.isElevated = false;
      return out;
    },
  };
  const mockSpatialHash = { forEachNeighbor: () => {}, hasBodyCollision: () => false };
  const stats = { stepRejects: 0 };
  const committer = createMotionCommitter({ ctx: {}, navWorld: mockNavWorld, localCrowdNav: nav, spatialHash: mockSpatialHash, stats });

  const h = {
    id: 7, active: true, st: 1, intentKind: 1,
    x: 0.5, y: 0.24, z: 0.0, vx: 1.25, vz: 0, speed: 1.25, baseSpd: 1.25,
    yaw: 0, yawRate: 0, smDirX: 1, smDirZ: 0, dodgeSide: 1, dodgeLockT: 0, turnAccum: 0,
    _travelX: 1, _travelZ: 0, _moveX: 1, _moveZ: 0,
  };
  const smpNow = { walkable: true, surf: SURF_SIDEWALK, y: 0.24, clearanceM: 1.4, gradX: 0, gradZ: 0 };
  const steerOut = { dirX: 1, dirZ: 0, speedScale: 1.0, yielding: false };
  const obsCheck = {};

  for (let tick = 0; tick < 80; tick++) {
    const gx = 9.5, gz = 0.0;
    const dx = gx - h.x, dz = gz - h.z, d = Math.hypot(dx, dz) || 1;
    if (d < 0.4) break;
    computeSteerCommand(h, dx / d, dz / d, smpNow, mockSpatialHash, 0.1, steerOut, null, nav);
    committer.commitStep(h, steerOut.dirX, steerOut.dirZ, 1.3 * steerOut.speedScale, 0.1, false);
    const hit = nav.queryStaticObstacle(h.x, h.z, h.y, 0.24, obsCheck);
    assert.equal(hit.hit, false, `Citizen clipped static pole/fence at tick ${tick} (${h.x.toFixed(2)}, ${h.z.toFixed(2)})`);
  }
  assert.ok(h.x > 7.5, `Citizen must cleanly weave past the signage pole without getting stuck (reached x=${h.x.toFixed(2)})`);
  assert.ok(h.turnAccum < 4.5, `Citizen must not spin in place around pole (turnAccum=${h.turnAccum.toFixed(2)})`);

  // Verify fence capsule blocks straight perpendicular walk-through
  const fenceCitizen = {
    id: 8, active: true, st: 1, intentKind: 1,
    x: 5.0, y: 0.24, z: 1.85, vx: 0, vz: 1.2, speed: 1.2, baseSpd: 1.2,
    yaw: -Math.PI * 0.5, yawRate: 0, smDirX: 0, smDirZ: 1, dodgeSide: 1, dodgeLockT: 0, turnAccum: 0,
    _travelX: 0, _travelZ: 1, _moveX: 0, _moveZ: 1,
  };
  for (let t = 0; t < 25; t++) {
    committer.commitStep(fenceCitizen, 0, 1, 1.2, 0.1, false);
    assert.ok(fenceCitizen.z < 2.2, `Citizen must never penetrate fence capsule at z=2.4 (z=${fenceCitizen.z.toFixed(2)})`);
  }

  // Verify unified obstacle bus wiring across APILL, street furniture, and landmark fence modules
  for (const rel of [
    '../src/world/streetscape/apill-system.js',
    '../src/world/landmarks/jakarta-urban-props.js',
    '../src/world/landmarks/grogol-campus.js',
    '../src/world/landmarks/tanah-abang-core.js',
    '../src/world/landmarks/mabesad-veteran.js',
  ]) {
    const src = await readFile(new URL(rel, import.meta.url), 'utf8');
    assert.match(src, /pushDynamicObstacle(?:Circle|Capsule)\(/, `${rel} must register physical obstacles via unified bus`);
  }
  const sf = await readFile(new URL('../src/world/streetscape/street-furniture.js', import.meta.url), 'utf8');
  assert.match(sf, /nameplate:\s*0\.14/, 'DKI street nameplates must register static obstacle radius');
});
