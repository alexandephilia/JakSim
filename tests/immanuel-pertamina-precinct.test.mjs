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
  IMMANUEL_PERTAMINA_CURATION,
  buildImmanuelPertaminaPrecinct,
  buildPertaminaHorizontal3D,
  buildPertaminaStacked3D,
} from '../src/world/landmarks/immanuel-pertamina-precinct.js';

test('Immanuel/Pertamina/Pejambon curation: all 143 footprints own:true, Galnas North Wing corrected & 3D tricolor logo finite', () => {
  const keys = Object.keys(IMMANUEL_PERTAMINA_CURATION);
  assert.equal(keys.length, 143, `expected 143 curated buildings, got ${keys.length}`);
  for (const id of keys) {
    assert.ok(IMMANUEL_PERTAMINA_CURATION[id]?.own, `expected ${id} own:true in IMMANUEL_PERTAMINA_CURATION`);
    assert.ok(PEJAMBON_RSPAD_KKP_CURATION[id]?.own, `expected ${id} spread into PEJAMBON_RSPAD_KKP_CURATION`);
  }
  // Key landmark verifications
  assert.ok(IMMANUEL_PERTAMINA_CURATION.ov_5d56f775de.own, 'stray red-roofed house in front of Pertamina lobby must be curated');
  assert.ok(IMMANUEL_PERTAMINA_CURATION.w492905628.n.includes('Majelis Sinode GPIB'));
  assert.ok(IMMANUEL_PERTAMINA_CURATION.w492905608.n.includes('Wisma Sario Pertamina'));
  assert.ok(IMMANUEL_PERTAMINA_CURATION.w492936421.n.includes('Masjid Al Huda'));
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w201183526.h, 10.2, 'w201183526 must be 10.2m Galeri Nasional North Exhibition Wing, not 21m office slab');

  // Verify sculpted 3D Pertamina horizontal & stacked lockups produce all 4 official tones (red/blue/green/ink) with finite vertices
  for (const [label, meshes] of [
    ['horizontal', buildPertaminaHorizontal3D(485, -636.5, 82.35, -0.957, 0.29, 20.0, 0.38)],
    ['stacked', buildPertaminaStacked3D(463.8, -623.5, 4.95, -0.958, 0.287, 1.88, 0.10)],
  ]) {
    const tones = new Set(meshes.map(([tone]) => tone));
    assert.deepEqual([...tones].sort(), ['blue', 'green', 'ink', 'red'], `${label} lockup must include all 4 official Pertamina tones`);
    for (const [, geo] of meshes) {
      const p = geo.attributes.position;
      assert.ok(p.count >= 12, `${label} geometry must be non-empty`);
      assert.ok(p.array.every(Number.isFinite), `${label} geometry vertices must be finite`);
      geo.dispose();
    }
  }

  // Ensure pejambon-rspad-kkp.js mounts 3D Pertamina tricolor logo on BOTH towers and removes fake helipad
  const src = readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js', import.meta.url), 'utf8');
  assert.match(src, /buildPertaminaHorizontal3D/, 'Grha Pertamina towers must use sculpted 3D horizontal tricolor logo');
  assert.ok(!src.includes('withHelipad: !isFastron'), 'East Tower must use satellite-verified waffle skylight roof, not fabricated helipad');

  // Guard roofLM shader in toolkit.js against undeclared `normal` inside #include <color_fragment> (caused Immanuel conical skirt to vanish!)
  const tkSrc = readFileSync(new URL('../src/world/landmarks/toolkit.js', import.meta.url), 'utf8');
  const roofLmBlock = tkSrc.slice(tkSrc.indexOf("const roofLM = patch"), tkSrc.indexOf("const woodLM = patch"));
  assert.ok(!roofLmBlock.includes('inverseTransformDirection(normal'), 'roofLM must not reference undeclared `normal` before #include <normal_fragment_begin>');
});

test('Immanuel/Pertamina/Pejambon/Galnas precinct: zero carriageway collisions, finite topology & 4 sterile exclusions', async () => {
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const inZone = r => {
    const p = r.r?.[0] || r.p;
    return p?.some((x, i) => i % 2 === 0 && x * q > 400 && x * q < 745 && p[i + 1] * q > -850 && p[i + 1] * q < -520);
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
  let ownedCount = 0;
  const addDet = (id, fn) => {
    const b = bById.get(id);
    if (!b) return;
    ownedCount++;
    const ring = ctx.orient(b.r.map(pts))[0];
    fn({ fid: id, ring, b });
  };
  const matDummy = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const mats = Object.fromEntries([
    'matIvoryStone', 'matWarmSand', 'matColWhite', 'matGranitePl', 'matGraniteLt',
    'matAluSilver', 'matAluDark', 'matForestIron', 'matBurgundy', 'matTerraRoof',
    'matTerraRidge', 'matKkpNavy', 'matTeakWood', 'matHeliYellow', 'matLawnRich',
    'matAsphaltLot', 'matFlagRed', 'matDipGlass', 'matPertGlass',
    'matPertRed', 'matPertBlue', 'matPertGreen', 'matAgamaGrn', 'matRoofDeck',
    'mat3dWht', 'mat3dGld', 'mat3dRed', 'mat3dBlu',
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
        assert.ok(y >= -0.45 && y < 22, `unexpected y=${y} on ${fid}`);
        // Check site props/fences/slabs (fid === -1) below elevated arch/awning clearance strictly clear of driving carriageways
        if (fid !== -1 || y >= 2.65) continue;
        const d = intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 22 });
        if (d < -0.05 && roadHits.length < 15) roadHits.push([fid, +x.toFixed(2), +z.toFixed(2), +y.toFixed(2), +d.toFixed(3)]);
      }
      g.dispose();
    },
  };
  globalThis.window = globalThis.window || {};
  window.__EXTRA_SHRUBS = [];

  const nearZoneRoad = (x, z, pad = 0.8) => intel.minGroundEdgeClearance(x, z, { driveOnly: true, maxDist: 22 }) < pad;
  const inZoneWater = () => false;
  const spotClear = (x, z, bPad = 1.0, rPad = 1.0) => !nearZoneRoad(x, z, rPad);
  const treeSpotClear = (x, z, bPad = 1.6, rPad = 1.6) => !nearZoneRoad(x, z, rPad);
  const smartTerracottaRoof = (ring, yRoof, fid, opts = {}) => {
    const o = ctx.LK.obbOf(ring);
    const fillRatio = Math.abs(ctx.areaR(ring)) / Math.max(1, o.L * o.W);
    if (ring.length <= 6 && fillRatio >= 0.78) {
      ctx.TEC.roofAssembly(ring, yRoof, fid, {
        kind: 'hip_eaves', matParapet: opts.matFascia || matDummy, matCoping: matDummy,
        matDeck: matDummy, matRoofTile: matDummy, matWood: matDummy,
        eaveOverhang: opts.eaveOut ?? 0.85, ridgeRise: opts.rise ?? 2.6,
      });
    } else {
      ctx.TEC.perimeterHipRoof(ring, yRoof, fid, {
        matRoofTile: matDummy, matFascia: opts.matFascia || matDummy,
        matDeck: matDummy, matRidge: matDummy, eaveOut: opts.eaveOut ?? 0.75,
        ridgeInset: opts.ridgeInset ?? 2.4, rise: opts.rise ?? 2.4,
      });
    }
  };

  const parkCars = [];
  buildImmanuelPertaminaPrecinct(ctx, {
    FT: ctx.FT, LMK: ctx.LMK, TEC: ctx.TEC, addDet,
    archSolidPBR: m => m, box: ctx.LK.box, cyl: ctx.LK.cyl, ext: ctx.LK.ext,
    frame: ctx.LK.frame, goldM: matDummy, lbGlow: matDummy, obbOf: ctx.LK.obbOf,
    smartTerracottaRoof, spotClear, treeSpotClear, nearZoneRoad, inZoneWater,
    mats, parkCars,
  });

  const topoIssues = auditGeometryTopology(audit.parts);
  assert.equal(ownedCount, 143, `expected all 143 buildings built, got ${ownedCount}`);
  assert.deepEqual(roadHits, [], `site elements intruded onto carriageway: ${JSON.stringify(roadHits)}`);
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 4, 'expected 4 sterile OBB exclusions');
  assert.ok(parkCars.length >= 10, `expected >=10 parked vehicles across Immanuel & Pertamina lots, got ${parkCars.length}`);
  assert.deepEqual(topoIssues, [], `geo-audit topology defects: ${JSON.stringify(topoIssues.slice(0, 5))}`);
  assert.ok(tris > 10000 && tris < 85000, `triangle budget check failed: tris=${tris}`);
  console.log(JSON.stringify({ tris, ownedCount, roadHits, parkCars: parkCars.length, trees: ctx.state.EXTRA_TREES.length, sterile: ctx.CUSTOM_STERILE_RECTS.length, topoIssues: topoIssues.length }));
});

test('initPejambonRspadKkp full Stage-1 boot smoke test (Grha Pertamina + Galnas North Wing + Precinct)', async () => {
  const all = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world-canonical.json.gz', import.meta.url))));
  const q = all[0].q;
  const pts = a => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] * q, a[2 * i + 1] * q]);
  const buildings = all.filter(r => r.k === 'b');
  const parts = all.filter(r => r.k === 'p');
  const rds = all.filter(r => r.k === 'r' && !r.y && !r.underpass);
  const waters = all.filter(r => r.k === 'w');
  const areas = all.filter(r => r.k === 'a');
  const matD = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const bById = new Map(buildings.map(b => [b.id, b]));
  let pertMeshes = 0;
  let totalMeshes = 0;
  const ctx = {
    Qd: q, REC: { b: buildings, p: parts, r: rds, w: waters, a: areas },
    renderer: { capabilities: { getMaxAnisotropy: () => 4 } },
    pts2: pts, patch: m => m, rep: m => m, archSolidPBR: m => m, archGlassPBR: m => m,
    CUSTOM_STERILE_RECTS: [], state: { EXTRA_TREES: [] }, scene: new THREE.Scene(),
    FT: {}, BID: new Map(buildings.map((b, i) => [b.id, i])), LMSKIP: new Set(), OCC: [], ORN: [], RAILPL: [],
    goldM: matD, lbGlow: matD, matAndesite: matD, matDarkCharc: matD, matLeafD: matD, matLeafL: matD,
    matTerra: matD, matWhiteClean: matD, stoneLM: matD, w1PO: {}, woodLM: matD,
    addDet(id, fn) {
      const b = bById.get(id);
      if (!b) return;
      const ring = ctx.orient(b.r.map(pts))[0];
      const [cx, cz] = ctx.centroid(ring);
      fn({ fid: ctx.BID.get(id), ring, r: b, cx, cz });
    },
  };
  initMath(ctx);
  await initLandmarkToolkit(ctx);
  Object.assign(ctx, { box: ctx.LK.box, cyl: ctx.LK.cyl, ext: ctx.LK.ext, obbOf: ctx.LK.obbOf, edges: ctx.LK.edges });
  ctx.state.canvasLogoCache = new Map();
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      width: 256, height: 64,
      getContext: () => new Proxy({}, { get: (_, prop) => prop === 'measureText' ? () => ({ width: 120 }) : () => {} }),
    }),
  };
  const zoneRds = rds.filter(r => r.p?.some((x, i) => i % 2 === 0 && x * q > 330 && x * q < 1200 && r.p[i + 1] * q > -1350 && r.p[i + 1] * q < -330));
  ctx.ROADS = zoneRds.map(r => ({ r, pl: new ctx.PL(filletGroundRoad(r, pts(r.p), false)), y0: 0.305 }));
  ctx.roadIntel = createRoadCorridorIndex(ctx.ROADS);
  const pertFid = ctx.BID.get('w633414530');
  ctx.LMK = {
    put(m, g, fid) {
      assert.ok(g?.attributes?.position?.array.every(Number.isFinite), `non-finite geo on fid=${fid}`);
      totalMeshes++;
      if (fid === pertFid) pertMeshes++;
      g.dispose();
    },
  };
  globalThis.window = globalThis.window || {};
  globalThis.window.__EXTRA_SHRUBS = [];
  try {
    initPejambonRspadKkp(ctx);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
  assert.ok(pertMeshes >= 40, `expected Grha Pertamina full assembly >= 40 meshes, got ${pertMeshes}`);
  assert.ok(totalMeshes >= 1000, `expected full Pejambon/RSPAD/KKP assembly >= 1000 meshes, got ${totalMeshes}`);
});
