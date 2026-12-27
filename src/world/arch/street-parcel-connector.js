/**
 * Zero-Gap Street-to-Parcel Connector & Spatial Connectivity Contract (Pure ES Module, Zero Three.js).
 *
 * Bridges the dead `publicStripM` gap between private parcel aprons (`frontClearM - 0.38`) and the
 * adjacent road carriageway (`roadClearM - 0.10`) with:
 *   1. Continuous paved sidewalk verge (conblock / concrete) eliminating bare green grass moats.
 *   2. Flush dropped-curb vehicle driveway bridge (for carports, Damkar bays, Polsek, Puskesmas, commercial lots).
 *   3. Pedestrian door threshold connector.
 *   4. Authoritative `worldSimRegistry` walkable corridor + `WORLD_ANCHORS.parcelLinks` connectivity record
 *      so citizens and vehicles navigate continuously from road edge -> curb cut -> parcel -> building portal.
 */

import { roadAccessFor } from '../../sim/spatial/road-access-policy.js';

const DRIVEWAY_CONC = [0.78, 0.79, 0.80];
const VERGE_CONBLOCK = [0.85, 0.86, 0.84];
const VERGE_CONC = [0.86, 0.86, 0.84];
const PED_WALK_TINT = [0.88, 0.88, 0.86];
const roadIndexes = new WeakMap();

function rawGroundRoad(ctx,intel,id){
  const rows=ctx?.REC?.r;
  if(!Array.isArray(rows))return intel?.getRoad?.(id) ?? null;
  let indexed=roadIndexes.get(rows);
  if(!indexed || indexed.count!==rows.length){
    indexed={count:rows.length,roads:new Map(rows.map(r=>[r.id,r]))};
    roadIndexes.set(rows,indexed);
  }
  return indexed.roads.get(id) ?? null;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Compute exact safe road edge offset at a given edge parameter `u`, honoring oblique road taper.
 * Uses `frame.maxOAt` (which is measured against `frontClearM`) plus `frame.publicStripM`, clamped
 * strictly inside `roadClearM - 0.12` so zero geometry ever invades road asphalt.
 */
function safeStreetEdgeAt(frame, u, maxBridgeM) {
  const pub = Math.max(0, Number(frame.publicStripM || 0));
  const roadClr = Math.max(frame.frontClearM || 0, Number(frame.roadClearM || 0));
  const privateMax = frame.maxOAt ? frame.maxOAt(u, frame.frontClearM || 0) : Math.max(0, (frame.frontClearM || 0) - 0.38);
  const fullEdge = Math.min(roadClr - 0.12, privateMax + pub + 0.26);
  return Math.min(maxBridgeM, Math.max(0, fullEdge));
}

/**
 * Emit a zero-gap paved bridge across `publicStripM` connecting a parcel apron (`apronD`) to the
 * adjacent street curb/carriageway edge. Safe on oblique corners and dead-end streets.
 */
export function emitStreetParcelBridge(frame, bld, opts = {}) {
  if (!frame || !bld || frame.mh > 0.5 || frame.trustedStreetFront === false) return { bridged: false, bridgeEndM: 0 };
  const l = frame.l || 0;
  if (l < 1.8) return { bridged: false, bridgeEndM: 0 };

  const apronD = Math.max(0, Number(opts.apronD || 0));
  const roadClr = Math.max(apronD, Number(frame.roadClearM || (frame.frontClearM || 0) + (frame.publicStripM || 0)));
  const maxBridge = Math.min(roadClr - 0.10, apronD + Math.max(0, Number(frame.publicStripM || 0)) + 0.55);
  if (maxBridge <= apronD + 0.14) return { bridged: false, bridgeEndM: apronD };

  const u0 = frame.partyWallL ? 0.0 : 0.04;
  const u1 = frame.partyWallR ? l : l - 0.04;
  const oEndL = safeStreetEdgeAt(frame, u0, maxBridge);
  const oEndR = safeStreetEdgeAt(frame, u1, maxBridge);
  const oStart = Math.max(0.02, apronD - 0.06);
  if (oEndL <= oStart + 0.10 && oEndR <= oStart + 0.10) return { bridged: false, bridgeEndM: apronD };

  const dL = Math.max(oStart + 0.08, oEndL);
  const dR = Math.max(oStart + 0.08, oEndR);
  const tileIdx = opts.vergeTile ?? ((frame.roadClass || 0) >= 3 ? 0 : 1);
  const tint = opts.vergeTint || (tileIdx === 0 ? VERGE_CONBLOCK : VERGE_CONC);

  // 1) Continuous sidewalk verge spanning across `publicStripM` (kills green grass moat!)
  const p0 = frame.P(u0, oStart), p1 = frame.P(u1, oStart);
  const p2 = frame.P(u1, dR), p3 = frame.P(u0, dL);
  bld.addSiteQuad(
    p0[0], p0[1], p1[0], p1[1], p2[0], p2[1], p3[0], p3[1],
    frame.mh + 0.019, (u1 - u0) / 3.2, ((dL + dR) * 0.5 - oStart) / 3.2,
    tint, tileIdx, 0, 0
  );

  // 2) Dropped-curb concrete/asphalt driveway ramp straight to road carriageway edge
  let hasDriveway = false;
  if (opts.driveU0 !== undefined && opts.driveU1 !== undefined && opts.driveU1 > opts.driveU0 + 0.8) {
    const du0 = clamp(opts.driveU0, u0, u1);
    const du1 = clamp(opts.driveU1, u0, u1);
    const ddL = Math.min(roadClr - 0.05, safeStreetEdgeAt(frame, du0, maxBridge + 0.08));
    const ddR = Math.min(roadClr - 0.05, safeStreetEdgeAt(frame, du1, maxBridge + 0.08));
    if (du1 > du0 + 0.8 && ddL > oStart + 0.12 && ddR > oStart + 0.12) {
      const q0 = frame.P(du0, Math.max(0.02, oStart - 0.08));
      const q1 = frame.P(du1, Math.max(0.02, oStart - 0.08));
      const q2 = frame.P(du1, ddR);
      const q3 = frame.P(du0, ddL);
      bld.addSiteQuad(
        q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1],
        frame.mh + 0.026, (du1 - du0) / 2.8, ((ddL + ddR) * 0.5 - oStart) / 2.8,
        opts.driveTint || DRIVEWAY_CONC, opts.driveTile ?? 1, 0, 0
      );
      hasDriveway = true;
    }
  }

  // 3) Pedestrian door threshold connector bridge
  if (Number.isFinite(opts.pedU) && opts.pedHalfW > 0.3) {
    const pu0 = clamp(opts.pedU - opts.pedHalfW, u0, u1);
    const pu1 = clamp(opts.pedU + opts.pedHalfW, u0, u1);
    const pdL = safeStreetEdgeAt(frame, pu0, maxBridge);
    const pdR = safeStreetEdgeAt(frame, pu1, maxBridge);
    if (pu1 > pu0 + 0.5 && pdL > oStart + 0.10 && pdR > oStart + 0.10) {
      const r0 = frame.P(pu0, oStart), r1 = frame.P(pu1, oStart);
      const r2 = frame.P(pu1, pdR), r3 = frame.P(pu0, pdL);
      bld.addSiteQuad(
        r0[0], r0[1], r1[0], r1[1], r2[0], r2[1], r3[0], r3[1],
        frame.mh + 0.024, (pu1 - pu0) / 2.4, ((pdL + pdR) * 0.5 - oStart) / 2.4,
        PED_WALK_TINT, 7, 0, 0
      );
    }
  }

  const bridgeEndM = (dL + dR) * 0.5;
  frame._streetBridged = true;
  frame._bridgeEndM = bridgeEndM;
  return { bridged: true, bridgeEndM, hasDriveway };
}

/**
 * Register the authoritative Street-to-Parcel spatial connectivity link into `ctx.worldSimRegistry`
 * and `ctx.WORLD_ANCHORS.parcelLinks` (deduped by building ID) so citizens and vehicles share
 * one unbroken navigable link from road carriageway -> curb entry -> parcel apron -> building door.
 */
export function registerStreetParcelLink(ctx, frame, opts = {}) {
  if (!ctx || !frame || frame.mh > 0.5) return null;
  if (frame.gambirAccess === null || frame.mappedMainEntrance) return null;
  const id = opts.buildingId || frame.buildingId || '';
  if (!id) return null;

  const wa = ctx.WORLD_ANCHORS || (ctx.WORLD_ANCHORS = {});
  const seen = wa._parcelLinkIds || (wa._parcelLinkIds = new Set());
  if (seen.has(id)) return null;

  const l = frame.l || 0;
  const doorU = clamp(Number.isFinite(opts.doorU) ? opts.doorU : l * 0.5, 0.2, Math.max(0.2, l - 0.2));
  if (frame.gambirAccess) {
    // The typed simulation entrance and visible facade share one center and one
    // road. No diagonal AABB walk stamp: that would make adjacent walls walkable.
    const a=frame.gambirAccess;
    const link={id,kind:opts.kind||'parcel',roadName:frame.roadName||'',roadId:a.roadId,
      roadClass:frame.roadClass|0,vehicleAccess:false,hasDriveway:false,accessMode:'verified_frontage',
      doorX:a.door[0],doorZ:a.door[1],curbX:a.curb[0],curbZ:a.curb[1],
      spanM:Math.hypot(a.curb[0]-a.door[0],a.curb[1]-a.door[1])};
    seen.add(id);(wa.parcelLinks ||= []).push(link);
    return link;
  }
  const roadClr = Math.max(frame.frontClearM || 0, Number(frame.roadClearM || 0));
  const curbO = Math.min(Math.max(0.6, roadClr - 0.15), 11.0);
  const [doorX, doorZ] = frame.P(doorU, 0.05);
  const [curbX, curbZ] = frame.P(doorU, curbO);
  const nav=ctx.navWorld,intel=ctx.roadIntel;
  const [ax,az]=frame.P(doorU,Math.min(.85,curbO*.8));
  const hit=intel?.queryGroundRoad?.(curbX,curbZ,{driveOnly:false,maxDist:1.1});
  const rr=hit?.roadId && rawGroundRoad(ctx,intel,hit.roadId);
  if(!rr || roadAccessFor(rr,'foot')!=='open' || (frame.roadName && rr.n && rr.n!==frame.roadName) ||
      !nav?.isSegmentWalkable?.(ax,az,curbX,curbZ,false,.25))return null;

  const link = {
    id,
    kind: opts.kind || 'parcel',
    roadName: frame.roadName || '',
    roadId:hit.roadId,
    roadClass: frame.roadClass | 0,
    vehicleAccess: frame.vehicleAccess !== false,
    hasDriveway: !!opts.hasDriveway,
    doorX: +doorX.toFixed(2),
    doorZ: +doorZ.toFixed(2),
    curbX: +curbX.toFixed(2),
    curbZ: +curbZ.toFixed(2),
    spanM: +curbO.toFixed(2),
  };
  seen.add(id);(wa.parcelLinks ||= []).push(link);
  return link;
}

/**
 * Connect interior / 2nd-row / non-street-front buildings (`trustedStreetFront === false` or unbridged
 * setback `3..36 m` from nearest street) with a real paved Indonesian `Gang Conblock` pedestrian/motorbike
 * access strip + walkable `worldSimRegistry` corridor + `WORLD_ANCHORS.parcelLinks` record.
 *
 * Strictly stops before road asphalt AND aborts segments that would clip inside a neighboring building.
 */
export function emitInteriorGangAccessConnector(B, frame, bld, ctx, opts = {}) {
  if (!B || !frame || !bld || frame.mh > 0.5 || frame._streetBridged) return { connected: false, spanM: 0 };
  if (frame.gambirAccess !== undefined || frame.mappedMainEntrance) return { connected: false, spanM: 0 };
  const roadIntel = opts.roadIntel || ctx?.roadIntel || null;
  if (!roadIntel || typeof roadIntel.queryGroundRoad !== 'function') return { connected: false, spanM: 0 };

  const id = opts.buildingId || frame.buildingId || B.r?.id || '';
  const l = frame.l || 0;
  if (l < 1.6) return { connected: false, spanM: 0 };
  const doorU = clamp(Number.isFinite(opts.doorU) ? opts.doorU : l * 0.5, 0.25, Math.max(0.25, l - 0.25));
  const [doorX, doorZ] = frame.P(doorU, 0.12);

  const hit = roadIntel.queryGroundRoad(doorX, doorZ, { driveOnly: false, maxDist: opts.maxDistM ?? 36.0 });
  if (!hit || !Number.isFinite(hit.projX) || !Number.isFinite(hit.projZ)) return { connected: false, spanM: 0 };
  const road=rawGroundRoad(ctx,roadIntel,hit.roadId);
  if(!road || !/^(footway|pedestrian|path|steps|living_street|residential|unclassified|service|tertiary|secondary|primary)$/.test(road.c) ||
      roadAccessFor(road.raw ?? road,'foot')!=='open') return {connected:false,spanM:0};

  // Target the safe roadside verge outside road half-width (never overlap asphalt!)
  const targetX = hit.projX + (hit.nx || 0) * ((hit.hw || 2.5) + 0.32);
  const targetZ = hit.projZ + (hit.nz || 0) * ((hit.hw || 2.5) + 0.32);
  const dx = targetX - doorX, dz = targetZ - doorZ;
  const totalLen = Math.hypot(dx, dz);
  if (totalLen < 1.1 || totalLen > 36.0) return { connected: false, spanM: 0 };

  const ux = dx / totalLen, uz = dz / totalLen;
  if (!frame.n || ux * frame.n[0] + uz * frame.n[1] < 0.45) return { connected: false, spanM: 0 };
  const px = -uz, pz = ux; // perpendicular for 1.65m gang width
  const halfW = Math.min(0.95, Math.max(0.68, opts.halfW ?? 0.82));
  const inBldFn = opts.inBld || ctx?.obstacleIndex?.inBld || ctx?.inBld || null;

  // An incomplete or uncertified spur must not publish a pedestrian shortcut.
  // Sample the full-width strip, including the requested landing. The first
  // half metre belongs to this threshold, so its own facade is not a blocker.
  if (!inBldFn) return { connected: false, spanM: 0 };
  const nav=ctx?.navWorld;
  const distToFirstProbe=Math.min(1,totalLen);
  if (!nav?.isSegmentWalkable?.(doorX+ux*distToFirstProbe,doorZ+uz*distToFirstProbe,targetX,targetZ,false,.35)) {
    return { connected: false, spanM: 0 };
  }
  const hop = 0.45;
  const safeEnd = totalLen;
  for (let s = Math.min(0.45,totalLen); ; s = Math.min(totalLen, s + hop)) {
    const sx = doorX + ux * s, sz = doorZ + uz * s;
    if (inBldFn(sx,sz,halfW + .08) || roadIntel.isOnGroundCarriageway?.(sx,sz,.08)) return { connected: false, spanM: 0 };
    if (s >= totalLen) break;
  }

  const ex = doorX + ux * safeEnd, ez = doorZ + uz * safeEnd;
  const q0x = doorX - px * halfW, q0z = doorZ - pz * halfW;
  const q1x = doorX + px * halfW, q1z = doorZ + pz * halfW;
  const q2x = ex + px * halfW, q2z = ez + pz * halfW;
  const q3x = ex - px * halfW, q3z = ez - pz * halfW;

  bld.addSiteQuad(
    q0x, q0z, q1x, q1z, q2x, q2z, q3x, q3z,
    frame.mh + 0.022, (halfW * 2) / 2.2, safeEnd / 2.6,
    VERGE_CONBLOCK, 0, 0, 0
  );
  frame._streetBridged = true;
  frame._gangConnected = true;

  // Register unbroken navigable gang walkway + parcelLink (deduped by id)
  if (ctx && id) {
    const wa = ctx.WORLD_ANCHORS || (ctx.WORLD_ANCHORS = {});
    const seen = wa._parcelLinkIds || (wa._parcelLinkIds = new Set());
    if (!seen.has(id)) {
      seen.add(id);
      const links = wa.parcelLinks || (wa.parcelLinks = []);
      links.push({
        id,
        kind: 'gang_access',
        roadName: hit.roadId || '',
        roadClass: 0,
        vehicleAccess: false,
        hasDriveway: false,
        accessMode: 'gang_alley',
        doorX: +doorX.toFixed(2),
        doorZ: +doorZ.toFixed(2),
        curbX: +ex.toFixed(2),
        curbZ: +ez.toFixed(2),
        spanM: +safeEnd.toFixed(2),
      });
      // Nav already owns the actual strip. A bounding-box walk stamp would
      // include unrelated land and corners of adjacent buildings.
    }
  }

  return { connected: true, spanM: +safeEnd.toFixed(2), roadId: hit.roadId || '' };
}
