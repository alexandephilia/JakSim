/**
 * Reusable Modular Indonesian Architectural Kit Library (Zero Three.js, Zero Math.random, Zero New Shader Keys).
 *
 * Replaces uniform beige extruded boxes with 6 contextually selected Indonesian architectural
 * archetype kits built exclusively from shared low-poly batched primitives (`box`, `balc`, `win`,
 * `grille`, `awn`, `ac`, `col`), cutting unique triangle bloat while delivering high visual
 * variation across roofs, floor counts, balconies, timber/roster screens, terraces, and ground
 * micro-businesses (Warung, Warteg, Warkop, Laundry, Konter).
 */

export const MODULAR_KIT_CATALOG = Object.freeze({
  kos_eksklusif: {
    id: 'kos_eksklusif',
    label: 'Kos Eksklusif / Co-Living Tropis',
    palettes: [
      { accent: [0.24, 0.27, 0.31], trim: [0.64, 0.46, 0.28], screen: [0.68, 0.36, 0.24] }, // charcoal + cedar + terracotta roster
      { accent: [0.22, 0.34, 0.30], trim: [0.85, 0.80, 0.71], screen: [0.46, 0.30, 0.18] }, // tropical sage + travertine + teak
      { accent: [0.32, 0.26, 0.22], trim: [0.88, 0.85, 0.78], screen: [0.28, 0.30, 0.34] }, // warm espresso + cream + iron
    ],
    hasBalcony: true,
    hasRosterCore: true,
    hasTimberFins: true,
    roofStyle: 'terrace_pergola',
  },
  ruko_tropis_modern: {
    id: 'ruko_tropis_modern',
    label: 'Ruko Tropis Modern / ACP',
    palettes: [
      { accent: [0.18, 0.30, 0.44], trim: [0.82, 0.84, 0.86], screen: [0.22, 0.24, 0.28] }, // steel navy + silver ACP
      { accent: [0.58, 0.28, 0.20], trim: [0.88, 0.84, 0.76], screen: [0.26, 0.24, 0.22] }, // terracotta brick + cream
      { accent: [0.22, 0.38, 0.32], trim: [0.86, 0.85, 0.80], screen: [0.56, 0.38, 0.22] }, // emerald slate + teak slats
    ],
    hasBalcony: true,
    hasRosterCore: false,
    hasTimberFins: true,
    roofStyle: 'parapet_coping',
  },
  rumah_usaha_rumahan: {
    id: 'rumah_usaha_rumahan',
    label: 'Rumah Usaha Rumahan (Warung/Warkop/Laundry)',
    palettes: [
      { accent: [0.18, 0.50, 0.26], trim: [0.90, 0.88, 0.82], screen: [0.34, 0.36, 0.39] }, // warteg green + cream
      { accent: [0.14, 0.40, 0.68], trim: [0.90, 0.90, 0.88], screen: [0.24, 0.26, 0.30] }, // laundry blue + white
      { accent: [0.74, 0.28, 0.18], trim: [0.88, 0.82, 0.72], screen: [0.42, 0.28, 0.18] }, // warkop terracotta + wood
    ],
    hasBalcony: false,
    hasRosterCore: false,
    hasTimberFins: false,
    roofStyle: 'pitched_overhang',
  },
  rumah_tropis_komplek: {
    id: 'rumah_tropis_komplek',
    label: 'Rumah Perumahan Tropis Komplek',
    palettes: [
      { accent: [0.30, 0.32, 0.36], trim: [0.85, 0.80, 0.71], screen: [0.58, 0.40, 0.24] }, // modern slate + travertine + teak
      { accent: [0.44, 0.30, 0.20], trim: [0.91, 0.88, 0.82], screen: [0.66, 0.36, 0.24] }, // warm walnut + ivory + roster
      { accent: [0.24, 0.36, 0.28], trim: [0.88, 0.86, 0.80], screen: [0.28, 0.30, 0.32] }, // colonial green + cream
    ],
    hasBalcony: true,
    hasRosterCore: true,
    hasTimberFins: false,
    roofStyle: 'limasan_modern',
  },
  apartemen_rusun: {
    id: 'apartemen_rusun',
    label: 'Apartemen / Rusunawa Mid-Rise',
    palettes: [
      { accent: [0.26, 0.36, 0.46], trim: [0.86, 0.87, 0.88], screen: [0.22, 0.24, 0.28] },
      { accent: [0.54, 0.34, 0.24], trim: [0.88, 0.85, 0.78], screen: [0.30, 0.32, 0.35] },
      { accent: [0.28, 0.42, 0.34], trim: [0.89, 0.88, 0.84], screen: [0.24, 0.26, 0.28] },
    ],
    hasBalcony: true,
    hasRosterCore: true,
    hasTimberFins: false,
    roofStyle: 'terrace_pergola',
  },
  komersial_butik: {
    id: 'komersial_butik',
    label: 'Komersial Butik / Kafe / Studio',
    palettes: [
      { accent: [0.20, 0.22, 0.26], trim: [0.76, 0.58, 0.38], screen: [0.56, 0.38, 0.22] }, // dark loft + warm oak
      { accent: [0.56, 0.30, 0.22], trim: [0.88, 0.84, 0.76], screen: [0.22, 0.24, 0.28] }, // brick studio + steel
      { accent: [0.18, 0.38, 0.42], trim: [0.86, 0.88, 0.86], screen: [0.68, 0.54, 0.36] }, // coastal teal + bamboo
    ],
    hasBalcony: true,
    hasRosterCore: false,
    hasTimberFins: true,
    roofStyle: 'terrace_pergola',
  },
});

export const MODULAR_KIT_IDS = Object.freeze(Object.keys(MODULAR_KIT_CATALOG));

/**
 * Contextually select a modular Indonesian architectural kit + palette based on building
 * typology, height, area, district, corner status, and deterministic hash `hs`.
 */
export function selectModularKit({ typ = 'komersial', h = 9, area = 100, district = '', isCorner = false, hs }) {
  const r0 = hs ? hs(611) : 0.5;
  const r1 = hs ? hs(612) : 0.5;
  let kitId = 'komersial_butik';

  if (typ === 'apartemen') {
    kitId = 'apartemen_rusun';
  } else if (typ === 'ruko') {
    kitId = r0 < 0.65 ? 'ruko_tropis_modern' : 'komersial_butik';
  } else if (typ === 'rumah') {
    kitId = (isCorner && r0 < 0.38) ? 'rumah_usaha_rumahan'
      : (h >= 7.5 && r0 < 0.55 ? 'kos_eksklusif' : 'rumah_tropis_komplek');
  } else if (typ === 'komersial') {
    if (h >= 8.5 && h <= 18 && area <= 320) {
      kitId = r0 < 0.36 ? 'kos_eksklusif' : r0 < 0.70 ? 'komersial_butik' : 'ruko_tropis_modern';
    } else {
      kitId = r0 < 0.52 ? 'ruko_tropis_modern' : 'komersial_butik';
    }
  } else if (typ === 'kantor' && h <= 16) {
    kitId = r0 < 0.55 ? 'komersial_butik' : 'ruko_tropis_modern';
  } else {
    kitId = r0 < 0.5 ? 'kos_eksklusif' : 'rumah_tropis_komplek';
  }

  // Upscale districts skew toward modern boutique & tropical komplek palettes
  if ((district === 'menteng_elite' || district === 'kebayoran_senopati' || district === 'scbd_sudirman') && kitId === 'rumah_usaha_rumahan') {
    kitId = 'komersial_butik';
  }

  const kit = MODULAR_KIT_CATALOG[kitId];
  const palette = kit.palettes[Math.floor(r1 * kit.palettes.length) % kit.palettes.length];
  return { kit, palette };
}

/**
 * Emit reusable low-poly modular facade articulation (recessed balconies, vertical timber/ACP fins,
 * breeze-block roster stair shafts, expressive roof cornice coping, and upper balcony railings)
 * strictly within safe edge clearance so zero elements clip adjacent roads or neighbors.
 */
export function emitModularMidriseArticulation({
  kit, palette, at, l, mh, y0, y1, H, fl = 3.2, isCanonFront, edgeClr = 2.0, hs, DARK, WHITE,
}) {
  if (!kit || !palette || !at || l < 3.6 || H < 6.0) return false;
  const { accent, trim, screen } = palette;
  const safeProj = Math.min(0.95, Math.max(0.22, edgeClr - 0.35));
  const yStart = Math.max(y0 + fl * 0.92, mh + 3.2);
  let emitted = 0;

  // 1) Expressive contrasting parapet crown + fascia reveal (breaks flat beige cube silhouette!)
  at('box', l * 0.5, -0.04, y1 - 0.42, l + 0.36, 0.42, Math.min(0.76, safeProj + 0.16), accent);
  at('box', l * 0.5, -0.02, y1 - 0.06, l + 0.46, 0.12, Math.min(0.84, safeProj + 0.22), trim);
  emitted++;

  // 2) Floor-by-floor recessed balconies + outdoor railings on front / open street facades
  if (kit.hasBalcony && isCanonFront && safeProj >= 0.48 && l >= 4.8) {
    const balcW = Math.min(l * 0.56, Math.max(2.4, l - 2.2));
    const balcU = hs(615) < 0.5 ? l * 0.46 : l * 0.54;
    const balcD = Math.min(0.88, safeProj);
    for (let fy = yStart; fy <= y1 - 1.5; fy += fl) {
      at('balc', balcU, -0.04, fy, balcW, 0.96, balcD, accent);
      // Warm accent slab soffit + side cheek frame
      at('box', balcU, -0.04, fy - 0.08, balcW + 0.24, 0.14, balcD + 0.08, trim);
      emitted++;
    }
  }

  // 3) Breeze-block (`roster`) stair/utility ventilation shaft on one flank
  if (kit.hasRosterCore && l >= 5.5 && y1 - yStart >= 2.2) {
    const rSide = hs(617) < 0.5 ? 1 : -1;
    const rU = rSide < 0 ? Math.min(1.55, l * 0.22) : Math.max(l - 1.55, l * 0.78);
    const rW = Math.min(1.65, l * 0.22);
    const rH = Math.max(2.0, y1 - yStart - 0.55);
    at('box', rU, -0.04, yStart, rW, rH, 0.28, screen);
    at('grille', rU, 0.24, yStart, rW * 0.94, rH * 0.94, 1, DARK || [0.2, 0.22, 0.25]);
    emitted++;
  }

  // 4) Vertical tropical brise-soleil timber/ACP sun-breaker fins
  if (kit.hasTimberFins && isCanonFront && l >= 5.0 && y1 - yStart >= 2.0) {
    const finH = Math.max(1.8, y1 - yStart - 0.55);
    const finStart = kit.hasBalcony ? l * 0.72 : 1.0;
    const finEnd = l - 0.8;
    const step = Math.max(0.55, Math.min(1.2, (finEnd - finStart) / 4));
    for (let u = finStart; u <= finEnd; u += step) {
      at('box', u, -0.02, yStart, 0.12, finH, Math.min(0.42, safeProj), screen);
      emitted++;
    }
  }

  // 5) Ground-floor horizontal transom visor when building has tight setback (no full canopy)
  if (mh < 0.5 && isCanonFront && safeProj >= 0.32 && l >= 4.0) {
    at('box', l * 0.5, -0.02, Math.min(y1 - 1.2, mh + 3.05), l * 0.92, 0.18, Math.min(0.68, safeProj), accent);
    if (WHITE && hs(619) < 0.55) {
      at('ac', Math.max(0.8, l - 0.9), -0.02, yStart + 0.35, 1, 1, 1, WHITE);
    }
    emitted++;
  }

  return emitted > 0;
}
