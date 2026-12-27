function packedBounds(flat, scale, out) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < flat.length; i += 2) {
    const x = flat[i] * scale, z = flat[i + 1] * scale;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  out.x0 = x0; out.x1 = x1; out.z0 = z0; out.z1 = z1;
  return out;
}

// Repeated forecourt probes need the signed distance to the asphalt edge.
// A wide road can beat a closer centreline, so prune using each segment's width.
export function roadEdgeDistance(roads, exclude) {
  const segments = [];
  for (const { r, pl } of roads) {
    const hw = (r.w || 6) * 0.5, optional = exclude?.(r);
    for (let i = 1; i < pl.p.length; i++) {
      const [x, z] = pl.p[i - 1], [bx, bz] = pl.p[i];
      const dx = bx - x, dz = bz - z;
      segments.push({ x, z, dx, dz, hw, optional, l2: dx * dx + dz * dz || 1,
        left: Math.min(x, bx), right: Math.max(x, bx), top: Math.min(z, bz), bottom: Math.max(z, bz) });
    }
  }
  return (x, z, filtered = false) => {
    let best = 1e9;
    for (const s of segments) {
      if (filtered && s.optional) continue;
      const radius = best + s.hw;
      if (radius < 0 || x < s.left - radius || x > s.right + radius ||
          z < s.top - radius || z > s.bottom + radius) continue;
      const t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l2));
      const d = Math.hypot(s.x + s.dx * t - x, s.z + s.dz * t - z) - s.hw;
      if (d < best) best = d;
    }
    return best;
  };
}

// Keep the source order and whole outer ring, even when no vertex lies in the box.
export function* collectLocalFootprints({ REC, Qd, pts2 }, left, top, right, bottom, visit) {
  const bounds = {};
  let count = 0;
  for (const b of REC.b || []) {
    if ((++count & 511) === 0) yield;
    const flat = b?.r?.[0];
    if (!flat) continue;
    if (b._bb) {
      const [x0, z0, x1, z1] = b._bb;
      if (x1 >= left && x0 <= right && z1 >= top && z0 <= bottom) visit(b, pts2(flat), x0, x1, z0, z1);
      continue;
    }
    const decoded = Qd > 0 ? null : pts2(flat);
    const { x0, x1, z0, z1 } = decoded
      ? packedBounds(decoded.flat(), 1, bounds) : packedBounds(flat, Qd, bounds);
    if (x1 < left || x0 > right || z1 < top || z0 > bottom) continue;
    visit(b, decoded || pts2(flat), x0, x1, z0, z1);
  }
}

// Test packed bounds before decoding pairs. Never clip a crossing road: the
// distance from its original start sets the phase of trees and street furniture.
export function* regionalInputs({ REC, pts2, Qd }, zones, { lotTypes = /^(pa|pi|pv|wa)$/, anchors, keepRoad } = {}) {
  const roads = [], blds = [], lots = [], rings = anchors && new Map();
  const bounds = {};
  function nearby(flat, margin) {
    if (!(Qd > 0)) return true;
    const { x0, x1, z0, z1 } = packedBounds(flat, Qd, bounds);
    for (const zone of zones) {
      if (x1 >= zone.x[0] - margin && x0 <= zone.x[1] + margin &&
          z1 >= zone.z[0] - margin && z0 <= zone.z[1] + margin) return true;
    }
    return false;
  }
  let count = 0;
  for (const r of REC.r) {
    if ((++count & 511) === 0) yield;
    if (!r.p) continue;
    const w = r.w || 3;
    if (nearby(r.p, Math.max(200, w / 2 + 16)) || keepRoad?.(r)) roads.push({ id: r.id, w, c: r.c, n: r.n, l: pts2(r.p) });
  }
  for (const b of REC.b) {
    if ((++count & 511) === 0) yield;
    // clearance() uses buildings within 60 m. Named anchors may be outside.
    const local = b.r[0].length >= 6 && nearby(b.r[0], 60);
    if (!local && !anchors?.has(b.id)) continue;
    const ring = pts2(b.r[0]);
    if (local) blds.push(ring);
    if (anchors?.has(b.id)) rings.set(b.id, ring);
  }
  if (lotTypes) for (const a of REC.a) {
    if ((++count & 511) === 0) yield;
    if (lotTypes.test(a.t) && nearby(a.r[0], 60)) lots.push(pts2(a.r[0]));
  }
  return { roads, blds, lots, rings };
}
