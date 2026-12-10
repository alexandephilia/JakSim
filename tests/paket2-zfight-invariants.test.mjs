import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = p => fs.readFileSync(p, 'utf8');

test('archSolidPBR preserves explicit caller polygonOffset & origKey; archGlassPBR always enforces slope-free recessed (0, +2.0)', () => {
  const bw = read('src/world/landmarks/banteng-wave1.js');
  const gIdx = bw.indexOf('const archGlassPBR =');
  const sIdx = bw.indexOf('const archSolidPBR =');
  assert.ok(gIdx > 0 && sIdx > gIdx);
  const gHead = bw.slice(gIdx, gIdx + 450);
  const sHead = bw.slice(sIdx, sIdx + 450);
  assert.match(gHead, /mat\.userData\.origKey\s*=/, 'archGlassPBR must save origKey');
  assert.match(gHead, /mat\.polygonOffsetFactor\s*=\s*0;\s*mat\.polygonOffsetUnits\s*=\s*2\.0;/, 'archGlassPBR must enforce slope-free recessed offset (0, +2.0)');
  assert.match(sHead, /mat\.userData\.origKey\s*=/, 'archSolidPBR must save origKey');
  assert.match(sHead, /if\s*\(!mat\.polygonOffset\)/, 'archSolidPBR must not clobber explicit caller polygonOffset');
});

test('LMK._flushGen respects origKey in isExcludedMat and requires matching polygonOffset before merging', () => {
  const tk = read('src/world/landmarks/toolkit.js');
  assert.match(tk, /const\s+origKey\s*=\s*mat\.userData\?\.origKey\s*\|\|\s*''/);
  assert.match(tk, /hasCustomGroundPO/);
  assert.match(tk, /canMergeSolid\s*=\s*mKey\s*===\s*'archSolidPBR_shared'\s*&&\s*baseOpaqueOk\s*&&\s*solidPoMatch/);
  assert.match(tk, /canMergeGlass\s*=\s*mKey\s*===\s*'archGlassPBR_shared'\s*&&\s*baseOpaqueOk\s*&&\s*glassPoMatch/);
  assert.match(tk, /else if\s*\(isMicro\s*&&\s*!isExcludedMat\s*&&\s*!mergeSet\)/, 'excluded or shared-mergeSet geometries without aRkFade must never mix into rangka detailCells');
});

test('horizontal road decals with polygonOffsetFactor=-4 always set explicit polygonOffsetUnits', () => {
  for (const fp of [
    'src/world/landmarks/sparman-central-park-corridor.js',
    'src/world/landmarks/tanjung-duren-canal-corridor.js',
    'src/world/landmarks/tol-merak-arjuna-corridor.js',
  ]) {
    const src = read(fp);
    for (const m of src.matchAll(/polygonOffsetFactor\s*[:=]\s*-4/g)) {
      const slice = src.slice(m.index, m.index + 120);
      assert.match(slice, /polygonOffsetUnits\s*[:=]\s*-\d+/, `${fp} has slope-only polygonOffsetFactor=-4 without polygonOffsetUnits`);
    }
  }
});

test('Kyai Tapa & Tanjung Duren Selatan bespoke jacket addDet IDs are registered in BESPOKE_DET_IDS and BESPOKE_JACKET_IDS', () => {
  const osm = read('src/world/buildings/osm-buildings.js');
  const detStart = osm.indexOf('const BESPOKE_DET_IDS = new Set([');
  const jktStart = osm.indexOf('const BESPOKE_JACKET_IDS = new Set([');
  const jktEnd = osm.indexOf(']);', jktStart);
  const detBlock = osm.slice(detStart, jktStart);
  const jktBlock = osm.slice(jktStart, jktEnd);
  for (const id of ['w518483324', 'w156926464', 'w514712490', 'w515415658', 'w515415659', 'w499848397', 'w514712503']) {
    assert.ok(detBlock.includes(`'${id}'`), `${id} missing from BESPOKE_DET_IDS`);
    assert.ok(jktBlock.includes(`'${id}'`), `${id} missing from BESPOKE_JACKET_IDS`);
  }
});

test('zero narrow safeInset solid-vs-glass (< 0.45 m) coplanar wraps remain across src/world/landmarks/', () => {
  const dir = 'src/world/landmarks';
  const offenders = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    const p = path.join(dir, f);
    const lines = read(p).split('\n');
    const solids = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (/\baddDet\s*\(|\bfunction\s+/.test(l)) solids.length = 0;
      const mp = l.match(/LMK\.put\(\s*([a-zA-Z0-9_$.]+)\s*,/);
      if (!mp) continue;
      const mat = mp[1];
      const mi = l.match(/ext\(\s*\[\s*safeInset\(\s*ring\s*,\s*([0-9.]+)\s*\)/);
      if (!mi) continue;
      const d = Number(mi[1]);
      if (/Deck|Roof/i.test(mat)) continue; // rooftop slabs sit above window bands (non-overlapping Y)
      const isGlass = /[Gg]lass|win[A-Z]/.test(mat);
      if (!isGlass) {
        solids.push({ ln: i + 1, mat, d });
        if (solids.length > 8) solids.shift();
      } else {
        for (const s of solids) {
          if (i + 1 - s.ln > 12) continue;
          const gap = s.d - d;
          if (gap > 0.001 && gap < 0.45) {
            offenders.push(`${f}:L${s.ln}(${s.mat}:${s.d})<->L${i + 1}(${mat}:${d}) gap=${gap.toFixed(2)}m`);
          }
        }
      }
    }
  }
  assert.deepEqual(offenders, [], `Coplanar narrow safeInset solid/glass pairs found:\n${offenders.join('\n')}`);
});
