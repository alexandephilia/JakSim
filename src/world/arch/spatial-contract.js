import { pointInRing, ringSignedArea, distToRingBoundary } from './tectonic-kernel.js';

/**
 * JakSim Declarative Multi-Level Complex & Spatial-Graph Contract Validator (`src/world/arch/spatial-contract.js`).
 *
 * Enforces structural and topological invariants for multi-level malls, atriums, inner parks,
 * terraced galleries, skybridges, vertical circulation, and architectural attachments.
 *
 * IMPORTANT BOUNDARY: passing this validator proves topological legality (valid bridge landings,
 * preserved open-air voids, realistic circulation slopes, supported attachments); it does NOT
 * replace reference-driven visual and architectural judgment.
 */

const VALID_SUPPORTS = new Set([
  'columns',
  'tension_rods',
  'brackets',
  'cantilever_slab',
  'fascia_mount',
  'grounded_plinth',
]);

function pointOnFloorSlab(x, z, level, boundaryTol = 0.5) {
  const inOuter = pointInRing(x, z, level.outerRing) || distToRingBoundary(x, z, level.outerRing) <= boundaryTol;
  if (!inOuter) return false;
  if (Array.isArray(level.voids)) {
    for (const v of level.voids) {
      if (pointInRing(x, z, v) && distToRingBoundary(x, z, v) > boundaryTol) return false;
    }
  }
  return true;
}

function validRing(ring, minArea) {
  return Array.isArray(ring) && ring.length >= 3 && ring.every(p =>
    Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) && Math.abs(ringSignedArea(ring)) >= minArea;
}

// Polygon boundaries partition the plane into cells. Between consecutive vertex or
// crossing X values their Z ordering cannot change, so one interior sample per cell
// suffices. Edge-only contact has no interior. Rings may be concave or reversed.
function hasAreaWitness(rings, predicate) {
  const eps = 1e-8;
  const edges = [], xs = [];
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    xs.push(a[0]);
    if (a[0] !== b[0]) edges.push({a,b,dx:b[0]-a[0],dz:b[1]-a[1]});
  }
  for (let i = 0; i < edges.length; i++) for (let j = 0; j < i; j++) {
    const p = edges[i], q = edges[j];
    const det = p.dx*q.dz-p.dz*q.dx;
    if (det === 0) continue;
    const x = q.a[0]-p.a[0], z = q.a[1]-p.a[1];
    const t = (x*q.dz-z*q.dx)/det, u = (x*p.dz-z*p.dx)/det;
    if (t > 0 && t < 1 && u > 0 && u < 1) xs.push(p.a[0]+t*p.dx);
  }
  xs.sort((a,b) => a-b);
  for (let i = 1; i < xs.length; i++) {
    if (xs[i]-xs[i-1] <= eps) continue;
    const x = (xs[i]+xs[i-1])/2, zs = [];
    for (const {a,b,dx,dz} of edges) if ((a[0] < x) !== (b[0] < x)) zs.push(a[1]+(x-a[0])/dx*dz);
    zs.sort((a,b) => a-b);
    for (let j = 1; j < zs.length; j++) if (zs[j]-zs[j-1] > eps && predicate(x,(zs[j]+zs[j-1])/2)) return true;
  }
  return false;
}

const ringsOf = level => [level.outerRing, ...(level.voids || [])];
const onSolid = (x,z,level) => pointInRing(x,z,level.outerRing) && !(level.voids || []).some(v => pointInRing(x,z,v));

/**
 * Validate a multi-level complex specification.
 * @param {object} spec
 * @returns {{ ok: boolean, errors: Array<{ code: string, entityId: string, message: string }> }}
 */
export function validateComplexContract(spec) {
  const errors = [];
  if (!spec || typeof spec !== 'object') {
    return { ok: false, errors: [{ code: 'INVALID_SPEC', entityId: 'root', message: 'Complex spec must be an object' }] };
  }

  const levels = Array.isArray(spec.levels) ? spec.levels : [];
  const levelMap = new Map();
  const validFloors = new Set();

  // 1. Validate levels & floor slabs
  for (const lvl of levels) {
    if (!lvl?.id || levelMap.has(lvl.id)) {
      errors.push({ code: 'DUPLICATE_OR_MISSING_LEVEL_ID', entityId: String(lvl?.id), message: `Level id '${lvl?.id}' is missing or duplicated` });
      continue;
    }
    levelMap.set(lvl.id, lvl);

    if (!Number.isFinite(lvl.elevation)) {
      errors.push({ code: 'INVALID_ELEVATION', entityId: lvl.id, message: `Level '${lvl.id}' has non-finite elevation` });
    }
    if (!Number.isFinite(lvl.slabThickness) || lvl.slabThickness < 0.15) {
      errors.push({ code: 'INVALID_SLAB_THICKNESS', entityId: lvl.id, message: `Level '${lvl.id}' slabThickness must be >= 0.15m` });
    }
    if (!validRing(lvl.outerRing, 4.0)) {
      errors.push({ code: 'INVALID_FLOOR_RING', entityId: lvl.id, message: `Level '${lvl.id}' outerRing must be a valid polygon with area >= 4m^2` });
      continue;
    }
    validFloors.add(lvl);
    if (lvl.voids != null && !Array.isArray(lvl.voids)) {
      errors.push({ code: 'INVALID_VOID_RING', entityId: lvl.id, message: 'Level voids must be an array of rings' });
      validFloors.delete(lvl);
    } else if (Array.isArray(lvl.voids)) {
      for (let vi = 0; vi < lvl.voids.length; vi++) {
        const vr = lvl.voids[vi];
        if (!validRing(vr, 1.0)) {
          errors.push({ code: 'INVALID_VOID_RING', entityId: lvl.id, message: `Level '${lvl.id}' void #${vi} is degenerate` });
          validFloors.delete(lvl);
          continue;
        }
        if (hasAreaWitness([vr, lvl.outerRing], (x,z) => pointInRing(x,z,vr) && !pointInRing(x,z,lvl.outerRing))) {
          errors.push({ code: 'VOID_OUTSIDE_SLAB', entityId: lvl.id, message: `Level '${lvl.id}' void #${vi} extends outside outerRing` });
        }
      }
    }
  }

  // Check clear height between overlapping stacked levels
  const sortedLevels = [...validFloors].filter(l => Number.isFinite(l.elevation)).sort((a, b) => a.elevation - b.elevation);
  for (let i = 1; i < sortedLevels.length; i++) for (let j = i-1; j >= 0; j--) {
    const below = sortedLevels[j];
    const above = sortedLevels[i];
    const clearH = above.elevation - above.slabThickness - below.elevation;
    if (clearH >= 2.2) break;
    if (hasAreaWitness([...ringsOf(below), ...ringsOf(above)], (x,z) => onSolid(x,z,below) && onSolid(x,z,above))) {
      errors.push({
        code: 'INSUFFICIENT_FLOOR_CLEARANCE',
        entityId: `${below.id}->${above.id}`,
        message: `Clear height between '${below.id}' (${below.elevation}m) and '${above.id}' (${above.elevation}m, slab ${above.slabThickness}m) is ${clearH.toFixed(2)}m (< 2.2m)`,
      });
    }
  }

  // 2. Validate open-air courtyards / atrium voids are never capped by solid slabs above
  const openAirVoids = Array.isArray(spec.openAirVoids) ? spec.openAirVoids : [];
  for (const v of openAirVoids) {
    if (!validRing(v?.ring, 1e-10)) {
      errors.push({ code: 'INVALID_OPEN_VOID', entityId: v?.id || 'void', message: `Open-air void '${v?.id}' has invalid ring` });
      continue;
    }
    for (const lvl of validFloors) {
      if (lvl.elevation <= (v.minY ?? 0) + 0.1 || lvl.elevation > (v.maxY ?? Infinity)) continue;
      if (hasAreaWitness([v.ring, ...ringsOf(lvl)], (x,z) => pointInRing(x,z,v.ring) && onSolid(x,z,lvl))) {
        errors.push({
          code: 'CAPPED_OPEN_AIR_VOID',
          entityId: `${v.id}@${lvl.id}`,
          message: `Open-air void '${v.id}' is illegally capped/filled by solid slab of level '${lvl.id}' at y=${lvl.elevation}m`,
        });
      }
    }
  }

  // 3. Validate bridges & skybridges (dual host levels, elevation alignment, slab landing containment)
  const bridges = Array.isArray(spec.bridges) ? spec.bridges : [];
  for (const br of bridges) {
    const sLvl = levelMap.get(br.startLevelId);
    const eLvl = levelMap.get(br.endLevelId);
    if (!sLvl || !eLvl) {
      errors.push({ code: 'BRIDGE_MISSING_HOST_LEVEL', entityId: br.id || 'bridge', message: `Bridge '${br.id}' references missing start/end level` });
      continue;
    }
    if (!validFloors.has(sLvl) || !validFloors.has(eLvl)) continue;
    if (![br.startPoint, br.endPoint].every(p => Array.isArray(p) && [p[0], p[1], p[2]].every(Number.isFinite))) {
      errors.push({ code: 'BRIDGE_INVALID_ENDPOINTS', entityId: br.id, message: `Bridge '${br.id}' requires 3D startPoint and endPoint` });
      continue;
    }
    const dStartY = Math.abs(br.startPoint[1] - sLvl.elevation);
    const dEndY = Math.abs(br.endPoint[1] - eLvl.elevation);
    if (dStartY > 0.15) {
      errors.push({ code: 'BRIDGE_ELEVATION_MISMATCH', entityId: br.id, message: `Bridge '${br.id}' startY=${br.startPoint[1]}m mismatches level '${sLvl.id}' (${sLvl.elevation}m)` });
    }
    if (dEndY > 0.15) {
      errors.push({ code: 'BRIDGE_ELEVATION_MISMATCH', entityId: br.id, message: `Bridge '${br.id}' endY=${br.endPoint[1]}m mismatches level '${eLvl.id}' (${eLvl.elevation}m)` });
    }
    if (!pointOnFloorSlab(br.startPoint[0], br.startPoint[2], sLvl, 0.6)) {
      errors.push({ code: 'BRIDGE_LANDING_OFF_SLAB', entityId: br.id, message: `Bridge '${br.id}' start landing lies outside host slab '${sLvl.id}'` });
    }
    if (!pointOnFloorSlab(br.endPoint[0], br.endPoint[2], eLvl, 0.6)) {
      errors.push({ code: 'BRIDGE_LANDING_OFF_SLAB', entityId: br.id, message: `Bridge '${br.id}' end landing lies outside host slab '${eLvl.id}'` });
    }
    const span = Math.hypot(br.endPoint[0] - br.startPoint[0], br.endPoint[2] - br.startPoint[2]);
    if (span < 1.0) {
      errors.push({ code: 'BRIDGE_DEGENERATE_SPAN', entityId: br.id, message: `Bridge '${br.id}' span ${span.toFixed(2)}m < 1.0m` });
    }
    if (!Number.isFinite(br.width) || br.width < 1.2) {
      errors.push({ code: 'BRIDGE_NARROW_WIDTH', entityId: br.id, message: `Bridge '${br.id}' width must be >= 1.2m` });
    }
    if (!Number.isFinite(br.deckThickness) || br.deckThickness < 0.15) {
      errors.push({ code: 'BRIDGE_THIN_DECK', entityId: br.id, message: `Bridge '${br.id}' deckThickness must be >= 0.15m` });
    }
  }

  // 4. Validate vertical circulation (stairs, escalators, ramps, elevators)
  const vCirc = Array.isArray(spec.verticalCirculation) ? spec.verticalCirculation : [];
  for (const vc of vCirc) {
    const fLvl = levelMap.get(vc.fromLevelId);
    const tLvl = levelMap.get(vc.toLevelId);
    if (!fLvl || !tLvl || vc.fromLevelId === vc.toLevelId) {
      errors.push({ code: 'INVALID_VERTICAL_CIRC_LEVELS', entityId: vc.id || 'vcirc', message: `Vertical circulation '${vc.id}' must link two distinct valid levels` });
      continue;
    }
    const rise = Math.abs(tLvl.elevation - fLvl.elevation);
    if (vc.kind === 'stair' || vc.kind === 'escalator' || vc.kind === 'ramp') {
      if (!Number.isFinite(vc.horizontalRun) || vc.horizontalRun <= 0.1) {
        errors.push({ code: 'INVALID_CIRC_RUN', entityId: vc.id, message: `${vc.kind} '${vc.id}' requires positive horizontalRun` });
        continue;
      }
      const deg = Math.atan2(rise, vc.horizontalRun) * (180 / Math.PI);
      const maxDeg = vc.kind === 'ramp' ? 12 : vc.kind === 'escalator' ? 35 : 45;
      if (deg > maxDeg) {
        errors.push({ code: 'EXCESSIVE_CIRC_SLOPE', entityId: vc.id, message: `${vc.kind} '${vc.id}' slope ${deg.toFixed(1)} deg exceeds max ${maxDeg} deg` });
      }
    }
  }

  // 5. Validate attachments (host reference + explicit structural support strategy)
  const volumeIds = new Set([...levelMap.keys(), ...((spec.volumes || []).map(v => v.id))]);
  const attachments = Array.isArray(spec.attachments) ? spec.attachments : [];
  for (const att of attachments) {
    if (!att.hostId || !volumeIds.has(att.hostId)) {
      errors.push({ code: 'ORPHAN_ATTACHMENT', entityId: att.id || 'att', message: `Attachment '${att.id}' references unknown hostId '${att.hostId}'` });
    }
    if (!VALID_SUPPORTS.has(att.supportType)) {
      errors.push({ code: 'UNSUPPORTED_ATTACHMENT', entityId: att.id || 'att', message: `Attachment '${att.id}' lacks valid supportType (got '${att.supportType}')` });
    }
  }

  return { ok: errors.length === 0, errors };
}
