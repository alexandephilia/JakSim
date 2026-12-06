import { emitCommercialParcel } from './parcel-composer.js';

/**
 * Dedicated Real-World Jakarta Brand & Commercial Architecture Kits (Layer 2 + 3 + 4 + 5).
 * Handles standalone corner lots, wide commercial frontages, inline ruko conversions,
 * and compact roadside outlets for:
 *  - Bank Branches: BCA, Bank Mandiri, BRI, BNI (75+ real OSM buildings!)
 *  - Healthcare: Apotek K-24, Kimia Farma, Klinik Pratama (44+ real OSM buildings!)
 *  - Standalone/Corner Minimarkets: Indomaret, Indomaret Point, Alfamart, Alfamidi
 *  - Automotive Workshops: AHASS Honda Service & Bengkel Ban/Oli
 *  - Services & Local Retail: Laundry Kiloan/Coin, Warung Madura 24 Jam, Foto Copy/Print
 *  - Procedural SPBU Fuel Canopy fallback (Pertamina / Shell)
 */

const COOL_WIN = [0.86, 0.94, 1.00];
const CLINIC_WIN = [0.94, 0.98, 1.00];
const WARM_WIN = [1.00, 0.84, 0.58];
const BANK_WIN = [0.68, 0.82, 0.96];
const DARK = [0.20, 0.22, 0.25];
const WHITE = [0.94, 0.94, 0.92];
const METAL_S = [0.74, 0.77, 0.81];

function putBrandCabinet(at, P, ang, uPos, zOut, yBot, sw, sh2, cabCol, brandId, bld) {
  at('box', uPos, zOut - 0.15, yBot, sw + 0.14, sh2 + 0.10, 0.20, cabCol);
  const [bx, bz] = P(uPos, zOut + 0.085);
  bld.addBrandSign(bx, yBot + (sh2 + 0.10) * 0.5, bz, ang, sw, sh2, brandId);
}

/**
 * Emit a dedicated Bank Branch (BCA / Mandiri / BRI / BNI) facade + ATM Gallery + customer parking parcel.
 */
export function emitBankBranch({ frame, at, P, ang, l, mh, y1, fl, H, brand, hs, bld }) {
  const hSpan = Math.max(3.8, y1 - mh);
  const GF = Math.min(4.6, Math.max(3.6, hSpan * (hSpan > 6.5 ? 0.45 : 0.92)));
  const mid = l * 0.5;
  const maxCan = Math.min(2.1, Math.max(0.95, frame.frontClearM - 0.65));

  // Full corporate ACP ground & upper cladding (BCA navy/white, Mandiri deep blue/gold, BRI cobalt/orange, BNI teal/orange)
  at('box', mid, 0.03, mh, l - 0.04, hSpan, 0.18, brand.c2);
  // Signature vertical architectural corporate fin framing one side + rising above roof
  const finSide = hs(701) < 0.5 ? -1 : 1;
  const finW = Math.min(2.4, l * 0.20);
  at('box', mid + finSide * (l * 0.5 - finW * 0.55), 0.06, mh, finW, hSpan + 0.95, 0.44, brand.c1);
  // Bold horizontal corporate ribbon band (Mandiri gold wave / BRI-BNI orange / BCA blue)
  at('box', mid, 0.20, mh + GF - 0.12, l + 0.10, 0.24, 0.36, brand.c3);
  at('box', mid, 0.18, mh + GF + 0.12, l + 0.14, 1.15, 0.42, brand.c1);

  // Floor-to-ceiling tinted security glass entrance bay
  const glassW = Math.max(2.6, l - finW - 1.0);
  const glassMid = mid - finSide * (finW * 0.45);
  at('winShop', glassMid, 0.20, mh + 0.12, glassW, GF - 0.34, 1, BANK_WIN);
  // Formal cantilevered entrance visor canopy with metallic soffit
  at('box', glassMid, 0.08, mh + GF - 0.26, Math.min(glassW * 0.85, 6.2), 0.18, maxCan, METAL_S);

  // Corporate illuminated fascia brand box
  const sw = Math.min(l * 0.58, 5.4), sh2 = Math.min(1.12, sw * 0.26);
  putBrandCabinet(at, P, ang, glassMid, 0.64, mh + GF + 0.14, sw, sh2, brand.c1, brand.id, bld);

  // Upper floor ribbon windows (if multi-story branch)
  const nF = Math.max(0, Math.floor((y1 - (mh + GF + 1.25)) / fl));
  for (let f = 0; f < nF; f++) {
    const yb = mh + GF + 1.35 + f * fl;
    at('win', glassMid, 0.24, yb + 0.35, glassW * 0.88, Math.min(fl * 0.58, 1.85), 1, DARK);
  }

  // Layer 4 + 5 + 6 Parcel: Concrete forecourt + protruding Galeri ATM booth + stainless bollards + customer parking + monolith totem!
  emitCommercialParcel(frame, {
    hs,
    brandCol: brand.c1,
    accentCol: brand.c3,
    surfaceTile: 1, // brushed concrete/granite bank forecourt
    doorU: glassMid,
    wantPylon: true,
    wantAtm: true,
    wantBollards: true,
    wantGuardBooth: frame.frontClearM >= 4.6 && l >= 10.0,
    wantCones: true,
    maxDepth: 9.5,
  }, bld);
}

/**
 * Emit dedicated Apotek K-24 / Kimia Farma / Klinik Pratama architecture + 3D glowing pharmacy cross + 24-Jam pylon!
 */
export function emitPharmacyOrClinic({ frame, at, P, ang, l, mh, y1, fl, brand, hs, bld }) {
  const hSpan = Math.max(3.6, y1 - mh);
  const GF = Math.min(4.2, Math.max(3.3, hSpan * (hSpan > 6.2 ? 0.46 : 0.90)));
  const mid = l * 0.5;
  const maxCan = Math.min(1.85, Math.max(0.95, frame.frontClearM - 0.62));

  // Crisp clinical white shell + emerald/yellow (K-24) or cobalt/orange (Kimia Farma) header trim
  at('box', mid, 0.03, mh, l - 0.04, hSpan, 0.16, WHITE);
  at('winShop', mid, 0.18, mh + 0.16, l * 0.86, GF - 0.42, 1, CLINIC_WIN);
  // Hygienic flat aluminum rain visor + green/brand accent fascia
  at('box', mid, 0.06, mh + GF - 0.22, l - 0.06, 0.16, maxCan, WHITE);
  at('box', mid, 0.06, mh + GF - 0.06, l + 0.04, 0.22, maxCan + 0.06, brand.c1);
  // Backlit fascia sign
  const sw = Math.min(l * 0.72, 4.8), sh2 = Math.min(1.02, sw * 0.28);
  putBrandCabinet(at, P, ang, mid, 0.34, mh + GF + 0.18, sw, sh2, WHITE, brand.id, bld);

  // Iconic projecting 3D glowing pharmacy cross sign mounted perpendicular to flank pier!
  const crossU = l > 5.0 ? l - 0.42 : 0.42;
  at('pharmCross', crossU, 0.18, mh + GF - 0.15, 1, 1, 1, brand.c1);

  const nF = Math.max(0, Math.floor((y1 - (mh + GF + 1.1)) / fl));
  for (let f = 0; f < nF; f++) {
    const yb = mh + GF + 1.2 + f * fl;
    at('win', mid, 0.22, yb + 0.45, l * 0.74, fl * 0.52, 1, DARK);
    if (hs(730 + f) < 0.6) at('ac', mid + l * 0.34, 0.20, yb + 0.35, 1, 1, 1, WHITE);
  }

  emitCommercialParcel(frame, {
    hs,
    brandCol: brand.c1,
    accentCol: brand.c3,
    surfaceTile: 0, // conblock pharmacy forecourt
    doorU: mid,
    wantPylon: true,
    wantAtm: false,
    wantBollards: true,
    wantCones: true,
    maxDepth: 7.5,
  }, bld);
}

/**
 * Emit a Standalone / Corner-Lot Minimarket (Indomaret / Indomaret Point / Alfamart / Alfamidi)
 * with wrap-around corner fascia, full forecourt paving, car + moto parking, ATM booth, pylon, and UMKM flank!
 */
export function emitStandaloneMinimarket({ frame, at, P, ang, l, mh, y1, fl, brand, hs, bld }) {
  const hSpan = Math.max(3.8, y1 - mh);
  const GF = Math.min(4.3, Math.max(3.4, hSpan * (hSpan > 6.5 ? 0.48 : 0.90)));
  const mid = l * 0.5;
  const maxCan = Math.min(2.15, Math.max(1.1, frame.frontClearM - 0.65));
  const isAlfa = brand.kit === 'alfamart';
  const isPoint = brand.kit === 'indomaret_pt';

  // Full retail frontage glazing (cool 5500K minimarket interior) + tiled entrance step
  at('box', mid, 0.02, mh, l - 0.04, 0.18, 0.58, [0.84, 0.83, 0.80]);
  at('winShop', mid, 0.05, mh + 0.18, l * 0.88, GF - 0.46, 1, COOL_WIN);

  if (isAlfa) {
    // Alfamart/Alfamidi: continuous red fabric awning beneath full-width segmented red/yellow/blue ACP fascia!
    at('awn', mid, 0.04, mh + GF - 0.22, l - 0.06, 1.05, Math.min(1.55, maxCan), brand.c1);
    at('box', mid, 0.04, mh + GF - 0.08, l + 0.12, 1.25, 0.34, brand.c1);
    at('box', mid, 0.06, mh + GF - 0.16, l + 0.14, 0.16, 0.38, brand.c2);
    putBrandCabinet(at, P, ang, mid, 0.42, mh + GF + 0.04, Math.min(l * 0.64, 5.4), 1.08, brand.c1, brand.id, bld);
  } else {
    // Indomaret / Indomaret Point: deep translucent/white arcade canopy + tri-stripe ACP fascia + gooseneck lamps!
    at('box', mid, 0.04, mh + GF - 0.20, l - 0.04, 0.18, maxCan, isPoint ? WHITE : [0.88, 0.90, 0.92]);
    const nCol = Math.max(2, Math.min(5, Math.round(l / 4.2) + 1));
    for (let ci = 0; ci < nCol; ci++) {
      const cu = 0.25 + (l - 0.5) * (ci / Math.max(1, nCol - 1));
      at('col', cu, maxCan - 0.18, mh, 0.16, GF - 0.22, 0.16, isPoint ? WHITE : METAL_S);
    }
    // Full-width tri-stripe architectural fascia band
    at('box', mid, 0.04, mh + GF + 0.68, l + 0.12, 0.36, 0.34, brand.c3); // red top stripe
    at('box', mid, 0.04, mh + GF + 0.34, l + 0.12, 0.34, 0.34, brand.c1); // blue mid stripe
    at('box', mid, 0.04, mh + GF + 0.00, l + 0.12, 0.34, 0.34, brand.c2); // yellow bottom stripe
    putBrandCabinet(at, P, ang, mid, 0.42, mh + GF + 0.02, Math.min(l * 0.58, 5.0), 1.02, brand.c1, brand.id, bld);
    at('floodArm', mid, 0.34, mh + GF + 1.08, Math.min(l * 0.78, 5.8), 1, 1, WHITE);
  }

  // Wrap-around secondary corner fascia on true corner lots (`standalone_corner`)!
  if (frame.isCorner && frame.sec && frame.sec.l >= 4.0) {
    const s = frame.sec;
    const sMid = s.l * 0.5;
    const [sx, sz] = s.P(sMid, 0.20);
    bld.addPrim('box', sx, mh + GF + 0.02, sz, s.ang, s.l + 0.10, 1.04, 0.26, brand.c1);
    const [sbx, sbz] = s.P(sMid, 0.48);
    bld.addBrandSign(sbx, mh + GF + 0.54, sbz, s.ang, Math.min(s.l * 0.55, 4.4), 0.94, brand.id);
  }

  // Upper floor (if 2F renovated house/shophouse conversion)
  const nF = Math.max(0, Math.floor((y1 - (mh + GF + 1.15)) / fl));
  for (let f = 0; f < nF; f++) {
    const yb = mh + GF + 1.2 + f * fl;
    at('win', mid, 0.22, yb + 0.45, l * 0.72, fl * 0.50, 1, DARK);
    at('ac', mid + l * 0.32, 0.20, yb + 0.35, 1, 1, 1, WHITE);
  }

  // Full Layer 4 + 5 + 6 Minimarket Forecourt: conblock paving, curb cut, painted car + moto bays, ATM booth, pylon, Aqua/LPG, UMKM cart!
  emitCommercialParcel(frame, {
    hs,
    brandCol: brand.c1,
    accentCol: brand.c2,
    surfaceTile: 0,
    doorU: mid,
    wantPylon: true,
    wantAtm: l >= 7.5 && frame.frontClearM >= 2.8,
    wantBollards: false,
    wantAquaLpg: true,
    wantCrates: true,
    wantCones: true,
    maxDepth: 9.2,
  }, bld);

  // Indomaret Point outdoor bistro OR Indomaret UMKM gerobak placed cleanly on opposite flank from ATM booth!
  if (frame.frontClearM >= 3.2 && l >= 6.5) {
    const atmOnRight = hs(301) < 0.55;
    const exU = atmOnRight ? Math.max(1.35, l * 0.18) : Math.min(l - 1.35, l * 0.82);
    const [ex, ez] = P(exU, Math.min(1.55, frame.frontClearM - 1.25));
    if (isPoint) bld.addPrim('bistro', ex, mh, ez, ang, 0.96, 0.96, 0.96, [0.22, 0.24, 0.26]);
    else if (hs(745) < 0.65) bld.addPrim('cart', ex, mh, ez, ang, 0.92, 0.92, 0.92, [0.92, 0.38, 0.12]);
  }
}

/**
 * Emit dedicated Standalone / Wide Bengkel Motor (AHASS) & Bengkel Ban with open service bays,
 * deep spandek truss canopy, tire rack + compressor, and oil-stained concrete apron!
 */
export function emitStandaloneBengkel({ frame, at, P, ang, l, mh, y1, brand, hs, bld }) {
  const hSpan = Math.max(3.6, y1 - mh);
  const GF = Math.min(4.2, hSpan);
  const mid = l * 0.5;
  const canD = Math.min(2.35, Math.max(1.25, frame.frontClearM - 0.7));

  // Open multi-bay dark workshop interior + half-raised corrugated rolling doors!
  at('box', mid, 0.03, mh, l - 0.16, GF * 0.62, 0.08, [0.10, 0.11, 0.13]);
  at('roll', mid, 0.06, mh + GF * 0.56, l - 0.12, GF * 0.38, 1, [0.38, 0.44, 0.50]);
  // Deep projecting spandek steel canopy + corporate fascia header
  at('awn', mid, 0.04, mh + GF + 0.06, l + 0.04, 1.0, canD, [0.46, 0.50, 0.54]);
  at('box', mid, 0.04, mh + GF + 0.12, l + 0.10, 1.02, 0.28, brand.c1);
  putBrandCabinet(at, P, ang, mid, 0.36, mh + GF + 0.16, Math.min(l * 0.66, 5.2), 0.94, brand.c1, brand.id, bld);

  // Full concrete oil-weathered forecourt + tire/oil/compressor rack + queued scooters + A-frame!
  emitCommercialParcel(frame, {
    hs,
    brandCol: brand.c1,
    accentCol: brand.c2,
    surfaceTile: 1, // concrete + oil weathering
    doorU: mid,
    wantPylon: frame.frontClearM >= 3.4,
    wantBollards: false,
    wantTires: true,
    wantCones: true,
    maxDepth: 7.8,
  }, bld);
  if (frame.frontClearM >= 2.2) {
    const [ax, az] = P(Math.min(l - 0.75, mid + l * 0.34), Math.min(1.55, frame.frontClearM - 0.7));
    bld.addPrim('aframe', ax, mh, az, ang + 0.18, 1, 1, 1, brand.c2);
  }
}

/**
 * Emit Procedural SPBU Fuel Canopy accents (for OSM fuel canopies outside bespoke spbu-pertamina-sim.js).
 */
export function emitSpbuCanopyExtras({ B, bld }) {
  const n = B.r.n || '';
  if (!/spbu|pertamina|shell|bp\b|vivo/i.test(n)) return false;
  const isShell = /shell/i.test(n);
  const ring = B.ring;
  if (!ring || ring.length < 4) return false;
  const c1 = isShell ? [0.96, 0.80, 0.10] : [0.84, 0.14, 0.16];
  const c2 = isShell ? [0.86, 0.14, 0.14] : [0.08, 0.38, 0.74];
  const mh = B.mh || 4.0;
  const yTop = B.r.h || (mh + 0.9);
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k], b = ring[(k + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 3.0) continue;
    const ang = Math.atan2(dz / l, -dx / l);
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    bld.addPrim('box', mx, mh, mz, ang, l + 0.18, (yTop - mh) * 0.65, 0.24, c1);
    bld.addPrim('box', mx, mh + (yTop - mh) * 0.65, mz, ang, l + 0.20, (yTop - mh) * 0.35, 0.26, c2);
  }
  // Twin fuel dispenser pump boxes under canopy center
  const cx = B.c[0], cz = B.c[1];
  for (const ox of [-2.4, 2.4]) {
    bld.addPrim('fuelPumpIsland', cx + ox, 0, cz, 0, 1, 1, 1, c1);
  }
  return true;
}

/**
 * Emit Automotive Dealership & Service Center (Plaza Toyota Kyai Tapa No. 263: Sales, Service, Parts).
 * Two-part architectural grammar: tall double-height showroom glass bay + corporate red-silver crown
 * + cylindrical entrance columns + service reception side bay + guard booth + customer forecourt!
 */
export function emitAutomotiveShowroom({ frame, at, P, ang, l, mh, y1, brand, hs, bld }) {
  const hSpan = Math.max(5.5, y1 - mh);
  const mid = l * 0.5;
  const maxCan = Math.min(2.6, Math.max(1.2, frame.frontClearM - 0.75));
  const SILVER = [0.80, 0.82, 0.85];
  const RED_T = brand?.c1 || [0.82, 0.08, 0.12];

  // Double-height metallic silver/charcoal showroom shell + floor-to-ceiling tinted showroom glass
  at('box', mid, 0.03, mh, l - 0.04, hSpan, 0.24, SILVER);
  at('winShop', mid, 0.22, mh + 0.14, l * 0.88, Math.min(5.4, hSpan - 2.0), 1, [0.76, 0.86, 0.96]);
  // Signature crisp silver-white parapet crown + Toyota crimson fascia stripe
  at('box', mid, 0.06, y1 - 1.55, l + 0.24, 1.65, 0.56, WHITE);
  at('box', mid, 0.12, y1 - 1.85, l + 0.30, 0.34, 0.62, RED_T);
  // Twin cylindrical showroom portico columns + sleek cantilevered entrance canopy
  const canY = mh + Math.min(4.4, hSpan - 2.4);
  at('box', mid, 0.08, canY, l * 0.78, 0.26, maxCan, SILVER);
  for (const sd of [-0.34, 0.34]) {
    at('col', mid + sd * l, maxCan - 0.24, mh, 0.36, canY - mh, 0.36, WHITE);
  }
  // Corporate showroom signbox (`PLAZA TOYOTA · SALES SERVICE PARTS`)
  const sw = Math.min(l * 0.72, 6.2), sh2 = Math.min(1.28, sw * 0.24);
  putBrandCabinet(at, P, ang, mid, 0.68, y1 - 1.42, sw, sh2, WHITE, brand.id, bld);

  // Full brushed-concrete automotive forecourt + guard booth + pylon + bollards + customer vehicles
  emitCommercialParcel(frame, {
    hs,
    brandCol: RED_T,
    accentCol: WHITE,
    surfaceTile: 1,
    doorU: mid,
    wantPylon: true,
    wantAtm: false,
    wantBollards: true,
    wantGuardBooth: true,
    wantCones: true,
    maxDepth: 9.8,
  }, bld);
}

/**
 * Emit Shell Select / deli2go standalone convenience store pavilion behind SPBU Shell Kyai Tapa-1 (`w1319706059`).
 */
export function emitShellSelectStore({ frame, at, P, ang, l, mh, y1, brand, hs, bld }) {
  const hSpan = Math.max(3.6, Math.min(5.2, y1 - mh));
  const mid = l * 0.5;
  const maxCan = Math.min(1.85, Math.max(0.95, frame.frontClearM - 0.55));
  const SH_YEL = [0.98, 0.80, 0.08];
  const SH_RED = [0.86, 0.11, 0.13];

  at('box', mid, 0.03, mh, l - 0.04, hSpan, 0.18, WHITE);
  at('winShop', mid, 0.18, mh + 0.14, l * 0.86, hSpan - 1.25, 1, COOL_WIN);
  // Iconic Shell RVI yellow fascia with crisp red lower accent trim + overhanging canopy
  at('box', mid, 0.05, mh + hSpan - 1.05, l + 0.18, 0.20, maxCan, WHITE);
  at('box', mid, 0.06, mh + hSpan - 0.88, l + 0.22, 0.24, maxCan + 0.06, SH_RED);
  at('box', mid, 0.06, mh + hSpan - 0.64, l + 0.22, 0.86, maxCan + 0.06, SH_YEL);
  putBrandCabinet(at, P, ang, mid, maxCan + 0.14, mh + hSpan - 0.62, Math.min(l * 0.64, 4.6), 0.92, SH_YEL, brand.id, bld);

  emitCommercialParcel(frame, {
    hs,
    brandCol: SH_YEL,
    accentCol: SH_RED,
    surfaceTile: 1,
    doorU: mid,
    wantPylon: false, // SPBU canopy already carries main price totem
    wantAtm: l >= 7.5,
    wantBollards: true,
    wantCones: false,
    maxDepth: 5.5,
  }, bld);
}
