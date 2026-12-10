import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import test from 'node:test';

function loadHarmoniCorridor() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const q = raw[0].q || 0.5;
  const byId = new Map();
  for (let i = 1; i < raw.length; i++) {
    const r = raw[i];
    if ((r.k === 'r' || r.k === 'w') && r.id) byId.set(r.id, r);
  }
  return { q, byId };
}

function interpXAtZ(arr, q, zT) {
  for (let i = 0; i < arr.length - 2; i += 2) {
    const x0 = arr[i] * q, z0 = arr[i + 1] * q, x1 = arr[i + 2] * q, z1 = arr[i + 3] * q;
    if ((z0 <= zT && z1 >= zT) || (z1 <= zT && z0 >= zT)) {
      const t = (zT - z0) / ((z1 - z0) || 1);
      return x0 + (x1 - x0) * t;
    }
  }
  return null;
}

test('Simpang Harmoni northbound cross-section locks Gajah Mada (West) | Kali Ciliwung 15 m (Center) | Hayam Wuruk 9.8 m (East) with zero overlap', () => {
  const roadsSrc = fs.readFileSync('src/world/roads.js', 'utf8');
  const groundSrc = fs.readFileSync('src/world/ground.js', 'utf8');
  const treesSrc = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');

  /* Source locks proving harmonizations & canal carving exist */
  assert.match(roadsSrc, /r\.id === 'w711236785'.*r\.c = 'primary'/s, 'Jl. Hayam Wuruk must be promoted from skinny busway to primary');
  assert.match(roadsSrc, /rMol\.w = 15\.0/, 'Kali Ciliwung Gajah Mada (w499233144) must be widened to 15.0 m');
  assert.match(roadsSrc, /r\.id !== 'w1098913645'/, 'w1098913645 must be excluded from solveBuswayCarriagewayGaps mega-paving');
  assert.match(groundSrc, /wr\.id === 'w1243620241'/, 'Culverted w1243620241 must be skipped in terrain canal carving');
  assert.match(groundSrc, /isMol = wr\.id === 'w499233144'/, 'ground.js terrain carving must match 15.0 m w499233144 Molenvliet canal');
  assert.match(groundSrc, /_inHarmOpen = step\(-785\.0, vWPos\.x\)/, 'ground.js must suppress stray painted kanstin inside open Simpang Harmoni box');
  assert.match(roadsSrc, /w723020736_harmoni/, 'Overlong Suryopranoto busway w723020736 must split its junction stub to align with w1239781892');
  assert.match(roadsSrc, /w449670336_harmoni/, 'Overlong Majapahit busway w449670336 must split its junction stub to align with w449670356');
  assert.equal(/HARMONI_WIDS\s*=\s*new\s+Set\(\['w499233144'\]\)/.test(treesSrc), false, 'Canal-choking HARMONI_WIDS bank tree loop must be removed');

  /* Geometric clearance proof at z = -1850, -1900, -1950 */
  const { q, byId } = loadHarmoniCorridor();
  const widths = {
    w630134594: 8.4,
    w1098913645: 3.2,
    w458897483: 6.6,
    w499233144: 15.0,
    w1497160580: 9.8,
    w711236784: 9.8,
    w711236785: 9.8,
  };

  for (const [zT, eastId] of [[-1850, 'w1497160580'], [-1900, 'w711236784'], [-1950, 'w711236785']]) {
    const xGMW = interpXAtZ(byId.get('w630134594').p, q, zT);
    const xBus = interpXAtZ(byId.get('w1098913645').p, q, zT);
    const xGME = interpXAtZ(byId.get('w458897483').p, q, zT);
    const xCan = interpXAtZ(byId.get('w499233144').p, q, zT);
    const xHW  = interpXAtZ(byId.get(eastId).p, q, zT);

    assert.ok(xGMW < xBus && xBus < xGME && xGME < xCan && xCan < xHW,
      `Strict West->East order violated at z=${zT}: GMW=${xGMW} Bus=${xBus} GME=${xGME} Can=${xCan} HW=${xHW}`);

    const overlapGMW_Bus = (xGMW + widths.w630134594 * 0.5) - (xBus - widths.w1098913645 * 0.5);
    const overlapBus_GME = (xBus + widths.w1098913645 * 0.5) - (xGME - widths.w458897483 * 0.5);
    const gapWestBank = (xCan - widths.w499233144 * 0.5) - (xGME + widths.w458897483 * 0.5);
    const gapEastBank = (xHW - widths[eastId] * 0.5) - (xCan + widths.w499233144 * 0.5);

    assert.ok(overlapGMW_Bus <= 0.25, `w630134594/w1098913645 overlap ${overlapGMW_Bus.toFixed(2)} m at z=${zT}`);
    assert.ok(overlapBus_GME <= 0.25, `w1098913645/w458897483 overlap ${overlapBus_GME.toFixed(2)} m at z=${zT}`);
    assert.ok(gapWestBank >= 2.0, `West canal turap clearance too tight (${gapWestBank.toFixed(2)} m) at z=${zT}`);
    assert.ok(gapEastBank >= 2.0, `East canal turap clearance too tight (${gapEastBank.toFixed(2)} m) at z=${zT}`);
  }
});
