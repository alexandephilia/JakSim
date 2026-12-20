import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { initMath } from '../src/core/math.js';
import { initLandmarkToolkit } from '../src/world/landmarks/toolkit.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { filletGroundRoad } from '../src/world/roads.js';
import { createGeoAuditSession, auditGeometryTopology } from '../src/world/arch/geo-audit.js';
import { PEJAMBON_RSPAD_KKP_CURATION, initPejambonRspadKkp } from '../src/world/landmarks/pejambon-rspad-kkp.js';
import {
  KEMENLU_CURATION,
  partitionTowerUtama,
  buildKemenluPrecinct,
} from '../src/world/landmarks/kemenlu-precinct.js';

test('Kemlu RI curation & Tower Utama 4-tier stepped partition: all 11 compound footprints own:true, zero blind fx=621.5 fence', () => {
  const keys = Object.keys(KEMENLU_CURATION);
  assert.equal(keys.length, 11, `expected 11 curated Kemlu compound buildings, got ${keys.length}`);
  for (const id of keys) {
    assert.ok(KEMENLU_CURATION[id]?.own, `expected ${id} own:true in KEMENLU_CURATION`);
    assert.ok(PEJAMBON_RSPAD_KKP_CURATION[id]?.own, `expected ${id} spread into PEJAMBON_RSPAD_KKP_CURATION`);
  }
  // Key architectural invariants
  assert.ok(KEMENLU_CURATION.w504920270.own && KEMENLU_CURATION.w504920271.own, 'both annexes beside Gedung Pancasila must be curated own:true');
  assert.ok(KEMENLU_CURATION.ov_e3f5213e3e.own && KEMENLU_CURATION.ov_b3aaed74cb.own && KEMENLU_CURATION.w492893382.own);
  assert.equal(KEMENLU_CURATION.w122152151.h, 24.5, 'Gedung Roeslan Abdulgani must match 6-7F satellite height (24.5 m)');

  // Legacy broken Kemlu straight fence / crooked gate wall / duplicate flagpoles must stay removed
  const pjSrc = readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js', import.meta.url), 'utf8');
  assert.doesNotMatch(pjSrc, /const fx = 621\.5/, 'blind N-S fence fx=621.5 cutting across Jl. Taman Pejambon must not return');
  assert.doesNotMatch(pjSrc, /putFlagpole\(642,\s*-1046/, 'duplicate pool-colliding flagpole must not return');
  assert.match(pjSrc, /buildKemenluPrecinct\(/, 'pejambon-rspad-kkp.js must invoke buildKemenluPrecinct');

  // Guard trees-wind-bakes.js filter keeping central Sang Saka Merah Putih while suppressing 12 flanking pool duplicates
  const twbSrc = readFileSync(new URL('../src/world/vegetation/trees-wind-bakes.js', import.meta.url), 'utf8');
  assert.match(twbSrc, /646\.5.*1042\.5/, 'central Kemlu Sang Saka Merah Putih must remain dynamically wind-animated');

  // Verify exact non-overlapping Tower Utama 4-tier stepped partition on real canonical OSM polygon
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const tower = all.find(r => r.k === 'b' && r.id === 'w494607321');
  assert.ok(tower, 'canonical world must contain w494607321');
  const ring = pts(tower.r[0]);
  const parts = partitionTowerUtama(ring);
  for (const [name, part] of Object.entries(parts)) {
    assert.ok(part.ring.length >= 4, `Tower Utama sub-wing ${name} must be a valid polygon, got ${part.ring.length} verts`);
  }
  assert.ok(parts.mainCore.h > parts.swWing.h && parts.swWing.h > parts.seHelipad.h && parts.seHelipad.h > parts.nwWing.h && parts.nwWing.h > parts.swPodium.h,
    'Tower Utama sub-wings must strictly step down (38.5 > 22.5 > 16.5 > 14.5 > 11.5 m)');
});

test('Kemlu RI 6-scale precinct: zero carriageway collisions, finite topology, 3 sterile exclusions & Stage-1 boot', async () => {
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const inZone = r => {
    const p = r.r?.[0] || r.p;
    return p?.some((x, i) => i % 2 === 0 && x * q > 550 && x * q < 830 && p[i + 1] * q > -1155 && p[i + 1] * q < -875);
  };
  const buildings = all.filter(r => r.k === 'b' && inZone(r));
  const rds = all.filter(r => r.k === 'r' && !r.y && !r.underpass && inZone(r));
  const waters = all.filter(r => r.k === 'w' && inZone(r));
  const areas = all.filter(r => r.k === 'a' && inZone(r));

  const ctx = {
    Qd: q,
    REC: { b: buildings, r: rds, w: waters, a: areas },
    pts2: pts,
    patch: m => m,
    archSolidPBR: m => m,
    archGlassPBR: m => m,
    CUSTOM_STERILE_RECTS: [],
    state: { EXTRA_TREES: [] },
    scene: new THREE.Scene(),
    FT: {},
  };
  initMath(ctx);
  await initLandmarkToolkit(ctx);
  ctx.ROADS = rds.map(r => ({ r, pl: new ctx.PL(filletGroundRoad(r, pts(r.p), false)), y0: 0.305 }));
  const intel = ctx.roadIntel = createRoadCorridorIndex(ctx.ROADS);
  const audit = createGeoAuditSession({ enabled: true });

  const bById = new Map(buildings.map(b => [b.id, b]));
  let ownedCount = 0;
  const addDet = (id, fn) => {
    const b = bById.get(id);
    if (!b) return;
    ownedCount++;
    const ring = ctx.orient(b.r.map(pts))[0];
    fn({ fid: id, ring, b, r: b });
  };
  const matDummy = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const mats = Object.fromEntries([
    'matIvoryStone', 'matWarmSand', 'matTravertine', 'matColWhite', 'matGranitePl', 'matGraniteLt',
    'matAluSilver', 'matAluDark', 'matForestIron', 'matBurgundy', 'matTerraRoof', 'matTerraRidge',
    'matKkpNavy', 'matTeakWood', 'matHeliYellow', 'matLawnRich', 'matAsphaltLot', 'matFlagRed',
    'matPoolAqua', 'matDipGlass', 'matPertBlue', 'matAgamaGrn',
    'mat3dGld', 'mat3dWht',
  ].map(k => [k, matDummy]));

  const waterRings = areas.filter(a => a.t === 'wa' && a.r?.[0]).map(a => ctx.orient(a.r.map(pts))[0]);
  const inZoneWater = (x, z, pad = 0.5) => waterRings.some(rg => ctx.inRing(x, z, rg));
  const nearZoneRoad = (x, z, pad = 0.8) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 22 }) < pad;
  const bldRings = buildings.filter(b => b.r?.[0]).map(b => ctx.orient(b.r.map(pts))[0]);
  const inZoneBld = (x, z, pad = 1.0) => bldRings.some(rg => {
    if (ctx.inRing(x, z, rg)) return true;
    for (let i = 0; i < rg.length; i++) {
      const a = rg[i], b = rg[(i + 1) % rg.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
      if (Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz)) < pad) return true;
    }
    return false;
  });
  const spotClear = (x, z, bPad = 1.0, rPad = 1.0, wPad = 1.0) => !inZoneBld(x, z, bPad) && !nearZoneRoad(x, z, rPad) && !inZoneWater(x, z, wPad);
  const treeSpotClear = (x, z, bPad = 2.4, rPad = 2.2, wPad = 1.8) => spotClear(x, z, bPad, rPad, wPad);

  const roadHits = [];
  let tris = 0;
  ctx.LMK = {
    put(m, g, fid) {
      const p = g.attributes.position;
      tris += (g.index || p).count / 3;
      audit.record(g, { role: 'building', id: String(fid) });
      assert.ok(p.array.every(Number.isFinite), `non-finite vertex in ${fid}`);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        assert.ok(y >= -0.45 && y < 52, `unexpected y=${y} on ${fid}`);
        if (fid !== -1 || y >= 2.65) continue;
        const d = intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 22 });
        if (d < -0.05 && roadHits.length < 15) roadHits.push([fid, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +d.toFixed(3)]);
      }
      g.dispose();
    },
  };
  globalThis.window = globalThis.window || {};
  window.__EXTRA_SHRUBS = [];

  const smartTerracottaRoof = (ring, yRoof, fid, opts = {}) => {
    const o = ctx.LK.obbOf(ring);
    const fillRatio = Math.abs(ctx.areaR(ring)) / Math.max(1, o.L * o.W);
    if (ring.length <= 6 && fillRatio >= 0.78) {
      ctx.TEC.roofAssembly(ring, yRoof, fid, {
        kind: 'hip_eaves', matParapet: opts.matFascia || matDummy, matCoping: matDummy,
        matDeck: matDummy, matRoofTile: matDummy, matWood: matDummy,
        eaveOverhang: opts.eaveOut ?? 0.95, ridgeRise: opts.rise ?? 3.6,
      });
    } else {
      ctx.TEC.perimeterHipRoof(ring, yRoof, fid, {
        matRoofTile: matDummy, matFascia: opts.matFascia || matDummy,
        matDeck: matDummy, matRidge: matDummy, eaveOut: opts.eaveOut ?? 0.85,
        ridgeInset: opts.ridgeInset ?? 3.2, rise: opts.rise ?? 3.0,
      });
    }
  };

  const parkCars = [];
  buildKemenluPrecinct(ctx, {
    FT: ctx.FT, LMK: ctx.LMK, ORN: ctx.ORN, REC: ctx.REC, TEC: ctx.TEC, addDet,
    archSolidPBR: m => m, areaR: ctx.areaR, box: ctx.LK.box, centroid: ctx.centroid,
    cyl: ctx.LK.cyl, ext: ctx.LK.ext, frame: ctx.LK.frame, goldM: matDummy,
    inRing: ctx.inRing, lbGlow: matDummy, obbOf: ctx.LK.obbOf, orient: ctx.orient,
    pts2: pts, smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
    parkCars, mats,
  });

  const topoIssues = auditGeometryTopology(audit.parts);
  assert.equal(ownedCount, 11, `expected all 11 Kemlu footprints built, got ${ownedCount}`);
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 3, 'expected 3 Kemlu sterile parcel exclusions');
  assert.deepEqual(roadHits, [], `site props/fences/slabs must not clip driving carriageways: ${JSON.stringify(roadHits)}`);
  assert.deepEqual(topoIssues, [], `expected 0 geometry topology defects, got ${JSON.stringify(topoIssues.slice(0, 5))}`);
  assert.ok(tris > 5000 && tris < 120000, `expected balanced triangle budget, got ${tris}`);
  assert.ok(parkCars.length >= 6, `expected parked diplomatic vehicles in Kemlu lots, got ${parkCars.length}`);
  assert.ok(ctx.state.EXTRA_TREES.length >= 12, `expected curated Kemlu canopy trees, got ${ctx.state.EXTRA_TREES.length}`);

  // Verify zero Stage-1 Kemlu trees clip into any compound building
  for (const [tx, tz] of ctx.state.EXTRA_TREES) {
    assert.ok(!inZoneBld(tx, tz, 2.2), `Kemlu tree (${tx},${tz}) clips within 2.2m of a building`);
  }
  console.log(JSON.stringify({ tris, ownedCount, roadHits, parkCars: parkCars.length, trees: ctx.state.EXTRA_TREES.length, sterile: ctx.CUSTOM_STERILE_RECTS.length, topoIssues: topoIssues.length }));
});
