/**
 * Full Sandbox Migration Verification Suite:
 *  1. 24 Low-Poly Canonical Indonesian Architectural Archetypes + Rumah Tumbuh + Rear Micro-Detail Diet
 *  2. Inner L/U-Courtyard School Detector (verified on REAL SMPN 70 Jakarta `w155102303`!) & TPU Karet Bivak Kit
 *  3. Unified Spatial Awareness Layer (Smart Objects + 16m Influence Map + Rain/Disaster Shelter Value)
 *  4. 5-Tier Jakarta Road Intelligence (Gang/Alley Network + Dynamic Edge Cost for rain/CFD/debris/congestion)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

import {
  ARCHETYPE_CATALOG,
  isLowPolyArchetypeEligible,
  assignLowPolyArchetype,
  shouldSkipRearMicroDetail,
} from '../src/world/buildings/instanced-archetypes.js';
import {
  detectInnerCourtyard,
  emitInnerCourtyardSchoolKit,
  buildTpuCemeteryPlotClusters,
} from '../src/world/buildings/tpu-rth-kits.js';
import { createSmartObjectAndInfluenceSystem } from '../src/sim/spatial/smart-object-grid.js';
import {
  ROAD_TIER,
  classifyJakartaRoadTier,
  computeDynamicEdgeCost,
  createRoadIntelligence,
} from '../src/sim/spatial/road-dynamic-cost.js';
import { seedVerifiedServiceStations } from '../src/data/public-facilities-registry.js';

function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

test('1. 24 Low-Poly Indonesian Archetypes cover all 4 generic typologies, assign Rumah Tumbuh, and prune rear micro-detail', () => {
  assert.equal(ARCHETYPE_CATALOG.length, 24);
  const ring = [[0, 0], [8, 0], [8, 9], [0, 9]];
  const rec = { id: 'w_house_generic', h: 7.2, fl: 3.3, rf: 0, st: 0 };
  assert.equal(isLowPolyArchetypeEligible(rec, ring, 72, 'rumah'), true);
  // Named landmarks or civic buildings must NEVER be downgraded to generic low-poly archetypes
  assert.equal(isLowPolyArchetypeEligible({ id: 'w_named', n: 'Hotel Indonesia', h: 12 }, ring, 72, 'komersial'), false);
  assert.equal(isLowPolyArchetypeEligible({ id: 'w_civic', h: 8, _parcelCivicKind: 2 }, ring, 72, 'rumah'), false);

  const arch = assignLowPolyArchetype(rec, 'rumah', 42, 72);
  assert.ok(arch && rec._lowPolyArchetype === arch.id);
  assert.ok(rec._mixedUseStack && rec._mixedUseStack.ground && rec._mixedUseStack.upper);
  // Rear non-corner edge skips micro-detail; front & corner keep full fidelity
  assert.equal(shouldSkipRearMicroDetail(rec, true, false), false);
  assert.equal(shouldSkipRearMicroDetail(rec, false, true), false);
  assert.equal(shouldSkipRearMicroDetail(rec, false, false), true);

  // Kampung front_only skips even secondary edges while keeping front entrance crisp
  const kp = { id: 'w_kp', h: 6.8, fl: 3.1, rf: 0, st: 0 };
  assignLowPolyArchetype(kp, 'kampung', 19, 48);
  assert.equal(shouldSkipRearMicroDetail(kp, true, false), false);
  assert.equal(shouldSkipRearMicroDetail(kp, false, true), true);
});

test('2. Inner L-Courtyard Detector finds SMPN 70 Jakarta (w155102303) courtyard and TPU Karet Bivak emits road-safe clusters', () => {
  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));
  const Qd = world[0].q || 0.5;
  const smpn = world.find(x => x.id === 'w155102303');
  assert.ok(smpn && smpn.r?.[0], 'SMPN 70 Jakarta must exist in world.json.gz');
  const ring = [];
  for (let i = 0; i < smpn.r[0].length; i += 2) ring.push([smpn.r[0][i] * Qd, smpn.r[0][i + 1] * Qd]);

  const ct = detectInnerCourtyard(ring, 7.5, 5.5);
  assert.ok(ct && ct.width >= 7.5 && ct.depth >= 5.5, `must detect concave L-courtyard inside SMPN 70 Jakarta (got ${JSON.stringify(ct)})`);

  const quads = [], prims = [], walks = [];
  const ctx = {
    WORLD_ANCHORS: {},
    worldSimRegistry: { emitWalkSurface: w => walks.push(w) },
  };
  const bld = { addSiteQuad: (...a) => quads.push(a), addPrim: (...a) => prims.push(a) };
  const emitted = emitInnerCourtyardSchoolKit({ B: { r: smpn, top: ring, mh: 0 }, bld, ctx });
  assert.equal(emitted, true);
  assert.ok(quads.length >= 6, 'must emit paved assembly yard + green sports court + white lines');
  assert.equal(prims.filter(p => p[0] === 'basketHoop').length, 2, 'must emit twin basketball hoops');
  assert.equal(ctx.WORLD_ANCHORS.seats.length, 2, 'must register courtyard benches');
  assert.equal(walks.length, 1, 'must register walkable courtyard surface');

  // TPU Karet Bivak cemetery plot clusters + resting benches
  const REC = { a: world.filter(x => x.k === 'a') };
  const tpu = buildTpuCemeteryPlotClusters({ REC, Qd, ctx });
  assert.ok(tpu.clusters.length >= 20, `expected >= 20 TPU Karet Bivak plot clusters, got ${tpu.clusters.length}`);
  assert.ok(tpu.benches.length >= 3);
});

test('3. Smart Object Registry + 16m Influence Map & Shelter Grid answer spatial queries deterministically', () => {
  const sa = createSmartObjectAndInfluenceSystem({ slab: [-4450, -1985, 1185, 7150] });
  const ctx = {
    WORLD_ANCHORS: { seats: [{ x: -1000, z: 250, source: 'test_park' }] },
    worldSimRegistry: {
      portals: [
        { id: 'w_warung_1', owner: 'w_warung_1', kind: 'warung', x: -1010, z: 260, outX: -1010, outZ: 262 },
        { id: 'w_mall_1', owner: 'w_mall_1', kind: 'mall_lobby', x: -950, z: 260, outX: -950, outZ: 262 },
      ],
    },
  };
  seedVerifiedServiceStations(ctx);
  const info = sa.hydrateFromWorld(ctx);
  assert.ok(info.smartObjects >= 500, `expected >= 500 hydrated smart objects, got ${info.smartObjects}`);
  assert.ok(info.shelteredCells > 100);

  // Open-hours & action matching: warung serves coffee at 08:00, mall is closed at 08:00
  const coffee = sa.queryNearestSmartObject(-1008, 260, 'buy_coffee', 8, 80);
  assert.ok(coffee && coffee.object.id === 'so_p_w_warung_1');
  assert.equal(sa.queryNearestSmartObject(-950, 262, 'shop', 8, 30), null, 'mall must be closed at 08:00');
  assert.ok(sa.queryNearestSmartObject(-950, 262, 'shop', 14, 30), 'mall must be open at 14:00');

  // Capacity reservation & release
  assert.equal(sa.reserveSlot('so_seat_0'), true);
  assert.equal(sa.reserveSlot('so_seat_0'), true);
  assert.equal(sa.reserveSlot('so_seat_0'), false, 'bench capacity 2 must block 3rd occupant');
  assert.equal(sa.releaseSlot('so_seat_0'), true);
  assert.equal(sa.reserveSlot('so_seat_0'), true);

  // Hazard avoidance in shelter search
  sa.stampHazard(-1010, 262, 24, 0.95);
  const shelter = sa.findBestShelter(-980, 262, 90);
  assert.ok(shelter && shelter.x > -990, 'shelter search must prefer safe mall shelter over hazard-stamped warung');
});

test('4. 5-Tier Jakarta Road Intelligence enforces Gang/Alley mode access & Dynamic Edge Cost rerouting', () => {
  const gang = classifyJakartaRoadTier('residential', 2.2);
  assert.equal(gang.tier, ROAD_TIER.GANG_ALLEY);
  assert.equal(gang.access.car, false, 'cars forbidden in <3m Jakarta gang');
  assert.equal(gang.access.moto, true, 'motorbikes allowed in Jakarta gang');
  assert.equal(gang.access.ped, true, 'pedestrians allowed in Jakarta gang');

  const busway = classifyJakartaRoadTier('busway', 3.5);
  assert.equal(busway.access.bus, true);
  assert.equal(busway.access.car, false);

  const edge = { cls: 'primary', widthM: 10, lengthM: 120, isCfd: true, congestion: 0.1, floodDepthM: 0, damage: 0, blocked: false };
  const dryCost = computeDynamicEdgeCost(edge, 'car', { rainIntensity: 0, cfdActive: false });
  const rainCost = computeDynamicEdgeCost(edge, 'car', { rainIntensity: 0.9, cfdActive: false });
  assert.ok(rainCost > dryCost, 'heavy rain must increase dynamic edge cost');
  assert.equal(computeDynamicEdgeCost(edge, 'car', { cfdActive: true }), Infinity, 'CFD must block private cars');
  assert.ok(Number.isFinite(computeDynamicEdgeCost(edge, 'bus', { cfdActive: true })), 'CFD must keep TransJakarta bus open');
  assert.equal(computeDynamicEdgeCost({ ...edge, blocked: true }, 'car', {}), Infinity, 'debris blockage must force reroute');

  // Verify live creation over real world.json.gz roads
  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));
  const ri = createRoadIntelligence(world.filter(x => x.k === 'r'), world[0].q || 0.5);
  const aud = ri.audit();
  assert.ok(aud.totalEdges > 10000, `expected > 10k road edges, got ${aud.totalEdges}`);
  assert.ok(aud.gangEdges > 100, `expected > 100 Jakarta gang/alley edges, got ${aud.gangEdges}`);

  // Determinism guard
  for (const fp of [
    'src/world/buildings/instanced-archetypes.js',
    'src/world/buildings/tpu-rth-kits.js',
    'src/sim/spatial/smart-object-grid.js',
    'src/sim/spatial/road-dynamic-cost.js',
  ]) {
    assert.doesNotMatch(stripJsComments(fs.readFileSync(fp, 'utf8')), /\bMath\.random\s*\(/, `Math.random() forbidden in ${fp}`);
  }
});
