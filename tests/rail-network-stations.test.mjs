import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import {
  solveStationTrackEnvelope,
  sudirmanBridgeElevation,
  JAKARTA_RAIL_SERVICES,
} from '../src/world/arch/rail-station-frame.js';

const ROOT = process.cwd();
const rawData = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data/jakpus.json.gz'))));
const meta = rawData[0];
const Q = meta.q;
const pts = arr => {
  const out = [];
  for (let i = 0; i < arr.length; i += 2) out.push([arr[i] * Q, arr[i + 1] * Q]);
  return out;
};
const OSM_ROADS = rawData.filter(r => r.k === 'r');
const OSM_RAILS = rawData.filter(r => r.k === 'l');
const OSM_BLDS = rawData.filter(r => r.k === 'b');
const PALMERAH_CANAL_BR = new Set(['w498447355', 'w498447357']);
const RAIL_LIST = OSM_RAILS.map(r => {
  const isLow = ((r.y || 0) > 0 && (r.y || 0) < 8.5) || PALMERAH_CANAL_BR.has(r.id);
  const y = isLow ? 0 : (r.y || 0);
  return { r, y, pl: { p: pts(r.p) } };
});

test('Sudirman Dukuh Atas Overpass: 0.000 m step at all 8 North/South abutment joints & smooth C1 ramps', () => {
  const y0 = 0.50;
  const northJoints = [
    ['w453253825', [-513.0, 1996.5]],
    ['w485764788', [-506.0, 1998.5]],
    ['w1214084112', [-499.0, 2000.5]],
    ['w11591853', [-491.0, 2002.5]],
  ];
  const southJoints = [
    ['w453253825', [-550.5, 2162.0]],
    ['w485764788', [-543.5, 2163.5]],
    ['w1214084112', [-536.0, 2165.0]],
    ['w692808096', [-528.5, 2166.5]],
  ];
  for (const [id, [x, z]] of [...northJoints, ...southJoints]) {
    const y = sudirmanBridgeElevation(x, z, y0, 6.8);
    assert.equal(y, y0, `${id} abutment (${x},${z}) must land at exact y0=${y0}, got ${y}`);
  }
  /* Full 6.8 m clearance over KRL Sudirman (-518, 2067) & Kanal Banjir Barat (-528, 2110) */
  assert.ok(sudirmanBridgeElevation(-518, 2067, y0, 6.8) >= y0 + 6.79, 'must hold full crest over KRL Sudirman');
  assert.ok(sudirmanBridgeElevation(-528, 2110, y0, 6.8) >= y0 + 6.79, 'must hold full crest over Kanal Banjir Barat');
  /* Smooth civil grade: check max slope along bridge centerline <= 22% (smoothstep max = 1.5 * 6.8 / 51 = 20.0%) */
  const road = OSM_ROADS.find(r => r.id === 'w485764788');
  const rp = pts(road.p);
  const a = rp[0], b = rp[rp.length - 1];
  let maxGrade = 0;
  for (let i = 0; i < 160; i++) {
    const t0 = i / 160, t1 = (i + 1) / 160;
    const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0;
    const x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
    const ds = Math.hypot(x1 - x0, z1 - z0);
    const dy = Math.abs(sudirmanBridgeElevation(x1, z1, y0, 6.8) - sudirmanBridgeElevation(x0, z0, y0, 6.8));
    maxGrade = Math.max(maxGrade, dy / ds);
  }
  assert.ok(maxGrade <= 0.22, `Sudirman ramp slope ${maxGrade.toFixed(3)} exceeds smoothstep bound`);
});

test('solveStationTrackEnvelope: ZERO train-vs-platform collisions across all 12 Jakarta stations', () => {
  const stations = [
    { id: 'w201183532', name: 'Gambir',          yMin: 6,   yMax: 14, L: 152, W: 44, expectIslands: 2 },
    { id: 'w487370395', name: 'Gondangdia',      yMin: 6,   yMax: 14, L: 196, W: 38, expectIslands: 0 },
    { id: 'w605535396', name: 'Karet',           yMin: -1,  yMax: 4,  L: 128, W: 32, expectIslands: 0 },
    { id: 'w625878921', name: 'BNI City',        yMin: -1,  yMax: 4,  L: 220, W: 28, expectIslands: 0 },
    { id: 'w605550229', name: 'Sudirman',        yMin: -1,  yMax: 4,  L: 175, W: 28, expectIslands: 0 },
    { id: 'w605539345', name: 'Palmerah',        yMin: -1,  yMax: 4,  L: 124, W: 40, expectIslands: 0 },
    { id: 'w661773062', name: 'MRT ASEAN',       yMin: 9,   yMax: 15, L: 160, W: 30, expectIslands: 0 },
    { id: 'w661773063', name: 'MRT Blok M BCA',  yMin: 9,   yMax: 15, L: 174, W: 44, expectIslands: 2 },
    { id: 'w1068919545', name: 'LRT Dukuh Atas', yMin: 8.5, yMax: 15, L: 130, W: 32, expectIslands: 0 },
    { id: 'w1238740849', name: 'LRT Setiabudi',  yMin: 8.5, yMax: 15, L: 126, W: 32, expectIslands: 0 },
    { id: 'w1239624793', name: 'LRT Rasuna Said',yMin: 8.5, yMax: 15, L: 122, W: 32, expectIslands: 0 },
    { id: 'w1240891731', name: 'LRT Kuningan',   yMin: 8.5, yMax: 15, L: 126, W: 32, expectIslands: 0 },
  ];

  for (const st of stations) {
    const b = OSM_BLDS.find(x => x.id === st.id);
    assert.ok(b, `Missing OSM station ${st.id}`);
    const rg = pts(b.r[0]);
    const cx = rg.reduce((s, p) => s + p[0], 0) / rg.length;
    const cz = rg.reduce((s, p) => s + p[1], 0) / rg.length;
    const env = solveStationTrackEnvelope(RAIL_LIST, {
      cx, cz, L: st.L, W: st.W, yMin: st.yMin, yMax: st.yMax, trackClearHalf: 1.72,
    });
    assert.ok(env, `${st.name} must resolve rail envelope`);
    assert.ok(env.trackBands.length >= 2, `${st.name} must detect >=2 rail track segments, got ${env.trackBands.length}`);
    if (st.expectIslands > 0) {
      assert.equal(env.islandPlatforms.length, st.expectIslands, `${st.name} must resolve ${st.expectIslands} island platforms`);
    }
    /* Verify every track band lies strictly inside [outerClearMin + 1.65, outerClearMax - 1.65] and disjoint from island platforms */
    for (const tb of env.trackBands) {
      assert.ok(tb.vMin >= env.outerClearMin + 1.65, `${st.name} track ${tb.id} vMin=${tb.vMin.toFixed(2)} violates outerClearMin=${env.outerClearMin.toFixed(2)}`);
      assert.ok(tb.vMax <= env.outerClearMax - 1.65, `${st.name} track ${tb.id} vMax=${tb.vMax.toFixed(2)} violates outerClearMax=${env.outerClearMax.toFixed(2)}`);
      for (const [ia, ib] of env.islandPlatforms) {
        const overlaps = tb.vMax + 1.65 > ia && tb.vMin - 1.65 < ib;
        assert.equal(overlaps, false, `${st.name} track ${tb.id} [${tb.vMin.toFixed(2)}..${tb.vMax.toFixed(2)}] clips island [${ia.toFixed(2)}..${ib.toFixed(2)}]`);
      }
    }
  }
});

test('Inter-regional Jakarta rail service registry & source guards (Gambir 4-track, LRT open portal, videotron & JPO clearance)', () => {
  const expectedCorridors = [
    'Bogor-A', 'Bogor-B', 'KAI-Gambir-SB', 'KAI-Gambir-NB',
    'Cikarang-A', 'Cikarang-B', 'Rangkas-A', 'Rangkas-B',
    'MRT-NS-South', 'MRT-NS-North', 'LRT-Jabodebek-SB', 'LRT-Jabodebek-NB',
  ];
  for (const name of expectedCorridors) {
    assert.ok(JAKARTA_RAIL_SERVICES[name]?.regionLink, `Missing inter-regional service metadata for ${name}`);
  }

  const roadsSrc = fs.readFileSync(path.join(ROOT, 'src/world/roads.js'), 'utf8');
  assert.match(roadsSrc, /sudirmanBridgeElevation/, 'roads.js must use C1 projected Sudirman bridge elevation');
  assert.match(roadsSrc, /w689908508/, 'roads.js must harmonize cramped 5m Sudirman north approach w689908508');
  assert.match(roadsSrc, /_underLrt/, 'roads.js must lower JPOs crossing underneath LRT Jabodebek viaducts');

  const tdSrc = fs.readFileSync(path.join(ROOT, 'src/world/streetscape/transit-decor.js'), 'utf8');
  assert.match(tdSrc, /elevRailSegsVT/, 'transit-decor.js must guard roadside videotrons clear of elevated rail viaducts');
  assert.match(tdSrc, /solveStationTrackEnvelope/, 'transit-decor.js must align Gambir & Gondangdia platforms to full-length track envelopes');

  const jsSrc = fs.readFileSync(path.join(ROOT, 'src/world/streetscape/jaksel-env-details.js'), 'utf8');
  assert.match(jsSrc, /OPEN-BAY PORTAL FRAMES/, 'LRT Dukuh Atas must use open-bay portal frames so trains never clip end walls');
  assert.match(jsSrc, /w605535396/, 'Stasiun KRL Karet w605535396 must be owned and built open-bay');

  const trSrc = fs.readFileSync(path.join(ROOT, 'src/sim/trains-peds-life.js'), 'utf8');
  assert.match(trSrc, /KAI-Gambir-NB/, 'trains-peds-life.js must route KAI Intercity onto Stasiun Gambir outer tracks');
  assert.match(trSrc, /window\.__railNetworkAudit/, 'trains-peds-life.js must expose __railNetworkAudit');
});
