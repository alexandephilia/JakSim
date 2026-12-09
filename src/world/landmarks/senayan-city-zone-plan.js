/**
 * Pure-data spatial plan & Stage-0 tree exclusion rects for the Senayan City Precinct.
 *
 * Imported by:
 *  - `src/world/vegetation/trees-wind-bakes.js` (Stage-0 suppression so zero random pink/orange
 *    confetti trees or wide beringin/trembesi spawn on Senayan City sidewalks, medians, or plazas)
 *  - `src/world/landmarks/senayan-gbk-dpr.js`
 *  - `src/world/landmarks/senayan-asia-afrika-corridor.js`
 *  - `src/world/landmarks/senayan-city-zone.js`
 *  - `tests/senayan-city-zone.test.mjs`
 *
 * Zero Three.js or DOM imports so tests and Stage-0 tree filtering stay fast and pure.
 */

/**
 * Stage-0 tree exclusion rectangles `[x0, x1, z0, z1]` covering Senayan City's curated
 * roadways, sidewalks, medians, forecourts, "The Space" north event plaza, and the
 * BINUS / Moestopo / SPBU / Pintar Campus frontage (preserving Senayan Golf fairways NW!).
 */
export const SENAYAN_CITY_NO_TREE_RECTS = Object.freeze([
  // 1) "The Space" north event plaza & Senayan City north access road
  [-3455, -3250, 4700, 4764],
  // 2) Senayan City west curved service road, concave ramp bay & west gatehouses (clear of golf fairways!)
  [-3502, -3402, 4758, 4936],
  // 3) Senayan City east forecourt, drop-off driveway, fountain plaza & Jl. Asia Afrika corridor (incl. NE Panin corner!)
  [-3304, -3216, 4668, 4985],
  // 4) Senayan City south valet canopies, SE ramp & Jl. Simprug Golf II dual-carriageway + median
  [-3502, -3242, 4903, 4986],
  // 5) South Hang Lekir I campus & commercial apron (Moestopo, BINUS JWC, SPBU 34.102.06, Pintar Campus)
  [-3508, -3308, 4982, 5054],
]);

/**
 * Stage-0 tree exclusion rectangles `[x0, x1, z0, z1]` covering Cork & Screw Country Club,
 * The MAJ / Senayan National Golf Club Clubhouse + Roundabout + 3-Island Parking +
 * `SENAYAN AVENUE by Ottolima` Twin-Wing Main Gate, Driving Range teal turf, & Midaz Pavilion.
 * Curated Stage-1 trees (`EXTRA_TREES` protMode=2) still render cleanly around these zones.
 */
export const SENAYAN_GOLF_NO_TREE_RECTS = Object.freeze([
  // 0) Full Senayan National Golf Club, North Ponds & ACTA Parkland interior:
  //    suppresses random Stage-0 pink/orange confetti trees inside fairways, cart paths, ponds, & fences;
  //    curated Stage-1 collision-free tropical golf tree corridors (`EXTRA_TREES` protMode=2) populate all rough spines!
  [-3618, -3250, 3626, 4892],
  // 1) Senayan Golf Driving Range teal synthetic turf & tilted 2F Tee-Bay Pavilion (clears full rotated roof!)
  [-3432, -3358, 4544, 4752],
  // 2) Cork & Screw L-Pavilion, NW Pool Island, Lawn Terrace, Practice Green, East Valet & Coffered Arrival
  [-3318, -3254, 4612, 4700],
  // 3) The MAJ Clubhouse, Real Roundabout Fountain, 3-Island Herringbone Parking & Senayan Avenue Gate
  [-3406, -3254, 4484, 4572],
  // 4) Midaz Senayan Golf Lakeside Pavilion & Waterside Deck
  [-3368, -3344, 4674, 4718],
]);

/**
 * Satellite-verified Senayan City 7-zone rooftop layout (`SAT-SC-01..05`).
 * Coordinates live strictly inside `w48036723` and stay strictly clear of tower footprints
 * (`w1408408526` SCTV, `w1408408527` Panin, `w1335039740` Residence).
 */
export const SENCY_ROOF_ZONES = Object.freeze({
  // Oval tensile atrium dome & surrounding circular concrete deck (`SAT-SC-01`)
  ovalDome: Object.freeze({ cx: -3360.0, cz: 4838.0, rx: 18.6, rz: 11.8, deckRx: 25.4, deckRz: 22.8 }),
  // North dual-lined tennis + basketball court (`w1408408525`, `SAT-SC-01`)
  sportsCourt: Object.freeze({ cx: -3344.25, cz: 4799.0, w: 35.6, d: 16.4 }),
  // North-East weathered concrete roof deck south of Panin Tower (`SAT-SC-01`, `SAT-SC-03`)
  neDeck: Object.freeze({ cx: -3307.0, cz: 4800.5, w: 34.0, d: 34.0 }),
  // East-Central standing-seam cream atrium hall (`SAT-SC-01`)
  eastHall: Object.freeze({ cx: -3321.5, cz: 4838.0, w: 29.0, d: 34.5, h: 2.1 }),
  // South-Central cream hall & adjacent dark concrete MEP patch (`SAT-SC-01`, `SAT-SC-05`)
  southCentralHall: Object.freeze({ cx: -3368.5, cz: 4868.5, w: 28.0, d: 18.0, h: 2.2 }),
  southCentralMep: Object.freeze({ cx: -3344.5, cz: 4868.5, w: 17.5, d: 18.0 }),
  // South-West massive Cinema XXI / Ballroom panelized roof hall (`SAT-SC-05`)
  cinemaXxi: Object.freeze({ cx: -3410.5, cz: 4875.5, w: 43.0, d: 44.0, h: 4.1 }),
  // South-East cooling tower & condenser chiller yard (`SAT-SC-01`, `SAT-SC-04`)
  chillerYard: Object.freeze({ cx: -3317.5, cz: 4872.5, w: 29.5, d: 28.5 }),
  // North-West Residence Resort Pool Garden (`SAT-SC-02`)
  resortGarden: Object.freeze({
    medallion: Object.freeze({ cx: -3367.5, cz: 4790.5, r: 4.6 }),
    cabana: Object.freeze({ cx: -3398.5, cz: 4805.0, w: 5.2, d: 16.0 }),
    pool: Object.freeze({ cx: -3378.5, cz: 4807.5, rx: 11.2, rz: 5.6 }),
  }),
});

/**
 * "The Space (Mall Senayan City)" trapezoidal concrete event plaza & twin concave white
 * hyperbolic-paraboloid tensile sail canopies (`SAT-SC-03`, `step_14.png`).
 */
export const THE_SPACE_PLAZA = Object.freeze({
  // Polygon strictly inside `x = -3326..-3260, z = 4706..4756`, clear of Jl. Asia Afrika & north road
  polygon: Object.freeze([
    [-3319.0, 4710.0],
    [-3263.5, 4710.0],
    [-3263.5, 4746.5],
    [-3327.0, 4746.5],
  ]),
  sails: Object.freeze([
    { cx: -3265.2, cz: 4714.5, size: 11.2, hLow: 4.2, hHigh: 6.4 },
    { cx: -3265.2, cz: 4739.5, size: 11.2, hLow: 4.2, hHigh: 6.4 },
    { cx: -3280.2, cz: 4745.2, size: 5.2,  hLow: 3.1, hHigh: 4.4 },
  ]),
  // Light sage-green pitched roof Senayan Golf / Space north pavilion (`SAT-SC-03` top)
  // Strictly south of Cork & Screw Country Club (`w493602953`, mxZ = 4698.0 -> +3.1 m clean gap!)
  northPavilion: Object.freeze({ cx: -3293.0, cz: 4704.8, w: 40.0, d: 7.2, h: 5.0 }),
});

/**
 * Kali Grogol road bridges directly west & southwest of Senayan City (`OSM ly=1` verified!).
 */
export const KALI_GROGOL_BRIDGES = Object.freeze([
  { id: 'w498447364', name: 'Jembatan Kali Grogol · Jl. Terusan Hang Lekir V', ax: -3526.0, az: 4925.5, bx: -3512.0, bz: 4929.5, width: 9.2 },
  { id: 'w507454268', name: 'Jembatan Kali Grogol · Jl. Terusan Hang Lekir I', ax: -3510.5, az: 5046.5, bx: -3501.5, bz: 5046.5, width: 10.6 },
]);

/**
 * Verified Jl. Simprug Golf II dual-carriageway central median spine (`w116831390` north vs `w566697283` south,
 * stopping cleanly west of U-turn `w566697287` at `x = -3284` and east of west loop `x = -3479`).
 */
export const SIMPRUG_MEDIAN_SPINE = Object.freeze({
  xStart: -3474.0,
  xEnd: -3286.0,
  zAt: (x) => {
    const t = Math.max(0, Math.min(1, (x - (-3474.0)) / ((-3286.0) - (-3474.0))));
    // Exact mid-point between w116831390 (4935.5..4948.5) and w566697283 (4964.0..4968.2)
    return 4949.8 + t * 8.6;
  },
  halfWidthAt: (x) => {
    const t = Math.max(0, Math.min(1, (x - (-3474.0)) / ((-3286.0) - (-3474.0))));
    // Wider at west end (between diverging carriageways), tapering gracefully toward Asia Afrika U-turn
    return 5.4 - t * 1.4;
  },
});
