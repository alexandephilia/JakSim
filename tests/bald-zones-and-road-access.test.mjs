import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { computeBuildingFrontPortal, PORTAL_SOURCE } from '../src/world/arch/parcel-portals.js';
import { emitInteriorGangAccessConnector } from '../src/world/arch/street-parcel-connector.js';
import { generateContextualZoneLots } from '../src/world/buildings/zone-block-fabric.js';
import { buildTpuCemeteryPlotClusters, emitContextualOpenSpaceEnvironments } from '../src/world/buildings/tpu-rth-kits.js';
import { createSmartObjectAndInfluenceSystem } from '../src/sim/spatial/smart-object-grid.js';

test('1. Non-canonical interior buildings orient portals toward nearest road (ROAD_ALIGNED_GANG)', () => {
  // Rectangular building 16m wide (N-S) x 8m deep (E-W); longest edges face West/East,
  // but the nearest street lies to the South (+Z). Road-aligned portal must face South!
  const ring = [[0, 0], [8, 0], [8, 16], [0, 16]];
  const blind = computeBuildingFrontPortal(ring, null, { typ: 'rumah', heightM: 6 });
  assert.equal(blind.primary.source, PORTAL_SOURCE.FALLBACK_LONGEST_EDGE);

  const aligned = computeBuildingFrontPortal(ring, null, {
    typ: 'rumah',
    heightM: 6,
    roadTarget: { x: 4, z: 28 },
  });
  assert.equal(aligned.primary.source, PORTAL_SOURCE.ROAD_ALIGNED_GANG);
  assert.ok(aligned.primary.nz > 0.8, `expected outward normal pointing South (+Z) toward road, got nz=${aligned.primary.nz}`);
});

test('2. Interior Gang Access publishes only a complete, already walkable path to an open road', () => {
  const quads = [], walks = [];
  const bld = { addSiteQuad: (...a) => quads.push(a) };
  const frame = {
    buildingId: 'w_interior_1',
    mh: 0,
    l: 8.0,
    trustedStreetFront: false,
    _streetBridged: false,
    n: [0,1],
    P: (u, o) => [u, o],
  };
  const ctx = {
    WORLD_ANCHORS: {},
    inBld: () => false,
    navWorld: {isSegmentWalkable: () => true},
    worldSimRegistry: { emitWalkSurface: w => walks.push(w) },
    roadIntel: {
      getRoad: () => ({c:'residential',foot:'yes'}),
      queryGroundRoad: () => ({
        projX: 4, projZ: 18, nx: 0, nz: -1, hw: 3.0, roadId: 'r_local_1',
      }),
    },
  };

  const res = emitInteriorGangAccessConnector({ r: { id: 'w_interior_1' } }, frame, bld, ctx);
  assert.equal(res.connected, true);
  assert.ok(res.spanM > 12 && res.spanM <= 15.0, `gang must stop before road asphalt (spanM=${res.spanM})`);
  assert.equal(quads.length, 1);
  assert.equal(walks.length, 0, 'never stamp unrelated diagonal bounding-box cells');
  assert.equal(ctx.WORLD_ANCHORS.parcelLinks[0].kind, 'gang_access');

  // A stopped short strip is not a road connection and must not be emitted.
  const quads2 = [];
  const frame2 = { ...frame, buildingId: 'w_interior_2', _streetBridged: false };
  const res2 = emitInteriorGangAccessConnector(
    { r: { id: 'w_interior_2' } },
    frame2,
    { addSiteQuad: (...a) => quads2.push(a) },
    ctx,
    { inBld: (_x, z) => z >= 5.5 && z <= 11.0 },
  );
  assert.deepEqual(res2, {connected:false,spanM:0});
  assert.equal(quads2.length,0);
  assert.equal(ctx.WORLD_ANCHORS.parcelLinks.length,1);
  for(const alt of [
    {...ctx, navWorld:{isSegmentWalkable:()=>false}},
    {...ctx,roadIntel:{...ctx.roadIntel,getRoad:()=>({c:'service',foot:'no'})}},
    {...ctx,roadIntel:{...ctx.roadIntel,isOnGroundCarriageway:(_x,z)=>z>6&&z<6.5}},
  ]) assert.equal(emitInteriorGangAccessConnector({r:{id:'negative'}},{...frame2},bld,alt).connected,false);
});

test('3. Expanded Zone Block Fabric populates both simulated lots and contextual open-space pockets across primary/local streets', () => {
  const REC = {
    b: [],
    w: [],
    a: [{ t: 'pk', r: [[-60, 20, -20, 20, -20, 60, -60, 60]] }],
    l: [],
    r: [
      { id: 'r_pri', c: 'primary', w: 12, p: [-100, 0, 100, 0] },
      { id: 'r_res', c: 'residential', w: 5, p: [-100, 80, 100, 80] },
    ],
  };
  const res = generateContextualZoneLots({
    REC,
    Qd: 1,
    slab: [-500, -500, 500, 500],
    zoneAt: () => 'mixed',
    cfg: { MAX_LOTS: 40, MAX_OPEN_POCKETS: 12 },
  });
  assert.ok(res.lots.length >= 10, `expected >= 10 generated lots, got ${res.lots.length}`);
  assert.ok(res.openSpacePockets.length >= 2, `expected >= 2 contextual open-space pockets, got ${res.openSpacePockets.length}`);
  assert.ok(res.lots.every(l => l.provenance === 'simulated' && l._simZoneLot === true));
  const kinds = new Set(res.openSpacePockets.map(p => p.kind));
  assert.ok(kinds.has('rptra_park') || kinds.has('parkir_umum') || kinds.has('sentra_pkl'));
});

test('4. Macro Open-Space Environments mount TPU Karet Bivak, SMPN 70 inner court (dodging annexes), RPTRA/Parkir/PKL & citywide Smart Objects', () => {
  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world-canonical.json.gz')));
  const Qd = world[0].q || 0.5;
  const smpn = world.find(x => x && x.id === 'w155102303');
  assert.ok(smpn, 'SMPN 70 Jakarta must exist in world-canonical.json.gz');
  const ring = [];
  for (let i = 0; i < smpn.r[0].length; i += 2) ring.push([smpn.r[0][i] * Qd, smpn.r[0][i + 1] * Qd]);

  // Real annex bounding boxes inside SMPN 70 compound
  const annexes = ['w499209585', 'w499209586'].map(id => {
    const o = world.find(x => x && x.id === id);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < o.r[0].length; i += 2) {
      const x = o.r[0][i] * Qd, z = o.r[0][i + 1] * Qd;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    return { x0, x1, z0, z1 };
  });

  const spatial = createSmartObjectAndInfluenceSystem();
  const quads = [], prims = [], walks = [];
  const bld = { addSiteQuad: (...a) => quads.push(a), addPrim: (...a) => prims.push(a) };
  const ctx = {
    WORLD_ANCHORS: {},
    spatialAwareness: spatial,
    obstacleIndex: {
      inBld: (px, pz, pad = 0) => annexes.some(a => px >= a.x0 - pad && px <= a.x1 + pad && pz >= a.z0 - pad && pz <= a.z1 + pad),
      roadNear: () => false,
    },
    worldSimRegistry: {
      emitWalkSurface: w => walks.push(w),
      buildingPortals: {
        count: 3,
        outX: new Float32Array([10, 20, 30]),
        outZ: new Float32Array([10, 20, 30]),
        kind: new Uint8Array([1, 2, 0]),
        source: new Uint8Array([1, 1, 4]),
      },
    },
  };

  const tpu = buildTpuCemeteryPlotClusters({ REC: { a: [] }, Qd, ctx });
  assert.ok(tpu.clusters.length >= 20);

  const stats = emitContextualOpenSpaceEnvironments({
    LIST: [{ r: smpn, ring, mh: 0, typ: 'institusi' }],
    tpuClusters: tpu.clusters.slice(0, 12),
    openSpacePockets: [
      { id: 'p_rptra', kind: 'rptra_park', x: 100, z: 100, ang: 0, w: 12, d: 10 },
      { id: 'p_parkir', kind: 'parkir_umum', x: 200, z: 200, ang: 0, w: 12, d: 10 },
      { id: 'p_pkl', kind: 'sentra_pkl', x: 300, z: 300, ang: 0, w: 12, d: 10 },
    ],
    getCellBuilder: () => bld,
    ctx,
  });

  assert.equal(stats.tpuMounted, 12);
  assert.equal(stats.schoolCourtsMounted, 1);
  assert.equal(stats.openPocketsMounted, 3);
  assert.ok(prims.filter(p => p[0] === 'basketHoop').length === 2, 'SMPN 70 must emit 2 3D basketball hoops');
  assert.ok((ctx.WORLD_ANCHORS.parkedVehicles || []).length >= 3, 'parkir_umum must park unified fleet vehicles via parkVehicle');
  assert.ok(prims.some(p => p[0] === 'cafePatioCluster'), 'sentra_pkl must emit seating cluster');

  const audit = spatial.hydrateFromWorld(ctx);
  assert.ok(audit.smartObjects >= 10, `expected post-portal hydration to populate Smart Objects (got ${audit.smartObjects})`);
  assert.ok(audit.shelteredCells > 0);
});
