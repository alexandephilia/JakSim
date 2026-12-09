/**
 * Stadion Utama Gelora Bung Karno (OSM r9474954) bowl plan, shared by the builder in
 * `senayan-gbk-dpr.js` and `tests/sugbk-stadium.test.mjs`.
 *
 * Evidence (2026-12-09):
 *  - VERIFIED Google Maps satellite 2026: bowl and pitch long axis run N-S with the OSM
 *    footprint; terracotta track + apron incl. both D-zones; striped pitch; white ring roof
 *    with dense radial ribs; Jl. Lingkar Gelora around the plinth.
 *  - VERIFIED en.wikipedia "Gelora Bung Karno Stadium": pitch 105 x 68 m.
 *  - VERIFIED Medcom / Setkab 2018: Temu Gelang roof form kept (cagar budaya), only its steel
 *    supports strengthened; single flip-up seats since the 2016-2018 renovation.
 *  - INFERRED (satellite pixel measure, about +-3 m): stand front semi-axes 92 x 64 m,
 *    roof opening 97 x 67 m.
 *  - UNKNOWN: seat colour pattern, exact roof wave amplitude, exterior ramp count.
 *
 * Semi-axes are along the stadium frame: u = long (N-S) axis, v = short axis.
 */
export const SUGBK_PLAN = Object.freeze({
  id: 'r9474954',
  pitchOsmId: 'w403720841',
  outer: [158, 132],
  standFront: [92, 64],
  roofInner: [97, 67],
  ribs: 96,
  /* Turf stops 0.3 m past the lines: with a standard oval the pitch corner (52.8, 34.5) is the
     largest that stays inside the 36.5 m kerb arc, so the D-zones read as terracotta (VERIFIED satellite). */
  pitch: { L: 105, W: 68, turfL: 105.6, turfW: 69 },
  markW: 0.22,
  laneLineW: 0.14,
  /* IAAF standard 400 m track: 84.39 m straights, 36.5 m inner radius, 8 lanes x 1.22 m */
  track: { halfStraight: 42.195, r0: 36.5, lanes: 8, laneW: 1.22 },
  /* Field stack: tops that overlap in plan sit >= 4 cm apart (geo-audit flags same-facing planes < 3 cm),
     and each layer is embedded <= 5 cm into the one below (audit contact tolerance 8 cm). */
  y: {
    plinthTop: 0.40,
    apronTop: 0.48,
    laneLineTop: 0.53,
    turfTop: 0.58,
    markTop: 0.625,
  },
  embed: 0.05,
  /* Stepped tiers as offsets (m) from the stand front; seat colours UNKNOWN, kept red-white-red. */
  tiers: [
    { d0: 0, d1: 18, y0: 1.2, y1: 8.0, seat: 'R' },
    { d0: 18, d1: 34, y0: 8.6, y1: 16.0, seat: 'W' },
    { d0: 34, d1: 47, y0: 16.6, y1: 24.4, seat: 'R' },
  ],
  /* Ring-road-safe site, as fractions k of the outer semi-axes (Jl. Lingkar Stadion sits at k 1.07..1.11,
     the jogging/cycle loop at k 1.22..1.38, both measured from the extract). */
  plaza: { plinthK: 1.045, ringInK: 1.135, ringOutK: 1.205, ringTop: 0.14, lampK: 1.150, gateK: 1.180 },
  /* Perimeter facade, VERIFIED Street View east side (Mar 2018): open colonnade of slender light concrete columns,
     four open concourse slabs with steel railings, a deep ring beam, then the exposed triangulated steel truss of the
     Temu Gelang roof fanning out to a white fascia; low white gate pavilions with red sign bands at grade; Garuda
     Pancasila on the east concourse face. Radial offsets are outward-positive from the outer ellipse (m).
     INFERRED: column count = rib count (one rib per column), slab heights, pavilion positions (pairs at the four axes). */
  facade: {
    /* Columns stand just outside the slab edge (5 cm contact) and carry the ring beam; geo-audit treats >0.30 m embeds as clipping. */
    cols: 96, colOff: 0.55, colDepth: 1.6, colW: 0.9,
    slabOut: -0.2, slabIn: -7.55, slabT: 0.45, levels: [4.6, 9.2, 13.8, 18.4], railH: 1.05,
    backOut: -7.5, backIn: -9.0, backTop: 24.4,
    beamOut: 1.3, beamIn: -1.0, beamY: [22.6, 24.6],
    fasciaOut: 3.9, fasciaIn: 3.35, fasciaDrop: 0.9,
  },
  pavilion: { off: 3.4, depth: 4.0, width: 14, height: 3.6, tangentialOffset: 26 },
});

/** Point on the track oval (stadium shape) at perimeter parameter t in [0,1) for radius r. */
export function trackOvalPoint(t, r, halfStraight = SUGBK_PLAN.track.halfStraight) {
  const a = halfStraight;
  const straight = 2 * a, arc = Math.PI * r, per = 2 * (straight + arc);
  let s = ((t % 1) + 1) % 1 * per;
  if (s < straight) return [-a + s, -r];
  s -= straight;
  if (s < arc) { const th = -Math.PI / 2 + s / r; return [a + Math.cos(th) * r, Math.sin(th) * r]; }
  s -= arc;
  if (s < straight) return [a - s, r];
  s -= straight;
  const th = Math.PI / 2 + s / r;
  return [-a + Math.cos(th) * r, Math.sin(th) * r];
}

const segClear = (roads, x, z, pad) => {
  for (const r of roads) {
    const p = r.p, hw = r.w / 2 + pad;
    for (let i = 0; i + 1 < p.length; i++) {
      const ax = p[i][0], az = p[i][1], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const ex = ax + dx * t - x, ez = az + dz * t - z;
      if (ex * ex + ez * ez < hw * hw) return false;
    }
  }
  return true;
};

/**
 * Plaza ring arcs, lamp and gate angles that keep clear of every mapped road/path crossing the ring
 * (Jl. Lingkar Stadion spokes, Jalan Plaza Selatan, gate service roads).
 * @param {Array<{p: Array<[number,number]>, w: number}>} roads  world-space polylines with width
 * @param {(du: number, dv: number) => [number, number]} P  stadium frame (u = long axis)
 */
export function sugbkPlazaLayout(roads, P) {
  const PZ = SUGBK_PLAN.plaza, [rxO, rzO] = SUGBK_PLAN.outer, N = 720;
  const [ox, oz] = P(0, 0);
  const near = roads.filter((r) => r.p.some(([x, z]) => Math.hypot(x - ox, z - oz) < 270));
  const at = (k, th) => P(Math.cos(th) * rxO * k, Math.sin(th) * rzO * k);
  const ok = new Array(N);
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    ok[i] = [PZ.ringInK, (PZ.ringInK + PZ.ringOutK) / 2, PZ.ringOutK].every((k) => segClear(near, ...at(k, th), 0.8));
  }
  const runs = [];
  if (ok.every(Boolean)) runs.push([0, Math.PI * 2]);
  else {
    const start = ok.findIndex((v, i) => !v && ok[(i + 1) % N]);
    for (let s = 0; s < N; s++) {
      const i = (start + 1 + s) % N;
      if (!ok[i]) continue;
      let j = i, n = 0;
      while (ok[(j + 1) % N] && n < N) { j = (j + 1) % N; n++; }
      if (n >= 2) runs.push([(i / N) * Math.PI * 2, ((i + n) / N) * Math.PI * 2]);
      s += n;
    }
  }
  const lamps = [], gates = [];
  for (let k = 0; k < 48; k++) {
    const th = (k / 48) * Math.PI * 2;
    if (segClear(near, ...at(PZ.lampK, th), 1.0)) lamps.push(th);
    if (k % 4 === 0) {
      const tg = th + Math.PI / 48;
      if (segClear(near, ...at(PZ.gateK, tg), 4.2)) gates.push(tg);
    }
  }
  return { runs, lamps, gates };
}
