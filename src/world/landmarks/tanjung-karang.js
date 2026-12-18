import { pointInRing } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';

// Jl. Tanjung Karang / Sungai Gerong / Plaju / Talang Betutu block and the
// Taman Dukuh Atas pavilions. Each host is claimed with addDet so no
// generic shell appears; heights, levels and tenants come from the
// showcase curation notes (street photos + OSM), dimensions estimated.
// Palette is the dukuh hotel pack plus the red channel material.
const EMBED = -0.15;

const HOSTS = {
  w120827523: { kind: 'tatapuri', h: 33.54, lv: 8 },
  w499209227: { kind: 'asiapro', h: 29.63, lv: 7 },
  w481713084: { kind: 'central', h: 16.18, lv: 4 },
  w482147096: { kind: 'sagitarius', h: 16.13, lv: 4 },
  w123620197: { kind: 'house', h: 5.91, lv: 1 },
  w120827532: { kind: 'talang', h: 18.64, lv: 5 },
  w482147019: { kind: 'selasar', h: 7.05, lv: 1 },
  w482147110: { kind: 'pavilion', h: 5.09, lv: 1 },
  w492962234: { kind: 'substation', h: 7.36, lv: 1 },
  w494142783: { kind: 'pavilion', h: 5.60, lv: 1 },
};

// Shared shell: plinth, inset mass, per-floor window dressing on every
// mapped elevation, parapet + roof plant. Kinds layer their own frontage
// treatment on top; nothing here invents a tenant.
function shell(ctx, b, m, spec, { wall, glass = 'glass', dress = true } = {}) {
  const { LK, LMK } = ctx, { fid, ring } = b;
  const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
  const inset = d => LK.safeInset(ring, d);
  const { h, lv } = spec, floorH = h / Math.max(1, lv);

  put(m.stone, LK.ext([inset(0.08)], EMBED, 0.55));
  put(wall, LK.ext([inset(0.30)], 0.55, h));
  if (dress) for (const e of LK.edges(ring, 3.6)) {
    const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    const n = Math.max(1, Math.round(e.l / 3.2));
    for (let j = 0; j < n; j++) {
      const u = e.l * (j + 0.5) / n, w = Math.min(2.2, e.l / n * 0.62);
      for (let fIdx = 0; fIdx < lv; fIdx++) {
        const yF = fIdx * floorH + floorH * 0.32, winH = Math.min(1.8, floorH * 0.46);
        put(m.ivory, LK.box(e.fr, u, -sgn * 0.235, yF - 0.14, w + 0.26, winH + 0.28, 0.17));
        put(m[glass], LK.box(e.fr, u, -sgn * 0.145, yF, w, winH, 0.08));
        put(m.dark, LK.box(e.fr, u, -sgn * 0.095, yF, 0.05, winH, 0.06));
      }
    }
    for (let fIdx = 1; fIdx < lv; fIdx++)
      put(m.stone, LK.box(e.fr, e.l / 2, -sgn * 0.22, fIdx * floorH - 0.09, e.l * 0.98, 0.18, 0.16));
  }
  put(m.roof, LK.ext([inset(0.32)], h - 0.06, h + 0.05));
  put(wall, LK.hollowParapet(inset(0.14), h, h + 0.78, 0, 0.36));
  put(m.stone, LK.hollowParapet(inset(0.12), h + 0.78, h + 0.92, 0, 0.44));
  const fit = LK.safeRoofBox?.(ring, { maxW: 9, maxD: 5.4, margin: 1.7 });
  if (fit && lv > 1) {
    const f = LK.frame(fit.cx, fit.cz, fit.ang);
    put(m.metal, LK.box(f, -fit.pw * 0.22, 0, h + 0.05, fit.pw * 0.42, 1.5, fit.pd * 0.8));
    put(m.dark, LK.box(f, -fit.pw * 0.22, 0, h + 1.55, fit.pw * 0.44, 0.18, fit.pd * 0.84));
    for (const dv of [-fit.pd * 0.22, fit.pd * 0.22])
      put(m.dark, LK.cyl(...f.P(fit.pw * 0.28, dv), h + 0.05, 0.95, 0.42, 0.42, 10));
  }
  return { put, inset, floorH };
}

// Longest elevation facing a compass direction, for signs / canopies.
function facingEdge(ctx, ring, dx, dz) {
  const { LK } = ctx;
  let best = null;
  for (const e of LK.edges(ring, 4)) {
    const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    const nx = -sgn * e.fr.v[0], nz = -sgn * e.fr.v[1];
    const score = (nx * dx + nz * dz) * Math.min(e.l, 30);
    if (!best || score > best.score) best = { e, sgn, nx, nz, score };
  }
  return best;
}

function sign(ctx, b, m, edge, text, y, mat, size = 0.8) {
  if (!edge) return;
  const { e, sgn, nx, nz } = edge;
  const [tx, tz] = e.fr.P(e.l / 2, -sgn * 0.46);
  put3DText(ctx.LMK, mat, text, tx, y, tz, nx, nz, size, 0.12, b.fid, 0.11, 0.05);
}

function canopy(ctx, b, m, edge, { w, y = 3.6, depth = 2.6, mat = 'dark' } = {}) {
  if (!edge) return;
  const { LK, LMK } = ctx, { e, sgn } = edge;
  const put = (mt, g) => LMK.put(mt, g, b.fid, { keepMacro: true });
  const width = Math.min(w ?? e.l * 0.72, e.l * 0.92);
  put(m[mat], LK.box(e.fr, e.l / 2, -sgn * (depth / 2 + 0.1), y, width, 0.34, depth));
  put(m.metal, LK.box(e.fr, e.l / 2, -sgn * (depth + 0.12), y - 0.06, width, 0.46, 0.14));
  for (const du of [-width / 2 + 0.6, width / 2 - 0.6])
    put(m.metal, LK.cyl(...e.fr.P(e.l / 2 + du, -sgn * (depth - 0.25)), 0.12, y - 0.12, 0.11, 0.11, 8));
  // Glazed entrance under the canopy.
  put(m.glass, LK.box(e.fr, e.l / 2, -sgn * 0.16, 0.55, Math.min(6.5, width * 0.55), y - 0.75, 0.10));
  put(m.paving, LK.box(e.fr, e.l / 2, -sgn * 0.85, EMBED, Math.min(8, width * 0.7), 0.30, 1.7));
}

const BUILDERS = {
  // Gedung Tatapuri Perdana: 8 floors at Tanjung Karang x Sungai Gerong,
  // Bank Mega Syariah + Starbucks at grade, west roof service block and a
  // parking ramp mouth on the Sungai Gerong side.
  tatapuri(ctx, b, m, spec) {
    const { put, inset } = shell(ctx, b, m, spec, { wall: m.ivory });
    const { LK } = ctx;
    put(m.blueglass, LK.ext([inset(0.52)], 4.4, spec.h - 1.1)); // glazed shaft inside stone frame
    const front = facingEdge(ctx, b.ring, 0.4, -1);
    canopy(ctx, b, m, front, { y: 4.05, depth: 3.0 });
    sign(ctx, b, m, front, 'GEDUNG TATAPURI', spec.h - 2.6, m.channel, 1.05);
    sign(ctx, b, m, front, 'BANK MEGA SYARIAH', 4.55, m.channel, 0.52);
    const side = facingEdge(ctx, b.ring, -1, 0.2);
    if (side) { // ramp mouth: dark recess + kerbed apron, no invented deck
      const { e, sgn } = side;
      put(m.dark, LK.box(e.fr, e.l * 0.72, -sgn * 0.18, 0.12, 5.2, 3.1, 0.16));
      put(m.paving, LK.box(e.fr, e.l * 0.72, -sgn * 1.5, EMBED, 5.6, 0.24, 3.0));
      sign(ctx, b, m, side, 'STARBUCKS', 3.55, m.channel, 0.5);
    }
  },
  // Asia Pro Building: loggias on both long sides, central stair bay,
  // basement access ramp on the right of the Sungai Gerong frontage.
  asiapro(ctx, b, m, spec) {
    const { put } = shell(ctx, b, m, spec, { wall: m.stone, dress: false });
    const { LK } = ctx, { ring } = b, floorH = spec.h / spec.lv;
    for (const e of LK.edges(ring, 5)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
      const n = Math.max(2, Math.round(e.l / 3.6));
      for (let fIdx = 1; fIdx < spec.lv; fIdx++) {
        const y0 = fIdx * floorH;
        put(m.glass, LK.box(e.fr, e.l / 2, -sgn * 0.16, y0 + 0.35, e.l * 0.9, floorH - 0.85, 0.09));
        put(m.ivory, LK.box(e.fr, e.l / 2, -sgn * 0.34, y0 + 0.10, e.l * 0.94, 0.30, 0.42));
        for (let j = 0; j <= n; j++)
          put(m.ivory, LK.box(e.fr, e.l * (0.05 + 0.9 * j / n), -sgn * 0.30, y0, 0.34, floorH, 0.5));
      }
    }
    const front = facingEdge(ctx, b.ring, -1, 0);
    canopy(ctx, b, m, front, { y: 3.8, depth: 2.6 });
    sign(ctx, b, m, front, 'ASIA PRO', spec.h - 2.2, m.channel, 0.95);
    if (front) { // basement ramp slot right of the entrance
      const { e, sgn } = front;
      put(m.dark, LK.box(e.fr, e.l * 0.82, -sgn * 1.3, EMBED, 3.6, 0.5, 2.6));
      put(m.metal, LK.box(e.fr, e.l * 0.82, -sgn * 2.55, 0.35, 3.6, 0.55, 0.16));
    }
  },
  // Central Village: glass frontage behind MRT Pintu B, roof terrace with
  // pergola, small Janji Jiwa kiosk at grade (status not re-verified).
  central(ctx, b, m, spec) {
    const { put, inset } = shell(ctx, b, m, spec, { wall: m.ivory, glass: 'blueglass' });
    const { LK } = ctx;
    put(m.blueglass, LK.ext([inset(0.54)], 3.9, spec.h - 0.9));
    const front = facingEdge(ctx, b.ring, 1, 0.3);
    canopy(ctx, b, m, front, { y: 3.7, depth: 2.8, mat: 'metal' });
    sign(ctx, b, m, front, 'CENTRAL VILLAGE', spec.h - 2.0, m.channel, 0.8);
    if (front) {
      const { e, sgn } = front, ku = e.l * 0.24;
      put(m.sand, LK.box(e.fr, ku, -sgn * 1.35, 0.12, 3.4, 2.7, 2.4));
      put(m.dark, LK.box(e.fr, ku, -sgn * 1.35, 2.82, 3.7, 0.22, 2.7));
      put(m.glass, LK.box(e.fr, ku, -sgn * 2.58, 0.7, 2.6, 1.7, 0.08));
      const [tx, tz] = e.fr.P(ku, -sgn * 2.72);
      put3DText(ctx.LMK, m.red, 'JANJI JIWA', tx, 3.15, tz, front.nx, front.nz, 0.42, 0.09, b.fid, 0.1, 0.04);
    }
    const fit = LK.safeRoofBox?.(b.ring, { maxW: 12, maxD: 8, margin: 2.0 });
    if (fit) { // roof terrace pergola
      const f = LK.frame(fit.cx, fit.cz, fit.ang);
      for (let i = 0; i < 6; i++)
        put(m.sand, LK.box(f, -fit.pw / 2 + i * fit.pw / 5, 0, spec.h + 2.5, 0.18, 0.16, fit.pd));
      for (const du of [-fit.pw / 2, fit.pw / 2]) for (const dv of [-fit.pd / 2, fit.pd / 2])
        put(m.dark, LK.box(f, du, dv, spec.h + 0.05, 0.2, 2.5, 0.2));
      put(m.leaf, LK.box(f, 0, fit.pd * 0.32, spec.h + 0.05, fit.pw * 0.8, 0.55, 0.9));
    }
  },
  // Sagitarius Hotel & Spa (Jl. Plaju): gold geometric screen over the
  // street elevation, canopy below.
  sagitarius(ctx, b, m, spec) {
    const { put } = shell(ctx, b, m, spec, { wall: m.ivory });
    const { LK } = ctx;
    const front = facingEdge(ctx, b.ring, 0, -1);
    canopy(ctx, b, m, front, { y: 3.7, depth: 2.7 });
    sign(ctx, b, m, front, 'SAGITARIUS', spec.h - 1.9, m.channel, 0.9);
    if (front) {
      const { e, sgn } = front, y0 = 4.3, y1 = spec.h - 1.3;
      for (let u = 1.2; u < e.l - 0.8; u += 1.55)
        put(m.sand, LK.box(e.fr, u, -sgn * 0.52, y0, 0.16, y1 - y0, 0.16));
      for (let y = y0; y < y1; y += 1.55)
        put(m.sand, LK.box(e.fr, e.l / 2, -sgn * 0.52, y, e.l - 1.6, 0.16, 0.16));
    }
  },
  // Low house behind the Tatapuri ramp: green pitched roof, yard fence.
  house(ctx, b, m, spec) {
    const { LK, LMK } = ctx, { fid, ring } = b;
    const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
    const inset = d => LK.safeInset(ring, d);
    put(m.stone, LK.ext([inset(0.08)], EMBED, 0.45));
    put(m.ivory, LK.ext([inset(0.30)], 0.45, spec.h - 1.6));
    put(m.leaf, LK.polyLimasan(inset(0.16), spec.h - 1.6, 1.6, 0.4, 3.2, 4));
    for (const e of LK.edges(ring, 4)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
      const n = Math.max(1, Math.round(e.l / 4.2));
      for (let j = 0; j < n; j++) {
        const u = e.l * (j + 0.5) / n;
        put(m.ivory, LK.box(e.fr, u, -sgn * 0.235, 1.15, 1.7, 1.9, 0.17));
        put(m.glass, LK.box(e.fr, u, -sgn * 0.145, 1.30, 1.4, 1.6, 0.08));
      }
      put(m.stone, LK.box(e.fr, e.l / 2, -sgn * 0.75, EMBED, e.l * 0.96, 0.5, 0.24));
      put(m.dark, LK.box(e.fr, e.l / 2, -sgn * 0.75, 1.25, e.l * 0.96, 0.06, 0.06));
    }
  },
  // End of Jl. Talang Betutu: faceted blue-glass corner with a sand wing.
  // Occupant unverified, so no lettering.
  talang(ctx, b, m, spec) {
    const { put, inset } = shell(ctx, b, m, spec, { wall: m.sand, glass: 'blueglass' });
    const { LK } = ctx;
    put(m.blueglass, LK.ext([inset(0.55)], 3.8, spec.h - 0.8));
    for (const e of LK.edges(b.ring, 5)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], b.ring) ? -1 : 1;
      for (let u = 1.6; u < e.l - 0.8; u += 1.9)
        put(m.metal, LK.box(e.fr, u, -sgn * 0.34, 3.8, 0.13, spec.h - 4.6, 0.30));
    }
    canopy(ctx, b, m, facingEdge(ctx, b.ring, 0, 1), { y: 3.6, depth: 2.5, mat: 'metal' });
  },
  // Taman Dukuh Atas selasar: stone louvered mass, two glass roof
  // lanterns at the green-strip edge. Not a new MRT entrance.
  selasar(ctx, b, m, spec) {
    const { put, inset } = shell(ctx, b, m, spec, { wall: m.stone, dress: false });
    const { LK } = ctx;
    for (const e of LK.edges(b.ring, 4)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], b.ring) ? -1 : 1;
      for (let u = 0.9; u < e.l - 0.5; u += 0.85)
        put(m.dark, LK.box(e.fr, u, -sgn * 0.36, 0.9, 0.20, spec.h - 1.9, 0.34));
      put(m.glass, LK.box(e.fr, e.l / 2, -sgn * 0.18, 0.9, e.l * 0.92, spec.h - 1.9, 0.08));
    }
    const o = LK.obbOf(b.ring);
    for (const t of [-0.26, 0.26]) {
      const [lx, lz] = o.P(o.L * t, 0), lf = LK.frame(lx, lz, o.a);
      put(m.glass, LK.box(lf, 0, 0, spec.h + 0.05, Math.min(7, o.L * 0.3), 1.7, Math.min(4.5, o.W * 0.55)));
      put(m.metal, LK.box(lf, 0, 0, spec.h + 1.75, Math.min(7.5, o.L * 0.32), 0.22, Math.min(5, o.W * 0.6)));
    }
    put(m.paving, LK.ext([inset(0.02)], EMBED, 0.10));
  },
  // Small stone pavilions in / south of Taman Dukuh Atas.
  pavilion(ctx, b, m, spec) {
    const { put, inset } = shell(ctx, b, m, spec, { wall: m.stone });
    const { LK } = ctx;
    put(m.metal, LK.ext([LK.offR(b.ring, 0.14)], spec.h + 0.55, spec.h + 0.82)); // oversailing cap
    for (const e of LK.edges(b.ring, 3)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], b.ring) ? -1 : 1;
      for (let u = 0.8; u < e.l - 0.4; u += 1.6)
        put(m.dark, LK.box(e.fr, u, -sgn * 0.34, 0.7, 0.14, spec.h - 1.5, 0.26));
    }
  },
  // Utility building north of the Tanjung Karang side: stone cover,
  // louver vents, no signage.
  substation(ctx, b, m, spec) {
    const { put } = shell(ctx, b, m, spec, { wall: m.stone, dress: false });
    const { LK } = ctx;
    for (const e of LK.edges(b.ring, 4)) {
      const p = e.fr.P(e.l / 2, 0.28), sgn = pointInRing(p[0], p[1], b.ring) ? -1 : 1;
      const n = Math.max(1, Math.round(e.l / 3.4));
      for (let j = 0; j < n; j++) {
        const u = e.l * (j + 0.5) / n;
        put(m.dark, LK.box(e.fr, u, -sgn * 0.20, 1.1, 2.0, spec.h - 2.6, 0.14));
        for (let y = 1.5; y < spec.h - 1.8; y += 0.55)
          put(m.metal, LK.box(e.fr, u, -sgn * 0.30, y, 2.0, 0.09, 0.10));
      }
    }
  },
};

export function buildTanjungKarang(ctx, m) {
  if (typeof ctx.addDet !== 'function') return;
  for (const [id, spec] of Object.entries(HOSTS)) {
    ctx.addDet(id, b => {
      BUILDERS[spec.kind](ctx, b, m, spec);
      const info = m.info?.[id];
      if (ctx.FT?.[b.fid] && info) Object.assign(ctx.FT[b.fid], {
        top: spec.h + 2.4,
        hTxt: `${String(spec.h).replace('.', ',')} m${info.n ? ' · ' + info.n : ''}`,
        hSrc: info.note,
      });
    });
  }
}
