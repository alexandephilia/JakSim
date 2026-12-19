import { BufferGeometry, Float32BufferAttribute } from 'three';
import { emitFlatCapTriangles } from '../world/buildings/flat-cap-triangles.js';

export const BLOCK_SIZE = 512;

// Deterministic 32-bit mix (zero Math.random).
export function hashU32(n) {
  let x = (n | 0) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return x >>> 0;
}

export function hash01(a, b = 0) {
  return (hashU32((a | 0) ^ Math.imul((b | 0) + 1, 0x9e3779b9)) & 0xffffff) / 16777216;
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

const NAMED_COLORS = {
  white: 0xe6e4de,
  offwhite: 0xe0dbd0,
  cream: 0xe4dac6,
  ivory: 0xe7e1d1,
  grey: 0x8d9298,
  gray: 0x8d9298,
  lightgrey: 0xbac0c6,
  lightgray: 0xbac0c6,
  darkgrey: 0x565c64,
  darkgray: 0x565c64,
  silver: 0xb6bec6,
  brown: 0x876249,
  beige: 0xd4c3a7,
  tan: 0xc2a886,
  yellow: 0xd9c27e,
  orange: 0xc77746,
  red: 0x9e4b3c,
  maroon: 0x6f352e,
  blue: 0x4d7396,
  lightblue: 0x7fa2be,
  darkblue: 0x2f4863,
  green: 0x5d7f6a,
  glass: 0x5b7c96,
  black: 0x32363c,
  gold: 0xdba938,
};

function parseColorLinear(raw, out) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    out[0] = srgbToLinear(((raw >> 16) & 255) / 255);
    out[1] = srgbToLinear(((raw >> 8) & 255) / 255);
    out[2] = srgbToLinear((raw & 255) / 255);
    return true;
  }
  if (typeof raw !== 'string' || !raw) return false;
  const s = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  let hex = NAMED_COLORS[s];
  if (hex === undefined && s[0] === '#') {
    if (s.length === 7) hex = parseInt(s.slice(1), 16);
    else if (s.length === 4) {
      hex = parseInt(s[1] + s[1] + s[2] + s[2] + s[3] + s[3], 16);
    }
  }
  if (!Number.isFinite(hex)) return false;
  out[0] = srgbToLinear(((hex >> 16) & 255) / 255);
  out[1] = srgbToLinear(((hex >> 8) & 255) / 255);
  out[2] = srgbToLinear((hex & 255) / 255);
  return true;
}

// Style codes packed into owner.w:
// 0 = glass curtain-wall tower / commercial, 1 = civic / heritage / mosque,
// 2 = mid-rise residential / apartments / retail, 3 = low-rise ruko / house,
// 4 = transit / viaduct infrastructure, 5 = monument / gold crown.
const WALL_PALETTES = [
  [[0.22, 0.30, 0.38], [0.27, 0.33, 0.39], [0.34, 0.38, 0.42], [0.19, 0.28, 0.34]],
  [[0.62, 0.58, 0.51], [0.68, 0.65, 0.59], [0.56, 0.52, 0.46], [0.64, 0.61, 0.56]],
  [[0.52, 0.49, 0.44], [0.46, 0.44, 0.41], [0.58, 0.53, 0.46], [0.43, 0.45, 0.48]],
  [[0.56, 0.50, 0.42], [0.61, 0.56, 0.48], [0.48, 0.45, 0.40], [0.54, 0.48, 0.43]],
  [[0.31, 0.31, 0.30], [0.35, 0.35, 0.33], [0.28, 0.29, 0.29], [0.33, 0.33, 0.32]],
  [[0.78, 0.76, 0.72], [0.78, 0.76, 0.72], [0.78, 0.76, 0.72], [0.78, 0.76, 0.72]],
];

const ROOF_PALETTES = [
  [[0.24, 0.25, 0.27], [0.28, 0.29, 0.31]],
  [[0.46, 0.44, 0.41], [0.52, 0.50, 0.47]],
  [[0.32, 0.31, 0.30], [0.36, 0.34, 0.32]],
  [[0.36, 0.14, 0.08], [0.42, 0.17, 0.09], [0.30, 0.15, 0.10], [0.34, 0.28, 0.24]],
  [[0.16, 0.16, 0.17], [0.19, 0.19, 0.20]],
  [[0.88, 0.62, 0.12], [0.88, 0.62, 0.12]],
];

function classifyStyle(kind, rec, height) {
  if (rec?.mon) return 5;
  const t = typeof rec?.t === 'string' ? rec.t : '';
  if (kind === 'r' || kind === 'l' || t === 'train_station' || t === 'transportation' || t === 'bridge') return 4;
  if (kind === 'm' || kind === 'hi' || /civic|government|public|mosque|church|cathedral|hospital|university|museum|palace/i.test(t)) return 1;
  if (height >= 28 || /office|commercial|hotel|skyscraper/i.test(t)) return 0;
  if (height >= 12 || /apartments|residential|retail|mall|dormitory/i.test(t)) return 2;
  return 3;
}

function resolvePalette(fid, style, rec, wallOut, roofOut) {
  const jitter = 0.90 + 0.20 * hash01(fid, 17);
  if (!parseColorLinear(rec?.c, wallOut)) {
    const list = WALL_PALETTES[style];
    const base = list[hashU32(fid ^ 0x1357) % list.length];
    wallOut[0] = base[0] * jitter;
    wallOut[1] = base[1] * jitter;
    wallOut[2] = base[2] * jitter;
  }
  const rJitter = 0.92 + 0.16 * hash01(fid, 41);
  if (!parseColorLinear(rec?.rc, roofOut)) {
    const list = ROOF_PALETTES[style];
    const base = list[hashU32(fid ^ 0x2468) % list.length];
    roofOut[0] = base[0] * rJitter;
    roofOut[1] = base[1] * rJitter;
    roofOut[2] = base[2] * rJitter;
  }
}

function getViaductBuckets(ctx) {
  const ft = ctx.FT;
  if (!Array.isArray(ft) || !ft.length) return null;
  let cache = ctx._webgpuViaductBuckets;
  if (!cache) cache = ctx._webgpuViaductBuckets = { indexed: 0, map: new Map() };
  if (cache.indexed >= ft.length) return cache.map;
  const pts2 = ctx.pts2 || (flat => {
    const out = [];
    for (let i = 0; i < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
    return out;
  });
  for (; cache.indexed < ft.length; cache.indexed++) {
    const fid = cache.indexed;
    const f = ft[fid];
    if (!f || (f.kind !== 'r' && f.kind !== 'l')) continue;
    const rec = f.rec;
    const y = Number.isFinite(rec?.y) ? rec.y : 0;
    if (!(y > 1.5) || !rec?.p || rec.p.length < 4) continue;
    const pts = Array.isArray(rec.p[0]) ? rec.p : pts2(rec.p);
    if (pts.length < 2) continue;
    const hw = Math.max(2.2, Math.min(20, (rec.w || (f.kind === 'l' ? 8.5 : 10)) * 0.5));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      if (!Number.isFinite(mx) || !Number.isFinite(mz)) continue;
      const key = `${Math.floor(mx / BLOCK_SIZE)}:${Math.floor(mz / BLOCK_SIZE)}`;
      let list = cache.map.get(key);
      if (!list) { list = []; cache.map.set(key, list); }
      list.push(fid, a[0], a[1], b[0], b[1], hw, y);
    }
  }
  return cache.map;
}

// Compile analytical prisms, not the resident WebGL meshes: their CPU arrays
// may already be detached. The picker returns overlaps, so assign by centre.
export function buildNativeBlock(ctx, gx, gz, onOwner) {
  const x0 = gx * BLOCK_SIZE, z0 = gz * BLOCK_SIZE;
  const x1 = x0 + BLOCK_SIZE, z1 = z0 + BLOCK_SIZE;
  const positions = [], normals = [], colors = [], owners = [];
  const wallRgb = [0, 0, 0], roofRgb = [0, 0, 0];
  let count = 0;

  function pushVert(x, y, z, nx, ny, nz, r, g, b, fid, bot, top, style) {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(r, g, b);
    owners.push(fid, bot, top, style);
  }

  function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, r, g, b, fid, bot, top, style) {
    pushVert(ax, ay, az, nx, ny, nz, r, g, b, fid, bot, top, style);
    pushVert(bx, by, bz, nx, ny, nz, r, g, b, fid, bot, top, style);
    pushVert(cx, cy, cz, nx, ny, nz, r, g, b, fid, bot, top, style);
  }

  function pushBox(cx, cz, hw, hd, bot, top, fid, style, wRgb, rRgb) {
    const xA = cx - hw, xB = cx + hw, zA = cz - hd, zB = cz + hd;
    pushTri(xA, top, zB, xB, top, zB, xB, top, zA, 0, 1, 0, rRgb[0], rRgb[1], rRgb[2], fid, bot, top, style);
    pushTri(xA, top, zB, xB, top, zA, xA, top, zA, 0, 1, 0, rRgb[0], rRgb[1], rRgb[2], fid, bot, top, style);
    const faces = [
      [xA, zB, xB, zB, 0, 1],
      [xB, zB, xB, zA, 1, 0],
      [xB, zA, xA, zA, 0, -1],
      [xA, zA, xA, zB, -1, 0],
    ];
    for (let i = 0; i < 4; i++) {
      const [ax, az, bx, bz, nx, nz] = faces[i];
      pushTri(ax, bot, az, bx, bot, bz, bx, top, bz, nx, 0, nz, wRgb[0], wRgb[1], wRgb[2], fid, bot, top, style);
      pushTri(ax, bot, az, bx, top, bz, ax, top, az, nx, 0, nz, wRgb[0], wRgb[1], wRgb[2], fid, bot, top, style);
    }
  }

  function pushFrustum(cx, cz, rBot, rTop, bot, top, fid, style, wRgb, rRgb) {
    const sides = 4;
    const h = top - bot;
    const slope = rBot - rTop;
    const nLen = Math.hypot(h, slope) || 1;
    const ny = slope / nLen, nr = h / nLen;
    for (let i = 0; i < sides; i++) {
      const a0 = (i + 0.5) * Math.PI * 0.5, a1 = (i + 1.5) * Math.PI * 0.5, am = (a0 + a1) * 0.5;
      const c0 = Math.cos(a0) * Math.SQRT2, s0 = Math.sin(a0) * Math.SQRT2;
      const c1 = Math.cos(a1) * Math.SQRT2, s1 = Math.sin(a1) * Math.SQRT2;
      const nx = Math.cos(am) * nr, nz = Math.sin(am) * nr;
      const ax0 = cx + c0 * rBot, az0 = cz + s0 * rBot;
      const bx0 = cx + c1 * rBot, bz0 = cz + s1 * rBot;
      const ax1 = cx + c0 * rTop, az1 = cz + s0 * rTop;
      const bx1 = cx + c1 * rTop, bz1 = cz + s1 * rTop;
      pushTri(ax0, bot, az0, bx0, bot, bz0, bx1, top, bz1, nx, ny, nz, wRgb[0], wRgb[1], wRgb[2], fid, bot, top, style);
      pushTri(ax0, bot, az0, bx1, top, bz1, ax1, top, az1, nx, ny, nz, wRgb[0], wRgb[1], wRgb[2], fid, bot, top, style);
      if (rTop > 0.05) {
        pushTri(cx, top, cz, bx1, top, bz1, ax1, top, az1, 0, 1, 0, rRgb[0], rRgb[1], rRgb[2], fid, bot, top, style);
      }
    }
  }

  function pushDome(cx, baseY, cz, radius, fid, dRgb) {
    const rings = 8, segs = 16;
    for (let r = 0; r < rings; r++) {
      const p0 = (r / rings) * Math.PI * 0.5, p1 = ((r + 1) / rings) * Math.PI * 0.5;
      const cp0 = Math.cos(p0), sp0 = Math.sin(p0);
      const cp1 = Math.cos(p1), sp1 = Math.sin(p1);
      for (let s = 0; s < segs; s++) {
        const t0 = (s / segs) * Math.PI * 2, t1 = ((s + 1) / segs) * Math.PI * 2;
        const ct0 = Math.cos(t0), st0 = Math.sin(t0);
        const ct1 = Math.cos(t1), st1 = Math.sin(t1);
        const nx00 = cp0 * ct0, ny00 = sp0, nz00 = cp0 * st0;
        const nx10 = cp0 * ct1, ny10 = sp0, nz10 = cp0 * st1;
        const nx01 = cp1 * ct0, ny01 = sp1, nz01 = cp1 * st0;
        const nx11 = cp1 * ct1, ny11 = sp1, nz11 = cp1 * st1;
        const top = baseY + radius;
        pushVert(cx + nx00 * radius, baseY + ny00 * radius, cz + nz00 * radius, nx00, ny00, nz00, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
        pushVert(cx + nx10 * radius, baseY + ny10 * radius, cz + nz10 * radius, nx10, ny10, nz10, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
        pushVert(cx + nx11 * radius, baseY + ny11 * radius, cz + nz11 * radius, nx11, ny11, nz11, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
        pushVert(cx + nx00 * radius, baseY + ny00 * radius, cz + nz00 * radius, nx00, ny00, nz00, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
        pushVert(cx + nx11 * radius, baseY + ny11 * radius, cz + nz11 * radius, nx11, ny11, nz11, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
        pushVert(cx + nx01 * radius, baseY + ny01 * radius, cz + nz01 * radius, nx01, ny01, nz01, dRgb[0], dRgb[1], dRgb[2], fid, baseY, top, 1);
      }
    }
  }

  function ringSignedArea(ring) {
    let a = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    }
    return a * 0.5;
  }

  function prism(rings, bottom, top, fid, style, wRgb, rRgb) {
    if (!(top > bottom) || !rings?.[0]?.length) return;
    emitFlatCapTriangles(rings, false, (a, b, c) => {
      pushTri(a[0], top, a[1], b[0], top, b[1], c[0], top, c[1],
        0, 1, 0, rRgb[0], rRgb[1], rRgb[2], fid, bottom, top, style);
      if (bottom > 0.2) {
        pushTri(c[0], bottom, c[1], b[0], bottom, b[1], a[0], bottom, a[1],
          0, -1, 0, wRgb[0] * 0.72, wRgb[1] * 0.72, wRgb[2] * 0.72, fid, bottom, top, style);
      }
    });
    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      const flip = (ringSignedArea(ring) >= 0 ? 1 : -1) * (ri === 0 ? 1 : -1);
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const p0 = ring[j], p1 = ring[i];
        const a = flip > 0 ? p1 : p0;
        const b = flip > 0 ? p0 : p1;
        const ex = b[0] - a[0], ez = b[1] - a[1];
        const len = Math.hypot(ex, ez);
        if (len < 1e-4) continue;
        // (b - a) x +Y = (-ez, 0, ex), outward CCW in Three.js Y-up right-handed coords.
        const nx = -ez / len, nz = ex / len;
        pushTri(a[0], bottom, a[1], b[0], bottom, b[1], b[0], top, b[1],
          nx, 0, nz, wRgb[0], wRgb[1], wRgb[2], fid, bottom, top, style);
        pushTri(a[0], bottom, a[1], b[0], top, b[1], a[0], top, a[1],
          nx, 0, nz, wRgb[0], wRgb[1], wRgb[2], fid, bottom, top, style);
      }
    }
  }

  ctx.analyticalPicker.buildingsInBox(x0, z0, x1, z1, -Infinity, body => {
    const cx = (body.x0 + body.x1) * 0.5, cz = (body.z0 + body.z1) * 0.5;
    if (cx < x0 || cx >= x1 || cz < z0 || cz >= z1) return;
    const f = ctx.FT[body.fid];
    const rec = f?.rec;
    const height = Math.max(0.5, body.y1 - body.y0);
    const style = classifyStyle(f?.kind, rec, height);
    resolvePalette(body.fid, style, rec, wallRgb, roofRgb);

    if (rec?.mon) {
      const base = Math.min(0, body.y0);
      const peak = Math.max(132, body.y1);
      const marble = [0.84, 0.82, 0.78];
      const plaza = [0.66, 0.64, 0.59];
      const gold = [0.95, 0.68, 0.12];
      pushBox(cx, cz, 40, 40, base, 3.2, body.fid, 4, plaza, plaza);
      pushBox(cx, cz, 22, 22, 3.2, 8.5, body.fid, 4, marble, marble);
      pushFrustum(cx, cz, 8.5, 22.5, 8.5, 17, body.fid, 4, marble, plaza);
      pushFrustum(cx, cz, 5.4, 3.0, 17, peak - 19, body.fid, 4, marble, marble);
      pushBox(cx, cz, 5.5, 5.5, peak - 19, peak - 15, body.fid, 4, marble, marble);
      pushFrustum(cx, cz, 2.8, 0.15, peak - 15, peak, body.fid, 5, gold, gold);
    } else {
      const parts = f?.pickPrisms;
      if (parts?.length) {
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          prism(part.rings, part.bottom, Math.min(part.top, body.y1), body.fid, style, wallRgb, roofRgb);
        }
      } else {
        prism(body.rings, body.y0, body.y1, body.fid, style, wallRgb, roofRgb);
      }
      if (Array.isArray(rec?.dome) && rec.dome.length >= 3) {
        const qd = Number.isFinite(ctx.Qd) ? ctx.Qd : 1;
        const [dx, dz, dr] = rec.dome;
        if (dr > 1) {
          pushDome(dx * qd, body.y1, dz * qd, dr, body.fid, [0.72, 0.71, 0.68]);
        }
      }
    }
    onOwner(body);
    count++;
  });

  const viaducts = getViaductBuckets(ctx)?.get(`${gx}:${gz}`);
  if (viaducts?.length) {
    const deckWall = [0.34, 0.34, 0.33];
    const deckTop = [0.14, 0.15, 0.16];
    for (let i = 0; i < viaducts.length; i += 7) {
      const fid = viaducts[i];
      const ax = viaducts[i + 1], az = viaducts[i + 2];
      const bx = viaducts[i + 3], bz = viaducts[i + 4];
      const hw = viaducts[i + 5], y = viaducts[i + 6];
      const ex = bx - ax, ez = bz - az;
      const len = Math.hypot(ex, ez);
      if (len < 0.5) continue;
      const px = (-ez / len) * hw, pz = (ex / len) * hw;
      const ring = [
        [ax - px, az - pz],
        [bx - px, bz - pz],
        [bx + px, bz + pz],
        [ax + px, az + pz],
      ];
      prism([ring], y - 0.65, y + 0.12, fid, 4, deckWall, deckTop);
    }
  }

  const buildings = new BufferGeometry();
  buildings.setAttribute('position', new Float32BufferAttribute(positions, 3));
  buildings.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  buildings.setAttribute('color', new Float32BufferAttribute(colors, 3));
  buildings.setAttribute('owner', new Float32BufferAttribute(owners, 4));
  buildings.computeBoundingSphere();

  const ground = new BufferGeometry();
  const n = ctx.CFG?.mobileLite ? 32 : 48;
  const step = BLOCK_SIZE / n;
  const stride = n + 1;
  const heights = new Float32Array((n + 3) * (n + 3));
  const hStride = n + 3;
  for (let j = -1; j <= n + 1; j++) {
    const z = z0 + j * step;
    const row = (j + 1) * hStride;
    for (let i = -1; i <= n + 1; i++) {
      heights[row + i + 1] = ctx.getGroundY(x0 + i * step, z);
    }
  }
  const vertices = new Float32Array(stride * stride * 3);
  const gNormals = new Float32Array(stride * stride * 3);
  const indices = [];
  const twoStep = 2 * step;
  for (let j = 0; j <= n; j++) {
    const z = z0 + j * step;
    const hRow = (j + 1) * hStride;
    for (let i = 0; i <= n; i++) {
      const idx = j * stride + i;
      const v3 = idx * 3;
      const x = x0 + i * step;
      const h = heights[hRow + i + 1];
      const hL = heights[hRow + i], hR = heights[hRow + i + 2];
      const hD = heights[hRow - hStride + i + 1], hU = heights[hRow + hStride + i + 1];
      const nx = hL - hR, ny = twoStep, nz = hD - hU;
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      vertices[v3] = x; vertices[v3 + 1] = h; vertices[v3 + 2] = z;
      gNormals[v3] = nx * inv; gNormals[v3 + 1] = ny * inv; gNormals[v3 + 2] = nz * inv;
      if (i < n && j < n) {
        const b = idx + stride;
        indices.push(idx, b, idx + 1, b, b + 1, idx + 1);
      }
    }
  }
  ground.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  ground.setAttribute('normal', new Float32BufferAttribute(gNormals, 3));
  ground.setIndex(indices);
  ground.computeBoundingSphere();

  return { buildings, ground, count };
}
