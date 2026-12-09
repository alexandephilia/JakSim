import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { SUGBK_PLAN as SP, trackOvalPoint, sugbkPlazaLayout } from '../src/world/landmarks/sugbk-plan.js';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = raw[0].q;
const pts = (flat) => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push([flat[i] * q, flat[i + 1] * q]); return out; };
const gbkSrc = fs.readFileSync(new URL('../src/world/landmarks/senayan-gbk-dpr.js', import.meta.url), 'utf8');
const autoPitchSrc = fs.readFileSync(new URL('../src/world/landmarks/taman-anggrek-trisakti.js', import.meta.url), 'utf8');

/* Same frame as getB(): PCA angle about the vertex average, centre at the OBB box centre. */
const stadium = raw.find((r) => r.id === SP.id);
const ring = pts(stadium.r[0]);
const frameOf = (rg) => {
  let mx = 0, mz = 0; for (const [x, z] of rg) { mx += x; mz += z; } mx /= rg.length; mz /= rg.length;
  let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of rg) { sxx += (x - mx) ** 2; szz += (z - mz) ** 2; sxz += (x - mx) * (z - mz); }
  const a = 0.5 * Math.atan2(2 * sxz, sxx - szz), u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (const [x, z] of rg) { const du = (x - mx) * u[0] + (z - mz) * u[1], dv = (x - mx) * v[0] + (z - mz) * v[1]; u0 = Math.min(u0, du); u1 = Math.max(u1, du); v0 = Math.min(v0, dv); v1 = Math.max(v1, dv); }
  const cx = mx + u[0] * (u0 + u1) / 2 + v[0] * (v0 + v1) / 2, cz = mz + u[1] * (u0 + u1) / 2 + v[1] * (v0 + v1) / 2;
  return { a, u, v, cx, cz, L: u1 - u0, W: v1 - v0, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv] };
};
const F = frameOf(ring);
const [rxO, rzO] = SP.outer;
const onEllipse = (k, th) => F.P(Math.cos(th) * rxO * k, Math.sin(th) * rzO * k);

const dSeg = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const roads = raw.filter((r) => r.k === 'r' && r.p).map((r) => ({ id: r.id, c: r.c, w: r.w || 3, p: pts(r.p) }));
const nearRoads = roads.filter((r) => r.p.some(([x, z]) => Math.hypot(x - F.cx, z - F.cz) < 260));
/** Clearance from (x, z) to the nearest road edge (centreline distance minus half width). */
const roadClear = (x, z) => {
  let best = Infinity, id = null;
  for (const r of nearRoads) for (let i = 0; i + 1 < r.p.length; i++) {
    const d = dSeg(x, z, r.p[i][0], r.p[i][1], r.p[i + 1][0], r.p[i + 1][1]) - r.w / 2;
    if (d < best) { best = d; id = r.id; }
  }
  return { d: best, id };
};

test('helpers measure what they claim', () => {
  assert.equal(dSeg(5, 3, 0, 0, 10, 0), 3);
  assert.equal(dSeg(-4, 3, 0, 0, 10, 0), 5);
  assert.ok(Math.abs(F.L - 320) < 6 && Math.abs(F.W - 268) < 6, `footprint ${F.L} x ${F.W}`);
  assert.ok(nearRoads.some((r) => r.id === 'w496569523') && nearRoads.some((r) => r.id === 'w1109614893'));
});

test('field stack: tops >= 4 cm apart (audit planeEps 3 cm), joints <= 5 cm (audit contact 8 cm)', () => {
  const tops = [SP.y.plinthTop, SP.y.apronTop, SP.y.laneLineTop, SP.y.turfTop, SP.y.markTop];
  for (let i = 1; i < tops.length; i++) assert.ok(tops[i] - tops[i - 1] >= 0.04 - 1e-9, `layer ${i}: ${tops[i - 1]} -> ${tops[i]}`);
  assert.ok(SP.embed > 0 && SP.embed <= 0.05);
  const FC = SP.facade;
  assert.ok(FC.backOut - FC.slabIn > 0 && FC.backOut - FC.slabIn <= 0.05, 'concourse slabs must bear on the back wall within contact tolerance');
  assert.ok(FC.colOff - FC.colDepth / 2 < FC.slabOut, 'columns must catch the slab edges');
  assert.ok(FC.slabOut - (FC.colOff - FC.colDepth / 2) <= 0.05, 'columns only touch the slab edge (no >0.30 m clip)');
  assert.ok(FC.colOff + FC.colDepth / 2 - FC.beamOut >= 0.04 && FC.beamIn < FC.colOff - FC.colDepth / 2, 'ring beam sits on the columns without sharing their outer plane');
  for (let i = 1; i < FC.levels.length; i++) assert.ok(FC.levels[i] - FC.levels[i - 1] - FC.slabT > FC.railH + 2, 'concourse headroom under 2 m');
});

test('400 m oval: lane 1 measures 400 m and the outer lane sits inside the stand front', () => {
  const T = SP.track;
  const lap = 4 * T.halfStraight + 2 * Math.PI * (T.r0 + 0.3);
  assert.ok(Math.abs(lap - 400) < 0.05, `lane 1 lap ${lap.toFixed(2)} m`);
  const rOut = T.r0 + T.lanes * T.laneW + SP.laneLineW / 2;
  const [rxS, rzS] = SP.standFront;
  for (let i = 0; i < 400; i++) {
    const [u, v] = trackOvalPoint(i / 400, rOut);
    const k = Math.hypot(u / (rxS - 2), v / (rzS - 2));
    assert.ok(k <= 1, `outer lane at (${u.toFixed(1)}, ${v.toFixed(1)}) leaves the apron (k ${k.toFixed(3)})`);
  }
});

test('turf and FIFA markings stay inside the kerb, markings inside the turf', () => {
  const T = SP.track, P = SP.pitch;
  const cornerU = P.turfL / 2 - T.halfStraight, cornerV = P.turfW / 2;
  assert.ok(Math.hypot(Math.max(0, cornerU), cornerV) < T.r0 - SP.laneLineW / 2, 'turf corner overlaps the kerb lane line');
  assert.ok(P.L / 2 + SP.markW / 2 <= P.turfL / 2 && P.W / 2 + SP.markW / 2 <= P.turfW / 2, 'markings hang off the turf');
  assert.equal(P.L, 105); assert.equal(P.W, 68);
});

test('bowl ordering and perimeter facade: tiers behind the concourse, columns per rib, pavilions on the plinth', () => {
  const [rxS, rzS] = SP.standFront, [rxR, rzR] = SP.roofInner;
  assert.ok(rxR > rxS && rzR > rzS);
  assert.ok((rxO + 3.8) < rxO * SP.plaza.plinthK && (rzO + 3.8) < rzO * SP.plaza.plinthK, 'roof overhangs the plinth');
  const FC = SP.facade, PV = SP.pavilion;
  assert.equal(FC.cols, SP.ribs, 'one column per roof rib keeps every rib on a load path');
  assert.ok(FC.beamY[1] < 28.0 && FC.levels[FC.levels.length - 1] < FC.beamY[0], 'ring beam must sit between the top slab and the roof soffit');
  for (const [r, name] of [[rxO, 'long'], [rzO, 'short']]) {
    assert.ok(r + PV.off + PV.depth / 2 <= r * SP.plaza.plinthK - 0.5, `gate pavilion leaves the plinth on the ${name} axis`);
    assert.ok(r + FC.fasciaOut <= r * SP.plaza.plinthK, `roof fascia overhangs the plinth on the ${name} axis`);
  }
  const lastTier = SP.tiers[SP.tiers.length - 1];
  assert.ok(rxS + lastTier.d1 < rxO + FC.backIn && rzS + lastTier.d1 < rzO + FC.backIn, 'upper tier punches through the concourse back wall');
  for (let i = 1; i < SP.tiers.length; i++) assert.equal(SP.tiers[i].d0, SP.tiers[i - 1].d1);
});

test('plinth edge clears every road; plaza arcs, lamps and gate planters clear every road and path', () => {
  const PZ = SP.plaza;
  for (let i = 0; i < 360; i++) {
    const [x, z] = onEllipse(PZ.plinthK, (i / 360) * Math.PI * 2);
    const { d, id } = roadClear(x, z);
    assert.ok(d >= 0.5, `plinth edge at (${x.toFixed(1)}, ${z.toFixed(1)}) is ${d.toFixed(2)} m from ${id}`);
  }
  const L = sugbkPlazaLayout(roads, F.P);
  let cover = 0;
  for (const [a0, a1] of L.runs) {
    cover += a1 - a0;
    for (let t = 0; t <= 1; t += 1 / 400) for (const k of [PZ.ringInK, (PZ.ringInK + PZ.ringOutK) / 2, PZ.ringOutK]) {
      const [x, z] = onEllipse(k, a0 + (a1 - a0) * t);
      const { d, id } = roadClear(x, z);
      assert.ok(d >= 0.3, `plaza arc at (${x.toFixed(1)}, ${z.toFixed(1)}) is ${d.toFixed(2)} m from ${id}`);
    }
  }
  assert.ok(cover / (Math.PI * 2) > 0.6, `plaza ring only covers ${(100 * cover / (Math.PI * 2)).toFixed(0)} %`);
  assert.ok(L.runs.length >= 8, 'radial spokes were not cut out of the plaza ring');
  for (const th of L.lamps) { const { d, id } = roadClear(...onEllipse(PZ.lampK, th)); assert.ok(d >= 1.0, `lamp ${d.toFixed(2)} m from ${id}`); }
  for (const th of L.gates) {
    for (const [du, dv] of [[-1.6, -3.6], [-1.6, 3.6], [1.6, -3.6], [1.6, 3.6], [-2.0, 0]]) {
      const [gx, gz] = onEllipse(PZ.gateK, th), a = F.a + th;
      const x = gx + Math.cos(a) * du - Math.sin(a) * dv, z = gz + Math.sin(a) * du + Math.cos(a) * dv;
      const { d, id } = roadClear(x, z);
      assert.ok(d >= 0.3, `gate planter corner ${d.toFixed(2)} m from ${id}`);
    }
  }
  assert.ok(L.lamps.length >= 30 && L.gates.length >= 6, `lamps ${L.lamps.length}, gates ${L.gates.length}`);
  /* Ring road must really lie between the plinth and the plaza ring, or the band test above is vacuous. */
  for (const id of ['w496569523', 'w1109614893']) for (const [x, z] of nearRoads.find((r) => r.id === id).p) {
    const du = (x - F.cx) * F.u[0] + (z - F.cz) * F.u[1], dv = (x - F.cx) * F.v[0] + (z - F.cz) * F.v[1];
    const k = Math.hypot(du / rxO, dv / rzO);
    assert.ok(k > PZ.plinthK && k < PZ.ringInK, `${id} vertex at k ${k.toFixed(3)}`);
  }
});

test('SUGBK builder uses the plan and drops the cycle-path cauldron; auto-pitch skips the SUGBK pitch', () => {
  const a = gbkSrc.indexOf("addDet('r9474954'"), b = gbkSrc.indexOf('4) ISTORA SENAYAN GBK', a);
  assert.ok(a > 0 && b > a);
  const blk = gbkSrc.slice(a, b);
  assert.match(blk, /SUGBK_PLAN/);
  assert.doesNotMatch(blk, /rzO \+ 34|rzO \+ 28\.5/, 'cauldron / flag row placed on the jogging loop');
  assert.doesNotMatch(blk, /TorusGeometry/, 'thick torus centre circle is back');
  assert.match(blk, /SP\.ribs/);
  assert.match(blk, /garuda-pancasila/);
  assert.doesNotMatch(blk, /matGbkGlass/, 'solid glass drum band is back (Street View shows an open colonnade)');
  assert.match(autoPitchSrc, /'w403720841'/);
});
