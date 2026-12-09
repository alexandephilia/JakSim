import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MID_SRC = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/tomang-mid-corridor.js'), 'utf8');
const RAYA_SRC = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/tomang-raya-corridor.js'), 'utf8');
const TRANSIT_SRC = fs.readFileSync(path.join(ROOT, 'src/world/streetscape/transit-decor.js'), 'utf8');
const TA_SRC = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/taman-anggrek-trisakti.js'), 'utf8');

test('transit-decor.js guards roadside videotrons against CUSTOM_STERILE_RECTS and purges rogue Tomang billboard', () => {
  assert.match(TRANSIT_SRC, /ctx\.CUSTOM_STERILE_RECTS/, 'isSterileVT must enforce CUSTOM_STERILE_RECTS');
  assert.doesNotMatch(TRANSIT_SRC, /106\.7966,\s*-6\.1786/, 'Rogue floating Simpang Tomang videotron must remain deleted');
  assert.doesNotMatch(TRANSIT_SRC, /106\.7988,\s*-6\.1766/, 'Rogue Jl. Tomang Raya videotron must remain deleted');
});

test('tomang-mid-corridor.js owns Zones B & C cleanly with zero Math.random(), zero new patch() keys, and no duplicate shells in taman-anggrek-trisakti.js', () => {
  const codeOnly = MID_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(codeOnly, /Math\.random\s*\(/, 'tomang-mid-corridor.js must be 100% deterministic');
  assert.doesNotMatch(codeOnly, /\bpatch\s*\(/, 'tomang-mid-corridor.js must not call raw patch() (uses shared channel & arch PBR keys)');

  // Verify key Zone B & C architectural landmarks are registered in tomang-mid-corridor.js
  for (const id of [
    'w121716578', // Gedung Mandala / The Victoria
    'w1572369586', // Griya Sinta
    'w498169279', // Cermati.com
    'w156915071', // Wisma Lampung
    'w521437854', // Malaysia Airlines / PT Salvus
    'w521437842', // Bank Danamon
    'w521437836', // Business Hotel Tomang
    'w521437835', // Radeva / TIKI
    'w521437829', // Wisma Lumbini
    'w497108859', // CIMB Niaga
    'w121716541', // Gedung Darmawan
    'w121716556', // Gedung Batik Semar
  ]) {
    assert.ok(MID_SRC.includes(`'${id}'`), `Expected ${id} to be owned by tomang-mid-corridor.js`);
    assert.ok(!new RegExp(`addDet\\(['"]${id}['"]`).test(TA_SRC), `${id} must not be duplicate-registered in taman-anggrek-trisakti.js`);
  }

  // Verify Zone A fixes in tomang-raya-corridor.js
  assert.match(RAYA_SRC, /addDet\('w518301900'/, 'Sekretariat RW 01 (w518301900) must have bespoke architecture');
  assert.match(RAYA_SRC, /PT PUPUK INDONESIA LOGISTIK \/ WISMA 101/, 'w521178709 must include Wisma 101 + Tennis Court split');
  assert.match(RAYA_SRC, /sProj < -55 \|\| sProj > 935/, 'Wild tree suppression must cover Simpang Tomang, Tennis Court, & full corridor');
});

test('Polish Pass 2 & 3 invariants: zero opaque ext([ring]) shells, road-clipped footprints/canopies, embedded non-coplanar ground slabs, closed hip roofs, and 5-typology roofs', () => {
  const midCode = MID_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const ggSrc = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/ground-grammar.js'), 'utf8');
  assert.doesNotMatch(midCode, /ext\s*\(\s*\[\s*ring\s*\]/, 'tomang-mid-corridor.js must never extrude a solid outer ext([ring]) shell over recessed glass');

  for (const kind of ['terrace_pergola', 'solar_farm', 'atrium_skylight', 'garden_court', 'civic_mech']) {
    assert.ok(midCode.includes(`'${kind}'`), `Fifth-facade roof composer must actively use typology '${kind}'`);
  }
  assert.match(midCode, /putProfiledHipRoof\s*\(/, 'Hip roofs must use true closed profiled geometry, not open black boxes');
  assert.match(midCode, /clipRingClearOfRoads\s*\(/, 'Road-encroaching corner footprints must be clipped strictly clear of carriageways');
  assert.match(midCode, /emitClosedHipRoof\s*\(/, 'SE corner commercial buildings must emit closed hip roofs');
  assert.match(midCode, /putStreetProp\s*\(/, 'Mid-corridor must emit road-clear contextual Jakarta street props');
  assert.match(ggSrc, /box\(fr,\s*0,\s*pedD \* 0\.5,\s*y0 - 0\.18/, 'ground-grammar commercial forecourt must embed slabs -0.18 m into terrain');

  // Verify KPP Pratama (w518301830) uses recessed facade + hollow royal-blue parapet (never solid roof cap)
  const kppIdx = RAYA_SRC.indexOf("addDet('w518301830'");
  const kppEnd = RAYA_SRC.indexOf("addDet('w156915176'", kppIdx);
  const kppBlock = RAYA_SRC.slice(kppIdx, kppEnd);
  assert.match(kppBlock, /putRecessedFacadeRing\s*\(/, 'KPP Pratama must use putRecessedFacadeRing on all 4 elevations');
  assert.match(kppBlock, /hollowParapet\s*\(\s*ring/, 'KPP Pratama crown parapet must be hollow, never a solid roof cap');
  assert.doesNotMatch(kppBlock, /ext\s*\(\s*\[\s*ring\s*\]/, 'KPP Pratama must not wrap recessed glass in a solid outer ext([ring]) shell');
});
