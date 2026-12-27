/**
 * Jakarta Inner L/U-Courtyard School Detector & TPU/RTH Public Grounds Kit
 * (Pure ES Module, Zero Three.js, Zero Math.random, Zero New Shader Keys).
 *
 * Solves two exact real-world Jakarta urban gaps:
 *  1. Concave L/U-shaped schools (e.g. SMPN 70 Jakarta `w155102303` on Jl. Awaludin IV):
 *     Detects the open courtyard pocket inside `OBB \ polygon` and places an authentic Indonesian
 *     upacara & basketball/futsal court + twin hoops + Merah-Putih flagpole + benches right inside!
 *  2. Verified Jakarta TPU Cemeteries & RTH Parks (e.g. TPU Karet Bivak south of Banjir Kanal Barat):
 *     Generates clean low-poly cemetery plot clusters (nisan/kijing markers + resting pendopo + benches)
 *     strictly clear of roads and existing buildings so TPU Karet Bivak reads as an authentic Jakarta
 *     historic cemetery park instead of an accidental empty lawn.
 */

import { inGambirAdmin } from '../gambir-admin-scope.js';
import { dominantWallAngle } from '../arch/tectonic-kernel.js';
import { parkVehicle } from '../../sim/parked-cars.js';

// Kebon Sirih's Kwitang-facing frontage: the height-based yard pass fabricated
// matching pools/cabanas here. The adjacent third host can claim the same strip
// when intake order changes. Hold only this inferred assembly, before reserving
// a grid cell or publishing any geometry, vehicles, walks or activities.
// Source and dated aerial: docs/research/kebon-sirih-kwitang-forecourt.md
const KWITANG_UNSUPPORTED_APARTMENT_YARDS = new Set(['w506380007', 'w483365888', 'w483365886']);

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function ringAreaAbs(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a * 0.5);
}

/**
 * Detect the largest inscribed rectangular inner courtyard pocket inside a concave L-shaped or
 * U-shaped building footprint (`OBB \ ring`). Returns null for convex/rectangular buildings.
 */
export function detectInnerCourtyard(ring, minW = 7.5, minD = 5.5, isBlockedFn = null) {
  if (!ring || ring.length < 6) return null;
  const ang = dominantWallAngle(ring);
  const ux = Math.cos(ang), uz = Math.sin(ang);
  const vx = -uz, vz = ux;

  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const u = ring[i][0] * ux + ring[i][1] * uz;
    const v = ring[i][0] * vx + ring[i][1] * vz;
    if (u < u0) u0 = u;
    if (u > u1) u1 = u;
    if (v < v0) v0 = v;
    if (v > v1) v1 = v;
  }
  const L = u1 - u0, W = v1 - v0;
  const obbArea = L * W;
  const polyArea = ringAreaAbs(ring);
  // Only truly concave footprints (L / U / C / H shape where at least 22% of OBB is open courtyard!)
  if (obbArea < 120 || polyArea / Math.max(1, obbArea) > 0.78) return null;

  const toW = (u, v) => [u * ux + v * vx, u * uz + v * vz];
  const NU = 16, NV = 16;
  const du = L / NU, dv = W / NV;
  // Build binary openness grid (true = outside building polygon, safe margin from walls AND neighbor annexes/roads)
  const open = [];
  for (let i = 0; i < NU; i++) {
    const row = new Uint8Array(NV);
    for (let j = 0; j < NV; j++) {
      const uc = u0 + (i + 0.5) * du;
      const vc = v0 + (j + 0.5) * dv;
      // Check cell center + 4 inset corners to guarantee >= 1.2 m buffer from L-wing walls & annex buildings
      const padU = Math.min(du * 0.42, 1.3), padV = Math.min(dv * 0.42, 1.3);
      const pts = [
        toW(uc, vc),
        toW(uc - padU, vc - padV),
        toW(uc + padU, vc - padV),
        toW(uc + padU, vc + padV),
        toW(uc - padU, vc + padV),
      ];
      row[j] = pts.every(([px, pz]) => !pointInRing(px, pz, ring) && !(isBlockedFn && isBlockedFn(px, pz))) ? 1 : 0;
    }
    open.push(row);
  }

  // Largest all-open axis-aligned rectangle in the NU x NV OBB grid (exact O(NU * NV^2), < 0.05ms!)
  let best = null;
  let bestArea = 0;
  for (let i0 = 0; i0 < NU; i0++) {
    const colOk = new Uint8Array(NV).fill(1);
    for (let i1 = i0; i1 < NU; i1++) {
      for (let j = 0; j < NV; j++) colOk[j] &= open[i1][j];
      let runStart = -1;
      for (let j = 0; j <= NV; j++) {
        if (j < NV && colOk[j]) {
          if (runStart < 0) runStart = j;
        } else if (runStart >= 0) {
          const rw = (i1 - i0 + 1) * du;
          const rd = (j - runStart) * dv;
          const longS = Math.max(rw, rd), shortS = Math.min(rw, rd);
          const area = rw * rd;
          if (longS >= minW && shortS >= minD && area > bestArea) {
            bestArea = area;
            const um = u0 + (i0 + i1 + 1) * 0.5 * du;
            const vm = v0 + (runStart + j) * 0.5 * dv;
            const [cx, cz] = toW(um, vm);
            const swap = rd > rw;
            best = {
              cx, cz,
              width: swap ? rd : rw,
              depth: swap ? rw : rd,
              ang: swap ? ang + Math.PI * 0.5 : ang,
              u: swap ? [vx, vz] : [ux, uz],
              v: swap ? [-ux, -uz] : [vx, vz],
              area,
            };
          }
          runStart = -1;
        }
      }
    }
  }
  return best;
}

/**
 * Emit a complete Indonesian School Inner Courtyard (upacara paving + emerald futsal/basketball court +
 * crisp white markings + twin basketball hoops + courtyard benches + walkable surface registration)
 * inside a concave L/U-shaped school footprint.
 */
export function emitInnerCourtyardSchoolKit({ B, bld, ctx }) {
  const st = ctx ? (ctx._schoolCourtStats || (ctx._schoolCourtStats = { calls: 0, hits: 0, noRing: 0, noCt: 0 })) : null;
  if (st) st.calls++;
  const ring = B?.ring || B?.top || B?.fac || null;
  if (!ring || !bld || (B.mh || 0) > 0.5) { if (st) st.noRing++; return false; }
  const inBldFn = ctx?.obstacleIndex?.inBld || ctx?.inBld || null;
  const isOnRoadFn = ctx?.roadIntel?.isOnGroundCarriageway
    ? (px, pz, pad) => ctx.roadIntel.isOnGroundCarriageway(px, pz, pad)
    : (ctx?.obstacleIndex?.roadNear || ctx?.roadNear)
      ? (px, pz, pad) => Boolean((ctx.obstacleIndex?.roadNear || ctx.roadNear)(px, pz, -1, pad))
      : null;
  const isBlocked = (inBldFn || isOnRoadFn)
    ? (px, pz) => Boolean(inBldFn?.(px, pz, 1.2) || isOnRoadFn?.(px, pz, 0.9))
    : null;
  const ct = detectInnerCourtyard(ring, 7.5, 5.5, isBlocked);
  // A notch is evidence of open space, not a sports pitch. Mapped courts have a separate owner.
  if (!ct || inGambirAdmin(ct.cx, ct.cz)) { if (st) st.noCt++; return false; }
  if (st) st.hits++;

  const id = B.r?.id || 'school';
  const { cx, cz, width, depth, u, v, ang } = ct;
  const mh = B.mh || 0;
  const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
  const quad = (du0, du1, dv0, dv1, yOff, col, tileIdx = 0, mode = 1, tileSc = 3.6) => {
    const q0 = P(du0, dv0), q1 = P(du1, dv0), q2 = P(du1, dv1), q3 = P(du0, dv1);
    bld.addSiteQuad(q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1], mh + yOff, (du1 - du0) / tileSc, (dv1 - dv0) / tileSc, col, tileIdx, mode, 0);
  };

  // 1) Full concrete/conblock assembly yard filling the unobstructed concave inner courtyard
  const hw = Math.max(3.6, width * 0.5 - 0.5);
  const hd = Math.max(2.6, depth * 0.5 - 0.5);
  quad(-hw, hw, -hd, hd, 0.029, [0.89, 0.90, 0.92], 0, 0, 3.8);

  // 2) Marked emerald futsal / basketball sports court centered inside the unobstructed yard
  const cw = Math.min(15.5, Math.max(5.8, width - 2.6));
  const cd = Math.min(9.0, Math.max(4.0, depth - 2.2));
  const chw = cw * 0.5, chd = cd * 0.5;
  const WHITE = [0.96, 0.96, 0.94];
  quad(-chw, chw, -chd, chd, 0.038, [0.14, 0.45, 0.32], 0, 1, 1);
  // Crisp white boundary lines + center half-court line + key boxes
  quad(-chw, chw, -chd, -chd + 0.11, 0.046, WHITE, 0, 1, 1);
  quad(-chw, chw, chd - 0.11, chd, 0.046, WHITE, 0, 1, 1);
  quad(-chw, -chw + 0.11, -chd, chd, 0.046, WHITE, 0, 1, 1);
  quad(chw - 0.11, chw, -chd, chd, 0.046, WHITE, 0, 1, 1);
  quad(-0.055, 0.055, -chd, chd, 0.046, WHITE, 0, 1, 1);
  // Center court accent square
  quad(-0.75, 0.75, -0.75, -0.65, 0.046, WHITE, 0, 1, 1);
  quad(-0.75, 0.75, 0.65, 0.75, 0.046, WHITE, 0, 1, 1);
  quad(-0.75, -0.65, -0.75, 0.75, 0.046, WHITE, 0, 1, 1);
  quad(0.65, 0.75, -0.75, 0.75, 0.046, WHITE, 0, 1, 1);

  // 3) Twin 3D Basketball Hoops facing inward at court ends
  for (const sd of [-1, 1]) {
    const [hx, hz] = P(sd * (chw - 0.25), 0);
    bld.addPrim('basketHoop', hx, mh, hz, ang + (sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 1.05, 1.05, 1.05, [1, 1, 1]);
  }

  // 4) Deduplicated courtyard benches & walkable surface registration (never skip cell geometry rebuilds!)
  const seen = ctx ? (ctx._emittedSchoolCourtyardAnchors || (ctx._emittedSchoolCourtyardAnchors = new Set())) : null;
  if (!seen || !seen.has(id)) {
    if (seen) seen.add(id);
    if (ctx?.WORLD_ANCHORS) {
      const seats = ctx.WORLD_ANCHORS.seats || (ctx.WORLD_ANCHORS.seats = []);
      for (const frac of [-0.35, 0.35]) {
        const [bx, bz] = P(cw * frac, chd + 0.65);
        seats.push({ x: +bx.toFixed(2), z: +bz.toFixed(2), ang: ang + Math.PI, kind: 'bench', source: `school_court_${id}` });
      }
    }
    if (ctx?.worldSimRegistry?.emitWalkSurface) {
      const spanX = Math.abs(u[0]) * hw + Math.abs(v[0]) * hd;
      const spanZ = Math.abs(u[1]) * hw + Math.abs(v[1]) * hd;
      ctx.worldSimRegistry.emitWalkSurface({
        id: `school_court_${id}`, owner: id, kind: 'plaza',
        x0: cx - spanX, z0: cz - spanZ, x1: cx + spanX, z1: cz + spanZ, y: mh + 0.24,
      });
    }
  }

  return true;
}

/**
 * Deterministic TPU Cemetery Plot Descriptor Generator (e.g. TPU Karet Bivak `-1620..-1250, 1950..2260`).
 * Emits clean, road-safe miniature nisan/kijing plot rows + resting benches strictly clear of roads
 * and real footprints (zero random scatter, zero overlap!).
 */
export function buildTpuCemeteryPlotClusters({ REC, Qd = 0.5, roadNear = null, roadIntel = null, ctx = null }) {
  // Known verified TPU Karet Bivak polygon bounds + any OSM `cem` landuse polygon
  const zones = [
    { id: 'tpu_karet_bivak', x0: -1620, z0: 1965, x1: -1285, z1: 2210 },
  ];
  for (const a of (REC?.a || [])) {
    if (!/^(cem|cemetery)$/.test(a.t || '') || !a.r?.[0] || a.r[0].length < 6) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < a.r[0].length; i += 2) {
      const x = a.r[0][i] * Qd, z = a.r[0][i + 1] * Qd;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    if (x1 - x0 >= 30 && z1 - z0 >= 30) zones.push({ id: a.id || `cem_${zones.length}`, x0, z0, x1, z1 });
  }

  const isRoadSafe = (x, z, pad) => {
    if (roadIntel) {
      const hit = roadIntel.queryGroundRoad(x, z, { driveOnly: false, maxDist: pad + 3 });
      if (hit && hit.edgeClearance < pad) return false;
    }
    if (roadNear && roadNear(x, z, pad + 2) < pad) return false;
    return true;
  };

  const clusters = [];
  const benches = [];
  for (const zn of zones) {
    for (let x = zn.x0 + 12; x <= zn.x1 - 12 && clusters.length < 180; x += 22) {
      for (let z = zn.z0 + 12; z <= zn.z1 - 12 && clusters.length < 180; z += 18) {
        if (!isRoadSafe(x, z, 3.8)) continue;
        clusters.push({ id: `${zn.id}_${clusters.length}`, x, z, w: 6.4, d: 4.8 });
        if (clusters.length % 6 === 0 && benches.length < 24) {
          benches.push({ x: +(x + 3.6).toFixed(2), z: +z.toFixed(2), ang: 0, kind: 'bench', source: zn.id });
        }
      }
    }
  }

  if (ctx?.WORLD_ANCHORS && benches.length) {
    const seats = ctx.WORLD_ANCHORS.seats || (ctx.WORLD_ANCHORS.seats = []);
    for (let i = 0; i < benches.length; i++) seats.push(benches[i]);
  }
  return { clusters, benches };
}

/**
 * Emit actual 3D low-poly contextual urban environments directly into `facade-modules.js` `macroCells`
 * (`CellGeometryBuilder`, ZERO new shader keys, 100% `damageView.coverage() === 'owned'`):
 *  1. TPU Karet Bivak & verified Jakarta Cemeteries: marble/terrazzo kijing rows + crisp white nisan
 *     headstones + gravel walkways + shaded terracotta Pendopo shelters + resting benches.
 *  2. Concave L/U-Shaped School Inner Courtyards (`SMPN 70 Jakarta` w155102303, `w155102301`, etc.):
 *     guaranteed macro-level assembly paving + emerald futsal/basketball sports court (`y = 0.056`) +
 *     crisp white boundary lines (`y = 0.068`) + twin 3D basketball hoops + Merah-Putih flagpole.
 *  3. Contextual Urban Open-Space Sets (`rptra_park`, `parkir_umum`, `sentra_pkl`) filling bald
 *     non-building voids with real walkable/usable Indonesian civic micro-environments & Smart Objects.
 */
export function emitAtlasSiteEnvironments(ctx, LIST, getCellBuilder) {
  // The planner's unverified open-space proposals are never input to real atlas
  // macro geometry. Preserve the other site kits, including their registries.
  return emitContextualOpenSpaceEnvironments({ ctx, LIST, getCellBuilder, tpuClusters: ctx?._tpuClusters });
}

export function emitContextualOpenSpaceEnvironments({
  LIST = [],
  tpuClusters = [],
  openSpacePockets = [],
  getCellBuilder,
  ctx = null,
}) {
  if (typeof getCellBuilder !== 'function') {
    return { tpuMounted: 0, schoolCourtsMounted: 0, openPocketsMounted: 0 };
  }

  const inBldFn = ctx?.obstacleIndex?.inBld || ctx?.inBld || null;
  const isOnRoadFn = ctx?.roadIntel?.isOnGroundCarriageway
    ? (px, pz, pad) => ctx.roadIntel.isOnGroundCarriageway(px, pz, pad)
    : (ctx?.obstacleIndex?.roadNear || ctx?.roadNear)
      ? (px, pz, pad) => Boolean((ctx.obstacleIndex?.roadNear || ctx.roadNear)(px, pz, -1, pad))
      : null;
  const registerSO = ctx?.spatialAwareness?.registerSmartObject || null;
  const seats = ctx?.WORLD_ANCHORS ? (ctx.WORLD_ANCHORS.seats || (ctx.WORLD_ANCHORS.seats = [])) : null;
  const parkingSlots = ctx?.WORLD_ANCHORS ? (ctx.WORLD_ANCHORS.parkingSlots || (ctx.WORLD_ANCHORS.parkingSlots = [])) : null;

  const emitRect = (bld, cx, cz, u, v, du0, du1, dv0, dv1, y, col, tileIdx = 0, mode = 1, tileSc = 3.6) => {
    const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
    const q0 = P(du0, dv0), q1 = P(du1, dv0), q2 = P(du1, dv1), q3 = P(du0, dv1);
    bld.addSiteQuad(q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1], y, (du1 - du0) / tileSc, (dv1 - dv0) / tileSc, col, tileIdx, mode, 0);
  };

  let tpuMounted = 0;
  let schoolCourtsMounted = 0;
  let openPocketsMounted = 0;

  // 1) TPU Karet Bivak & Cemetery Plot Clusters (kijing marble slabs + nisan markers + walkways + pendopo)
  const U0 = [1, 0], V0 = [0, 1];
  for (let i = 0; i < tpuClusters.length; i++) {
    const cl = tpuClusters[i];
    if (!cl || !Number.isFinite(cl.x) || !Number.isFinite(cl.z)) continue;
    if (inBldFn && inBldFn(cl.x, cl.z, 2.2)) continue;
    const bld = getCellBuilder(cl.x, cl.z);
    if (!bld) continue;
    const hw = (cl.w || 6.4) * 0.5, hd = (cl.d || 4.8) * 0.5;
    // Gravel/conblock cemetery walkway apron around plot bed
    emitRect(bld, cl.x, cl.z, U0, V0, -hw - 0.65, hw + 0.65, -hd - 0.55, hd + 0.55, 0.036, [0.80, 0.80, 0.76], 1, 0, 3.4);
    // Raised lawn / trimmed grave terrace
    emitRect(bld, cl.x, cl.z, U0, V0, -hw + 0.1, hw - 0.1, -hd + 0.1, hd - 0.1, 0.045, [0.34, 0.48, 0.28], 4, 0, 3.0);
    // Neat 2x3 rows of low-poly Indonesian marble kijing plinths + crisp white nisan markers
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const gx = cl.x + (c - 1) * 1.85;
        const gz = cl.z + (r - 0.5) * 1.95;
        const stoneCol = ((i + r + c) % 3 === 0) ? [0.86, 0.85, 0.82] : ((i + c) % 2 === 0 ? [0.76, 0.77, 0.74] : [0.64, 0.63, 0.60]);
        bld.addPrim('rbox', gx, 0.04, gz, 0, 1.35, 0.22, 0.72, stoneCol);
        bld.addPrim('rbox', gx - 0.48, 0.26, gz, 0, 0.16, 0.34, 0.28, [0.92, 0.92, 0.90]);
      }
    }
    // Every 8th cluster adds a shaded Indonesian Pendopo / Gazebo resting shelter for pilgrims
    if (i % 8 === 0) {
      const px = cl.x + hw + 1.8, pz = cl.z;
      if (!inBldFn?.(px, pz, 2.0) && !isOnRoadFn?.(px, pz, 1.6)) {
        emitRect(bld, px, pz, U0, V0, -1.8, 1.8, -1.8, 1.8, 0.048, [0.84, 0.82, 0.78], 0, 0, 2.4);
        for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) {
          bld.addPrim('col', px + lx, 0.04, pz + lz, 0, 0.16, 2.55, 0.16, [0.36, 0.26, 0.20]);
        }
        bld.addPrim('rbox', px, 2.58, pz, 0, 3.6, 0.38, 3.6, [0.66, 0.30, 0.20]);
        bld.addPrim('rbox', px, 2.94, pz, 0, 2.1, 0.36, 2.1, [0.62, 0.26, 0.18]);
        if (registerSO) {
          registerSO({ id: `so_tpu_pendopo_${i}`, kind: 'bench', name: 'Pendopo TPU', x: px, z: pz, actions: ['sit', 'rest', 'shelter_rain'], shelterValue: 0.75, provenance: 'named' });
        }
      }
    }
    tpuMounted++;
  }

  // 2) Guaranteed Macro-Level Concave L/U-Shaped School Inner Courtyards (immune to PlaceStreamer cache & siteFrontage!)
  const schoolSeen = ctx ? (ctx._macroSchoolCourtyardIds || (ctx._macroSchoolCourtyardIds = new Set())) : new Set();
  for (let i = 0; i < LIST.length; i++) {
    const B = LIST[i];
    if (!B || (B.mh || 0) > 0.5) continue;
    const r = B.r;
    if (!r || r.siteRole === 'ancillary') continue;
    const isSchool = r.t === 'school' || B.typ === 'sekolah' || /\b(sdn|smpn|sman|smkn|sekolah|madrasah|kampus)\b/i.test(String(r.n || ''));
    if (!isSchool) continue;
    const ring = B.ring || B.top || B.fac || null;
    if (!ring || ring.length < 6) continue;
    const id = r.id || `sch_${i}`;
    if (schoolSeen.has(id)) continue;

    const isBlocked = (inBldFn || isOnRoadFn)
      ? (px, pz) => Boolean(inBldFn?.(px, pz, 1.2) || isOnRoadFn?.(px, pz, 0.9))
      : null;
    const ct = detectInnerCourtyard(ring, 7.5, 5.5, isBlocked);
    if (!ct || inGambirAdmin(ct.cx, ct.cz)) continue;
    const bld = getCellBuilder(ct.cx, ct.cz);
    if (!bld) continue;
    schoolSeen.add(id);

    const { cx, cz, width, depth, u, v, ang } = ct;
    const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
    const hw = Math.max(3.6, width * 0.5 - 0.5);
    const hd = Math.max(2.6, depth * 0.5 - 0.5);
    // Concrete assembly yard slightly above perimeter pads (zero z-fighting!)
    emitRect(bld, cx, cz, u, v, -hw, hw, -hd, hd, 0.044, [0.89, 0.90, 0.92], 0, 0, 3.8);
    // Vivid emerald futsal / basketball court + crisp white markings
    const cw = Math.min(16.0, Math.max(5.8, width - 2.4));
    const cd = Math.min(9.2, Math.max(4.0, depth - 2.0));
    const chw = cw * 0.5, chd = cd * 0.5;
    const WHITE = [0.96, 0.96, 0.94];
    emitRect(bld, cx, cz, u, v, -chw, chw, -chd, chd, 0.056, [0.14, 0.48, 0.34], 0, 1, 1);
    emitRect(bld, cx, cz, u, v, -chw, chw, -chd, -chd + 0.14, 0.068, WHITE, 0, 1, 1);
    emitRect(bld, cx, cz, u, v, -chw, chw, chd - 0.14, chd, 0.068, WHITE, 0, 1, 1);
    emitRect(bld, cx, cz, u, v, -chw, -chw + 0.14, -chd, chd, 0.068, WHITE, 0, 1, 1);
    emitRect(bld, cx, cz, u, v, chw - 0.14, chw, -chd, chd, 0.068, WHITE, 0, 1, 1);
    emitRect(bld, cx, cz, u, v, -0.07, 0.07, -chd, chd, 0.068, WHITE, 0, 1, 1);
    // Twin 3D Basketball Hoops
    for (const sd of [-1, 1]) {
      const [hx, hz] = P(sd * (chw - 0.25), 0);
      bld.addPrim('basketHoop', hx, 0.04, hz, ang + (sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 1.08, 1.08, 1.08, [1, 1, 1]);
    }
    // Tiang Bendera Merah Putih at courtyard margin
    const [fx, fz] = P(0, -chd - 0.85);
    if (!inBldFn?.(fx, fz, 0.6)) {
      bld.addPrim('rbox', fx, 0.04, fz, ang, 1.15, 0.35, 1.15, [0.90, 0.90, 0.88]);
      bld.addPrim('col', fx, 0.38, fz, 0, 0.08, 6.8, 0.08, [0.92, 0.92, 0.90]);
      bld.addPrim('rbox', fx + u[0] * 0.52, 6.72, fz + u[1] * 0.52, ang, 1.05, 0.34, 0.05, [0.86, 0.14, 0.14]);
      bld.addPrim('rbox', fx + u[0] * 0.52, 6.38, fz + u[1] * 0.52, ang, 1.05, 0.34, 0.05, [0.96, 0.96, 0.94]);
    }
    if (seats) {
      for (const frac of [-0.35, 0.35]) {
        const [bx, bz] = P(cw * frac, chd + 0.70);
        seats.push({ x: +bx.toFixed(2), z: +bz.toFixed(2), ang: ang + Math.PI, kind: 'bench', source: `school_court_${id}` });
      }
    }
    if (ctx?.worldSimRegistry?.emitWalkSurface) {
      const spanX = Math.abs(u[0]) * hw + Math.abs(v[0]) * hd;
      const spanZ = Math.abs(u[1]) * hw + Math.abs(v[1]) * hd;
      ctx.worldSimRegistry.emitWalkSurface({
        id: `school_court_${id}`, owner: id, surface: 'plaza',
        x0: cx - spanX, z0: cz - spanZ, x1: cx + spanX, z1: cz + spanZ, y: 0.24,
      });
    }
    if (registerSO) {
      registerSO({ id: `so_school_court_${id}`, kind: 'school_court', name: r.n || 'Lapangan Sekolah', x: cx, z: cz, provenance: 'named' });
    }
    schoolCourtsMounted++;
  }

  // 3) Contextual Urban Open-Space Sets: grounded green `rptra_park` micro-parks ONLY
  // (floating `parkir_umum` car patches and stray `sentra_pkl` booths on bare concrete are disabled!)
  for (let i = 0; i < openSpacePockets.length; i++) {
    const pk = openSpacePockets[i];
    if (!pk || pk.kind !== 'rptra_park' || !Number.isFinite(pk.x) || !Number.isFinite(pk.z)) continue;
    if (inBldFn && inBldFn(pk.x, pk.z, 2.5)) continue;
    const bld = getCellBuilder(pk.x, pk.z);
    if (!bld) continue;
    const ca = Math.cos(pk.ang || 0), sa = Math.sin(pk.ang || 0);
    const u = [ca, -sa], v = [sa, ca];
    const P = (du, dv) => [pk.x + u[0] * du + v[0] * dv, pk.z + u[1] * du + v[1] * dv];
    const hw = (pk.w || 12) * 0.5, hd = (pk.d || 10) * 0.5;

    // RPTRA / Taman Lingkungan: conblock plaza + green play patch + terracotta Pendopo + benches + planters
    emitRect(bld, pk.x, pk.z, u, v, -hw, hw, -hd, hd, 0.036, [0.87, 0.87, 0.84], 0, 0, 3.4);
    emitRect(bld, pk.x, pk.z, u, v, -hw + 0.9, 0.8, -hd + 0.9, hd - 0.9, 0.045, [0.18, 0.49, 0.34], 0, 1, 1);
    const [gx, gz] = P(hw * 0.48, 0);
    for (const [lx, lz] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) {
      const [cxP, czP] = P(hw * 0.48 + lx, lz);
      bld.addPrim('col', cxP, 0.04, czP, 0, 0.16, 2.55, 0.16, [0.86, 0.84, 0.80]);
    }
    bld.addPrim('rbox', gx, 2.58, gz, pk.ang || 0, 3.5, 0.36, 3.5, [0.74, 0.28, 0.20]);
    bld.addPrim('rbox', gx, 2.92, gz, pk.ang || 0, 1.9, 0.32, 1.9, [0.70, 0.24, 0.18]);
    const [plX, plZ] = P(-hw + 1.1, hd - 0.75);
    bld.addPrim('flowerPlanter', plX, 0.04, plZ, pk.ang || 0, 1.0, 1.0, 1.0, [0.94, 0.68, 0.18]);
    if (seats) {
      const [bx, bz] = P(0, hd - 0.8);
      seats.push({ x: +bx.toFixed(2), z: +bz.toFixed(2), ang: (pk.ang || 0) + Math.PI, kind: 'bench', source: pk.id });
    }
    if (registerSO) {
      registerSO({ id: `so_${pk.id}`, kind: 'school_court', name: 'Taman RPTRA Lingkungan', x: pk.x, z: pk.z, actions: ['sit', 'rest', 'play_sport', 'shelter_rain'], shelterValue: 0.72, provenance: 'simulated' });
    }

    if (ctx?.worldSimRegistry?.emitWalkSurface) {
      const spanX = Math.abs(u[0]) * hw + Math.abs(v[0]) * hd;
      const spanZ = Math.abs(u[1]) * hw + Math.abs(v[1]) * hd;
      ctx.worldSimRegistry.emitWalkSurface({
        id: `open_walk_${pk.id}`, owner: pk.id, surface: 'plaza',
        x0: pk.x - spanX, z0: pk.z - spanZ, x1: pk.x + spanX, z1: pk.z + spanZ, y: 0.24,
      });
    }
    openPocketsMounted++;
  }

  // 4) Apartment & Multi-Story Residential Complex Compound Grounds (eliminates empty bald lawns around 237+ apt towers!)
  let aptYardsMounted = 0;
  const aptYardGrid = new Set();
  for (let i = 0; i < LIST.length && aptYardsMounted < 220; i++) {
    const B = LIST[i];
    if (!B || (B.mh || 0) > 0.5) continue;
    const r = B.r;
    if (!r || r.siteRole === 'ancillary' || (r.h || 0) < 12 || KWITANG_UNSUPPORTED_APARTMENT_YARDS.has(r.id)) continue;
    const isApt = B.typ === 'apartemen' || /apart|rusun|condo|residence|suites/i.test(String(r.n || '') + ' ' + String(r.t || ''));
    if (!isApt) continue;
    const ring = B.ring || B.top || B.fac || null;
    if (!ring || ring.length < 3) continue;

    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < ring.length; k++) {
      const rx = ring[k][0], rz = ring[k][1];
      if (rx < x0) x0 = rx; if (rx > x1) x1 = rx;
      if (rz < z0) z0 = rz; if (rz > z1) z1 = rz;
    }
    const bx = (x0 + x1) * 0.5, bz = (z0 + z1) * 0.5;
    // A building footprint establishes no exterior title boundary or pool/parking ownership.
    if (inGambirAdmin(bx, bz)) continue;
    const hbx = (x1 - x0) * 0.5, hbz = (z1 - z0) * 0.5;
    // Probe 4 cardinal sides outside building footprint for a clear 14m x 10m bald grass yard
    const cands = [
      { cx: bx, cz: z1 + 9.0, ang: 0 },
      { cx: bx, cz: z0 - 9.0, ang: Math.PI },
      { cx: x1 + 9.0, cz: bz, ang: Math.PI * 0.5 },
      { cx: x0 - 9.0, cz: bz, ang: -Math.PI * 0.5 },
    ];
    let chosen = null;
    for (let ci = 0; ci < cands.length; ci++) {
      const cd = cands[ci];
      const cellId = `${Math.floor(cd.cx / 28)},${Math.floor(cd.cz / 28)}`;
      if (aptYardGrid.has(cellId) || inGambirAdmin(cd.cx, cd.cz)) continue;
      // Verify 5 points across 13m x 9m yard are strictly clear of buildings & roads
      const ok = [[0, 0], [-5.2, -3.5], [5.2, -3.5], [5.2, 3.5], [-5.2, 3.5]].every(([ox, oz]) => {
        const px = cd.cx + ox, pz = cd.cz + oz;
        if (inBldFn && inBldFn(px, pz, 1.8)) return false;
        if (isOnRoadFn && isOnRoadFn(px, pz, 2.2)) return false;
        return true;
      });
      if (ok) { chosen = { ...cd, cellId }; break; }
    }
    if (!chosen) continue;

    const bld = getCellBuilder(chosen.cx, chosen.cz);
    if (!bld) continue;
    aptYardGrid.add(chosen.cellId);
    const { cx, cz, ang } = chosen;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const u = [ca, -sa], v = [sa, ca];
    const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
    const hw = 6.4, hd = 4.6;
    const isHighApt = (r.h || 0) >= 18;

    if (isHighApt) {
      // Resort Apartment Yard: warm stone/timber sun deck + turquoise swimming pool + poolside cabana + sculpted visitor cars
      emitRect(bld, cx, cz, u, v, -hw, hw, -hd, hd, 0.038, [0.88, 0.85, 0.79], 0, 0, 3.2);
      emitRect(bld, cx, cz, u, v, -hw + 1.0, 1.4, -hd + 1.0, hd - 1.0, 0.052, [0.16, 0.62, 0.76], 0, 1, 1);
      // Poolside cabana/gazebo on east side
      const [gx, gz] = P(hw - 2.1, -0.4);
      for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]) {
        const [pxP, pzP] = P(hw - 2.1 + lx, -0.4 + lz);
        bld.addPrim('col', pxP, 0.04, pzP, 0, 0.14, 2.45, 0.14, [0.46, 0.32, 0.20]);
      }
      bld.addPrim('rbox', gx, 2.48, gz, ang, 3.0, 0.28, 3.0, [0.92, 0.90, 0.84]);
      const [c1x, c1z] = P(-hw + 1.8, hd + 1.4);
      if (!inBldFn?.(c1x, c1z, 1.4) && !isOnRoadFn?.(c1x, c1z, 1.5)) {
        parkVehicle(ctx, c1x, c1z, ang, 0.04, 'mpvLux');
      }
      if (seats) {
        const [bxS, bzS] = P(0, hd - 0.55);
        seats.push({ x: +bxS.toFixed(2), z: +bzS.toFixed(2), ang: ang + Math.PI, kind: 'bench', source: `apt_pool_${r.id}` });
      }
      if (registerSO) {
        registerSO({ id: `so_apt_yard_${r.id}`, kind: 'apartment_lobby', name: `${r.n || 'Apartemen'} Pool & Deck`, x: cx, z: cz, actions: ['sit', 'rest', 'shelter_rain'], shelterValue: 0.72, provenance: 'named' });
      }
    } else {
      // Rusunami / Mid-rise Residential Compound: conblock plaza + emerald badminton/futsal court + Pendopo + sculpted motos
      emitRect(bld, cx, cz, u, v, -hw, hw, -hd, hd, 0.038, [0.87, 0.87, 0.84], 0, 0, 3.4);
      emitRect(bld, cx, cz, u, v, -hw + 0.9, 1.2, -hd + 0.9, hd - 0.9, 0.048, [0.16, 0.48, 0.34], 0, 1, 1);
      emitRect(bld, cx, cz, u, v, -hw + 0.9, 1.2, -0.05, 0.05, 0.055, [0.95, 0.95, 0.93], 0, 1, 1);
      const [gx, gz] = P(hw - 2.0, 0);
      for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]) {
        const [pxP, pzP] = P(hw - 2.0 + lx, lz);
        bld.addPrim('col', pxP, 0.04, pzP, 0, 0.14, 2.45, 0.14, [0.85, 0.84, 0.80]);
      }
      bld.addPrim('rbox', gx, 2.48, gz, ang, 3.1, 0.32, 3.1, [0.72, 0.28, 0.20]);
      const [mx, mz] = P(hw - 1.6, hd - 1.1);
      parkVehicle(ctx, mx, mz, ang, 0.04, 'moto');
      if (seats) {
        const [bxS, bzS] = P(-1.2, hd - 0.55);
        seats.push({ x: +bxS.toFixed(2), z: +bzS.toFixed(2), ang: ang + Math.PI, kind: 'bench', source: `rusun_yard_${r.id}` });
      }
      if (registerSO) {
        registerSO({ id: `so_rusun_yard_${r.id}`, kind: 'school_court', name: `${r.n || 'Rusun'} Taman & Lapangan`, x: cx, z: cz, actions: ['play_sport', 'sit', 'rest', 'shelter_rain'], shelterValue: 0.68, provenance: 'named' });
      }
    }

    if (ctx?.worldSimRegistry?.emitWalkSurface) {
      const spanX = Math.abs(u[0]) * hw + Math.abs(v[0]) * hd;
      const spanZ = Math.abs(u[1]) * hw + Math.abs(v[1]) * hd;
      ctx.worldSimRegistry.emitWalkSurface({
        id: `apt_yard_walk_${r.id}`, owner: r.id, surface: 'plaza',
        x0: cx - spanX, z0: cz - spanZ, x1: cx + spanX, z1: cz + spanZ, y: 0.24,
      });
    }
    aptYardsMounted++;
  }

  return { tpuMounted, schoolCourtsMounted, openPocketsMounted, aptYardsMounted };
}
