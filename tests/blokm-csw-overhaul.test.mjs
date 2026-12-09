import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const BLOKM_MAIN = path.join(ROOT, 'src/world/landmarks/blokm-csw-mbloc.js');
const BLOKM_CIVIC = path.join(ROOT, 'src/world/landmarks/blokm-civic-compounds.js');
const BLOKM_MBLOC = path.join(ROOT, 'src/world/landmarks/blokm-mbloc-square-detail.js');
const ROADS_FILE = path.join(ROOT, 'src/world/roads.js');
const DATA_FILE = path.join(ROOT, 'public/data/jakpus.json.gz');

const mainSrc = fs.readFileSync(BLOKM_MAIN, 'utf8');
const civicSrc = fs.readFileSync(BLOKM_CIVIC, 'utf8');
const mblocSrc = fs.readFileSync(BLOKM_MBLOC, 'utf8');
const roadsSrc = fs.readFileSync(ROADS_FILE, 'utf8');

test('Blok M / CSW / M Bloc / Blok M Square overhaul curates all 264 real OSM footprints with own:true and zero missing IDs', async () => {
  const { BLOKM_CSW_MBLOC_CURATION } = await import(BLOKM_MAIN);
  const ids = Object.keys(BLOKM_CSW_MBLOC_CURATION);
  assert.ok(ids.length >= 264, `Expected >= 264 curated Blok M / M Bloc / Melawai footprints, got ${ids.length}`);

  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(DATA_FILE)));
  const osmSet = new Set();
  for (let i = 1; i < raw.length; i++) osmSet.add(raw[i].id);

  for (const id of ids) {
    assert.ok(osmSet.has(id), `Curated Blok M ID ${id} missing from jakpus.json.gz`);
    assert.equal(BLOKM_CSW_MBLOC_CURATION[id].own, true, `Curated Blok M ID ${id} must declare own: true`);
  }

  /* Verify critical newly curated northern civic + Melawai anchors are present */
  for (const reqId of [
    'w498482968', // Masjid Agung Al-Azhar
    'w1082994642', 'w519511008', // Al-Azhar / UAI campus
    'w519511030', 'w227802214', 'w525856294', 'w519511042', // Kementerian PUPR + Masjid As-Salam
    'w519510982', // Sekretariat ASEAN
    'w202098822', 'w202098823', 'w750298724', 'w157356464', 'w498510288', // Mabes POLRI compound
    'w973041724', 'w1295492663', 'w28715532', // Kejaksaan Agung RI
    'r7570615', 'r17756470', // SMAN 70 open-courtyard multipolygons
    'w659855775', 'w659855766', 'w659855776', 'w659855778', 'w498430695', // M Bloc / Eks Peruri 100%
    'w1296446324', 'w28715519', 'w659855760', // Lapangan Bhayangkara & PT PLN Kantor Pusat
    'w539176312', 'w1047011060', 'w516775426', // Terminal Blok M Hub, ex-rumah-nyasar dome pavilion, Blok M Square
    'w498430711', 'w539176325', 'w539176327', 'w539176328', 'w539176333', // Sunan Kalijaga (Bara Futsal, FTL, Blue X-Brace, 65, Scarlett)
    'w122160046', 'w516566445', 'w122159975', 'w516775436', 'r9174792', // Gedung Victoria, Mandiri, BSI, Gereja Effatha, Melawai courtyard
    'w498423494', 'w539176976', 'w498433324', // KFC Bulungan, McDonald's Melawai, Gereja St. Yohanes
  ]) {
    assert.ok(BLOKM_CSW_MBLOC_CURATION[reqId], `Expected ${reqId} in BLOKM_CSW_MBLOC_CURATION`);
  }
});

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const mainCode = stripComments(mainSrc);
const civicCode = stripComments(civicSrc);
const mblocCode = stripComments(mblocSrc);

test('Blok M modules obey determinism, zero new patch() shader keys, and Stage-1 EXTRA_TREES contract', () => {
  assert.doesNotMatch(mainCode, /\bMath\.random\s*\(/, 'blokm-csw-mbloc.js must not call Math.random()');
  assert.doesNotMatch(civicCode, /\bMath\.random\s*\(/, 'blokm-civic-compounds.js must not call Math.random()');
  assert.doesNotMatch(mblocCode, /\bMath\.random\s*\(/, 'blokm-mbloc-square-detail.js must not call Math.random()');
  assert.doesNotMatch(civicCode, /\bpatch\s*\(/, 'blokm-civic-compounds.js must not introduce new patch() shader keys');
  assert.doesNotMatch(mblocCode, /\bpatch\s*\(/, 'blokm-mbloc-square-detail.js must not introduce new patch() shader keys');
  assert.match(mblocCode, /safeInset\(/, 'blokm-mbloc-square-detail.js must use safeInset()');
  assert.match(mblocCode, /safeRoofBox\(/, 'blokm-mbloc-square-detail.js must use safeRoofBox()');
  assert.match(mblocCode, /6592,\s*6654/, 'Terminal Blok M corridor must be registered in CUSTOM_STERILE_RECTS');

  /* Stage-1 trees MUST go into ctx.state.EXTRA_TREES (validated by tree-clearance.js), NEVER stale TREEDATA */
  assert.match(mainSrc, /ctx\.state\.EXTRA_TREES\.push\(/, '_addRealTree must push into ctx.state.EXTRA_TREES');
  assert.doesNotMatch(mainSrc, /ctx\.state\.TREEDATA\.push\(/, '_addRealTree must never push into stale TREEDATA');

  /* Bespoke civic plazas must register sterile exclusions */
  assert.match(mainSrc, /CUSTOM_STERILE_RECTS\.push\(/, 'blokm-csw-mbloc.js must register ceremonial plazas in CUSTOM_STERILE_RECTS');

  /* Concave U/L/C footprints in blokm-civic-compounds.js must use safeInset & safeRoofBox */
  assert.match(civicSrc, /safeInset\(/, 'blokm-civic-compounds.js must use safeInset() for concave wings');
  assert.match(civicSrc, /safeRoofBox\(/, 'blokm-civic-compounds.js must use safeRoofBox() for rooftop mechanicals');
});

test('ASEAN orthogonal rebuild, Kejagung non-Z-fighting collar, POLRI official emblem, and SMAN 70 open courtyard', () => {
  /* ASEAN uses true compass orthogonal frame(-3099.5, 6125.0, 0), not PCA obbOf skew */
  assert.match(mainSrc, /frame\(-3099\.5,\s*6125\.0,\s*0\)/, 'Sekretariat ASEAN must use orthogonal compass frame');
  assert.match(mainSrc, /ASEAN Skybridge West/, 'Sekretariat ASEAN must mount West-facing skybridge emblem');

  /* Mabes POLRI uses official polri.png logo (not garuda-pancasila fallback) */
  assert.match(mainSrc, /logoPolri\s*=\s*mkOfficialLogoMat\(ctx,\s*'polri'/, 'Mabes POLRI must use official polri logo asset');
  assert.ok(fs.existsSync(path.join(ROOT, 'public/logos/polri.png')), 'public/logos/polri.png must exist');

  /* Kejagung towers start cleanly above w28715532 podium (y >= 24.0 m) to prevent 0..24.5 m Z-fighting */
  const kejangMain = mainSrc.slice(mainSrc.indexOf("addDet('w973041724'"), mainSrc.indexOf("addDet('w1295492663'"));
  assert.match(kejangMain, /24\.2,\s*26\.8/, 'Kejagung 22F tower must start cleanly above podium collar at y=24.2 m');
  assert.doesNotMatch(kejangMain, /ext\(\[scaleR\(ring,[^\]]+\)\],\s*0,/, 'Kejagung 22F tower must not extrude from y=0 inside podium');

  /* SMAN 70 multipolygon courtyards preserve inner hole rings via orient(r.r.map(pts2)) */
  assert.match(civicSrc, /orient\(r\.r\.map\(pts2\)\)/, 'SMAN 70 courtyard builder must preserve multipolygon holes');
  assert.match(civicSrc, /addDet\('r7570615'/, 'SMAN 70 main courtyard complex must be registered');
  assert.match(civicSrc, /addDet\('r17756470'/, 'SMAN 70 north courtyard wing must be registered');
});

test('roads.js suppresses all 12 leaking elevated footway micro-stubs AND builds variable-width monolithic MRT Blok M viaduct', () => {
  const requiredSuppressed = [
    'w511948745', 'w512260596', 'w1488117811', 'w1488117814',
    'w1298591112', 'w1298591116', 'w1298591118',
    'w1299051672', 'w1299051673', 'w1299051691', 'w1299051696', 'w1299051699',
  ];
  const blockStart = roadsSrc.indexOf('const CSW_SUPPRESS_FOOT_IDS = new Set([');
  assert.ok(blockStart !== -1, 'CSW_SUPPRESS_FOOT_IDS must exist in src/world/roads.js');
  const block = roadsSrc.slice(blockStart, roadsSrc.indexOf(']);', blockStart) + 3);
  for (const wid of requiredSuppressed) {
    assert.ok(block.includes(`'${wid}'`), `Elevated footway stub ${wid} must be suppressed in CSW_SUPPRESS_FOOT_IDS`);
  }
  /* Variable-width monolithic MRT viaduct spanning BOTH w898547116 & w898547118 (zero floating east/turnout tracks!) */
  assert.match(roadsSrc, /typeof hwIn === 'function'/, 'emitRailUGirder must support variable half-width function');
  assert.match(roadsSrc, /eastRec\s*=\s*REC\.l\.find\(lr => lr\.id === 'w898547118'\)/, 'MRT viaduct must span true separation between w898547116 and w898547118');
  assert.match(roadsSrc, /if \(y >= 8\.5 && !isGambirXover && !isMrtPocket\)/, 'MRT pocket/turnout tracks must ride unified viaduct deck without colliding inner U-girders');

  /* Blok M Square diagonal chevron panels capped at y=5.8..19.8 m so y=23.6 m signage has zero overlap */
  assert.match(mblocCode, /const panH = 14\.0;/, 'Blok M Square diagonal panels must stop cleanly below upper signage frieze');
  assert.match(mblocCode, /23\.6,\s*22\.0,\s*4\.6,\s*logoBlokMSq/, 'Blok M Square North sign must mount cleanly inside unobstructed upper frieze');

  /* Stage-0 BLOKM_NO_TREE_RECTS keeps Lapangan Bhayangkara pitch, Terminal Blok M, & Peruri ponds tree-free */
  const treesSrc = fs.readFileSync(path.join(ROOT, 'src/world/vegetation/trees-wind-bakes.js'), 'utf8');
  assert.match(treesSrc, /BLOKM_NO_TREE_RECTS/, 'trees-wind-bakes.js must exclude Stage-0 trees from Lapangan Bhayangkara & Terminal Blok M');
});

test('Blok M & northern civic compounds emit 4000+ finite non-NaN geometries and 150+ EXTRA_TREES', async () => {
  const THREE = await import('three');
  const { initBlokmCswMbloc } = await import(BLOKM_MAIN);
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(DATA_FILE)));
  const q = raw[0].q;
  const recs = new Map();
  for (let i = 1; i < raw.length; i++) recs.set(raw[i].id, raw[i]);

  const pts2 = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i] * q, a[i + 1] * q]); return p; };
  const areaR = r => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s * 0.5; };
  const orient = rs => rs.map((rg, i) => { const s = areaR(rg); return (i === 0 ? s < 0 : s > 0) ? rg.slice().reverse() : rg; });
  const centroid = ring => { let x = 0, z = 0; for (const p of ring) { x += p[0]; z += p[1]; } return [x / ring.length, z / ring.length]; };
  const frame = (cx, cz, a) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] }; };
  const obbOf = ring => {
    const [cx, cz] = centroid(ring); let sxx = 0, szz = 0, sxz = 0;
    ring.forEach(([x, z]) => { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); });
    const fr = frame(cx, cz, 0.5 * Math.atan2(2 * sxz, sxx - szz));
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const du = (x - cx) * fr.u[0] + (z - cz) * fr.u[1], dv = (x - cx) * fr.v[0] + (z - cz) * fr.v[1]; u0 = Math.min(u0, du); u1 = Math.max(u1, du); v0 = Math.min(v0, dv); v1 = Math.max(v1, dv); }
    return Object.assign(fr, { u0, u1, v0, v1, L: u1 - u0, W: v1 - v0 });
  };
  const box = (fr, du, dv, y0, lu, h, lv) => { const [x, z] = fr.P(du, dv); return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h / 2, z); };
  const cyl = (x, z, y0, h, r0, r1, seg = 12) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h / 2, z);
  const ext = (rings, y0, y1) => { const sh = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1]))); rings.slice(1).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))))); return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0, 0); };
  const edges = (ring, minL = 0) => { const out = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l >= minL) out.push({ a, b, l, t: [dx / l, dz / l], n: [dz / l, -dx / l], fr: frame(a[0], a[1], Math.atan2(dz, dx)) }); } return out; };
  const flatPoly = (ring, y = 0) => new THREE.ShapeGeometry(new THREE.Shape(ring.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2).translate(0, y, 0);

  const prevWin = globalThis.window;
  globalThis.window = { __EXTRA_SHRUBS: [] };
  let total = 0, bad = 0;
  const dummyMat = new THREE.MeshStandardMaterial();
  const LMK = {
    put(_mat, geo) {
      total++;
      const pa = geo?.attributes?.position?.array;
      if (!pa) { bad++; return; }
      for (let i = 0; i < pa.length; i++) {
        if (!Number.isFinite(pa[i])) { bad++; break; }
      }
      geo.dispose?.();
    },
  };
  const ctx = {
    LK: { frame, box, edges, obbOf }, LMK, box, cyl, edges, ext, flatPoly, orient, pts2,
    archGlassPBR: m => m, archSolidPBR: m => m, mkCanvasPBR: () => dummyMat, patch: m => m, rep: a => a,
    goldM: dummyMat, matAndesite: dummyMat, matTerra: dummyMat, spbuRed: dummyMat, stoneLM: dummyMat, woodLM: dummyMat,
    w1Bronze: dummyMat, w1PO: {}, w1Pool: dummyMat,
    CUSTOM_STERILE_RECTS: [], state: { EXTRA_TREES: [] }, WORLD_ANCHORS: { seats: [], landmarks: [] },
    hj: () => 0.5, addFeat: () => 1,
    addDet(id, fn) {
      const r = recs.get(id);
      if (!r) return;
      const ring = orient(r.r.map(pts2))[0];
      const o = obbOf(ring), [cx, cz] = o.P((o.u0 + o.u1) / 2, (o.v0 + o.v1) / 2);
      fn({ r, fid: 1, ring, baseRing: ring, o, cx, cz, f: frame(cx, cz, o.a) });
    },
    _logoCache: new Map(),
    resources: { createScope: () => ({ track: x => x }) },
  };
  try {
    initBlokmCswMbloc(ctx);
  } finally {
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }

  assert.ok(total >= 7000, `Expected >= 7000 emitted geometries across full Blok M + M Bloc + Blok M Square overhaul, got ${total}`);
  assert.equal(bad, 0, `Detected ${bad} invalid/NaN geometries in Blok M & CSW overhaul`);
  assert.ok(ctx.state.EXTRA_TREES.length >= 190, `Expected >= 190 Stage-1 EXTRA_TREES, got ${ctx.state.EXTRA_TREES.length}`);
  assert.ok(ctx.CUSTOM_STERILE_RECTS.length >= 10, `Expected >= 10 sterile civic/terminal plaza rects, got ${ctx.CUSTOM_STERILE_RECTS.length}`);
});

test('Blok M commercial core resolves to kebayoran_senopati (not suburban elite villa grammar)', async () => {
  const { resolveJakartaDistrict } = await import(path.join(ROOT, 'src/world/buildings/regional-grammars/jakarta-districts.js'));
  assert.equal(resolveJakartaDistrict(-3100, 6390), 'kebayoran_senopati'); // M Bloc Space
  assert.equal(resolveJakartaDistrict(-2860, 6500), 'kebayoran_senopati'); // Falatehan
  assert.equal(resolveJakartaDistrict(-2978, 6740), 'kebayoran_senopati'); // Blok M Square
  assert.equal(resolveJakartaDistrict(-4150, 5600), 'kebayoran_elite');    // Pakubuwono villa belt untouched
});
