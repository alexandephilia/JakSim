import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

/**
 * Build-Time Jakarta Parcel Metadata & Site Surface Trim-Sheet Compiler.
 * Outputs isolated artifacts under public/compiled/ so it never collides with compile-world.mjs:
 *  - public/compiled/parcels.bin.gz    : 16 bytes/building packed frontage, setback, side clearance, corner, road class & age seed
 *  - public/compiled/site-trim.bin.gz  : 1024x1024 RGBA8 albedo + 1024x1024 RGBA8 PBR [bump, rough, metal, ao] 2x2 tileable site trim sheet
 *  - public/compiled/parcels-meta.json : manifest & SHA256 cache guard
 */

const DATA_PATH = 'public/data/jakpus.json.gz';
const OUT_DIR = 'public/compiled';
const META_PATH = path.join(OUT_DIR, 'parcels-meta.json');
const PARCELS_PATH = path.join(OUT_DIR, 'parcels.bin.gz');
const TRIM_PATH = path.join(OUT_DIR, 'site-trim.bin.gz');
const VERSION = 1;

const jakpusGz = fs.readFileSync(DATA_PATH);
const hash = crypto.createHash('sha256').update(jakpusGz);
hash.update(fs.readFileSync('scripts/compile-parcels.mjs'));
const sha256 = hash.digest('hex');

if (process.argv.includes('--if-stale') && fs.existsSync(META_PATH)) {
  try {
    const prev = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
    if (
      prev.version === VERSION &&
      prev.sha256 === sha256 &&
      fs.existsSync(PARCELS_PATH) &&
      fs.existsSync(TRIM_PATH)
    ) {
      console.log('[compile-parcels] Up-to-date, skipping.');
      process.exit(0);
    }
  } catch (_) {}
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const tStart = performance.now();

function fnv1a32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function areaR(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function orientOuterCCW(ring) {
  // Matches src/core/math.js orient() convention: outer ring has signed area > 0 so outward normal is [dz/l, -dx/l]
  if (areaR(ring) < 0) return ring.slice().reverse();
  return ring;
}

function roadClassCode(c) {
  if (!c) return 1;
  if (/^(motorway|trunk|primary)/.test(c)) return 5;
  if (/^secondary/.test(c)) return 4;
  if (/^tertiary/.test(c)) return 3;
  if (/^(residential|unclassified)/.test(c)) return 2;
  return 1; // living_street, service, pedestrian, footway
}

function compileParcels(RAW) {
  const t0 = performance.now();
  const META = RAW[0];
  const Qd = META.q;

  const bldgs = [];
  const roads = [];
  for (let i = 1; i < RAW.length; i++) {
    const r = RAW[i];
    if (r.k === 'b' && r.r && r.r[0] && r.r[0].length >= 6) bldgs.push(r);
    else if (r.k === 'r' && r.p && r.p.length >= 4) roads.push(r);
  }

  // 1) Spatial road grid (20m cells) storing [ax, az, bx, bz, halfW, roadClassCode, dx, dz, invL2]
  const RCS = 20;
  const RG = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const rd = roads[ri];
    if (rd.y || rd.underpass) continue; // elevated tollways/flyovers/underpasses do not act as street-level parcel frontage!
    const rc = roadClassCode(rd.c);
    const hw = (rd.w || 4) * 0.5;
    const pts = rd.p;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const ax = pts[i] * Qd, az = pts[i + 1] * Qd;
      const bx = pts[i + 2] * Qd, bz = pts[i + 3] * Qd;
      const dx = bx - ax, dz = bz - az;
      const l2 = dx * dx + dz * dz;
      if (l2 < 0.04) continue;
      const l = Math.sqrt(l2);
      const seg = [ax, az, bx, bz, hw, rc, dx, dz, 1 / l2, dx / l, dz / l];
      const gx0 = Math.floor((Math.min(ax, bx) - hw) / RCS);
      const gx1 = Math.floor((Math.max(ax, bx) + hw) / RCS);
      const gz0 = Math.floor((Math.min(az, bz) - hw) / RCS);
      const gz1 = Math.floor((Math.max(az, bz) + hw) / RCS);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = gx + ',' + gz;
          let arr = RG.get(k);
          if (!arr) { arr = []; RG.set(k, arr); }
          arr.push(seg);
        }
      }
    }
  }

  function queryRoad(px, pz, maxDist = 28) {
    const gx0 = Math.floor((px - maxDist) / RCS), gx1 = Math.floor((px + maxDist) / RCS);
    const gz0 = Math.floor((pz - maxDist) / RCS), gz1 = Math.floor((pz + maxDist) / RCS);
    let bestD = 999, bestCls = 0, bestTx = 1, bestTz = 0;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = RG.get(gx + ',' + gz);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          let u = ((px - s[0]) * s[6] + (pz - s[1]) * s[7]) * s[8];
          if (u < 0) u = 0; else if (u > 1) u = 1;
          const d = Math.hypot(s[0] + s[6] * u - px, s[1] + s[7] * u - pz) - s[4];
          if (d < bestD) { bestD = d; bestCls = s[5]; bestTx = s[9]; bestTz = s[10]; }
        }
      }
    }
    return [bestD, bestCls, bestTx, bestTz];
  }

  // 2) Spatial building grid (24m cells) for fast neighbor side-clearance & front-obstruction checks
  const BCS = 24;
  const BG = new Map();
  const parsed = new Array(bldgs.length);
  for (let i = 0; i < bldgs.length; i++) {
    const r = bldgs[i];
    const flat = r.r[0];
    const nPts = flat.length >> 1;
    const rawRing = new Array(nPts);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < nPts; k++) {
      const px = flat[k * 2] * Qd, pz = flat[k * 2 + 1] * Qd;
      rawRing[k] = [px, pz];
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    const ring = orientOuterCCW(rawRing);
    const A = Math.abs(areaR(ring));
    const entry = { idx: i, r, ring, A, x0, x1, z0, z1 };
    parsed[i] = entry;
    const gx0 = Math.floor((x0 - 2) / BCS), gx1 = Math.floor((x1 + 2) / BCS);
    const gz0 = Math.floor((z0 - 2) / BCS), gz1 = Math.floor((z1 + 2) / BCS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = gx + ',' + gz;
        let arr = BG.get(k);
        if (!arr) { arr = []; BG.set(k, arr); }
        arr.push(entry);
      }
    }
  }

  function distPointToRing(px, pz, rg) {
    let best = 1e9;
    for (let k = 0, n = rg.length; k < n; k++) {
      const a = rg[k], b = rg[(k + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / l2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const d = Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz);
      if (d < best) best = d;
    }
    return best;
  }

  // Distance along ray (ox, oz) + s*(dx, dz) to nearest OTHER building footprint (capped at maxS)
  function neighborClearAlong(selfIdx, ox, oz, dx, dz, maxS = 20) {
    const sx0 = Math.min(ox, ox + dx * maxS) - 2, sx1 = Math.max(ox, ox + dx * maxS) + 2;
    const sz0 = Math.min(oz, oz + dz * maxS) - 2, sz1 = Math.max(oz, oz + dz * maxS) + 2;
    const gx0 = Math.floor(sx0 / BCS), gx1 = Math.floor(sx1 / BCS);
    const gz0 = Math.floor(sz0 / BCS), gz1 = Math.floor(sz1 / BCS);
    let best = maxS;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = BG.get(gx + ',' + gz);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const o = arr[i];
          if (o.idx === selfIdx) continue;
          if (o.x1 < sx0 || o.x0 > sx1 || o.z1 < sz0 || o.z0 > sz1) continue;
          // Sample 4 stepped distances along ray to bound neighbor clearance cheaply
          const d0 = distPointToRing(ox + dx * 0.5, oz + dz * 0.5, o.ring);
          if (d0 < 1.0) return Math.min(best, 0.5);
          // Project neighbor bbox center onto ray
          const cx = (o.x0 + o.x1) * 0.5 - ox, cz = (o.z0 + o.z1) * 0.5 - oz;
          const proj = cx * dx + cz * dz;
          const perp = Math.abs(cx * (-dz) + cz * dx);
          const oRad = Math.hypot(o.x1 - o.x0, o.z1 - o.z0) * 0.55;
          if (proj < -oRad || proj > best + oRad || perp > oRad + 2.4) continue;
          // Exact ray-edge intersection against neighbor polygon edges
          const rg = o.ring;
          for (let k = 0, n = rg.length; k < n; k++) {
            const a = rg[k], b = rg[(k + 1) % n];
            const ex = b[0] - a[0], ez = b[1] - a[1];
            const denom = dx * ez - dz * ex;
            if (Math.abs(denom) < 1e-6) continue;
            const qx = a[0] - ox, qz = a[1] - oz;
            const tRay = (qx * ez - qz * ex) / denom;
            const uSeg = (qx * dz - qz * dx) / denom;
            if (tRay >= 0 && tRay < best && uSeg >= -0.05 && uSeg <= 1.05) {
              best = tRay;
            }
          }
        }
      }
    }
    return best;
  }

  // 3) Pack 16 bytes per building
  const stride = 16;
  const buf = new ArrayBuffer(parsed.length * stride);
  const dv = new DataView(buf);
  const hashSeen = new Set();
  let collisions = 0, nCorner = 0, nTouchRow = 0, nForecourt = 0, nStandalone = 0;

  for (let i = 0; i < parsed.length; i++) {
    const b = parsed[i];
    const r = b.r;
    const rg = b.ring;
    const n = rg.length;
    const idStr = String(r.id);
    const idHash = fnv1a32(idStr);
    if (hashSeen.has(idHash)) collisions++;
    else hashSeen.add(idHash);

    // Score each edge for TRUE road-facing candidacy (normal approaches road + edge aligns with road tangent!)
    let bestK = 255, bestScore = 1e9, bestClr = 999, bestCls = 0, bestLen = 0, bestN = [0, 0], bestT = [1, 0], bestA = null, bestRT = [1, 0];
    const cands = [];
    for (let k = 0; k < n && k < 254; k++) {
      const a = rg[k], p2 = rg[(k + 1) % n];
      const dx = p2[0] - a[0], dz = p2[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 2.1) continue;
      const tx = dx / l, tz = dz / l, nx = tz, nz = -tx;
      const mx = (a[0] + p2[0]) * 0.5, mz = (a[1] + p2[1]) * 0.5;
      const [dMid, clsMid, rtxM, rtzM] = queryRoad(mx, mz, 24);
      const stepOut = Math.min(3.2, Math.max(1.0, dMid * 0.65));
      const [dOut, clsOut, rtxO, rtzO] = queryRoad(mx + nx * stepOut, mz + nz * stepOut, 24);
      const [dIn] = queryRoad(mx - nx * 1.8, mz - nz * 1.8, 24);
      const align = Math.abs(tx * rtxO + tz * rtzO);
      // Edge truly faces a road iff stepping outward strictly reduces distance to road (or road is right at wall <1.5m) AND wall aligns with road!
      const approachesRoad = (dMid < 1.8 && dOut < dIn) || (dOut < dMid - stepOut * 0.42);
      const roadFacing = dMid < 22 && approachesRoad && align > 0.58;
      const edgeCls = clsMid || clsOut;
      if (roadFacing) {
        // Prefer closer road + higher road class + strong alignment + longer frontage edge
        const sc = dMid - edgeCls * 1.15 - align * 1.2 - Math.min(5.0, l * 0.16);
        cands.push({ k, sc, dMid, cls: edgeCls, l, nx, nz, tx, tz, a, rtx: rtxO, rtz: rtzO });
        if (sc < bestScore) {
          bestScore = sc; bestK = k; bestClr = dMid; bestCls = edgeCls; bestLen = l;
          bestN = [nx, nz]; bestT = [tx, tz]; bestA = a; bestRT = [rtxO, rtzO];
        }
      }
    }

    // Fallback: longest edge if interior building has no road within 22m
    if (bestK === 255) {
      let maxL = 0;
      for (let k = 0; k < n && k < 254; k++) {
        const a = rg[k], p2 = rg[(k + 1) % n];
        const dx = p2[0] - a[0], dz = p2[1] - a[1], l = Math.hypot(dx, dz);
        if (l > maxL) {
          maxL = l; bestK = k; bestLen = l;
          bestT = [dx / l, dz / l]; bestN = [dz / l, -dx / l]; bestA = a;
        }
      }
      bestClr = 24.0;
      bestCls = 0;
    }

    // Exact 3-point minimum road clearance AND neighbor building obstruction along front edge
    let finalFrontClr = bestClr;
    if (bestA && bestLen > 0) {
      const pL = [bestA[0] + bestT[0] * (bestLen * 0.22), bestA[1] + bestT[1] * (bestLen * 0.22)];
      const pM = [bestA[0] + bestT[0] * (bestLen * 0.50), bestA[1] + bestT[1] * (bestLen * 0.50)];
      const pR = [bestA[0] + bestT[0] * (bestLen * 0.78), bestA[1] + bestT[1] * (bestLen * 0.78)];
      const [cL] = queryRoad(pL[0], pL[1], 24);
      const [cM] = queryRoad(pM[0], pM[1], 24);
      const [cR] = queryRoad(pR[0], pR[1], 24);
      const rMin = Math.max(0, Math.min(cL, cM, cR));
      // Check neighbor building blocking the forecourt ahead of the wall
      const maxCheck = Math.min(18, Math.max(2.0, rMin));
      const nFront = Math.min(
        neighborClearAlong(i, pM[0] + bestN[0] * 0.15, pM[1] + bestN[1] * 0.15, bestN[0], bestN[1], maxCheck),
        neighborClearAlong(i, pL[0] + bestN[0] * 0.15, pL[1] + bestN[1] * 0.15, bestN[0], bestN[1], maxCheck),
        neighborClearAlong(i, pR[0] + bestN[0] * 0.15, pR[1] + bestN[1] * 0.15, bestN[0], bestN[1], maxCheck),
      );
      finalFrontClr = Math.min(rMin, Math.max(0, nFront - 0.35));
    }

    // Detect TRUE corner road edge (faces a DIFFERENT perpendicular road orientation with unobstructed setback < 12m!)
    let secK = 255, secClr = 65000;
    for (let ci = 0; ci < cands.length; ci++) {
      const cd = cands[ci];
      if (cd.k === bestK) continue;
      const normDot = Math.abs(cd.nx * bestN[0] + cd.nz * bestN[1]);
      const roadDot = Math.abs(cd.rtx * bestRT[0] + cd.rtz * bestRT[1]);
      if (normDot < 0.62 && roadDot < 0.68 && cd.dMid < 12.0 && cd.l >= 3.2) {
        const smx = cd.a[0] + cd.tx * (cd.l * 0.5), smz = cd.a[1] + cd.tz * (cd.l * 0.5);
        const nSide = neighborClearAlong(i, smx + cd.nx * 0.15, smz + cd.nz * 0.15, cd.nx, cd.nz, Math.min(12, Math.max(2, cd.dMid)));
        const effClr = Math.min(cd.dMid, Math.max(0, nSide - 0.35));
        if (effClr >= 0.4) {
          const cm = Math.max(0, Math.round(effClr * 100));
          if (cm < secClr) { secClr = cm; secK = cd.k; }
        }
      }
    }

    // Left & right side neighbor clearances from midpoint of left/right building flanks
    let sideL = 25.0, sideR = 25.0;
    if (bestA && bestLen > 0) {
      const sideOff = Math.min(3.5, Math.max(1.2, Math.sqrt(b.A) * 0.35));
      const lx = bestA[0] - bestN[0] * sideOff, lz = bestA[1] - bestN[1] * sideOff;
      const rx = bestA[0] + bestT[0] * bestLen - bestN[0] * sideOff, rz = bestA[1] + bestT[1] * bestLen - bestN[1] * sideOff;
      sideL = neighborClearAlong(i, lx - bestT[0] * 0.15, lz - bestT[1] * 0.15, -bestT[0], -bestT[1], 18);
      sideR = neighborClearAlong(i, rx + bestT[0] * 0.15, rz + bestT[1] * 0.15, bestT[0], bestT[1], 18);
    }

    const sideLDm = Math.max(0, Math.min(255, Math.round(sideL * 10)));
    const sideRDm = Math.max(0, Math.min(255, Math.round(sideR * 10)));
    const frontCm = Math.max(0, Math.min(65535, Math.round(finalFrontClr * 100)));
    const lenDm = Math.max(0, Math.min(255, Math.round(bestLen * 10)));

    const isCorner = secK !== 255;
    const touchRow = sideLDm <= 13 || sideRDm <= 13;
    const nearArterial = bestCls >= 3 && frontCm < 1600;
    const hasForecourt = frontCm >= 300 && frontCm <= 1850 && bestCls >= 1;
    const isStandalone = sideLDm >= 24 && sideRDm >= 24;

    if (isCorner) nCorner++;
    if (touchRow) nTouchRow++;
    if (hasForecourt) nForecourt++;
    if (isStandalone) nStandalone++;

    const flags =
      (isCorner ? 1 : 0) |
      (touchRow ? 2 : 0) |
      (nearArterial ? 4 : 0) |
      (hasForecourt ? 8 : 0) |
      (isStandalone ? 16 : 0);

    // Deterministic context-weighted maintenance/renovation age (0 = fresh renovated, 255 = heavily weathered)
    const rawH = ((idHash * 2654435761) >>> 0) / 4294967296;
    const h = +r.h || 4;
    let ageBias = 0.42;
    if (h >= 36) ageBias = 0.22; // modern towers cleaner
    else if (r.rf === 1 && b.A < 75 && bestCls <= 1) ageBias = 0.68; // dense kampung alleys more weathered
    else if (bestCls >= 4) ageBias = 0.34; // arterial fronts renovated more frequently
    const ageVal = Math.max(0, Math.min(255, Math.round((rawH * 0.65 + ageBias * 0.35) * 255)));

    const off = i * stride;
    dv.setUint32(off, idHash, true);
    dv.setUint8(off + 4, bestK);
    dv.setUint8(off + 5, secK);
    dv.setUint16(off + 6, frontCm, true);
    dv.setUint8(off + 8, sideLDm);
    dv.setUint8(off + 9, sideRDm);
    dv.setUint8(off + 10, bestCls);
    dv.setUint8(off + 11, flags);
    dv.setUint8(off + 12, ageVal);
    dv.setUint8(off + 13, lenDm);
    dv.setUint16(off + 14, Math.min(65535, secClr), true);
  }

  const gz = zlib.gzipSync(Buffer.from(buf), { level: 9 });
  fs.writeFileSync(PARCELS_PATH, gz);
  console.log(
    `[compile-parcels] parcels.bin.gz: ${parsed.length} bldgs, ${(gz.length / 1024).toFixed(1)} KB ` +
    `(corner=${nCorner}, row=${nTouchRow}, forecourt=${nForecourt}, standalone=${nStandalone}, hashColl=${collisions}) in ${Math.round(performance.now() - t0)} ms`
  );
  return { count: parsed.length, stride, collisions, bytesGz: gz.length };
}

/**
 * Bake 1024x1024 2x2 Tileable Jakarta Site Surface Trim Sheet (Albedo RGBA8 + PBR [bump, rough, metal, ao] RGBA8):
 *   Tile (0,0) = Interlocking Grey Conblock Paving (herringbone/running bond 20x10cm + sand joints + subtle moss/dust)
 *   Tile (1,0) = Brushed Concrete Apron + 1.5m Expansion Joints + Hairline Cracks + Oil/Grease Weathering
 *   Tile (0,1) = Weathered Commercial Parking Asphalt + Aggregate Patches + Subtle Tire Wear
 *   Tile (1,1) = Jakarta Precast Drain Slab (Got) + Cast-Iron Slotted Grate + Stamped Drop-Off Granite Cobble
 */
function compileSiteTrimSheet() {
  const t0 = performance.now();
  const S = 512;
  const T = 256;
  const alb = new Uint8Array(S * S * 4);
  const pbr = new Uint8Array(S * S * 4);

  const ph = (ix, iy, p) => {
    const x = ((ix % p) + p) % p;
    const y = ((iy % p) + p) % p;
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const pvn = (u, v, p) => {
    const fx = u * p, fy = v * p;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const a = ph(ix, iy, p), b = ph(ix + 1, iy, p);
    const c = ph(ix, iy + 1, p), d = ph(ix + 1, iy + 1, p);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (u, v, p0) =>
    pvn(u, v, p0) * 0.52 + pvn(u, v, p0 * 2) * 0.28 + pvn(u, v, p0 * 4) * 0.13 + pvn(u, v, p0 * 8) * 0.07;

  const setPx = (x, y, r, g, b, a, bump, rough, metal, ao) => {
    const o = (y * S + x) * 4;
    alb[o] = Math.max(0, Math.min(255, Math.round(r * 255)));
    alb[o + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
    alb[o + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
    alb[o + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    pbr[o] = Math.max(0, Math.min(255, Math.round(bump * 255)));
    pbr[o + 1] = Math.max(0, Math.min(255, Math.round(rough * 255)));
    pbr[o + 2] = Math.max(0, Math.min(255, Math.round(metal * 255)));
    pbr[o + 3] = Math.max(0, Math.min(255, Math.round(ao * 255)));
  };

  for (let ty = 0; ty < T; ty++) {
    const v = ty / T;
    for (let tx = 0; tx < T; tx++) {
      const u = tx / T;
      const grit = pvn(u, v, 64) * 0.6 + pvn(u, v, 128) * 0.4;
      const macro = fbm(u, v, 4);

      // TILE (0, 0): Jakarta Interlocking Conblock Paving (16 x 32 running brick grid over 4x4m tile -> 25x12.5cm pavers)
      {
        const rows = 32, cols = 16;
        const ry = Math.floor(v * rows);
        const shift = (ry & 1) * 0.5;
        const fu = (u * cols + shift) % 1;
        const fv = (v * rows) % 1;
        const cx = Math.floor(u * cols + shift) % cols;
        const edgeU = Math.min(fu, 1 - fu) * (1 / cols) * 4.0; // meters
        const edgeV = Math.min(fv, 1 - fv) * (1 / rows) * 4.0;
        const joint = Math.min(edgeU, edgeV);
        const isJoint = joint < 0.011 ? 1 - joint / 0.011 : 0;
        const bevel = Math.min(1, joint / 0.022);
        const bVar = ph(cx, ry, 32);
        const warm = bVar < 0.14 ? 1 : 0; // occasional terracotta-tinted conblock paver accent
        const dirt = Math.max(0, (macro - 0.45) * 1.4);
        const moss = Math.max(0, (fbm(u + 0.3, v + 0.7, 6) - 0.62) * 2.2) * isJoint;
        let r = (warm ? 0.61 : 0.55) + (bVar - 0.5) * 0.09 + (grit - 0.5) * 0.06 - dirt * 0.09;
        let g = (warm ? 0.53 : 0.55) + (bVar - 0.5) * 0.08 + (grit - 0.5) * 0.06 - dirt * 0.08;
        let b = (warm ? 0.49 : 0.54) + (bVar - 0.5) * 0.07 + (grit - 0.5) * 0.05 - dirt * 0.07;
        r = r * (1 - isJoint * 0.48) + 0.24 * isJoint * 0.48 - moss * 0.12;
        g = g * (1 - isJoint * 0.48) + 0.25 * isJoint * 0.48 + moss * 0.05;
        b = b * (1 - isJoint * 0.48) + 0.23 * isJoint * 0.48 - moss * 0.12;
        const bump = Math.max(0, (0.68 + 0.22 * bevel + (grit - 0.5) * 0.18) * (1 - isJoint * 0.78));
        const rough = Math.min(0.96, 0.78 + isJoint * 0.16 + (grit - 0.5) * 0.12);
        const ao = Math.max(0.45, (0.90 + 0.10 * bevel) * (1 - isJoint * 0.44));
        setPx(tx, ty, r, g, b, 1, bump, rough, 0.02, ao);
      }

      // TILE (1, 0): Brushed Concrete Apron + Expansion Joints + Cracks + Oil Stains
      {
        const expU = Math.min(Math.abs(((u * 2) % 1) - 0.5), 0.5);
        const expV = Math.min(Math.abs(((v * 2) % 1) - 0.5), 0.5);
        const seam = (expU > 0.488 || expV > 0.488) ? 1 : 0;
        const crackN = Math.abs(fbm(u * 2.1 + 0.17, v * 2.1 + 0.41, 6) - 0.5);
        const crack = crackN < 0.011 ? (1 - crackN / 0.011) * Math.max(0, macro - 0.38) * 1.6 : 0;
        const brush = pvn(u, v * 8, 48) * 0.5 + grit * 0.5;
        const oil = Math.max(0, (fbm(u + 0.6, v + 0.2, 4) - 0.66) * 2.8);
        let r = 0.63 + (macro - 0.5) * 0.11 + (brush - 0.5) * 0.06;
        let g = 0.62 + (macro - 0.5) * 0.10 + (brush - 0.5) * 0.06;
        let b = 0.59 + (macro - 0.5) * 0.09 + (brush - 0.5) * 0.05;
        const darkM = Math.min(0.75, seam * 0.42 + crack * 0.38 + oil * 0.38);
        r *= 1 - darkM; g *= 1 - darkM * 1.02; b *= 1 - darkM * 1.04;
        const bump = Math.max(0, 0.62 + (brush - 0.5) * 0.20 - seam * 0.46 - crack * 0.35);
        const rough = Math.max(0.32, Math.min(0.95, 0.80 + (brush - 0.5) * 0.12 - oil * 0.32 + seam * 0.12));
        const ao = Math.max(0.45, 0.92 - seam * 0.36 - crack * 0.28 - oil * 0.12);
        setPx(T + tx, ty, r, g, b, 1, bump, rough, 0.02, ao);
      }

      // TILE (0, 1): Weathered Commercial Parking Asphalt + Aggregate Patches + Subtle Tire Wear
      {
        const patch = fbm(u + 0.25, v + 0.55, 3);
        const isPatch = patch > 0.63 ? Math.min(1, (patch - 0.63) * 8.0) : 0;
        const agg = pvn(u, v, 96) * 0.65 + pvn(u, v, 192) * 0.35;
        const wear = Math.exp(-Math.pow((u - 0.28) * 6, 2)) + Math.exp(-Math.pow((u - 0.72) * 6, 2));
        let base = 0.27 + (macro - 0.5) * 0.07 + (agg - 0.5) * 0.08 - isPatch * 0.07 - wear * 0.03;
        const r = base * 1.01, g = base * 1.01, b = base * 1.04;
        const bump = Math.max(0, 0.52 + (agg - 0.5) * 0.34 - isPatch * 0.08);
        const rough = Math.max(0.42, Math.min(0.94, 0.78 - isPatch * 0.12 - wear * 0.14 + (agg - 0.5) * 0.12));
        const ao = Math.max(0.55, 0.88 - (0.5 - agg) * 0.16);
        setPx(tx, T + ty, r, g, b, 1, bump, rough, 0.02, ao);
      }

      // TILE (1, 1): Stamped Granite Drop-Off Cobble & Concrete Gutter Slab + Cast-Iron Slotted Grate Strip (v > 0.78)
      {
        if (v > 0.76) {
          // Cast-iron roadside drain grate band along outer edge (got!)
          const lv = (v - 0.76) / 0.24;
          const border = lv < 0.12 || lv > 0.88 ? 1 : 0;
          const slotU = (u * 24) % 1;
          const isBar = border || slotU < 0.36 || (lv > 0.44 && lv < 0.56);
          const rust = Math.max(0, (fbm(u, v, 10) - 0.52) * 1.8);
          const r = isBar ? (0.28 + rust * 0.18 + (grit - 0.5) * 0.05) : 0.05;
          const g = isBar ? (0.29 + rust * 0.07 + (grit - 0.5) * 0.05) : 0.05;
          const b = isBar ? (0.31 - rust * 0.04 + (grit - 0.5) * 0.05) : 0.06;
          setPx(T + tx, T + ty, r, g, b, 1, isBar ? 0.78 : 0.08, isBar ? 0.44 + rust * 0.28 : 0.92, isBar ? 0.62 - rust * 0.25 : 0.0, isBar ? 0.88 : 0.25);
        } else {
          // Dark basalt/granite stamped cobble for apartment drop-off & luxury hotel forecourt
          const rows = 20, cols = 20;
          const ry = Math.floor((v / 0.76) * rows);
          const shift = (ry & 1) * 0.5;
          const fu = (u * cols + shift) % 1;
          const fv = ((v / 0.76) * rows) % 1;
          const cx = Math.floor(u * cols + shift) % cols;
          const j = Math.min(Math.min(fu, 1 - fu), Math.min(fv, 1 - fv));
          const isJ = j < 0.07 ? 1 - j / 0.07 : 0;
          const cv = ph(cx, ry, 24);
          let val = 0.37 + (cv - 0.5) * 0.10 + (grit - 0.5) * 0.05;
          val *= 1 - isJ * 0.46;
          const r = val * 1.02, g = val * 1.00, b = val * 0.97;
          const bump = Math.max(0, 0.72 * (1 - isJ * 0.70) + (grit - 0.5) * 0.14);
          const rough = Math.min(0.92, 0.58 + isJ * 0.28 + (grit - 0.5) * 0.10);
          const ao = Math.max(0.45, 0.92 - isJ * 0.42);
          setPx(T + tx, T + ty, r, g, b, 1, bump, rough, 0.04, ao);
        }
      }
    }
  }

  const combined = new Uint8Array(alb.length + pbr.length);
  combined.set(alb, 0);
  combined.set(pbr, alb.length);
  const gz = zlib.gzipSync(combined, { level: 9 });
  fs.writeFileSync(TRIM_PATH, gz);
  console.log(`[compile-parcels] site-trim.bin.gz (${S}x${S} alb+pbr): ${(gz.length / 1024).toFixed(1)} KB in ${Math.round(performance.now() - t0)} ms`);
  return { size: S, tiles: 4, bytesGz: gz.length };
}

const RAW = JSON.parse(zlib.gunzipSync(jakpusGz).toString());
const parcelMeta = compileParcels(RAW);
const trimMeta = compileSiteTrimSheet();

fs.writeFileSync(META_PATH, JSON.stringify({
  version: VERSION,
  sha256,
  ts: RAW[0]?.ts || null,
  parcels: parcelMeta,
  siteTrim: trimMeta,
}, null, 2));
console.log(`[compile-parcels] Done in ${Math.round(performance.now() - tStart)} ms.`);
