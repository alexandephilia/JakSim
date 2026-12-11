/* Minimarket format chosen from the parcel, not from a dice roll.
   VERIFIED (logos-world.net, 1000logos.net, Mojok): Alfamart leads with red, its wordmark is "Alfa" in blue then "mart" in red
   italics, and the store fascia keeps a thick red-over-yellow band; Indomaret's palette is red, yellow and blue with blue dominant.
   INFERRED from street practice: the roadside pylon stands at the curb with its cabinets square to the traffic (faces look up and
   down the road, never at the shopfront), a ruko-sized unit hangs a projecting blade sign instead, Indomaret Point and Alfamidi
   take the wide lots on through roads. Exact pylon heights and logo proportions are not sourced. */

export const MINI_FAMILY = { indomaret: 'indomaret', alfamart: 'alfamart', alfamidi: 'alfamart' };

/* l: street lot ({ w, d, gap, c, brand }), L: lotLayout(l). Lot coordinates: u along the frontage, v grows towards the street. */
export function planMinimarket(l, L) {
  const family = MINI_FAMILY[l.brand] || 'indomaret';
  const through = /primary|secondary|tertiary/.test(l.c || '');
  let variant;
  if (L.yard < 3 || l.w < 11) variant = 'compact';
  else if (l.brand === 'alfamidi') variant = 'flagship';
  else if (family === 'indomaret' && through && l.w >= 18 && L.yard >= 6) variant = 'flagship';
  else variant = 'standar';
  const dw = Math.min(5, l.w * 0.4), drive = [l.w * 0.14 - dw / 2, l.w * 0.14 + dw / 2];
  let pylon = null;
  if (variant !== 'compact') {
    /* Far side from the driveway, a planter's width inside the lot line at the street */
    const u = drive[0] - (-l.w / 2) > 2.4 ? -l.w / 2 + 1.3 : l.w / 2 - 1.3;
    pylon = { u, v: L.edge - 0.85, h: variant === 'flagship' ? 8.2 : 6.6, cantilever: family === 'alfamart' };
  }
  const blade = variant === 'compact' ? { u: L.su + L.sw / 2 - 0.35, v: L.front + 0.75 } : null;
  return { family, variant, through, pylon, blade, drive, terrace: variant === 'flagship' && family === 'indomaret' && L.yard >= 6 };
}

/* World yaw of a sign cabinet that faces traffic: its face normal runs along the frontage (lot u). */
export const trafficFacingNormal = fr => [fr.u[0], fr.u[1]];
