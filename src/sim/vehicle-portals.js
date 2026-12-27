/**
 * Unified Citywide Vehicle Portal Registry & Smooth Cubic Hermite Emergence/Parking Curves (JakSim).
 *
 * Pure ES module (zero Three.js dependency, zero Math.random(), zero hot-loop GC).
 * Eliminates mid-road vehicle pop-in & pop-out across all 51.48 km² + future regions:
 *   - Indexes residential house carports/driveways, commercial/office/mall/hotel/apartment/hospital/school
 *     parking gates & drop-offs, OSM surface parking lots, terminals/bus hubs, short `< 10 m` service
 *     curb-cuts, and interior dead-end turnaround throats directly onto their exact LHT curb road edge.
 *   - Evaluates smooth C1 cubic Hermite turning arcs (`evalPortalPathInto`) so vehicles physically roll OUT
 *     of concealed houses/garages/buildings (yielding to sidewalk pedestrians & lane-0 oncoming traffic) and
 *     turn cleanly INTO driveways/garages/parking bays before despawning — NEVER popping on open asphalt.
 */

import {physicalBuildingDrives} from './spatial/building-driveway-access.js';
import {drivewayUse} from './spatial/parcel-use.js';
import {roadAccessFor} from './spatial/road-access-policy.js';
import {canVehicleUseRoad} from './vehicle-ledger.js';
import {groundMotorWay} from '../world/junction-pins.js';

export const VPORTAL_HOUSE    = 0;
export const VPORTAL_BUILDING = 1;
export const VPORTAL_PARKING  = 2;
export const VPORTAL_TERMINAL = 3;
export const VPORTAL_ALLEY    = 4;
export const VPORTAL_DEADEND  = 5;

/* Bitmask of vehicle types permitted to emerge/enter each portal category */
export const VTYPE_BIT = Object.freeze({
  car:       1 << 0,
  taxi:      1 << 1,
  moto:      1 << 2,
  boxvan:    1 << 3,
  mikro:     1 << 4,
  bajaj:     1 << 5,
  truck:     1 << 6,
  bus:       1 << 7,
  coach:     1 << 8,
  container: 1 << 9,
});

const MASK_HOUSE    = VTYPE_BIT.car | VTYPE_BIT.taxi | VTYPE_BIT.moto;
const MASK_BUILDING = VTYPE_BIT.car | VTYPE_BIT.taxi | VTYPE_BIT.moto | VTYPE_BIT.boxvan | VTYPE_BIT.bajaj;
const MASK_PARKING  = VTYPE_BIT.car | VTYPE_BIT.taxi | VTYPE_BIT.moto | VTYPE_BIT.boxvan | VTYPE_BIT.mikro | VTYPE_BIT.bajaj;
const MASK_TERMINAL = VTYPE_BIT.bus | VTYPE_BIT.coach | VTYPE_BIT.mikro | VTYPE_BIT.bajaj | VTYPE_BIT.taxi | VTYPE_BIT.moto | VTYPE_BIT.car;
const MASK_ALLEY    = VTYPE_BIT.car | VTYPE_BIT.taxi | VTYPE_BIT.moto | VTYPE_BIT.bajaj | VTYPE_BIT.boxvan;
const MASK_LOGISTIC = VTYPE_BIT.boxvan | VTYPE_BIT.truck | VTYPE_BIT.car | VTYPE_BIT.moto;

const CELL_SZ = 128;
const INV_CELL = 1 / CELL_SZ;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function cellKey(gx, gz) {
  return ((gx + 2048) << 12) | ((gz + 2048) & 0xfff);
}

/**
 * Evaluate exact C1 cubic Hermite emergence (`isEntering = false`) or parking (`isEntering = true`) arc
 * for a vehicle portal at normalized parameter `u01 in [0, 1]`.
 * Writes `[x, z, tx, tz]` into `out` and returns elevation `y`.
 */
export function evalPortalPathInto(portal, u01, isEntering, out, reverse = false) {
  const u = clamp(u01, 0, 1);
  if (!isEntering && portal._reverseExit) {
    const uSplit = portal._revSplit || 0.58;
    const backPull = portal._revBackPull ?? 2.6;
    const mx = portal.curbX - portal.edgeTx * backPull;
    const mz = portal.curbZ - portal.edgeTz * backPull;
    if (u <= uSplit) {
      const s = u / uSplit;
      const s2 = s * s;
      const s3 = s2 * s;
      const h00 = 2 * s3 - 3 * s2 + 1;
      const h10 = s3 - 2 * s2 + s;
      const h01 = -2 * s3 + 3 * s2;
      const h11 = s3 - s2;
      const dh00 = 6 * s2 - 6 * s;
      const dh10 = 3 * s2 - 4 * s + 1;
      const dh01 = -6 * s2 + 6 * s;
      const dh11 = 3 * s2 - 2 * s;
      const m1 = Math.max(3.2, Math.hypot(mx - portal.throatX, mz - portal.throatZ) * 0.72);
      const t0x = portal.outX * m1, t0z = portal.outZ * m1;
      const t1x = -portal.edgeTx * m1, t1z = -portal.edgeTz * m1;
      out[0] = h00 * portal.throatX + h10 * t0x + h01 * mx + h11 * t1x;
      out[1] = h00 * portal.throatZ + h10 * t0z + h01 * mz + h11 * t1z;
      const dx = dh00 * portal.throatX + dh10 * t0x + dh01 * mx + dh11 * t1x;
      const dz = dh00 * portal.throatZ + dh10 * t0z + dh01 * mz + dh11 * t1z;
      const dl = Math.hypot(dx, dz) || 1;
      const sign = reverse ? -1 : 1;
      out[2] = (dx / dl) * sign;
      out[3] = (dz / dl) * sign;
    } else {
      const s = (u - uSplit) / Math.max(1e-4, 1 - uSplit);
      out[0] = mx + (portal.curbX - mx) * s;
      out[1] = mz + (portal.curbZ - mz) * s;
      out[2] = portal.edgeTx;
      out[3] = portal.edgeTz;
    }
    return portal.yThroat + (portal.yCurb - portal.yThroat) * u;
  }
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  const dh00 = 6 * u2 - 6 * u;
  const dh10 = 3 * u2 - 4 * u + 1;
  const dh01 = -6 * u2 + 6 * u;
  const dh11 = 3 * u2 - 2 * u;

  const m = Math.max(4.5, portal.arcLen * 0.72);
  let p0x, p0z, t0x, t0z, p1x, p1z, t1x, t1z, y0, y1;
  if (!isEntering) {
    /* PORTAL_EXIT: concealed house/garage throat -> smooth LHT turn onto lane-0 curb */
    p0x = portal.throatX;
    p0z = portal.throatZ;
    t0x = portal.outX * m;
    t0z = portal.outZ * m;
    p1x = portal.curbX;
    p1z = portal.curbZ;
    t1x = portal.edgeTx * m;
    t1z = portal.edgeTz * m;
    y0 = portal.yThroat;
    y1 = portal.yCurb;
  } else {
    /* PORTAL_ENTER: decelerate along lane-0 curb -> smooth LHT turn into concealed driveway/garage */
    p0x = portal.curbX;
    p0z = portal.curbZ;
    t0x = portal.edgeTx * m;
    t0z = portal.edgeTz * m;
    p1x = portal.throatX;
    p1z = portal.throatZ;
    t1x = -portal.outX * m;
    t1z = -portal.outZ * m;
    y0 = portal.yCurb;
    y1 = portal.yThroat;
  }

  out[0] = h00 * p0x + h10 * t0x + h01 * p1x + h11 * t1x;
  out[1] = h00 * p0z + h10 * t0z + h01 * p1z + h11 * t1z;
  const dx = dh00 * p0x + dh10 * t0x + dh01 * p1x + dh11 * t1x;
  const dz = dh00 * p0z + dh10 * t0z + dh01 * p1z + dh11 * t1z;
  const dl = Math.hypot(dx, dz) || 1;
  const sign = reverse ? -1 : 1;
  out[2] = (dx / dl) * sign;
  out[3] = (dz / dl) * sign;
  return y0 + (y1 - y0) * u;
}

/** Project `(x, z)` onto polyline `pl` returning `[dist, s, px, pz, tx, tz]` into `out`. */
function projectPointOnPl(pl, x, z, out) {
  const pts = pl.p;
  const cs = pl.c;
  let bestD2 = Infinity;
  let bestS = 0, bestX = x, bestZ = z, bestTx = 1, bestTz = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1];
    const bx = pts[i + 1][0], bz = pts[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const u = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const qx = ax + dx * u, qz = az + dz * u;
    const d2 = (x - qx) * (x - qx) + (z - qz) * (z - qz);
    if (d2 < bestD2) {
      bestD2 = d2;
      const len = Math.sqrt(l2);
      bestS = cs[i] + u * len;
      bestX = qx; bestZ = qz;
      bestTx = dx / len; bestTz = dz / len;
    }
  }
  out[0] = Math.sqrt(bestD2);
  out[1] = bestS;
  out[2] = bestX;
  out[3] = bestZ;
  out[4] = bestTx;
  out[5] = bestTz;
  return out;
}

export function createVehiclePortalRegistry() {
  const portals = [];
  const grid = new Map();        // cellKey(gx, gz) -> portal[]
  const byEdge = new Map();      // edge.i -> portal[]
  const byDeadEnd = new Map();   // edge.i -> portal (turnaround/driveway at dead-end tip)
  const hospitalPortals = [];
  const terminalPortals = [];
  const seenKeys = new Set(), buildingByOsmId=new Map();
  const edgeGrid = new Map();
  let _built = false;
  let _intelBound = false;
  const _projTmp = new Float64Array(6);

  const stats = {
    total: 0,
    house: 0,
    building: 0,
    parking: 0,
    terminal: 0,
    alley: 0,
    deadend: 0,
    emitted: 0,
    parked: 0,
  };

  function _indexEdges(edges) {
    edgeGrid.clear();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!e || e.isToll || e.yA > 2.4 || e.yB > 2.4 || !e.lanes?.length || e.pl.L < 8) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      const pts = e.pl.p;
      for (let k = 0; k < pts.length; k++) {
        const px = pts[k][0], pz = pts[k][1];
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
      }
      const gx0 = Math.floor((x0 - 24) * INV_CELL), gx1 = Math.floor((x1 + 24) * INV_CELL);
      const gz0 = Math.floor((z0 - 24) * INV_CELL), gz1 = Math.floor((z1 + 24) * INV_CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = cellKey(gx, gz);
          let arr = edgeGrid.get(k);
          if (!arr) { arr = []; edgeGrid.set(k, arr); }
          arr.push(e);
        }
      }
    }
  }

  /** Find nearest LHT curb-accessible road edge to anchor `(ax, az)` with max search distance `maxD`. */
  function _findCurbEdge(ax, az, maxD = 26, allowBus = false, drive = null) {
    const gx0 = Math.floor((ax - maxD) * INV_CELL), gx1 = Math.floor((ax + maxD) * INV_CELL);
    const gz0 = Math.floor((az - maxD) * INV_CELL), gz1 = Math.floor((az + maxD) * INV_CELL);
    let bestE = null, bestScore = maxD + 4, bestS = 0, bestCx = 0, bestCz = 0, bestTx = 1, bestTz = 0;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cands = edgeGrid.get(cellKey(gx, gz));
        if (!cands) continue;
        for (let i = 0; i < cands.length; i++) {
          const e = cands[i];
          if (e.bus && !allowBus) continue;
          if (e.isTinyAlley) continue;
          const lane0 = e.lanes[0];
          if (drive) {
            if (!e.r || e.r.id===drive.r.id || !groundMotorWay(e.r) || e.yA<-.5 || e.yB<-.5 || e.bus || e.isToll) continue;
            projectPointOnPl(e.pl,...drive.mouth,_projTmp);
            if (_projTmp[0]>.75) continue; // mouth must meet the mapped HOST carriageway, not merely be near it
          }
          projectPointOnPl(lane0, drive?drive.mouth[0]:ax, drive?drive.mouth[1]:az, _projTmp);
          const d = _projTmp[0];
          if (d > maxD || (!drive && d < 2.2)) continue;
          const s = _projTmp[1];
          if (s < 3.5 || s > e.pl.L - 3.5) continue;
          /* In Indonesian LHT, left curb normal is (+tz, -tx). Prefer edges where the building sits on the left curb! */
          const vx = ax - _projTmp[2], vz = az - _projTmp[3];
          const sideDot = vx * _projTmp[5] - vz * _projTmp[4];
          if(drive && sideDot<=0.35) continue; // no crossing a median or opposing lane to enter a drive
          const sidePen = sideDot > 0.35 ? 0 : (e.r?.o ? 8.0 : 12.0);
          const score = d + sidePen;
          if (score < bestScore) {
            bestScore = score;
            bestE = e;
            bestS = s;
            bestCx = _projTmp[2];
            bestCz = _projTmp[3];
            bestTx = _projTmp[4];
            bestTz = _projTmp[5];
          }
        }
      }
    }
    if (!bestE) return null;
    return { edge: bestE, s: bestS, curbX: bestCx, curbZ: bestCz, tx: bestTx, tz: bestTz };
  }

  let _barrierGraph = null;
  function _isPortalLegallyClear(p) {
    if (!_barrierGraph || !p || p.kind === VPORTAL_DEADEND) return true;
    if (!Number.isFinite(p.throatX) || !Number.isFinite(p.curbX)) return true;
    if (typeof _barrierGraph.isPortalBlocked === 'function' && _barrierGraph.isPortalBlocked(p)) return false;
    if (_barrierGraph.segmentCrossesBarrier(p.curbX, p.curbZ, p.throatX, p.throatZ, 0.25)) return false;
    return true;
  }

  function _addPortal(p) {
    if (_barrierGraph && p.kind !== VPORTAL_DEADEND && Number.isFinite(p.throatX) && Number.isFinite(p.curbX)) {
      if (!_isPortalLegallyClear(p)) return false;
      if (_barrierGraph.curveCrossesBarrier(p, true, evalPortalPathInto, 6, 0.22)) return false;
    }
    const dk = `${p.edge.i}:${Math.round(p.edgeS / 6)}`;
    if (seenKeys.has(dk)) return false;
    seenKeys.add(dk);
    p.id = portals.length;
    p.cooldownUntil = 0;
    portals.push(p);

    const k = cellKey(Math.floor(p.curbX * INV_CELL), Math.floor(p.curbZ * INV_CELL));
    let bucket = grid.get(k);
    if (!bucket) { bucket = []; grid.set(k, bucket); }
    bucket.push(p);

    let eList = byEdge.get(p.edge.i);
    if (!eList) { eList = []; byEdge.set(p.edge.i, eList); }
    eList.push(p);

    stats.total++;
    if (p.kind === VPORTAL_HOUSE) stats.house++;
    else if (p.kind === VPORTAL_BUILDING) stats.building++;
    else if (p.kind === VPORTAL_PARKING) stats.parking++;
    else if (p.kind === VPORTAL_TERMINAL) { stats.terminal++; terminalPortals.push(p); }
    else if (p.kind === VPORTAL_ALLEY) stats.alley++;
    else if (p.kind === VPORTAL_DEADEND) { stats.deadend++; byDeadEnd.set(p.edge.i, p); }
    if (p.isHospital) hospitalPortals.push(p);
    return true;
  }

  /**
   * Stage-0 eager build from `EDGES`, `ROADS` (short service curb-cuts), `AREAS` (`pa` parking lots),
   * and optional `MODB` / `PARCEL_STORE` so portals exist citywide from Frame 1 (including overview zoom!).
   */
  function build({ edges = [], roads = [], areas = [], pts2 = null, buildings = [], parcelStore = null, railStations = [], barrierGraph = null, canUseEdge = null } = {}) {
    if (_built) return api;
    _built = true;
    _barrierGraph = barrierGraph || null;
    _indexEdges(edges);

    /* 1) Interior dead-end edges (!e.out.length && !e.atSlab && !e.uTurn): give every dead-end a physical driveway throat! */
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!e || e.atSlab || e.out.length > 0 || e.uTurn || !e.lanes?.length || e.pl.L < 6) continue;
      const sEnd = Math.max(2.0, e.pl.L - 3.0);
      const endAt = e.lanes[0].at(sEnd);
      const tx = endAt[2], tz = endAt[3];
      const yC = e.yat ? e.yat(sEnd) : 0.24;
      _addPortal({
        kind: VPORTAL_DEADEND,
        edge: e,
        edgeS: sEnd,
        curbX: endAt[0],
        curbZ: endAt[1],
        edgeTx: tx,
        edgeTz: tz,
        throatX: endAt[0] + tx * 6.0,
        throatZ: endAt[1] + tz * 6.0,
        outX: -tx,
        outZ: -tz,
        yCurb: yC,
        yThroat: yC,
        arcLen: 7.5,
        allowedMask: MASK_ALLEY,
        concealed: true,
        isHospital: false,
      });
    }

    /* 2) Short < 10 m OSM `service` curb-cuts & parking driveways dropped by road graph filter */
    if (Array.isArray(roads)) {
      for (let i = 0; i < roads.length; i++) {
        const rd = roads[i];
        const r = rd?.r;
        if (!r || !groundMotorWay(r) || r.c !== 'service' || !rd.pl?.p || rd.pl.p.length < 2) continue;
        if (rd.pl.L >= 10 || r.service==='driveway' || r.y || r.underpass || r.ly || roadAccessFor(r,'car')!=='open') continue; // typed drives get the exact owning door below; long services belong to the graph
        const p0 = rd.pl.p[0], p1 = rd.pl.p[rd.pl.p.length - 1];
        const first=_findCurbEdge(...p1,8,false,{r,mouth:p0});
        const last=_findCurbEdge(...p0,8,false,{r,mouth:p1});
        if(!!first===!!last)continue;
        const hit=first||last,[mx,mz]=first?p1:p0;
        let allowedMask=MASK_ALLEY;
        for(const [mode,bit] of Object.entries(VTYPE_BIT)){
          if(roadAccessFor(r,mode)!=='open'||roadAccessFor(hit.edge.r,mode)!=='open'||
            (r.w!=null&&!canVehicleUseRoad(mode,r.w))||hit.edge._cut||
            (canUseEdge&&!canUseEdge(mode,hit.edge)))allowedMask&=~bit;
        }
        if(!allowedMask)continue;
        let ox = hit.curbX - mx, oz = hit.curbZ - mz;
        const ol = Math.hypot(ox, oz);
        if(ol<3)continue;
        ox /= ol; oz /= ol;
        const yC = hit.edge.yat ? hit.edge.yat(hit.s) : 0.24;
        _addPortal({
          kind: VPORTAL_ALLEY,
          edge: hit.edge,
          edgeS: hit.s,
          curbX: hit.curbX,
          curbZ: hit.curbZ,
          edgeTx: hit.tx,
          edgeTz: hit.tz,
          throatX: mx,
          throatZ: mz,
          outX: ox,
          outZ: oz,
          yCurb: yC,
          yThroat: yC,
          arcLen: ol,
          allowedMask,
          enterOnly: r.o<0 ? !!last : !!r.o && !!first,
          exitOnly: r.o<0 ? !!first : !!r.o && !!last,
          concealed: true,
          isHospital: false,
        });
      }
    }

    /* 3) OSM surface parking lots (`a.t === 'pa'` from REC.a or pre-projected areas) */
    if (Array.isArray(areas)) {
      for (let i = 0; i < areas.length; i++) {
        const a = areas[i];
        if (!a || a.t !== 'pa') continue;
        let ring = (a.p && a.p.length >= 3) ? a.p : null;
        if (!ring && a.r && a.r[0] && a.r[0].length >= 6 && typeof pts2 === 'function') {
          ring = pts2(a.r[0]);
        }
        if (!ring || ring.length < 3) continue;
        let cx = 0, cz = 0;
        for (let k = 0; k < ring.length; k++) { cx += ring[k][0]; cz += ring[k][1]; }
        cx /= ring.length; cz /= ring.length;
        const hit = _findCurbEdge(cx, cz, 34, false);
        if (!hit) continue;
        let ox = hit.curbX - cx, oz = hit.curbZ - cz;
        const ol = Math.hypot(ox, oz) || 1;
        ox /= ol; oz /= ol;
        const yC = hit.edge.yat ? hit.edge.yat(hit.s) : 0.24;
        _addPortal({
          kind: VPORTAL_PARKING,
          edge: hit.edge,
          edgeS: hit.s,
          curbX: hit.curbX,
          curbZ: hit.curbZ,
          edgeTx: hit.tx,
          edgeTz: hit.tz,
          throatX: hit.curbX - ox * Math.min(10.0, Math.max(5.5, ol * 0.65)),
          throatZ: hit.curbZ - oz * Math.min(10.0, Math.max(5.5, ol * 0.65)),
          outX: ox,
          outZ: oz,
          yCurb: yC,
          yThroat: yC,
          arcLen: 9.0,
          allowedMask: MASK_PARKING,
          concealed: true,
          isHospital: false,
        });
      }
    }

    // A nearby arterial, walking door, venue name or parking-looking frontage cannot give a vehicle a driveway.
    const drives=physicalBuildingDrives(roads,buildings), driveEdges=new Map(drives.map(d=>[d.r.id,[]])), incoming=new Map();
    if(drives.length) for(const e of edges) {
      if(!e?.lanes?.length) continue;
      driveEdges.get(e.r?.id)?.push(e);
      for(const n of e.out||[]) if(n?.r && n.r.id!==e.r?.id && driveEdges.has(n.r.id)){
        if(!incoming.has(n)) incoming.set(n,[]);incoming.get(n).push(e);
      }
    }
    const legal=(mode,e,from=null)=>e && !e._cut && roadAccessFor(e.r,mode)==='open' &&
      (!canUseEdge || canUseEdge(mode,e,null,from));
    for (const drive of drives) {
      const B=drive.owner,b=B.r||B, p=typeof parcelStore?.readInto==='function'?parcelStore.readInto(b.id,{}) : null;
      const use=drivewayUse(b,p);
      if(!use)continue;
      const garage=use==='parking',station=use==='terminal',isHouse=use==='house',isHospital=use==='health';
      const owned=driveEdges.get(drive.r.id), bindings=[];
      for(const e of owned) {
        // When the driveway itself is a graph edge, place the throat along that lane and respect its direction.
        // No jumping across another road at its mouth, even when a road split lands exactly on a graph node.
        if(e.isToll||e.bus||e.r.y||e.r.underpass||e.pl.L<6) continue;
        const pts=e.pl.p, first=pts[0], last=pts[pts.length-1];
        const near=k=>Math.hypot(drive.door[0]-k[0],drive.door[1]-k[1])<=.75;
        const exit=near(first),enter=near(last);if(exit===enter) continue;
        const sources=exit?e.out:incoming.get(e); if(!sources?.some(n=>n.r && n.r.id!==drive.r.id))continue;
        const pad=Math.min(8,e.pl.L-.5),s=exit?pad:e.pl.L-pad,[x,z,tx,tz]=e.lanes[0].at(s);
        bindings.push({edge:e,s,curbX:x,curbZ:z,tx,tz,exitOnly:exit,enterOnly:enter,sources});
      }
      if(!owned.length) {
        const h=_findCurbEdge(drive.door[0],drive.door[1],8,station,drive);
        if(h) {if(drive.r.o) {h.exitOnly=drive.r.o<0?!drive.doorFirst:drive.doorFirst;h.enterOnly=!h.exitOnly;}bindings.push(h);}
      }
      for(const hit of bindings){
        const dx=hit.curbX-drive.door[0],dz=hit.curbZ-drive.door[1],l=Math.hypot(dx,dz);
        if(l<3 || l>34) continue;
        const kind=station?VPORTAL_TERMINAL:garage?VPORTAL_PARKING:isHouse?VPORTAL_HOUSE:VPORTAL_BUILDING;
        let allowedMask=station?MASK_TERMINAL:garage?MASK_PARKING:isHouse?MASK_HOUSE:
          use==='logistics'?MASK_LOGISTIC:MASK_BUILDING;
        for(const [mode,bit] of Object.entries(VTYPE_BIT)) if(roadAccessFor(drive.r,mode)!=='open'||!legal(mode,hit.edge)||
          (drive.r.w!=null&&!canVehicleUseRoad(mode,drive.r.w))||
          (hit.sources&&!hit.sources.some(n=>n.r?.id!==drive.r.id && legal(mode,n,hit.exitOnly?hit.edge:null) && (!hit.enterOnly||legal(mode,hit.edge,n))))) allowedMask&=~bit;
        if(!allowedMask) continue;
        const y=hit.edge.yat?.(hit.s)??.24;
        const portal={kind,edge:hit.edge,edgeS:hit.s,curbX:hit.curbX,curbZ:hit.curbZ,edgeTx:hit.tx,edgeTz:hit.tz,
          throatX:drive.door[0],throatZ:drive.door[1],outX:dx/l,outZ:dz/l,yCurb:y,yThroat:y,arcLen:l*1.25,allowedMask,
          sourceOsmId:b.id,drivewayOsmId:drive.r.id,enterOnly:!!hit.enterOnly,exitOnly:!!hit.exitOnly,concealed:true,isHospital};
        if(_addPortal(portal)) buildingByOsmId.set(b.id,portal);
      }
    }

    /* 5) Canonical rail/bus terminals */
    if (Array.isArray(railStations)) {
      for (let i = 0; i < railStations.length; i++) {
        const st = railStations[i];
        if (!st) continue;
        const hit = _findCurbEdge(st.x, st.z, 40, true);
        if (!hit) continue;
        let ox = hit.curbX - st.x, oz = hit.curbZ - st.z;
        const ol = Math.hypot(ox, oz) || 1;
        ox /= ol; oz /= ol;
        const yC = hit.edge.yat ? hit.edge.yat(hit.s) : 0.24;
        _addPortal({
          kind: VPORTAL_TERMINAL,
          edge: hit.edge,
          edgeS: hit.s,
          curbX: hit.curbX,
          curbZ: hit.curbZ,
          edgeTx: hit.tx,
          edgeTz: hit.tz,
          throatX: hit.curbX - ox * 7.5,
          throatZ: hit.curbZ - oz * 7.5,
          outX: ox,
          outZ: oz,
          yCurb: yC,
          yThroat: yC,
          arcLen: 9.5,
          allowedMask: MASK_TERMINAL,
          concealed: true,
          isHospital: false,
        });
      }
    }

    return api;
  }

  /** Late city semantics can identify an existing vehicle door, never create one from a pedestrian affordance. */
  function ingestCityIntel(cityIntel) {
    if (_intelBound || !cityIntel?.items?.length) return 0;
    _intelBound=true;
    for(const a of cityIntel.items) {
      const p=buildingByOsmId.get(a?.osmId);
      if(p && !a.destroyed) p.affordanceId=a.id;
    }
    return 0; // no new motor access from semantic enrichment alone
  }

  /**
   * Pick a real building/house/garage/terminal portal near `(cx, cz)` within `[minR, maxR]`
   * compatible with vehicle `type` and not on cooldown (zero allocations, deterministic via `rng`).
   */
  function pickExitPortalNear(cx, cz, type, simT, rng, { minR = 16, maxR = 420, cfdOn = false, preferHospital = false } = {}) {
    const bit = VTYPE_BIT[type] || VTYPE_BIT.car;
    if (preferHospital && hospitalPortals.length) {
      let best = null, bestD2 = maxR * maxR;
      for (let i = 0; i < hospitalPortals.length; i++) {
        const p = hospitalPortals[i]; if(p.enterOnly || !(p.allowedMask & bit)) continue;
        if (simT < p.cooldownUntil || p.edge._cut || (cfdOn && p.edge.cfdClosed)) continue;
        if (!_isPortalLegallyClear(p)) continue;
        const d2 = (p.curbX - cx) * (p.curbX - cx) + (p.curbZ - cz) * (p.curbZ - cz);
        if (d2 >= minR * minR && d2 < bestD2) { bestD2 = d2; best = p; }
      }
      if (best) return best;
    }
    if ((type === 'bus' || type === 'coach') && terminalPortals.length) {
      const start = Math.floor(rng() * terminalPortals.length);
      for (let i = 0; i < terminalPortals.length; i++) {
        const p = terminalPortals[(start + i) % terminalPortals.length]; if(p.enterOnly) continue;
        if (simT < p.cooldownUntil || p.edge._cut) continue;
        if ((p.allowedMask & bit) === 0) continue;
        if (!_isPortalLegallyClear(p)) continue;
        const d2 = (p.curbX - cx) * (p.curbX - cx) + (p.curbZ - cz) * (p.curbZ - cz);
        if (d2 >= minR * minR && d2 <= maxR * maxR) return p;
      }
    }
    const gx0 = Math.floor((cx - maxR) * INV_CELL), gx1 = Math.floor((cx + maxR) * INV_CELL);
    const gz0 = Math.floor((cz - maxR) * INV_CELL), gz1 = Math.floor((cz + maxR) * INV_CELL);
    const minR2 = minR * minR, maxR2 = maxR * maxR;
    const spanX = Math.max(1, gx1 - gx0 + 1), spanZ = Math.max(1, gz1 - gz0 + 1);
    const totalCells = spanX * spanZ;
    const tries = Math.min(28, totalCells * 2);
    for (let t = 0; t < tries; t++) {
      const cIdx = Math.floor(rng() * totalCells);
      const gx = gx0 + (cIdx % spanX);
      const gz = gz0 + Math.floor(cIdx / spanX);
      const bucket = grid.get(cellKey(gx, gz));
      if (!bucket || !bucket.length) continue;
      const start = Math.floor(rng() * bucket.length);
      for (let k = 0; k < Math.min(6, bucket.length); k++) {
        const p = bucket[(start + k) % bucket.length];
        if ((p.allowedMask & bit) === 0) continue;
        if (p.enterOnly || p.kind === VPORTAL_DEADEND) continue;
        if (simT < p.cooldownUntil || p.edge._cut || (cfdOn && p.edge.cfdClosed)) continue;
        if (!_isPortalLegallyClear(p)) continue;
        const d2 = (p.curbX - cx) * (p.curbX - cx) + (p.curbZ - cz) * (p.curbZ - cz);
        if (d2 >= minR2 && d2 <= maxR2) return p;
      }
    }
    return null;
  }

  /** Find an upcoming driveway/garage/parking portal along edge `edgeIdx` ahead of `sNow` to turn into and park! */
  function findEnterPortalAhead(edgeIdx, sNow, type, simT, maxAheadM = 48, minDs = -0.35) {
    const list = byEdge.get(edgeIdx);
    if (!list || !list.length) return null;
    const bit = VTYPE_BIT[type] || VTYPE_BIT.car;
    let best = null, bestDs = maxAheadM;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.exitOnly || (p.allowedMask & bit) === 0) continue;
      if (simT < p.cooldownUntil) continue;
      if (!_isPortalLegallyClear(p)) continue;
      const ds = p.edgeS - sNow;
      if (ds >= minDs && ds < bestDs) { bestDs = ds; best = p; }
    }
    return best;
  }

  function getDeadEndPortal(edgeIdx) {
    return byDeadEnd.get(edgeIdx) || null;
  }

  function markUsed(portal, simT, cooldownS = 6.5) {
    if (portal) portal.cooldownUntil = simT + cooldownS;
  }

  const api = {
    portals,
    stats,
    build,
    ingestCityIntel,
    pickExitPortalNear,
    findEnterPortalAhead,
    getDeadEndPortal,
    markUsed,
    evalPathInto: evalPortalPathInto,
  };
  return api;
}
