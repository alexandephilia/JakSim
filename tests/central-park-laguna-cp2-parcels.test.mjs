import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { filterOvertureGapfill } from '../src/data/osm-loader.js';

const CP_SRC = fs.readFileSync(new URL('../src/world/landmarks/central-park.js', import.meta.url), 'utf8');

test('Central Park Laguna removes raw 34x16m square white box and replaces with road-contoured islands & unified CP2 North parcels', () => {
  assert.doesNotMatch(
    CP_SRC,
    /box\(fLagAp,\s*0,\s*0,\s*0\.02,\s*34\.0,\s*0\.08,\s*16\.0\)/,
    'Raw 34x16m rectangular white slab fLagAp must stay deleted (replaced by road-contoured islands)',
  );
  assert.doesNotMatch(
    CP_SRC,
    /const forecourtBasePoly = \[/,
    'Raw 138x180m rectangular white concrete blanket forecourtBasePoly must stay deleted (never slice across curved roads)',
  );
  assert.match(CP_SRC, /const lagunaInnerCrescent = \[/, 'Laguna arrival must use contoured crescent polygon');
  assert.match(CP_SRC, /const lagunaLoopIsland = \[/, 'Laguna drive loop must contain contoured sculpted island');
  assert.match(CP_SRC, /const sohoNwParkingPoly = \[/, 'CP2 North / Soho Capital NW parcel P1 must be composed as contoured parking/pedestrian/utility compound');
  assert.match(CP_SRC, /const yForkPlazaPoly = \[/, 'Central Y-fork parcel P2 must be composed as contoured shaded terrace');
  assert.match(CP_SRC, /const northParkwayIsland = \[/, 'North parkway parcel P3 must be composed as contoured gateway island');
});

test('All Laguna & CP2 North contoured parcel polygons clear 100% of live OSM carriageways (>= 0.45 m) & Kali Grogol water', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))).toString());
  const Qd = raw.find(f => f.k === 'meta')?.q || 0.5;
  const roads = raw.filter(f => f.k === 'r' && f.p && f.p.length >= 4 && !/^(steps|footway|path)$/.test(f.c || ''));
  const waters = raw.filter(f => f.k === 'w' && f.p && f.p.length >= 4);

  const WIDE = new Set([
    'w328302959', 'w328302966', 'w453251089', 'w467572366', 'w800662223', 'w800662227',
    'w1502558094', 'w1502558095', 'w1510396962', 'w1510396970', 'w1510396971', 'w1510396972',
    'w453465625', 'w463402369', 'w463402370', 'w463404482', 'w756805671', 'w756805672', 'w756805673', 'w780453940',
  ]);
  for (const r of roads) {
    if (/Podomoro Avenue/i.test(r.n || '') && (r.w || 4) < 5.6) r.w = 5.8;
    else if (WIDE.has(r.id) && (r.w || 3) < 4.6) r.w = 4.6;
  }

  const ptSeg = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  };

  const extractPoly = (varName) => {
    const m = CP_SRC.match(new RegExp(`const ${varName} = \\[([\\s\\S]*?)\\];`));
    assert.ok(m, `Missing polygon ${varName} in central-park.js`);
    const pts = [];
    const re = /\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/g;
    let pm;
    while ((pm = re.exec(m[1])) !== null) pts.push([+pm[1], +pm[2]]);
    assert.ok(pts.length >= 4, `${varName} must have >= 4 contoured vertices`);
    return pts;
  };

  for (const name of ['lagunaInnerCrescent', 'lagunaLoopIsland', 'lagunaEastPocket', 'sohoNwParkingPoly', 'yForkPlazaPoly', 'northParkwayIsland']) {
    const poly = extractPoly(name);
    let minRoad = 1e9, hitR = '', minWater = 1e9;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const steps = Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.0));
      for (let s = 0; s <= steps; s++) {
        const px = a[0] + (b[0] - a[0]) * (s / steps);
        const pz = a[1] + (b[1] - a[1]) * (s / steps);
        for (const r of roads) {
          const hw = (r.w || 5) * 0.5;
          for (let k = 0; k < r.p.length - 2; k += 2) {
            const d = ptSeg(px, pz, r.p[k] * Qd, r.p[k + 1] * Qd, r.p[k + 2] * Qd, r.p[k + 3] * Qd) - hw;
            if (d < minRoad) { minRoad = d; hitR = r.id; }
          }
        }
        for (const w of waters) {
          const hw = (w.w || 10) * 0.5;
          for (let k = 0; k < w.p.length - 2; k += 2) {
            const d = ptSeg(px, pz, w.p[k] * Qd, w.p[k + 1] * Qd, w.p[k + 2] * Qd, w.p[k + 3] * Qd) - hw;
            if (d < minWater) minWater = d;
          }
        }
      }
    }
    assert.ok(minRoad >= 0.45, `${name} intrudes into road ${hitR}: minRoad=${minRoad.toFixed(2)}m`);
    assert.ok(minWater >= 2.0, `${name} intrudes into Kali Grogol water: minWater=${minWater.toFixed(2)}m`);
  }
});

test('Central Park purges ALL phantom Overture random houses (ov_1385685801 etc.) and fixes Podomoro Avenue U-turn coplanar overlap', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString());
  const Qd = raw.find(f => f.k === 'meta').q || 0.5;
  const REC = {
    b: raw.filter(f => f.k === 'b'),
    r: raw.filter(f => f.k === 'r'),
    a: raw.filter(f => f.k === 'a'),
    w: raw.filter(f => f.k === 'w'),
  };
  const ov = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')).toString());
  const { kept } = filterOvertureGapfill(ov.buildings || [], REC, Qd);
  const keptIds = new Set(kept.map(b => b.id));
  for (const phantom of ['ov_1385685801', 'ov_15dd25434b', 'ov_e6ccaf1e8f', 'ov_c25ad2d450', 'ov_dd2aafcdf2', 'ov_fb74b24d76', 'ov_07e6185b28']) {
    assert.equal(keptIds.has(phantom), false, `Phantom Overture random house ${phantom} must be purged inside Central Park!`);
  }
  const roadsSrc = fs.readFileSync('src/world/roads.js', 'utf8');
  assert.match(roadsSrc, /'w1510396965',\s*'w1510396964'/, 'Coplanar duplicate Podomoro Avenue traces w1510396965/64 must be suppressed');
  assert.match(roadsSrc, /w662240404_uturn_s/, 'w662240404 must split at U-turn T-junction [-4059, -907.5]');
  assert.match(roadsSrc, /w277748217_uturn_n/, 'w277748217 must split at U-turn T-junction [-4049, -891.5]');
});
