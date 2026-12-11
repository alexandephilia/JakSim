/* Kyai Tapa east of Aston: pure layout data.
   VERIFIED (Google satellite 2026, Street View Nov 2024 to Apr 2025): w156926456 is Plaza Toyota with rooftop parking (OSM still says BNI 46); Gloria Suites
   has a white tower over a glazed podium with an orange portal, BCA and Domino's; FK Trisakti has white perforated bays and RS Gigi & Mulut lettering;
   Kopi Nako, Kore Padel and a zinc-fenced building site stand where the model had a Pertamina station; Dr. Susilo signs.
   INFERRED: exact furniture, parked cars, roof plant and everything hidden behind trees. */
export const PAVE_Y = 0.21, TURF_Y = 0.185;
/* x0, x1, z0, z1 */
export const PAVES = {
  gloria: [-3588, -3541, -1882, -1863.7], toyota: [-3531.5, -3491, -1885, -1869.2], hkbp: [-3482, -3448, -1886, -1867.2],
  fk: [-3407, -3352, -1893.5, -1877], mandiri: [-3814, -3780, -1873, -1848.5], nako: [-3689, -3671, -1872, -1809], kore: [-3660, -3631, -1872, -1817],
};
export const TURFS = { tsm: [-3757, -3722, -1870, -1804.5], warasLawn: [-3273, -3255, -1866, -1841], warasEast: [-3238, -3221, -1866, -1840] };
export const HALLS = [{ name: 'KORE PADEL', x: -3646, z0: -1818.5, depth: 31, half: 11.5, eave: 7, ridge: 9.4 }, { x: -3614, z0: -1769, depth: 52, half: 14.5, eave: 7.5, ridge: 9.6 }];
export const SITE = { fence: [[-3642, -1873], [-3598, -1871]], soil: [-3630, -3598, -1871, -1836] };
/* x, z, yaw */
export const CARS = [
  ...[-3583, -3578.5, -3574, -3569.5, -3560.5, -3556, -3551.5].map(x => [x, -1873.8, Math.PI / 2]),
  ...[-3527, -3522, -3517, -3500, -3495.5].map(x => [x, -1876.2, Math.PI / 2 + 0.32]),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => [-3681.2, -1843 + k * 3.1, 0]), ...[0, 1, 2, 4, 5, 7].map(k => [-3675.2, -1843 + k * 3.1, Math.PI]),
  ...[-3799, -3796.4, -3791.2].map(x => [x, -1859, Math.PI / 2]), ...[-3655, -3650.5].map(x => [x, -1866, Math.PI / 2]),
];
/* Fences and low walls: kind, from, to */
export const WALLS = [
  ['terracotta', [-3586.5, -1881.6], [-3542, -1881.6]], ['white', [-3531, -1884.6], [-3509, -1884.6]], ['white', [-3503, -1884.6], [-3491.5, -1884.6]],
  ['iron', [-3407, -1893], [-3394.5, -1893]], ['iron', [-3388.5, -1893], [-3352, -1893]], ['zinc', ...SITE.fence], ['white', [-3757, -1869.5], [-3723, -1871]],
];
export const BEDS = [[-3795, -1870.5, -0.06, 11], [-3787, -1866, -0.06, 9], [-3808, -1861, 1.5, 12], [-4193, -1836.5, -0.075, 8], [-4151.5, -1840, -0.075, 8]];
export const EXTRA = [[-3791.5, -1867.5, 'ketapang_tier', 0.75], [-3799, -1867, 'ketapang_tier', 0.75], [-3808.5, -1866, 'palem', 0.75], [-3787, -1857, 'palem', 0.75], [-4192, -1838.5, 'palem', 0.8], [-4150, -1841, 'palem', 0.8]];
export const CARTS = [-3487, -3481, -3475, -3461.5, -3456, -3450.5].map((x, i) => [x, -1889 - i * 0.35]);
export const SHELTERS = [[-3738, -1874.2, 'yellow'], [-4119.5, -1840.8, 'mosaic']];
export const SUSILO_Z = x => -1936.5 - (x + 3759) * 0.0595;
/* label, x, facade z, width, panel colour, letter colour */
export const SHOPFRONTS = [
  ['HOBESH PRINT', -3689.5, -1955, 8.6, 0x24272a, 0xd98a2b], ["O'GOOD COFFEE", -3622.8, -1960, 12.6, 0x1f5f9e, 0xe0702a], ['WAROENG STEAK', -3540.5, -1965.2, 14, 0xd9a51f, 0x2a2420],
  ['JOIWAY', -3508, -1966, 15, 0x2f9e44, 0x10240f], ['FOOM', -3484.5, -1967.4, 10, 0xe4e4de, 0x24272a],
];
