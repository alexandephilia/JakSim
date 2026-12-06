import { emitApartmentParcel } from './parcel-composer.js';

/**
 * Photo-verified Jakarta Pusat Apartment, Mixed-Use Tower & Rusunami Kits.
 * Grounded directly in 5 real Jakarta Pusat apartment photographs:
 *  - casa_glass    : Casa Domaine Sudirman/Karet (full reflective curtain wall, silver corner edge blades, dark vertical reveal slot, beveled slanted crown)
 *  - menteng_slab  : Menteng Park Cikini (striped 5F concrete parking podium, turquoise podium-edge pool, crisp white slab tower, open box-frame sky-lounge crown)
 *  - thamrin_court : Thamrin Residence (off-white stepped recessed loggias, horizontal sun-shading fins, tropical palm/fountain drop-off + Merah-Putih flagpole)
 *  - cosmo_mixed   : Cosmo Terrace Thamrin City & Green Central City (ground retail arcade + GOLD'S GYM podium sign + cantilevered steel trellis + bold teal/espresso core + slanted/trellis crown)
 *  - trop_bio      : Tropical Biophilic Green Condo (zig-zag balconies, teak WPC fins, hanging sky-garden belts every 3 floors)
 *  - medit         : Podomoro Mediterania Classic (ivory pilasters, horizontal cornices every 5 floors, bronze balconies)
 *  - urban_mid     : Mid-Rise / Rusunami & Co-Living (architectural color accent columns, recessed drying louvers, AC clusters)
 */

export function resolveAptFamily(r, H, hs) {
  const n = r.n || '';
  if (/rusun|rumah susun|flat\b/i.test(n)) return 'rusunami';
  if (/mediterania|podomoro/i.test(n)) return 'medit';
  const base = r.aptArch || '';
  const h = hs(191);
  if (H >= 28) {
    if (h < 0.26) return 'casa_glass';
    if (h < 0.50) return 'menteng_slab';
    if (h < 0.72) return 'cosmo_mixed';
    if (h < 0.86) return 'thamrin_court';
    return base === 'trop_bio' ? 'trop_bio' : 'medit';
  }
  if (H >= 18) {
    if (r.zone === 'kampung' || r.zone === 'ruko') return h < 0.55 ? 'rusunami' : 'urban_mid';
    if (h < 0.24) return 'menteng_slab';
    if (h < 0.46) return 'cosmo_mixed';
    if (h < 0.64) return 'thamrin_court';
    if (h < 0.78) return 'trop_bio';
    if (h < 0.90) return 'rusunami';
    return 'urban_mid';
  }
  return h < 0.36 ? 'rusunami' : h < 0.62 ? 'cosmo_mixed' : h < 0.84 ? 'thamrin_court' : 'urban_mid';
}

/**
 * Emit per-edge apartment facade + podium retail/parking articulation.
 */
export function emitApartmentFacade(p) {
  const {
    r, H, fl, y0, y1, mh, l, ground, front, isPodiumTier,
    cells, rows, cw, wh, bounds, floorsY, frames,
    at, P, ang, hs, conc, DARK, WHITE, rClrR, BRAND_SIGNS,
  } = p;

  const fam = resolveAptFamily(r, H, hs);
  const CHAMP = [0.78, 0.70, 0.54], TEAK = [0.46, 0.30, 0.18], CHARC = [0.22, 0.24, 0.28];
  const SILVER = [0.74, 0.77, 0.81], TRAV = [0.85, 0.80, 0.72], LEAF = [0.20, 0.46, 0.20];
  const IVORY = [0.86, 0.81, 0.72], BRONZ = [0.36, 0.28, 0.22];
  const TEAL_CORE = [0.14, 0.44, 0.48], ESPRESSO = [0.34, 0.24, 0.22];
  const COOL_WIN = [0.86, 0.94, 1.00], WARM_WIN = [1.00, 0.82, 0.56];

  const putPodiumSign = (uPos, zOut, yBot, sw, sh2, cabCol, brandId) => {
    at('box', uPos, zOut - 0.15, yBot, sw + 0.16, sh2 + 0.10, 0.20, cabCol);
    if (BRAND_SIGNS.length < 24000) {
      const [bx, bz] = P(uPos, zOut + 0.085);
      BRAND_SIGNS.push([bx, yBot + (sh2 + 0.10) * 0.5, bz, ang, sw, sh2, brandId]);
    }
  };

  /* ------------------------------------------------------------------------
     A) PODIUM TIER SPECIALIZATION (Menteng Park / Cosmo Terrace / Thamrin!)
        When this facade ring is a distinct multi-story podium (or lower 14m of a tall tower):
        - Ground-floor retail arcade with lit storefronts (Indomaret / Fore / Kopi Kenangan!)
        - Striped horizontal concrete parking deck louvers
        - Cantilevered steel trellis overhang + giant GOLD'S GYM mall tenant sign!
     ------------------------------------------------------------------------ */
  if (isPodiumTier && (fam === 'menteng_slab' || fam === 'cosmo_mixed' || fam === 'thamrin_court' || fam === 'casa_glass')) {
    const podH = y1 - y0;
    // 1) Active ground-floor retail arcade along street-facing side (STRICT mh < 0.5 ground check!)
    if (ground && mh < 0.5 && front && l >= 11) {
      const nBay = Math.min(4, Math.max(2, Math.floor(l / 7.2)));
      const bw = l / nBay;
      const arcH = Math.min(4.4, Math.max(3.2, podH - 0.2));
      for (let i = 0; i <= nBay; i++) {
        at('col', i * bw, 0.55, mh, 0.42, arcH, 0.42, fam === 'cosmo_mixed' ? [0.76, 0.77, 0.78] : WHITE);
      }
      for (let i = 0; i < nBay; i++) {
        const bu = (i + 0.5) * bw;
        at('winShop', bu, 0.06, mh + 0.15, bw * 0.84, Math.max(2.6, arcH - 0.55), 1, i % 2 === 0 ? COOL_WIN : WARM_WIN);
        if (i === 0 && hs(221) < 0.78) {
          // Ground-floor podium Indomaret / Kopi Kenangan / Fore anchor tenant!
          const bId = hs(222) < 0.45 ? 0 : hs(222) < 0.75 ? 4 : 6;
          const bCab = bId === 0 ? [0.06, 0.34, 0.72] : bId === 4 ? [0.43, 0.30, 0.25] : WHITE;
          putPodiumSign(bu, 0.42, mh + Math.min(3.75, arcH - 0.55), Math.min(3.6, bw * 0.68), 0.88, bCab, bId);
        }
      }
    }
    // 2) Striped horizontal concrete parking deck bands (handles both single podium & split parkPod tier!)
    const stripeStart = ground ? mh + 4.8 : y0 + 0.25;
    if (y1 - stripeStart >= 2.4) {
      for (let yp = stripeStart; yp < y1 - 0.5; yp += 2.65) {
        at('box', l / 2, 0.04, yp, l + 0.32, 0.92, 0.46, fam === 'menteng_slab' ? [0.86, 0.86, 0.84] : [0.80, 0.78, 0.74]);
        at('box', l / 2, 0.06, yp + 0.96, l + 0.16, 1.35, 0.20, [0.16, 0.18, 0.21]);
      }
      // 3) Cosmo Terrace signature: giant GOLD'S GYM commercial tenant sign + cantilevered steel parking trellis!
      if (fam === 'cosmo_mixed' && front && l >= 14 && (y1 - mh) >= 9.0) {
        putPodiumSign(l * 0.62, 0.54, y1 - 3.6, Math.min(6.4, l * 0.34), 1.45, [0.20, 0.21, 0.24], 19);
      }
      if (l >= 10) {
        const nTr = Math.max(1, Math.min(3, Math.floor(l / 12)));
        const tw = (l * 0.88) / nTr;
        for (let ti = 0; ti < nTr; ti++) {
          at('trellis', l * 0.06 + (ti + 0.5) * tw, 0.12, y1 - 0.26, tw * 0.92, 0.28, 1.75, fam === 'menteng_slab' ? WHITE : CHARC);
        }
        // Podium green turf / planter rim strip on top of podium (Menteng Park photo!)
        at('box', l / 2, 0.04, y1 + 0.02, l * 0.94, 0.42, 0.55, LEAF);
      }
    }
    return fam;
  }

  /* ------------------------------------------------------------------------
     B) TOWER FACADE FAMILIES (7 DISTINCT JAKARTA ARCHITECTURAL LANGUAGES!)
     ------------------------------------------------------------------------ */
  if (fam === 'casa_glass') {
    /* CASA DOMAINE SUDIRMAN/KARET PHOTO:
       Sleek reflective sky-blue curtain wall, metallic silver corner edge blades,
       ONE recessed dark vertical reveal groove slicing up the shaft, fine metallic spandrels,
       ZERO clunky concrete balconies! */
    const hSpan = Math.max(1.0, y1 - y0);
    // Flanking metallic silver-gray vertical corner edge blades
    at('box', 0.45, 0.04, y0, 0.95, hSpan, 0.56, SILVER);
    at('box', l - 0.45, 0.04, y0, 0.95, hSpan, 0.56, SILVER);
    // Deep recessed dark vertical reveal groove off-center (signature Casa Domaine vertical slot!)
    if (l >= 12) {
      const slotU = l * (hs(193) < 0.5 ? 0.28 : 0.72);
      at('box', slotU, 0.05, y0, 0.62, hSpan, 0.38, [0.10, 0.14, 0.19]);
    }
    // Ultra-thin aluminum curtain wall mullions & every-4th-floor metallic spandrel accent
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.14, Math.max(0.5, hSpan - 0.6), 0.26, SILVER);
    for (const y of floorsY()) {
      if (y > y1 - 1.2) continue;
      const majorBand = Math.round((y - y0) / fl) % 5 === 0;
      at('box', l / 2, 0.04, y - 0.10, l + 0.14, majorBand ? 0.36 : 0.14, majorBand ? 0.44 : 0.22, majorBand ? SILVER : DARK);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.32, 0.95, 0.54, SILVER);
  } else if (fam === 'menteng_slab') {
    /* MENTENG PARK CIKINI PHOTO:
       Crisp white structural perimeter frame + dense white-and-glass unit grid +
       dark vertical spine fin splitting the slab + open white box-frame sky-lounge crown! */
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold crisp white vertical perimeter piers framing the slab
    at('box', 0.55, 0.04, y0, 1.15, hSpan, 0.66, WHITE);
    at('box', l - 0.55, 0.04, y0, 1.15, hSpan, 0.66, WHITE);
    // Dark vertical accent core spine (left tower of Menteng Park!)
    if (l >= 14) {
      at('box', l * 0.5, 0.04, y0, 1.35, hSpan - 0.4, 0.68, CHARC);
    }
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.28, Math.max(0.5, hSpan - 1.2), 0.44, WHITE);
    for (const y of floorsY()) {
      if (y > y1 - 1.2) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.26, 0.22, 0.52, WHITE);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if ((ci % 2 === 0) && Math.abs(u - l * 0.5) > 1.2) {
        at('balc', u, 0.04, yc - wh / 2 - 0.26, cw * 0.92, 0.94, 0.88, [0.84, 0.87, 0.88]);
      }
    }
    // Open white concrete sky-lounge box-frame crown along upper edge (Menteng Park right tower!)
    const crownH = Math.min(3.6, Math.max(2.2, fl * 0.95));
    const nPier = Math.max(3, Math.min(7, Math.round(l / 4.8)));
    for (let pi = 0; pi < nPier; pi++) {
      const pu = 0.55 + (l - 1.1) * (pi / Math.max(1, nPier - 1));
      at('box', pu, 0.04, y1, 0.52, crownH, 0.58, WHITE);
    }
    at('box', l / 2, 0.04, y1 + crownH - 0.48, l + 0.44, 0.52, 0.72, WHITE);
  } else if (fam === 'thamrin_court') {
    /* THAMRIN RESIDENCE PHOTO:
       Off-white stepped facade bays with deep shadow recessed loggias, alternating
       horizontal white sun-shading ribs, green-tinted utility windows, and lively AC ledges! */
    const hSpan = Math.max(1.0, y1 - y0);
    const colH = Math.max(0.5, hSpan - 1.25);
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.52, colH, 0.64, [0.90, 0.90, 0.87]);
    for (const y of floorsY()) {
      if (y > y1 - 1.35) continue;
      const rib = Math.round((y - y0) / fl) % 2 === 0;
      at('box', l / 2, 0.04, y - 0.14, l + (rib ? 0.44 : 0.22), rib ? 0.30 : 0.20, rib ? 0.88 : 0.42, [0.90, 0.90, 0.87]);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if (ci % 3 !== 1) {
        // Recessed balcony bay with dark rail + occasional potted greenery
        at('balc', u, 0.04, yc - wh / 2 - 0.28, cw * 0.92, 0.96, 1.05, [0.76, 0.78, 0.76]);
        if (hs(ci * 7.3 + j * 1.9) < 0.18) at('box', u - cw * 0.25, 0.72, yc - wh / 2 - 0.04, cw * 0.36, 0.34, 0.28, LEAF);
      } else if (fam === 'rusunami') {
    /* JAKARTA RUSUNAMI / RUSUNAWA (Petamburan / Benhil / Tanah Abang):
       Open horizontal concrete gallery corridors + bold color-blocked vertical stair/service spine +
       drying balcony niches with hanging laundry + dense wall AC units + simple utilitarian parapet! */
    const RUSUN_SPINE = [[0.78, 0.36, 0.22], [0.16, 0.46, 0.62], [0.22, 0.54, 0.36], [0.84, 0.60, 0.16]];
    const spineC = RUSUN_SPINE[Math.floor(hs(92) * RUSUN_SPINE.length)];
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold painted vertical stair core spine
    if (l >= 9) {
      const spU = l * (hs(93) < 0.5 ? 0.16 : 0.84);
      at('box', spU, 0.05, y0, Math.min(3.2, l * 0.20), hSpan + 0.8, 0.54, spineC);
      at('grille', spU, 0.60, y0 + 1.2, Math.min(2.2, l * 0.14), Math.max(1.0, hSpan - 2.2), 1, WHITE);
    }
    // Continuous concrete gallery slabs & utilitarian parapets every floor
    for (const y of floorsY()) {
      if (y > y1 - 1.1) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.24, 0.22, 0.76, conc);
      at('box', l / 2, 0.72, y + 0.12, l + 0.20, 0.84, 0.10, spineC);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      const q = hs(ci * 5.1 + j * 2.7);
      if (q < 0.36) at('cloth', u, 0.52, yc - wh * 0.45, Math.min(cw * 0.72, 2.2), 0.9, 1, [1, 1, 1]);
      if (q > 0.62) at('ac', u + cw * 0.28, 0.04, yc - wh * 0.42, 1, 1, 1, WHITE);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.36, 0.95, 0.56, spineC);
  } else {
        // Narrow utility/stair bay with green-tinted window frame & AC louver pocket
        at('grille', u, 0.16, yc - wh / 2 - 0.10, cw * 0.48, wh * 0.68, 1, [0.28, 0.44, 0.38]);
        if (hs(ci * 3.7 + j) < 0.32) at('ac', u + cw * 0.24, 0.04, yc - wh / 2 - 0.14, 1, 1, 1, WHITE);
      }
    }
    at('box', l / 2, 0.04, y1 - 1.15, l + 0.54, 1.15, 0.76, [0.90, 0.90, 0.87]);
    at('corn', l / 2, 0.48, y1 - 0.02, l + 0.62, 0.75, 0.75, WHITE);
  } else if (fam === 'cosmo_mixed') {
    /* COSMO TERRACE THAMRIN CITY & GREEN CENTRAL CITY PHOTO:
       Bold vertical color-blocked elevator core spine (deep teal or espresso brown!),
       deep recessed loggia grid, corner cylindrical/projecting bay, cantilevered
       rooftop steel trellis crown! */
    const hSpan = Math.max(1.0, y1 - y0);
    const coreCol = hs(196) < 0.52 ? TEAL_CORE : ESPRESSO;
    // Bold vertical colored elevator/stair core rising slightly above main parapet!
    if (l >= 10) {
      const coreU = l * (hs(197) < 0.5 ? 0.22 : 0.78);
      at('box', coreU, 0.05, y0, Math.min(3.8, l * 0.24), hSpan + 1.45, 0.76, coreCol);
    }
    // Semi-cylindrical corner bay tower accent (Green Central City photo!)
    if (l >= 12 && H >= 32) {
      at('col', l - 0.85, 0.28, y0, 1.65, hSpan - 0.6, 1.65, WHITE);
    }
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.42, Math.max(0.5, hSpan - 1.1), 0.52, [0.85, 0.82, 0.77]);
    for (const y of floorsY()) {
      if (y > y1 - 1.2) continue;
      at('box', l / 2, 0.04, y - 0.12, l + 0.24, 0.24, 0.44, [0.85, 0.82, 0.77]);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if (ci % 2 === 0) {
        at('balc', u, 0.04, yc - wh / 2 - 0.28, cw * 0.90, 0.94, 0.98, CHARC);
      } else if (fam === 'rusunami') {
    /* JAKARTA RUSUNAMI / RUSUNAWA (Petamburan / Benhil / Tanah Abang):
       Open horizontal concrete gallery corridors + bold color-blocked vertical stair/service spine +
       drying balcony niches with hanging laundry + dense wall AC units + simple utilitarian parapet! */
    const RUSUN_SPINE = [[0.78, 0.36, 0.22], [0.16, 0.46, 0.62], [0.22, 0.54, 0.36], [0.84, 0.60, 0.16]];
    const spineC = RUSUN_SPINE[Math.floor(hs(92) * RUSUN_SPINE.length)];
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold painted vertical stair core spine
    if (l >= 9) {
      const spU = l * (hs(93) < 0.5 ? 0.16 : 0.84);
      at('box', spU, 0.05, y0, Math.min(3.2, l * 0.20), hSpan + 0.8, 0.54, spineC);
      at('grille', spU, 0.60, y0 + 1.2, Math.min(2.2, l * 0.14), Math.max(1.0, hSpan - 2.2), 1, WHITE);
    }
    // Continuous concrete gallery slabs & utilitarian parapets every floor
    for (const y of floorsY()) {
      if (y > y1 - 1.1) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.24, 0.22, 0.76, conc);
      at('box', l / 2, 0.72, y + 0.12, l + 0.20, 0.84, 0.10, spineC);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      const q = hs(ci * 5.1 + j * 2.7);
      if (q < 0.36) at('cloth', u, 0.52, yc - wh * 0.45, Math.min(cw * 0.72, 2.2), 0.9, 1, [1, 1, 1]);
      if (q > 0.62) at('ac', u + cw * 0.28, 0.04, yc - wh * 0.42, 1, 1, 1, WHITE);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.36, 0.95, 0.56, spineC);
  } else {
        at('grille', u, 0.16, yc - wh / 2 - 0.10, cw * 0.52, wh * 0.65, 1, coreCol);
        if (hs(ci * 5 + j) < 0.26) at('ac', u + cw * 0.26, 0.04, yc - wh / 2 - 0.14, 1, 1, 1, WHITE);
      }
    }
    // Open cantilevered steel trellis crown on roof edge (Cosmo Terrace photo!)
    at('box', l / 2, 0.04, y1 - 1.05, l + 0.42, 1.05, 0.64, coreCol);
    if (l >= 10) {
      at('trellis', l / 2, 0.04, y1 + 0.05, l * 0.82, 0.78, 1.45, CHARC);
    }
  } else if (fam === 'trop_bio') {
    /* TROPICAL BIOPHILIC GREEN CONDO: zig-zag balconies + teak WPC fins + hanging sky-garden belts every 3 floors */
    const colH = Math.max(0.5, y1 - y0 - 1.54);
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.44, colH, 0.56, TRAV);
    for (const y of floorsY()) {
      if (y > y1 - 1.65) continue;
      const flIdx = Math.round((y - y0) / fl);
      if (flIdx > 0 && flIdx % 3 === 0) {
        at('box', l / 2, 0.04, y - 0.18, l + 0.48, 0.36, 1.18, TRAV);
        at('box', l / 2, 0.74, y + 0.19, l * 0.92, 0.42, 0.42, LEAF);
      } else if (fam === 'rusunami') {
    /* JAKARTA RUSUNAMI / RUSUNAWA (Petamburan / Benhil / Tanah Abang):
       Open horizontal concrete gallery corridors + bold color-blocked vertical stair/service spine +
       drying balcony niches with hanging laundry + dense wall AC units + simple utilitarian parapet! */
    const RUSUN_SPINE = [[0.78, 0.36, 0.22], [0.16, 0.46, 0.62], [0.22, 0.54, 0.36], [0.84, 0.60, 0.16]];
    const spineC = RUSUN_SPINE[Math.floor(hs(92) * RUSUN_SPINE.length)];
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold painted vertical stair core spine
    if (l >= 9) {
      const spU = l * (hs(93) < 0.5 ? 0.16 : 0.84);
      at('box', spU, 0.05, y0, Math.min(3.2, l * 0.20), hSpan + 0.8, 0.54, spineC);
      at('grille', spU, 0.60, y0 + 1.2, Math.min(2.2, l * 0.14), Math.max(1.0, hSpan - 2.2), 1, WHITE);
    }
    // Continuous concrete gallery slabs & utilitarian parapets every floor
    for (const y of floorsY()) {
      if (y > y1 - 1.1) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.24, 0.22, 0.76, conc);
      at('box', l / 2, 0.72, y + 0.12, l + 0.20, 0.84, 0.10, spineC);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      const q = hs(ci * 5.1 + j * 2.7);
      if (q < 0.36) at('cloth', u, 0.52, yc - wh * 0.45, Math.min(cw * 0.72, 2.2), 0.9, 1, [1, 1, 1]);
      if (q > 0.62) at('ac', u + cw * 0.28, 0.04, yc - wh * 0.42, 1, 1, 1, WHITE);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.36, 0.95, 0.56, spineC);
  } else {
        at('box', l / 2, 0.04, y - 0.10, l + 0.18, 0.20, 0.36, conc);
      }
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if ((ci + Math.floor(j / 2)) % 2 === 0) {
        at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.96, 1, 1.16, WHITE);
        at('box', u, 0.04, yc + wh / 2 + 0.18, cw * 0.98, 0.22, 1.18, TRAV);
      } else if (fam === 'rusunami') {
    /* JAKARTA RUSUNAMI / RUSUNAWA (Petamburan / Benhil / Tanah Abang):
       Open horizontal concrete gallery corridors + bold color-blocked vertical stair/service spine +
       drying balcony niches with hanging laundry + dense wall AC units + simple utilitarian parapet! */
    const RUSUN_SPINE = [[0.78, 0.36, 0.22], [0.16, 0.46, 0.62], [0.22, 0.54, 0.36], [0.84, 0.60, 0.16]];
    const spineC = RUSUN_SPINE[Math.floor(hs(92) * RUSUN_SPINE.length)];
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold painted vertical stair core spine
    if (l >= 9) {
      const spU = l * (hs(93) < 0.5 ? 0.16 : 0.84);
      at('box', spU, 0.05, y0, Math.min(3.2, l * 0.20), hSpan + 0.8, 0.54, spineC);
      at('grille', spU, 0.60, y0 + 1.2, Math.min(2.2, l * 0.14), Math.max(1.0, hSpan - 2.2), 1, WHITE);
    }
    // Continuous concrete gallery slabs & utilitarian parapets every floor
    for (const y of floorsY()) {
      if (y > y1 - 1.1) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.24, 0.22, 0.76, conc);
      at('box', l / 2, 0.72, y + 0.12, l + 0.20, 0.84, 0.10, spineC);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      const q = hs(ci * 5.1 + j * 2.7);
      if (q < 0.36) at('cloth', u, 0.52, yc - wh * 0.45, Math.min(cw * 0.72, 2.2), 0.9, 1, [1, 1, 1]);
      if (q > 0.62) at('ac', u + cw * 0.28, 0.04, yc - wh * 0.42, 1, 1, 1, WHITE);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.36, 0.95, 0.56, spineC);
  } else {
        at('box', u + cw * 0.36, 0.06, yc - wh / 2 - 0.25, 0.18, fl * 0.92, 0.38, TEAK);
        if (hs(ci * 4 + j) < 0.14) at('ac', u - cw * 0.24, 0.04, yc - wh / 2 - 0.15, 1, 1, 1, WHITE);
      }
    }
    at('box', l / 2, 0.04, y1 - 1.52, l + 0.36, 0.15, 0.52, TEAK);
    at('box', l / 2, 0.04, y1 - 1.35, l + 0.50, 1.35, 0.64, TRAV);
  } else if (fam === 'medit') {
    /* JAKARTA CLASSIC / PODOMORO MEDITERANIA: ivory pilasters + classical cornices every 5 floors */
    const colH = Math.max(0.5, y1 - y0 - 1.18);
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.52, colH, 0.54, IVORY);
    for (const y of floorsY()) {
      if (y > y1 - 1.35) continue;
      const band = Math.round((y - y0) / fl) % 5 === 0;
      at('box', l / 2, 0.04, y - 0.14, l + (band ? 0.50 : 0.24), band ? 0.38 : 0.22, band ? 0.78 : 0.38, IVORY);
      if (band) at('corn', l / 2, 0.45, y + 0.25, l + 0.55, 0.78, 0.78, IVORY);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if (ci % 2 === 0 || hs(ci * 2.1 + 3) < 0.62) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.90, 1, 1.02, BRONZ);
      else if (hs(ci * 3 + j) < 0.22) at('ac', u + cw * 0.26, 0.04, yc - wh / 2 - 0.14, 1, 1, 1, WHITE);
    }
    frames();
    at('box', l / 2, 0.04, y1 - 1.15, l + 0.48, 1.15, 0.64, IVORY);
    at('corn', l / 2, 0.32, y1 - 0.02, l + 0.58, 0.88, 0.88, IVORY);
  } else if (fam === 'rusunami') {
    /* JAKARTA RUSUNAMI / RUSUNAWA (Petamburan / Benhil / Tanah Abang):
       Open horizontal concrete gallery corridors + bold color-blocked vertical stair/service spine +
       drying balcony niches with hanging laundry + dense wall AC units + simple utilitarian parapet! */
    const RUSUN_SPINE = [[0.78, 0.36, 0.22], [0.16, 0.46, 0.62], [0.22, 0.54, 0.36], [0.84, 0.60, 0.16]];
    const spineC = RUSUN_SPINE[Math.floor(hs(92) * RUSUN_SPINE.length)];
    const hSpan = Math.max(1.0, y1 - y0);
    // Bold painted vertical stair core spine
    if (l >= 9) {
      const spU = l * (hs(93) < 0.5 ? 0.16 : 0.84);
      at('box', spU, 0.05, y0, Math.min(3.2, l * 0.20), hSpan + 0.8, 0.54, spineC);
      at('grille', spU, 0.60, y0 + 1.2, Math.min(2.2, l * 0.14), Math.max(1.0, hSpan - 2.2), 1, WHITE);
    }
    // Continuous concrete gallery slabs & utilitarian parapets every floor
    for (const y of floorsY()) {
      if (y > y1 - 1.1) continue;
      at('box', l / 2, 0.04, y - 0.10, l + 0.24, 0.22, 0.76, conc);
      at('box', l / 2, 0.72, y + 0.12, l + 0.20, 0.84, 0.10, spineC);
    }
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      const q = hs(ci * 5.1 + j * 2.7);
      if (q < 0.36) at('cloth', u, 0.52, yc - wh * 0.45, Math.min(cw * 0.72, 2.2), 0.9, 1, [1, 1, 1]);
      if (q > 0.62) at('ac', u + cw * 0.28, 0.04, yc - wh * 0.42, 1, 1, 1, WHITE);
    }
    at('box', l / 2, 0.04, y1 - 0.95, l + 0.36, 0.95, 0.56, spineC);
  } else {
    /* URBAN MID-RISE / RUSUNAMI & CO-LIVING: color-blocked accent columns + drying louvers + AC clusters */
    const URB_ACC = [[0.32, 0.50, 0.41], [0.76, 0.40, 0.28], [0.22, 0.42, 0.56], [0.80, 0.62, 0.24]];
    const accC = URB_ACC[Math.floor(hs(86) * URB_ACC.length)];
    const balCol = ci => hs(ci * 1.7 + 9) < 0.56;
    let bIdx = 0;
    const colH = Math.max(0.5, y1 - y0 - 1.18);
    for (const u of bounds(2)) at('box', u, 0.04, y0, 0.46, colH, 0.56, (bIdx++ % 3 === 0) ? accC : conc);
    for (const y of floorsY()) if (y <= y1 - 1.35) at('box', l / 2, 0.04, y - 0.12, l + 0.22, 0.24, 0.38, conc);
    for (const [u, ci] of cells) for (const [yc, j] of rows) {
      if (balCol(ci)) at('balc', u, 0.04, yc - wh / 2 - 0.3, cw * 0.92, 1, 1, conc);
      else {
        at('grille', u, 0.18, yc - wh / 2 - 0.1, cw * 0.55, wh * 0.72, 1, DARK);
        if (hs(ci * 4 + j) < 0.28) at('ac', u + cw * 0.28, 0.04, yc - wh / 2 - 0.15, 1, 1, 1, WHITE);
      }
    }
    frames(ci => balCol(ci));
    at('box', l / 2, 0.04, y1 - 1.15, l + 0.42, 1.15, 0.64, accC);
  }

  return fam;
}

/**
 * Emit dedicated Jakarta Apartment Drop-Off & Tropical Courtyard Ecosystem:
 * wood-soffit porte-cochere + security guard kiosk & red-white boom gate +
 * backlit residential totem + square tropical fan-palm planters + Merah-Putih flagpole!
 */
export function emitApartmentEntrance(p) {
  const { r, H, mh, longest, hs, roadNear, add, DARK, WHITE, frame = null, bld = null } = p;
  /* STRICT GROUND-LEVEL INVARIANT: towers sitting atop a separate OSM podium (mh > 0.5) NEVER spawn floating street porte-cocheres or boom gates! */
  if (!longest || longest.l <= 9 || mh > 0.5) return;
  const { l, at, P, ang } = longest;
  const m = l * 0.5;
  const fam = resolveAptFamily(r, H, hs);
  const [mX, mZ] = P(m, 0.5);
  const rClr = frame ? frame.frontClearM : roadNear(mX, mZ, 16);
  const canD = Math.min(4.6, Math.max(2.2, rClr - 1.2));
  const TEAK = [0.46, 0.30, 0.18], CHAMP = [0.78, 0.70, 0.54], STONE = [0.24, 0.25, 0.27];

  // Emit Layer 4 + 5 + 6 stamped granite drop-off / Rusunami moto court parcel composition!
  if (frame && bld) {
    emitApartmentParcel(frame, { fam, hs, l, canD }, bld);
  }

  // Architectural double-layer porte-cochere with warm wood soffit & sculptural piers
  const cw = Math.min(13.5, l * 0.48);
  const canCol = fam === 'casa_glass' ? [0.74, 0.77, 0.81] : fam === 'medit' ? [0.86, 0.81, 0.72] : DARK;
  at('box', m, 0.02, mh + 4.45, cw, 0.38, canD, canCol);
  at('box', m, 0.06, mh + 4.35, cw - 0.4, 0.09, canD - 0.3, TEAK);
  for (const s of [-1, 1]) {
    at('box', m + s * (cw * 0.44), canD - 0.42, mh, 0.52, 4.45, 0.52, fam === 'menteng_slab' || fam === 'thamrin_court' ? WHITE : STONE);
  }
  // Glowing glass lobby doors beneath porte-cochere
  at('winShop', m, 0.06, mh + 0.10, Math.min(cw * 0.72, 7.2), 4.15, 1, [1.0, 0.84, 0.58]);

  // Flanking tropical square fan-palm planters (Thamrin Residence photo!)
  if (rClr > 2.2) {
    for (const s of [-1, 1]) {
      const [px, pz] = P(m + s * (cw * 0.52 + 0.75), Math.min(canD * 0.65, rClr - 0.95));
      add('palmPot', px, mh, pz, ang, 1.05, 1.15, 1.05, [1, 1, 1]);
    }
  }

  // Drop-off courtyard ecosystem (only when spacious setback from road exists!)
  if (rClr > 4.2 && l >= 14) {
    // Security guard booth + red-white parking boom gate!
    const [gx, gz] = P(m - cw * 0.5 - 1.6, Math.min(3.2, rClr - 1.3));
    add('boomGate', gx, mh, gz, ang, 0.92, 0.92, 0.92, [0.94, 0.62, 0.12]);
    // Backlit residential entrance monument pylon
    const [tx, tz] = P(m + cw * 0.5 + 1.8, Math.min(3.0, rClr - 1.2));
    add('pylon', tx, mh, tz, ang, 0.82, 3.6, 0.82, fam === 'casa_glass' ? CHAMP : [0.16, 0.42, 0.46]);
  }

  // Thamrin Residence & Menteng Park signature: Indonesian Merah-Putih Flagpole + Fountain Courtyard!
  if ((fam === 'thamrin_court' || fam === 'menteng_slab') && rClr > 4.2 && l >= 14) {
    const [fx, fz] = P(m, Math.min(canD + 1.4, rClr - 1.2));
    // Dark stone reflecting basin + orange timber border + tall Merah-Putih flagpole!
    add('rbox', fx, mh, fz, ang, 4.4, 0.24, 2.8, [0.76, 0.52, 0.28]); // orange timber deck
    add('rbox', fx, mh + 0.24, fz, ang, 3.4, 0.14, 2.0, [0.12, 0.44, 0.56]); // reflecting pond
    add('flagPole', fx, mh + 0.25, fz, ang, 10.2, 10.2, 10.2, [1, 1, 1]);
  }
}

/**
 * Emit photo-accurate Apartment Rooftop Crowns & Sky-Amenities (100% OBB-aligned & inside roof polygon!).
 */
export function emitApartmentRooftop(p) {
  const { r, H, At, ob, oa, ca, sa, uLen, vLen, placedHeli, pick, fitRect, add, hs, DARK } = p;
  const fam = resolveAptFamily(r, H, hs);

  /* 1) Slanted Architectural Crown (Casa Domaine beveled glass & Green Central diagonal mechanical roof!) */
  if ((fam === 'casa_glass' || fam === 'cosmo_mixed') && H >= 28 && At >= 115 && !placedHeli && uLen > 7 && vLen > 5.5) {
    const wW = Math.min(18, uLen * 0.60), wD = Math.min(11, vLen * 0.52), wH = Math.min(6.4, Math.max(3.2, H * 0.068));
    const cp = fitRect(ob.cx, ob.cz, wW * 0.52, wD * 0.52, false) ? [ob.cx, ob.cz] : pick(111, wW * 0.48, wD * 0.48, false);
    if (cp) {
      const crownCol = fam === 'casa_glass' ? [0.56, 0.72, 0.82] : [0.52, 0.56, 0.60];
      add('wedge', cp[0], H, cp[1], oa, wW, wH, wD, crownCol);
    }
  }

  /* 2) Sky-Pool Turquoise + Orange Timber Deck + Flanking Palm Pots (Towers AND spacious Level-5 Podium Roofs!) */
  if (At >= 120 && !placedHeli && (H <= 25 || fam === 'menteng_slab' || fam === 'thamrin_court' || fam === 'casa_glass' || fam === 'cosmo_mixed') && hs(112) < 0.82) {
    const pw = Math.min(13.5, Math.max(5.5, uLen * 0.46));
    const pd = Math.min(6.4, Math.max(3.2, vLen * 0.34));
    const pp = pick(114, pw / 2 + 0.5, pd / 2 + 0.5, true);
    if (pp) {
      add('rbox', pp[0], H, pp[1], oa, pw + 1.6, 0.24, pd + 1.6, [0.76, 0.52, 0.26]); // warm orange timber deck!
      add('rbox', pp[0], H + 0.24, pp[1], oa, pw + 0.4, 0.14, pd + 0.4, [0.88, 0.86, 0.82]); // stone coping
      add('rbox', pp[0], H + 0.30, pp[1], oa, pw - 0.2, 0.12, pd - 0.2, [0.14, 0.68, 0.82]); // bright turquoise pool!
      for (const sd of [-1, 1]) {
        const lx = sd * (pw * 0.5 + 0.45);
        add('palmPot', pp[0] + ca * lx, H + 0.24, pp[1] - sa * lx, oa, 0.88, 0.96, 0.88, [1, 1, 1]);
      }
    }
    return true;
  }

  /* 3) Biophilic Sky-Garden Pergola & Green Planter Beds */
  if (At >= 100 && fam === 'trop_bio') {
    const pw = Math.min(7.5, Math.max(4.0, uLen * 0.36));
    const pd = Math.min(4.6, Math.max(2.8, vLen * 0.32));
    const pp = pick(118, pw / 2 + 0.3, pd / 2 + 0.3, true);
    if (pp) {
      add('rbox', pp[0], H, pp[1], oa, pw + 0.8, 0.22, pd + 0.8, [0.56, 0.40, 0.24]);
      add('trellis', pp[0] - sa * (pd * 0.5), H + 2.55, pp[1] - ca * (pd * 0.5), oa, pw + 0.4, 0.20, pd + 0.4, [0.46, 0.30, 0.18]);
      for (const [lu, lv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lx = lu * (pw / 2 - 0.12), lz = lv * (pd / 2 - 0.12);
        add('col', pp[0] + ca * lx + sa * lz, H + 0.22, pp[1] - sa * lx + ca * lz, 0, 0.16, 2.34, 0.16, DARK);
      }
      for (let g = 0; g < 3; g++) {
        const gp = pick(122 + g * 3, 1.1, 0.6, true);
        if (gp) add('rbox', gp[0], H, gp[1], oa, 2.1, 0.42, 1.0, [0.22, 0.48, 0.22]);
      }
    }
    return true;
  }

  return false;
}
