/**
 * Authoritative Citywide Building Portal Compiler & Spatial Lookup (`src/world/arch/parcel-portals.js`).
 *
 * Pure ES Module — Zero Three.js, Zero `Math.random()`, Zero per-query heap churn.
 * Converts canonical OSM building rings + precompiled JKP7 parcel metadata (`frontEdge`,
 * `secondEdge`, `frontClearM`, `frontConfidence`, `civicKind`) into a compact typed portal store
 * inside Layer 0 `worldSimRegistry` (~26 bytes/portal -> ~2.8 MB for all 108,368 Jakarta buildings),
 * keeping visual doors, lobbies, canopies, and NPC/vehicle drop-off anchors on one source of truth.
 */

import { FRONT_CONFIDENCE_MIN_STREET, isInstitutionalCivic } from '../buildings/civic-taxonomy.js';
import { ensureWorldSimRegistry } from './world-sim-registry.js';
import { gambirFrontageAccess } from './gambir-frontage-access.js';
import { getGambirWard } from '../gambir-admin-scope.js';
import { isUsableParcelFace, resolveMappedMainEntrance } from './mapped-main-entrances.js';

export const PORTAL_KIND = Object.freeze({
  DOOR: 0,
  RETAIL: 1,
  MALL_LOBBY: 2,
  OFFICE_LOBBY: 3,
  CIVIC: 4,
  TRANSIT: 5,
  SERVICE: 6,
});

export const PORTAL_SOURCE = Object.freeze({
  CANONICAL_FRONT_EDGE: 1,
  FALLBACK_LONGEST_EDGE: 2,
  SECONDARY_CORNER: 3,
  ROAD_ALIGNED_GANG: 4,
  OSM_MAPPED_MAIN: 5,
  SIMULATED_PARCEL_FACE: 6,
});

function signedArea2(ring) {
  let a = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % n];
    a += p0[0] * p1[1] - p1[0] * p0[1];
  }
  return a;
}

function resolvePortalProfile(typ = '', civicKind = 0, heightM = 0) {
  if (typ === 'stasiun' || typ === 'halte') return { kind: PORTAL_KIND.TRANSIT, widthM: 4.6 };
  if (typ === 'mall') return { kind: PORTAL_KIND.MALL_LOBBY, widthM: 5.2 };
  if (isInstitutionalCivic(civicKind) || typ === 'civic' || typ === 'masjid' || typ === 'sekolah' || typ === 'rs') {
    return { kind: PORTAL_KIND.CIVIC, widthM: 4.0 };
  }
  if (typ === 'kantor' || typ === 'hotel' || heightM >= 24) return { kind: PORTAL_KIND.OFFICE_LOBBY, widthM: 3.8 };
  if (typ === 'ruko' || typ === 'retail' || typ === 'cafe' || typ === 'minimarket' || typ === 'market') {
    return { kind: PORTAL_KIND.RETAIL, widthM: 2.6 };
  }
  return { kind: PORTAL_KIND.DOOR, widthM: 1.6 };
}

function edgeOutwardPortal(ring, edgeIdx, areaSign, clearM, widthM, kind, source, baseY = 0.24) {
  const n = ring.length;
  const p0 = ring[edgeIdx];
  const p1 = ring[(edgeIdx + 1) % n];
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const len = Math.hypot(dx, dz);
  if (!(len > 0.35)) return null;
  // In XZ (+X East, +Z South): area2 > 0 => outward = (dz, -dx); area2 < 0 => outward = (-dz, dx).
  const s = areaSign >= 0 ? 1 : -1;
  const nx = (s * dz) / len;
  const nz = (-s * dx) / len;
  const mx = (p0[0] + p1[0]) * 0.5;
  const mz = (p0[1] + p1[1]) * 0.5;
  const stepOut = Math.max(0.85, Math.min(2.4, clearM > 0 ? clearM * 0.5 : 1.35));
  const effW = Math.min(widthM, Math.max(0.9, len * 0.72));
  return {
    x: mx,
    y: baseY,
    z: mz,
    outX: mx + nx * stepOut,
    outZ: mz + nz * stepOut,
    nx,
    nz,
    edgeIdx,
    edgeLen: len,
    widthM: effW,
    kind,
    source,
  };
}

/**
 * Compute authoritative outward-facing primary (and optional corner secondary) entrance portal(s)
 * for a single building ring regardless of CW/CCW vertex winding.
 */
export function computeBuildingFrontPortal(ring, parcelRec = null, opts = {}) {
  if (!Array.isArray(ring) || ring.length < 3) return null;
  const n = ring.length;
  const a2 = signedArea2(ring);
  if (!(Math.abs(a2) > 1e-4)) return null;
  const areaSign = a2 >= 0 ? 1 : -1;

  let edgeIdx = -1;
  let source = PORTAL_SOURCE.FALLBACK_LONGEST_EDGE;
  const fk = parcelRec?.frontEdge ?? 255;
  const conf = parcelRec?.frontConfidence ?? 0;
  if (fk >= 0 && fk < n && (conf >= FRONT_CONFIDENCE_MIN_STREET || opts.shareParcelFace)) {
    edgeIdx = fk;
    if (conf >= FRONT_CONFIDENCE_MIN_STREET) source = PORTAL_SOURCE.CANONICAL_FRONT_EDGE;
  } else if (opts.roadTarget && Number.isFinite(opts.roadTarget.x) && Number.isFinite(opts.roadTarget.z)) {
    // Orient interior / non-canonical buildings directly toward their nearest ground road so doors & gang paths
    // never point blindly into a rear fence or empty green lawn!
    const rtx = opts.roadTarget.x, rtz = opts.roadTarget.z;
    const s = areaSign >= 0 ? 1 : -1;
    let maxLen = 1e-3;
    for (let i = 0; i < n; i++) {
      const p0 = ring[i], p1 = ring[(i + 1) % n];
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (l > maxLen) maxLen = l;
    }
    let bestScore = -Infinity;
    for (let i = 0; i < n; i++) {
      const p0 = ring[i], p1 = ring[(i + 1) % n];
      const ddx = p1[0] - p0[0], ddz = p1[1] - p0[1];
      const len = Math.hypot(ddx, ddz);
      if (len < 1.2) continue;
      const nx = (s * ddz) / len, nz = (-s * ddx) / len;
      const mx = (p0[0] + p1[0]) * 0.5, mz = (p0[1] + p1[1]) * 0.5;
      const toX = rtx - mx, toZ = rtz - mz;
      const toD = Math.hypot(toX, toZ) || 1;
      const align = (nx * toX + nz * toZ) / toD;
      const score = align * 0.78 + (len / maxLen) * 0.22;
      if (score > bestScore) { bestScore = score; edgeIdx = i; }
    }
    source = edgeIdx >= 0 ? PORTAL_SOURCE.ROAD_ALIGNED_GANG : PORTAL_SOURCE.FALLBACK_LONGEST_EDGE;
  }
  if (edgeIdx < 0) {
    let bestLen2 = -1;
    for (let i = 0; i < n; i++) {
      const p0 = ring[i];
      const p1 = ring[(i + 1) % n];
      const ddx = p1[0] - p0[0];
      const ddz = p1[1] - p0[1];
      const l2 = ddx * ddx + ddz * ddz;
      if (l2 > bestLen2) { bestLen2 = l2; edgeIdx = i; }
    }
  }
  if (edgeIdx < 0) return null;

  const profile = resolvePortalProfile(opts.typ || '', parcelRec?.civicKind || 0, opts.heightM || 0);
  const baseY = Number.isFinite(opts.baseY) ? opts.baseY : 0.24;
  const primary = edgeOutwardPortal(
    ring, edgeIdx, areaSign, parcelRec?.frontClearM || 0, profile.widthM, profile.kind, source, baseY
  );
  if (!primary) return null;

  let secondary = null;
  const sk = parcelRec?.secondEdge ?? 255;
  if (parcelRec?.isCorner && sk >= 0 && sk < n && sk !== edgeIdx && Math.abs(a2) > 90) {
    secondary = edgeOutwardPortal(
      ring, sk, areaSign, parcelRec?.secondClearM || parcelRec?.frontClearM || 0,
      Math.max(1.2, profile.widthM * 0.78), profile.kind, PORTAL_SOURCE.SECONDARY_CORNER, baseY
    );
  }
  return { primary, secondary };
}

/**
 * Compile compact typed portals for every building in `LIST` into Layer 0 `worldSimRegistry`.
 * Zero Three.js allocations, deterministic single linear pass.
 */
export function hydrateCitywideBuildingPortals(ctx, list, parcelStore = null) {
  if (!ctx || !Array.isArray(list) || !list.length) return { count: 0, canonical: 0, fallback: 0, secondary: 0 };
  const reg = ensureWorldSimRegistry(ctx);
  if (!reg?.setBuildingPortals) return { count: 0, canonical: 0, fallback: 0, secondary: 0 };

  const bid = ctx.BID;
  const roadIntel = ctx.roadIntel || null;
  const getGroundY = typeof ctx.getGroundY === 'function' ? ctx.getGroundY : null;
  const tmpPr = {};
  const maxEst = list.length + Math.ceil(list.length * 0.25) + 16;
  const ownerFid = new Int32Array(maxEst);
  const px = new Float32Array(maxEst);
  const py = new Float32Array(maxEst);
  const pz = new Float32Array(maxEst);
  const outX = new Float32Array(maxEst);
  const outZ = new Float32Array(maxEst);
  const widthM = new Float32Array(maxEst);
  const kind = new Uint8Array(maxEst);
  const source = new Uint8Array(maxEst);

  let count = 0, canonical = 0, roadAligned = 0, fallback = 0, secondaryCount = 0, gambirUnresolved = 0, gambirConfirmed = 0;
  let cap = maxEst;
  const grow = () => {
    const nextCap = cap * 2;
    const growI32 = (a) => { const b = new Int32Array(nextCap); b.set(a); return b; };
    const growF32 = (a) => { const b = new Float32Array(nextCap); b.set(a); return b; };
    const growU8 = (a) => { const b = new Uint8Array(nextCap); b.set(a); return b; };
    packedRef.ownerFid = growI32(packedRef.ownerFid);
    packedRef.x = growF32(packedRef.x);
    packedRef.y = growF32(packedRef.y);
    packedRef.z = growF32(packedRef.z);
    packedRef.outX = growF32(packedRef.outX);
    packedRef.outZ = growF32(packedRef.outZ);
    packedRef.widthM = growF32(packedRef.widthM);
    packedRef.kind = growU8(packedRef.kind);
    packedRef.source = growU8(packedRef.source);
    cap = nextCap;
  };
  const packedRef = { ownerFid, x: px, y: py, z: pz, outX, outZ, widthM, kind, source };
  const gambirWards = {};

  const push = (fid, pt) => {
    if (count >= cap) grow();
    packedRef.ownerFid[count] = fid;
    packedRef.x[count] = pt.x;
    packedRef.y[count] = pt.y;
    packedRef.z[count] = pt.z;
    packedRef.outX[count] = pt.outX;
    packedRef.outZ[count] = pt.outZ;
    packedRef.widthM[count] = pt.widthM;
    packedRef.kind[count] = pt.kind;
    packedRef.source[count] = pt.source;
    count++;
  };

  for (let i = 0; i < list.length; i++) {
    const B = list[i];
    if (!B || B.typ === 'kanopi') continue;
    const ring = B.ring || B.r?._ring;
    if (!Array.isArray(ring) || ring.length < 3) continue;
    const id = B.r?.id;
    const fid = (id != null && bid?.get) ? (bid.get(id) ?? -1) : -1;
    const pr = (parcelStore && id != null) ? parcelStore.readInto(id, tmpPr) : null;
    const access = gambirFrontageAccess(ctx,B,pr);
    if(access!==undefined){
      const ward=getGambirWard(...(B.c||ring[0]));
      const bucket=gambirWards[ward] ||= {confirmed:0,unresolved:0,sample:null};
      if(access) {bucket.confirmed++; bucket.sample ||= {building:id,road:access.roadId,door:access.door,curb:access.curb};}
      else bucket.unresolved++;
    }
    if (access === null) { gambirUnresolved++; continue; }
    const y0 = Number.isFinite(B.mh) ? B.mh : (getGroundY ? getGroundY(ring[0][0], ring[0][1]) : 0.24);
    let roadTarget = null;
    const mapped = access === undefined ? resolveMappedMainEntrance(B,pr) : null;
    const simulated = !pr && B.r?._reconstructedParcel && isUsableParcelFace(ring,B.r._parcelFrame)
      ? B.r._parcelFrame : null;
    const face = pr || simulated;
    const sharedFace = isUsableParcelFace(ring,face);
    if (roadIntel && !mapped && !sharedFace) {
      const cx = B.c ? B.c[0] : ring[0][0];
      const cz = B.c ? B.c[1] : ring[0][1];
      const hit = roadIntel.queryGroundRoad(cx, cz, { driveOnly: false, maxDist: 48 });
      if (hit && Number.isFinite(hit.projX) && Number.isFinite(hit.projZ)) {
        roadTarget = { x: hit.projX, z: hit.projZ };
      }
    }
    const res = computeBuildingFrontPortal(ring, mapped ? {frontEdge:mapped.edge} : face,
      { typ: B.typ, heightM: B.r?.h || 0, baseY: y0, roadTarget, shareParcelFace:sharedFace||!!mapped });
    if (!res) continue;
    if(mapped){
      [res.primary.x,res.primary.z]=mapped.door;
      res.primary.outX=res.primary.x+mapped.nx*.85;res.primary.outZ=res.primary.z+mapped.nz*.85;
      res.primary.source=PORTAL_SOURCE.OSM_MAPPED_MAIN;
      res.secondary=null;
    } else if (simulated) {
      res.primary.source=PORTAL_SOURCE.SIMULATED_PARCEL_FACE;
      res.secondary=null;
    } else if(sharedFace && pr.frontConfidence<FRONT_CONFIDENCE_MIN_STREET) res.secondary=null;
    if (access) {
      res.primary.outX=access.curb[0]; res.primary.outZ=access.curb[1];
      res.secondary=null; gambirConfirmed++;
    }
    push(fid, res.primary);
    if (res.primary.source === PORTAL_SOURCE.CANONICAL_FRONT_EDGE) canonical++;
    else if (res.primary.source === PORTAL_SOURCE.ROAD_ALIGNED_GANG) roadAligned++;
    else fallback++;
    if (res.secondary) {
      push(fid, res.secondary);
      secondaryCount++;
    }
  }

  const packed = {
    count,
    ownerFid: packedRef.ownerFid.subarray(0, count),
    x: packedRef.x.subarray(0, count),
    y: packedRef.y.subarray(0, count),
    z: packedRef.z.subarray(0, count),
    outX: packedRef.outX.subarray(0, count),
    outZ: packedRef.outZ.subarray(0, count),
    widthM: packedRef.widthM.subarray(0, count),
    kind: packedRef.kind.subarray(0, count),
    source: packedRef.source.subarray(0, count),
  };
  reg.setBuildingPortals(packed);

  ctx.getBuildingEntrance = (idOrFid) => {
    const fid = typeof idOrFid === 'number' ? idOrFid : (bid?.get?.(idOrFid) ?? -1);
    if (fid < 0) return null;
    return reg.getBuildingPortal(fid);
  };

  if (typeof window !== 'undefined') {
    window.__portalAudit = () => ({
      totalBuildingPortals: count,
      gambirConfirmed, gambirUnresolved, gambirWards,
      canonical,
      roadAligned,
      fallback,
      secondary: secondaryCount,
      registryStats: reg.getStats(),
      sampleNearestCam: (() => {
        const cx = ctx.CAM?.cur?.x ?? 0;
        const cz = ctx.CAM?.cur?.z ?? 0;
        const hits = reg.queryBuildingPortalsNear(cx, cz, 80, []);
        return { near80m: hits.length, firstIdx: hits[0] ?? -1 };
      })(),
    });
  }

  return { count, canonical, roadAligned, fallback, secondary: secondaryCount, gambirConfirmed, gambirUnresolved };
}
