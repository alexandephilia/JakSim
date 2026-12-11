/* Angle of a roughly rectangular outline, read from its sides. Averaging corners (PCA) turns a square pitch by up to 45 degrees. */
export function sideAngle(ring) {
  let s = 0, c = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = 4 * Math.atan2(dz, dx); s += Math.sin(t) * l; c += Math.cos(t) * l; }
  return Math.atan2(s, c) / 4;
}
/* Centre, long-side angle and size of the box around the outline along its own sides */
export function pitchBox(ring) {
  let a = sideAngle(ring), c = Math.cos(a), s = Math.sin(a), u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (const [x, z] of ring) { const u = x * c + z * s, v = -x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, x = um * c - vm * s, z = um * s + vm * c, l = u1 - u0, w = v1 - v0;
  return w > l ? { x, z, a: a + Math.PI / 2, L: w, W: l } : { x, z, a, L: l, W: w };
}
