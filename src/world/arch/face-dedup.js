import * as THREE from 'three';
import { classifyFaceGroups } from './face-coverage.js';
export { planeKey, dedupScratchTris } from './face-coverage.js';

/**
 * Build-time architectural face cleaner & semantic coplanar deduplicator.
 *
 * Runs ONCE during LMK flush (0 per-frame GPU/CPU cost) grouped by building `fid`:
 *  1) Internal touching opposite-normal faces (`dot < -0.985`, `|d1 + d2| <= 0.02 m`, e.g. stacked
 *     floor/tier caps or column bases resting on a slab): strips completely hidden triangles.
 *  2) Coplanar / near-coplanar same-normal faces (`dot > 0.985`, `|d1 - d2| <= 0.022 m`): resolves
 *     deterministically by semantic material role priority (`signage > trim > facade > glass > ground/roof`)
 *     and outer plane offset, stripping occluded duplicate triangles before they ever reach WebGL.
 *
 * Uses exact 2D triangle-set coverage on the shared plane (4-point interior test per triangle:
 * centroid + 3 vertices shrunk 5% inward), so it works identically on convex boxes AND concave
 * L-shaped, T-shaped, U-shaped, and courtyard-hole footprints without false hole-punching.
 */

export const SEMANTIC_ROLE_RANK = Object.freeze({
  ground: 1,
  roof: 1,
  glass: 2,
  facade: 3,
  trim: 4,
  planter_fill: 4,
  marking: 5,
  signage: 6,
});

export function inferSemanticRoleRank(mat, auditMeta) {
  const role = auditMeta?.role || '';
  if (role === 'signage' || role === 'logo') return SEMANTIC_ROLE_RANK.signage;
  if (role === 'decal' || role === 'marking') return SEMANTIC_ROLE_RANK.marking;
  if (role === 'soil' || role === 'planter_fill') return SEMANTIC_ROLE_RANK.planter_fill;
  if (role === 'trim' || role === 'frame' || role === 'mullion' || role === 'parapet' || role === 'planter_rim') return SEMANTIC_ROLE_RANK.trim;
  if (role === 'glass') return SEMANTIC_ROLE_RANK.glass;
  if (role === 'ground' || role === 'roof' || role === 'road' || role === 'sidewalk' || role === 'apron') return SEMANTIC_ROLE_RANK.ground;
  if (role === 'facade') return SEMANTIC_ROLE_RANK.facade;

  const mKey = mat?.userData?.patchKey || mat?.name || '';
  const origKey = mat?.userData?.origKey || '';
  const key = origKey || mKey;
  if (mKey === 'chan3d_shared' || /sign|logo|3d|letter|glow|led/i.test(key)) return SEMANTIC_ROLE_RANK.signage;
  if (/(Stripe|Zebra|Mark|Zoss|Bike)/i.test(key)) return SEMANTIC_ROLE_RANK.marking;
  if (/(Soil|Mulch)/i.test(key)) return SEMANTIC_ROLE_RANK.planter_fill;
  if (/mull|trim|cornice|parapet|pilast|frame|rail|gold|brass|steel|alu|bronze/i.test(key)) return SEMANTIC_ROLE_RANK.trim;
  if (mKey === 'archGlassPBR_shared' || /glass|win[A-Z]/i.test(key)) return SEMANTIC_ROLE_RANK.glass;
  if (/(Roof|Pool|Lawn|Turf|Track|Plaza|Asph|Pad|Court|Apron|Deck)/i.test(key)) return SEMANTIC_ROLE_RANK.ground;
  return SEMANTIC_ROLE_RANK.facade;
}

export function compactGeometry(geo, deadTris) {
  const pos = geo.attributes.position;
  const vCount = pos.count;
  const nTris = (vCount / 3) | 0;
  let keepTris = 0;
  for (let t = 0; t < nTris; t++) if (!deadTris[t]) keepTris++;
  if (keepTris === nTris) return 0;
  const removed = nTris - keepTris;
  if (keepTris === 0) {
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    geo.boundingBox = new THREE.Box3();
    return removed;
  }
  const newVerts = keepTris * 3;
  for (const name of Object.keys(geo.attributes)) {
    const attr = geo.attributes[name];
    const itemSize = attr.itemSize;
    const src = attr.array;
    const Ctor = src.constructor;
    const dst = new Ctor(newVerts * itemSize);
    const triStride = itemSize * 3;
    let wi = 0;
    for (let t = 0; t < nTris;) {
      if (deadTris[t]) { t++; continue; }
      const start = t;
      while (t < nTris && !deadTris[t]) t++;
      dst.set(src.subarray(start * triStride, t * triStride), wi);
      wi += (t - start) * triStride;
    }
    const nextAttr = attr.isFloat16BufferAttribute
      ? new THREE.Float16BufferAttribute(dst, itemSize, attr.normalized)
      : new THREE.BufferAttribute(dst, itemSize, attr.normalized);
    geo.setAttribute(name, nextAttr);
  }
  geo.computeBoundingBox();
  return removed;
}

/**
 * Clean coplanar & internal touching faces across opaque parts sharing the same `fid`.
 * Mutates geometries in-place (compacting removed triangles) and returns removal statistics.
 *
 * @param {Array<{ geo: THREE.BufferGeometry, roleRank: number, fid: number, isTransparent?: boolean }>} items
 */
export function cleanCoplanarAndInternalFaces(items) {
  // Group BOTH `fid >= 0` (per-building) AND `fid < 0` (streetscape, corridors, plazas, planters via 32m spatial cells!)
  const groups = new Map();
  for (let i = 0; i < (items?.length ?? 0); i++) {
    const it = items[i];
    if (!it || it.isTransparent || !it.geo?.attributes?.position) continue;
    if (it.geo.index) continue;
    let gKey;
    if (it.fid >= 0) {
      gKey = `f_${it.fid}`;
    } else {
      if (!it.geo.boundingBox) it.geo.computeBoundingBox();
      const bb = it.geo.boundingBox;
      if (!bb || bb.isEmpty()) continue;
      const cx = (bb.min.x + bb.max.x) * 0.5;
      const cz = (bb.min.z + bb.max.z) * 0.5;
      gKey = `c_${Math.floor(cx / 32)},${Math.floor(cz / 32)}`;
    }
    let arr = groups.get(gKey);
    if (!arr) { arr = []; groups.set(gKey, arr); }
    arr.push(it);
  }

  return cleanFaceGroups(groups.values(), false).next().value;
}

// LMK already groups opaque triangle lists by feature or 32 m cell.
export function cleanFaceGroups(groups, allowYield) {
  return classifyFaceGroups(groups, allowYield, (part, flags) => compactGeometry(part.geo, flags));
}
