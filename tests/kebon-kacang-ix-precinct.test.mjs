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
import {
  KEBON_KACANG_IX_CURATION,
  initKebonKacangIxPrecinct,
  pullRingClearOfRoads,
} from '../src/world/landmarks/kebon-kacang-ix-precinct.js';

test('Kebon Kacang IX precinct curation: all 65 footprints own:true & wired into osm-buildings and stage1-central', () => {
  const ids = Object.keys(KEBON_KACANG_IX_CURATION);
  assert.equal(ids.length, 65, `expected 65 curated footprints, got ${ids.length}`);
  for (const id of ids) {
    assert.ok(KEBON_KACANG_IX_CURATION[id]?.own, `expected ${id} own:true`);
  }
  assert.ok(KEBON_KACANG_IX_CURATION.w497054826.n.includes('Glow Kost Lux'));
  assert.ok(KEBON_KACANG_IX_CURATION.w212736844.n.includes('Kilat Laundry'));
  assert.ok(KEBON_KACANG_IX_CURATION.w495331281.n.includes('OYO 3072 Wisma Madinah'));
  assert.ok(KEBON_KACANG_IX_CURATION.w495331343.n.includes('Ekspedisi AMN'));

  const osmSrc = readFileSync(new URL('../src/world/buildings/osm-buildings.js', import.meta.url), 'utf8');
  assert.match(osmSrc, /KEBON_KACANG_IX_CURATION/, 'osm-buildings.js must import & spread KEBON_KACANG_IX_CURATION');
  const stgSrc = readFileSync(new URL('../src/world/landmarks/stage1-central.js', import.meta.url), 'utf8');
  assert.match(stgSrc, /initKebonKacangIxPrecinct/, 'stage1-central.js must register initKebonKacangIxPrecinct');
});

test('Kebon Kacang IX precinct: Glow Kost w497054826 & all 65 buildings + props stay strictly clear of carriageways', async () => {
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const inZone = r => {
    const p = r.r?.[0] || r.p;
    return p?.some((x, i) => i % 2 === 0 && x * q > -1140 && x * q < -890 && p[i + 1] * q > 580 && p[i + 1] * q < 790);
  };
  const buildings = all.filter(r => r.k === 'b' && inZone(r));
  const rds = all.filter(r => r.k === 'r' && !r.y && !r.underpass && inZone(r));
  const matD = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const bById = new Map(buildings.map(b => [b.id, b]));
  let ownedCount = 0;
  let tris = 0;
  const roadHits = [];

  const ctx = {
    Qd: q,
    REC: { b: buildings, r: rds, w: [], a: [] },
    pts2: pts,
    patch: m => m,
    archSolidPBR: m => m,
    archGlassPBR: m => m,
    CUSTOM_STERILE_RECTS: [],
    state: { EXTRA_TREES: [] },
    scene: new THREE.Scene(),
    FT: {},
    goldM: matD,
    w1PO: {},
    addDet(id, fn) {
      const b = bById.get(id);
      if (!b) return;
      ownedCount++;
      const ring = ctx.orient(b.r.map(pts))[0];
      fn({ fid: id, ring, b });
    },
  };
  initMath(ctx);
  await initLandmarkToolkit(ctx);
  Object.assign(ctx, { box: ctx.LK.box, cyl: ctx.LK.cyl, ext: ctx.LK.ext, obbOf: ctx.LK.obbOf });
  ctx.ROADS = rds.map(r => ({ r, pl: new ctx.PL(filletGroundRoad(r, pts(r.p), false)), y0: 0.305 }));
  const intel = ctx.roadIntel = createRoadCorridorIndex(ctx.ROADS);
  const audit = createGeoAuditSession({ enabled: true });

  // Verify raw w497054826 overlaps Jl. Kebon Kacang IX and pullRingClearOfRoads eliminates the overlap completely!
  const rawGlow = ctx.orient(bById.get('w497054826').r.map(pts))[0];
  const rawMinD = Math.min(...rawGlow.map(([x, z]) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 16 })));
  assert.ok(rawMinD < -1.0, `expected raw OSM w497054826 to overlap road (got ${rawMinD.toFixed(2)})`);
  const safeGlow = pullRingClearOfRoads(rawGlow, intel, ctx.areaR, 0.92);
  const safeMinD = Math.min(...safeGlow.map(([x, z]) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 16 })));
  assert.ok(safeMinD >= 0.85, `expected pulled w497054826 clear of road >= 0.85m, got ${safeMinD.toFixed(2)}`);

  ctx.LMK = {
    put(m, g, fid) {
      const p = g.attributes.position;
      tris += (g.index || p).count / 3;
      audit.record(g, { role: 'building', id: String(fid) });
      assert.ok(p.array.every(Number.isFinite), `non-finite vertex in ${fid}`);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        assert.ok(y >= -0.45 && y < 18, `unexpected y=${y} on ${fid}`);
        if (y >= 2.72) continue; // elevated roof eaves/awnings above headroom
        const d = intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 18 });
        if (d < -0.02 && roadHits.length < 15) roadHits.push([fid, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +d.toFixed(3)]);
      }
      g.dispose();
    },
  };

  initKebonKacangIxPrecinct(ctx);

  const topoIssues = auditGeometryTopology(audit.parts);
  assert.equal(ownedCount, 65, `expected all 65 buildings built, got ${ownedCount}`);
  assert.deepEqual(roadHits, [], `buildings or site elements intruded onto carriageway: ${JSON.stringify(roadHits)}`);
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 4, 'expected 4 sterile OBB exclusions');
  assert.deepEqual(topoIssues, [], `geo-audit topology defects: ${JSON.stringify(topoIssues.slice(0, 5))}`);
  assert.ok(tris > 5000 && tris < 45000, `unexpected tri count: ${tris}`);
  console.log(JSON.stringify({ tris, ownedCount, rawGlowMinD: +rawMinD.toFixed(2), safeGlowMinD: +safeMinD.toFixed(2), roadHits, sterile: ctx.CUSTOM_STERILE_RECTS.length, topoIssues: topoIssues.length }));
});
