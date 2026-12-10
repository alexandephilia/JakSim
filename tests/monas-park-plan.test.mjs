import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  MONAS_GATES, SILANG_CARRIAGEWAY_IDS, SILANG_CARRIAGEWAY_W, TAMAN_PANDANG_ID, TAMAN_PANDANG_RING,
  applyMonasParkPlan, classifyMonasFences, distToMonasPerimeterFence, distToPolyline,
  findFenceGaps, inCentralBlock, inPelataranRing, inTamanPandang, isSilangTreeClear, pelataranOctagon,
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

test('Taman Pandang Istana matches real OSM w1160791201 and clears Silang NW, Monas fence, and Jl. Medan Merdeka Barat', () => {
  const REC = freshREC();
  applyMonasParkPlan(REC, Qd);
  const { perimeter } = classifyMonasFences(fences, parkRing);

  const osmPandang = RAW.find(x => x.k === 'a' && x.id === TAMAN_PANDANG_ID);
  assert.ok(osmPandang, `OSM area ${TAMAN_PANDANG_ID} missing from extract`);
  const osmRing = pts2(osmPandang.r[0]);
  assert.equal(TAMAN_PANDANG_RING.length, osmRing.length, 'TAMAN_PANDANG_RING vertex count must match OSM w1160791201');
  for (let i = 0; i < TAMAN_PANDANG_RING.length; i++) {
    assert.ok(
      Math.hypot(TAMAN_PANDANG_RING[i][0] - osmRing[i][0], TAMAN_PANDANG_RING[i][1] - osmRing[i][1]) < 0.6,
      `vertex ${i} drifted from OSM ${TAMAN_PANDANG_ID}`,
    );
  }

  const silangNW = pts2(REC.r.find(r => r.id === 'w256807113').p);
  const merdekaBarat = pts2(REC.r.find(r => r.id === 'w1239781919').p);
  for (const [x, z] of TAMAN_PANDANG_RING) {
    const dSilangEdge = distToPolyline(x, z, silangNW) - SILANG_CARRIAGEWAY_W / 2;
    assert.ok(dSilangEdge >= 2.0, `Taman Pandang vertex (${x},${z}) only ${dSilangEdge.toFixed(2)} m from Silang NW carriageway edge`);
    const dFence = distToMonasPerimeterFence(x, z, perimeter);
    assert.ok(dFence >= 1.5, `Taman Pandang vertex (${x},${z}) only ${dFence.toFixed(2)} m from Monas perimeter fence`);
    const dBarat = distToPolyline(x, z, merdekaBarat);
    assert.ok(dBarat >= 5.0, `Taman Pandang vertex (${x},${z}) only ${dBarat.toFixed(2)} m from Jl. Medan Merdeka Barat centreline`);
  }

  const corr = readFileSync(new URL('../src/world/landmarks/monas-merdeka-corridors.js', import.meta.url), 'utf8');
  assert.doesNotMatch(corr, /const tx = -444\.0,\s*tz = -1282\.0/, 'Old misplaced Taman Pandang plaza across Silang NW must stay gone');
  assert.match(corr, /TAMAN_PANDANG_RING/, 'Taman Pandang Istana must build from TAMAN_PANDANG_RING');
});

test('Silang Merdeka tree planting stays strictly inside Monas perimeter fence (>= 5.5 m) and clear of Taman Pandang Istana', () => {
  const REC = freshREC();
  applyMonasParkPlan(REC, Qd);
  const { perimeter } = classifyMonasFences(fences, parkRing);
  const silang = SILANG_CARRIAGEWAY_IDS.map(id => REC.r.find(r => r.id === id)).filter(Boolean).map(r => pts2(r.p));
  const onCarriageway = (x, z, pad) => silang.some(p => distToPolyline(x, z, p) < SILANG_CARRIAGEWAY_W / 2 + pad);

  let kept = 0, rejectedFence = 0;
  for (let i = 0; i + 1 < silang.length; i += 2) {
    const A = silang[i], B = silang[i + 1];
    const a0 = A[0], a1 = A[A.length - 1], ax = a1[0] - a0[0], az = a1[1] - a0[1], L = Math.hypot(ax, az), tx = ax / L, tz = az / L;
    const side = ((B[0][0] - a0[0]) * -tz + (B[0][1] - a0[1]) * tx) > 0 ? 1 : -1;
    const sep = Math.abs((B[0][0] - a0[0]) * -tz + (B[0][1] - a0[1]) * tx);
    for (let u = 0; u <= L; u += 12) {
      const cx = a0[0] + tx * u, cz = a0[1] + tz * u;
      if (inPelataranRing(cx, cz, 8)) continue;
      const nx = -tz * side, nz = tx * side;
      const outA = [cx - nx * (SILANG_CARRIAGEWAY_W / 2 + 2.6), cz - nz * (SILANG_CARRIAGEWAY_W / 2 + 2.6)];
      const outB = [cx + nx * (sep + SILANG_CARRIAGEWAY_W / 2 + 2.6), cz + nz * (sep + SILANG_CARRIAGEWAY_W / 2 + 2.6)];
      const mid = [cx + nx * sep / 2, cz + nz * sep / 2];
      for (const [px, pz] of [outA, outB, mid]) {
        const legacyKeep = !inPelataranRing(px, pz, 4) && Math.abs(px + 30) < 438 && pz > -1322 && pz < -392;
        const ok = isSilangTreeClear(px, pz, parkRing, perimeter, 5.5) && !onCarriageway(px, pz, 1.4);
        if (ok) {
          kept++;
          assert.ok(distToMonasPerimeterFence(px, pz, perimeter) >= 5.5, `kept Silang tree (${px.toFixed(1)},${pz.toFixed(1)}) clips perimeter fence`);
          assert.ok(!inTamanPandang(px, pz, 3.0), `kept Silang tree (${px.toFixed(1)},${pz.toFixed(1)}) encroaches on Taman Pandang Istana`);
        } else if (legacyKeep) {
          rejectedFence++;
        }
      }
    }
  }
  assert.ok(kept >= 80, `expected >= 80 valid inner Silang trees, got ${kept}`);
  assert.ok(rejectedFence >= 15, `expected guard to reject >= 15 former fence/outside Silang trees, got ${rejectedFence}`);
  assert.equal(isSilangTreeClear(-456.5, -1259.8, parkRing, perimeter, 5.5), false, 'Taman Pandang Istana center must never accept Silang trees');
});
