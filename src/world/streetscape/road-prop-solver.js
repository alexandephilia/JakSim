import { samplePolylineAt } from '../road-corridor-intel.js';
import { isComplexRoadName, isModernClusterName } from '../buildings/civic-taxonomy.js';

/**
 * Pure ES Module: Intelligent Road-Aware Prop Placement Solver (Zero Three.js dependency).
 *
 * Guarantees every residential gatehouse, komplek portal, guard booth, street lamp,
 * convex safety mirror, and cul-de-sac island obeys strict multi-point road-corridor,
 * cross-street, building-footprint, and sterile-zone clearances against real OSM geometry.
 */

const DRIVE_ROAD_RE = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|unclassified|living_street|service|busway)$/;
const ENTRY_ELIGIBLE_RE = /^(residential|living_street)$/;
const ARTERIAL_OR_COLLECTOR_RE = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|busway)$/;

function buildCumLen(pts) {
  const cum = new Float64Array(pts.length);
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum[i] = acc;
  }
  return cum;
}

/**
 * Normalize either runtime `ctx.ROADS` entry (`{ r, pl }`) or plain OSM road object (`{ id, c, w, y, n, pts }`).
 */
export function normalizeSolverRoad(item, fallbackIdx = 0) {
  if (!item) return null;
  if (item._solverNorm) return item;
  const r = item.r || item;
  const id = String(r.id ?? `r_${fallbackIdx}`);
  const cls = String(r.c || '');
  const w = Number.isFinite(r.w) && r.w > 0 ? r.w : 4.5;
  const y = Number(r.y || 0);
  const underpass = !!r.underpass;
  const name = String(r.n || '');

  if (item.pl && typeof item.pl.at === 'function' && Number.isFinite(item.pl.L)) {
    return {
      _solverNorm: true,
      raw: item,
      id,
      c: cls,
      w,
      y,
      underpass,
      n: name,
      L: item.pl.L,
      at: (s) => item.pl.at(s),
    };
  }

  const pts = (item.pl && item.pl.p) || item.pts || null;
  if (!pts || pts.length < 2) return null;
  const cumLen = buildCumLen(pts);
  const L = cumLen[pts.length - 1];
  if (L < 0.5) return null;
  return {
    _solverNorm: true,
    raw: item,
    id,
    c: cls,
    w,
    y,
    underpass,
    n: name,
    L,
    at: (s) => {
      const sp = samplePolylineAt(pts, cumLen, s);
      return sp ? [sp.x, sp.z, sp.tx, sp.tz] : [pts[0][0], pts[0][1], 1, 0];
    },
  };
}

/**
 * Classify residential entry mouths (`one_gate_cluster` | `komplek_portal`),
 * dead-end cul-de-sac turnaround bulbs, and tight residential T-junctions
 * strictly from OSM road topology and district/zone context.
 */
export function classifyResidentialEntryRoads(roads, helpers = {}) {
  const zoneAt = helpers.zoneAt || (() => 'res');
  const isFormalDistrictAt = helpers.isFormalDistrictAt || (() => false);
  const inParkingArea = helpers.inParkingArea || (() => false);
  const isEliteAt = helpers.isEliteAt || (() => false);

  const norm = [];
  const fineEndDeg = new Map();
  const juncNodes = new Map();
  const fineKey = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
  const juncKey = (x, z) => `${Math.round(x / 3)},${Math.round(z / 3)}`;

  for (let i = 0; i < roads.length; i++) {
    const rd = normalizeSolverRoad(roads[i], i);
    if (!rd || rd.y > 0.6 || rd.underpass) continue;
    if (!DRIVE_ROAD_RE.test(rd.c)) continue;
    norm.push(rd);

    const p0 = rd.at(0);
    const p1 = rd.at(rd.L);
    const fk0 = fineKey(p0[0], p0[1]);
    const fk1 = fineKey(p1[0], p1[1]);
    fineEndDeg.set(fk0, (fineEndDeg.get(fk0) || 0) + 1);
    fineEndDeg.set(fk1, (fineEndDeg.get(fk1) || 0) + 1);

    for (const endIdx of [0, 1]) {
      const pe = endIdx ? p1 : p0;
      const jk = juncKey(pe[0], pe[1]);
      let nd = juncNodes.get(jk);
      if (!nd) {
        nd = { x: pe[0], z: pe[1], arms: [] };
        juncNodes.set(jk, nd);
      }
      nd.arms.push({
        rd,
        atEnd: endIdx,
        tx: endIdx ? -pe[2] : pe[2],
        tz: endIdx ? -pe[3] : pe[3],
      });
    }
  }

  const entries = [];
  const deadEndBulbs = [];
  const tJunctions = [];
  const seenDeadEnd = new Set();

  for (const nd of juncNodes.values()) {
    const deg = nd.arms.length;
    if (deg < 3) continue;

    // Detect tight residential T-junctions for convex safety mirror candidates
    const allLocal = nd.arms.every(a => ENTRY_ELIGIBLE_RE.test(a.rd.c) && a.rd.w <= 6.5);
    if (deg === 3 && allLocal && !inParkingArea(nd.x, nd.z)) {
      // Find stem arm (most perpendicular to the other two collinear arms)
      let stemIdx = 0, bestCollinear = -2;
      for (let i = 0; i < 3; i++) {
        const a = nd.arms[(i + 1) % 3], b = nd.arms[(i + 2) % 3];
        const dot = -(a.tx * b.tx + a.tz * b.tz); // collinear opposite arms -> dot near +1
        if (dot > bestCollinear) { bestCollinear = dot; stemIdx = i; }
      }
      if (bestCollinear > 0.65) {
        const stem = nd.arms[stemIdx];
        if (stem.rd.L >= 18) {
          tJunctions.push({
            x: nd.x,
            z: nd.z,
            stemRoad: stem.rd,
            stemAtEnd: stem.atEnd,
            throughRoad: nd.arms[(stemIdx + 1) % 3].rd,
          });
        }
      }
    }

    for (let ai = 0; ai < nd.arms.length; ai++) {
      const arm = nd.arms[ai];
      const rd = arm.rd;
      // Never place cluster gates or komplek portals on arterials, collectors, busways, or service parking aisles
      if (ARTERIAL_OR_COLLECTOR_RE.test(rd.c) || !ENTRY_ELIGIBLE_RE.test(rd.c)) continue;
      if (rd.w < 3.2 || rd.w > 8.5 || rd.L < 24) continue;

      const sProbe = arm.atEnd ? Math.max(0, rd.L - 8) : Math.min(rd.L, 8);
      const [px, pz] = rd.at(sProbe);
      if (inParkingArea(px, pz)) continue;

      const zn = zoneAt(px, pz);
      if (zn === 'cbd' || zn === 'civic' || zn === 'hub') continue;

      const otherP = arm.atEnd ? rd.at(0) : rd.at(rd.L);
      const otherDeg = fineEndDeg.get(fineKey(otherP[0], otherP[1])) || 0;
      const isDeadEnd = otherDeg === 1;
      const isModern = isModernClusterName(rd.n);
      const isKomplek = isComplexRoadName(rd.n);
      const isElite = isEliteAt(px, pz) || zn === 'villa';
      const isFormal = isFormalDistrictAt(px, pz);

      if (isDeadEnd && rd.w >= 5.5 && !inParkingArea(otherP[0], otherP[1])) {
        const dk = fineKey(otherP[0], otherP[1]);
        if (!seenDeadEnd.has(dk)) {
          seenDeadEnd.add(dk);
          deadEndBulbs.push({ x: otherP[0], z: otherP[1], road: rd, atEnd: arm.atEnd ? 0 : 1 });
        }
      }

      // Determine gate kind strictly from topology + street name + district context
      let kind = null;
      if (isModern) {
        kind = 'one_gate_cluster';
      } else if (isDeadEnd && zn !== 'kampung' && (isElite || isFormal || zn === 'res' || (zn === 'mixed' && rd.w >= 4.2))) {
        kind = 'one_gate_cluster';
      } else if (isKomplek && zn !== 'kampung') {
        kind = 'komplek_portal';
      } else if (!isDeadEnd && rd.c === 'residential' && rd.w >= 3.8 && (isElite || zn === 'res')) {
        // Check if this entry connects from a wider collector/feeder street
        const hasWiderFeed = nd.arms.some(o => o !== arm && (o.rd.w >= rd.w + 1.0 || ARTERIAL_OR_COLLECTOR_RE.test(o.rd.c)));
        if (hasWiderFeed) kind = 'komplek_portal';
      }

      if (kind) {
        entries.push({
          kind,
          road: rd,
          atEnd: arm.atEnd,
          junctionX: nd.x,
          junctionZ: nd.z,
          isDeadEnd,
          isKomplek,
          isElite,
        });
      }
    }
  }

  return { entries, deadEndBulbs, tJunctions };
}

/**
 * Solve a verified road-aware gate / komplek portal placement at a residential entry mouth.
 * Guarantees BOTH piers sit strictly outside asphalt carriageways, ZERO cross-street overlap,
 * ZERO building-footprint overlap, and optional guard booth (`posSatpam`) placed ONLY on a
 * verified clear side.
 */
export function solveRoadGatePlacement(roadIn, atEnd, roadIntel, checks = {}, opts = {}) {
  const rd = normalizeSolverRoad(roadIn);
  if (!rd || !roadIntel) return null;
  if (ARTERIAL_OR_COLLECTOR_RE.test(rd.c) || !ENTRY_ELIGIBLE_RE.test(rd.c)) return null;
  if (rd.w < 3.2 || rd.w > 8.5 || rd.L < 16) return null;

  const inBld = checks.inBld || (() => false);
  const onWater = checks.onWater || (() => false);
  const railNear = checks.railNear || (() => false);
  const fastNearStop = checks.fastNearStop || (() => false);
  const elevDeckAt = checks.elevDeckAt || (() => false);
  const inCustomSterile = checks.inCustomSterile || (() => false);
  const nearExistingGate = checks.nearExistingGate || (() => false);

  const minSpacing = opts.minSpacing ?? 36;
  const wantBooth = opts.wantBooth !== false;
  const selfIdSet = new Set([rd.id]);
  const sCandidates = opts.sCandidates || [7.5, 9.2, 6.2, 11.2];
  const rw = Math.max(3.2, Math.min(8.5, rd.w));
  const pierOff = rw * 0.5 + 0.45;
  const spanScale = Math.max(0.88, Math.min(2.25, (pierOff * 2) / 4.30));
  const dirIn = atEnd ? -1 : 1;

  for (let ci = 0; ci < sCandidates.length; ci++) {
    const sDist = sCandidates[ci];
    if (sDist > rd.L - 5.5) continue;
    const s = atEnd ? (rd.L - sDist) : sDist;
    if (s < 5.0 || s > rd.L - 5.0) continue;

    const [gx, gz, tx, tz] = rd.at(s);
    const nx = tz, nz = -tx;

    if (onWater(gx, gz) || railNear(gx, gz, 10) || fastNearStop(gx, gz, 14, 16) || elevDeckAt(gx, gz, 12)) continue;
    if (inCustomSterile(gx, gz, 0.85) || nearExistingGate(gx, gz, minSpacing)) continue;

    // Cross-street / junction throat guard: center must be clear of EVERY other ground road by >= 1.25 m
    const otherRd = roadIntel.queryGroundRoad(gx, gz, { excludeIds: selfIdSet, maxDist: 4.5 });
    if (otherRd && otherRd.edgeClearance < 1.25) continue;

    // Pier coordinates strictly outside carriageway edge (`rw/2 + 0.45 m`)
    const p1x = gx + nx * pierOff, p1z = gz + nz * pierOff;
    const p2x = gx - nx * pierOff, p2z = gz - nz * pierOff;

    const pierOk = (px, pz) => (
      !inBld(px, pz, 0.65) &&
      !roadIntel.isOnGroundCarriageway(px, pz, 0.15) &&
      !inCustomSterile(px, pz, 0.35) &&
      !onWater(px, pz)
    );
    if (!pierOk(p1x, p1z) || !pierOk(p2x, p2z)) continue;

    // Auto-select guard booth side (`+1` then `-1`) strictly clear of ALL carriageways & buildings
    let booth = null;
    if (wantBooth) {
      for (const side of [1, -1]) {
        const bx = gx + nx * side * (pierOff + 1.25) + tx * dirIn * 0.45;
        const bz = gz + nz * side * (pierOff + 1.25) + tz * dirIn * 0.45;
        if (
          roadIntel.checkSegmentSpanClear(bx, bz, tx, tz, 1.05, 0.95, 0.25) &&
          !inBld(bx, bz, 1.15) &&
          !inCustomSterile(bx, bz, 0.45) &&
          !onWater(bx, bz) &&
          !railNear(bx, bz, 9.0)
        ) {
          booth = {
            x: bx,
            z: bz,
            side,
            yaw: Math.atan2(-tz, tx) + (side > 0 ? Math.PI : 0),
          };
          break;
        }
      }
    }

    return {
      ok: true,
      gx,
      gz,
      tx,
      tz,
      yaw: Math.atan2(-tz, tx),
      spanScale,
      rw,
      s,
      p1: [p1x, p1z],
      p2: [p2x, p2z],
      booth,
    };
  }
  return null;
}

/**
 * Solve a verified roadside curb-mounted prop (cluster lamp, convex mirror, street sign)
 * strictly off ALL ground carriageways, clear of building footprints, and outside driveway sterile zones.
 */
export function solveCurbPropPlacement(roadIn, s, side, extraOffset, halfLen, halfWid, roadIntel, checks = {}) {
  const rd = normalizeSolverRoad(roadIn);
  if (!rd || !roadIntel) return null;
  if (s < 1.0 || s > rd.L - 1.0) return null;

  const inBld = checks.inBld || (() => false);
  const onWater = checks.onWater || (() => false);
  const railNear = checks.railNear || (() => false);
  const elevDeckAt = checks.elevDeckAt || (() => false);
  const inCustomSterile = checks.inCustomSterile || (() => false);

  const [x, z, tx, tz] = rd.at(s);
  const nx = tz, nz = -tx;
  const off = rd.w * 0.5 + extraOffset;
  const px = x + nx * side * off;
  const pz = z + nz * side * off;

  if (!roadIntel.checkSegmentSpanClear(px, pz, tx, tz, halfLen, halfWid, 0.22)) return null;
  if (inBld(px, pz, Math.max(halfLen, halfWid) + 0.45)) return null;
  if (inCustomSterile(px, pz, 0.35)) return null;
  if (railNear(px, pz, 7.0) || onWater(px, pz) || elevDeckAt(px, pz, 3.0)) return null;

  return {
    x: px,
    z: pz,
    tx,
    tz,
    side,
    yaw: Math.atan2(-tz, tx) + (side < 0 ? Math.PI : 0),
  };
}

/**
 * Solve a dead-end cul-de-sac planter island ONLY in generous turnaround bulbs (`w >= 5.5 m`)
 * with verified building, sterile-zone, water, rail, and cross-street clearances.
 */
export function solveCuldesacIslandPlacement(x, z, roadIn, roadIntel, checks = {}) {
  const rd = normalizeSolverRoad(roadIn);
  if (!rd || !roadIntel) return null;
  if (rd.w < 5.5) return null;

  const inBld = checks.inBld || (() => false);
  const onWater = checks.onWater || (() => false);
  const railNear = checks.railNear || (() => false);
  const inCustomSterile = checks.inCustomSterile || (() => false);

  if (inBld(x, z, 3.4) || inCustomSterile(x, z, 1.2) || onWater(x, z) || railNear(x, z, 10.0)) return null;
  const otherRd = roadIntel.queryGroundRoad(x, z, { excludeIds: new Set([rd.id]), maxDist: 4.0 });
  if (otherRd && otherRd.edgeClearance < 3.8) return null;

  return { x, z, radius: 1.15 };
}
