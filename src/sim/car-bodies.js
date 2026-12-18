import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Lofted passenger-vehicle bodies, shared by moving traffic, parked cars and distant LODs so a car keeps one silhouette at every zoom.
 * Local frame: +X nose, +Y up, wheels touching y = 0.
 * Attributes match the `veh` material: color, aLight (1 head, 2 tail, 3 amber, 4 blue strobe, 5 red strobe), aPaint (1 = instance tint), aMatId (0 paint, 1 glass, 2 rubber, 3 chrome, 4 trim).
 *
 * Station: [x, beltY, topY, halfW, roofHalfW, kind]; kind describes the body between this station and the next (rear to front):
 *   b body, q blind quarter, g side glass, p dark pillar, rg rear screen, ws windscreen, bed pickup load bed.
 */
const PAINT = [1, 1, 1], DK = [0.045, 0.065, 0.09], TRIM = [0.075, 0.078, 0.088], RUB = [0.04, 0.042, 0.048], CHR = [0.72, 0.74, 0.78], HEAD = [0.95, 0.94, 0.9], TAIL = [0.72, 0.035, 0.03], PLATE = [0.92, 0.92, 0.9], AMB = [1, 0.62, 0.14], BLU = [0.08, 0.3, 0.95], RED = [0.9, 0.06, 0.07];
const POL = [0.018, 0.075, 0.26];

export const CAR_SPECS = {
  car: { wx: [1.36, -1.3], r: 0.32, side: 0.88, rail: [-1.5, 0.3, 1.71], nose: [2.16, 0.7], tail: [-2.14, 0.86], st: [
    [-2.16, 0.72, 0.8, 0.7, 0.56, 'b'], [-2.1, 0.9, 0.96, 0.83, 0.7, 'b'], [-2.02, 0.98, 1.08, 0.87, 0.72, 'rg'], [-1.74, 1.01, 1.6, 0.88, 0.66, 'q'], [-1.54, 1.01, 1.65, 0.88, 0.67, 'g'], [-0.64, 0.99, 1.68, 0.88, 0.67, 'p'], [-0.54, 0.99, 1.68, 0.88, 0.67, 'g'], [0.3, 0.97, 1.67, 0.88, 0.66, 'p'], [0.38, 0.97, 1.66, 0.88, 0.66, 'g'], [0.6, 0.97, 1.62, 0.88, 0.65, 'ws'], [1.3, 0.96, 1.05, 0.87, 0.74, 'b'], [1.78, 0.9, 0.99, 0.85, 0.72, 'b'], [2.08, 0.8, 0.87, 0.8, 0.66, 'b'], [2.2, 0.62, 0.68, 0.68, 0.55]] },
  hatch: { wx: [1.16, -1.16], r: 0.29, side: 0.83, nose: [1.82, 0.66], tail: [-1.8, 0.86], st: [
    [-1.83, 0.7, 0.78, 0.68, 0.54, 'b'], [-1.78, 0.9, 0.97, 0.78, 0.66, 'rg'], [-1.36, 0.99, 1.44, 0.82, 0.6, 'q'], [-1.16, 0.97, 1.5, 0.83, 0.62, 'g'], [-0.36, 0.94, 1.54, 0.83, 0.62, 'p'], [-0.28, 0.94, 1.54, 0.83, 0.62, 'g'], [0.34, 0.92, 1.5, 0.83, 0.61, 'ws'], [1.02, 0.9, 0.99, 0.82, 0.7, 'b'], [1.46, 0.84, 0.92, 0.8, 0.68, 'b'], [1.74, 0.74, 0.81, 0.75, 0.62, 'b'], [1.86, 0.58, 0.64, 0.64, 0.52]] },
  suv: { wx: [1.46, -1.36], r: 0.38, side: 0.94, lift: 0.1, clad: true, rail: [-1.6, 0.3, 1.87], nose: [2.34, 0.86], tail: [-2.3, 1.02], st: [
    [-2.32, 0.84, 0.92, 0.78, 0.6, 'b'], [-2.26, 1.06, 1.12, 0.9, 0.76, 'rg'], [-1.92, 1.16, 1.74, 0.93, 0.7, 'q'], [-1.66, 1.14, 1.81, 0.94, 0.72, 'g'], [-0.72, 1.11, 1.84, 0.94, 0.72, 'p'], [-0.6, 1.11, 1.84, 0.94, 0.72, 'g'], [0.28, 1.08, 1.82, 0.94, 0.71, 'p'], [0.38, 1.08, 1.8, 0.94, 0.71, 'g'], [0.58, 1.08, 1.77, 0.94, 0.7, 'ws'], [1.24, 1.07, 1.17, 0.93, 0.82, 'b'], [1.86, 1.03, 1.12, 0.92, 0.8, 'b'], [2.24, 0.94, 1.02, 0.87, 0.74, 'b'], [2.38, 0.72, 0.8, 0.76, 0.62]] },
  mpvLux: { wx: [1.52, -1.5], r: 0.34, side: 0.92, bigGrille: true, nose: [2.44, 0.74], tail: [-2.42, 1.06], st: [
    [-2.44, 0.8, 0.9, 0.8, 0.64, 'b'], [-2.4, 1.02, 1.1, 0.88, 0.74, 'rg'], [-2.16, 1.06, 1.8, 0.91, 0.72, 'q'], [-1.9, 1.06, 1.88, 0.92, 0.75, 'g'], [-0.76, 1.04, 1.91, 0.92, 0.75, 'p'], [-0.66, 1.04, 1.91, 0.92, 0.75, 'g'], [0.5, 1.02, 1.89, 0.92, 0.74, 'p'], [0.6, 1.02, 1.88, 0.92, 0.74, 'g'], [0.98, 1.02, 1.8, 0.92, 0.72, 'ws'], [1.72, 1, 1.1, 0.91, 0.8, 'b'], [2.18, 0.95, 1.03, 0.89, 0.76, 'b'], [2.4, 0.84, 0.92, 0.84, 0.7, 'b'], [2.48, 0.6, 0.68, 0.76, 0.62]] },
  sedan: { wx: [1.44, -1.4], r: 0.32, side: 0.91, nose: [2.36, 0.66], tail: [-2.36, 0.86], st: [
    [-2.38, 0.7, 0.78, 0.74, 0.58, 'b'], [-2.32, 0.88, 0.95, 0.84, 0.7, 'b'], [-1.78, 0.93, 1.03, 0.89, 0.72, 'rg'], [-1.06, 0.93, 1.39, 0.91, 0.62, 'g'], [-0.5, 0.92, 1.45, 0.91, 0.64, 'p'], [-0.4, 0.92, 1.46, 0.91, 0.64, 'g'], [0.22, 0.9, 1.42, 0.91, 0.63, 'ws'], [1.06, 0.88, 0.97, 0.9, 0.74, 'b'], [1.72, 0.82, 0.91, 0.88, 0.72, 'b'], [2.22, 0.72, 0.79, 0.82, 0.66, 'b'], [2.4, 0.56, 0.62, 0.68, 0.54]] },
  evMicro: { wx: [0.98, -0.98], r: 0.27, side: 0.75, blackRoof: true, nose: [1.46, 0.78], tail: [-1.46, 0.92], st: [
    [-1.48, 0.72, 0.8, 0.62, 0.5, 'b'], [-1.44, 0.96, 1.04, 0.7, 0.58, 'rg'], [-1.2, 1.0, 1.5, 0.74, 0.55, 'q'], [-0.96, 0.98, 1.59, 0.75, 0.57, 'g'], [0.02, 0.95, 1.63, 0.75, 0.58, 'p'], [0.1, 0.95, 1.63, 0.75, 0.58, 'g'], [0.42, 0.95, 1.57, 0.75, 0.56, 'ws'], [1.08, 0.94, 1.04, 0.74, 0.62, 'b'], [1.36, 0.84, 0.93, 0.7, 0.58, 'b'], [1.48, 0.62, 0.7, 0.62, 0.5]] },
  pickup: { wx: [1.5, -1.36], r: 0.37, side: 0.9, lift: 0.1, clad: true, nose: [2.4, 0.86], tail: [-2.46, 0.86], st: [
    [-2.48, 0.96, 1.0, 0.86, 0.8, 'bed'], [-2.4, 1.04, 1.08, 0.9, 0.84, 'bed'], [-0.92, 1.04, 1.08, 0.9, 0.84, 'b'], [-0.84, 1.04, 1.1, 0.9, 0.78, 'rg'], [-0.66, 1.04, 1.66, 0.9, 0.67, 'g'], [-0.02, 1.04, 1.74, 0.9, 0.69, 'p'], [0.08, 1.04, 1.74, 0.9, 0.69, 'g'], [0.62, 1.04, 1.7, 0.9, 0.68, 'ws'], [1.22, 1.03, 1.12, 0.89, 0.78, 'b'], [1.9, 1, 1.08, 0.88, 0.76, 'b'], [2.3, 0.92, 0.99, 0.84, 0.7, 'b'], [2.44, 0.72, 0.78, 0.74, 0.6]] },
  vanCommuter: { wx: [1.56, -1.5], r: 0.35, side: 0.94, nose: [2.56, 0.7], tail: [-2.54, 0.98], st: [
    [-2.56, 1.1, 2.06, 0.86, 0.74, 'q'], [-2.48, 1.14, 2.16, 0.93, 0.8, 'q'], [-2.22, 1.14, 2.22, 0.94, 0.82, 'g'], [-1.02, 1.13, 2.25, 0.94, 0.83, 'p'], [-0.92, 1.13, 2.25, 0.94, 0.83, 'g'], [0.5, 1.12, 2.24, 0.94, 0.82, 'p'], [0.62, 1.12, 2.23, 0.94, 0.82, 'g'], [1.24, 1.12, 2.12, 0.94, 0.79, 'ws'], [2.02, 1.1, 1.22, 0.93, 0.8, 'b'], [2.46, 0.92, 1.02, 0.89, 0.74, 'b'], [2.6, 0.6, 0.68, 0.78, 0.64]] },
};
CAR_SPECS.taxi = { ...CAR_SPECS.car, rail: null, crown: 1.68 };
CAR_SPECS.patwal = { ...CAR_SPECS.sedan, livery: 'police', bar: 1.46, strobe: 4 };
CAR_SPECS.ambulance = { ...CAR_SPECS.vanCommuter, livery: 'ambulance', bar: 2.18, barX: 0.95, strobe: 5, st: CAR_SPECS.vanCommuter.st.map((s, i) => i === 2 || i === 4 ? [...s.slice(0, 5), 'q'] : i === 3 ? [...s.slice(0, 5), 'q'] : s) };

function tagged(g, col, li, pt, mid, pivot = null) {
  const raw = g.index ? g.toNonIndexed() : g, n = raw.attributes.position.count, c = new Float32Array(n * 3);
  raw.deleteAttribute('uv');
  for (let i = 0; i < n; i++) c.set(col, i * 3);
  raw.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (const [k, v] of [['aLight', li], ['aPaint', pt], ['aMatId', mid]]) raw.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n).fill(v), 1));
  const pv = new Float32Array(n * 4);
  if (pivot) {
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      pv[o] = pivot[0]; pv[o + 1] = pivot[1]; pv[o + 2] = pivot[2]; pv[o + 3] = pivot[3];
    }
  }
  raw.setAttribute('aWheelPivot', new THREE.BufferAttribute(pv, 4));
  return raw;
}

const rings = (spec, [x, belt, top, w, tw]) => { const lift = spec.lift || 0, cabin = top - belt > 0.3; return [
  [x, 0.2 + lift, w * 0.93], [x, 0.36 + lift, w * 0.985], [x, 0.36 + lift + (belt - 0.36 - lift) * 0.5, w], [x, belt, w * 0.97],
  cabin ? [x, top - 0.1, w * 0.97 + (tw - w * 0.97) * 0.84] : [x, belt + (top - belt) * 0.5, (w * 0.97 + tw) / 2], [x, top - 0.015, tw], [x, top + 0.035, 0]]; };

function loft(spec, lean) {
  const white = spec.livery ? [0.9, 0.91, 0.91] : PAINT, pt = spec.livery ? 0 : 1, pos = [], col = [], light = [], paint = [], mat = [];
  const face = (a, b, c, d, [cc, p, m]) => {
    for (const tri of d ? [[a, b, c], [a, c, d]] : [[a, b, c]]) for (const v of tri) { pos.push(...v); col.push(...cc); light.push(0); paint.push(p); mat.push(m); }
  };
  const body = [white, pt, 0], glass = [DK, 0, 1], trim = [TRIM, 0, 4], navy = [POL, 0, 0], roofM = spec.blackRoof ? trim : body;
  const st = lean ? spec.st.filter((q, i, a) => i === 0 || q[5] !== 'g' || a[i - 1][5] !== 'p') : spec.st, S = st.map(s => rings(spec, s)), tint = (b, k, x) => {
    if (b === 0) return trim;
    if (b === 1) return spec.clad && k !== 'x' ? (spec.livery ? navy : body) : spec.livery === 'police' ? navy : body;
    if (b === 2) return spec.livery === 'police' && x > 1.2 ? navy : body;
    if (b === 3) return k === 'g' || k === 'ws' ? glass : k === 'p' ? trim : body;
    if (b === 4) return roofM;
    return k === 'ws' || k === 'rg' ? glass : k === 'bed' ? trim : k === 'b' ? body : roofM;
  };
  for (let i = 0; i + 1 < S.length; i++) { const k = lean && st[i][5] === 'p' ? 'g' : st[i][5], x = st[i][0];
    for (let b = 0; b < 6; b++) { const A = S[i][b], B = S[i + 1][b], C = S[i + 1][b + 1], D = S[i][b + 1], m = tint(b, k, x); face(A, B, C, D, m); const f = v => [v[0], v[1], -v[2]]; face(f(A), f(D), f(C), f(B), m); }
  }
  for (const [R, s] of [[S[0], -1], [S[S.length - 1], 1]]) for (let b = 0; b < 6; b++) { const f = v => [v[0], v[1], -v[2]], a = R[b], d = R[b + 1], m = b === 0 ? trim : body; if (s > 0) face(a, f(a), f(d), d, m); else face(a, d, f(d), f(a), m); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g = toCreasedNormals(g, 0.62);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  for (const [k, a] of [['aLight', light], ['aPaint', paint], ['aMatId', mat]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 1));
  g.setAttribute('aWheelPivot', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
  return g;
}

/** Half width of the body at x, on the flat of the doors. */
export function bodyHalfWidth(spec, x) {
  const st = spec.st; for (let i = 0; i + 1 < st.length; i++) if (x <= st[i + 1][0]) { const t = Math.max(0, (x - st[i][0]) / (st[i + 1][0] - st[i][0])); return st[i][3] + (st[i + 1][3] - st[i][3]) * t; }
  return st[st.length - 1][3];
}

/** `hi` adds trim and wheel detail; `lean` strips a distant body down for mass-placed lot cars. */
export function buildCarBody(kind, hi = true, lean = false) {
  const spec = CAR_SPECS[kind], P = [loft(spec, lean)], pt = spec.livery ? 0 : 1, { r, wx, nose, tail, side } = spec, lift = spec.lift || 0;
  const box = (w, h, d, x, y, z, col, li = 0, p = 0, mid = 4, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); P.push(tagged(g.translate(x, y, z), col, li, p, mid)); };
  const L = nose[0] - tail[0], cx = (nose[0] + tail[0]) / 2;
  box(L * 0.94, 0.16, side * 1.7, cx, 0.24 + lift, 0, TRIM);
  const frontWx = wx.length > 0 ? Math.max(...wx) : 999;
  for (const x of wx) for (const s of [-1, 1]) {
    const w = bodyHalfWidth(spec, x), z = w + 0.004, seg = hi ? 16 : lean ? 6 : 8, flip = g => s < 0 ? g.rotateY(Math.PI) : g;
    const wPivot = [x, r, s * (z - 0.085), x >= frontWx - 0.05 && x > 0 ? 2 : 1];
    const disc = (g, dz, col, mid, pv = null) => P.push(tagged(flip(g).translate(x, r, s * (z + dz)), col, 0, 0, mid, pv));
    if (!lean) disc(new THREE.CircleGeometry(r + 0.075, seg, 0, Math.PI), 0.004, TRIM, 4, null);
    else { disc(new THREE.CircleGeometry(r, seg), 0.03, RUB, 2, wPivot); continue; }
    P.push(tagged(new THREE.CylinderGeometry(r, r, 0.24, seg, 1, true).rotateX(Math.PI / 2).translate(x, r, s * (z - 0.085)), RUB, 0, 0, 2, wPivot));
    disc(new THREE.RingGeometry(r * 0.62, r, seg, 1), 0.036, RUB, 2, wPivot);
    if (hi) {
      disc(new THREE.CircleGeometry(r * 0.64, 12), 0.016, TRIM, 4, wPivot); disc(new THREE.RingGeometry(r * 0.56, r * 0.66, seg, 1), 0.04, CHR, 3, wPivot);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; disc(new THREE.PlaneGeometry(r * 0.58, r * 0.13).translate(r * 0.3, 0, 0).rotateZ(a), 0.032, CHR, 3, wPivot); }
    } else disc(new THREE.CircleGeometry(r * 0.64, seg), 0.034, [0.5, 0.52, 0.55], 4, wPivot);
  }
  const hw = bodyHalfWidth(spec, nose[0] - 0.1), tw = bodyHalfWidth(spec, tail[0] + 0.08), van = kind === 'vanCommuter' || kind === 'ambulance';
  for (const s of [-1, 1]) {
    box(0.22, 0.12, 0.34, nose[0] - 0.08, nose[1] + 0.08, s * (hw - 0.21), HEAD, 1, 0, 0, -0.18);
    if (van) box(0.08, 0.5, 0.16, tail[0] - 0.02, tail[1] + 0.12, s * (tw - 0.13), TAIL, 2, 0, 0); else box(0.12, 0.15, 0.34, tail[0] + 0.04, tail[1], s * (tw - 0.2), TAIL, 2, 0, 0, 0.12);
    const mx = spec.st.find(q => q[5] === 'ws'), my = mx[1] + 0.1; box(0.14, 0.12, 0.2, mx[0] + 0.34, my, s * (mx[3] + 0.06), spec.livery ? TRIM : PAINT, 0, pt, 0);
    if (!hi) continue;
    const gl = spec.st.filter(q => q[5] === 'g' || q[5] === 'p'), door = [gl[0][0], ...spec.st.filter(q => q[5] === 'p').map(q => q[0] + 0.04), mx[0] + 0.45], midY = 0.42 + lift;
    for (const x of door) { const q = spec.st.find(w => w[0] >= x); box(0.014, q[1] - midY, 0.008, x, (q[1] + midY) / 2, s * (bodyHalfWidth(spec, x) - 0.006), TRIM); }
    for (const x of door.slice(1)) box(0.17, 0.035, 0.035, x - 0.24, mx[1] - 0.1, s * (bodyHalfWidth(spec, x) - 0.002), CHR, 0, 0, 3);
    box(door[door.length - 1] - door[0], 0.02, 0.012, (door[0] + door[door.length - 1]) / 2, mx[1] + 0.012, s * (side * 0.97), CHR, 0, 0, 3);
    if (spec.rail) box(spec.rail[1] - spec.rail[0], 0.045, 0.045, (spec.rail[0] + spec.rail[1]) / 2, spec.rail[2] - 0.01, s * (side * 0.7), CHR, 0, 0, 3);
    if (!van) box(0.1, 0.08, 0.2, nose[0] - 0.02, 0.4 + lift, s * (hw - 0.2), [0.9, 0.9, 0.84], 1, 0, 0);
  }
  const gh = spec.bigGrille ? 0.42 : 0.17;
  box(0.06, gh, hw * 1.02, nose[0] + 0.02, nose[1] - gh / 2 + 0.09, 0, TRIM); box(0.06, 0.12, hw * 1.2, nose[0] + 0.01, 0.34 + lift, 0, TRIM);
  if (hi) { box(0.03, 0.03, hw * 1.06, nose[0] + 0.05, nose[1] + 0.1, 0, CHR, 0, 0, 3); if (spec.bigGrille) for (let k = 0; k < 4; k++) box(0.03, 0.022, hw * 0.94, nose[0] + 0.05, nose[1] - 0.02 - k * 0.09, 0, CHR, 0, 0, 3); box(0.03, 0.11, 0.42, nose[0] + 0.06, 0.42 + lift, 0, PLATE, 0, 0, 0); }
  box(0.03, 0.12, 0.44, tail[0] - 0.035, Math.max(0.6 + lift, tail[1] - 0.16), 0, PLATE, 0, 0, 0); box(0.08, 0.14, tw * 1.6, tail[0], 0.36 + lift, 0, TRIM);
  if (van) { box(0.02, 0.62, tw * 1.35, tail[0] - 0.035, 1.66, 0, DK, 0, 0, 1); if (hi) box(0.02, 1.5, 0.02, tail[0] - 0.045, 1.2, 0, TRIM); }
  if (kind === 'pickup') { for (const s of [-1, 1]) box(1.56, 0.06, 0.1, -1.66, 1.12, s * 0.8, PAINT, 0, 1, 0); box(0.1, 0.06, 1.6, -2.4, 1.12, 0, PAINT, 0, 1, 0); }
  if (hi && !van && !spec.bar && kind !== 'pickup') box(0.18, 0.08, 0.04, spec.st.find(q => q[5] === 'g')[0] + 0.1, spec.st.find(q => q[5] === 'g')[2] + 0.06, 0, TRIM, 0, 0, 4, -0.25);
  if (spec.crown) { box(0.3, 0.06, 0.62, -0.18, spec.crown + 0.03, 0, TRIM); box(0.24, 0.17, 0.56, -0.18, spec.crown + 0.13, 0, [1, 0.92, 0.7], 3, 0, 0); }
  if (spec.bar) {
    const x = spec.barX ?? -0.2, y = spec.bar, c = spec.strobe === 4 ? BLU : RED; box(0.3, 0.07, 1.22, x, y + 0.06, 0, TRIM);
    for (const s of [-1, 1]) box(0.24, 0.14, 0.46, x, y + 0.16, s * 0.36, c, spec.strobe, 0, 0); box(0.24, 0.12, 0.24, x, y + 0.15, 0, [0.9, 0.92, 0.94], 0, 0, 0);
    if (spec.livery === 'ambulance') for (const s of [-1, 1]) { box(0.16, 0.12, 0.34, -2.3, 2.26, s * 0.52, c, 5, 0, 0); box(3.3, 0.5, 0.012, -0.5, 1.64, s * 0.89, [0.5, 0.58, 0.62], 0, 0, 1); box(4.4, 0.13, 0.012, -0.2, 0.98, s * 0.946, RED, 0, 0, 0); }
    if (spec.livery === 'police') { for (const s of [-1, 1]) box(0.06, 0.07, 0.2, nose[0] + 0.04, 0.6, s * 0.2, BLU, 4, 0, 0); box(0.02, 0.6, 0.02, -1.5, 1.35, 0.3, TRIM); }
  }
  return mergeGeometries(P);
}

export const LOFT_KINDS = Object.keys(CAR_SPECS);

/** Every lofted vehicle plus its distant twin, keyed like VGEO. */
export function buildCarBodies() {
  const out = {};
  for (const k of LOFT_KINDS) { out[k] = buildCarBody(k, true); out[`_${k}Box`] = buildCarBody(k, false); out[`_${k}Far`] = buildCarBody(k, false, true); }
  return out;
}
