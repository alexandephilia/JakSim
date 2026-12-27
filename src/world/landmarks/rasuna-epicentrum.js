import * as THREE from 'three';
import { civicKit } from './civic-kit.js';
import { streetKit } from './grogol-campus.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import { flowerKit, isCleanSlateRoadside } from './street-lots.js';
import { buildFencedTennisCourt } from './tectonic-grammar.js';
import { measure3DText } from './text-3d.js';
import * as RP from './rasuna-epicentrum-plan.js';
import { regionalInputs } from './regional-inputs.js';
import { runRegionalSlices } from './regional-slices.js';

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export function initRasunaEpicentrum(ctx) {
  return runRegionalSlices(ctx, emitEpicentrum(ctx));
}

function* emitEpicentrum(ctx) {
  const { LK, LMK, REC, box, cyl, ext, lampLM, pts2, scene, spireM, stoneLM } = ctx, { frame, hollowParapet, offR, safeInset } = LK;
  const K = civicKit(ctx), { hedge, iron, outFrame, pave, solid, text, turf, white } = K;
  const props = createJakartaUrbanProps(ctx), { bed, pot } = flowerKit(ctx), { moto } = streetKit(ctx);
  const clay = solid(0x9c5a3c, 'reClay', 0.92), worn = solid(0x6b7a3c, 'reWorn', 0.95), grassA = solid(0x3f7a30, 'reGrassA', 0.92), grassB = solid(0x4b8a38, 'reGrassB', 0.92), line = solid(0xe9eae4, 'reLine', 0.7), court = solid(0x4f5c9c, 'reCourt', 0.75), apron = solid(0x7fa38b, 'reApron', 0.8);
  const tile = solid(0xcfd6d4, 'reTile', 0.5), hard = solid(0x7d4238, 'reHard', 0.85), steel = solid(0xaab2b8, 'reSteel', 0.4, 0.45), membrane = solid(0xe6e8e6, 'reMembrane', 0.5), plaster = solid(0xd9d2c2, 'rePlaster', 0.75), green = solid(0x1f6b45, 'reGreen', 0.6), wood = solid(0x7c5433, 'reWood', 0.75);
  const water = new THREE.MeshStandardMaterial({ color: 0x2f9fb8, roughness: 0.12, metalness: 0.1 }); const pool = ctx.archSolidPBR(water, 'rePool', { scale: 0.5, wetK: 0 });
  const seats = [0xb5302b, 0x1f5f9e, 0xd09a2c].map((c, i) => solid(c, 'reSeat' + i, 0.6)), tents = [0x1f5f9e, 0xb5302b, 0xd98a1f, 0x2d7a4a].map((c, i) => solid(c, 'reTent' + i, 0.7));
  const site = (m, g) => LMK.put(m, g, -1);
  const { roads, blds, lots } = yield* regionalInputs(ctx, [RP.AREA], { keepRoad: r => /Riverside Rasuna/.test(r.n) });
  const P = yield* RP.rasunaSteps(roads, blds, lots);
  (ctx.CUSTOM_NO_TREE_RECTS ||= []).push(...RP.CLEAR_RECTS);
  yield;
  const axis = W => { const [a, b, c, d] = W, f = Math.atan2((c[1] + b[1] - a[1] - d[1]) / 2, (c[0] + b[0] - a[0] - d[0]) / 2), m = W.slice(0, 4).reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]); return { f: frame(m[0], m[1], f), l: Math.hypot((c[0] + b[0] - a[0] - d[0]) / 2, (c[1] + b[1] - a[1] - d[1]) / 2), w: Math.hypot((d[0] + c[0] - a[0] - b[0]) / 2, (d[1] + c[1] - a[1] - b[1]) / 2) }; };
  const outline = (f, l, w, y, t = 0.12) => { for (const s of [-1, 1]) { site(line, box(f, 0, s * w / 2, y, l + t, 0.03, t)); site(line, box(f, s * l / 2, 0, y, t, 0.03, w)); } };
  const goal = (f, u, y, s) => { for (const v of [-3.66, 3.66]) site(white, cyl(...f.P(u, v), y, 2.44, 0.07, 0.07, 6)); site(white, box(f, u, 0, y + 2.4, 0.12, 0.12, 7.4)); for (const v of [-3.66, 3.66]) site(steel, box(f, u + s * 0.6, v, y + 2.2, 1.2, 0.05, 0.05)); };
  const football = (f, l, w, y) => {
    outline(f, l, w, y); site(line, box(f, 0, 0, y, 0.12, 0.03, w)); const [x, z] = f.P(0, 0), ring = [...Array(28)].map((_, i) => [x + Math.cos(i * Math.PI / 14) * 9.15, z + Math.sin(i * Math.PI / 14) * 9.15]); site(line, hollowParapet(ring, y, y + 0.03, 0, 0.12));
    for (const s of [-1, 1]) { for (const [d, h] of [[16.5, 40.3], [5.5, 18.3]]) { if (h > w) continue; site(line, box(f, s * (l / 2 - d), 0, y, 0.12, 0.03, h)); for (const v of [-h / 2, h / 2]) site(line, box(f, s * (l / 2 - d / 2), v, y, d, 0.03, 0.12)); } goal(f, s * l / 2, y, s); }
  };

  /* Soemantri Brodjonegoro stadium: clay track, striped pitch, seating in front of the grandstand, masts */
  const outer = offR(RP.PITCH, RP.TRACK_W), fb = RP.FOOTBALL, fF = frame(fb.x, fb.z, fb.yaw), [tx, tz] = fF.u;
  site(stoneLM, hollowParapet(offR(RP.PITCH, RP.TRACK_W + 0.3), -0.15, 0.4, 0, 0.3)); site(clay, ext([outer], -0.15, 0.34));
  for (let k = 1; k < 7; k++) site(line, hollowParapet(offR(RP.PITCH, k * 1.2), 0.34, 0.37, 0, 0.07));
  site(line, hollowParapet(offR(RP.PITCH, 0.35), 0.2, 0.47, 0, 0.3));
  const mid = fb.x * tx + fb.z * tz; for (let k = -10; k < 10; k++) { const b = RP.band(RP.PITCH, tx, tz, mid + k * 8, mid + k * 8 + 8); if (b) site(k & 1 ? grassA : grassB, ext([b], -0.1, 0.46)); }
  football(fF, fb.l, fb.w, 0.47);
  yield;
  const sl = Math.hypot(12, 76), sF = outFrame(745.5, 4195.5, 76 / sl, -12 / sl);
  for (let k = 0; k < 5; k++) { const v = 4.6 - k * 0.9; site(stoneLM, box(sF, 0, v, -0.15, 70, 0.6 + k * 0.45, 0.9)); for (let u = -34; u < 34.5; u += 1) if (Math.abs(u) % 17 > 1) site(seats[Math.floor((u + 34) / 12) % 3], box(sF, u, v + 0.1, 0.45 + k * 0.45, 0.7, 0.34, 0.5)); }
  for (const [x, z] of [[748, 4122], [838, 4112], [858, 4246], [760, 4268]]) { const f = outFrame(x, z, fb.x - x, fb.z - z); site(stoneLM, box(f, 0, 0, -0.15, 2, 0.8, 2)); site(steel, cyl(x, z, 0.5, 25, 0.42, 0.2, 8)); site(iron, box(f, 0, 0.4, 23.6, 5.4, 3.2, 0.3)); for (let u = -2; u <= 2; u++) for (const y of [24, 25.4]) site(lampLM, box(f, u, 0.62, y, 0.75, 0.75, 0.18)); }
  for (let i = 0; i < outer.length; i++) { const a = outer[i], b = outer[(i + 1) % outer.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, d = Math.hypot(x - fb.x, z - fb.z), px = x + (x - fb.x) / d * 1.6, pz = z + (z - fb.z) / d * 1.6; if (x > 757 && P.K.bld(px, pz) > 1 && P.K.road(px, pz) > 0.4) site(hedge, box(frame(px, pz, Math.atan2(b[1] - a[1], b[0] - a[0])), 0, 0, -0.1, 3.2, 0.9, 0.7)); } }

  /* Tennis row, clay courts, practice field, basketball, covered hall */
  yield;
  const mats = { apron, court, line, post: green, wood, light: lampLM };
  const T = axis(RP.TENNIS), across = frame(T.f.P(0, 0)[0], T.f.P(0, 0)[1], Math.atan2(T.f.u[1], T.f.u[0]) + (T.l > T.w ? 0 : Math.PI / 2)), run = Math.max(T.l, T.w);
  for (let i = 0; i < 8; i++) buildFencedTennisCourt(LMK, LK, across, 0.08, { u: (i - 3.5) * run / 8, v: 0, apronW: run / 8 - 0.3, apronL: 33, fenceH: 3.4, withLights: i % 2 === 0 }, mats, -1);
  const C = axis(RP.CLAY); for (const s of [-1, 1]) buildFencedTennisCourt(LMK, LK, C.l > C.w ? C.f : frame(...C.f.P(0, 0), Math.atan2(C.f.u[1], C.f.u[0]) + Math.PI / 2), 0.08, { u: s * 8.4, v: 0, apronW: 16, apronL: 31, fenceH: 3.4, withLights: s > 0 }, { ...mats, apron: hard, court: clay }, -1);
  const R = axis(RP.RASUNA_COURT); buildFencedTennisCourt(LMK, LK, R.l > R.w ? frame(...R.f.P(0, 0), Math.atan2(R.f.u[1], R.f.u[0]) + Math.PI / 2) : R.f, 0.08, { apronW: 16, apronL: 32, fenceH: 3.4 }, { ...mats, apron: green }, -1);
  site(worn, ext([RP.PRACTICE], -0.15, 0.2)); { const A = axis([RP.PRACTICE[0], RP.PRACTICE[1], RP.PRACTICE[3], RP.PRACTICE[4]]), g = A.l > A.w ? A.f : frame(...A.f.P(0, 0), Math.atan2(A.f.u[1], A.f.u[0]) + Math.PI / 2); football(g, Math.max(A.l, A.w) - 10, Math.min(A.l, A.w) - 8, 0.22); for (const [u, v, r] of [[0, 0, 6], [38, 0, 5], [-38, 0, 5], [12, 9, 4]]) site(clay, cyl(...g.P(u, v), 0.1, 0.11, r, r, 12)); }
  for (let i = 0; i < RP.PRACTICE.length; i++) { const a = RP.PRACTICE[i], b = RP.PRACTICE[(i + 1) % RP.PRACTICE.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])); for (let u = -l / 2; u <= l / 2; u += 5) { const [x, z] = f.P(u, 0); if (P.K.road(x, z) > 0.5 && P.K.bld(x, z) > 0.5) site(steel, cyl(x, z, 0, 3.4, 0.06, 0.06, 6)); } }
  { const B = axis(RP.BASKET), f = B.f; site(hard, ext([safeInset(RP.BASKET, 1)], -0.15, 0.16)); for (const s of [-1, 1]) { const q = frame(...f.P(s * B.l / 4, 0), Math.atan2(f.u[1], f.u[0]) + Math.PI / 2); site(green, box(q, 0, 0, 0.1, 28, 0.14, 15)); outline(q, 28, 15, 0.25); site(line, box(q, 0, 0, 0.25, 0.12, 0.03, 15)); for (const e of [-1, 1]) { outline(frame(...q.P(e * 11.1, 0), Math.atan2(q.u[1], q.u[0])), 5.8, 4.9, 0.26); site(iron, cyl(...q.P(e * 14.6, 0), 0, 3.2, 0.12, 0.1, 8)); site(iron, box(q, e * 14, 0, 3, 1.3, 0.12, 0.12)); site(white, box(q, e * 13.2, 0, 2.9, 0.08, 1.1, 1.8)); site(seats[0], cyl(...q.P(e * 12.85, 0), 3.05, 0.05, 0.24, 0.24, 10)); } } }
  { const H = axis(RP.HALL), f = H.f; site(pave, box(f, 0, 0, -0.15, H.l, 0.33, H.w)); site(green, box(f, 0, 0, 0.1, H.l - 4, 0.14, H.w - 5)); outline(f, H.l - 7, H.w - 8, 0.25); for (let i = 0; i <= 4; i++) { const u = -H.l / 2 + 0.6 + i * (H.l - 1.2) / 4; for (const s of [-1, 1]) site(steel, cyl(...f.P(u, s * (H.w / 2 - 0.6)), 0, 6, 0.16, 0.14, 8)); } const N = 10; for (let j = 0; j < N; j++) { const a0 = -H.w / 2 + j * H.w / N, a1 = a0 + H.w / N, y = v => 6 + 3.2 * Math.cos(v / H.w * Math.PI), m = (a0 + a1) / 2; site(membrane, box(f, 0, m, y(m) - 0.35, H.l + 1, 0.22 + Math.abs(y(a1) - y(a0)), H.w / N + 0.05)); } }

  /* Plaza Festival swimming pool */
  yield;
  { const D = RP.POOL_DECK, f = frame(RP.POOLS.lap.x, RP.POOLS.lap.z, Math.atan2(0.985, 0.17)); site(tile, ext([D], -0.15, 0.2));
    for (const [k, q] of Object.entries(RP.POOLS)) { const g = frame(q.x, q.z, Math.atan2(0.985, 0.17)); site(white, box(g, 0, 0, 0.1, q.l + 1, 0.22, q.w + 1)); site(pool, box(g, 0, 0, 0.22, q.l, 0.14, q.w)); if (k === 'lap') for (let i = 1; i < 8; i++) site(seats[i % 2], box(g, 0, -q.w / 2 + i * q.w / 8, 0.37, q.l - 1, 0.05, 0.1)); }
    for (let i = 0; i < 8; i++) site(white, box(f, -RP.POOLS.lap.l / 2 - 0.9, -RP.POOLS.lap.w / 2 + (i + 0.5) * RP.POOLS.lap.w / 8, 0.2, 0.6, 0.6, 0.6));
    for (let i = 0; i < 9; i++) { const g = frame(...f.P(-14 + i * 3.6, -RP.POOLS.lap.w / 2 - 2.2), Math.atan2(0.985, 0.17)); if (P.K.bld(g.P(0, 0)[0], g.P(0, 0)[1]) < 1) continue; site(wood, box(g, 0, 0, 0.2, 0.7, 0.35, 1.8)); if (i % 2) { site(steel, cyl(...g.P(1.6, 0), 0.2, 2.3, 0.04, 0.04, 5)); site(tents[i % 4], cyl(...g.P(1.6, 0), 2.3, 0.5, 1.3, 0.06, 8)); } } }

  /* Taman Rasuna lagoons */
  for (const base of RP.LAGOONS) { const L = { ...base }; const ring = k => [...Array(28)].map((_, i) => { const t = i * Math.PI / 14, q = 1 + 0.16 * Math.sin(3 * t + L.x); return [L.x + Math.cos(t) * (L.a * q + k), L.z + Math.sin(t) * (L.b * q + k)]; }); const deckR = ring(-0.5); if (Math.min(...deckR.map(p => Math.min(P.K.bld(...p), P.K.road(...p) + 1.5))) < -0.5) { const k = L.a * 0.3; L.a -= k; L.b -= k; }
    site(tile, ext([ring(0)], -0.15, 0.19)); site(white, hollowParapet(ring(-2.2), 0.1, 0.36, 0, 0.5)); site(pool, ext([ring(-2.6)], 0.1, 0.3));
    for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6 + 0.2, x = L.x + Math.cos(t) * (L.a - 1.2), z = L.z + Math.sin(t) * (L.b - 1.2); if (i % 3 === 0) { site(steel, cyl(x, z, 0.1, 2.4, 0.05, 0.05, 5)); site(tents[(i / 3) % 4], cyl(x, z, 2.2, 0.6, 1.5, 0.06, 8)); } else site(wood, box(frame(x, z, t), 0, 0, 0.15, 1.8, 0.35, 0.65)); } }

  /* Roundabout pond garden */
  { const pond = REC.a.find(a => a.id === 'w176733072'); if (pond) { const W = pts2(pond.r[0]), mx = W.reduce((s, p) => s + p[0], 0) / W.length, mz = W.reduce((s, p) => s + p[1], 0) / W.length, ring = offR(W, 2.4); let n = 0;
    for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 2.4; t < l - 1; t += 5) { const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l, d = Math.hypot(x - mx, z - mz); if (P.K.road(x, z) < 1.4) continue; bed(frame(x, z, Math.atan2(b[1] - a[1], b[0] - a[0])), 0, 0, 0.2, 4, 1.2, n++); const px = x + (x - mx) / d * 3.4, pz = z + (z - mz) / d * 3.4; if (n % 2 && P.K.road(px, pz) > 2.4) (ctx.state.EXTRA_TREES ||= []).push([px, pz, 'palem', 0.95, 0.9, 2]); } } } }

  /* TPU Menteng Pulo */
  yield;
  for (const [a, b, z0, z1] of P.cemetery.lawn) site(z0 % 12 < 4 ? worn : turf, box(frame((a + b) / 2, (z0 + z1) / 2, 0), 0, 0, -0.1, b - a, 0.2, z1 - z0));
  for (const [a, b, z0, z1] of P.cemetery.green) site(turf, box(frame((a + b) / 2, (z0 + z1) / 2, 0), 0, 0, -0.1, b - a, 0.17, z1 - z0));
  for (let t = 0; t < 4; t++) {
    yield;
    const list = P.cemetery.graves.filter(g => g[3] === t), slab = new THREE.BoxGeometry(0.85, t === 3 ? 0.55 : 0.32, 1.9).translate(0, t === 3 ? 0.3 : 0.2, 0), stone = new THREE.BoxGeometry(0.5, 0.75, 0.1).translate(0, 0.6, -0.82), pos = [], nor = [], uv = [];
    for (const g of [slab, stone]) { const q = g.index ? g.toNonIndexed() : g; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const im = new THREE.InstancedMesh(g, t === 1 ? tile : K.tones[t % 3], list.length), m = new THREE.Matrix4(); list.forEach(([x, z, a], i) => im.setMatrixAt(i, m.makeRotationY(-a).setPosition(x, 0.05, z)));
    im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); scene.add(im);
    if (ctx.MODS) { im.visible = false; im.userData = { minZ: 0.6, c: [1010, 4360], cell: 620, unit: 'rasunaGraves', cast: false }; ctx.MODS.push(im); }
  }
  const wallRun = (ring, from, to, h, m, cap) => { for (let i = from; i < to; i++) { const a = ring[i % ring.length], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 4), yaw = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, f = frame(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, yaw); if (![-0.5, 0, 0.5].every(q => { const [x, z] = f.P(q * l / n, 0); return P.K.road(x, z) > 0.8 && P.K.bld(x, z) > 0.7; })) continue; site(m, box(f, 0, 0, -0.15, l / n, h + 0.15, 0.22)); site(cap, box(f, 0, 0, h, l / n, 0.12, 0.36)); site(cap, box(f, -l / n / 2 + 0.15, 0, -0.15, 0.3, h + 0.35, 0.34)); for (const y of [h + 0.35, h + 0.75]) site(iron, box(f, 0, 0, y, l / n, 0.05, 0.05)); } } };
  wallRun(RP.CEMETERY, 0, 10, 0.9, plaster, green);

  /* School yards: wall, paved assembly court, flagpole */
  for (const y of P.yards) {
    yield;
    wallRun(y.ring, 0, y.ring.length, 1.3, plaster, tents[0]);
    const s = Math.min(11, y.r * 0.66), f = frame(y.x, y.z, 0.25); site(hard, box(f, 0, 0, -0.15, s * 2, 0.31, s * 1.5)); site(green, box(f, 0, 0, 0.1, s * 1.8, 0.12, s * 1.3)); outline(f, s * 1.8, s * 1.3, 0.22);
    const [fx, fz] = f.P(0, -s * 0.75 - 0.6); site(stoneLM, box(frame(fx, fz, 0), 0, 0, -0.15, 1.8, 0.7, 1.8)); site(spireM, cyl(fx, fz, 0.4, 9, 0.09, 0.05, 8)); site(seats[0], box(frame(fx, fz, 0.3), 0.95, 0, 8.6, 1.8, 0.6, 0.04)); site(white, box(frame(fx, fz, 0.3), 0.95, 0, 8, 1.8, 0.6, 0.04));
    for (const u of [-s, s]) for (const v of [-s * 0.5, s * 0.5]) pot(...f.P(u + Math.sign(u) * 0.9, v), 0, Math.round(u + v) & 7);
  }

  /* Streets */
  yield;
  const S = P.streets;
  const cleanRoadside = isCleanSlateRoadside(ctx);
  if (!cleanRoadside) {
    for (const [x, z, a, i] of S.hedges) {
      yield;
      const f = frame(x, z, a);
      site(stoneLM, box(f, 0, 0, -0.15, 4.8, 0.42, 1.2));
      for (let k = 0; k < 3; k++) site(hedge, box(f, (k - 1) * 1.5, 0, 0.25, 1.48, 0.6 + hash(x + k, z) * 0.25, 0.9));
      if (i % 11 === 4) props.putStreetDrainageAndUtility(...f.P(0, 1.9), a, { withHydrant: i % 2 === 0, withCabinet: i % 3 === 0 });
      if (i % 13 === 6) K.lantern(...f.P(2.6, 0), 0.1);
    }
    for (const [x, z, a, i] of S.beds) {
      yield;
      const f = frame(x, z, a);
      bed(f, 0, 0, 0.2, 4.2, 1.1, i);
      if (i % 2) pot(...f.P(2.6, 0), 0.1, i);
    }
    for (const [x, z, a, i] of S.parterres) { if (i % 3 === 0) { const f = frame(x, z, a); site(stoneLM, cyl(x, z, -0.15, 0.45, 2.3, 2.3, 16)); site(turf, cyl(x, z, 0.25, 0.14, 2.15, 2.15, 16)); for (const v of [0, 1]) bed(f, 0, v - 0.5, 0.36, 2.8, 0.7, i + v, false); } else for (let k = 0; k < 3; k++) site(hedge, new THREE.IcosahedronGeometry(0.75 + hash(x, k) * 0.45, 0).scale(1.2, 0.8, 1.1).translate(x + Math.cos(i + k * 2) * 1.3, 0.35, z + Math.sin(i + k * 2) * 1.3)); }
  }
  for (const [x, z, a, i] of P.promenade) {
    yield;
    if (i % 2) props.putBenchAndBins(x, z, a, 0.1); else props.putHeritageLamp(x, z, 0.1, a);
  }
  for (const [x, z] of P.benches) props.putBenchAndBins(x, z, hash(x, z) * 3, 0.1);
  for (const [x, z, a] of P.haltes) props.putHalteFeeder(x, z, a);
  if (!cleanRoadside) {
    for (const [x, z] of P.motos) { site(pave, box(frame(x + 2.1, z, 0), 0, 0, -0.15, 6.4, 0.29, 2.6)); moto(x, z, 0, 6); }
    for (const [i, [x, z]] of P.stalls.entries()) {
      yield;
      const f = frame(x, z, hash(x, z) * 0.6 - 0.3), m = tents[i % 4]; site(pave, box(f, 0, 0, -0.15, 4, 0.27, 3.2)); site(m, box(f, -0.6, 0, 0.5, 1.6, 0.55, 0.9)); site(white, box(f, -0.6, 0, 1.06, 1.7, 0.08, 1)); site(steel, box(f, -0.6, -0.1, 1.14, 1.3, 0.5, 0.6));
      for (const u of [-1.7, 1.7]) for (const v of [-1.3, 1.3]) site(steel, cyl(...f.P(u, v), 0.1, 2.3, 0.04, 0.04, 5)); for (const s of [-1, 1]) site(m, box(f, 0, s * 0.72, 2.36, 3.8, 0.08, 1.5)); site(m, box(f, 0, 0, 2.42, 3.8, 0.14, 0.7)); site(lampLM, box(f, 0, 0, 2.2, 0.8, 0.07, 0.07));
      for (const [u, v] of [[0.9, 0.5], [1.3, -0.6], [0.6, 1.1]]) site(seats[(i + 1) % 3], cyl(...f.P(u, v), 0.1, 0.45, 0.16, 0.14, 8)); if (x > 1070 && z > 4290 && z < 4340) bed(f, 0.6, -1, 0.35, 1.8, 0.7, i, false);
    }
  }
  for (const [x, z, t, nx, nz] of P.names) { const h = Math.min(0.62, 7.4 / measure3DText(t, 1, 0.12)), w = measure3DText(t, h, 0.12) + 1.2, f = outFrame(x, z, nx, nz); site(stoneLM, box(f, 0, 0, -0.15, w + 0.5, 0.55, 1.3)); site(plaster, box(f, 0, 0, 0.4, w, h + 0.8, 0.45)); site(green, box(f, 0, 0, h + 1.2, w + 0.2, 0.14, 0.6)); text(green, t, f, 0, 0.24, 0.8, h, -1, 0.08); bed(f, 0, 1, 0.2, w, 0.7, Math.abs(Math.round(x))); }
  (ctx.state.EXTRA_TREES ||= []).push(...[...S.trees, ...P.cemetery.trees, ...P.cemetery.belt].map(([x, z, sp, sc]) => [x, z, sp, sc, 0.9, 2]));
}
