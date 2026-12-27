import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => fs.readFileSync(p, 'utf8');
const groundSrc = read('src/world/ground.js');
const corrSrc = read('src/world/landmarks/tol-merak-arjuna-corridor.js');
const detSrc = read('src/world/landmarks/arjuna-corridor-details.js');
const rearSrc = read('src/world/landmarks/arjuna-mega-rear-overhaul.js');
const resSrc = read('src/world/landmarks/arjuna-residential-overhaul.js');
const gramSrc = read('src/world/buildings/regional-grammars/kemanggisan-tanjung-duren-grammar.js');
const osmSrc = read('src/world/buildings/osm-buildings.js');
const bMatSrc = read('src/world/buildings/building-mat.js');

test('ground.js FLAT_BOXES covers full Hotel Mega Anggrek & rear Kemanggisan corridor', () => {
  assert.match(groundSrc, /\[\s*-4310,\s*100,\s*-4000,\s*395\s*\]/);
});

test('Hotel Mega Anggrek uses matte tileM clones (not shiny archSolidPBR) and copies r180 shader hooks', () => {
  assert.match(corrSrc, /const matMegaRoofW\s*=\s*mkMatteTile\(/);
  assert.match(corrSrc, /const matMegaRoofE\s*=\s*mkMatteTile\(/);
  assert.match(corrSrc, /m\.onBeforeCompile\s*=\s*tileM\.onBeforeCompile/);
  assert.match(corrSrc, /m\.customProgramCacheKey\s*=\s*tileM\.customProgramCacheKey/);
  assert.doesNotMatch(corrSrc, /matMegaRoofW\s*=\s*archSolidPBR/);
  assert.doesNotMatch(corrSrc, /matMegaRoofE\s*=\s*archSolidPBR/);
  const roof = bMatSrc.match(/isRoof > 1\.5 \? mix\(([\d.]+), ([\d.]+), pbrR\)/);
  assert.ok(roof && +roof[1] >= 0.68 && +roof[2] >= 0.88 && +roof[1] < +roof[2] && +roof[2] <= 1,
    'roof material must remain matte and retain roughness variation');
});

test('Hotel Mega Anggrek uses U-hip (West) and H-hip (East), 3D fascia letters, and no black roof billboard', () => {
  assert.match(corrSrc, /emitUHipRoof\(/);
  assert.match(corrSrc, /emitHHipRoof\(/);
  assert.match(corrSrc, /put3DText\(LMK,\s*matMegaBronze,\s*label/);
  assert.doesNotMatch(corrSrc, /\bfTopM\b/);
  assert.doesNotMatch(corrSrc, /\bfPorch\b/);
  /* West arm east edge uR1 = -0.6 strictly disjoint from East wing west edge uL0 = 11.0 (11.6 m gap). */
  assert.match(corrSrc, /const uL0 = -56\.4, uL1 = -40\.4, uR0 = -16\.6, uR1 = -0\.6;/);
  assert.match(corrSrc, /const uL0 = 11\.0, uL1 = 26\.0, uR0 = 44\.0, uR1 = 59\.0;/);
});

test('Hotel Mega Anggrek and rear aprons stay strictly below sidewalk elevation (0.222 m)', () => {
  assert.match(corrSrc, /const yLot = 0\.195;/);
  assert.match(corrSrc, /const yMed = 0\.188;/);
  assert.doesNotMatch(corrSrc, /const yPad = Math\.min\(0\.42/);
  /* Front median split cleanly around w1049860867 (u ~ 9.4) and w749524589 (u ~ 51.0). */
  assert.match(corrSrc, /\[\[-63\.5,\s*6\.8\],\s*\[12\.0,\s*48\.2\],\s*\[53\.8,\s*66\.2\]\]/);
  /* Lot asphalt stops at v = -29.8, strictly south of w1057556416/w556968502 edge (v = -30.2). */
  assert.match(corrSrc, /fM\.P\(-64\.2,\s*-29\.8\),\s*fM\.P\(77\.8,\s*-29\.8\)/);
  /* Rear estate aprons strictly disjoint (apronPad <= 0.70 < half of 1.5 m min lot gap). */
  const pads = [...rearSrc.matchAll(/apronPad:\s*([0-9.]+)/g)].map((m) => Number(m[1]));
  assert.ok(pads.length >= 9);
  for (const p of pads) assert.ok(p <= 0.70, `apronPad ${p} exceeds 0.70 m disjoint limit`);
  assert.doesNotMatch(detSrc, /ANGGREK OFFICE/);
});

test('Rear district grammar, 9 missing streets, and bespoke own:true IDs are wired with zero new patch() keys', () => {
  assert.match(gramSrc, /\[\s*-4190,\s*-4060,\s*200,\s*282\s*\]/);
  assert.match(gramSrc, /\[\s*-4202,\s*-4174,\s*342,\s*382\s*\]/);
  assert.match(gramSrc, /\?\s*620\s*:\s*420/);
  for (const rid of ['w732777659', 'w840760776', 'w1014000215', 'w1211115943', 'w494561832', 'w30176810', 'w756620159', 'w30176811', 'w756613979']) {
    assert.ok(resSrc.includes(`'${rid}'`), `missing rear street ${rid}`);
  }
  assert.match(resSrc, /p\[0\] > -4000 \|\| p\[1\] < -178 \|\| p\[1\] > 395/);
  for (const bid of ['ov_986a4bca85', 'w500836388', 'w500625787', 'w500625793', 'w500625415', 'w500625404', 'w500625789', 'w500625792', 'w500625786', 'w500625784', 'w494561816']) {
    assert.match(osmSrc, new RegExp(`${bid}:\\s*\\{[^}]*own:\\s*true`));
    assert.ok(rearSrc.includes(`'${bid}'`), `missing addDet for ${bid}`);
  }
  const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  assert.doesNotMatch(stripComments(rearSrc), /Math\.random|\bpatch\s*\(/);
  assert.doesNotMatch(stripComments(corrSrc), /Math\.random/);
  assert.ok(fs.existsSync('docs/research/hotel-mega-anggrek-kemanggisan-rear.md'));
  const out = execFileSync('node', ['--check', 'src/world/landmarks/arjuna-mega-rear-overhaul.js', 'src/world/landmarks/tol-merak-arjuna-corridor.js'], { encoding: 'utf8' });
  assert.equal(out, '');
});
