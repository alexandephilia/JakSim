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
import { PEJAMBON_RSPAD_KKP_CURATION } from '../src/world/landmarks/pejambon-rspad-kkp.js';
import { PEJAMBON_CULINARY_CURATION, buildPejambonCulinaryBlock } from '../src/world/landmarks/pejambon-culinary-block.js';

test('Pejambon north block: all 8 buildings curated own:true & dead road/water/rail guards fixed', () => {
  for (const id of ['w1509624028', 'w490039526', 'w490039528', 'w490039524', 'w490039523', 'w490039522', 'w490039525', 'w490039527']) {
    assert.ok(PEJAMBON_CULINARY_CURATION[id]?.own, `expected ${id} in PEJAMBON_CULINARY_CURATION`);
    assert.ok(PEJAMBON_RSPAD_KKP_CURATION[id]?.own, `expected ${id} spread into PEJAMBON_RSPAD_KKP_CURATION`);
  }
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w490039529.h, 28.5, 'Itjen Kemendagri upgraded to 8F (Mei 2025 SV)');
  const src = readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js', import.meta.url), 'utf8');
  assert.match(src, /rd\?\.pl\?\.p/, 'zoneRoads must read rd.pl.p (not dead rd.pts || rd.p)');
  assert.match(src, /ctx\.roadIntel\.minGroundEdgeClearance/, 'nearZoneRoad must consult ctx.roadIntel');
  assert.match(src, /findGroundRoadAtFootprint/, 'putCornerSet must validate full shelter OBB footprint against roads');
  assert.ok(!src.includes('[472, -818, 0.0, true]'), 'floating busway shelter [472,-818] on w458897497 must be removed');
});

test('Pejambon north block: zero carriageway/busway collisions, finite topology & sterile exclusion', async (t) => {
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const inZone = r => {
    const p = r.r?.[0] || r.p;
    return p?.some((x, i) => i % 2 === 0 && x * q > 390 && x * q < 580 && p[i + 1] * q > -930 && p[i + 1] * q < -780);
  };
  const buildings = all.filter(r => r.k === 'b' && inZone(r));
  const rds = all.filter(r => r.k === 'r' && !r.y && !r.underpass && inZone(r));
  const waters = all.filter(r => r.k === 'w' && inZone(r));

  const ctx = {
    Qd: q,
    REC: { b: buildings, r: rds, w: waters, a: [] },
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
  const addDet = (id, fn) => {
    const b = bById.get(id);
    if (!b) return;
    const ring = ctx.orient(b.r.map(pts))[0];
    fn({ fid: id, ring, b });
  };
  const matDummy = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const mats = Object.fromEntries([
    'matIvoryStone', 'matWarmSand', 'matColWhite', 'matGranitePl', 'matGraniteLt',
    'matAluSilver', 'matAluDark', 'matForestIron', 'matBurgundy', 'matTerraRoof',
    'matTerraRidge', 'matKkpNavy', 'matTeakWood', 'matHeliYellow', 'matLawnRich',
    'matAsphaltLot', 'matRiverWall', 'matFlagRed', 'matDipGlass',
  ].map(k => [k, matDummy]));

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
        assert.ok(y >= -0.45 && y < 18, `unexpected y=${y} on ${fid}`);
        if (y >= 2.75) continue; // elevated eaves/awnings
        const d = intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 25 });
        if (d < -0.02 && roadHits.length < 10) roadHits.push([fid, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +d.toFixed(3)]);
      }
      g.dispose();
    },
  };
  globalThis.window = globalThis.window || {};
  globalThis.window.__EXTRA_SHRUBS = [];

  const smartTerracottaRoof = (ring, yRoof, fid, opts = {}) => {
    ctx.TEC.perimeterHipRoof(ring, yRoof, fid, {
      matRoof: matDummy, matRidge: matDummy, matFascia: matDummy,
      eaveOut: opts.eaveOut ?? 0.65, ridgeInset: opts.ridgeInset ?? 2.2, rise: opts.rise ?? 2.1,
    });
  };
  const nearZoneRoad = (x, z, pad = 1.8) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 25 }) < pad;
  const inZoneWater = (x, z, pad = 1.2) => {
    for (const w of waters) {
      const p = pts(w.p);
      const lim = (w.w || 14) * 0.5 + pad;
      for (let k = 0; k < p.length - 1; k++) {
        const [ax, az] = p[k], [bx, bz] = p[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if (Math.hypot(x - (ax + dx * u), z - (az + dz * u)) < lim) return true;
      }
    }
    return false;
  };
  const spotClear = (x, z, bPad, rPad, wPad) => !nearZoneRoad(x, z, rPad) && !inZoneWater(x, z, wPad);
  const res = buildPejambonCulinaryBlock(ctx, {
    FT: ctx.FT, LMK: ctx.LMK, TEC: ctx.TEC, addDet, archSolidPBR: m => m,
    box: ctx.LK.box, cyl: ctx.LK.cyl, ext: ctx.LK.ext, frame: ctx.LK.frame,
    goldM: matDummy, lbGlow: matDummy, obbOf: ctx.LK.obbOf,
    smartTerracottaRoof, spotClear, treeSpotClear: spotClear, nearZoneRoad, inZoneWater, mats,
  });

  t.diagnostic(JSON.stringify({ tris, owned: res.ownedIds.length, roadHits, trees: ctx.state.EXTRA_TREES.length, shrubs: globalThis.window.__EXTRA_SHRUBS.length, sterile: ctx.CUSTOM_STERILE_RECTS.length }));
  assert.equal(res.ownedIds.length, 8);
  assert.equal(roadHits.length, 0, 'road/busway collision: ' + JSON.stringify(roadHits));
  assert.ok(ctx.CUSTOM_STERILE_RECTS.length >= 1, 'must register sterile exclusion for Pejambon culinary block');
  assert.ok(tris > 1500 && tris < 20000, `unexpected tri count ${tris}`);
  assert.deepEqual(auditGeometryTopology(audit.parts), []);
});
