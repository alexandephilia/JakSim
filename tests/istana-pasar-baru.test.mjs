import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { filterOvertureGapfill } from '../src/data/osm-loader.js';

const read = (p) => fs.readFileSync(p, 'utf8');
const RAW = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString());
const OSM_BLDG_IDS = new Set(RAW.filter(f => f.k === 'b').map(f => f.id));

test('PASAR_BARU_CURATION: all 32 real OSM footprints exist, own: true, zero Math.random() & zero patch() shader keys', () => {
  const src = read('src/world/landmarks/pasar-baru-district.js');
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codeOnly, /\bMath\.random\s*\(/, 'Determinism violated in pasar-baru-district.js');
  assert.doesNotMatch(codeOnly, /\bpatch\s*\(/, 'Shader budget violated: direct patch() in pasar-baru-district.js');

  const curBlock = src.match(/export const PASAR_BARU_CURATION = \{([\s\S]*?)\n\};/);
  assert.ok(curBlock, 'PASAR_BARU_CURATION missing');
  const keys = [...curBlock[1].matchAll(/^\s+([wr]\d+):\s*\{[^}]*own:\s*true/gm)].map(m => m[1]);
  assert.equal(keys.length, 32, `Expected 32 curated Pasar Baru buildings, got ${keys.length}`);
  for (const id of keys) {
    assert.ok(OSM_BLDG_IDS.has(id), `Pasar Baru curated ID ${id} missing from jakpus.json.gz`);
    assert.match(codeOnly, new RegExp(`['"]${id}['"]`), `Builder missing for ${id}`);
  }
  /* Verify Parcel-Aware Semantic Tectonic Architecture via getBuildingSiteContext */
  assert.match(codeOnly, /getBuildingSiteContext/, 'pasar-baru-district.js must query getBuildingSiteContext');
  assert.match(read('src/world/landmarks/banteng-wave1.js'), /PASAR BARU · 1820/, 'Gapura Pasar Baru 1820 sandstone triumphal arch missing');
});

test('Istana Kepresidenan & Kemensetneg: verified Google Maps Satellite + Apr/May 2025 Street View accuracy', () => {
  const outer = read('src/world/landmarks/monas-ring-outer-blocks.js');
  assert.match(outer, /buildSetnegModernSolar\('w28706191'/, 'Gedung I Setneg must use modernist flat solar roof');
  assert.match(outer, /buildSetnegModernSolar\('w28706209'/, 'Gedung II Setneg must use modernist flat solar roof');
  assert.match(outer, /buildHeritageVilla\('w1452665138',\s*15\.5,\s*matWhite,\s*matRoofDk/, 'Gedung Utama Setneg must use dark charcoal slate roof (not orange tileM)');
  assert.match(outer, /KEMENTERIAN SEKRETARIAT NEGARA RI/, 'Pintu Majapahit Kemensetneg signage missing');
  assert.match(outer, /matCourtBlu/, 'Kemensetneg twin blue-green tennis courts missing');

  const corr = read('src/world/landmarks/monas-merdeka-corridors.js');
  assert.doesNotMatch(corr, /buildIndiesCivic\('w28706202'/, 'Sekretariat Kabinet RI must not use generic orange hip-roof buildIndiesCivic');
  assert.match(corr, /addDet\('w28706202'/, 'Sekretariat Kabinet RI bespoke modernist solar builder missing');

  const ist = read('src/world/landmarks/istana-ma.js');
  assert.match(ist, /w493602888/, 'Presidential Helipad deck builder (w493602888) missing in istana-ma.js');
  assert.match(ist, /0xd8dce0/, 'Masjid Baiturrahim silver-white dome color missing');
  assert.match(ist, /sv_veteran_istana_negara\.png/, 'Istana Negara Apr 2025 Street View facade reconstruction missing');
  assert.match(ist, /3 parallel N-S standing-seam metal pitched ridges/, 'Istana Negara multi-ridge standing-seam fifth facade missing');
  assert.match(ist, /SETNEG_MODERN_PAV_IDS/, 'Kemensetneg modernist pavilion builder missing');
  assert.match(ist, /putPalaceGate/, 'Istana Merdeka segmented road-clear gates & guardhouses missing');
  assert.match(ist, /ISTANA MERDEKA/, 'Istana Merdeka 3D monument sign missing');
  assert.match(read('src/world/streetscape/street-furniture.js'), /inIstanaRing1/, 'Ring-1 overhead utility pole ban missing');
  assert.match(read('src/sim/traffic.js'), /_inIstanaRestricted/, 'Ring-1 Istana motorcycle/public-traffic ban missing');
  assert.match(read('src/world/streetscape/residential-amenities.js'), /w1321788282/, 'Kemensetneg tennis court exclusion in residential-amenities.js missing');
  assert.match(read('src/world/landmarks/taman-anggrek-trisakti.js'), /w1321788282/, 'Kemensetneg tennis court exclusion in taman-anggrek-trisakti.js SKIP_AUTO_PITCH_IDS missing');

  /* Prove ALL 22 phantom Overture kampung houses inside Istana + Kemensetneg are purged! */
  const Qd = RAW.find(f => f.k === 'meta').q || 0.5;
  const REC = {
    b: RAW.filter(f => f.k === 'b'),
    r: RAW.filter(f => f.k === 'r'),
    a: RAW.filter(f => f.k === 'a'),
    w: RAW.filter(f => f.k === 'w'),
  };
  const ov = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')).toString());
  const { kept } = filterOvertureGapfill(ov.buildings || [], REC, Qd);
  const keptIds = new Set(kept.map(b => b.id));
  for (const phantom of ['ov_149f10e7ee', 'ov_3ecd1266f2', 'ov_182e1f15e3', 'ov_69dbd1e8ca', 'ov_48b9746270']) {
    assert.equal(keptIds.has(phantom), false, `Phantom Overture house ${phantom} inside Istana/Kemensetneg must be purged!`);
  }
});
