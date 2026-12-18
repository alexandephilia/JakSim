export const wallInset = (ring, d, inRing) => { const n = ring.length, o = ring.map((p, i) => { const a = ring[(i - 1 + n) % n], b = ring[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(...m) || 1; m = [m[0] / ml, m[1] / ml];
    const k = d / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]); return [p[0] - m[0] * k, p[1] - m[1] * k]; }); return o.every(q => inRing(q[0], q[1], ring)) ? o : null; };
export const idSeed = id => {
    const s = String(id ?? '');
    let n = parseInt(s.slice(1), 10);
    if (!Number.isFinite(n)) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
      n = h;
    }
    return ((Math.abs(n) % 997) / 997) * 50 + 1;
  };

export function insetHost(ring,c,A,inRing) {
  if (A <= 6) return ring;
  const d = A > 18 ? .055 : .042;
  if (ring.length === 4 && A < 180) {
    const k = Math.max(.92,1-d*2/Math.sqrt(A));
    return ring.map(([x,z])=>[c[0]+(x-c[0])*k,c[1]+(z-c[1])*k]);
  }
  const inset = wallInset(ring,d,inRing);
  if (inset) return inset;
  const k = 1-d/Math.max(4,Math.sqrt(A)/2);
  const q = ring.map(([x,z])=>[c[0]+(x-c[0])*k,c[1]+(z-c[1])*k]);
  return q.every(p=>inRing(...p,ring)) ? q : ring;
}
export const hostHeight = (h,seed) => Number.isFinite(h) && h>2 ? h+((seed*13.7)%1)*.06 : h;
