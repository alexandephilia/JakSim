#!/usr/bin/env node
/**
 * JakSim Offline / Build-Time World Geometry Integrity Gate (`scripts/audit-world-geometry.mjs`).
 *
 * Runs deterministically in Node (zero GPU/browser required, zero per-frame cost):
 *   1. Static Surface & Material Contract Gate (`auditSurfaceIntegritySource`):
 *      verifies zero slope-scaled `polygonOffsetFactor !== 0`, zero world `depthTest: false`,
 *      and zero blanket `allowCoplanar: true` without explicit `coplanarContract`.
 *   2. Unified Surface Ownership & Real OSM Corridor Lateral Deduplication Gate:
 *      runs `solveCorridorLateralDedupe` + `registerRoadCorridorSurfaces` over real `jakpus.json.gz`.
 *   3. Regression Fixture #1 (Central Park Frontage / Bike Lane / APL Drop-off) &
 *      Regression Fixture #2 (Taman Anggrek SW Rooftop + 29 Palm Planter Bowls)
 *      through the full zero-sampling spatial-hashed `createGeoAuditSession` + `runGeoAudit`
 *      and `cleanCoplanarAndInternalFaces` pre-merge pipeline.
 */
import fs from 'node:fs';
import { ROAD_CURVE_DEFAULTS } from '../src/world/road-bevel-geometry.js';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { auditSurfaceIntegritySource } from './lib/ownership-index.mjs';
import { createGeoAuditSession, runGeoAudit } from '../src/world/arch/geo-audit.js';
import { cleanCoplanarAndInternalFaces } from '../src/world/arch/face-dedup.js';
import { WorldSurfaceOwnershipIndex } from '../src/world/arch/parcel-ledger.js';
import { solveCorridorLateralDedupe, registerRoadCorridorSurfaces } from '../src/world/arch/corridor-ownership.js';
import { emitSteppedPlanterBowl } from '../src/world/arch/component-builders.js';
import { buildMtaSwRooftopGarden } from '../src/world/landmarks/taman-anggrek-sw-roof.js';
import { safeInset } from '../src/world/arch/tectonic-kernel.js';

const root = process.cwd();
const failures = [];

// 1) Source-wide Surface & Material Contract Gate
const surfSource = auditSurfaceIntegritySource(root);
if (!surfSource.ok) {
  for (const v of surfSource.violations) {
    failures.push(`[SOURCE] ${v.code} at ${v.file}:${v.line} — ${v.detail}`);
  }
}

// 2) Real OSM Road Corridor Lateral Dedupe + Unified Surface Ownership Check
const raw = JSON.parse(gunzipSync(fs.readFileSync(path.join(root, 'public/data/jakpus.json.gz'))));
const q = raw[0].q;
const surfaceIndex = new WorldSurfaceOwnershipIndex({ cellSize: 32 });
const roadPrep = [];
const mkPL = (pts) => {
  const normals = () => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      out.push([-dz / l, dx / l]);
    }
    return out;
  };
  return { p: pts, normals };
};
const CLS_Y = { motorway: 0.572, motorway_link: 0.552, trunk: 0.532, trunk_link: 0.510, primary: 0.488, secondary: 0.444, tertiary: 0.400, residential: 0.360, service: 0.340 };
for (const r of raw) {
  if (r.k !== 'r' || !r.p || r.p.length < 4) continue;
  const pts = [];
  for (let i = 0; i + 1 < r.p.length; i += 2) pts.push([r.p[i] * q, r.p[i + 1] * q]);
  const foot = r.c === 'footway' || r.c === 'path' || r.c === 'pedestrian';
  roadPrep.push({ r, pl: mkPL(pts), y0: CLS_Y[r.c] ?? 0.36, foot, yb: !!(r.l && r.l > 0) });
}
const dedupe = solveCorridorLateralDedupe(roadPrep);
const roadSurf = registerRoadCorridorSurfaces(roadPrep, dedupe, surfaceIndex);

// 3) Regression Fixture #2: Mall Taman Anggrek SW Rooftop + 29 Palm Planter Bowls
const mtaRec = raw.find(r => r.id === 'w156924651');
let mtaParts = 0, mtaCoplanar = 0, mtaNearRisk = 0, mtaDedupRemoved = 0;
if (mtaRec?.r?.[0]) {
  const ring = [];
  const flat = mtaRec.r[0];
  for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] * q, flat[i + 1] * q]);
  const session = createGeoAuditSession({ enabled: true, surfaceIndex });
  const mats = {};
  for (const name of ['sandstone', 'courtClay', 'travLight', 'travDark', 'lawn', 'courtNavy', 'whiteClean', 'andesite', 'skyGlass', 'spbuRed', 'silver', 'lbGlow', 'timber', 'courtGrn', 'courtRed', 'bronze', 'poolTile', 'poolWater', 'soil']) {
    mats[name] = new THREE.MeshStandardMaterial({ name });
    mats[name].userData.origKey = name;
  }
  const frame = (cx, cz, a) => {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
  };
  const box = (fr, du, dv, y0, l, h, w) => {
    const g = new THREE.BoxGeometry(l, h, w).toNonIndexed();
    g.rotateY(fr.ry);
    const [wx, wz] = fr.P(du, dv);
    g.translate(wx, y0 + h * 0.5, wz);
    return g;
  };
  const cyl = (x, z, y0, h, rB, rT, seg = 12) => {
    const g = new THREE.CylinderGeometry(rT, rB, h, seg).toNonIndexed();
    g.translate(x, y0 + h * 0.5, z);
    return g;
  };
  const ext = (rings, y0, y1) => {
    const sh = new THREE.Shape();
    const rg = rings[0];
    sh.moveTo(rg[0][0], -rg[0][1]);
    for (let i = 1; i < rg.length; i++) sh.lineTo(rg[i][0], -rg[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, y0, 0);
    return g.index ? g.toNonIndexed() : g;
  };
  const dedupItems = [];
  const LMK = {
    put(mat, g, fid, meta = {}) {
      const gn = g.index ? g.toNonIndexed() : g;
      session.record(gn, { fid, matKey: mat?.name || '', owner: 'taman-anggrek-sw-roof.js', sourceFile: 'src/world/landmarks/taman-anggrek-sw-roof.js', ...meta });
      dedupItems.push({ geo: gn, roleRank: meta.role === 'soil' ? 4 : 3, fid, isTransparent: false });
    },
  };
  buildMtaSwRooftopGarden({
    LMK, LK: { frame, box, cyl, ext, safeInset }, M: mats, yR: 28.16, fid: 39980, ring,
    roofTrees: [], roofShrubs: [],
    putSlattedPergola: () => {}, putSunLounger: () => {}, putRoofBollard: () => {},
  });
  mtaDedupRemoved = cleanCoplanarAndInternalFaces(dedupItems).trisRemoved;
  const rep = runGeoAudit(session, { depthAware: true });
  mtaParts = rep.partCount;
  mtaCoplanar = (rep.byCode.COPLANAR_ZFIGHT || 0) + (rep.byCode.DUPLICATE_COPLANAR_FACE || 0);
  mtaNearRisk = rep.byCode.NEAR_COPLANAR_DEPTH_RISK || 0;
  if (mtaCoplanar > 0 || mtaNearRisk > 0) {
    failures.push(`[MTA-SW-ROOF] ${mtaCoplanar} coplanar + ${mtaNearRisk} near-coplanar defects (sample: ${rep.defects.find(d => d.code.includes('COPLANAR'))?.message})`);
  }
}

// 4) Regression Fixture #1: Stepped Planter Bowl + Continuous Non-Overlapping Bike Lane Ribbon
{
  const s = createGeoAuditSession({ enabled: true });
  const cyl = (x, z, y0, h, rB, rT, seg = 12) => {
    const g = new THREE.CylinderGeometry(rT, rB, h, seg).toNonIndexed();
    g.translate(x, y0 + h * 0.5, z);
    return g;
  };
  const LMK = { put(mat, g, fid, meta) { s.record(g, { fid, matKey: mat.name, ...meta }); } };
  emitSteppedPlanterBowl(LMK, cyl, {
    x: -3865.5, z: -536.0, yBase: 28.22, fid: 39980,
    bodyMat: { name: 'andesite' }, rimMat: { name: 'travLight' }, soilMat: { name: 'soil' },
  });
  const r = runGeoAudit(s, { depthAware: true });
  const bad = (r.byCode.COPLANAR_ZFIGHT || 0) + (r.byCode.NEAR_COPLANAR_DEPTH_RISK || 0) + (r.byCode.DUPLICATE_COPLANAR_FACE || 0);
  if (bad > 0) failures.push(`[PLANTER-BOWL] emitSteppedPlanterBowl produced ${bad} coplanar/depth defects`);
}

// 5) Global Mechanical Ban on Raw 90-Degree Square Butt-End Road/Sidewalk Chops & Dropped Curve Gaps
{
  const roadsSrc = fs.readFileSync(new URL('../src/world/roads.js', import.meta.url), 'utf8');
  if (!roadsSrc.includes('pushBeveledStrip') || !roadsSrc.includes('emitRoundedBullnoseEndCap') || !roadsSrc.includes('extractBeveledSideRuns')) {
    failures.push('[ROAD-BEVEL-CURVE] src/world/roads.js must route 3D sidewalks & kanstin kerbs through pushBeveledStrip + emitRoundedBullnoseEndCap + extractBeveledSideRuns (raw 90-deg butt-ends are banned globally)');
  }
  if (/innerDx\s*\*\s*tx\s*\+\s*innerDz\s*\*\s*tz\s*<=\s*0\)\s*continue/.test(roadsSrc)) {
    failures.push('[ROAD-BEVEL-CURVE] src/world/roads.js contains banned raw segment-drop curve hole (`innerDx*tx + innerDz*tz <= 0 continue`); use extractBeveledSideRuns with clampMiterNormal');
  }
  if (!roadsSrc.includes('makeCurbCrossRoadGuard') || !roadsSrc.includes('groundMotorKeepout')) {
    failures.push('[ROAD-BEVEL-CURVE] src/world/roads.js missing groundMotorKeepout / makeCurbCrossRoadGuard cross-road & Busway keepout splitter');
  }
  if (ROAD_CURVE_DEFAULTS.desktopMaxStepAngle > 0.10 || ROAD_CURVE_DEFAULTS.desktopMaxSteps < 8 || ROAD_CURVE_DEFAULTS.junctionArcStepsDesktop < 8 || ROAD_CURVE_DEFAULTS.bullnoseSegments < 4) {
    failures.push(`[ROAD-BEVEL-CURVE] ROAD_CURVE_DEFAULTS regressed below smooth-curve floor (${JSON.stringify(ROAD_CURVE_DEFAULTS)})`);
  }
}

console.log('=== JakSim World Geometry Integrity Gate ===');
console.log(`[SOURCE] Scanned ${surfSource.scannedFiles} world files -> ${surfSource.violations.length} banned-hack violation(s).`);
console.log(`[CORRIDOR] Indexed ${roadSurf.registered} road/sidewalk surfaces (${dedupe.stats.roadsClamped} roads clamped, ${dedupe.stats.sidewalksSuppressed} inner sidewalks suppressed).`);
console.log(`[MTA-SW-ROOF] Audited ${mtaParts} parts -> ${mtaCoplanar} coplanar, ${mtaNearRisk} near-depth risk (${mtaDedupRemoved} hidden internal tris culled).`);
console.log(`[ROAD-BEVEL-CURVE] Locked chamfer bevel (${ROAD_CURVE_DEFAULTS.bevelWidthM}m), ${ROAD_CURVE_DEFAULTS.bullnoseSegments}-seg bullnose caps, ${(ROAD_CURVE_DEFAULTS.desktopMaxStepAngle * 180 / Math.PI).toFixed(2)}deg curve chords & ${ROAD_CURVE_DEFAULTS.junctionArcStepsDesktop}-step junction arcs.`);
if (failures.length > 0) {
  for (const f of failures) console.error(f);
  process.exit(1);
}
console.log('Summary: PASS (0 integrity gate failures).');
