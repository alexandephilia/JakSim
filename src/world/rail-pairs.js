/* Neighbouring tracks on an elevated line. Twin tracks 4 m apart share one deck, one pier and one catenary portal;
   building those per track drives each track's parapet and masts into the other. Pure. */
export function trackNeighbours(lines, cell = 48) {
  const grid = new Map();
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i];
    for (let p = Math.floor((Math.min(a[0], b[0]) - 16) / cell); p <= Math.floor((Math.max(a[0], b[0]) + 16) / cell); p++)
      for (let q = Math.floor((Math.min(a[1], b[1]) - 16) / cell); q <= Math.floor((Math.max(a[1], b[1]) + 16) / cell); q++) { const k = p + ',' + q; (grid.get(k) || grid.set(k, []).get(k)).push([a, b]); }
  }
  /* signed distances along the normal to every other track within reach, nearest side first */
  return (x, z, nx, nz, reach = 16) => {
    const out = [];
    for (const [a, b] of grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []) {
      const ex = b[0] - a[0], ez = b[1] - a[1], den = nx * ez - nz * ex; if (Math.abs(den) < 1e-6) continue;
      const rx = a[0] - x, rz = a[1] - z, d = (rx * ez - rz * ex) / den, t = (rx * nz - rz * nx) / den;
      if (t < -0.001 || t > 1.001 || Math.abs(d) > reach || Math.abs(den) < 0.7 * Math.hypot(ex, ez)) continue;
      if (Math.abs(d) > 1.2 && !out.some(o => Math.abs(o - d) < 0.6)) out.push(d);
    }
    return out.sort((p, q) => p - q);
  };
}
/* Contiguous band of tracks around offset 0: [leftmost, rightmost] */
export function trackBand(offsets, gap = 7) {
  let lo = 0, hi = 0;
  for (const d of offsets.filter(v => v > 0)) if (d - hi <= gap) hi = d;
  for (const d of offsets.filter(v => v < 0).reverse()) if (lo - d <= gap) lo = d;
  return [lo, hi];
}
