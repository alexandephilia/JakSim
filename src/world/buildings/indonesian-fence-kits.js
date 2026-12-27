/**
 * 7 Authentic Indonesian Residential Fence, Gate & Carport Parcel Kits
 * (`src/world/buildings/indonesian-fence-kits.js`).
 *
 * Pure ES Module: zero Math.random(), zero new shader keys, grounded to PLINTH_EMBED_Y,
 * and registers solid wall segments into `ctx.worldSimRegistry` (keeping gates open!).
 */

export const INDONESIAN_FENCE_KITS = Object.freeze([
  'roster_breeze_wall',
  'lasercut_steel_panel',
  'wood_wpc_slat',
  'colonial_wrought_iron',
  'stone_hedge_planter',
  'industrial_expanded_mesh',
  'open_cluster_curb',
]);

export function selectIndonesianFenceKit({ isVilla = false, isOpenCluster = false, arch = '', resTier = '', hs = null } = {}) {
  if (isOpenCluster) return 'open_cluster_curb';
  const r = hs ? hs(540) : 0.25;
  if (isVilla || resTier === 'elite_villa' || resTier === 'upper_menteng_villa') {
    if (arch === 'neoklasik' || arch === 'american') return 'colonial_wrought_iron';
    if (r < 0.36) return 'colonial_wrought_iron';
    if (r < 0.68) return 'wood_wpc_slat';
    return 'stone_hedge_planter';
  }
  if (arch === 'industrial' || arch === 'trop_ind') return r < 0.55 ? 'industrial_expanded_mesh' : 'lasercut_steel_panel';
  if (arch === 'japandi' || arch === 'biofilik') return r < 0.52 ? 'wood_wpc_slat' : 'roster_breeze_wall';
  if (arch === 'kontemp' || arch === 'warm_min') return r < 0.45 ? 'roster_breeze_wall' : (r < 0.78 ? 'lasercut_steel_panel' : 'wood_wpc_slat');
  if (arch === 'neoklasik' || arch === 'american') return r < 0.62 ? 'colonial_wrought_iron' : 'stone_hedge_planter';
  const pool = ['roster_breeze_wall', 'lasercut_steel_panel', 'wood_wpc_slat', 'colonial_wrought_iron', 'stone_hedge_planter', 'industrial_expanded_mesh'];
  return pool[Math.floor(Math.abs(r) * pool.length) % pool.length];
}

export function emitIndonesianCarportCanopy({ at, cm, mh, cy, carW, cd, arch, hs, colors, PLINTH_EMBED_Y }) {
  const { WHITE, DARK, TRAV, TEAK, STONE_D, MIN_GRY } = colors;
  const pick = hs ? hs(544) : 0.3;
  if (pick < 0.34 && (arch === 'kontemp' || arch === 'warm_min' || arch === 'biofilik' || arch === 'japandi')) {
    // Cantilevered flat concrete carport roof + warm teak underside soffit + slim dark steel posts
    at('box', cm, -0.04, cy, carW - 0.10, 0.24, cd + 0.04, arch === 'warm_min' ? TRAV : MIN_GRY);
    at('box', cm, -0.02, cy - 0.06, carW - 0.24, 0.06, Math.max(1.1, cd - 0.14), TEAK);
    for (const sd of [-1, 1]) {
      at('box', cm + sd * (carW * 0.44), cd - 0.24, mh + PLINTH_EMBED_Y, 0.22, cy - mh - PLINTH_EMBED_Y, 0.22, DARK);
    }
    return 'flat_concrete_soffit';
  }
  if (pick < 0.68) {
    // Modern hollow-steel frame + smoky dark polycarbonate/alderon translucent panel
    const frameC = arch === 'american' || arch === 'neoklasik' ? WHITE : DARK;
    const panelC = [0.24, 0.29, 0.35];
    at('box', cm, -0.02, cy, carW - 0.12, 0.12, cd + 0.02, frameC);
    at('box', cm, 0.02, cy + 0.08, carW - 0.26, 0.05, Math.max(1.0, cd - 0.14), panelC);
    for (const sd of [-1, 1]) {
      at('box', cm + sd * (carW * 0.45), cd - 0.20, mh + PLINTH_EMBED_Y, 0.16, 0.34 - PLINTH_EMBED_Y, 0.16, STONE_D);
      at('box', cm + sd * (carW * 0.45), cd - 0.20, mh + 0.34, 0.11, cy - mh - 0.32, 0.11, frameC);
    }
    return 'smoky_polycarbonate';
  }
  // Classic Indonesian spandek metal canopy
  const carRoofC = (arch === 'industrial' || arch === 'trop_ind' || arch === 'scandi') ? [0.36, 0.39, 0.44]
    : (arch === 'japandi' || arch === 'biofilik') ? [0.64, 0.50, 0.36]
    : arch === 'warm_min' ? [0.74, 0.68, 0.58] : [0.34, 0.40, 0.46];
  at('carportCanopy', cm, 0, mh, carW - 0.16, cy - mh, cd, carRoofC);
  return 'spandek_canopy';
}

export function emitIndonesianHouseFence({
  at, P, fgO, mh, l, wWall, wMid, isVilla, isOpenCluster, arch, resTier, hs, colors, PLINTH_EMBED_Y, ctx = null, buildingId = '',
}) {
  const kit = selectIndonesianFenceKit({ isVilla, isOpenCluster, arch, resTier, hs });
  const { WHITE, DARK, TRAV, CONC_D, OAT, STONE_D, CEDAR, TEAK } = colors;
  const LEAF_DARK = [0.19, 0.42, 0.19];
  const ROSTER_C = [0.80, 0.77, 0.72];
  const STEEL_MATTE = [0.22, 0.24, 0.27];
  const BRASS = [0.76, 0.64, 0.38];

  const wallCol = (arch === 'kontemp' || arch === 'warm_min' || isVilla) ? TRAV
    : (arch === 'industrial' || arch === 'trop_ind') ? CONC_D
    : arch === 'japandi' ? OAT : WHITE;
  const pierXs = [0.24, wWall + 0.14, l - 0.24];

  switch (kit) {
    case 'roster_breeze_wall': {
      // Concrete base + perforated tropical roster breeze block band + coping + slim modern piers
      const baseH = 0.78, rosterH = 0.72;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, baseH - PLINTH_EMBED_Y, 0.20, wallCol);
      at('box', wMid, fgO, mh + baseH, wWall - 0.08, rosterH, 0.14, ROSTER_C);
      at('grille', wMid, fgO + 0.08, mh + baseH + 0.04, Math.max(0.6, wWall - 0.16), rosterH - 0.08, 1, STONE_D);
      at('box', wMid, fgO, mh + baseH + rosterH, wWall + 0.08, 0.09, 0.24, STONE_D);
      for (const gx of pierXs) {
        at('box', gx, fgO - 0.04, mh + PLINTH_EMBED_Y, 0.38, baseH + rosterH + 0.16 - PLINTH_EMBED_Y, 0.38, TRAV);
        at('box', gx, fgO - 0.06, mh + baseH + rosterH + 0.16, 0.44, 0.08, 0.44, STONE_D);
      }
      break;
    }
    case 'lasercut_steel_panel': {
      // Low charcoal plinth + tall dark laser-cut steel privacy panel + sleek frame
      const baseH = 0.44, panH = 1.24;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, baseH - PLINTH_EMBED_Y, 0.22, STONE_D);
      at('box', wMid, fgO, mh + baseH, wWall - 0.10, panH, 0.06, STEEL_MATTE);
      at('box', wMid, fgO, mh + baseH + panH, wWall + 0.04, 0.07, 0.12, DARK);
      for (const gx of pierXs) {
        at('box', gx, fgO - 0.03, mh + PLINTH_EMBED_Y, 0.32, baseH + panH + 0.12 - PLINTH_EMBED_Y, 0.32, CONC_D);
      }
      break;
    }
    case 'wood_wpc_slat': {
      // Concrete plinth + warm vertical teak/WPC slats + dark metal top rail
      const baseH = 0.62, slatH = 1.08;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, baseH - PLINTH_EMBED_Y, 0.20, wallCol);
      at('box', wMid, fgO, mh + baseH, wWall - 0.08, 0.06, 0.14, DARK);
      const nSlats = Math.max(3, Math.min(10, Math.floor(wWall / 0.36)));
      for (let si = 0; si < nSlats; si++) {
        const su = 0.26 + ((wWall - 0.52) * (si + 0.5)) / nSlats;
        at('box', su, fgO, mh + baseH + 0.06, 0.18, slatH - 0.12, 0.08, si % 2 === 0 ? TEAK : CEDAR);
      }
      at('box', wMid, fgO, mh + baseH + slatH - 0.06, wWall - 0.06, 0.07, 0.14, DARK);
      for (const gx of pierXs) {
        at('box', gx, fgO - 0.04, mh + PLINTH_EMBED_Y, 0.36, baseH + slatH + 0.12 - PLINTH_EMBED_Y, 0.36, OAT);
      }
      break;
    }
    case 'stone_hedge_planter': {
      // Textured stone retaining wall + lush trimmed green tropical hedge top
      const wallH = 0.96, hedgeH = 0.66;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, wallH - PLINTH_EMBED_Y, 0.34, STONE_D);
      at('box', wMid, fgO, mh + wallH, wWall - 0.12, hedgeH, 0.42, LEAF_DARK);
      for (const gx of pierXs) {
        at('box', gx, fgO - 0.04, mh + PLINTH_EMBED_Y, 0.44, wallH + hedgeH + 0.12 - PLINTH_EMBED_Y, 0.44, TRAV);
        at('box', gx, fgO - 0.08, mh + wallH + hedgeH + 0.12, 0.52, 0.10, 0.52, STONE_D);
      }
      break;
    }
    case 'industrial_expanded_mesh': {
      // Raw concrete curb + steel frame + industrial expanded-metal mesh
      const baseH = 0.52, meshH = 1.12;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, baseH - PLINTH_EMBED_Y, 0.18, CONC_D);
      at('grille', wMid, fgO + 0.04, mh + baseH, Math.max(0.6, wWall - 0.14), meshH, 1, STEEL_MATTE);
      at('box', wMid, fgO, mh + baseH + meshH, wWall, 0.06, 0.10, DARK);
      for (const gx of pierXs) {
        at('box', gx, fgO - 0.02, mh + PLINTH_EMBED_Y, 0.16, baseH + meshH + 0.10 - PLINTH_EMBED_Y, 0.16, DARK);
      }
      break;
    }
    case 'colonial_wrought_iron':
    default: {
      // Menteng / Kebayoran classic cream/white masonry plinth + tall wrought-iron spear grille + classical posts
      const wallH = isVilla ? 1.15 : 0.76;
      const grH = isVilla ? 0.88 : 0.78;
      at('box', wMid, fgO, mh + PLINTH_EMBED_Y, wWall, 0.32 - PLINTH_EMBED_Y, 0.26, STONE_D);
      at('box', wMid, fgO, mh + 0.32, wWall, wallH - 0.32, 0.20, wallCol);
      at('box', wMid, fgO, mh + wallH, wWall + 0.08, 0.09, 0.28, STONE_D);
      at('grille', wMid, fgO + 0.08, mh + wallH + 0.09, Math.max(0.6, wWall - 0.20), grH, 1, DARK);
      for (const gx of pierXs) {
        if (isVilla) at('villaGatePost', gx, fgO, mh, 1.0, 1.0, 1.0, (arch === 'neoklasik' || arch === 'american') ? WHITE : TRAV);
        else {
          at('box', gx, fgO - 0.05, mh + PLINTH_EMBED_Y, 0.42, wallH + grH + 0.16 - PLINTH_EMBED_Y, 0.42, WHITE);
          at('box', gx, fgO - 0.09, mh + wallH + grH + 0.16, 0.50, 0.10, 0.50, STONE_D);
        }
      }
      break;
    }
  }

  // House number plaque + subtle mailbox slot on main gate pier
  at('box', pierXs[1], fgO + 0.21, mh + 1.18, 0.22, 0.14, 0.04, BRASS);

  // Register solid fence wall (leaving carport/ped gate clear!) in Layer-0 WorldSimRegistry
  if (ctx?.worldSimRegistry?.emitSolidObstacle && buildingId && wWall >= 1.2) {
    const _fk = ctx._emittedHouseFences || (ctx._emittedHouseFences = new Set());
    if (!_fk.has(buildingId)) {
      _fk.add(buildingId);
      const [aX, aZ] = P(0.15, fgO);
      const [bX, bZ] = P(wWall, fgO);
      ctx.worldSimRegistry.emitSolidObstacle({
        id: `hfence_${buildingId}`, owner: buildingId, kind: 'fence',
        x0: Math.min(aX, bX) - 0.18, z0: Math.min(aZ, bZ) - 0.18,
        x1: Math.max(aX, bX) + 0.18, z1: Math.max(aZ, bZ) + 0.18,
        y0: mh, y1: mh + 1.65,
      });
    }
  }
  return kit;
}
