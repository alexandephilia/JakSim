/* Canal-bridge edge guards for roads.js KALI_PARAPETS runs. Pure data, no THREE.
   A run is cut segment by segment where another deck or street sits right outside it, never side by side as a whole,
   so twin bridges (road + busway, twin footbridges) keep their outer guard.
   INFERRED: footbridge handrail style (steel pipe rail on posts, white concrete end piers). No street-level photo of these
   Ciliwung Gajah Mada footbridges could be read; the DKI road parapet grammar is the existing tomang-cideng one. */
export const FOOT_RAIL = Object.freeze({ h: 1.1, postStep: 1.5, rails: [0.2, 0.55], beamDrop: 0.42, pierH: 1.25 });
export const PROBE_OUT = 0.9;

/* blocked(x, z, rid) tells whether a point lies on another road's deck. Returns [{ a, b, ya, yb, i }] guarded segments. */
export function planKaliRail(kp, blocked) {
  const out = [], pts = kp.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 0.6) continue;
    const nA = kp.nv?.[i], nB = kp.nv?.[i + 1], sd = kp.out || 1;
    let nx = -dz / len, nz = dx / len;
    if (nA && nB) { nx = (nA[0] + nB[0]) * 0.5 * sd; nz = (nA[1] + nB[1]) * 0.5 * sd; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; }
    const mx = (a[0] + b[0]) * 0.5 + nx * PROBE_OUT, mz = (a[1] + b[1]) * 0.5 + nz * PROBE_OUT;
    if (blocked && blocked(mx, mz, kp.rid)) continue;
    out.push({ a, b, ya: kp.yfn(kp.c[i]), yb: kp.yfn(kp.c[i + 1]), i, nx, nz, len });
  }
  return out;
}

/* Contiguous guarded segments become one run so end piers land only at real run ends. */
export function groupRuns(segs) {
  const runs = [];
  for (const s of segs) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1].i === s.i - 1) last.push(s); else runs.push([s]);
  }
  return runs;
}
