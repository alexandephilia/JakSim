/**
 * Live 1:1 Surface Parking Bay Manager (`src/sim/traffic/parking/surface-parking-manager.js`).
 *
 * Extracted out of `src/sim/traffic.js` and synchronized 1:1 with Layer 0 `worldSimRegistry.parkingBays`:
 *   - Resolves aisle-verified C1 cubic Hermite pull-out & pull-in bay portals (parallel & angled/reverse)
 *   - Reserves/releases bays for walking Gambir/citywide citizens (`reserveBayForDriver`, `releaseBayReservation`)
 *   - Physically launches parked vehicles into live traffic (`launchVehicleFromBay`) and vacates the stall
 *   - Completes live parking entries (`completeBayArrival`), binds `vehicleLedger`, and emits `bayArrivals`
 *     so drivers step directly out of the car door onto the Pedestrian NavField (SimCity closed loop!).
 *
 * Zero `Math.random()`. Zero static decorative-only parking illusions.
 */
import * as THREE from 'three';
import { ensureWorldSimRegistry } from '../../../world/arch/world-sim-registry.js';
import { VEH_PARKED } from '../../vehicle-ledger.js';
import { evalPortalPathInto } from '../../vehicle-portals.js';
import { isBayFailed, markFailedBay } from '../../agent-behavior-core.js';
import { isPointInCertifiedRegion } from '../../pedestrian/spatial/regional-graph.js';

export function isMotoParkingKind(kind) {
  return typeof kind === 'string' && (kind === 'motor' || kind.startsWith('moto'));
}

export function isHeavyParkingKind(kind) {
  return kind === 'busSingle' || kind === 'truck' || kind === 'coach' || kind === 'container';
}

export function createSurfaceParkingManager(deps) {
  const {
    ctx,
    SX0, SZ0, EDGE_TILE_SZ, _etMap,
    VT, VMESH, PARK_MESH, VEH, PORTAL_VEH, VEH_CAP,
    R, rr,
    syncParkedGrid,
    canUseEdge,
    pickVehicleAppearance,
    setNextEdge,
    chooseNext,
    allocVehUid,
    vehAdd,
    portalVehAdd,
    markParkMeshDirty,
    getVehicleLedger,
    barrierGraph = null,
  } = deps;

  const _bayPortalCache = [];
  const _bayByEdge = new Map();
  const _bayEdgeGrid = new Map();
  const _bayArrivals = [];
  const _bayColPool = Array.from({ length: 64 }, () => new THREE.Color(0.72, 0.74, 0.76));
  let _bayColPtr = 0;
  let _bayIndexedLen = 0;
  let _bayVacatedCount = 0;
  let _bayVersion = 1;
  const _bayStats = {
    totalBays: 0,
    accessibleBays: 0,
    vacatedBays: 0,
    departures: 0,
    arrivals: 0,
    abortedExits: 0,
  };
  const _bayProjTmp = [0, 0, 0, 0];
  const _bayArcTmp = [0, 0, 0, 0];
  const _bayDoorTmp = { x: 0, y: 0.24, z: 0, side: 1 };

  function _syncLayer0Bay(bi, pk, accessible = false) {
    const reg = ensureWorldSimRegistry(ctx);
    if (!reg || !pk) return;
    const bayId = `park_bay_${bi}`;
    const existing = reg.parkingBayById?.get?.(bayId);
    const occupied = !pk._vacated && !pk._wreck;
    if (existing) {
      existing.occupied = occupied;
      existing.accessible = existing.accessible || accessible;
      existing.kind = pk.kind || existing.kind;
      existing.reservedByPed = pk._reservedByPed ?? -1;
      return;
    }
    reg.emitParkingBay({
      id: bayId,
      bayIdx: bi,
      x: pk.x,
      y: pk.y ?? 0.14,
      z: pk.z,
      yaw: pk.yaw || 0,
      kind: pk.kind || 'car',
      occupied,
      accessible,
      reservedByPed: pk._reservedByPed ?? -1,
    });
  }

  function bayKindToVeh(kind) {
    if (isMotoParkingKind(kind)) {
      return { type: 'moto', sub: kind === 'motoOjol' ? 'motoOjol' : 'moto' };
    }
    if (kind === 'taxi') return { type: 'taxi', sub: 'taxi' };
    if (kind === 'boxvan') return { type: 'boxvan', sub: 'boxvan' };
    if (kind === 'mikro') return { type: 'mikro', sub: 'mikro' };
    if (kind === 'bajaj') return { type: 'bajaj', sub: 'bajaj' };
    return { type: 'car', sub: (kind && VMESH[kind]) ? kind : 'car' };
  }

  function bayDoorPos(pk, out, parkGrid = null) {
    const yaw = pk.yaw || 0;
    const fx = Math.cos(yaw), fz = -Math.sin(yaw);
    const rx = -fz, rz = fx;
    const isMoto = isMotoParkingKind(pk.kind) || pk.isOjolStand;
    const sideOff = isMoto ? 0.96 : 1.56;
    const sy = pk.y ?? 0.24;
    const inBldFn = ctx.inBld || ctx.obstacleIndex?.inBld || null;
    const roadNearFn = ctx.roadNear || null;
    const statClrFn = ctx.localCrowdNav?.measureStaticClearance || null;
    const cell = parkGrid ? parkGrid.get(((Math.floor(pk.x / 240) + 1024) << 12) | (Math.floor(pk.z / 240) + 1024)) : null;
    let bestSide = ((pk._bayIdx || 0) & 1) ? 1 : -1;
    let bestScore = -1e9;
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? 1 : -1;
      const sx = pk.x + rx * side * sideOff;
      const sz = pk.z + rz * side * sideOff;
      let score = side === (((pk._bayIdx || 0) & 1) ? 1 : -1) ? 0.01 : 0;
      if (inBldFn && inBldFn(sx, sz, 0.35)) score -= 100;
      if (statClrFn) {
        const clr = statClrFn(sx, sy, sz, 0.30);
        if (Number.isFinite(clr)) score += clr < -0.02 ? -50 : Math.min(1.5, clr * 4.0);
      }
      if (roadNearFn && roadNearFn(sx, sz, -1, 0.20)) score -= 25;
      if (cell) {
        for (let ci = 0; ci < cell.length; ci++) {
          const o = cell[ci];
          if (!o || o === pk || o._vacated || o._wreck) continue;
          const d2 = (o.x - sx) * (o.x - sx) + (o.z - sz) * (o.z - sz);
          if (d2 < 1.15 * 1.15) { score -= 40; break; }
        }
      }
      if (score > bestScore) { bestScore = score; bestSide = side; }
    }
    out.x = pk.x + rx * bestSide * sideOff;
    out.z = pk.z + rz * bestSide * sideOff;
    out.y = sy;
    out.side = bestSide;
    return out;
  }

  function resolveBayPortal(parkList, bi, parkGrid) {
    const pk = parkList[bi];
    if (!pk || pk.isOjolStand || isHeavyParkingKind(pk.kind) || !Number.isFinite(pk.x) || !Number.isFinite(pk.z)) return false;
    const vehicleLedger = getVehicleLedger();
    const pkY = pk.y ?? 0;
    const bg = barrierGraph || ctx.barrierGraph || null;
    const isMotoBay = isMotoParkingKind(pk.kind);
    const barPad = isMotoBay ? 0.20 : 0.26;
    let bestE = null, bestS = 0, bestX = 0, bestZ = 0, bestTx = 1, bestTz = 0, bestEffD2 = 26 * 26, bestRawD2 = 26 * 26;
    const tgx = Math.floor((pk.x - SX0) / EDGE_TILE_SZ);
    const tgz = Math.floor((pk.z - SZ0) / EDGE_TILE_SZ);
    for (let tdxI = -1; tdxI <= 1; tdxI++) for (let tdzI = -1; tdzI <= 1; tdzI++) {
      const tl = _etMap.get(((tgx + tdxI + 256) << 12) | (tgz + tdzI + 256));
      if (!tl || !tl.edges || !tl.edges.length) continue;
      const edges = tl.edges;
      for (let ei = 0; ei < edges.length; ei++) {
        const e = edges[ei];
        if (!e || e.isToll || e.bus || e.isTinyAlley || e._cut || e.rd?.yfn || !e.lanes?.[0] || e.pl.L < 7.0 || e.yA >= 2.2) continue;
        const eyA = e.yA || 0;
        const eyB = Number.isFinite(e.yB) ? e.yB : eyA;
        if (Math.abs(pkY - eyA) > 1.25 && Math.abs(pkY - eyB) > 1.25) continue;
        if (Math.abs(e.midX - pk.x) > e.pl.L * 0.55 + 28 || Math.abs(e.midZ - pk.z) > e.pl.L * 0.55 + 28) continue;
        const isServiceAisle = e.r?.c === 'service';
        const nSamp = Math.min(7, Math.max(2, Math.ceil(e.pl.L / 12)));
        let eBestEffD2 = bestEffD2, eBestRawD2 = 0, eBestS = 0, eBestX = 0, eBestZ = 0, eBestTx = 1, eBestTz = 0, eHit = false;
        for (let k = 0; k <= nSamp; k++) {
          const s = 2.0 + ((e.pl.L - 4.0) * k) / nSamp;
          if (Math.abs(pkY - e.yat(s)) > 1.25) continue;
          e.lanes[0].atInto(s, _bayProjTmp);
          const dx = _bayProjTmp[0] - pk.x, dz = _bayProjTmp[1] - pk.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < 2.6 * 2.6 || d2 >= 26 * 26) continue;
          const effD2 = isServiceAisle ? d2 * 0.68 : d2;
          if (effD2 >= eBestEffD2) continue;
          eBestEffD2 = effD2;
          eBestRawD2 = d2;
          eBestS = s;
          eBestX = _bayProjTmp[0]; eBestZ = _bayProjTmp[1];
          eBestTx = _bayProjTmp[2]; eBestTz = _bayProjTmp[3];
          eHit = true;
        }
        // Test fence/barrier intersection ONCE per edge at its closest sample (7x fewer queries!)
        if (eHit && (!bg || !bg.segmentCrossesBarrier(pk.x, pk.z, eBestX, eBestZ, barPad))) {
          bestEffD2 = eBestEffD2;
          bestRawD2 = eBestRawD2;
          bestE = e; bestS = eBestS;
          bestX = eBestX; bestZ = eBestZ;
          bestTx = eBestTx; bestTz = eBestTz;
        }
      }
    }
    if (!bestE) {
      _syncLayer0Bay(bi, pk, false);
      return false;
    }
    const dist = Math.sqrt(bestRawD2);
    const yaw = pk.yaw || 0;
    const fx = Math.cos(yaw), fz = -Math.sin(yaw);
    const toX = (bestX - pk.x) / dist, toZ = (bestZ - pk.z) / dist;
    const dotF = toX * fx + toZ * fz;
    let isParallel = false;
    let outX, outZ;
    let curbX = bestX, curbZ = bestZ, curbS = bestS, curbTx = bestTx, curbTz = bestTz;
    if (Math.abs(dotF) < 0.30) {
      const alignLane = fx * bestTx + fz * bestTz;
      if (dist > 4.5 || alignLane < 0.72 || bestS < 4.0 || bestE.pl.L < bestS + 4.5) {
        _syncLayer0Bay(bi, pk, false);
        return false;
      }
      if (parkGrid && parkGrid.size) {
        const gxP = Math.floor(pk.x / 240), gzP = Math.floor(pk.z / 240);
        const fwdNeed = isMotoBay ? 3.2 : 5.2;
        const rearNeed = isMotoBay ? 2.6 : 4.2;
        const latLim = isMotoBay ? 0.95 : 1.35;
        let fwdBlocked = false, rearBlocked = false;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const cell = parkGrid.get(((gxP + dx + 1024) << 12) | (gzP + dz + 1024));
          if (!cell) continue;
          for (let ci = 0; ci < cell.length; ci++) {
            const o = cell[ci];
            if (!o || o === pk || o.isOjolStand || o._vacated || o._wreck) continue;
            const rx = o.x - pk.x, rz = o.z - pk.z;
            const lat = Math.abs(rx * bestTz - rz * bestTx);
            if (lat >= latLim) continue;
            const fwd = rx * bestTx + rz * bestTz;
            if (fwd > 1.8 && fwd < fwdNeed) fwdBlocked = true;
            else if (fwd < -1.8 && fwd > -rearNeed) rearBlocked = true;
          }
        }
        if (fwdBlocked || rearBlocked) {
          _syncLayer0Bay(bi, pk, false);
          return false;
        }
      }
      isParallel = true;
      curbS = Math.min(bestE.pl.L - 1.5, bestS + (isMotoBay ? 2.6 : 3.8));
      bestE.lanes[0].atInto(curbS, _bayProjTmp);
      curbX = _bayProjTmp[0]; curbZ = _bayProjTmp[1];
      curbTx = _bayProjTmp[2]; curbTz = _bayProjTmp[3];
      outX = bestTx; outZ = bestTz;
    } else {
      outX = dotF >= 0 ? fx : -fx;
      outZ = dotF >= 0 ? fz : -fz;
      if (parkGrid && parkGrid.size) {
        const ax = pk.x + outX * 2.7, az = pk.z + outZ * 2.7;
        const sdx = curbX - ax, sdz = curbZ - az, sl2 = sdx * sdx + sdz * sdz;
        if (sl2 > 0.5) {
          const gx = Math.floor(pk.x / 240), gz = Math.floor(pk.z / 240);
          for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
            const cell = parkGrid.get(((gx + dx + 1024) << 12) | (gz + dz + 1024));
            if (!cell) continue;
            for (let ci = 0; ci < cell.length; ci++) {
              const o = cell[ci];
              if (!o || o === pk || o.isOjolStand || o._vacated) continue;
              const t = Math.max(0, Math.min(1, ((o.x - ax) * sdx + (o.z - az) * sdz) / sl2));
              const px = ax + sdx * t, pz = az + sdz * t;
              const od2 = (o.x - px) * (o.x - px) + (o.z - pz) * (o.z - pz);
              if (od2 < 1.95 * 1.95) { _syncLayer0Bay(bi, pk, false); return false; }
            }
          }
        }
      }
    }
    const reverseExit = !isParallel && dotF < 0;
    const revBackPull = reverseExit ? Math.min(3.4, Math.max(1.8, curbS - 0.6)) : 0;
    const chord = Math.hypot(curbX - pk.x, curbZ - pk.z);
    const bp = {
      throatX: pk.x, throatZ: pk.z, yThroat: pk.y ?? 0.14,
      outX, outZ,
      curbX, curbZ, yCurb: bestE.yat(curbS),
      edgeTx: curbTx, edgeTz: curbTz,
      edge: bestE, edgeS: curbS,
      arcLen: Math.max(isParallel ? 6.8 : 5.5, chord * (reverseExit ? 1.38 : 1.18)),
      _bayIdx: bi,
      _reverseExit: reverseExit,
      _revSplit: 0.58,
      _revBackPull: revBackPull,
      _isParallel: isParallel,
    };
    const inBldFn = ctx.inBld || ctx.obstacleIndex?.inBld || null;
    const statClrFn = ctx.localCrowdNav?.measureStaticClearance || null;
    const arcPad = isMotoBay ? 0.35 : 0.72;
    const parkClear2 = isMotoBay ? (1.05 * 1.05) : (1.75 * 1.75);
    const gxA = Math.floor(pk.x / 240), gzA = Math.floor(pk.z / 240);
    for (let dir = 0; dir < 2; dir++) {
      const isEnt = dir === 1;
      if (bg && bg.curveCrossesBarrier(bp, isEnt, evalPortalPathInto, 8, barPad)) {
        _syncLayer0Bay(bi, pk, false);
        return false;
      }
      for (let ui = 1; ui <= 3; ui++) {
        const uS = ui * 0.25;
        const ay = evalPortalPathInto(bp, uS, isEnt, _bayArcTmp);
        const ax = _bayArcTmp[0], az = _bayArcTmp[1];
        if (inBldFn && inBldFn(ax, az, arcPad)) { _syncLayer0Bay(bi, pk, false); return false; }
        if (statClrFn && statClrFn(ax, ay, az, arcPad) < -0.04) { _syncLayer0Bay(bi, pk, false); return false; }
        if (parkGrid && parkGrid.size && ui !== 3) {
          const cell = parkGrid.get(((gxA + 1024) << 12) | (gzA + 1024));
          if (cell) {
            for (let ci = 0; ci < cell.length; ci++) {
              const o = cell[ci];
              if (!o || o === pk || o.isOjolStand || o._vacated || o._wreck) continue;
              const od2 = (o.x - ax) * (o.x - ax) + (o.z - az) * (o.z - az);
              if (od2 < parkClear2) { _syncLayer0Bay(bi, pk, false); return false; }
            }
          }
        }
      }
    }
    let list = _bayByEdge.get(bestE.i);
    if (!list) {
      list = [];
      _bayByEdge.set(bestE.i, list);
      const bgx = Math.floor(curbX / 240), bgz = Math.floor(curbZ / 240);
      const gKey = ((bgx + 1024) << 12) | (bgz + 1024);
      let gBucket = _bayEdgeGrid.get(gKey);
      if (!gBucket) { gBucket = []; _bayEdgeGrid.set(gKey, gBucket); }
      gBucket.push(bestE.i);
    }
    list.push(bi);
    _bayStats.accessibleBays++;
    _bayVersion++;
    if (!pk._baySeeded) {
      pk._baySeeded = true;
      if (pk.isEmptyStall) {
        if (!pk._vacated) {
          pk._vacated = true;
          _bayVacatedCount++;
          markParkMeshDirty();
        }
        vehicleLedger?.vacateBay?.(bi);
      } else if (!pk._vacated && !(pk._reservedByPed >= 0) && !(vehicleLedger && bi < vehicleLedger.bayCount && vehicleLedger.bayVehId[bi] >= 0 && vehicleLedger.ownerPinned[vehicleLedger.bayVehId[bi]]) && ((((bi * 2654435761) >>> 0) % 100) < (isPointInCertifiedRegion(pk.x, pk.z) ? 58 : 22))) {
        pk._vacated = true;
        _bayVacatedCount++;
        markParkMeshDirty();
        vehicleLedger?.vacateBay?.(bi);
      }
    }
    _syncLayer0Bay(bi, pk, true);
    return bp;
  }

  function stepIndexSurfaceBays(simTNow, maxBatch = 160) {
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parkList || parkList.length <= _bayIndexedLen) return;
    _bayStats.totalBays = parkList.length;
    const parkGrid = syncParkedGrid(parkList);
    const end = Math.min(parkList.length, _bayIndexedLen + maxBatch);
    for (let bi = _bayIndexedLen; bi < end; bi++) {
      const pk = parkList[bi];
      if (pk) pk._bayIdx = bi;
      _bayPortalCache[bi] = resolveBayPortal(parkList, bi, parkGrid);
    }
    _bayIndexedLen = end;
    _bayStats.vacatedBays = _bayVacatedCount;
  }

  function ensureBayResolved(parkList, bi, parkGrid) {
    if (bi < 0 || bi >= parkList.length) return false;
    const pk = parkList[bi];
    if (!pk) return false;
    if (pk._bayIdx === undefined) pk._bayIdx = bi;
    if (_bayPortalCache[bi] === undefined) {
      _bayPortalCache[bi] = resolveBayPortal(parkList, bi, parkGrid);
    }
    return _bayPortalCache[bi];
  }

  function onLedgerBayDirty(bi, occupied) {
    const pk = ctx.WORLD_ANCHORS?.parkedVehicles?.[bi];
    if (!pk || pk._wreck || pk.isOjolStand || pk._inFlightEnter) return;
    if (pk.isEmptyStall && !occupied) return;
    const wantVac = !occupied;
    if (Boolean(pk._vacated) === wantVac) return;
    if (wantVac && pk._reservedByPed >= 0 && (pk._reservedUntil || 0) > (ctx.state.simT || 0)) return;
    if (wantVac && _bayPortalCache[bi] === false) return;
    pk._vacated = wantVac;
    if (!wantVac && pk.isEmptyStall) pk.isEmptyStall = false;
    if (wantVac) _bayVacatedCount++;
    else _bayVacatedCount = Math.max(0, _bayVacatedCount - 1);
    _bayVersion++;
    _bayStats.vacatedBays = _bayVacatedCount;
    _syncLayer0Bay(bi, pk, Boolean(_bayPortalCache[bi]));
    markParkMeshDirty();
  }

  function getEdgeParkedIntrusion(e) {
    if (!e || e.isToll || e.bus) return 0;
    if (e._parkIntrVer === _bayVersion) return e._parkIntrM || 0;
    e._parkIntrVer = _bayVersion;
    const arr = _bayByEdge.get(e.i);
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!arr || !arr.length || !parkList) { e._parkIntrM = 0; return 0; }
    const rawW = (e.r && Number.isFinite(e.r.w)) ? e.r.w : 6.0;
    const halfW = rawW * 0.5;
    let maxIntr = 0;
    for (let i = 0; i < arr.length; i++) {
      const bi = arr[i];
      const pk = parkList[bi];
      if (!pk || pk._vacated || pk._wreck) continue;
      const bp = _bayPortalCache[bi];
      if (!bp) continue;
      const dCurb = Math.hypot((pk.x || 0) - (bp.curbX || 0), (pk.z || 0) - (bp.curbZ || 0));
      if (dCurb > halfW + 1.4) continue;
      const isMotoBay = pk.kind === 'motoParked' || pk.kind === 'moto' || pk.kind === 'motoOjol';
      const intr = isMotoBay ? 0.65 : 1.55;
      if (intr > maxIntr) maxIntr = intr;
    }
    e._parkIntrM = Math.min(maxIntr, Math.max(0, rawW - 1.4));
    return e._parkIntrM;
  }

  function findNearestOccupiedBay(x, z, maxR = 44, simTNow = 0, requesterCitizenId = -1, preferMode = null, py = NaN) {
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parkList || !parkList.length) return null;
    const parkGrid = syncParkedGrid(parkList);
    if (!parkGrid || !parkGrid.size) return null;
    const vehicleLedger = getVehicleLedger();
    const maxR2 = maxR * maxR;
    const checkY = Number.isFinite(py);
    const wantMoto = preferMode === 'moto';
    const wantCar = preferMode === 'car';

    if (requesterCitizenId >= 0 && vehicleLedger) {
      const ownVid = vehicleLedger.getVehicleForCitizen(requesterCitizenId);
      if (ownVid >= 0 && vehicleLedger.vehState[ownVid] === VEH_PARKED) {
        const ownBi = vehicleLedger.baySlotIdx[ownVid];
        if (ownBi >= 0 && ownBi < parkList.length) {
          const ownPk = parkList[ownBi];
          if (ownPk && !ownPk._vacated && !ownPk._wreck && !ownPk.isOjolStand && !ownPk._inFlightEnter && !ownPk.isEmptyStall
            && !isHeavyParkingKind(ownPk.kind)
            && (!wantMoto || isMotoParkingKind(ownPk.kind)) && (!wantCar || !isMotoParkingKind(ownPk.kind))
            && !(ownPk._reservedByPed >= 0 && (ownPk._reservedUntil || 0) > simTNow)
            && (!checkY || Math.abs((ownPk.y ?? 0.24) - py) <= 2.0)) {
            const od2 = (ownPk.x - x) * (ownPk.x - x) + (ownPk.z - z) * (ownPk.z - z);
            if (od2 <= maxR2) {
              if (ownPk._bayIdx === undefined) ownPk._bayIdx = ownBi;
              const ownBp = ensureBayResolved(parkList, ownBi, parkGrid);
              if (ownBp && !ownPk._vacated) {
                const door = bayDoorPos(ownPk, _bayDoorTmp, parkGrid);
                return { bayIdx: ownBi, x: ownPk.x, y: ownPk.y ?? 0.24, z: ownPk.z, yaw: ownPk.yaw || 0, kind: ownPk.kind || 'car', doorX: door.x, doorZ: door.z, dist: Math.sqrt(od2) };
              }
            }
          }
        }
      }
    }

    const gx = Math.floor(x / 240), gz = Math.floor(z / 240);
    let bestPk = null, bestBi = -1, bestD2 = maxR2;
    let resolvedBudget = 24;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const cell = parkGrid.get(((gx + dx + 1024) << 12) | (gz + dz + 1024));
      if (!cell) continue;
      for (let ci = 0; ci < cell.length; ci++) {
        const pk = cell[ci];
        if (!pk || pk._vacated || pk._wreck || pk.isOjolStand || pk._inFlightEnter || pk.isEmptyStall || isHeavyParkingKind(pk.kind)) continue;
        if (checkY && Math.abs((pk.y ?? 0.24) - py) > 2.0) continue;
        if (wantMoto ? !isMotoParkingKind(pk.kind) : (wantCar && isMotoParkingKind(pk.kind))) continue;
        if (pk._reservedByPed >= 0 && (pk._reservedUntil || 0) > simTNow) continue;
        const ddx = pk.x - x, ddz = pk.z - z;
        const d2 = ddx * ddx + ddz * ddz;
        if (d2 >= bestD2) continue;
        let bi = pk._bayIdx;
        if (bi === undefined) {
          bi = parkList.indexOf(pk);
          if (bi < 0) continue;
          pk._bayIdx = bi;
        }
        if (_bayPortalCache[bi] === undefined) {
          if (resolvedBudget-- <= 0) continue;
          ensureBayResolved(parkList, bi, parkGrid);
        }
        const bp = _bayPortalCache[bi];
        if (!bp || pk._vacated) continue;
        if (vehicleLedger && vehicleLedger.isBayOwnerSleeping(bi, simTNow, requesterCitizenId)) continue;
        bestD2 = d2;
        bestPk = pk;
        bestBi = bi;
      }
    }
    if (!bestPk || bestBi < 0) return null;
    const door = bayDoorPos(bestPk, _bayDoorTmp, parkGrid);
    return { bayIdx: bestBi, x: bestPk.x, y: bestPk.y ?? 0.24, z: bestPk.z, yaw: bestPk.yaw || 0, kind: bestPk.kind || 'car', doorX: door.x, doorZ: door.z, dist: Math.sqrt(bestD2) };
  }

  function reserveBayForDriver(bayIdx, pedId, simTNow = 0) {
    const pk = ctx.WORLD_ANCHORS?.parkedVehicles?.[bayIdx];
    if (!pk || pk._vacated || pk._wreck || pk._inFlightEnter) return false;
    if (pk._reservedByPed >= 0 && pk._reservedByPed !== pedId && (pk._reservedUntil || 0) > simTNow) return false;
    pk._reservedByPed = pedId;
    pk._reservedUntil = simTNow + 36.0;
    _syncLayer0Bay(bayIdx, pk, Boolean(_bayPortalCache[bayIdx]));
    return true;
  }

  function releaseBayReservation(bayIdx, pedId) {
    const pk = ctx.WORLD_ANCHORS?.parkedVehicles?.[bayIdx];
    if (pk && (pedId < 0 || pk._reservedByPed === pedId)) {
      pk._reservedByPed = -1;
      pk._reservedUntil = 0;
      _syncLayer0Bay(bayIdx, pk, Boolean(_bayPortalCache[bayIdx]));
    }
  }

  function launchVehicleFromBay(bayIdx, driverInfo, simTNow = 0) {
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    const pk = parkList?.[bayIdx];
    if (!pk || pk._vacated || pk._wreck || pk._inFlightEnter || VEH.length >= VEH_CAP || PORTAL_VEH.length >= 76) return -1;
    const parkGrid = syncParkedGrid(parkList);
    const bp = ensureBayResolved(parkList, bayIdx, parkGrid);
    if (!bp || !bp.edge || bp.edge._cut) return -1;
    const { type, sub } = bayKindToVeh(pk.kind || 'car');
    if (!canUseEdge(type, bp.edge)) return -1;
    const P = VT[type];
    if (!P) return -1;
    const vehicleLedger = getVehicleLedger();
    const app = pickVehicleAppearance(type, bp.edge, bp.edgeS);
    const col = _bayColPool[(_bayColPtr++) & 63];
    col.setRGB(pk.r ?? app.baseCol.r, pk.g ?? app.baseCol.g, pk.b ?? app.baseCol.b);
    const v = {
      uid: allocVehUid(),
      type,
      sub,
      e: bp.edge,
      lane: 0,
      s: bp.edgeS,
      v: 1.2,
      v0: P.v0 * rr(0.90, 1.12),
      lat: 0, laneSlide: 0,
      col,
      baseCol: col,
      trailerCol: app.trailerCol,
      rainCol: app.rainCol,
      isOjol: sub === 'motoOjol',
      busRow: 0,
      contRow: 0,
      fleetRow: pk.fleet >= 0 ? pk.fleet : app.fleetRow,
      dwellGlow: 0,
      brake: 0.2, sc: 1, acc: 0,
      yaw: bp._reverseExit ? (pk.yaw || 0) : Math.atan2(-bp.outZ, bp.outX),
      ry: bp._reverseExit ? (pk.yaw || 0) : Math.atan2(-bp.outZ, bp.outX),
      pit: 0, pv: 0, rol: 0, rv: 0,
      lcCd: rr(1.2, 2.4),
      servedE: -1, servedS: -1,
      prevE: null, prevLane: 0, prevL: 0,
      prevE2: null, prevLane2: 0, prevL2: 0,
      nextLane: 0, _tollTapT: 0, _servedTollKey: -1,
      _incident: null, _emergency: null, _routeOverride: null,
      passengers: null, doorOpen: false, boardingActive: 0, alightingActive: 0, holdDoors: false, _dwellHoldT: 0,
      _privateDriver: driverInfo || null,
      _tripAge: 0,
      dest: driverInfo?.dest ? { x: driverInfo.dest.x, z: driverInfo.dest.z, affId: driverInfo.dest.id ?? -1 } : null,
      portal: { p: bp, phase: 'EXIT', s: 0, spd: bp._reverseExit ? 0.9 : 1.2, waitT: 0, _isBay: true, reverse: Boolean(bp._reverseExit) },
    };
    if (type === 'moto') { v.split = false; v.latK = R() < 0.5 ? -1 : 1; v._baseLat = 0; }
    pk._vacated = true;
    pk._reservedByPed = -1;
    pk._reservedUntil = 0;
    _bayVacatedCount++;
    _bayVersion++;
    _bayStats.departures++;
    _bayStats.vacatedBays = _bayVacatedCount;
    _syncLayer0Bay(bayIdx, pk, true);
    markParkMeshDirty();
    setNextEdge(v, chooseNext(v));
    if (vehicleLedger) {
      const bayVid = vehicleLedger.claimBayVehicleForMicro(bayIdx, bp.edge.i, type, simTNow, VEH.length);
      if (bayVid >= 0) v._ledgerVid = bayVid;
    }
    vehAdd(v);
    if (vehicleLedger && v._ledgerVid >= 0 && driverInfo && Number.isInteger(driverInfo.citizenId) && driverInfo.citizenId >= 0) {
      const bound = vehicleLedger.bindOwnerActivity(v._ledgerVid, {
        ownerCitizenId: driverInfo.citizenId,
        destAffId: driverInfo.dest?.id ?? -1,
        destX: driverInfo.dest?.x,
        destZ: driverInfo.dest?.z,
        bayIdx,
        departAtSec: simTNow,
        purpose: driverInfo.purpose || driverInfo.activity || 'private_trip',
        activity: driverInfo.activity || driverInfo.purpose || 'private_trip',
      });
      if (!bound) v._ledgerOwnerConflict = true;
    }
    portalVehAdd(v);
    return v.uid;
  }

  function findFreeBayAhead(edgeId, vS, vehType, simTNow, lookM = 24, routeMem = null) {
    const arr = _bayByEdge.get(edgeId);
    if (!arr || !arr.length) return null;
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parkList) return null;
    const wantMoto = vehType === 'moto';
    let best = null, bestDs = lookM + 1;
    for (let i = 0; i < arr.length; i++) {
      const bi = arr[i];
      if (routeMem && isBayFailed(routeMem, bi, simTNow)) continue;
      const pk = parkList[bi];
      if (!pk || !pk._vacated || pk._wreck || pk._inFlightEnter) continue;
      if (pk._reservedByPed >= 0 && (pk._reservedUntil || 0) > simTNow) continue;
      const bayMoto = isMotoParkingKind(pk.kind);
      if (bayMoto !== wantMoto) continue;
      const bp = _bayPortalCache[bi];
      if (!bp) continue;
      const ds = bp.edgeS - vS;
      if (ds >= -1.10 && ds <= lookM && ds < bestDs) {
        bestDs = ds;
        best = bp;
      }
    }
    return best;
  }

  function completeBayArrival(v, p, simT, bayFreeInLedger) {
    const pkIn = ctx.WORLD_ANCHORS?.parkedVehicles?.[p._bayIdx];
    const vehicleLedger = getVehicleLedger();
    if (pkIn && bayFreeInLedger) {
      if (pkIn._vacated) { _bayVacatedCount = Math.max(0, _bayVacatedCount - 1); _bayVersion++; }
      pkIn._vacated = false;
      if (pkIn.isEmptyStall) pkIn.isEmptyStall = false;
      pkIn._inFlightEnter = 0;
      pkIn.kind = v.type === 'moto' ? 'motoParked' : (PARK_MESH[v.sub] ? v.sub : (PARK_MESH[v.type] ? v.type : 'car'));
      pkIn.r = v.col.r; pkIn.g = v.col.g; pkIn.b = v.col.b;
      markParkMeshDirty();
      _bayStats.arrivals++;
      _bayStats.vacatedBays = _bayVacatedCount;
      _syncLayer0Bay(p._bayIdx, pkIn, true);
      if (vehicleLedger && v._ledgerVid >= 0 && v._privateDriver && Number.isInteger(v._privateDriver.citizenId) && v._privateDriver.citizenId >= 0) {
        vehicleLedger.bindOwnerActivity(v._ledgerVid, {
          ownerCitizenId: v._privateDriver.citizenId,
          bayIdx: p._bayIdx,
          purpose: 'parked',
          activity: 'parked',
        });
      }
      const parkGrid = syncParkedGrid(ctx.WORLD_ANCHORS?.parkedVehicles);
      const door = bayDoorPos(pkIn, _bayDoorTmp, parkGrid);
      _bayArrivals.push({
        bayIdx: p._bayIdx,
        x: pkIn.x, y: pkIn.y ?? 0.24, z: pkIn.z, yaw: pkIn.yaw || 0,
        doorX: door.x, doorZ: door.z,
        kind: pkIn.kind,
        vehicleId: v.uid, driver: v._privateDriver || null,
        dest: v.dest || null,
        emergency: false,
        insidePortal: false,
      });
      v._privateDriver = null;
      return p._bayIdx;
    }
    if (pkIn) {
      pkIn._inFlightEnter = 0;
      if (v._routeMem) markFailedBay(v._routeMem, p._bayIdx, simT, 40);
    }
    return -1;
  }

  function pushArrival(rec) {
    _bayArrivals.push(rec);
  }

  function recordAbortedExit(bayIdx,v) {
    const pk = ctx.WORLD_ANCHORS?.parkedVehicles?.[bayIdx];
    if (pk && pk._vacated) {
      pk._vacated = false;
      _bayVacatedCount = Math.max(0, _bayVacatedCount - 1);
      _bayVersion++;
      _bayStats.abortedExits++;
      // Return the driver at the restored bay, not at a stale render pose
      // or the midpoint of a potentially long road edge.
      if(v?._privateDriver){
        const door=bayDoorPos(pk,_bayDoorTmp,syncParkedGrid(ctx.WORLD_ANCHORS.parkedVehicles));
        pushArrival({bayIdx,x:pk.x,y:pk.y??.24,z:pk.z,doorX:door.x,doorZ:door.z,
          vehicleId:v.uid,driver:v._privateDriver,kind:pk.kind,abortedExit:true});
        v._privateDriver=null;
      }
      _bayStats.vacatedBays = _bayVacatedCount;
      _syncLayer0Bay(bayIdx, pk, Boolean(_bayPortalCache[bayIdx]));
      markParkMeshDirty();
    }
  }

  function drainBayArrivals() {
    if (!_bayArrivals.length) return null;
    const out = _bayArrivals.slice();
    _bayArrivals.length = 0;
    return out;
  }

  function findNearestVacantBayEdge(x, z, vehType, maxDistM = 260, simTNow = 0, out = null) {
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parkList || !_bayVacatedCount || !_bayEdgeGrid.size) return null;
    const wantMoto = vehType === 'moto';
    const maxD2 = maxDistM * maxDistM;
    let bestEId = -1, bestEdge = null, bestBi = -1, bestX = 0, bestZ = 0;
    let bestScore = maxD2;
    const gx0 = Math.floor(x / 240), gz0 = Math.floor(z / 240);
    for (let dxG = -1; dxG <= 1; dxG++) {
      for (let dzG = -1; dzG <= 1; dzG++) {
        const bucket = _bayEdgeGrid.get(((gx0 + dxG + 1024) << 12) | (gz0 + dzG + 1024));
        if (!bucket) continue;
        for (let ei = 0; ei < bucket.length; ei++) {
          const edgeId = bucket[ei];
          const arr = _bayByEdge.get(edgeId);
          if (!arr || !arr.length) continue;
          for (let i = 0; i < arr.length; i++) {
            const bi = arr[i];
            const pk = parkList[bi];
            if (!pk || !pk._vacated || pk._wreck || pk._inFlightEnter) continue;
            if (pk._reservedByPed >= 0 && (pk._reservedUntil || 0) > simTNow) continue;
            if (isMotoParkingKind(pk.kind) !== wantMoto) continue;
            const bp = _bayPortalCache[bi];
            if (!bp || !bp.edge || bp.edge._cut) continue;
            const dx = bp.curbX - x, dz = bp.curbZ - z;
            const d2 = dx * dx + dz * dz;
            if (d2 >= maxD2) continue;
            const sc = bp.edge.r?.c === 'service' ? d2 * 0.55 : d2;
            if (sc < bestScore) {
              bestScore = sc;
              bestEId = edgeId;
              bestEdge = bp.edge;
              bestBi = bi;
              bestX = bp.curbX;
              bestZ = bp.curbZ;
            }
            break;
          }
        }
      }
    }
    if (bestEId < 0) return null;
    const res = out || { edgeId: -1, edge: null, bayIdx: -1, x: 0, z: 0, dist: 0 };
    res.edgeId = bestEId;
    res.edge = bestEdge;
    res.bayIdx = bestBi;
    res.x = bestX;
    res.z = bestZ;
    res.dist = Math.sqrt(Math.max(0, (bestX - x) * (bestX - x) + (bestZ - z) * (bestZ - z)));
    return res;
  }

  function hasVacantBayOnEdge(edgeId, vehType = 'car', simTNow = 0) {
    const arr = _bayByEdge.get(edgeId);
    if (!arr || !arr.length) return false;
    const parkList = ctx.WORLD_ANCHORS?.parkedVehicles;
    if (!parkList) return false;
    const wantMoto = vehType === 'moto';
    for (let i = 0; i < arr.length; i++) {
      const bi = arr[i];
      const pk = parkList[bi];
      if (!pk || !pk._vacated || pk._wreck || pk._inFlightEnter) continue;
      if (pk._reservedByPed >= 0 && (pk._reservedUntil || 0) > simTNow) continue;
      if (isMotoParkingKind(pk.kind) !== wantMoto) continue;
      if (_bayPortalCache[bi]) return true;
    }
    return false;
  }

  function getParkingStats() {
    return { ..._bayStats, vacatedBays: _bayVacatedCount };
  }

  return {
    get bayVacatedCount() { return _bayVacatedCount; },
    get bayVersion() { return _bayVersion; },
    get bayStats() { return _bayStats; },
    stepIndexSurfaceBays,
    ensureBayResolved,
    onLedgerBayDirty,
    getEdgeParkedIntrusion,
    findNearestOccupiedBay,
    findNearestVacantBayEdge,
    reserveBayForDriver,
    releaseBayReservation,
    launchVehicleFromBay,
    findFreeBayAhead,
    hasVacantBayOnEdge,
    completeBayArrival,
    pushArrival,
    recordAbortedExit,
    drainBayArrivals,
    getParkingStats,
  };
}
