import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  MONAS_GATES, SILANG_CARRIAGEWAY_IDS, SILANG_CARRIAGEWAY_W, applyMonasParkPlan, classifyMonasFences,
  findFenceGaps, inCentralBlock, inPelataranRing, pelataranOctagon,
} from '../src/world/landmarks/monas-park-plan.js';

const RAW = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Qd = RAW[0].q;
const pts2 = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]); return o; };
const freshREC = () => ({ a: RAW.filter(x => x.k === 'a').map(x => ({ ...x })), r: RAW.filter(x => x.k === 'r').map(x => ({ ...x })) });
const parkRing = pts2(RAW.find(x => x.k === 'a' && x.id === 'w628537709').r[0]);
const fences = RAW.find(x => x.k === 'bar').d.filter(b => b.k === 'fence').map(b => ({ src: b, p: pts2(b.p) }));

test('Silang Merdeka carriageways exist, are widened, and meet the paved ring', () => {
  const REC = freshREC();
  applyMonasParkPlan(REC, Qd);
  for (const id of SILANG_CARRIAGEWAY_IDS) {
    const r = REC.r.find(x => x.id === id);
    assert.ok(r, `carriageway ${id} missing from extract`);
    assert.equal(r.w, SILANG_CARRIAGEWAY_W);
    const p = pts2(r.p), touches = [p[0], p[p.length - 1]].some(([x, z]) => inPelataranRing(x, z, 3));
    assert.ok(touches, `${id} must end on the paved ring, not dead-end in lawn`);
  }
  for (let i = 0; i < SILANG_CARRIAGEWAY_IDS.length; i += 2) {
    const A = pts2(REC.r.find(x => x.id === SILANG_CARRIAGEWAY_IDS[i]).p), B = pts2(REC.r.find(x => x.id === SILANG_CARRIAGEWAY_IDS[i + 1]).p);
    const [a0, a1] = [A[0], A[A.length - 1]], L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
    const sep = Math.abs(((B[0][0] - a0[0]) * -(a1[1] - a0[1]) + (B[0][1] - a0[1]) * (a1[0] - a0[0])) / L);
    assert.ok(sep > SILANG_CARRIAGEWAY_W + 8, `pair ${i / 2}: carriageways ${sep.toFixed(1)} m apart would overlap at ${SILANG_CARRIAGEWAY_W} m width`);
  }
});

test('Paved ring is injected once and keeps the central lawn block inside it', () => {
  const REC = freshREC();
  applyMonasParkPlan(REC, Qd); applyMonasParkPlan(REC, Qd);
  assert.equal(REC.a.filter(a => a.id === 'monas_pelataran_ring').length, 1);
  const oct = pelataranOctagon();
  assert.equal(oct.length, 8);
  for (const [x, z] of [[-37 + 121, -909], [-37, -909 - 121], [-37 - 100, -909 - 100]]) {
    assert.ok(inCentralBlock(x, z, 0.5) && inPelataranRing(x, z), `central block point ${x},${z} must sit inside the ring`);
  }
  assert.ok(!inPelataranRing(-37 + 160, -909 - 160), 'diagonal corner beyond the 57 m chamfer is not paved ring');
});

test('Fence breaks reproduce the four entrances that OSM maps as openings', () => {
  const { perimeter, tugu } = classifyMonasFences(fences, parkRing);
  assert.ok(perimeter.length >= 20, `expected the park perimeter fence, got ${perimeter.length} ways`);
  assert.ok(tugu.length >= 3, 'inner tugu pelataran fence missing');
  const gaps = findFenceGaps(perimeter);
  const named = new Set(gaps.map(g => g.n).filter(Boolean));
  for (const g of MONAS_GATES) assert.ok(named.has(g.n), `${g.n} has no matching OSM fence break`);
});

test('Monas plan stays deterministic and the old guessed gates are gone', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const plan = strip(readFileSync(new URL('../src/world/landmarks/monas-park-plan.js', import.meta.url), 'utf8'));
  assert.doesNotMatch(plan, /Math\.random/);
  const decor = readFileSync(new URL('../src/world/streetscape/transit-decor.js', import.meta.url), 'utf8');
  assert.doesNotMatch(decor, /monasGates\s*=/, 'cardinal guessed Monas gates must not return');
  assert.match(decor, /monasFenceSet\(ctx\)/);
});

test('central block follows the traced plan, not the old guessed loop, corner pools or flower beds', () => {
  const hero = readFileSync(new URL('../src/world/landmarks/monas-hi-plazas.js', import.meta.url), 'utf8');
  const corr = readFileSync(new URL('../src/world/landmarks/monas-merdeka-corridors.js', import.meta.url), 'utf8');
  assert.match(hero, /BLOCK_H = 128\.5, PATH_OFF = 32, PATH_W = 15/);
  assert.match(hero, /ctx\.state\.MONAS\.pools = \[\];/);
  assert.doesNotMatch(hero, /AV_END|0xe0a52c/);
  assert.match(corr, /rHalf = 128\.5, rCrn = 30\.0/);
  assert.doesNotMatch(corr, /rHalf = 128\.0|corner R=32m/);
});
