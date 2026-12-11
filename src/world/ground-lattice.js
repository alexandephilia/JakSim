/* One heightfield lattice for the base ground and everything draped on it.
   Draped polygons are clipped to the same triangles as the ground, so a lawn can never cut through or float off the terrain. */
export const REFINE = 3;
const FLAT = 1e-3;

export function clipAxis(poly, ax, lim, sign) {
  const out = [];
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = (a[ax] - lim) * sign, db = (b[ax] - lim) * sign;
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function clipDiag(poly, x0, z0, dx, dz, sign) {
  const out = [], f = p => ((p[0] - x0) / dx + (p[1] - z0) / dz - 1) * sign;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = f(a), db = f(b);
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
const areaOf = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

export function createGroundLattice({ slab, chunk, height, pickSub }) {
  const [SX0, SZ0, SX1, SZ1] = slab, chunks = new Map();
  const nx = Math.ceil((SX1 - SX0) / chunk), nz = Math.ceil((SZ1 - SZ0) / chunk), subs = new Map();
  const bounds = (i, j) => [SX0 + i * chunk, Math.min(SX1, SX0 + (i + 1) * chunk), SZ0 + j * chunk, Math.min(SZ1, SZ0 + (j + 1) * chunk)];
  const sub = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return 0; const k = i * 4096 + j; let v = subs.get(k); if (v === undefined) subs.set(k, v = pickSub(...bounds(i, j))); return v; };

  function get(ci, cj) {
    const k = ci * 4096 + cj; let C = chunks.get(k); if (C) return C;
    const [x0, x1, z0, z1] = bounds(ci, cj), N = sub(ci, cj), S = N + 1, dx = (x1 - x0) / N, dz = (z1 - z0) / N, H = new Float32Array(S * S), R = new Map();
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) H[j * S + i] = height(x0 + dx * i, z0 + dz * j);
    /* a chunk with finer cells follows the straight edge of its coarser neighbour, so the two never crack apart */
    const snap = (other, at, pos) => { if (!other || other >= N) return; for (let i = 0; i < S; i++) { const u = i / N * other, a = Math.min(other - 1, Math.floor(u)), f = u - a; H[at(i)] = pos(a / other) * (1 - f) + pos((a + 1) / other) * f; } };
    snap(sub(ci - 1, cj), i => i * S, t => height(x0, z0 + (z1 - z0) * t)); snap(sub(ci + 1, cj), i => i * S + N, t => height(x1, z0 + (z1 - z0) * t));
    snap(sub(ci, cj - 1), i => i, t => height(x0 + (x1 - x0) * t, z0)); snap(sub(ci, cj + 1), i => N * S + i, t => height(x0 + (x1 - x0) * t, z1));
    C = { x0, x1, z0, z1, N, S, dx, dz, H, R }; chunks.set(k, C);
    const steep = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = H[j * S + i], b = H[j * S + i + 1], c = H[(j + 1) * S + i], d = H[(j + 1) * S + i + 1]; if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > 0.35) steep[j * N + i] = 1; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!steep[j * N + i]) continue;
      const open = [j > 0 && steep[(j - 1) * N + i], j < N - 1 && steep[(j + 1) * N + i], i > 0 && steep[j * N + i - 1], i < N - 1 && steep[j * N + i + 1]], Y = new Float32Array((REFINE + 1) ** 2);
      const a = H[j * S + i], b = H[j * S + i + 1], c = H[(j + 1) * S + i], d = H[(j + 1) * S + i + 1];
      for (let q = 0; q <= REFINE; q++) for (let p = 0; p <= REFINE; p++) {
        const u = p / REFINE, v = q / REFINE, corner = (p === 0 || p === REFINE) && (q === 0 || q === REFINE);
        const held = corner || (q === 0 && !open[0]) || (q === REFINE && !open[1]) || (p === 0 && !open[2]) || (p === REFINE && !open[3]);
        Y[q * (REFINE + 1) + p] = held ? (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v : height(x0 + dx * (i + u), z0 + dz * (j + v));
      }
      R.set(j * N + i, Y);
    }
    return C;
  }
  const quad = (a, b, c, d, u, v) => u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  function cellY(C, i, j, u, v) {
    const Y = C.R.get(j * C.N + i);
    if (!Y) { const k = j * C.S + i; return quad(C.H[k], C.H[k + 1], C.H[k + C.S], C.H[k + C.S + 1], u, v); }
    const W = REFINE + 1, p = Math.min(REFINE - 1, Math.max(0, Math.floor(u * REFINE))), q = Math.min(REFINE - 1, Math.max(0, Math.floor(v * REFINE))), k = q * W + p;
    return quad(Y[k], Y[k + 1], Y[k + W], Y[k + W + 1], u * REFINE - p, v * REFINE - q);
  }
  const locate = (x, z) => get(Math.max(0, Math.min(nx - 1, Math.floor((x - SX0) / chunk))), Math.max(0, Math.min(nz - 1, Math.floor((z - SZ0) / chunk))));
  function yAt(x, z) {
    const C = locate(x, z), u = Math.max(0, Math.min(C.N, (x - C.x0) / C.dx)), v = Math.max(0, Math.min(C.N, (z - C.z0) / C.dz)), i = Math.min(C.N - 1, Math.floor(u)), j = Math.min(C.N - 1, Math.floor(v));
    return cellY(C, i, j, u - i, v - j);
  }
  const level = (C, i, j) => { const k = j * C.S + i, H = C.H, y = H[k]; return Math.abs(y) < FLAT && Math.abs(H[k + 1]) < FLAT && Math.abs(H[k + C.S]) < FLAT && Math.abs(H[k + C.S + 1]) < FLAT; };

  function mesh(ci, cj) {
    const C = get(ci, cj), pos = [], idx = [], { N, S, dx, dz, x0, z0, H, R } = C;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) pos.push(x0 + dx * i, H[j * S + i], z0 + dz * j);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const Y = R.get(j * N + i), a = j * S + i;
      if (!Y) { idx.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); continue; }
      const base = pos.length / 3, W = REFINE + 1;
      for (let q = 0; q < W; q++) for (let p = 0; p < W; p++) pos.push(x0 + dx * (i + p / REFINE), Y[q * W + p], z0 + dz * (j + q / REFINE));
      for (let q = 0; q < REFINE; q++) for (let p = 0; p < REFINE; p++) { const k = base + q * W + p; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
    }
    return { pos, idx };
  }

  /* tris: flat list of [x,z] corners. Returns the pieces lying on the ground triangles, each as a convex ring. */
  function drape(tris) {
    const out = [];
    const emit = (poly, C, i, j) => { if (poly.length < 3) return; const A = areaOf(poly); if (Math.abs(A) < 1e-4) return; if (A > 0) poly.reverse(); out.push(poly.map(([x, z]) => [x, C ? cellY(C, i, j, (x - C.x0) / C.dx - i, (z - C.z0) / C.dz - j) : 0, z])); };
    for (let t = 0; t < tris.length; t += 3) {
      const T = [tris[t], tris[t + 1], tris[t + 2]], X = T.map(p => p[0]), Z = T.map(p => p[1]), bx0 = Math.min(...X), bx1 = Math.max(...X), bz0 = Math.min(...Z), bz1 = Math.max(...Z);
      const span = (lo, hi, o, n) => [Math.max(0, Math.min(n - 1, Math.floor((lo - o) / chunk))), Math.max(0, Math.min(n - 1, Math.floor((hi - o) / chunk)))];
      const [i0, i1] = span(bx0, bx1, SX0, nx), [j0, j1] = span(bz0, bz1, SZ0, nz);
      for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) {
        const C = get(ci, cj); let Q = T;
        if (i0 < i1) { if (ci > i0) Q = clipAxis(Q, 0, C.x0, 1); if (ci < i1) Q = clipAxis(Q, 0, C.x1, -1); }
        if (j0 < j1) { if (cj > j0) Q = clipAxis(Q, 1, C.z0, 1); if (cj < j1) Q = clipAxis(Q, 1, C.z1, -1); }
        if (Q.length < 3) continue;
        let a = 1e9, b = -1e9; for (const p of Q) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
        const cl = v => Math.max(0, Math.min(C.N - 1, v)), r0 = cl(Math.floor((a - C.z0) / C.dz + 1e-9)), r1 = cl(Math.ceil((b - C.z0) / C.dz - 1e-9) - 1);
        for (let j = r0; j <= r1; j++) {
          let B = Q; if (j > r0) B = clipAxis(B, 1, C.z0 + C.dz * j, 1); if (j < r1) B = clipAxis(B, 1, C.z0 + C.dz * (j + 1), -1);
          if (B.length < 3) continue;
          let l = 1e9, r = -1e9; for (const p of B) { l = Math.min(l, p[0]); r = Math.max(r, p[0]); }
          const c0 = cl(Math.floor((l - C.x0) / C.dx + 1e-9)), c1 = cl(Math.ceil((r - C.x0) / C.dx - 1e-9) - 1);
          for (let i = c0; i <= c1;) {
            const flat = level(C, i, j) && !C.R.has(j * C.N + i); let e = i; if (flat) while (e < c1 && level(C, e + 1, j) && !C.R.has(j * C.N + e + 1)) e++;
            let G = B; if (i > c0) G = clipAxis(G, 0, C.x0 + C.dx * i, 1); if (e < c1) G = clipAxis(G, 0, C.x0 + C.dx * (e + 1), -1);
            if (G.length >= 3) {
              if (flat) emit(G, null);
              else if (!C.R.has(j * C.N + i)) for (const s of [-1, 1]) emit(clipDiag(G, C.x0 + C.dx * i, C.z0 + C.dz * j, C.dx, C.dz, s), C, i, j);
              else { const sx = C.dx / REFINE, sz = C.dz / REFINE; for (let q = 0; q < REFINE; q++) for (let p = 0; p < REFINE; p++) { const ox = C.x0 + C.dx * i + sx * p, oz = C.z0 + C.dz * j + sz * q; let M = clipAxis(clipAxis(G, 0, ox, 1), 0, ox + sx, -1); M = clipAxis(clipAxis(M, 1, oz, 1), 1, oz + sz, -1); if (M.length < 3) continue; for (const s of [-1, 1]) emit(clipDiag(M, ox, oz, sx, sz, s), C, i, j); } }
            }
            i = e + 1;
          }
        }
      }
    }
    return out;
  }
  return { nx, nz, bounds, sub, get, mesh, drape, yAt };
}
