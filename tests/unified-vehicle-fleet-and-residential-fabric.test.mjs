import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dressParked, DAMKAR_ROW } from '../src/sim/parked-cars.js';
import { generateContextualZoneLots } from '../src/world/buildings/zone-block-fabric.js';
import { emitContextualOpenSpaceEnvironments } from '../src/world/buildings/tpu-rth-kits.js';

test('1. Single Unified Sculpted Vehicle Fleet: ZERO duplicate primitive Damkar/Ambulance/Patwal/Car builders', () => {
  const civicSrc = fs.readFileSync('src/world/buildings/jakarta-civic-kits.js', 'utf8');
  assert.ok(!/function\s+buildFireTruckUnit\b/.test(civicSrc), 'duplicate primitive buildFireTruckUnit must be purged');
  assert.ok(!/function\s+buildAmbulanceUnit\b/.test(civicSrc), 'duplicate primitive buildAmbulanceUnit must be purged');
  assert.ok(!/function\s+buildPatrolCarUnit\b/.test(civicSrc), 'duplicate primitive buildPatrolCarUnit must be purged');
  assert.ok(civicSrc.includes("'truckFire'"), 'Damkar bay must park unified sculpted truckFire via parkVehicle');

  const tpuSrc = fs.readFileSync('src/world/buildings/tpu-rth-kits.js', 'utf8');
  assert.ok(!/addPrim\(\s*['"]parkedCar['"]/.test(tpuSrc), 'tpu-rth-kits must use unified parkVehicle, never primitive parkedCar');

  const trafficSrc = fs.readFileSync('src/sim/traffic.js', 'utf8');
  const parkKeysMatch = trafficSrc.match(/const\s+PARK_KEYS\s*=\s*\[([^\]]+)\]/);
  assert.ok(parkKeysMatch && parkKeysMatch[1].includes("'truckFire'"), 'traffic.js PARK_KEYS must include truckFire');

  const dressed = dressParked({ x: 10, z: 20, kind: 'truckFire' });
  assert.equal(dressed.fleet, DAMKAR_ROW);
  assert.equal(dressed.r, 1);
});

test('2. Phase B Interior Row-2 Residential Subdivision fills bald inner-block grass voids with road-linked houses', () => {
  // Surround an empty interior residential pocket (cx=0, cz=0) with 4 real perimeter houses and a nearby street
  const mkBox = (cx, cz, s = 4) => ({
    k: 'b',
    r: [[cx - s, cz - s, cx + s, cz - s, cx + s, cz + s, cx - s, cz + s]],
  });
  const REC = {
    b: [mkBox(-36, 0), mkBox(36, 0), mkBox(0, -36), mkBox(0, 36)],
    w: [],
    a: [],
    l: [],
    r: [{ id: 'r_local', c: 'residential', w: 5, p: [-80, 46, 80, 46] }],
  };
  const out = generateContextualZoneLots({
    REC,
    Qd: 1,
    slab: [-400, -400, 400, 400],
    roadIntel: {
      queryGroundRoad: (x, z) => ({
        projX: x, projZ: 46, dist: Math.abs(46 - z), edgeClearance: Math.abs(46 - z) - 2.5,
      }),
    },
    zoneAt: () => 'residential',
    cfg: { MAX_LOTS: 80, MAX_INTERIOR_LOTS: 40, MAX_OPEN_POCKETS: 16 },
  });
  assert.ok(out.stats.interiorLots >= 1, `expected >= 1 interior Row-2 residential lot, got ${out.stats.interiorLots}`);
  assert.ok(out.lots.some(l => l.id.startsWith('sim_int_') && l.provenance === 'simulated'));
});

test('3. Apartment & Rusunami Compound Amenity Yards mount swimming pools, courts, cabanas & unified parked vehicles', () => {
  const quads = [], prims = [], walks = [];
  const bld = { addSiteQuad: (...a) => quads.push(a), addPrim: (...a) => prims.push(a) };
  const ctx = {
    WORLD_ANCHORS: {},
    worldSimRegistry: { emitWalkSurface: w => walks.push(w) },
    obstacleIndex: { inBld: () => false, roadNear: () => false },
  };
  const LIST = [
    { r: { id: 'apt_hi_1', n: 'Thamrin Residence Tower A', t: 'apartments', h: 42 }, typ: 'apartemen', mh: 0, ring: [[0, 0], [24, 0], [24, 18], [0, 18]] },
    { r: { id: 'rusun_1', n: 'Rusunami Kebon Melati', t: 'apartments', h: 15 }, typ: 'apartemen', mh: 0, ring: [[100, 0], [124, 0], [124, 18], [100, 18]] },
  ];
  const stats = emitContextualOpenSpaceEnvironments({
    LIST,
    tpuClusters: [],
    openSpacePockets: [],
    getCellBuilder: () => bld,
    ctx,
  });
  assert.equal(stats.aptYardsMounted, 2);
  assert.ok(quads.length >= 5, 'must emit sun deck, turquoise pool, plaza & badminton court quads');
  assert.ok(walks.length === 2, 'must register walkable compound surfaces');
  const parked = ctx.WORLD_ANCHORS.parkedVehicles || [];
  assert.ok(parked.some(v => v.kind === 'mpvLux'), 'high-rise apartment yard must park unified mpvLux');
  assert.ok(parked.some(v => v.kind === 'moto'), 'rusunami yard must park unified moto');
});

test('4. Train station roofs remain solid opaque on zoom-in (zero cutaway discard)', async () => {
  const { patchStationRoof } = await import('../src/world/streetscape/station-roof.js');
  const sh = {
    vertexShader: '#include <common>\n#include <begin_vertex>',
    fragmentShader: '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <emissivemap_fragment>',
  };
  patchStationRoof(sh);
  assert.ok(!/\bdiscard\b/.test(sh.fragmentShader), 'station roof shader must not discard fragments on zoom-in');
  assert.ok(!/cutRadius/.test(sh.fragmentShader), 'station roof shader must not compute zoom-in cutRadius');
  assert.ok(/tileUV/.test(sh.fragmentShader), 'station roof clay tile relief must remain intact');
});
