import * as THREE from 'three';
import { put3DTextOnArc } from './text-3d.js';
import {
  SKYE_DIMS, SKYE_POOL, SKYE_BAR, SKYE_EDGES, floorRing, railLine, planters, poolRing, canopy, daybeds, tables,
  planterTrees, drumPoint, insetV, inPoly, SKYE_DRUM, uplights,
} from './skye-rooftop-plan.js';

const hash = (a, b) => { const s = Math.sin(a * 91.7 + b * 247.3) * 43758.5453; return s - Math.floor(s); };

/* SKYE Rooftop Dining & Lounge on the Menara BCA Volume 1 roof. fr is the tower frame, Y the cornice height (H_FIN). */
export function buildSkyeRooftop(ctx, fr, Y, M, fid) {
  const { LMK, archSolidPBR } = ctx;
  const { frame, box, cyl, ext, tris, hip, safeInset } = ctx.LK;
  const pbr = (color, roughness, metalness, key, scale = 0.4) =>
    archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness }), key, { scale, wetK: 0.24 });
  const mFloor = pbr(0x4b4945, 0.72, 0.04, 'skyeFloor', 0.55);
  const mPlanter = pbr(0x8a8479, 0.8, 0.02, 'skyePlntr');
  const mSoil = pbr(0x3a2e24, 0.95, 0.0, 'skyeSoil');
  const mTile = pbr(0x3d8fc2, 0.3, 0.05, 'skyeTile', 0.25);
  const mSeam = pbr(0x858a8f, 0.42, 0.55, 'skyeSeam', 0.3);
  const mRattan = pbr(0x5a4130, 0.8, 0.02, 'skyeRatn', 0.2);
  const mCushion = pbr(0xe9e3d6, 0.9, 0.0, 'skyeCush', 0.2);
  const mMarble = pbr(0xe8e6e1, 0.3, 0.04, 'skyeMarb', 0.3);
  const mBloom = pbr(0xb0457a, 0.85, 0.0, 'skyeBloom', 0.3);
  const mFrangi = pbr(0xf3ead2, 0.8, 0.0, 'skyeFrang', 0.3);
  const W = (ring) => ring.map(([u, v]) => fr.P(u, v));
  const put = (m, g) => LMK.put(m, g, fid);
  /* A box from local point a to b, offset across by `off`, w thick, from y0 for h. */
  const span = (m, a, b, y0, h, w, ext0 = 0, off = 0) => {
    const [ax, az] = fr.P(a[0], a[1]), [bx, bz] = fr.P(b[0], b[1]), l = Math.hypot(bx - ax, bz - az);
    if (l < 0.05) return;
    const f = frame((ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
    put(m, box(f, 0, off, y0, l + ext0, h, w));
  };
  const yF = Y + SKYE_DIMS.floorTop;
  const pool = poolRing();

  /* Terrace floor with the pool cut out. */
  put(mFloor, ext([W(floorRing()), W(pool)], Y + 0.06, yF));

  /* Frameless glass wind guard with a brushed steel top rail along the three open edges. */
  const rl = railLine();
  for (let i = 0; i + 1 < rl.length; i++) {
    span(M.glass, rl[i], rl[i + 1], yF, 1.25, 0.06);
    span(M.metal, rl[i], rl[i + 1], yF + 1.25, 0.06, 0.1, 0.06);
  }

  /* Planter band: concrete box, soil, a continuous hedge of mixed shrubs with bougainvillea accents. */
  const yP = Y + SKYE_DIMS.planterH;
  for (const p of planters()) {
    const ring = W(p.ring);
    put(mPlanter, ext([ring], Y + 0.06, yP));
    const soil = safeInset(ring, 0.14);
    if (soil && soil.length >= 3) {
      put(mSoil, ext([soil], yP - 0.1, yP + 0.03));
      /* Clipped hedge body; the clumps above break its top line. */
      const body = safeInset(ring, 0.3);
      if (body && body.length >= 3) put(M.leafD, ext([body], yP + 0.03, yP + 0.62));
    }
    /* Two staggered rows of overlapping clumps read as one clipped hedge mass; bougainvillea spills sit on top of it. */
    for (let i = 0; i + 1 < p.line.length; i++) {
      const [ua, va] = p.line[i], [ub, vb] = p.line[i + 1], l = Math.hypot(ub - ua, vb - va) || 1;
      const nu = -(vb - va) / l, nv = (ub - ua) / l;
      for (const [f, side] of [[0, -1], [0.5, 1]]) {
        const u = ua + (ub - ua) * f + nu * side * 0.5, v = va + (vb - va) * f + nv * side * 0.5;
        const h = hash(u, v), [x, z] = fr.P(u, v);
        put(h > 0.55 ? M.leafD : M.leafL, new THREE.IcosahedronGeometry(0.72 + 0.2 * h, 1).scale(1.15, 0.78, 1.15).translate(x, yP + 0.34 + 0.12 * h, z));
        if (h > 0.9) put(mBloom, new THREE.IcosahedronGeometry(0.34, 1).scale(1.3, 0.55, 1.3).translate(x + 0.2, yP + 0.92, z));
      }
    }
  }
  for (const l of uplights()) put(M.warmLed, box(fr, l.u, l.v + l.side * 0.02, Y + 0.38, 0.34, 0.12, 0.05));
  for (const t of planterTrees()) {
    const [x, z] = fr.P(t.u, t.v), s = t.s;
    put(M.wood, cyl(x, z, yP - 0.05, 1.7 * s, 0.13 * s, 0.08 * s, 6));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + hash(t.u, k) * 0.6, d = 0.55 * s;
      const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, yc = yP + 1.75 * s + 0.25 * (k % 2);
      put(k % 2 ? M.leafL : M.leafD, new THREE.IcosahedronGeometry(0.62 * s, 1).scale(1.2, 0.62, 1.2).translate(cx, yc, cz));
      put(mFrangi, new THREE.IcosahedronGeometry(0.16 * s, 0).translate(cx, yc + 0.36 * s, cz));
    }
  }

  /* Infinity pool: tile basin, raised coping on three sides, the outer wall flush with the water and a dark overflow
     trough between it and the wind guard. */
  const yW = Y + 0.5;
  put(mTile, ext([W(pool)], Y + 0.06, Y + 0.14));
  put(M.water, ext([W(pool)], yW - 0.03, yW));
  const uMid = (SKYE_POOL.u0 + SKYE_POOL.u1) / 2;
  for (let i = 0; i < pool.length; i++) {
    const a = pool[i], b = pool[(i + 1) % pool.length], mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nu = -(b[1] - a[1]) / l, nv = (b[0] - a[0]) / l;
    const out = inPoly(pool, mu + nu * 0.1, mv + nv * 0.1) ? -1 : 1;
    const isEdge = mv < SKYE_POOL.vInner - 0.05;
    const top = isEdge ? yW : Y + 0.62;
    /* Wall sits 0.02 m into the basin so its inner face never shares a plane with the floor's cut edge. */
    span(isEdge ? M.dark : M.cream, a, b, Y + 0.06, top - Y - 0.06, 0.3, 0.3, out * 0.13);
    if (!isEdge) span(M.granite, a, b, top, 0.07, 0.46, 0.46, out * 0.17);
  }
  const trough = [];
  for (let u = SKYE_POOL.u0; u <= SKYE_POOL.u1 + 1e-6; u += (SKYE_POOL.u1 - SKYE_POOL.u0) / 10) trough.push([u, insetV(SKYE_EDGES.front, u, SKYE_POOL.edgeGap - 0.32)]);
  for (let u = SKYE_POOL.u1; u >= SKYE_POOL.u0 - 1e-6; u -= (SKYE_POOL.u1 - SKYE_POOL.u0) / 10) trough.push([u, insetV(SKYE_EDGES.front, u, SKYE_DIMS.railInset + 0.12)]);
  put(M.dark, ext([W(trough)], yF - 0.04, yF + 0.02));
  put(M.water, ext([W(trough)], yF + 0.02, yF + 0.035));
  span(M.coolLed, [SKYE_POOL.u0 + 0.4, SKYE_POOL.vInner - 0.03], [SKYE_POOL.u1 - 0.4, SKYE_POOL.vInner - 0.03], Y + 0.3, 0.06, 0.04);
  for (const du of [-0.3, 0.3]) {
    const [x, z] = fr.P(uMid + 3 + du, SKYE_POOL.vInner + 0.05);
    put(M.metal, cyl(x, z, Y + 0.14, 1.35, 0.025, 0.025, 6));
  }
  span(M.metal, [uMid + 2.7, SKYE_POOL.vInner + 0.05], [uMid + 3.3, SKYE_POOL.vInner + 0.05], Y + 1.45, 0.05, 0.05);

  /* Daybeds facing the infinity edge: teak base, cushion, raised backrest away from the water, side tables. */
  for (const b of daybeds()) {
    const f = frame(...fr.P(b.u, b.v), fr.a);
    put(M.wood, box(f, 0, 0, yF, b.w, 0.3, b.len));
    put(mCushion, box(f, 0, -0.1, yF + 0.3, b.w - 0.08, 0.12, b.len - 0.3));
    put(mCushion, box(f, 0, b.len / 2 - 0.3, yF + 0.3, b.w - 0.08, 0.38, 0.42));
    const [sx, sz] = fr.P(b.u + 0.78, b.v + b.len / 2 - 0.3);
    put(M.wood, cyl(sx, sz, yF, 0.42, 0.2, 0.2, 10));
  }

  /* Dining: marble pedestal tables, rattan tub chairs with cushions, a candle on every table. */
  for (const t of tables()) {
    const [x, z] = fr.P(t.u, t.v), rT = t.seats === 2 ? 0.38 : 0.52;
    put(M.dark, cyl(x, z, yF, 0.72, 0.22, 0.05, 8));
    put(mMarble, cyl(x, z, yF + 0.72, 0.04, rT, rT, 16));
    put(M.warmLed, cyl(x, z, yF + 0.76, 0.09, 0.035, 0.035, 6));
    for (let k = 0; k < t.seats; k++) {
      const a = t.rot + k * Math.PI * 2 / t.seats, d = rT + 0.4;
      const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d;
      put(mRattan, cyl(cx, cz, yF, 0.42, 0.26, 0.29, 10));
      put(mCushion, cyl(cx, cz, yF + 0.42, 0.06, 0.24, 0.24, 10));
      const f = frame(cx + Math.cos(a) * 0.22, cz + Math.sin(a) * 0.22, a + Math.PI / 2);
      put(mRattan, box(f, 0, 0, yF + 0.42, 0.5, 0.34, 0.08));
    }
  }

  /* Canopy ring at the drum base: timber soffit, grey standing-seam roof, warm fascia light, slender steel posts, and
     timber mullions on the drum glass between floor and soffit aligned with the drum's own 12 degree facets. */
  const cn = canopy(), yC = Y + SKYE_DIMS.canopyY;
  put(M.wood, ext([W(cn.ring)], yC, yC + 0.1));
  put(mSeam, ext([W(cn.ring)], yC + 0.1, yC + 0.3));
  for (let i = 0; i + 1 < cn.outer.length; i++) span(M.warmLed, cn.outer[i], cn.outer[i + 1], yC - 0.03, 0.03, 0.08, 0, 0);
  for (const [u, v] of cn.cols) { const [x, z] = fr.P(u, v); put(M.dark, cyl(x, z, yF, yC - yF, 0.11, 0.11, 8)); }
  for (let k = -7; k <= 7; k++) {
    const p = drumPoint(k * 12 * Math.PI / 180, 0.1), [x, z] = fr.P(p.u, p.v);
    const tu = -p.nv, tv = p.nu, f = frame(x, z, Math.atan2(fr.u[1] * tu + fr.v[1] * tv, fr.u[0] * tu + fr.v[0] * tv));
    put(M.wood, box(f, 0, 0, Y + 0.06, 0.16, yC - Y - 0.06, 0.24));
  }

  /* SKYE channel letters on a rail along the canopy eave, reading outward to the terrace on the Thamrin end. Placement
     is PROPOSED: the bar back wall would have been the natural host, but its eave hides it from every elevated view.
     The arc follows the eave's osculating circle at th = 0 (radius (rz + d)^2 / (rx + d) for the offset ellipse). */
  {
    const k = cn.ths.reduce((b, th, i) => Math.abs(th) < Math.abs(cn.ths[b]) ? i : b, 0);
    const [ou, ov] = cn.outer[k], d = Math.hypot(ou - cn.inner[k][0], ov - cn.inner[k][1]);
    const R = (SKYE_DRUM.rz + d) ** 2 / (SKYE_DRUM.rx + d), rT = R - 0.4;
    const [cx, cz] = fr.P(ou - R, ov);
    put3DTextOnArc(LMK, M.letters, M.metal, 'SKYE', cx, yC + 0.3, cz, rT, Math.atan2(fr.u[1], fr.u[0]), 0.78, 0.14, fid, { track: 0.2, railH: 0.22 });
  }

  /* Bar pavilion: steel posts, teak back wall with a lit back-bar, stone counter with
     stools, timber soffit under a grey hipped standing-seam roof. */
  const B = SKYE_BAR, bu = (B.u0 + B.u1) / 2, yE = Y + B.eave;
  for (const [u, v] of [[B.u0, B.v0], [B.u1, B.v0], [B.u0, B.v1], [B.u1, B.v1]]) {
    const [x, z] = fr.P(u + (u < bu ? 0.15 : -0.15), v + (v < B.v1 ? 0.15 : -0.15));
    put(M.dark, cyl(x, z, yF, yE - yF, 0.12, 0.12, 8));
  }
  put(M.wood, box(fr, bu, B.v1 - 0.15, yF, B.u1 - B.u0 - 0.6, yE - yF, 0.25));
  put(M.dark, box(fr, bu, B.v1 - 0.5, yF, B.u1 - B.u0 - 1.0, 1.05, 0.45));
  put(M.warmLed, box(fr, bu, B.v1 - 0.36, yF + 1.4, B.u1 - B.u0 - 1.2, 0.05, 0.2));
  put(M.granite, box(fr, bu, B.v0 + 0.95, yF, B.u1 - B.u0 - 1.4, 1.08, 0.62));
  put(M.wood, box(fr, bu, B.v0 + 0.88, yF + 1.08, B.u1 - B.u0 - 1.2, 0.06, 0.86));
  for (let k = 0; k < 5; k++) {
    const [x, z] = fr.P(B.u0 + 1.3 + k * (B.u1 - B.u0 - 2.6) / 4, B.v0 + 0.25);
    put(M.metal, cyl(x, z, yF, 0.72, 0.035, 0.035, 6));
    put(mCushion, cyl(x, z, yF + 0.72, 0.07, 0.2, 0.2, 10));
  }
  put(M.wood, box(fr, bu, (B.v0 + B.v1) / 2, yE - 0.12, B.u1 - B.u0 + 0.8, 0.12, B.v1 - B.v0 + 0.8));
  put(M.metal, box(fr, bu, B.v0 - 0.4, yE - 0.2, B.u1 - B.u0 + 0.8, 0.22, 0.06));
  put(mSeam, hip(fr, B.u0 - 0.4, B.u1 + 0.4, B.v0 - 0.4, B.v1 + 0.4, yE, Y + B.ridge));
  return { tables: tables().length, posts: cn.cols.length };
}
