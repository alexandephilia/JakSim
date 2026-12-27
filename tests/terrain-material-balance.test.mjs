import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

import { emitCommercialParcel, emitApartmentParcel, emitBuildingPerimeterDressing, solveParcelFrame } from '../src/world/buildings/parcel-composer.js';
import { emitCivicEntranceAndCompound } from '../src/world/buildings/jakarta-civic-kits.js';
import { CIVIC_KIND } from '../src/world/buildings/civic-taxonomy.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const GROUND_SRC = fs.readFileSync(path.join(ROOT, 'src/world/ground.js'), 'utf8');

function extractVec3Pairs(src, varName) {
  const re = new RegExp(`${varName}\\s*=\\s*(?:srgb\\()?mix\\(\\s*vec3\\(([0-9.,\\s]+)\\)\\s*,\\s*vec3\\(([0-9.,\\s]+)\\)`);
  const m = src.match(re);
  assert.ok(m, `Expected mix(vec3(...), vec3(...)) palette pair for ${varName} in src/world/ground.js`);
  const a = m[1].split(',').map(Number);
  const b = m[2].split(',').map(Number);
  assert.equal(a.length, 3);
  assert.equal(b.length, 3);
  return [a, b];
}

function makeMockBld() {
  const quads = [];
  const prims = [];
  return {
    quads,
    prims,
    addSiteQuad(x0, z0, x1, z1, x2, z2, x3, z3, y, uW, vD, col, tileIdx, mode) {
      quads.push({ x0, z0, x1, z1, x2, z2, x3, z3, y, uW, vD, col, tileIdx, mode });
    },
    addPrim(kind, x, y, z, ang, sx, sy, sz, col) {
      prims.push({ kind, x, y, z, ang, sx, sy, sz, col });
    },
    addMesh() {},
    addGeo() {},
    addGeometry() {},
    addBrand() {},
    emit() {},
  };
}

function makeMockSink() {
  return {
    addGeo() {},
    emit() {},
  };
}

test('ground.js hardscape & asphalt palettes carry zero muddy-brown cast and zero soil multiplication on concrete', () => {
  for (const name of ['concCool', 'paveCool', 'sGravel', 'sAsph']) {
    const [lo, hi] = extractVec3Pairs(GROUND_SRC, name);
    for (const [r, g, b] of [lo, hi]) {
      assert.ok(
        r - b <= 0.025,
        `${name} RGB [${r}, ${g}, ${b}] has warm/brown cast (R - B = ${(r - b).toFixed(3)} > 0.025)`
      );
      assert.ok(
        g >= r - 0.015,
        `${name} RGB [${r}, ${g}, ${b}] leans reddish/tan`
      );
    }
  }

  const [asphLo, asphHi] = extractVec3Pairs(GROUND_SRC, 'sAsph');
  assert.ok(asphLo[0] <= 0.25 && asphHi[0] <= 0.34, `sAsph must stay crisp dark charcoal, got ${asphLo}..${asphHi}`);

  const [lawnShade, lawnSun] = [
    GROUND_SRC.match(/vec3\s+lawnShade\s*=\s*vec3\(([0-9.,\s]+)\)/)?.[1].split(',').map(Number),
    GROUND_SRC.match(/vec3\s+lawnSun\s*=\s*vec3\(([0-9.,\s]+)\)/)?.[1].split(',').map(Number),
  ];
  assert.ok(lawnShade && lawnSun, 'Expected lawnShade & lawnSun tropical grass palettes');
  assert.ok(lawnShade[1] > lawnShade[0] * 1.6 && lawnSun[1] > lawnSun[0] * 1.3, 'Tropical grass must read clearly green');

  assert.doesNotMatch(
    GROUND_SRC,
    /if\s*\(\s*wHard\s*>\s*0\.28\s*\)\s*\{\s*vec3\s+_aH[\s\S]*?gndS\(3\.0/,
    'GROUND_TEX[0] must NOT multiply brown soil texture layer 3.0 onto wHard concrete'
  );
  assert.match(GROUND_SRC, /_gtFade0\s*=\s*1\.0\s*-\s*smoothstep\(0\.55,\s*1\.35,\s*_fwP0\)/);
});

test('ground.js restricts grass strictly to mapped parks and river banks (zero fake urban carpet grass under building blocks)', () => {
  // Verify shader source itself eliminated urban blanket grass terms (yardG, vergeG, openLotG, underShadeG)
  assert.doesNotMatch(GROUND_SRC, /\b(?:yardG|vergeG|openLotG|underShadeG)\b/, 'ground.js must not paint synthetic carpet grass under urban building blocks');
  assert.match(GROUND_SRC, /wGrass\s*=\s*clamp\(max\(parkSpill,\s*bankG\),\s*0\.0,\s*1\.0\)/, 'wGrass must originate strictly from mapped parks (parkSpill) and river banks (bankG)');

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const evalGroundWeights = ({ surf, dRoad, dRoadW, dist, sGreenW = 24, dWaterW = 32, wCBD = 0, wInfra = 0, nZoneA = 0.55, nZoneB = 0.55, lotIdB = 0.55, gaoRaw = 0.9 }) => {
    const parkSpill = 1.0 - smoothstep(-0.35, 2.2, sGreenW);
    const bankG = (1.0 - smoothstep(0.6, 5.8, dWaterW)) * (0.55 + 0.45 * smoothstep(0.24, 0.68, nZoneB)) * 0.88 * (1.0 - wCBD * 0.65);
    let wGrass = clamp01(Math.max(parkSpill, bankG));
    wGrass *= smoothstep(0.45, 1.65, dist) * smoothstep(0.55, 1.65, dRoad);

    const gMargin = wGrass * (1.0 - wGrass) * 1.55;
    const treeShade = (1.0 - smoothstep(0.42, 0.76, gaoRaw)) * 0.56 * wGrass;
    const bankSoil = (1.0 - smoothstep(0.3, 3.6, dWaterW)) * 0.68;
    let wSoil = clamp01(Math.max(gMargin, treeShade, bankSoil) * smoothstep(0.35, 1.4, dRoad));

    const roadEdgeG = (1.0 - smoothstep(0.0, 1.45, dRoadW)) * (1.0 - wCBD * 0.80) * (0.26 + 0.28 * nZoneA);
    const railBallast = wInfra * (1.0 - wGrass * 0.55) * 0.92;
    let wGravel = clamp01(Math.max(railBallast, roadEdgeG));

    const rawAsph = smoothstep(0.46, 0.74, surf) * (1.0 - parkSpill * 0.96) * (1.0 - wGrass * 0.85) * 0.94;
    const roadApron = (1.0 - smoothstep(0.0, 2.2, dRoad)) * (1.0 - parkSpill * 0.92) * 0.78;
    const lotAsph = smoothstep(0.56, 0.88, lotIdB) * smoothstep(1.8, 6.2, dist) * (1.0 - parkSpill) * (1.0 - wGrass * 0.88) * 0.72;
    let wAsph = clamp01(Math.max(rawAsph, roadApron, lotAsph));
    let wHard = Math.max(0.08, Math.min(1.0, 1.0 - Math.max(wGrass, wAsph) * 0.90 - wSoil * 0.52 - wGravel * 0.50));

    const wLW = (w, h) => (w > 0.002 ? w + h * 0.42 : 0.0);
    const ks = [
      Math.max(wLW(wGrass, 0.70), 0.001),
      Math.max(wLW(wSoil, 0.56), 0.001),
      Math.max(wLW(wGravel, 0.59), 0.001),
      Math.max(wLW(wHard, 0.46), 0.001),
      Math.max(wLW(wAsph, 0.55), 0.001),
    ];
    const maxH = Math.max(...ks) - 0.38;
    const es = ks.map((k) => Math.max(k - maxH, 0.0));
    const sum = Math.max(es.reduce((a, b) => a + b, 0), 1e-4);
    return { wGrass: es[0] / sum, wSoil: es[1] / sum, wGravel: es[2] / sum, wHard: es[3] / sum, wAsph: es[4] / sum };
  };

  // 1) Mapped park / roundabout (sGreenW = -1.5) must still read cleanly as organic turf
  const parkTurf = evalGroundWeights({ surf: 0.18, dRoad: 6.0, dRoadW: 6.0, dist: 5.5, sGreenW: -1.5 });
  assert.ok(parkTurf.wGrass > 0.60, `Mapped park/roundabout must win wGrass > 0.60, got ${JSON.stringify(parkTurf)}`);

  // 2) Urban residential block between houses (far from parks & canals) must have ZERO synthetic carpet grass
  const urbanBlock = evalGroundWeights({ surf: 0.18, dRoad: 4.5, dRoadW: 4.5, dist: 3.5, sGreenW: 24, dWaterW: 32, lotIdB: 0.35 });
  assert.ok(urbanBlock.wGrass < 0.01, `Urban building block must NOT paint fake green grass, got ${JSON.stringify(urbanBlock)}`);
  assert.ok(urbanBlock.wHard > 0.85, `Urban building block must read as weathered concrete/conblock hardscape, got ${JSON.stringify(urbanBlock)}`);

  // 3) Commercial / CBD outer lot (surf=0.76) must remain dark charcoal asphalt
  const commLot = evalGroundWeights({ surf: 0.76, dRoad: 5.0, dRoadW: 5.0, dist: 7.0, wCBD: 0.9 });
  assert.ok(commLot.wAsph > 0.70, `Commercial outer yard must win wAsph > 0.70, got ${JSON.stringify(commLot)}`);

  // 4) River / canal bank (dWaterW = 2.0) retains natural vegetated embankment
  const canalBank = evalGroundWeights({ surf: 0.35, dRoad: 5.0, dRoadW: 5.0, dist: 5.0, dWaterW: 2.0 });
  assert.ok(canalBank.wGrass > 0.35, `River/canal bank must retain natural vegetated embankment, got ${JSON.stringify(canalBank)}`);
});

test('compiled site-trim.bin.gz encodes cool concrete/conblock, dark charcoal asphalt, and lush green turf tiles', () => {
  const trimPath = path.join(ROOT, 'public/compiled/site-trim.bin.gz');
  const raw = zlib.gunzipSync(fs.readFileSync(trimPath));
  const W = 1024, H = 512, T = 256;
  const alb = raw.subarray(0, W * H * 4);

  const avgTileRGB = (tileIdx) => {
    const col = tileIdx % 4;
    const row = Math.floor(tileIdx / 4);
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < T; y += 2) {
      for (let x = 0; x < T; x += 2) {
        const o = ((row * T + y) * W + (col * T + x)) * 4;
        r += alb[o] / 255;
        g += alb[o + 1] / 255;
        b += alb[o + 2] / 255;
        n++;
      }
    }
    return [r / n, g / n, b / n];
  };

  const conblock = avgTileRGB(0);
  const concrete = avgTileRGB(1);
  const asphalt = avgTileRGB(2);
  const grass = avgTileRGB(4);

  assert.ok(conblock[0] - conblock[2] <= 0.025, `Tile 0 conblock must be cool-neutral, got ${conblock.map((v) => v.toFixed(3))}`);
  assert.ok(concrete[0] - concrete[2] <= 0.025, `Tile 1 concrete must be cool-neutral, got ${concrete.map((v) => v.toFixed(3))}`);
  const asphLuma = 0.2126 * asphalt[0] + 0.7152 * asphalt[1] + 0.0722 * asphalt[2];
  assert.ok(asphLuma < 0.28, `Tile 2 parking asphalt must be dark charcoal (< 0.28 luma), got ${asphLuma.toFixed(3)}`);
  assert.ok(grass[1] > grass[0] * 1.45 && grass[1] > grass[2] * 1.85, `Tile 4 turf must be lush green, got ${grass.map((v) => v.toFixed(3))}`);
});

test('parcel-composer and civic-kits emit contrasting asphalt, granite/conblock, and framed green lawn beds', () => {
  const ring = [[0, 0], [16, 0], [16, -12], [0, -12]];
  const B = {
    ring,
    typ: 'komersial',
    A: 192,
    mh: 0,
    r: { id: 'test_multi_surf', h: 10, n: 'Polsek Gambir' },
  };
  const parcelRec = {
    frontEdge: 0,
    frontClearM: 7.5,
    sideClearL: 4.5,
    sideClearR: 4.5,
    rearClearM: 4.0,
    secondEdge: 1,
    secondClearM: 5.0,
    isCorner: true,
    isStandalone: true,
    touchRow: false,
    civicKind: CIVIC_KIND.POLISI,
  };
  const makeStore = (rec) => ({
    readInto(_id, out) {
      Object.assign(out, rec);
      return out;
    },
  });
  const frame = solveParcelFrame(B, makeStore(parcelRec), () => 12);
  const hs = (s) => ((Math.sin(s * 12.9898) * 43758.5453) % 1 + 1) % 1;

  // Commercial parcel -> dark asphalt + framed green lawn verges + cool concrete entry
  const bldComm = makeMockBld();
  emitCommercialParcel(frame, { hs: () => 0.25, surfaceTile: 0, maxDepth: 7.5 }, bldComm);
  const commTiles = new Set(bldComm.quads.filter((q) => q.mode < 0.5).map((q) => q.tileIdx));
  assert.ok(commTiles.has(2), `Wide commercial parcel should use charcoal asphalt tile 2, got ${[...commTiles]}`);
  assert.ok(commTiles.has(4), `Wide commercial parcel should frame green lawn tile 4, got ${[...commTiles]}`);

  // Civic Polisi compound -> charcoal asphalt apron + flanking lush green lawn beds
  const bldCivic = makeMockBld();
  const frameCivic = solveParcelFrame(B, makeStore(parcelRec), () => 12);
  emitCivicEntranceAndCompound({
    B,
    civicKind: CIVIC_KIND.POLISI,
    frame: frameCivic,
    efFront: frameCivic.frame,
    ledger: frameCivic.ledger,
    sink: makeMockSink(),
    bld: bldCivic,
    ctx: null,
    hs,
  });
  const civicTiles = new Set(bldCivic.quads.filter((q) => q.mode < 0.5).map((q) => q.tileIdx));
  assert.ok(civicTiles.has(2), `Polisi compound should use charcoal asphalt tile 2, got ${[...civicTiles]}`);
  assert.ok(civicTiles.has(4), `Polisi compound should include green lawn beds tile 4, got ${[...civicTiles]}`);

  // Apartment condo -> granite drop-off + flanking green tropical lawn beds
  const bldApt = makeMockBld();
  const frameApt = solveParcelFrame(B, makeStore({ ...parcelRec, civicKind: 0 }), () => 12);
  emitApartmentParcel(frameApt, { fam: 'condo', hs, l: frameApt.l, canD: 3.2 }, bldApt);
  const aptTiles = new Set(bldApt.quads.filter((q) => q.mode < 0.5).map((q) => q.tileIdx));
  assert.ok(aptTiles.has(3), `Condo should use basalt granite drop-off tile 3, got ${[...aptTiles]}`);
  assert.ok(aptTiles.has(4), `Condo should include flanking green lawn tile 4, got ${[...aptTiles]}`);

  // 360 perimeter dressing on public lot -> green lawn strip + dark asphalt side driveway
  const bldPerim = makeMockBld();
  const framePerim = solveParcelFrame({ ...B, typ: 'kantor' }, makeStore({ ...parcelRec, civicKind: 0 }), () => 12);
  emitBuildingPerimeterDressing({ ...B, typ: 'kantor' }, framePerim, hs, bldPerim, () => 12);
  const perimTiles = new Set(bldPerim.quads.filter((q) => q.mode < 0.5).map((q) => q.tileIdx));
  assert.ok(perimTiles.has(4), `Public 360 perimeter should emit framed green lawn tile 4, got ${[...perimTiles]}`);
  assert.ok(perimTiles.has(2), `Wide public side/rear drive should emit charcoal asphalt tile 2, got ${[...perimTiles]}`);
});
