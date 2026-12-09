import * as THREE from 'three';
import { createRoadCorridorIndex, getRoadCorridorIntel, solveBuswayCarriagewayGaps } from '../road-corridor-intel.js';
import { createGroundGrammar } from './ground-grammar.js';
import { SPEC_CR, WALL_CLEARANCE_M } from '../vegetation/tree-clearance.js';

/**
 * TAMAN MAJAPAHIT: the traffic island where Jl. Majapahit curves into Jl. Medan Merdeka Barat and splits off
 * Jl. Abdul Muis, walled in by OSM w449551315 / w449670356 (east) and w497570448 / w1098599578 / w449670336 (west).
 *
 * Evidence (Google Street View on Jl. Majapahit, Apr 2025, headings 300 and 120; Jl. Abdul Muis, Oct 2018;
 * satellite imagery, 2026):
 *   VERIFIED  raised lawn behind black/white painted kanstin straight off the carriageway, no sidewalk on the island
 *   VERIFIED  tall shade canopy concentrated toward the north end, slim palms and small flowering trees along the edge
 *   VERIFIED  low clipped red-leaf hedge (pucuk merah) running along the curb on the Majapahit side
 *   INFERRED  the small flowering trees are kamboja; the species list has no kamboja, `semak_tropis` stands in
 *   UNKNOWN   any paths or monument inside the island; none is built
 * MRT Jakarta phase 2A hoarding and jersey barriers on the Majapahit carriageway (Apr 2025) are temporary works and
 * are left out.
 */
export const MAJAPAHIT_ISLAND_SEEDS = Object.freeze([
  { id: 'taman_majapahit', n: 'Taman Majapahit', x: -626, z: -1421, minArea: 2500, maxArea: 5000 },
  /* Wedge island on the Jl. Abdul Muis curve west of Taman Majapahit. Street View Jl. Abdul Muis Apr 2025: VERIFIED
     raised island, black/white kanstin, low clipped hedge filling it, one clipped topiary tree; no shade canopy. */
  /* Grass islands where Jl. Medan Merdeka Barat's busways swing into the Majapahit junction: left bare by OSM; planted
     with Monas-stock shade trees on Alex's call (in-tab check 2026-12-09). Existing ground kept, trees only. INFERRED. */
  { id: 'merdeka_barat_isle_c', n: 'Pulau Merdeka Barat', kind: 'grove', x: -520, z: -1355, maxR: 60, minArea: 120, maxArea: 600 },
  { id: 'merdeka_barat_isle_w', n: 'Pulau Merdeka Barat', kind: 'grove', x: -545, z: -1310, maxR: 60, minArea: 200, maxArea: 800 },
  { id: 'merdeka_barat_isle_e', n: 'Pulau Merdeka Barat', kind: 'grove', x: -495, z: -1370, maxR: 60, minArea: 150, maxArea: 700 },
  { id: 'merdeka_barat_isle_nw', n: 'Pulau Merdeka Barat', kind: 'grove', x: -540, z: -1360, maxR: 60, minArea: 50, maxArea: 300 },
  { id: 'majapahit_isle_s2', n: 'Pulau Majapahit', kind: 'grove', x: -580, z: -1360, maxR: 60, minArea: 200, maxArea: 800 },
  { id: 'majapahit_isle_s3', n: 'Pulau Majapahit', kind: 'grove', x: -580, z: -1380, maxR: 60, minArea: 100, maxArea: 500 },
  { id: 'abdul_muis_planter', n: 'Pulau tanaman Abdul Muis', kind: 'planter', x: -666, z: -1392, maxR: 60, minArea: 300, maxArea: 800 },
]);

/* Same stock the Monas park trees are re-picked from (trees-wind-bakes.js: mahoni, trembesi, angsana, ketapang;
   2014 replanting reports, mix INFERRED). Beringin is left out: too wide for a median. Trembesi needs >= 5 m of strip. */
const monasStock = (x, z, w = 99) => {
  const s = Math.sin(x * 71.3 + z * 29.7) * 43758.5453, q = s - Math.floor(s);
  const sp = q < 0.38 ? 7 : q < 0.62 ? 1 : q < 0.84 ? 0 : 8;
  return sp === 1 && w < 5.0 ? 0 : sp;
};

/* Jl. Majapahit corridor from the island north to Simpang Harmoni. Street View Apr 2025 (-6.16997, 106.82123,
   headings 24/90/200) and satellite: VERIFIED one raised median down the middle, busways running on both sides of it,
   the car lanes paved wide against each busway's left (roads.js); white kanstin
   faces with a yellow painted top, clipped hedge rows, and old rain trees (trembesi) whose crowns close over both
   carriageways, unbroken from the Taman Majapahit tip to just short of Simpang Harmoni (z -1762). The 2.6..4 m
   stretches get the raised strip over the asphalt roads.js paves underneath. */
export const MAJAPAHIT_MEDIAN_BOUNDS = Object.freeze({ x0: -800, x1: -500, z0: -1762, z1: -1330 });

export function planMajapahitMedians(roads, bounds = MAJAPAHIT_MEDIAN_BOUNDS, skip = null) {
  const DRIVE = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)/;
  const car = [], bus = [];
  for (const it of roads || []) {
    const r = it.r || it, pts = (it.pl && it.pl.p) || it.pts;
    if (!pts || pts.length < 2 || r.bk || r.underpass || (r.y || 0) > 0.6 || it.yfn) continue;
    // Only the corridor matters: indexing and solving every busway in the city cost ~6 s of boot.
    if (!pts.some(([x, z]) => x >= bounds.x0 - 40 && x <= bounds.x1 + 40 && z >= bounds.z0 - 40 && z <= bounds.z1 + 40)) continue;
    if (r.c === 'busway') bus.push({ id: r.id, pts, hw: (r.w || 3.6) * 0.5 });
    else if (DRIVE.test(r.c || '')) car.push({ id: r.id, c: r.c, w: r.w, pts });
  }
  const runs = solveBuswayCarriagewayGaps(bus, createRoadCorridorIndex(car), { gapMin: 2.6, gapMax: 14.0, gapMaxLeft: 14.0, step: 2.0, sides: [1] });
  const allIdx = createRoadCorridorIndex([...car, ...bus.map(b => ({ id: b.id, c: 'busway', w: b.hw * 2, pts: b.pts }))]);
  const clear = (x, z) => allIdx.minGroundEdgeClearance(x, z);
  const inB = ([x, z]) => x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1;
  const kept = [];
  const taken = [];
  for (const run of runs) {
    let cur = null;
    for (let k = 0; k < run.mids.length; k++) {
      const m = run.mids[k];
      const dup = taken.some(t => Math.hypot(t[0] - m[0], t[1] - m[1]) < 1.6);
      if (!inB(m) || dup || (skip && skip(m[0], m[1]))) { if (cur && cur.mids.length >= 3) kept.push(cur); cur = null; continue; }
      if (!cur) cur = { busId: run.busId, roadId: run.roadId, mids: [], widths: [] };
      cur.mids.push(m); cur.widths.push(run.widths[k]);
    }
    if (cur && cur.mids.length >= 3) kept.push(cur);
    for (const r of kept) for (const m of r.mids) taken.push(m);
  }
  const trees = [], hedge = [];
  for (const r of kept) {
    let acc = 5.0;
    for (let k = 1; k < r.mids.length; k++) {
      const a = r.mids[k - 1], b = r.mids[k], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / (seg || 1), nz = (b[0] - a[0]) / (seg || 1);
      acc += seg;
      const w = r.widths[k];
      // Trunk needs ~1.2 m of lawn each side; crowns are meant to close over the carriageways as on site.
      if (acc >= 7.5 && w >= 2.8) {
        acc = 0;
        if (clear(b[0], b[1]) >= 1.1 && trees.every(t => Math.hypot(t[0] - b[0], t[1] - b[1]) >= 6.0)) {
          const sp = monasStock(b[0], b[1], w);
          trees.push([b[0], b[1], sp, sp === 1 ? 0.84 : 0.92]);
        }
      }
      for (const sd of [1, -1]) {
        const off = w * 0.5 - 0.85;
        if (off < 1.2) continue;
        for (let t = 0; t < seg; t += 0.9) {
          const u = t / (seg || 1);
          const hx = a[0] + (b[0] - a[0]) * u + nx * off * sd, hz = a[1] + (b[1] - a[1]) * u + nz * off * sd;
          if (clear(hx, hz) >= 0.55) hedge.push([hx, hz]);
        }
      }
    }
  }
  return { runs: kept, trees, hedge };
}

/** Trees on the centerline between two busways (`aId`, `bId`) for z in [z0, z1]: every ~8 m where the strip is at
 *  least `minGap` wide and the trunk keeps `trunkClear` m from every road. */
export function planBuswayMedianTrees(roads, roadIdx, { aId, bId, z0, z1, minGap = 2.4, trunkClear = 1.1 }) {
  const get = id => { const it = (roads || []).find(q => (q.r || q).id === id); return it ? { r: it.r || it, pts: (it.pl && it.pl.p) || it.pts } : null; };
  const A = get(aId), B = get(bId);
  if (!A || !B || !roadIdx) return [];
  const hwA = (A.r.w || 3.6) * 0.5, hwB = (B.r.w || 3.6) * 0.5, trees = [];
  let lastZ = Infinity;
  for (let i = 0; i < A.pts.length - 1; i++) {
    const [ax, az] = A.pts[i], [bx, bz] = A.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let t = 0; t < L; t += 1.0) {
      const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L;
      if (z < z0 || z > z1 || Math.abs(z - lastZ) < 8) continue;
      let best = null;
      for (let k = 0; k < B.pts.length - 1; k++) {
        const [cx, cz] = B.pts[k], [dx, dz] = B.pts[k + 1], ex = dx - cx, ez = dz - cz, l2 = ex * ex + ez * ez || 1;
        const u = Math.max(0, Math.min(1, ((x - cx) * ex + (z - cz) * ez) / l2)), px = cx + ex * u, pz = cz + ez * u, d = Math.hypot(px - x, pz - z);
        if (!best || d < best[2]) best = [px, pz, d];
      }
      if (!best || best[2] - hwA - hwB < minGap) continue;
      const f = (hwA + (best[2] - hwA - hwB) * 0.5) / best[2];
      const mx = x + (best[0] - x) * f, mz = z + (best[1] - z) * f;
      if (roadIdx.minGroundEdgeClearance(mx, mz) < trunkClear) continue;
      trees.push([mx, mz, monasStock(mx, mz, best[2] - hwA - hwB), 0.9]);
      lastZ = z;
    }
  }
  return trees;
}

export function planMajapahitIsland(roadIntel, seed) {
  const island = roadIntel ? roadIntel.traceRoadIsland(seed.x, seed.z, { cell: 1.0, pad: 0.3, maxR: 140 }) : null;
  if (!island || island.area < seed.minArea || island.area > seed.maxArea) return null;
  const { x0, z0, cell, n, f, mask } = island;
  // Satellite: the island's thin north tail where the lanes merge is a hatched asphalt gore, not lawn. Keep only
  // ground within `grow` of somewhere at least ~5.6 m wide; the rest becomes `gore` cells (mask 3).
  // Only true slivers (under ~3 m of lawn) become asphalt; the long tail stays planted (Alex, Street View check).
  const coreF = 1.2, grow = 2;
  const keep = new Uint8Array(n * n);
  for (let j = island.j0; j <= island.j1; j++) for (let i = island.i0; i <= island.i1; i++) {
    const k = j * n + i;
    if (mask[k] !== 1 || f[k] < coreF) continue;
    for (let b = -grow; b <= grow; b++) for (let a = -grow; a <= grow; a++) if (a * a + b * b <= grow * grow) keep[k + b * n + a] = 1;
  }
  const gore = [];
  let area = 0;
  for (let j = island.j0; j <= island.j1; j++) for (let i = island.i0; i <= island.i1; i++) {
    const k = j * n + i;
    if (mask[k] !== 1) continue;
    if (keep[k]) { area += cell * cell; continue; }
    mask[k] = 3;
    gore.push([x0 + i * cell, z0 + j * cell]);
  }
  island.area = area;
  const fAt = (x, z) => {
    const gi = (x - x0) / cell, gj = (z - z0) / cell, i = Math.floor(gi), j = Math.floor(gj);
    if (i < island.i0 || j < island.j0 || i >= island.i1 || j >= island.j1) return -1;
    const u = gi - i, v = gj - j;
    const fv = (a, b) => (mask[b * n + a] === 1 ? f[b * n + a] : -0.02);
    return (fv(i, j) * (1 - u) + fv(i + 1, j) * u) * (1 - v) + (fv(i, j + 1) * (1 - u) + fv(i + 1, j + 1) * u) * v;
  };
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  let zMin = Infinity, zMax = -Infinity;
  for (let j = island.j0; j <= island.j1; j++) for (let i = island.i0; i <= island.i1; i++) {
    if (mask[j * n + i] !== 1) continue;
    const z = z0 + j * cell;
    if (z < zMin) zMin = z; if (z > zMax) zMax = z;
  }

  const trees = [];
  const ok = (x, z, r) => trees.every(t => Math.hypot(t[0] - x, t[1] - z) >= r + t[4]);
  const planter = seed.kind === 'planter';
  if (planter) {
    // Topiary: the widest spots of the wedge, at least 9 m apart, at most three.
    const spots = [];
    for (let j = island.j0; j <= island.j1; j++) for (let i = island.i0; i <= island.i1; i++) {
      const k = j * n + i;
      if (mask[k] === 1 && f[k] >= 2.4) spots.push([x0 + i * cell, z0 + j * cell, f[k]]);
    }
    spots.sort((a, b) => b[2] - a[2]);
    for (const [x, z] of spots) {
      if (trees.length >= 3) break;
      if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 9)) continue;
      trees.push([x, z, 15, 1.05 + hash(x, z) * 0.15, 1.2]);
    }
  }
  // Shade canopy: denser toward the north end (smaller z), open lawn toward the southern junction tip.
  if (!planter) for (let gz = zMin + 4; gz <= zMax - 4; gz += 7.5) {
    for (let gx = x0 + island.i0 * cell + 4; gx <= x0 + island.i1 * cell - 4; gx += 7.5) {
      const x = gx + (hash(gx, gz) - 0.5) * 4.0, z = gz + (hash(gz, gx) - 0.5) * 4.0;
      const north = (zMax - z) / Math.max(1, zMax - zMin);
      if (hash(x * 0.37, z * 0.53) > 0.25 + north * 0.7) continue;
      const sp = monasStock(x, z);
      const sc = 0.86 + hash(x, z * 1.3) * 0.22;
      const reach = SPEC_CR[sp] * sc;
      if (fAt(x, z) < reach + WALL_CLEARANCE_M) continue;
      if (!ok(x, z, reach * 0.8)) continue;
      trees.push([x, z, sp, sc, reach * 0.8]);
    }
  }
  // Tail spine: where the island narrows into the median, one Monas-stock tree every ~8 m on the line farthest from
  // both roads. Trunks keep >= 1.1 m of lawn; crowns lean over the lanes as on site.
  if (!planter) {
    const grove = seed.kind === 'grove';
    let lastZ = Infinity;
    for (let j = island.j1; j >= island.j0; j--) {
      let best = -1, bf = 0;
      for (let i = island.i0; i <= island.i1; i++) { const k = j * n + i; if (mask[k] === 1 && f[k] > bf) { bf = f[k]; best = i; } }
      if (best < 0 || bf < 1.1 || (!grove && bf > 6)) continue;
      const x = x0 + best * cell, z = z0 + j * cell;
      if (Math.abs(lastZ - z) < (grove ? 7 : 8)) continue;
      if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 6)) continue;
      const sp = monasStock(x, z, bf * 2);
      trees.push([x, z, sp, 0.86 + hash(x, z) * 0.12, 1.2, 'tail']);
      lastZ = z;
    }
  }
  // Edge ring: slim palms alternating with small flowering trees, set back behind the hedge.
  const edge = [];
  for (let j = island.j0; j <= island.j1; j += 2) for (let i = island.i0; i <= island.i1; i += 2) {
    const x = x0 + i * cell, z = z0 + j * cell, fv = fAt(x, z);
    if (fv >= 2.6 && fv <= 3.4) edge.push([x, z]);
  }
  edge.sort((a, b) => Math.atan2(a[1] - seed.z, a[0] - seed.x) - Math.atan2(b[1] - seed.z, b[0] - seed.x));
  let lastAng = -Infinity, k = 0;
  if (!planter && seed.kind !== 'grove') for (const [x, z] of edge) {
    const ang = Math.atan2(z - seed.z, x - seed.x);
    if (ang - lastAng < 0.16) continue;
    const sp = (k++ & 1) ? 15 : 3;
    const sc = sp === 3 ? 0.9 + hash(x, z) * 0.15 : 0.95 + hash(z, x) * 0.2;
    const reach = SPEC_CR[sp] * sc;
    if (fAt(x, z) < Math.min(reach, 2.4) + WALL_CLEARANCE_M) continue;
    if (!ok(x, z, reach * 0.7)) continue;
    trees.push([x, z, sp, sc, reach * 0.7]);
    lastAng = ang;
  }

  // Continuous clipped hedge along the curb, 0.9 m in, a plant every 0.85 m of contour.
  const hedge = [];
  for (let gj = island.j0 * 2; gj <= island.j1 * 2; gj++) for (let gi = island.i0 * 2; gi <= island.i1 * 2; gi++) {
    const x = x0 + gi * cell * 0.5, z = z0 + gj * cell * 0.5, fv = fAt(x, z);
    // A planter island is hedge right across; a park keeps one ring at the curb.
    if (fv < 0.75 || (planter ? fv > 2.2 : fv > 1.05)) continue;
    if (hedge.some(h => Math.hypot(h[0] - x, h[1] - z) < 0.85)) continue;
    hedge.push([x, z]);
  }
  return { island, trees, hedge, fAt, gore };
}

export function initMajapahitIslandPark(ctx) {
  const roadIntel = getRoadCorridorIntel(ctx);
  if (!roadIntel || typeof roadIntel.traceRoadIsland !== 'function') return;
  const gg = createGroundGrammar(ctx);
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  const islands = MAJAPAHIT_ISLAND_SEEDS.map(seed => ({ seed, plan: planMajapahitIsland(roadIntel, seed) })).filter(o => o.plan);
  // A median sample inside an island's lawn would cut a curb through it.
  const onIsland = (x, z) => islands.some(o => o.plan.fAt(x, z) > -1.0);
  const med = planMajapahitMedians(ctx.ROADS, MAJAPAHIT_MEDIAN_BOUNDS, onIsland);
  const medFid = ctx.addFeat ? ctx.addFeat('m', { id: 'majapahit_median', n: 'Median Jl. Majapahit', t: 'streetscape', h: 1 }, [-690, -1560], 8) : -1;
  for (const run of med.runs) gg.emitRaisedMedianStrip(run, { fid: medFid, yTop: 0.74 });
  for (const [x, z, sp, sc] of med.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4, 0.74]);
  for (let h = 0; h < med.hedge.length; h++) {
    const [x, z] = med.hedge[h];
    const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    window.__EXTRA_SHRUBS.push([x, 0.74, z, q * 6.28, 1.3, 0.66, 1.2, 0.16 + q * 0.05, 0.4 + q * 0.08, 0.14]);
  }
  /* North end of the Jl. Medan Merdeka Barat busway median, where the two Koridor 1 lanes swing apart into the junction
     (Alex, in-tab 2026-12-09: was bare lawn). Below z -1310 the stage-0 median trees already carry the Monas stock. */
  for (const [x, z, sp, sc] of planBuswayMedianTrees(ctx.ROADS, roadIntel, { aId: 'w449670336', bId: 'w1239781921', z0: -1370, z1: -1300 })) {
    ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4]);
  }
  for (const { seed, plan } of islands) {
    if (seed.kind === 'grove') {
      // Trees only, on the island's existing ground.
      for (const [x, z, sp, sc] of plan.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4]);
      continue;
    }
    const fid = ctx.addFeat ? ctx.addFeat('m', { id: seed.id, n: seed.n || seed.id, t: 'park', h: 1 }, [seed.x, seed.z], 8) : -1;
    const lawn = gg.emitTrafficIslandLawn(plan.island, { fid });
    if (plan.gore.length) {
      // Flat asphalt under the trimmed tail so the lanes merge across it; y sits under every arterial ribbon.
      const P = [], c = plan.island.cell * 0.5 + 0.35, y = 0.45;
      for (const [x, z] of plan.gore) P.push(x - c, y, z - c, x - c, y, z + c, x + c, y, z + c, x - c, y, z - c, x + c, y, z + c, x + c, y, z - c);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      ctx.LMK.put(gg.matDriveAsphalt, g, fid, { keepMacro: true });
    }
    if (!lawn) continue;
    const y = lawn.yTop;
    for (const [x, z, sp, sc] of plan.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4, y]);
    for (let h = 0; h < plan.hedge.length; h++) {
      const [x, z] = plan.hedge[h];
      const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      // Pucuk merah flushes maroon at the clipped top and reads dark green below; long runs of each.
      const red = Math.floor(h / 14) % 3 !== 2;
      window.__EXTRA_SHRUBS.push([x, y, z, q * 6.28, 1.45, 0.7, 1.3, red ? 0.42 + q * 0.06 : 0.17, red ? 0.12 : 0.38 + q * 0.06, red ? 0.1 : 0.14]);
    }
  }
}
