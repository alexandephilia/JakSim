import * as THREE from 'three';
import { pointInRing, distToRingBoundary } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { parkVehicle } from '../../sim/parked-cars.js';

// Thamrin City ground shell, north split-level arrival deck, the south
// ruko row + adjacent low-rise parcels, and the superblock site works.
// Footprints, heights and roof forms come from the parcel plan / showcase
// curation (atlas + aerial imagery); openings and tenants are not guessed
// beyond the one named clinic in TC_ADJACENT.
const EMBED = -0.15;
const TONES = ['warm', 'cream', 'stone'];

// Deterministic per-parcel variation without unseeded randomness (repo rule:
// seed from feature position; ctx.hj when the host provides it).
function hash01(ctx, x, z, salt = 0) {
  if (typeof ctx.hj === 'function') return ctx.hj(x + salt * 17.31, z - salt * 9.17);
  const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

// Windows / shopfronts on every mapped elevation of an inset mass.
// Frame, glass and mullion sit at staggered offsets off the wall face so
// nothing is coplanar (same convention as buildTcOppositeHouse).
function dressEdges(ctx, b, m, put, { h, lv, row = false, signName = '', side = '' }) {
  const { LK } = ctx, { ring, cx, cz } = b;
  const floorH = h / Math.max(1, lv);
  const want = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] }[side];
  let signEdge = null;
  for (const e of LK.edges(ring, 3.6)) {
    const p = e.fr.P(e.l / 2, 0.26), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    const nx = -sgn * e.fr.v[0], nz = -sgn * e.fr.v[1];
    if (want && nx * want[0] + nz * want[1] > 0.6 && (!signEdge || e.l > signEdge.e.l))
      signEdge = { e, sgn, nx, nz };
    const n = Math.max(1, Math.round(e.l / 3.4));
    for (let j = 0; j < n; j++) {
      const u = e.l * (j + 0.5) / n, w = Math.min(2.3, e.l / n * 0.64);
      for (let fIdx = 0; fIdx < lv; fIdx++) {
        const y0 = fIdx * floorH;
        if (fIdx === 0 && row && nz > 0.5) {
          // Ruko shopfront: full-height glazing, stall riser, blank sign
          // band (tenant not verified) and a steel/clay awning.
          put(m.charcoal, LK.box(e.fr, u, -sgn * 0.20, 0.55, w + 0.5, 2.9, 0.14));
          put(m.glass, LK.box(e.fr, u, -sgn * 0.13, 0.85, w + 0.2, 2.35, 0.07));
          put(m.cream, LK.box(e.fr, u, -sgn * 0.26, 3.45, w + 0.62, 0.72, 0.20));
          const awn = hash01(ctx, cx + u, cz, j) > 0.5 ? m.steel : m.clay;
          put(awn, LK.box(e.fr, u, -sgn * 0.72, 3.28, w + 0.55, 0.09, 1.15));
          continue;
        }
        const yF = y0 + floorH * 0.30, winH = Math.min(1.7, floorH * 0.48);
        put(m.cream, LK.box(e.fr, u, -sgn * 0.235, yF - 0.14, w + 0.26, winH + 0.28, 0.17));
        put(m.glass, LK.box(e.fr, u, -sgn * 0.145, yF, w, winH, 0.08));
        put(m.iron, LK.box(e.fr, u, -sgn * 0.095, yF, 0.05, winH, 0.06));
        put(m.stone, LK.box(e.fr, u, -sgn * 0.20, yF - 0.26, w + 0.32, 0.12, 0.28));
      }
    }
    // Floor slab shadow lines between levels.
    for (let fIdx = 1; fIdx < lv; fIdx++)
      put(m.stone, LK.box(e.fr, e.l / 2, -sgn * 0.22, fIdx * floorH - 0.09, e.l * 0.98, 0.18, 0.16));
  }
  if (signName && signEdge) {
    const { e, sgn, nx, nz } = signEdge;
    put(m.cream, LK.box(e.fr, e.l / 2, -sgn * 0.30, 3.55, Math.min(e.l * 0.8, 15), 1.05, 0.20));
    const [tx, tz] = e.fr.P(e.l / 2, -sgn * 0.43);
    put3DText(ctx.LMK, m.charcoal, signName.toUpperCase(), tx, 3.78, tz,
      nx, nz, 0.62, 0.08, b.fid, 0.10, 0.04);
  }
}

// One adjacent / south-row parcel: plinth, toned mass, dressed elevations,
// roof by plan form (flat parapet deck, shallow sheet, or tile limasan),
// plus screened roof plant fitted inside the footprint.
export function buildTcNeighbor(ctx, b, m, style = {}) {
  const { LK, LMK } = ctx, { fid, ring, cx, cz } = b;
  const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
  const inset = d => LK.safeInset(ring, d);
  const h = style.h ?? 10.5, lv = style.lv ?? 3;
  const wall = m[TONES[style.tone ?? 1]] || m.cream;
  const roofMat = m[style.roofColor] || (style.roof === 'tile' ? m.clay : m.metalRoof);

  put(m.stone, LK.ext([inset(0.10)], EMBED, 0.55));
  put(wall, LK.ext([inset(0.28)], 0.55, h));
  dressEdges(ctx, b, m, put, { h, lv, row: !!style.row, signName: style.n || '', side: style.side || '' });

  if (style.roof === 'tile' || style.roof === 'shallow') {
    const rise = style.roof === 'tile' ? Math.min(2.6, h * 0.24) : 1.15;
    put(m.cream, LK.ext([inset(0.14)], h - 0.24, h));
    put(roofMat, LK.polyLimasan(inset(0.16), h, rise, 0.38, 3.4, 4));
  } else {
    put(roofMat, LK.ext([inset(0.30)], h - 0.06, h + 0.05));       // deck
    put(wall, LK.hollowParapet(inset(0.12), h, h + 0.72, 0, 0.34));
    put(m.cream, LK.hollowParapet(inset(0.10), h + 0.72, h + 0.86, 0, 0.42));
    const fit = LK.safeRoofBox?.(ring, { maxW: 7.5, maxD: 4.6, margin: 1.6 });
    if (fit) {
      const f = LK.frame(fit.cx, fit.cz, fit.ang);
      const nAc = 2 + Math.floor(hash01(ctx, cx, cz, 3) * 3);
      for (let i = 0; i < nAc; i++) {
        const u = (i - (nAc - 1) / 2) * Math.min(2.1, fit.pw / nAc);
        put(m.metalRoof, LK.box(f, u, 0, h + 0.05, 1.25, 0.95, 1.05));
        put(m.charcoal, LK.cyl(...f.P(u, 0), h + 1.0, 0.09, 0.34, 0.34, 10));
      }
      put(m.stone, LK.box(f, fit.pw * 0.34, fit.pd * 0.22, h + 0.05, 1.7, 1.5, 1.5)); // stair bulkhead
    }
  }
  if (ctx.FT?.[fid]) Object.assign(ctx.FT[fid], {
    top: h + (style.roof === 'flat' ? 1.9 : 2.8),
    hTxt: `${String(h).replace('.', ',')} m${style.n ? ' · ' + style.n : ''}`,
    hSrc: 'Jejak atlas dan bentuk atap dari citra udara; elevasi dan detail bukaan perkiraan. Penyewa tidak ditebak.',
  });
}

// Mall ground shell under the recessed facade ring (which starts at
// y 7.6): stone plinth, glazed retail level with piers and spandrel,
// ochre reveal strip and a cream cornice closing at 7.58.
export function buildTcGroundShell(ctx, b, m) {
  const { LK, LMK } = ctx, { fid, ring } = b;
  const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
  const inset = d => LK.safeInset(ring, d);

  put(m.stone, LK.ext([inset(0.06)], EMBED, 0.58));
  put(m.glass, LK.ext([inset(0.58)], 0.58, 6.72));
  put(m.warm, LK.ext([inset(0.30)], 3.62, 4.06));        // spandrel band
  put(m.ochre, LK.ext([inset(0.22)], 6.72, 6.94));       // reveal strip
  put(m.cream, LK.ext([inset(0.10)], 6.94, 7.58));       // cornice
  for (const e of LK.edges(ring, 9)) {
    const p = e.fr.P(e.l / 2, 0.30), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    for (let u = 3.7; u < e.l - 1.5; u += 7.4)
      put(m.cream, LK.box(e.fr, u, -sgn * 0.30, 0.58, 0.92, 6.14, 0.62));
    for (let u = 7.4; u < e.l - 1.5; u += 7.4)
      put(m.iron, LK.box(e.fr, u, -sgn * 0.42, 0.58, 0.14, 6.14, 0.20));
  }
}

// North split-level arrival (w849812054): white porte-cochère canopy over
// an open mid deck, ramp from the apron, bay markings, rails and a stair
// core. Deck/canopy sizes follow the curation note; the ramp relation to
// the parcel is interpretation, not the operator's parking plan.
export function buildTcNorthParking(ctx, b, m) {
  const { LK, LMK } = ctx, { fid, ring, cx, cz } = b;
  const put = (mat, g) => LMK.put(mat, g, fid, { keepMacro: true });
  const inset = d => LK.safeInset(ring, d);
  const o = LK.obbOf(ring), deckY = 3.55, canopyY = 7.05;

  put(m.paver, LK.ext([inset(0.08)], EMBED, 0.18));                 // apron
  put(m.lightG, LK.ext([inset(0.30)], deckY - 0.34, deckY));        // mid deck
  put(m.tm, LK.ext([inset(0.16)], canopyY, canopyY + 0.42));        // white canopy
  put(m.iron, LK.hollowParapet(inset(0.14), canopyY - 0.30, canopyY + 0.02, 0, 0.30));
  put(m.ochre, LK.hollowParapet(inset(0.34), deckY, deckY + 0.10, 0, 0.16));

  // Columns on a grid clipped to the mapped ring, apron to canopy.
  for (let u = o.u0 + 2.2; u < o.u1 - 1.4; u += 5.4)
    for (let v = o.v0 + 1.8; v < o.v1 - 1.2; v += 4.6) {
      const [px, pz] = o.P(u, v);
      if (!pointInRing(px, pz, ring) || distToRingBoundary(px, pz, ring) < 1.1) continue;
      put(m.cream, LK.cyl(px, pz, 0.18, canopyY - 0.18, 0.30, 0.26, 10));
      put(m.stone, LK.cyl(px, pz, 0.18, 0.55, 0.42, 0.38, 10));
    }

  // Ramp along the long axis, apron up to the mid deck, with kerbs.
  const rampLen = Math.min(15, o.L * 0.58), rampW = Math.min(4.6, o.W * 0.34);
  const rf = LK.frame(cx, cz, o.a);
  const slope = new THREE.BoxGeometry(rampLen, 0.30, rampW);
  const sp = slope.attributes.position;
  for (let i = 0; i < sp.count; i++)
    sp.setY(i, sp.getY(i) + (sp.getX(i) / rampLen + 0.5) * (deckY - 0.18));
  slope.computeVertexNormals();
  slope.rotateY(rf.ry).translate(cx, 0.18 + 0.15, cz);
  put(m.paver, slope);
  for (const sgn of [-1, 1]) {
    const kerb = new THREE.BoxGeometry(rampLen, 0.55, 0.22);
    const kp = kerb.attributes.position;
    for (let i = 0; i < kp.count; i++)
      kp.setY(i, kp.getY(i) + (kp.getX(i) / rampLen + 0.5) * (deckY - 0.18));
    kerb.computeVertexNormals();
    const [kx, kz] = rf.P(0, sgn * (rampW / 2 + 0.11));
    kerb.rotateY(rf.ry).translate(kx, 0.18 + 0.27, kz);
    put(m.lightG, kerb);
  }

  // Bay markings + wheel stops on both levels, a few parked cars, rails
  // around the mid deck edge, glazed stair core at one corner.
  const bayRow = (y, vOff, cars) => {
    for (let u = o.u0 + 2.6; u < o.u1 - 2.2; u += 2.65) {
      const [px, pz] = o.P(u, vOff);
      if (!pointInRing(px, pz, ring) || distToRingBoundary(px, pz, ring) < 2.4) continue;
      put(m.tm, LK.box(o, u, vOff, y + 0.012, 0.10, 0.025, 4.4));
      put(m.stone, LK.box(o, u + 1.3, vOff + (vOff > 0 ? 1.9 : -1.9), y, 1.5, 0.16, 0.18));
      if (cars && hash01(ctx, px, pz, 7) > 0.45)
        parkVehicle(ctx, px + 1.3, pz, o.ry + Math.PI / 2, y + 0.03);
    }
  };
  bayRow(0.18, o.v0 + 2.6, true);
  bayRow(deckY, o.v1 - 2.6, true);
  for (const e of LK.edges(inset(0.42), 3.0)) {
    const p = e.fr.P(e.l / 2, 0.2), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    put(m.iron, LK.box(e.fr, e.l / 2, -sgn * 0.05, deckY + 0.98, e.l, 0.08, 0.08));
    put(m.iron, LK.box(e.fr, e.l / 2, -sgn * 0.05, deckY + 0.52, e.l, 0.05, 0.05));
    for (let u = 0.8; u < e.l - 0.4; u += 2.4)
      put(m.iron, LK.box(e.fr, u, -sgn * 0.05, deckY, 0.06, 1.0, 0.06));
  }
  const [sx, sz] = o.P(o.u1 - 2.6, o.v0 + 2.4);
  if (pointInRing(sx, sz, ring)) {
    const sf = LK.frame(sx, sz, o.a);
    put(m.glass, LK.box(sf, 0, 0, 0.18, 3.4, canopyY - 0.18, 3.2));
    put(m.cream, LK.box(sf, 0, 0, canopyY - 0.05, 3.7, 0.30, 3.5));
  }
  if (ctx.FT?.[fid]) Object.assign(ctx.FT[fid], {
    top: canopyY + 0.5, hTxt: '7,65 m (dek masuk bertingkat utara)',
    hSrc: 'Porte-cochère putih dan dek masuk bertingkat dari foto fasad. Ukuran dan relasi ramp terhadap persil adalah interpretasi, bukan denah parkir pengelola.',
  });
}

// Superblock site works around the mall footprint: stone curb, clipped
// hedge and lamp row just outside the ring, skipping the north forecourt,
// the southeast planter and the south ruko frontage; two guard posts
// (pos satpam) inside the ring where the footprint allows.
export function buildTcSite(ctx, m) {
  const { LK, LMK } = ctx;
  const put = (mat, g) => LMK.put(mat, g, -1, { keepMacro: true });
  const rec = ctx.REC?.b?.find(r => r.id === 'w121706055');
  if (!rec?.r?.[0] || typeof ctx.pts2 !== 'function') return;
  const ring = ctx.orient ? ctx.orient([ctx.pts2(rec.r[0])])[0] : ctx.pts2(rec.r[0]);
  const skip = (x, z) =>
    Math.hypot(x + 1253.5, z - 1174.4) < 34 ||          // north forecourt
    Math.hypot(x + 1111.5, z - 1305.5) < 31 ||          // SE rotunda planter
    (z > 1292 && x > -1245 && x < -1155);               // south ruko frontage
  const shrubs = [];
  for (const e of LK.edges(ring, 6)) {
    const p = e.fr.P(e.l / 2, 0.3), sgn = pointInRing(p[0], p[1], ring) ? -1 : 1;
    for (let u = 2.5; u < e.l - 1.5; u += 5) {
      const [hx, hz] = e.fr.P(u, -sgn * 1.05);
      if (skip(hx, hz)) continue;
      put(m.stone, LK.box(e.fr, u, -sgn * 1.05, EMBED, 4.7, 0.42, 0.85));
      put(m.leaf, LK.box(e.fr, u, -sgn * 1.05, 0.27, 4.55, 0.34, 0.72));
      shrubs.push([hx, 0.61, hz, u * 0.4, 1.5, 0.55, 0.95, 0.18, 0.46, 0.15, 'shrub']);
    }
    for (let u = 9; u < e.l - 4; u += 27) {
      const [lx, lz] = e.fr.P(u, -sgn * 1.9);
      if (skip(lx, lz)) continue;
      put(m.iron, LK.cyl(lx, lz, 0.05, 5.8, 0.09, 0.06, 7));
      put(m.tm, LK.box(e.fr, u, -sgn * 1.9, 5.85, 0.9, 0.16, 0.36));
    }
  }
  for (const [gx, gz, ga] of [[-1332, 1164, 0.12], [-1096, 1306, -0.22]]) {
    if (!pointInRing(gx, gz, ring) || distToRingBoundary(gx, gz, ring) < 3.4) continue;
    const f = LK.frame(gx, gz, ga);
    put(m.lightG, LK.box(f, 0, 0, EMBED, 3.6, 0.30, 3.6));
    put(m.cream, LK.box(f, 0, 0, 0.15, 2.5, 2.55, 2.5));
    put(m.glass, LK.box(f, 0, 0, 1.55, 2.62, 0.95, 2.62));
    put(m.clay, LK.hip(f, -1.75, 1.75, -1.75, 1.75, 2.95, 3.95));
  }
  if (shrubs.length) {
    if (ctx.streetStreamer?.enqueueShrubs) ctx.streetStreamer.enqueueShrubs('tc-site-hedge', shrubs);
    else ((globalThis.window ?? globalThis).__EXTRA_SHRUBS ??= []).push(...shrubs);
  }
}
