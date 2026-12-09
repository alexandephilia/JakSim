/*
 * Evidence-anchored street-food (PKL) rows that the generic generator would skip (it ignores `service` roads).
 * Each row is tied to an OSM road ID; the generator walks that road and places its own tent, motorbike and
 * night-bulb units, so NPC seating and night lighting come from the shared system.
 *
 * kk30_pi_west: Jl. Kebon Kacang 30 along the Plaza Indonesia west wall. VERIFIED by Google Street View
 * (Apr 2025, pano at -6.19345, 106.82071, headings 0/80/120): a continuous row of tarp warung on the east side
 * under large shade trees, front menu banners, glass-cabinet carts, long tables with benches, motorbikes parked
 * along the kerb. OSM carries this street as service way w1507033892. INFERRED: the row runs the length of the
 * block (Street View shows it continuing north and south of the pano). PROPOSED: 3.9 m unit pitch.
 */
export const PKL_ROWS = Object.freeze([
  { id: 'kk30_pi_west', road: 'w1507033892', side: 'east', s0: 3.5, s1End: 5.0, pitch: 3.9, motoEvery: 2 },
]);
