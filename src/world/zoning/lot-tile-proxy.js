/**
 * BikeNYC-Style Spatial District Tile Proxy for Zoned Lots.
 *
 * At isometric / citywide camera scales (CSS ppm < 2.6, zoom <= ~2.2), rendering
 * 14,000+ per-model InstancedMeshes across 210 catalog keys causes >1,500 draw calls
 * and >5M triangles around Bundaran HI for only ~2,591 lots (< 2 lots/draw).
 *
 * This module pre-merges all zoned lots into spatially frustum-cullable 400 m × 400 m
 * district tiles with at most 4 static meshes per tile:
 *   - `wall`  (`ctx.archMats.conc`) — grounded plinths, facades, front awnings, parapets, park turf
 *   - `glass` (`ctx.archMats.win`)  — architectural window & shopfront glazing (day sky reflection + night `archW` interior lights!)
 *   - `tile`  (`ctx.tileM`)         — overhanging terracotta hip roofs
 *   - `slate` (`ctx.roofLM`)        — overhanging slate/metal hip roofs & flat roof decks
 *
 * Reuses existing patched materials -> ZERO new shader patch() keys, 100% damageView.coverage()
 * GREEN, quantized normals/colors, and CPU backing arrays dropped after GPU upload.
 * Pure deterministic geometry (zero unseeded PRNG calls).
 */

import * as THREE from 'three';
import { LOT_ASSET_SPECS } from './road-zoning-grid.js';
import { attachCpuDropOnUpload, quantizeMobileGeometry } from '../tile-stream-manager.js';

export const PROXY_TILE_M = 400;
export const PROXY_ENTER_PPM = 2.6;
export const PROXY_EXIT_PPM = 3.1;

const PLINTH_EMBED_Y = -0.18;
const PLINTH_TOP_Y = 0.14;

// Normalized aMatRole matching facade-modules.js (`floor(vMatRole * 7 + 0.5)`)
const R_CONC = 0 / 7;
const R_PLAST = 1 / 7;
const R_STEEL = 4 / 7;
const R_TILE = 6 / 7;

function srgbToLin(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLin(hex) {
  return [
    srgbToLin(((hex >> 16) & 255) / 255),
    srgbToLin(((hex >> 8) & 255) / 255),
    srgbToLin((hex & 255) / 255),
  ];
}

const LIN_PLINTH = hexToLin(0x7d7a74);
const LIN_PAVER = hexToLin(0x969188);
const LIN_LAWN = hexToLin(0x4a6938);
const LIN_DARK_BAND = hexToLin(0x232d3a);
const LIN_GLASS_PANE = [0.008, 0.014, 0.022]; // Dark linear tint so archW classifies isG = 1.0 (active night interior + sky reflection)
const LIN_AWNING_COMM = hexToLin(0x3a4a5c);
const LIN_PARAPET = hexToLin(0x8e8b84);
const LIN_MOSQUE_DOME = hexToLin(0x26634b);
const LIN_MED_TEAL = hexToLin(0x1d7a6e);
const LIN_SCHOOL_SAGE = hexToLin(0x3b6c52);
const LIN_COURT_BLUE = hexToLin(0x265688);
const LIN_COURT_GREEN = hexToLin(0x2d6a4f);
const LIN_ASPHALT = hexToLin(0x3b3e44);
const LIN_HOARD_BLUE = hexToLin(0x1d528a);
const LIN_CRANE_YELLOW = hexToLin(0xd69e1c);

// Deterministic fallback tint when lot.wallTint is unset
const FALLBACK_WALLS = [
  hexToLin(0xe2dad0),
  hexToLin(0xd6ccbe),
  hexToLin(0xe5e2db),
  hexToLin(0xcbc0ae),
  hexToLin(0xb8b3a8),
  hexToLin(0xc2cabd),
];

function detHash(a, b) {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453123;
  return s - Math.floor(s);
}

class TileBuf {
  constructor(withArch) {
    this.withArch = withArch;
    this.pos = [];
    this.nor = [];
    this.idx = [];
    this.col = withArch ? [] : null;
    this.role = withArch ? [] : null;
    this.uv = withArch ? null : [];
    this.vCount = 0;
  }

  /**
   * Append a world-space quad (4 vertices, 2 triangles: 0-1-2, 0-2-3) with explicit normal.
   */
  quad(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, nx, ny, nz, linRgb, role) {
    const base = this.vCount;
    this.pos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3);
    this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
    if (this.withArch) {
      const r = linRgb[0], g = linRgb[1], b = linRgb[2];
      this.col.push(r, g, b, r, g, b, r, g, b, r, g, b);
      // The material shader rounds normalized roles back to 0..7.
      const code = Math.round(role * 255);
      this.role.push(code, code, code, code);
    } else {
      this.uv.push(x0 * 0.5, z0 * 0.5, x1 * 0.5, z1 * 0.5, x2 * 0.5, z2 * 0.5, x3 * 0.5, z3 * 0.5);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.vCount = base + 4;
  }

  /**
   * Append a world-space triangle with auto-computed outward normal (optional upward flip).
   */
  triAuto(x0, y0, z0, x1, y1, z1, x2, y2, z2, forceUp = 0) {
    const e1x = x1 - x0, e1y = y1 - y0, e1z = z1 - z0;
    const e2x = x2 - x0, e2y = y2 - y0, e2z = z2 - z0;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    if (forceUp && ny < 0) {
      nx = -nx; ny = -ny; nz = -nz;
      const base = this.vCount;
      this.pos.push(x0, y0, z0, x2, y2, z2, x1, y1, z1);
      this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      this.uv.push(x0 * 0.5, z0 * 0.5, x2 * 0.5, z2 * 0.5, x1 * 0.5, z1 * 0.5);
      this.idx.push(base, base + 1, base + 2);
      this.vCount = base + 3;
      return;
    }
    const base = this.vCount;
    this.pos.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
    this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.uv.push(x0 * 0.5, z0 * 0.5, x1 * 0.5, z1 * 0.5, x2 * 0.5, z2 * 0.5);
    this.idx.push(base, base + 1, base + 2);
    this.vCount = base + 3;
  }

  /**
   * Append an oriented box (sides + optional top, never bottom) transformed by (cx, baseY, cz, cosY, sinY).
   * Local coords: X in [lx0, lx1], Y in [ly0, ly1], Z in [lz0, lz1].
   */
  box(cx, baseY, cz, cosY, sinY, lx0, lx1, ly0, ly1, lz0, lz1, linRgb, role, includeTop = true, wallShade = 1.0) {
    // World XZ mapping matching THREE.Quaternion setFromAxisAngle((0,1,0), yaw):
    //   wx = cx + lx * cosY + lz * sinY
    //   wz = cz - lx * sinY + lz * cosY
    const ax = cx + lx0 * cosY + lz0 * sinY, az = cz - lx0 * sinY + lz0 * cosY; // (lx0, lz0)
    const bx = cx + lx1 * cosY + lz0 * sinY, bz = cz - lx1 * sinY + lz0 * cosY; // (lx1, lz0)
    const dx = cx + lx1 * cosY + lz1 * sinY, dz = cz - lx1 * sinY + lz1 * cosY; // (lx1, lz1)
    const ex = cx + lx0 * cosY + lz1 * sinY, ez = cz - lx0 * sinY + lz1 * cosY; // (lx0, lz1)

    const y0 = baseY + ly0;
    const y1 = baseY + ly1;

    const sideRgb = wallShade === 1.0
      ? linRgb
      : [linRgb[0] * wallShade, linRgb[1] * wallShade, linRgb[2] * wallShade];

    // +Z front face (e -> d -> d_top -> e_top), outward normal (sinY, 0, cosY)
    this.quad(ex, y0, ez, dx, y0, dz, dx, y1, dz, ex, y1, ez, sinY, 0, cosY, sideRgb, role);
    // -Z rear face (b -> a -> a_top -> b_top), outward normal (-sinY, 0, -cosY)
    this.quad(bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz, -sinY, 0, -cosY, sideRgb, role);
    // +X right face (d -> b -> b_top -> d_top), outward normal (cosY, 0, -sinY)
    this.quad(dx, y0, dz, bx, y0, bz, bx, y1, bz, dx, y1, dz, cosY, 0, -sinY, sideRgb, role);
    // -X left face (a -> e -> e_top -> a_top), outward normal (-cosY, 0, sinY)
    this.quad(ax, y0, az, ex, y0, ez, ex, y1, ez, ax, y1, az, -cosY, 0, sinY, sideRgb, role);

    if (includeTop) {
      // +Y top face (e -> d -> b -> a), outward normal (0, 1, 0)
      this.quad(ex, y1, ez, dx, y1, dz, bx, y1, bz, ax, y1, az, 0, 1, 0, linRgb, role);
    }
  }

  /**
   * Append a top-only oriented quad (e.g., flat roof deck).
   */
  topQuad(cx, baseY, cz, cosY, sinY, lx0, lx1, ly, lz0, lz1, linRgb = null, role = 0) {
    const ax = cx + lx0 * cosY + lz0 * sinY, az = cz - lx0 * sinY + lz0 * cosY;
    const bx = cx + lx1 * cosY + lz0 * sinY, bz = cz - lx1 * sinY + lz0 * cosY;
    const dx = cx + lx1 * cosY + lz1 * sinY, dz = cz - lx1 * sinY + lz1 * cosY;
    const ex = cx + lx0 * cosY + lz1 * sinY, ez = cz - lx0 * sinY + lz1 * cosY;
    const y = baseY + ly;
    this.quad(ex, y, ez, dx, y, dz, bx, y, bz, ax, y, az, 0, 1, 0, linRgb, role);
  }

  /**
   * Append a crisp 4-slope overhanging hip roof (6 triangles total) for tileLM or roofLM.
   */
  hipRoof(cx, baseY, cz, cosY, sinY, lx0, lx1, lz0, lz1, eaveY, ridgeH) {
    const ov = 0.42;
    const x0 = lx0 - ov, x1 = lx1 + ov;
    const z0 = lz0 - ov, z1 = lz1 + ov;
    const bw = x1 - x0, bd = z1 - z0;
    const yE = baseY + eaveY;
    const yR = yE + ridgeH;

    // 4 eave corners
    const e0x = cx + x0 * cosY + z0 * sinY, e0z = cz - x0 * sinY + z0 * cosY; // (x0, z0)
    const e1x = cx + x1 * cosY + z0 * sinY, e1z = cz - x1 * sinY + z0 * cosY; // (x1, z0)
    const e2x = cx + x1 * cosY + z1 * sinY, e2z = cz - x1 * sinY + z1 * cosY; // (x1, z1)
    const e3x = cx + x0 * cosY + z1 * sinY, e3z = cz - x0 * sinY + z1 * cosY; // (x0, z1)

    // Ridge along longer horizontal axis
    const inset = Math.min(bw, bd) * 0.44;
    let r0lx, r0lz, r1lx, r1lz;
    if (bw >= bd) {
      const midZ = (z0 + z1) * 0.5;
      r0lx = x0 + inset; r0lz = midZ;
      r1lx = x1 - inset; r1lz = midZ;
      const r0x = cx + r0lx * cosY + r0lz * sinY, r0z = cz - r0lx * sinY + r0lz * cosY;
      const r1x = cx + r1lx * cosY + r1lz * sinY, r1z = cz - r1lx * sinY + r1lz * cosY;
      // Front (+Z) trapezoid -> 2 tris
      this.triAuto(e3x, yE, e3z, e2x, yE, e2z, r1x, yR, r1z, 1);
      this.triAuto(e3x, yE, e3z, r1x, yR, r1z, r0x, yR, r0z, 1);
      // Rear (-Z) trapezoid -> 2 tris
      this.triAuto(e1x, yE, e1z, e0x, yE, e0z, r0x, yR, r0z, 1);
      this.triAuto(e1x, yE, e1z, r0x, yR, r0z, r1x, yR, r1z, 1);
      // Left (-X) & Right (+X) hip triangles -> 2 tris
      this.triAuto(e0x, yE, e0z, e3x, yE, e3z, r0x, yR, r0z, 1);
      this.triAuto(e2x, yE, e2z, e1x, yE, e1z, r1x, yR, r1z, 1);
    } else {
      const midX = (x0 + x1) * 0.5;
      r0lx = midX; r0lz = z0 + inset;
      r1lx = midX; r1lz = z1 - inset;
      const r0x = cx + r0lx * cosY + r0lz * sinY, r0z = cz - r0lx * sinY + r0lz * cosY;
      const r1x = cx + r1lx * cosY + r1lz * sinY, r1z = cz - r1lx * sinY + r1lz * cosY;
      // Right (+X) trapezoid -> 2 tris
      this.triAuto(e2x, yE, e2z, e1x, yE, e1z, r0x, yR, r0z, 1);
      this.triAuto(e2x, yE, e2z, r0x, yR, r0z, r1x, yR, r1z, 1);
      // Left (-X) trapezoid -> 2 tris
      this.triAuto(e0x, yE, e0z, e3x, yE, e3z, r1x, yR, r1z, 1);
      this.triAuto(e0x, yE, e0z, r1x, yR, r1z, r0x, yR, r0z, 1);
      // Rear (-Z) & Front (+Z) hip triangles -> 2 tris
      this.triAuto(e1x, yE, e1z, e0x, yE, e0z, r0x, yR, r0z, 1);
      this.triAuto(e3x, yE, e3z, e2x, yE, e2z, r1x, yR, r1z, 1);
    }
  }

  build() {
    if (this.vCount === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    if (this.withArch) {
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.setAttribute('aModFade', new THREE.BufferAttribute(new Uint8Array(this.vCount * 2), 2, true));
      g.setAttribute('aMatRole', new THREE.Uint8BufferAttribute(this.role, 1, true));
    } else {
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    }
    const IndexArray = this.vCount > 65535 ? Uint32Array : Uint16Array;
    g.setIndex(new THREE.BufferAttribute(new IndexArray(this.idx), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    quantizeMobileGeometry(g, { dropMeta: true });
    attachCpuDropOnUpload(g, false);
    return g;
  }
}

function resolveLotMassing(lot, spec) {
  const wScale = lot.widthScale ?? 1;
  const lotW = Math.max(2.6, (spec?.w || lot.lotW || 8) * wScale);
  const lotD = Math.max(3.6, spec?.d || lot.lotD || 12);
  const hScale = (lot.blockId || lot.zone === 'Park' || lot.brandSlot >= 0)
    ? 1.0
    : (0.97 + detHash(lot.cx * 0.31, lot.cz * 0.19) * 0.08);
  const rawH = (spec?.h || lot.h || 6.5) * hScale;

  let bx0, bx1, bz0, bz1;
  if (spec?.plan) {
    const p = spec.plan;
    const hw = Math.min(lotW * 0.49, (p.halfWidth || lotW * 0.44) * wScale);
    bx0 = -hw;
    bx1 = hw;
    bz0 = Math.max(-lotD * 0.49, p.rear ?? (-lotD * 0.44));
    const frontEdge = p.frontage ?? (lotD * 0.5);
    bz1 = Math.min(lotD * 0.48, frontEdge - Math.max(0.6, p.porch ?? 1.8));
    if (bz1 - bz0 < 2.2) { bz0 = -lotD * 0.38; bz1 = lotD * 0.28; }
  } else {
    const sideInset = lotW > 11 ? 0.85 : (lotW > 6.5 ? 0.45 : 0.25);
    const frontSetback = lotD > 14 ? 3.0 : (lotD > 9 ? 1.8 : 1.0);
    const rearSetback = lotD > 12 ? 1.1 : 0.6;
    bx0 = -lotW * 0.5 + sideInset;
    bx1 = lotW * 0.5 - sideInset;
    bz0 = -lotD * 0.5 + rearSetback;
    bz1 = lotD * 0.5 - frontSetback;
    if (bx1 - bx0 < 2.0) { bx0 = -lotW * 0.45; bx1 = lotW * 0.45; }
    if (bz1 - bz0 < 2.0) { bz0 = -lotD * 0.42; bz1 = lotD * 0.32; }
  }

  const pitched = spec?.plan
    ? (spec.plan.roof === 'hip' || spec.plan.roof === 'gable')
    : (spec?.pitched !== false && lot.zone !== 'R-apt' && lot.zone !== 'C-mid');

  const useSlateRoof = !pitched
    || (lot.metalTint != null && lot.roofTint == null)
    || spec?.zone === 'C-mid'
    || spec?.zone === 'R-apt'
    || /minimarket|indomaret|alfamart|familymart|lawson|bank|office|apartemen|klinik_puskesmas|gereja_tropis|hotel_butik/i.test(lot.assetId || '');

  const bw = bx1 - bx0, bd = bz1 - bz0;
  const ridgeH = pitched ? Math.min(2.8, Math.max(1.0, Math.min(bw, bd) * 0.24)) : 0;
  const eaveH = pitched
    ? Math.max(2.8, (spec?.plan?.roofBase ? spec.plan.roofBase * hScale : rawH - ridgeH * 0.85))
    : Math.max(3.0, rawH);

  return { lotW, lotD, bx0, bx1, bz0, bz1, eaveH, ridgeH, pitched, useSlateRoof };
}

function emitTileLots(tile, members, specs, matWin) {
  for (const lot of members) {
    const cx = lot.cx, cz = lot.cz, baseY = lot.baseY ?? 0;
    const cosY = Math.cos(lot.yaw || 0), sinY = Math.sin(lot.yaw || 0);
    const spec = specs?.[lot.assetId] || null;

    if (lot.assetId === 'lapangan_rw_jakarta') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, -8.8, 8.8, PLINTH_EMBED_Y, PLINTH_TOP_Y, -6.8, 6.8, LIN_COURT_GREEN, R_CONC, true, 0.9);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -7.1, 3.9, PLINTH_TOP_Y, PLINTH_TOP_Y + 0.08, -5.2, 4.6, LIN_COURT_BLUE, R_CONC, true, 0.95);
      tile.wall.box(cx, baseY, cz, cosY, sinY, 5.5, 8.3, PLINTH_TOP_Y, 2.7, -4.1, 1.9, LIN_PARAPET, R_CONC, true, 0.9);
      continue;
    }
    if (lot.assetId === 'rptra_jakarta') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, -8.8, 8.8, PLINTH_EMBED_Y, PLINTH_TOP_Y, -7.3, 7.3, LIN_LAWN, R_CONC, true, 0.88);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -4.1, 4.1, PLINTH_TOP_Y, 3.3, -5.1, -0.5, FALLBACK_WALLS[0], R_PLAST, false, 0.94);
      tile.tile.hipRoof(cx, baseY, cz, cosY, sinY, -4.3, 4.3, -5.3, -0.3, 3.35, 2.2);
      continue;
    }
    if (lot.assetId === 'parkir_terbuka_cbd') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, -8.8, 8.8, PLINTH_EMBED_Y, PLINTH_TOP_Y, -7.3, 7.3, LIN_ASPHALT, R_CONC, true, 0.9);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -2.5, -0.1, PLINTH_TOP_Y, 2.95, 3.9, 6.4, LIN_HOARD_BLUE, R_STEEL, true, 0.95);
      continue;
    }
    if (lot.assetId === 'proyek_konstruksi_cbd') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, -8.8, 8.8, PLINTH_EMBED_Y, PLINTH_TOP_Y, -7.1, 7.1, LIN_PLINTH, R_CONC, true, 0.88);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -8.8, 8.8, PLINTH_TOP_Y, 2.35, -7.1, 7.1, LIN_HOARD_BLUE, R_STEEL, false, 0.94);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -7.8, -3.4, PLINTH_TOP_Y, 5.55, -5.6, 1.4, FALLBACK_WALLS[0], R_STEEL, true, 0.94);
      tile.wall.box(cx, baseY, cz, cosY, sinY, 5.8, 6.6, PLINTH_TOP_Y, 9.2, -4.6, -3.8, LIN_CRANE_YELLOW, R_STEEL, true, 0.96);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -1.6, 8.4, 8.2, 8.7, -4.5, -3.9, LIN_CRANE_YELLOW, R_STEEL, true, 0.96);
      continue;
    }
    if (lot.zone === 'Park') {
      const pw = Math.max(3, (spec?.w || lot.lotW || 10) * (lot.widthScale ?? 1) - 0.2);
      const pd = Math.max(3, (spec?.d || lot.lotD || 10) - 0.2);
      tile.wall.box(cx, baseY, cz, cosY, sinY, -pw * 0.5, pw * 0.5, PLINTH_EMBED_Y, PLINTH_TOP_Y, -pd * 0.5, pd * 0.5, LIN_LAWN, R_CONC, true, 0.85);
      continue;
    }

    const m = resolveLotMassing(lot, spec);
    const wallHex = lot.wallTint || spec?.plan?.palette?.[0];
    const wallLin = wallHex
      ? hexToLin(wallHex)
      : FALLBACK_WALLS[Math.floor(detHash(cx * 0.13, cz * 0.17) * FALLBACK_WALLS.length) % FALLBACK_WALLS.length];

    // 1. Grounded lot plinth/yard pad (-0.18..+0.14 m) so every parcel sits solidly with zero floating seams
    const padHalfW = m.lotW * 0.5 - 0.08;
    const padHalfD = m.lotD * 0.5 - 0.08;
    const padLin = lot.garden ? LIN_LAWN : (lot.zone === 'C-ruko' || lot.zone === 'C-mid' ? LIN_PAVER : LIN_PLINTH);
    tile.wall.box(cx, baseY, cz, cosY, sinY, -padHalfW, padHalfW, PLINTH_EMBED_Y, PLINTH_TOP_Y, -padHalfD, padHalfD, padLin, R_CONC, true, 0.82);

    // 2. Main building massing (grounded down into plinth so zero hairline crack)
    tile.wall.box(
      cx, baseY, cz, cosY, sinY,
      m.bx0, m.bx1, PLINTH_TOP_Y - 0.04, m.eaveH, m.bz0, m.bz1,
      wallLin, R_PLAST, !m.pitched, 0.94
    );

    // 3. Architectural front awning + multi-storey emissive glass fenestration (+Z street & side facades)
    // Uses shared `matWin` (`archW`) so all 107k zoomed-out buildings reflect sky by day & glow warmly at night!
    const isComm = lot.zone === 'C-ruko' || lot.zone === 'C-mid' || lot.brandSlot >= 0;
    const bandW0 = m.bx0 + 0.16;
    const bandW1 = m.bx1 - 0.16;
    if (bandW1 > bandW0 + 0.5) {
      if (isComm) {
        const awnY0 = Math.min(m.eaveH - 0.9, 2.75);
        const awnY1 = Math.min(m.eaveH - 0.25, awnY0 + 0.55);
        if (awnY1 > awnY0 + 0.15) {
          tile.wall.box(
            cx, baseY, cz, cosY, sinY,
            bandW0, bandW1, awnY0, awnY1, m.bz1 - 0.04, m.bz1 + 0.65,
            LIN_AWNING_COMM, R_STEEL, true, 0.9
          );
        }
      }
      const gTarget = matWin ? tile.glass : tile.wall;
      const gCol = matWin ? LIN_GLASS_PANE : LIN_DARK_BAND;
      const gRole = matWin ? 0 : R_STEEL;
      const addGlassQuad = (x0, y0, z0, x1, y1, z1, nx, ny, nz) => {
        const wx0 = cx + x0 * cosY + z0 * sinY, wz0 = cz - x0 * sinY + z0 * cosY;
        const wx1 = cx + x1 * cosY + z1 * sinY, wz1 = cz - x1 * sinY + z1 * cosY;
        const wnx = nx * cosY + nz * sinY, wnz = -nx * sinY + nz * cosY;
        gTarget.quad(wx0, baseY + y0, wz0, wx1, baseY + y0, wz1, wx1, baseY + y1, wz1, wx0, baseY + y1, wz0, wnx, ny, wnz, gCol, gRole);
      };
      // Ground floor: wide bright shopfront glazing for commercial/civic, or warm front windows for houses
      const gfY0 = isComm ? 0.35 : 0.95;
      const gfY1 = Math.min(m.eaveH - 0.35, isComm ? 2.55 : 2.25);
      if (gfY1 > gfY0 + 0.35) {
        addGlassQuad(bandW0 + 0.12, gfY0, m.bz1 + 0.05, bandW1 - 0.12, gfY1, m.bz1 + 0.05, 0, 0, 1);
      }
      // Upper storeys (every ~2.95 m): crisp horizontal window bands on front + visible side flanks
      for (let fy = 3.55; fy + 0.85 < m.eaveH; fy += 2.95) {
        const wy1 = Math.min(m.eaveH - 0.30, fy + 1.35);
        if (wy1 <= fy + 0.35) break;
        addGlassQuad(bandW0 + 0.18, fy, m.bz1 + 0.05, bandW1 - 0.18, wy1, m.bz1 + 0.05, 0, 0, 1);
        if (m.bz1 - m.bz0 >= 4.2 && (m.eaveH >= 6.5 || lot.isCorner || lot.zone === 'R-apt' || lot.zone === 'C-mid' || lot.zone === 'Civic')) {
          const sz0 = m.bz0 + 0.65, sz1 = m.bz1 - 0.65;
          if (sz1 > sz0 + 1.2) {
            addGlassQuad(m.bx1 + 0.05, fy, sz1, m.bx1 + 0.05, wy1, sz0, 1, 0, 0);
            addGlassQuad(m.bx0 - 0.05, fy, sz0, m.bx0 - 0.05, wy1, sz1, -1, 0, 0);
          }
        }
      }
      // Side ground-floor window on detached houses/villas/corners so dark side alleys come alive at night
      if (m.bz1 - m.bz0 >= 4.2 && (m.lotW >= 7.5 || lot.isCorner) && gfY1 > gfY0 + 0.35) {
        const sz0 = m.bz0 + 0.9, sz1 = m.bz1 - 0.9;
        if (sz1 > sz0 + 1.0) {
          addGlassQuad(m.bx1 + 0.05, gfY0 + 0.2, sz1, m.bx1 + 0.05, gfY1, sz0, 1, 0, 0);
        }
      }
    }

    // 4. Roof geometry -> tileLM (terracotta genteng) or roofLM (slate / flat parapet deck)
    if (m.pitched) {
      const roofBuf = m.useSlateRoof ? tile.slate : tile.tile;
      roofBuf.hipRoof(cx, baseY, cz, cosY, sinY, m.bx0, m.bx1, m.bz0, m.bz1, m.eaveH - 0.08, m.ridgeH);
    } else {
      // Raised parapet collar + dark slate roof deck slightly recessed below parapet top
      const pTop = m.eaveH + 0.48;
      const pCol = lot.assetId === 'klinik_puskesmas_2lt' ? LIN_MED_TEAL : LIN_PARAPET;
      tile.wall.box(cx, baseY, cz, cosY, sinY, m.bx0, m.bx1, m.eaveH - 0.02, pTop, m.bz0, m.bz1, pCol, R_CONC, false, 0.92);
      tile.slate.topQuad(cx, baseY, cz, cosY, sinY, m.bx0 + 0.12, m.bx1 - 0.12, m.eaveH + 0.16, m.bz0 + 0.12, m.bz1 - 0.12);
    }

    // 5. Distinct isometric landmark silhouettes for Civic assets (Masjid dome + minaret, Gereja bell tower, Sekolah trim)
    if (lot.assetId === 'masjid_jami_jakarta') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, -1.4, 1.4, m.eaveH + m.ridgeH - 0.3, m.eaveH + m.ridgeH + 1.5, -2.8, 0.0, LIN_MOSQUE_DOME, R_STEEL, true, 0.95);
      tile.wall.box(cx, baseY, cz, cosY, sinY, 5.2, 7.0, PLINTH_TOP_Y, 12.6, 1.7, 3.5, wallLin, R_PLAST, true, 0.94);
    } else if (lot.assetId === 'gereja_tropis_jakarta') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, 4.4, 6.5, PLINTH_TOP_Y, 11.4, -0.2, 1.9, wallLin, R_PLAST, true, 0.94);
    } else if (lot.assetId === 'sekolah_jakarta_2lt') {
      tile.wall.box(cx, baseY, cz, cosY, sinY, m.bx0, m.bx1, 0.45, 1.35, m.bz1 - 0.06, m.bz1 + 0.08, LIN_SCHOOL_SAGE, R_PLAST, false, 0.95);
    }
  }
}

/**
 * Create BikeNYC-style 400 m merged district tile proxy for all zoned lots.
 */
export function createLotTileProxy({
  lots,
  specs = LOT_ASSET_SPECS,
  matConc,
  matWin = null,
  matTile,
  matRoof,
  castShadow = true,
  scope = null,
  detailGroup = null,
  scene = null,
  tileM = PROXY_TILE_M,
}) {
  const group = new THREE.Group();
  group.name = 'zoned-lot-tile-proxy';
  group.matrixAutoUpdate = false;
  group.updateMatrix();
  group.visible = false;

  const tiles = new Map();
  for (let i = 0; i < lots.length; i++) {
    const lot = lots[i];
    if (!lot || lot.zone === 'yard' || lot.zone === 'attachment') continue;
    const tx = Math.floor(lot.cx / tileM);
    const tz = Math.floor(lot.cz / tileM);
    const key = `${tx},${tz}`;
    let members = tiles.get(key);
    if (!members) tiles.set(key, members = []);
    members.push(lot);
  }

  const meshes = [];
  let totalTriangles = 0;

  const mountLayer = (tile, buf, mat, layerTag) => {
    const geo = buf.build();
    if (!geo) return;
    scope?.trackGeometry?.(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `zlot_proxy_${tile.key}_${layerTag}`;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData = {
      kind: 'zoned-lot',
      unit: `zlot_proxy_${layerTag}`,
      tileKey: tile.key,
      lotCount: tile.count,
      noCold: true,
    };
    group.add(mesh);
    meshes.push(mesh);
    totalTriangles += Math.floor((geo.index ? geo.index.count : geo.attributes.position.count) / 3);
  };

  // Retain only references while binning. Bound temporary JS vertex arrays
  // to one district, preserving source order within each material layer.
  const tileCount = tiles.size;
  for (const [key, members] of tiles) {
    const tile = { key, wall: new TileBuf(true), glass: new TileBuf(true), tile: new TileBuf(false), slate: new TileBuf(false), count: members.length };
    emitTileLots(tile, members, specs, matWin);
    mountLayer(tile, tile.wall, matConc, 'wall');
    if (matWin) mountLayer(tile, tile.glass, matWin, 'glass');
    mountLayer(tile, tile.tile, matTile, 'tile');
    mountLayer(tile, tile.slate, matRoof, 'slate');
  }

  tiles.clear();
  if (scene) scene.add(group);

  let active = false;
  const applyVisibility = (next) => {
    active = next;
    group.visible = active;
    if (detailGroup) detailGroup.visible = !active;
  };

  return {
    group,
    meshes,
    tileCount,
    meshCount: meshes.length,
    totalTriangles,
    get active() { return active; },
    update(ppmCss, perspective) {
      if (meshes.length === 0) return false;
      const threshold = active ? PROXY_EXIT_PPM : PROXY_ENTER_PPM;
      const next = !perspective && ppmCss > 0 && ppmCss < threshold;
      if (next === active) return false;
      applyVisibility(next);
      return true;
    },
    setActive(next) {
      const want = !!next && meshes.length > 0;
      if (want === active) return false;
      applyVisibility(want);
      return true;
    },
    dispose() {
      for (const m of meshes) m.geometry?.dispose?.();
      group.clear();
      if (group.parent) group.parent.remove(group);
      if (detailGroup) detailGroup.visible = true;
      active = false;
    },
  };
}
