/* Plant on a flat roof: louvred chillers, tanks and fan decks on a grid, kept inside the parapet */
const inRing = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) if ((W[i][1] > z) !== (W[j][1] > z) && x < (W[j][0] - W[i][0]) * (z - W[i][1]) / (W[j][1] - W[i][1]) + W[i][0]) c = !c; return c; };
export function roofGear(ctx, K, put, ring, y, yaw, { step = 11, skip = null, shade, steel } = {}) {
  const { box, cyl, stoneLM } = ctx, { frame, safeInset } = ctx.LK, safe = safeInset(ring, 1.6), m = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length), G = frame(m[0], m[1], yaw); let n = 0;
  for (let u = -110; u <= 110; u += step) for (let v = -60; v <= 60; v += step * 0.8) {
    if (skip?.(u, v) || ![[-3.4, -2.6], [3.4, -2.6], [3.4, 2.6], [-3.4, 2.6], [0, 0]].every(([a, b]) => inRing(safe, ...G.P(u + a, v + b)))) continue;
    const k = n++ % 4;
    if (k === 0) { put(shade, box(G, u, v, y, 5, 1.9, 3.4)); for (const a of [-1.2, 1.2]) put(K.iron, cyl(...G.P(u + a, v), y + 1.9, 0.12, 0.8, 0.8, 12)); }
    else if (k === 1) { for (const a of [-1.3, 1.3]) { put(K.iron, box(G, u + a, v, y, 1.8, 0.9, 1.8)); put(stoneLM, cyl(...G.P(u + a, v), y + 0.9, 2, 0.95, 0.95, 14)); } }
    else if (k === 2) { for (let i = -2; i < 3; i++) put(steel, box(G, u + i * 1.25, v, y + 0.15, 1, 0.9, 0.7)); put(shade, box(G, u, v + 1.3, y + 0.1, 6, 0.35, 0.35)); }
    else { put(K.white, box(G, u, v, y, 3.4, 2.7, 3)); put(K.deck, box(G, u, v, y + 2.7, 3.8, 0.18, 3.4)); put(K.iron, box(G, u, v + 1.52, y, 1, 2, 0.06)); }
  }
}
