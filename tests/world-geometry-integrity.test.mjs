import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  createGeoAuditSession,
  runGeoAudit,
  auditCoplanarZFight,
  auditMaterialContracts,
  auditSceneGeometry,
} from '../src/world/arch/geo-audit.js';
import {
  COPLANAR_CONTRACTS,
  WorldSurfaceOwnershipIndex,
  computeDepthSafeSeparationM,
} from '../src/world/arch/parcel-ledger.js';
import { cleanCoplanarAndInternalFaces } from '../src/world/arch/face-dedup.js';
import { emitSteppedPlanterBowl } from '../src/world/arch/component-builders.js';
import { auditSurfaceIntegritySource } from '../scripts/lib/ownership-index.mjs';

function makeBox(w, h, d, cx, cy, cz) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(cx, cy, cz);
  return g;
}

test('Zero triangle sampling blind spot: detects duplicate coplanar face at triangle #5001 (past old 4096/512 caps)', () => {
  // Build a non-indexed mesh with >5000 valid non-overlapping triangles + 1 duplicate coplanar face at the very end!
  const nGrid = 51; // 51*51*2 = 5202 triangles!
  const coords = [];
  for (let gx = 0; gx < nGrid; gx++) {
    for (let gz = 0; gz < nGrid; gz++) {
      const x0 = gx * 2, z0 = gz * 2;
      coords.push(x0, 0, z0, x0, 0, z0 + 1.8, x0 + 1.8, 0, z0);
      coords.push(x0 + 1.8, 0, z0, x0, 0, z0 + 1.8, x0 + 1.8, 0, z0 + 1.8);
    }
  }
  // Inject a duplicate coplanar face overlapping the final cell (#5201)
  coords.push(100, 0.002, 100, 100, 0.002, 101.8, 101.8, 0.002, 100);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));

  const session = createGeoAuditSession({ enabled: true });
  session.record(geo, { id: 'giant_plaza', role: 'ground', owner: 'test' });
  const defects = auditCoplanarZFight(session.parts);
  assert.ok(defects.some(d => d.code === 'DUPLICATE_COPLANAR_FACE' && d.partId === 'giant_plaza'),
    `Expected DUPLICATE_COPLANAR_FACE on 5203-tri mesh, got: ${JSON.stringify(defects)}`);
});

test('Depth-precision-aware gate catches asymmetric rangka/macro bucket depth-inversion risk (Taman Anggrek palm pot root cause)', () => {
  const session = createGeoAuditSession({ enabled: true });
  // Rim promoted into rangka (+0.036m view shift) vs soil 0.045m above it in macroCells -> depth inversion at oblique diorama angle!
  session.record(makeBox(3.0, 0.08, 3.0, 0, 28.62, 0), {
    id: 'pot_rim', role: 'planter_rim', matKey: 'travLight', rangkaBucket: 'rangka',
    polygonOffset: [0, -3.5], owner: 'mta_roof', sourceFile: 'taman-anggrek-trisakti.js',
  });
  session.record(makeBox(2.4, 0.08, 2.4, 0, 28.665, 0), {
    id: 'pot_soil', role: 'soil', matKey: 'soil', rangkaBucket: 'macro',
    polygonOffset: [0, -2.0], owner: 'mta_roof', sourceFile: 'taman-anggrek-trisakti.js',
  });

  const safeSep = computeDepthSafeSeparationM({ rangkaBucketA: 'rangka', rangkaBucketB: 'macro', polygonOffsetA: [0, -3.5], polygonOffsetB: [0, -2.0] });
  assert.ok(safeSep > 0.09, `Expected asymmetric rangka safe separation > 0.09m, got ${safeSep}`);

  const defects = auditCoplanarZFight(session.parts, { depthAware: true });
  assert.ok(defects.some(d => d.code === 'NEAR_COPLANAR_DEPTH_RISK' && d.owner === 'mta_roof' && d.sourceFile === 'taman-anggrek-trisakti.js'),
    `Expected NEAR_COPLANAR_DEPTH_RISK with provenance, got: ${JSON.stringify(defects)}`);
});

test('Blanket allowCoplanar:true is rejected while explicit semantic contracts pass cleanly', () => {
  const sBad = createGeoAuditSession({ enabled: true });
  sBad.record(makeBox(4, 0.1, 4, 0, 0.05, 0), { id: 'slab_a', allowCoplanar: true });
  sBad.record(makeBox(4, 0.1, 4, 0, 0.05, 0), { id: 'slab_b' });
  const rBad = runGeoAudit(sBad);
  assert.ok(rBad.byCode.UNCONTRACTED_COPLANAR_EXEMPTION >= 1, 'Blanket allowCoplanar:true must trigger UNCONTRACTED_COPLANAR_EXEMPTION');
  assert.ok(rBad.byCode.COPLANAR_ZFIGHT >= 1, 'Uncontracted allowCoplanar must NOT silence COPLANAR_ZFIGHT');

  // Explicit transparent_overlay contract over opaque host -> clean!
  const sGood = createGeoAuditSession({ enabled: true });
  const host = sGood.record(makeBox(4, 0.1, 4, 0, 0.05, 0), { id: 'road_host', role: 'road' });
  sGood.record(makeBox(3, 0.02, 3, 0, 0.105, 0), {
    id: 'road_decal', role: 'decal', transparent: true, depthWrite: false,
    coplanarContract: COPLANAR_CONTRACTS.TRANSPARENT_OVERLAY, hostSurfaceId: host.surfaceId,
  });
  assert.equal(auditCoplanarZFight(sGood.parts).length, 0);
  assert.equal(auditMaterialContracts(sGood.parts).length, 0);
});

test('Material contract gate bans slope-scaled polygonOffsetFactor !== 0 and world depthTest:false', () => {
  const s = createGeoAuditSession({ enabled: true });
  s.record(makeBox(4, 0.1, 4, 0, 0.55, 0), { id: 'bad_bike', matKey: 'spBikeGrn', polygonOffset: [-2, 0] });
  s.record(makeBox(4, 0.1, 4, 10, 0.55, 0), { id: 'bad_dt', matKey: 'opaqueWall', depthTest: false });
  const mDef = auditMaterialContracts(s.parts);
  assert.ok(mDef.some(d => d.code === 'BANNED_SLOPE_POLYGON_OFFSET' && d.partId === 'bad_bike'));
  assert.ok(mDef.some(d => d.code === 'BANNED_DEPTH_TEST_DISABLED' && d.partId === 'bad_dt'));
});

test('face-dedup cleans fid=-1 streetscape/corridor overlaps & intra-part duplicate triangles', () => {
  // Two fid=-1 corridor slabs sharing y=0.56 top face: higher-rank slab occludes smaller lower-rank slab
  const gA = makeBox(6, 0.02, 2, 0, 0.555, 0);
  const gB = makeBox(4, 0.02, 1.8, 0, 0.55, 0);
  const items = [
    { geo: gA, roleRank: 5, fid: -1, isTransparent: false },
    { geo: gB, roleRank: 1, fid: -1, isTransparent: false },
  ];
  const st = cleanCoplanarAndInternalFaces(items);
  assert.ok(st.coplanarCulled > 0, `Expected fid=-1 coplanar culling, got ${JSON.stringify(st)}`);

  // Intra-part duplicate triangles inside single geometry
  const gDup = new THREE.BufferGeometry();
  gDup.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 1, 0, 0, 1, 2, 2, 1, 0,
    0, 1, 0, 0, 1, 2, 2, 1, 0,
  ], 3));
  const stDup = cleanCoplanarAndInternalFaces([{ geo: gDup, roleRank: 3, fid: -1, isTransparent: false }]);
  assert.equal(stDup.selfDupCulled, 1, 'Expected exact intra-part duplicate triangle to be culled');
  assert.equal(gDup.attributes.position.count, 3);
});

test('Unified WorldSurfaceOwnershipIndex detects cross-system road vs apron surface overlaps', () => {
  const idx = new WorldSurfaceOwnershipIndex({ cellSize: 32 });
  idx.claim({ domain: 'road_carriageway', featureId: 'w320147640', owner: 'roads.js', sourceFile: 'src/world/roads.js', x0: -3960, x1: -3920, z0: -860, z1: -800, yMin: 0.50, yMax: 0.532 });
  const res = idx.claim({ domain: 'parcel_apron', featureId: 'bad_apron', owner: 'podomoro-city.js', sourceFile: 'src/world/landmarks/podomoro-city.js', x0: -3950, x1: -3930, z0: -840, z1: -810, yMin: 0.0, yMax: 0.530 });
  assert.ok(res.conflicts.some(c => c.code === 'CROSS_SYSTEM_SURFACE_OVERLAP' && c.otherOwner === 'roads.js'));
});

test('Regression Fixture #2: emitSteppedPlanterBowl emits 0 coplanar/depth-risk defects and unifies macro bucket', () => {
  const s = createGeoAuditSession({ enabled: true });
  const cyl = (x, z, y0, h, rB, rT, seg = 12) => {
    const g = new THREE.CylinderGeometry(rT, rB, h, seg).toNonIndexed();
    g.translate(x, y0 + h * 0.5, z);
    return g;
  };
  const captured = [];
  const LMK = {
    put(mat, g, fid, meta) {
      captured.push(meta);
      s.record(g, { fid, matKey: mat.name, rangkaBucket: meta.keepMacro ? 'macro' : 'rangka', ...meta });
    },
  };
  const yTop = emitSteppedPlanterBowl(LMK, cyl, {
    x: -3976.5, z: -534.0, yBase: 28.22, fid: 39980,
    bodyMat: { name: 'andesite' }, rimMat: { name: 'travLight' }, soilMat: { name: 'soil' },
  });
  assert.ok(yTop > 28.95);
  assert.ok(captured.every(m => m.keepMacro === true), 'All planter bowl components must share keepMacro:true');
  const rep = runGeoAudit(s, { depthAware: true });
  assert.equal(rep.byCode.COPLANAR_ZFIGHT || 0, 0);
  assert.equal(rep.byCode.NEAR_COPLANAR_DEPTH_RISK || 0, 0);
  assert.equal(rep.byCode.DUPLICATE_COPLANAR_FACE || 0, 0);
});

test('Regression Fixture #1 & Repo-Wide Integrity Gate: zero banned polygonOffsetFactor/depthTest/allowCoplanar hacks in src/world/**', () => {
  const srcGate = auditSurfaceIntegritySource(process.cwd());
  assert.equal(srcGate.ok, true, `Found banned world geometry hacks: ${JSON.stringify(srcGate.violations, null, 2)}`);

  const sp = fs.readFileSync('src/world/landmarks/sparman-central-park-corridor.js', 'utf8');
  assert.match(sp, /mkContinuousRibbonPoly/, 'Central Park S. Parman bike lane must emit a continuous non-overlapping polyline ribbon');
  assert.doesNotMatch(sp, /box\(fB,\s*0,\s*0,\s*0\.546,\s*L\s*\+\s*0\.12/, 'Overlapping L+0.12 bike lane boxes must stay removed');

  const tk = fs.readFileSync('src/world/landmarks/toolkit.js', 'utf8');
  assert.match(tk, /minXZ\s*>=\s*6\.0/, 'toolkit.js isRingBand must require minXZ >= 6.0 so rooftop planters are never promoted to rangka');
  assert.match(tk, /isFlatHorizCap/, 'toolkit.js isMicro must exclude wide flat horizontal caps from asymmetric rangka view-bias');
});

test('Cross-system auditSceneGeometry catches coplanar meshes across independent scene objects', () => {
  const scene = new THREE.Scene();
  const m1 = new THREE.Mesh(makeBox(10, 0.2, 10, 0, 0.4, 0), new THREE.MeshStandardMaterial({ name: 'roadAsph' }));
  m1.name = 'road_mesh';
  const m2 = new THREE.Mesh(makeBox(8, 0.2, 8, 0, 0.41, 0), new THREE.MeshStandardMaterial({ name: 'apronConc' }));
  m2.name = 'apron_mesh';
  scene.add(m1, m2);
  scene.updateMatrixWorld(true);
  const rep = auditSceneGeometry(scene, { bounds: { x0: -10, x1: 10, z0: -10, z1: 10 } });
  assert.ok(rep.byCode.COPLANAR_ZFIGHT >= 1, `Expected cross-system scene COPLANAR_ZFIGHT, got ${JSON.stringify(rep)}`);
});
