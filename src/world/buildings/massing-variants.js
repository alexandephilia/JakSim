/* Massing variants for unnamed OSM buildings. The ground storey always keeps the full footprint,
   so doors, carports, fences and shopfronts stay on the mapped walls; only the storeys above change. */
export const HOUSE_TINTS = ['#ece2ce', '#d5e0d4', '#e3c8ae', '#cad6e0', '#e8d4c6', '#dedad2', '#d2a184'];
export const SHOP_TINTS = ['#e09f80', '#e8d294', '#a2c0b5', '#d5dbe0', '#c89a82', '#e7e1d4', '#b4c5d4'];

/* Wall finish of unnamed offices, shops, mid-rise apartments and institutions: painted concrete, brick, cladding panel or glass */
const FINISHES = [
  { st: 0, c: ['#eee9df', '#e8dac2', '#d7e2de', '#ede5da', '#e0dbd0'] },
  { st: 1, c: ['#b86f54', '#c37b5f', '#a15f4a', '#af715b'] },
  { st: 3, c: ['#cc8360', '#51708b', '#5a7e72', '#d2a558', '#7f8d9a', '#965650', '#5c6773'] },
  { st: 2, c: ['#5886a4', '#4b7a80', '#738797', '#907a5c'] },
];
export function blockFinish(typ, h, A, a, b) {
  if (!/^(kantor|komersial|institusi|hotel|apartemen|ruko)$/.test(typ) || h < 5.5 || h > 60 || A < 42) return null;
  const f = FINISHES[a < 0.28 ? 0 : a < 0.48 ? 1 : a < 0.82 || h < 13 ? 2 : 3];
  return { st: f.st, c: f.c[Math.floor(b * f.c.length)] };
}

const areaOf = R => R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/* The slice of `ring` whose coordinate along `axis` (unit vector, from origin) lies in [t0, t1]; winding is kept. */
export function sliceRing(ring, origin, axis, t0, t1) {
  const s = p => (p[0] - origin[0]) * axis[0] + (p[1] - origin[1]) * axis[1];
  const cut = (R, keep, t) => {
    const out = [];
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], A = keep(s(a)), B = keep(s(b));
      if (A) out.push(a);
      if (A !== B) { const k = (t - s(a)) / (s(b) - s(a)); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    return out;
  };
  const out = cut(cut(ring, v => v >= t0, t0), v => v <= t1, t1);
  return out.filter((p, i) => Math.hypot(p[0] - out[(i + 1) % out.length][0], p[1] - out[(i + 1) % out.length][1]) > 0.05);
}

/**
 * @param o  OBB: { cx, cz, u, v, u0, u1, v0, v1 }
 * @param frontDir  unit direction of the street edge, or null
 * @returns null, or { kind, base, parts: [{ ring, y1, roof, col }], terraces: [ring], strips: [[u0,u1,v0,v1]] }
 *   roof is 'hip', 'gable' or 'flat'; the first part always reaches h. Strips are gables laid straight on the base.
 */
export function planMassing({ ring, o, A, h, fl, typ, zone, elite, rnd, frontDir = null, frontOut = null }) {
  const L = o.u1 - o.u0, W = o.v1 - o.v0, rect = A / Math.max(1, L * W);
  if (rect < 0.80 || ring.length > 8 || Math.min(L, W) < 4) return null;
  const along = (frontDir ? Math.abs(frontDir[0] * o.u[0] + frontDir[1] * o.u[1]) >= 0.7 : L >= W), axis = along ? o.u : o.v;
  const perp = along ? o.v : o.u;
  const lo = along ? o.u0 : o.v0, hi = along ? o.u1 : o.v1, span = hi - lo;
  const pLo = along ? o.v0 : o.u0, pHi = along ? o.v1 : o.u1, deep = pHi - pLo;
  const longU = L >= W, c = [o.cx, o.cz];
  const at = (a, b) => sliceRing(ring, c, axis, lo + span * a, lo + span * b);
  const k = rnd(1), k2 = rnd(2), floor = Math.max(3.5, Math.min(4.4, fl + 0.4)), flip = rnd(3) < 0.5, side = (a, b) => flip ? at(1 - b, 1 - a) : at(a, b);
  const frontHigh = frontOut ? ((frontOut[0] * perp[0] + frontOut[1] * perp[1]) >= 0) : (rnd(4) < 0.5);
  const depth = (a, b) => frontHigh
    ? sliceRing(ring, c, perp, pHi - deep * b, pHi - deep * a)
    : sliceRing(ring, c, perp, pLo + deep * a, pLo + deep * b);
  const sideOf = (sub, a, b) => flip
    ? sliceRing(sub, c, axis, lo + span * (1 - b), lo + span * (1 - a))
    : sliceRing(sub, c, axis, lo + span * a, lo + span * b);
  const strips = n => Array.from({ length: n }, (_, i) => longU ? [o.u0 + L * i / n, o.u0 + L * (i + 1) / n, o.v0, o.v1] : [o.u0, o.u1, o.v0 + W * i / n, o.v0 + W * (i + 1) / n]);
  const solid = m => m && m.parts.every(p => p.ring.length >= 3 && areaOf(p.ring) > 7.5) && m.terraces.every(t => t.length >= 3 && areaOf(t) > 4.5) ? m : null;
  const plan = (kind, base, parts = [], terraces = [], extra = {}) => solid({ kind, base, parts, terraces, strips: [], ...extra });

  if (typ === 'kampung') {
    if (A < 24 || A > 140 || h > 9.2) return null;
    if (h >= floor + 1.8 && span >= 4.8 && deep >= 4.4 && k >= 0.46 && k < 0.82) {
      const mLoteng = plan('kampung-loteng', floor, [{ ring: depth(0.32, 1), y1: h, roof: rnd(6) < 0.65 ? 'gable' : 'hip' }], [depth(0, 0.32)]);
      if (mLoteng) return mLoteng;
    }
    if (k < 0.17) return plan('dak', h);
    if (k < 0.46) return plan('pelana', h, [], [], { strips: strips(1) });
    return null;
  }
  const long = longU ? L : W, wide = longU ? W : L;
  const row = (kind, n, tints, roof, drop) => {
    const rowAxis = longU ? o.u : o.v, r0 = longU ? o.u0 : o.v0, full = Math.floor(rnd(9) * n), parts = [];
    for (let i = 0; i < n; i++) parts.push({ ring: sliceRing(ring, c, rowAxis, r0 + long * i / n, r0 + long * (i + 1) / n), y1: i === full ? h : h - drop * rnd(20 + i), roof, col: tints[Math.floor(rnd(40 + i) * tints.length)] });
    parts.unshift(parts.splice(full, 1)[0]);
    return plan(kind, floor, parts);
  };
  if (typ === 'ruko') {
    if (h >= floor + 2.4 && span >= 4.4 && deep >= 5.5 && k2 < 0.58) {
      const baseR = Math.max(floor, +(h - Math.max(2.6, Math.min(3.6, fl))).toFixed(2));
      if (h - baseR >= 2.2) {
        const mRuko = plan('ruko-balkon', baseR, [{ ring: depth(0.26, 1), y1: h, roof: 'flat' }], [depth(0, 0.26)], { garden: rnd(7) < 0.35 });
        if (mRuko) return mRuko;
      }
    }
    return null;
  }
  if (typ === 'rumah') {
    if (long >= 19 && wide <= 26 && A > 260 && h >= floor + 2.2 && k < (elite ? 0.3 : 0.72)) {
      const nRow = Math.min(6, Math.round(long / 7.5));
      const sliceW = long / Math.max(1, nRow);
      const sliceAsp = Math.max(sliceW, wide) / Math.max(0.1, Math.min(sliceW, wide));
      const rowRoof = (sliceW >= 5.2 && wide >= 5.0 && sliceAsp <= 2.6) ? (rnd(6) < 0.6 ? 'gable' : 'hip') : 'flat';
      return row('deret', nRow, HOUSE_TINTS, rowRoof, 0.9);
    }
    // 1-storey articulated houses: raised rear main hip/gable + lower front pavilion/porch wing (kills flat 1-storey boxes!)
    if (h >= 3.2 && h < floor + 1.8 && span >= 5.2 && deep >= 4.6) {
      const base1 = +(h - 0.85).toFixed(2);
      if (base1 >= 2.35) {
        if (k2 < 0.52) {
          const mPav = plan('paviliun-teras', base1, [{ ring: depth(0.28, 1), y1: h, roof: rnd(6) < 0.55 ? 'hip' : 'gable' }], [depth(0, 0.28)]);
          if (mPav) return mPav;
        }
        if (k2 < 0.82) {
          const mSplit = plan('split-atap', +(h - 0.72).toFixed(2), [{ ring: side(0, 0.64), y1: h, roof: rnd(6) < 0.5 ? 'gable' : 'hip' }], [side(0.64, 1)]);
          if (mSplit) return mSplit;
        }
      }
      return null;
    }
    if (h < floor + 1.8 || span < 5.2 || deep < 4.4) return null;
    if (elite && A > 170) {
      if (k2 < 0.42) return plan('vila', floor, [{ ring: side(0, 0.62), y1: h, roof: 'hip' }], [side(0.62, 1)], { garden: true, pool: A > 240 });
      if (k2 < 0.68) return plan('sayap', floor, [{ ring: at(0.28, 0.72), y1: h, roof: 'hip' }, { ring: at(0, 0.28), y1: h - 1.3, roof: 'hip' }, { ring: at(0.72, 1), y1: h - 1.3, roof: 'hip' }]);
      if (k2 < 0.90) {
        const fb = depth(0, 0.36);
        const mL = plan('sayap-L', floor, [
          { ring: depth(0.36, 1), y1: h, roof: 'hip' },
          { ring: sideOf(fb, 0, 0.56), y1: +(h - 0.55).toFixed(2), roof: 'gable' },
        ], [sideOf(fb, 0.56, 1)], { garden: true });
        if (mL) return mL;
      }
      return null;
    }
    if (k2 < 0.24) {
      const fb = depth(0, 0.36);
      const mL = plan('sayap-L', floor, [
        { ring: depth(0.36, 1), y1: h, roof: rnd(6) < 0.5 ? 'hip' : 'gable' },
        { ring: sideOf(fb, 0, 0.56), y1: +(h - Math.min(0.65, (h - floor) * 0.22)).toFixed(2), roof: 'gable' },
      ], [sideOf(fb, 0.56, 1)], { garden: rnd(7) < 0.55 });
      if (mL) return mL;
    }
    if (k2 < 0.46) {
      const mFront = plan('teras-depan', floor, [{ ring: depth(0.30, 1), y1: h, roof: rnd(6) < 0.55 ? 'hip' : 'gable' }], [depth(0, 0.30)], { garden: rnd(7) < 0.55 });
      if (mFront) return mFront;
    }
    if (k2 < 0.64) return plan('undak', floor, [{ ring: side(0, 0.62), y1: h, roof: rnd(6) < 0.5 ? 'gable' : 'hip' }], [side(0.62, 1)], { garden: rnd(7) < 0.5 });
    if (k2 < 0.80) return plan('kembar', floor, [{ ring: side(0, 0.56), y1: h, roof: 'gable' }, { ring: side(0.56, 1), y1: h - Math.min(1.5, (h - floor) * 0.4), roof: rnd(6) < 0.5 ? 'gable' : 'hip' }]);
    if (k2 < 0.92) return plan('kotak', floor, [{ ring: side(0, 0.66), y1: h, roof: 'flat', col: HOUSE_TINTS[Math.floor(rnd(8) * 7)] }], [side(0.66, 1)], { garden: true });
    return null;
  }
  if (h < 14) {
    if (typ !== 'institusi' && typ !== 'komersial' && typ !== 'apartemen') return null;
    if (long >= 18 && wide <= 24 && h >= floor + 2.2 && zone !== 'civic' && k < 0.4) return row('petak', Math.min(8, Math.round(long / 5.5)), SHOP_TINTS, 'flat', 2.2);
    if (rect > 0.93 && h < 9.5 && A > 450 && zone !== 'civic' && k < 0.62) return plan('gudang', h, [], [], { strips: strips(Math.max(2, Math.min(5, Math.round(long / 11)))) });
    if (h >= floor + 3 && span > 14 && k < 0.82) return plan('teras', floor, [{ ring: side(0, 0.6), y1: h, roof: 'flat' }], [side(0.6, 1)], { garden: true });
    // Mid-size 2-4 story commercial/kos/apartemen blocks (65..260 m²): stepped terrace OR pitched limasan/pelana crown instead of uniform flat beige cubes!
    if (h >= 6.5 && A >= 65 && span >= 8.0 && deep >= 5.2 && zone !== 'civic') {
      const asp = long / Math.max(0.1, wide);
      if (k < 0.38) {
        const usePitch = rect >= 0.88 && asp <= 2.4 && k2 < 0.55;
        return plan('teras-atas', floor, [{ ring: side(0, 0.66), y1: h, roof: usePitch ? 'hip' : 'flat', col: SHOP_TINTS[Math.floor(k2 * SHOP_TINTS.length)] }], [side(0.66, 1)], { garden: true });
      }
      if (k < 0.64 && rect >= 0.88 && asp <= 2.4) {
        return plan('limasan-mid', floor, [{ ring, y1: h, roof: 'hip', col: SHOP_TINTS[Math.floor(k2 * SHOP_TINTS.length)] }]);
      }
    }
    return null;
  }
  if (!/^(kantor|komersial|apartemen|hotel|institusi)$/.test(typ) || A < 260 || span < 18 || h > 90) return null;
  const pod = Math.min(h * 0.4, Math.max(floor, Math.round(9 / fl) * fl)), mid = pod + Math.round((h - pod) * 0.55 / fl) * fl;
  if (h - pod < fl * 2) return null;
  if (k < 0.3) return plan('undak-menara', pod, mid < h - fl ? [{ ring: side(0, 0.46), y1: h, roof: 'flat' }, { ring: side(0.46, 0.76), y1: mid, roof: 'flat' }] : [{ ring: side(0, 0.6), y1: h, roof: 'flat' }], [mid < h - fl ? side(0.76, 1) : side(0.6, 1)], { garden: true, pool: /apartemen|hotel/.test(typ) });
  if (k < 0.52 && span > 30) return plan('menara-kembar', pod, [{ ring: at(0, 0.4), y1: h, roof: 'flat' }, { ring: at(0.6, 1), y1: h - fl * (1 + Math.floor(k2 * 2)), roof: 'flat' }], [at(0.4, 0.6)], { garden: true, pool: /apartemen|hotel/.test(typ) });
  if (k < 0.68) return plan('inti', pod, [{ ring: side(0, 0.26), y1: h, roof: 'flat', col: SHOP_TINTS[Math.floor(k2 * 7)] }, { ring: side(0.26, 1), y1: h - fl, roof: 'flat' }]);
  return null;
}
