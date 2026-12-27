/* Mega Kuningan towers rebuilt from evidence, 2026-12-11.
   VERIFIED: Ritz-Carlton Mega Kuningan is two 212 m / 48-floor towers (Wikipedia list of tallest buildings in Jakarta) on a
   curved cream podium with a planted roof (Google Maps photo, Jun 2026); OSM carries the towers as building:part w483409280
   and w483409281 (212 m) over the podium footprint w483409283. Noble House is 188.4 m / 32 floors (CTBUH) with a pleated
   glass skin over stone columns and a palm-and-water entry court (Google Maps photo, Nov 2025). The East is a blue glass
   office tower with a dark ribbed spine on a grey metal podium (Google Maps photo, Jul 2026); CTBUH lists "The East",
   Jakarta, at 138.2 m / 32 floors. Menara Anugrah has a grey aluminium grid with green-blue glass and a curved metal
   entrance canopy under its name in serif letters (Google Maps photo, Jul 2024).
   INFERRED: podium heights, tower footprints of The East and Noble House (inset of the OSM outline), pier spacing, crowns,
   which edge holds the Anugrah entrance (the NW face, 1.2 m from the OSM service-road drop-off; every public road is ~40 m away). */
export const MK = Object.freeze({
  ritz: 'w483409283', ritzTowers: ['w483409280', 'w483409281'], noble: 'w228911938', east: 'w657098277', anugrah: 'w483587169',
  ritzPodiumH: 19.4, ritzTowerH: 212, nobleH: 188.4, eastH: 138.2, eastPodiumH: 22, anugrahH: 100,
  anugrahEntry: [-5, 5288],
});

export const MEGA_KUNINGAN_CURATION = {
  w483409283: { n: 'The Ritz-Carlton Jakarta, Mega Kuningan', h: 212, st: 2, t: 'hotel', own: true, note: 'Dua menara 212 m / 48 lantai di atas podium krem melengkung beratap taman (Wikipedia; foto Google Maps Jun 2026).' },
  w228911938: { n: 'Noble House', h: 188.4, st: 2, t: 'office', own: true, note: 'Menara kantor 188,4 m / 32 lantai (CTBUH), kulit kaca berlipat di atas kolom batu, halaman masuk palem & kolam (foto Google Maps Nov 2025).' },
  w657098277: { n: 'The East', h: 138.2, st: 2, t: 'office', own: true, note: 'Menara kaca biru 138,2 m / 32 lantai (CTBUH) dengan tulang punggung rusuk gelap di atas podium panel logam abu (foto Google Maps Jul 2026).' },
  w483587169: { n: 'Menara Anugrah', h: 100, st: 2, t: 'office', own: true, note: 'Grid aluminium abu berkaca hijau-biru dengan kanopi logam melengkung bertuliskan Menara Anugrah (foto Google Maps Jul 2024). Tinggi dari OSM.' },
};

const signedArea = ring => { let a = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

/* Outward unit normal of each edge, independent of ring winding. */
export function outwardEdges(ring, minL = 1.2) {
  const s = signedArea(ring) > 0 ? 1 : -1, out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < minL) continue;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    out.push({ a, b, l, t, n: [s * t[1], -s * t[0]], ang: Math.atan2(t[1], t[0]) });
  }
  return out;
}

/* Evenly spaced points along each edge, pushed `off` metres outward; used for piers, mullions and fins. */
export function facadeStations(ring, step, off = 0, minL = 1.2) {
  const pts = [];
  for (const e of outwardEdges(ring, minL)) {
    const n = Math.max(1, Math.round(e.l / step));
    for (let i = 0; i < n; i++) {
      const s = i / n, x = e.a[0] + (e.b[0] - e.a[0]) * s + e.n[0] * off, z = e.a[1] + (e.b[1] - e.a[1]) * s + e.n[1] * off;
      pts.push({ x, z, ang: e.ang, n: e.n, corner: i === 0 });
    }
  }
  return pts;
}

/* The ring road around the central park (OSM w18570808, unnamed secondary). Satellite z19 (pre-2023) shows its inner
   edge lined with canopy trees over a clipped hedge and the outer edge with a granite sidewalk; species are INFERRED. */
export const MK_RING_ROAD = 'w18570808';
export const MK_VERGE_ZONE = { x: [-298, 102], z: [4795, 5195] };
const inVergeZone = ([x, z]) => x > MK_VERGE_ZONE.x[0] && x < MK_VERGE_ZONE.x[1] && z > MK_VERGE_ZONE.z[0] && z < MK_VERGE_ZONE.z[1];

const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const inPoly = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

/* roads: [{ id, w, c, l: [[x,z]...] }], blds: rings, avoid: {x:[x0,x1], z:[z0,z1]} rects another module plants. Returns verge strips and trees on both sides of the ring road,
   every one at least 1.1 m off any carriageway edge and 1.4 m (trees 3 m) off any building. */
export function planRingVerges(roads, blds, avoid = [], step = 6.5) {
  const ring = roads.find(r => r.id === MK_RING_ROAD);
  const out = { hedges: [], walks: [], trees: [] };
  if (!ring) return out;
  const near = roads.filter(r => /primary|secondary|tertiary|residential|unclassified|service/.test(r.c || '') && r.l.some(inVergeZone));
  const nearB = blds.filter(b => b.some(inVergeZone));
  const roadClear = (x, z) => { let m = Infinity; for (const r of near) for (let i = 1; i < r.l.length; i++) m = Math.min(m, segDist(x, z, r.l[i - 1], r.l[i]) - (r.w || 3) / 2); return m; };
  const bldClear = (x, z) => { let m = Infinity; for (const b of nearB) { if (inPoly(b, x, z)) return -1; for (let i = 0; i < b.length; i++) m = Math.min(m, segDist(x, z, b[i], b[(i + 1) % b.length])); } return m; };
  const half = (ring.w || 6.7) / 2;
  let n = 0;
  for (let i = 1; i < ring.l.length; i++) {
    const a = ring.l[i - 1], b = ring.l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, ang = Math.atan2(tz, tx);
    for (let t = step / 2; t < L; t += step, n++) {
      const cx = a[0] + tx * t, cz = a[1] + tz * t;
      for (const s of [1, -1]) {
        const vx = -tz * s, vz = tx * s, inner = s === 1;
        const at = k => [cx + vx * (half + k), cz + vz * (half + k)];
        const ok = ([x, z], rc, bc) => !avoid.some(Z => x > Z.x[0] - 3 && x < Z.x[1] + 3 && z > Z.z[0] - 3 && z < Z.z[1] + 3) && [-step * 0.4, 0, step * 0.4].every(q => roadClear(x + tx * q, z + tz * q) > rc && bldClear(x + tx * q, z + tz * q) > bc);
        const w = at(1.9), hdg = at(inner ? 4.1 : 4.0), tr = at(inner ? 6.6 : 5.4);
        if (ok(w, 1.1, 1.4)) out.walks.push([+w[0].toFixed(2), +w[1].toFixed(2), ang, step]);
        if (inner && ok(hdg, 2.6, 1.4)) out.hedges.push([+hdg[0].toFixed(2), +hdg[1].toFixed(2), ang, n]);
        if ((inner ? n % 2 === 0 : n % 3 === 1) && ok(tr, 3.6, 3.0)) out.trees.push([+tr[0].toFixed(2), +tr[1].toFixed(2), inner ? (n % 8 === 0 ? 'palem' : n % 6 === 2 ? 'tabebuya' : 'ketapang_tier') : 'angsana', inner ? 1.0 : 0.9]);
      }
    }
  }
  return out;
}
