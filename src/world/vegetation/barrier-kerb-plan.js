/* OSM barrier ways are often a few coarse vertices chorded across a curving street (Jl. Majapahit's fence runs 180 m in one
   straight segment and cuts 1 to 3 m into the carriageway). Fences belong behind the kerb, so each way is resampled and every
   sample that lands on a car carriageway is pushed out to the kerb line when the fence runs along the road, or dropped when it
   crosses it (the gap is the real opening). */
export const CAR_CLASS = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/;
export const KERB = { clear: 0.45, step: 2, along: 0.7 };

const near = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
  const px = a[0] + dx * t, pz = a[1] + dz * t, L = Math.sqrt(L2);
  return { d: Math.hypot(x - px, z - pz), px, pz, tx: dx / L, tz: dz / L };
};

/* roads: [{ w, l: [[x,z],...] }] car carriageways only. Returns the runs the barrier is drawn as. */
export function fitBarrierToKerb(pts, roads) {
  if (pts.length < 2 || !roads.length) return [pts];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const local = roads.filter(r => r.bb ? !(r.bb[1] < x0 - 20 || r.bb[0] > x1 + 20 || r.bb[3] < z0 - 20 || r.bb[2] > z1 + 20) : true);
  if (!local.length) return [pts];
  const hit = (x, z) => {
    let best = null;
    for (const r of local) for (let j = 1; j < r.l.length; j++) {
      const q = near(x, z, r.l[j - 1], r.l[j]), lim = r.w / 2 + KERB.clear;
      if (q.d < lim && (!best || lim - q.d > best.pen)) best = { ...q, lim, pen: lim - q.d };
    }
    return best;
  };
  const runs = []; let cur = [], moved = 0, dropped = 0;
  const flush = () => { if (cur.length > 1) runs.push(cur); cur = []; };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.max(1, Math.ceil(L / KERB.step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      let x = a[0] + ux * L * k / n, z = a[1] + uz * L * k / n, ok = true;
      for (let it = 0; it < 3; it++) {
        const h = hit(x, z); if (!h) break;
        if (it === 0) moved++;
        if (Math.abs(ux * h.tx + uz * h.tz) < KERB.along) { ok = false; break; }
        let nx = x - h.px, nz = z - h.pz, d = Math.hypot(nx, nz);
        if (d < 1e-3) { nx = -h.tz; nz = h.tx; d = 1; }
        x = h.px + nx / d * h.lim; z = h.pz + nz / d * h.lim;
      }
      if (ok && hit(x, z)) ok = false;
      if (!ok) { dropped++; flush(); continue; }
      cur.push([x, z]);
    }
  }
  flush();
  if (!moved && !dropped) return [pts];
  runs.moved = moved - dropped; runs.dropped = dropped;
  return runs;
}

export const carRoadsFrom = (ROADS) => ROADS.filter(e => !e.yfn && !(e.y0 > 1.5) && !e.r.underpass && CAR_CLASS.test(e.r.c || '') && e.pl?.p?.length > 1)
  .map(e => { const l = e.pl.p; let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, z] of l) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return { w: e.r.w || 3, l, bb: [a, b, c, d] }; });
