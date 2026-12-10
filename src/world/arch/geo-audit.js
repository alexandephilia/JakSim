import * as THREE from 'three';
import {
  SURFACE_DOMAINS,
  COPLANAR_CONTRACTS,
  VALID_COPLANAR_CONTRACTS,
  computeDepthSafeSeparationM,
  makeCanonicalSurfaceId,
  WorldSurfaceOwnershipIndex,
} from './parcel-ledger.js';

/**
 * JakSim World Geometry Integrity Gate & Pre-Merge / Cross-System Auditor (`src/world/arch/geo-audit.js`).
 *
 * Runs identically in Node (`node --test`, `npm run audit:geo`) and live browser (`?geoAudit=1` /
 * `window.__runGeoAudit()` / `window.__inspectGeoConflicts()`).
 *
 * Eliminates all legacy blind spots:
 *  - ZERO triangle sampling blind spots (100% of triangles indexed into spatial+plane hash)
 *  - ZERO 512-triangle self-coplanar cap (spatial-hashed O(T) intra-part & cross-system checks)
 *  - Depth-precision-aware separation checks (Ortho / Reverse-Z Perspective + polygonOffset + rangka shift)
 *  - Explicit semantic contracts replacing blanket `allowCoplanar: true`
 *  - Full provenance (`surfaceId`, `domain`, `featureId`, `owner`, `sourceFile`, `matKey`, `polygonOffset`, `rangkaBucket`)
 *  - Universal cross-system scene auditing (architecture, roads, terrain, plazas, rooftops, planters, decals, bridges, LOD)
 */

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _cr = new THREE.Vector3();

function extractPartMetrics(geo, meta = {}) {
  const pos = geo?.attributes?.position;
  const idx = geo?.index;
  const norm = geo?.attributes?.normal;
  const uv = geo?.attributes?.uv;
  if (!pos || !pos.array || pos.count === 0) {
    return {
      empty: true,
      hasNonFinite: false,
      invalidIndexCount: 0,
      triCount: 0,
      degenerateCount: 0,
      inwardNormalCount: 0,
      signedVolume: 0,
      tris: [],
      box: new THREE.Box3(),
      uvAspect: null,
    };
  }

  const pArr = pos.array;
  let hasNonFinite = false;
  for (let i = 0; i < pArr.length; i++) {
    if (!Number.isFinite(pArr[i])) { hasNonFinite = true; break; }
  }
  if (!hasNonFinite && norm?.array) {
    const nArr = norm.array;
    for (let i = 0; i < nArr.length; i++) {
      if (!Number.isFinite(nArr[i])) { hasNonFinite = true; break; }
    }
  }

  const box = new THREE.Box3();
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  // Default Infinity eliminates triangle-sampling blind spots; store compact Float32Array (36 bytes/tri) instead of heavy JS objects!
  const maxStoredTris = meta.maxTris ?? Infinity;
  const stride = (Number.isFinite(maxStoredTris) && maxStoredTris > 0 && triCount > maxStoredTris)
    ? Math.ceil(triCount / maxStoredTris)
    : 1;
  const storeTris = maxStoredTris > 0;
  const estStored = storeTris ? Math.ceil(triCount / stride) : 0;
  const triPos = storeTris && estStored > 0 ? new Float32Array(estStored * 9) : null;
  let storedCount = 0;
  let invalidIndexCount = 0;
  let degenerateCount = 0;
  let inwardNormalCount = 0;
  let signedVolume = 0;

  if (!hasNonFinite) {
    for (let i = 0; i < pos.count; i++) {
      _vA.fromBufferAttribute(pos, i);
      box.expandByPoint(_vA);
    }

    const cx = (box.min.x + box.max.x) * 0.5;
    const cy = (box.min.y + box.max.y) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    const isValidIdx = (v) => Number.isInteger(v) && v >= 0 && v < pos.count;

    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      if (idx && (!isValidIdx(i0) || !isValidIdx(i1) || !isValidIdx(i2))) {
        invalidIndexCount++;
        continue;
      }
      _vA.fromBufferAttribute(pos, i0);
      _vB.fromBufferAttribute(pos, i1);
      _vC.fromBufferAttribute(pos, i2);

      _e1.subVectors(_vB, _vA);
      _e2.subVectors(_vC, _vA);
      _cr.crossVectors(_e1, _e2);
      const area2 = _cr.length();
      if (area2 * 0.5 < 1e-8) {
        degenerateCount++;
        continue;
      }

      const nx = _cr.x / area2;
      const ny = _cr.y / area2;
      const nz = _cr.z / area2;

      // Signed tetrahedron volume shifted to bbox center for numerical stability
      const ax = _vA.x - cx, ay = _vA.y - cy, az = _vA.z - cz;
      const bx = _vB.x - cx, by = _vB.y - cy, bz = _vB.z - cz;
      const gx = _vC.x - cx, gy = _vC.y - cy, gz = _vC.z - cz;
      signedVolume += (
        ax * (by * gz - bz * gy) +
        ay * (bz * gx - bx * gz) +
        az * (bx * gy - by * gx)
      ) / 6.0;

      if (norm?.array) {
        const vnx = norm.getX(i0) + norm.getX(i1) + norm.getX(i2);
        const vny = norm.getY(i0) + norm.getY(i1) + norm.getY(i2);
        const vnz = norm.getZ(i0) + norm.getZ(i1) + norm.getZ(i2);
        const vnl = Math.hypot(vnx, vny, vnz);
        if (vnl > 1e-6 && (nx * vnx + ny * vny + nz * vnz) / vnl < -0.5) {
          inwardNormalCount++;
        }
      }

      if (triPos && t % stride === 0 && storedCount < estStored) {
        const o = storedCount * 9;
        triPos[o] = _vA.x; triPos[o + 1] = _vA.y; triPos[o + 2] = _vA.z;
        triPos[o + 3] = _vB.x; triPos[o + 4] = _vB.y; triPos[o + 5] = _vB.z;
        triPos[o + 6] = _vC.x; triPos[o + 7] = _vC.y; triPos[o + 8] = _vC.z;
        storedCount++;
      }
    }
  }

  let uvAspect = null;
  if (!hasNonFinite && meta.expectedAspect && uv && pos.count >= 4) {
    const size = new THREE.Vector3();
    box.getSize(size);
    const dims = [size.x, size.y, size.z].sort((a, b) => b - a);
    if (dims[1] > 1e-4) uvAspect = dims[0] / dims[1];
  }

  const packedTris = triPos && storedCount > 0
    ? (storedCount === estStored ? triPos : triPos.subarray(0, storedCount * 9))
    : null;

  return {
    empty: triCount === 0,
    hasNonFinite,
    invalidIndexCount,
    triCount,
    degenerateCount,
    inwardNormalCount,
    signedVolume,
    _packedTris: packedTris,
    _trisCache: null,
    get tris() {
      if (this._trisCache) return this._trisCache;
      const out = [];
      const arr = this._packedTris;
      if (arr) {
        const n = (arr.length / 9) | 0;
        for (let i = 0; i < n; i++) {
          const o = i * 9;
          const ax = arr[o], ay = arr[o + 1], az = arr[o + 2];
          const bx = arr[o + 3], by = arr[o + 4], bz = arr[o + 5];
          const cx = arr[o + 6], cy = arr[o + 7], cz = arr[o + 8];
          const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
          const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
          const crx = e1y * e2z - e1z * e2y;
          const cry = e1z * e2x - e1x * e2z;
          const crz = e1x * e2y - e1y * e2x;
          const area2 = Math.hypot(crx, cry, crz) || 1;
          const nx = crx / area2, ny = cry / area2, nz = crz / area2;
          out.push({
            a: [ax, ay, az],
            b: [bx, by, bz],
            c: [cx, cy, cz],
            n: [nx, ny, nz],
            d: nx * ax + ny * ay + nz * az,
            area: area2 * 0.5,
            minX: Math.min(ax, bx, cx), maxX: Math.max(ax, bx, cx),
            minY: Math.min(ay, by, cy), maxY: Math.max(ay, by, cy),
            minZ: Math.min(az, bz, cz), maxZ: Math.max(az, bz, cz),
          });
        }
      }
      this._trisCache = out;
      return out;
    },
    box,
    uvAspect,
  };
}

function inferDomainFromMeta(meta = {}) {
  if (meta.domain && SURFACE_DOMAINS[meta.domain]) return meta.domain;
  const r = String(meta.role || '').toLowerCase();
  const k = String(meta.matKey || '').toLowerCase();
  if (r === 'glass' || /glass|win/.test(k)) return 'facade_glass';
  if (r === 'sign' || r === 'signage' || /sign|logo|chan3d/.test(k)) return 'signage_3d';
  if (r === 'bridge') return 'bridge_deck';
  if (r === 'decal' || /mark|stripe|zebra|decal|zoss/.test(k)) return 'road_marking';
  if (r === 'road' || /asph|road/.test(k)) return 'road_carriageway';
  if (r === 'sidewalk' || /walk|pave|conblock/.test(k)) return 'sidewalk';
  if (r === 'apron') return 'parcel_apron';
  if (r === 'soil' || /soil|mulch/.test(k)) return 'roof_planter_soil';
  if (r === 'planter_rim') return 'roof_planter_rim';
  if (r === 'planter') return 'roof_planter_body';
  if (r === 'roof' || /roof|membr/.test(k)) return 'roof_membrane';
  if (r === 'ground' || /lawn|turf|plaza|deck|court|pool|sand|trav/.test(k)) return 'roof_deck';
  if (r === 'spandrel' || r === 'trim' || r === 'mullion' || r === 'parapet') return 'facade_trim';
  if (r === 'lod' || r === 'lod_proxy') return 'lod_proxy';
  return 'building_shell';
}

/**
 * Create a pre-merge & cross-system geometry audit session.
 * Pass `enabled: false` to make `record()` a near-zero-cost no-op in production.
 */
export function createGeoAuditSession(opts = {}) {
  const surfaceIndex = opts.surfaceIndex || new WorldSurfaceOwnershipIndex({ cellSize: opts.surfaceCellSize ?? 32 });
  const session = {
    enabled: opts.enabled ?? true,
    groundAt: opts.groundAt || (() => 0),
    exclusions: opts.exclusions || [],
    surfaceIndex,
    parts: [],
    _nextId: 1,

    clear() {
      this.parts.length = 0;
      this._nextId = 1;
      this.surfaceIndex.clear();
    },

    record(geo, meta = {}) {
      if (!this.enabled || !geo) return null;
      const m = extractPartMetrics(geo, meta);
      const id = meta.id || `part_${this._nextId++}`;
      const cx = m.box.isEmpty() ? 0 : (m.box.min.x + m.box.max.x) * 0.5;
      const cz = m.box.isEmpty() ? 0 : (m.box.min.z + m.box.max.z) * 0.5;
      const minY = m.box.isEmpty() ? 0 : m.box.min.y;
      const maxY = m.box.isEmpty() ? 0 : m.box.max.y;
      const groundY = Number.isFinite(meta.groundY) ? meta.groundY : this.groundAt(cx, cz);
      const domain = inferDomainFromMeta(meta);
      const featureId = meta.featureId ?? (meta.fid >= 0 ? `fid_${meta.fid}` : id);
      const owner = meta.owner || meta.modKey || meta.tag || (meta.fid >= 0 ? `fid_${meta.fid}` : 'world');
      const sourceFile = meta.sourceFile || meta.modKey || '';
      const surfaceId = meta.surfaceId || makeCanonicalSurfaceId({
        domain,
        featureId,
        role: meta.role || domain,
        owner,
        regionId: meta.regionId || '',
      });

      const entry = {
        id,
        surfaceId,
        domain,
        featureId,
        fid: meta.fid ?? -1,
        role: meta.role || 'generic',
        matKey: meta.matKey || '',
        owner,
        sourceFile,
        regionId: meta.regionId || '',
        tag: meta.tag || '',
        polygonOffset: meta.polygonOffset || null,
        renderOrder: meta.renderOrder ?? 0,
        rangkaBucket: meta.rangkaBucket || null,
        transparent: !!meta.transparent,
        depthWrite: meta.depthWrite !== false,
        depthTest: meta.depthTest !== false,
        closed: meta.closed ?? false,
        grounded: meta.grounded ?? false,
        expectGrounded: meta.expectGrounded ?? false,
        allowEmbed: meta.allowEmbed ?? false,
        allowCoplanar: meta.allowCoplanar ?? false,
        coplanarContract: meta.coplanarContract || null,
        hostSurfaceId: meta.hostSurfaceId || null,
        checkExclusions: meta.checkExclusions ?? false,
        endAnchors: meta.endAnchors || null,
        expectedAspect: meta.expectedAspect ?? null,
        cx, cz, minY, maxY, groundY,
        empty: m.empty,
        hasNonFinite: m.hasNonFinite,
        invalidIndexCount: m.invalidIndexCount,
        triCount: m.triCount,
        degenerateCount: m.degenerateCount,
        inwardNormalCount: m.inwardNormalCount,
        signedVolume: m.signedVolume,
        _packedTris: m._packedTris,
        _trisCache: null,
        get tris() {
          if (this._trisCache) return this._trisCache;
          const out = [];
          const arr = this._packedTris;
          if (arr) {
            const n = (arr.length / 9) | 0;
            for (let i = 0; i < n; i++) {
              const o = i * 9;
              const ax = arr[o], ay = arr[o + 1], az = arr[o + 2];
              const bx = arr[o + 3], by = arr[o + 4], bz = arr[o + 5];
              const cx2 = arr[o + 6], cy2 = arr[o + 7], cz2 = arr[o + 8];
              const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
              const e2x = cx2 - ax, e2y = cy2 - ay, e2z = cz2 - az;
              const crx = e1y * e2z - e1z * e2y;
              const cry = e1z * e2x - e1x * e2z;
              const crz = e1x * e2y - e1y * e2x;
              const area2 = Math.hypot(crx, cry, crz) || 1;
              const nx = crx / area2, ny = cry / area2, nz = crz / area2;
              out.push({
                a: [ax, ay, az], b: [bx, by, bz], c: [cx2, cy2, cz2],
                n: [nx, ny, nz], d: nx * ax + ny * ay + nz * az, area: area2 * 0.5,
                minX: Math.min(ax, bx, cx2), maxX: Math.max(ax, bx, cx2),
                minY: Math.min(ay, by, cy2), maxY: Math.max(ay, by, cy2),
                minZ: Math.min(az, bz, cz2), maxZ: Math.max(az, bz, cz2),
              });
            }
          }
          this._trisCache = out;
          return out;
        },
        box: m.box,
        uvAspect: m.uvAspect,
      };
      this.parts.push(entry);
      if (meta.registerSurface && !m.box.isEmpty() && !m.hasNonFinite) {
        this.surfaceIndex.claim({
          surfaceId,
          domain,
          featureId,
          fid: entry.fid,
          role: entry.role,
          owner,
          sourceFile,
          matKey: entry.matKey,
          regionId: entry.regionId,
          coplanarContract: entry.coplanarContract,
          hostSurfaceId: entry.hostSurfaceId,
          x0: m.box.min.x, x1: m.box.max.x,
          z0: m.box.min.z, z1: m.box.max.z,
          yMin: minY, yMax: maxY,
        });
      }
      return entry;
    },
  };
  return session;
}

function boxesOverlapExpanded(a, b, eps) {
  return (
    a.min.x - eps <= b.max.x && a.max.x + eps >= b.min.x &&
    a.min.y - eps <= b.max.y && a.max.y + eps >= b.min.y &&
    a.min.z - eps <= b.max.z && a.max.z + eps >= b.min.z
  );
}

function pointToTriangleDistSq(px, py, pz, t) {
  const ax = t.a[0], ay = t.a[1], az = t.a[2];
  const bx = t.b[0], by = t.b[1], bz = t.b[2];
  const cx = t.c[0], cy = t.c[1], cz = t.c[2];
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;

  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const dx = px - (ax + v * abx), dy = py - (ay + v * aby), dz = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const dx = px - (ax + w * acx), dy = py - (ay + w * acy), dz = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const dx = px - (bx + w * (cx - bx)), dy = py - (by + w * (cy - by)), dz = pz - (bz + w * (cz - bz));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const dx = px - (ax + abx * v + acx * w);
  const dy = py - (ay + aby * v + acy * w);
  const dz = pz - (az + abz * v + acz * w);
  return dx * dx + dy * dy + dz * dz;
}

function pointInsideBox(px, py, pz, box, pad = 0) {
  return (
    px >= box.min.x - pad && px <= box.max.x + pad &&
    py >= box.min.y - pad && py <= box.max.y + pad &&
    pz >= box.min.z - pad && pz <= box.max.z + pad
  );
}

/** Ray-triangle parity test (+X ray) to test if point lies strictly inside a closed triangle mesh. */
function pointInClosedPart(px, py, pz, part) {
  if (!pointInsideBox(px, py, pz, part.box, 1e-4)) return false;
  let hits = 0;
  // Slightly jittered ray direction avoids hitting shared triangle edges directly
  const dx = 1.0, dy = 1.37e-5, dz = 2.91e-5;
  for (let i = 0; i < part.tris.length; i++) {
    const t = part.tris[i];
    const ax = t.a[0], ay = t.a[1], az = t.a[2];
    const e1x = t.b[0] - ax, e1y = t.b[1] - ay, e1z = t.b[2] - az;
    const e2x = t.c[0] - ax, e2y = t.c[1] - ay, e2z = t.c[2] - az;
    const hx = dy * e2z - dz * e2y;
    const hy = dz * e2x - dx * e2z;
    const hz = dx * e2y - dy * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-10) continue;
    const invDet = 1 / det;
    const sx = px - ax, sy = py - ay, sz = pz - az;
    const u = invDet * (sx * hx + sy * hy + sz * hz);
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const v = invDet * (dx * qx + dy * qy + dz * qz);
    if (v < 0 || u + v > 1) continue;
    const dist = invDet * (e2x * qx + e2y * qy + e2z * qz);
    if (dist > 1e-6) hits++;
  }
  return (hits & 1) === 1;
}

function segmentToSegmentDistSq(p1, q1, p2, q2) {
  const d1x = q1[0] - p1[0], d1y = q1[1] - p1[1], d1z = q1[2] - p1[2];
  const d2x = q2[0] - p2[0], d2y = q2[1] - p2[1], d2z = q2[2] - p2[2];
  const rx = p1[0] - p2[0], ry = p1[1] - p2[1], rz = p1[2] - p2[2];
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  const EPS = 1e-12;
  let s, t;
  if (a <= EPS && e <= EPS) return rx * rx + ry * ry + rz * rz;
  if (a <= EPS) {
    s = 0;
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0;
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom > EPS ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }
  const cx = (p1[0] + d1x * s) - (p2[0] + d2x * t);
  const cy = (p1[1] + d1y * s) - (p2[1] + d2y * t);
  const cz = (p1[2] + d1z * s) - (p2[2] + d2z * t);
  return cx * cx + cy * cy + cz * cz;
}

function segmentIntersectsTriangle(p0, p1, t) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const ax = t.a[0], ay = t.a[1], az = t.a[2];
  const e1x = t.b[0] - ax, e1y = t.b[1] - ay, e1z = t.b[2] - az;
  const e2x = t.c[0] - ax, e2y = t.c[1] - ay, e2z = t.c[2] - az;
  const hx = dy * e2z - dz * e2y;
  const hy = dz * e2x - dx * e2z;
  const hz = dx * e2y - dy * e2x;
  const det = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) < 1e-10) return false;
  const invDet = 1 / det;
  const sx = p0[0] - ax, sy = p0[1] - ay, sz = p0[2] - az;
  const u = invDet * (sx * hx + sy * hy + sz * hz);
  if (u < -1e-7 || u > 1 + 1e-7) return false;
  const qx = sy * e1z - sz * e1y;
  const qy = sz * e1x - sx * e1z;
  const qz = sx * e1y - sy * e1x;
  const v = invDet * (dx * qx + dy * qy + dz * qz);
  if (v < -1e-7 || u + v > 1 + 1e-7) return false;
  const w = invDet * (e2x * qx + e2y * qy + e2z * qz);
  return w >= -1e-7 && w <= 1 + 1e-7;
}

function triangleToTriangleDistSq(t1, t2) {
  const v1 = [t1.a, t1.b, t1.c];
  const v2 = [t2.a, t2.b, t2.c];
  // Check segment-triangle piercing both ways (catches interior intersections with no close vertex)
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    if (segmentIntersectsTriangle(v1[i], v1[j], t2)) return 0;
    if (segmentIntersectsTriangle(v2[i], v2[j], t1)) return 0;
  }
  let bestSq = Infinity;
  for (let i = 0; i < 3; i++) {
    let d = pointToTriangleDistSq(v1[i][0], v1[i][1], v1[i][2], t2);
    if (d < bestSq) { bestSq = d; if (bestSq <= 1e-12) return 0; }
    d = pointToTriangleDistSq(v2[i][0], v2[i][1], v2[i][2], t1);
    if (d < bestSq) { bestSq = d; if (bestSq <= 1e-12) return 0; }
  }
  for (let i = 0; i < 3; i++) {
    const p1 = v1[i], q1 = v1[(i + 1) % 3];
    for (let j = 0; j < 3; j++) {
      const d = segmentToSegmentDistSq(p1, q1, v2[j], v2[(j + 1) % 3]);
      if (d < bestSq) { bestSq = d; if (bestSq <= 1e-12) return 0; }
    }
  }
  return bestSq;
}

function minPartDistance(a, b, maxCheckDist = Infinity) {
  // Fast lower bound from AABBs
  const dx = Math.max(0, a.box.min.x - b.box.max.x, b.box.min.x - a.box.max.x);
  const dy = Math.max(0, a.box.min.y - b.box.max.y, b.box.min.y - a.box.max.y);
  const dz = Math.max(0, a.box.min.z - b.box.max.z, b.box.min.z - a.box.max.z);
  const boxDist = Math.hypot(dx, dy, dz);
  if (boxDist > maxCheckDist) return boxDist;

  // Check if any vertex of A lies inside closed B or vice versa -> distance 0
  if (boxDist === 0) {
    const checkVertsInside = (src, dst) => {
      for (let i = 0; i < src.tris.length; i++) {
        const v = src.tris[i].a;
        if (pointInClosedPart(v[0], v[1], v[2], dst)) return true;
      }
      return false;
    };
    if ((b.closed || b.signedVolume > 1e-4) && checkVertsInside(a, b)) return 0;
    if ((a.closed || a.signedVolume > 1e-4) && checkVertsInside(b, a)) return 0;
  }

  let bestSq = Infinity;
  const pad = Number.isFinite(maxCheckDist) ? maxCheckDist : 0;
  for (let i = 0; i < a.tris.length; i++) {
    const t1 = a.tris[i];
    const min1x = Math.min(t1.a[0], t1.b[0], t1.c[0]) - pad;
    const max1x = Math.max(t1.a[0], t1.b[0], t1.c[0]) + pad;
    if (max1x < b.box.min.x || min1x > b.box.max.x) continue;
    const min1y = Math.min(t1.a[1], t1.b[1], t1.c[1]) - pad;
    const max1y = Math.max(t1.a[1], t1.b[1], t1.c[1]) + pad;
    if (max1y < b.box.min.y || min1y > b.box.max.y) continue;
    const min1z = Math.min(t1.a[2], t1.b[2], t1.c[2]) - pad;
    const max1z = Math.max(t1.a[2], t1.b[2], t1.c[2]) + pad;
    if (max1z < b.box.min.z || min1z > b.box.max.z) continue;

    for (let j = 0; j < b.tris.length; j++) {
      const t2 = b.tris[j];
      const max2x = Math.max(t2.a[0], t2.b[0], t2.c[0]);
      const min2x = Math.min(t2.a[0], t2.b[0], t2.c[0]);
      if (max1x < min2x || min1x > max2x) continue;
      const max2y = Math.max(t2.a[1], t2.b[1], t2.c[1]);
      const min2y = Math.min(t2.a[1], t2.b[1], t2.c[1]);
      if (max1y < min2y || min1y > max2y) continue;
      const max2z = Math.max(t2.a[2], t2.b[2], t2.c[2]);
      const min2z = Math.min(t2.a[2], t2.b[2], t2.c[2]);
      if (max1z < min2z || min1z > max2z) continue;

      const dSq = triangleToTriangleDistSq(t1, t2);
      if (dSq < bestSq) {
        bestSq = dSq;
        if (bestSq <= 1e-8) return 0;
      }
    }
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) : Infinity;
}

function pointToPartDistance(pt, part) {
  let bestSq = Infinity;
  for (let i = 0; i < part.tris.length; i++) {
    const dSq = pointToTriangleDistSq(pt[0], pt[1], pt[2], part.tris[i]);
    if (dSq < bestSq) {
      bestSq = dSq;
      if (bestSq <= 1e-6) return 0;
    }
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) : Infinity;
}

/** 2D polygon intersection area via Sutherland-Hodgman clipping (both CCW/CW normalized). */
function polyArea2D(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s * 0.5;
}

function clipPoly2D(subject, clip) {
  let out = polyArea2D(subject) >= 0 ? subject : subject.slice().reverse();
  const c = polyArea2D(clip) >= 0 ? clip : clip.slice().reverse();
  for (let i = 0; i < c.length && out.length > 0; i++) {
    const cp1 = c[i], cp2 = c[(i + 1) % c.length];
    const ex = cp2[0] - cp1[0], ey = cp2[1] - cp1[1];
    const inside = (p) => ex * (p[1] - cp1[1]) - ey * (p[0] - cp1[0]) >= -1e-9;
    const intersect = (s, e) => {
      const dx = e[0] - s[0], dy = e[1] - s[1];
      const denom = ex * dy - ey * dx;
      if (Math.abs(denom) < 1e-12) return e;
      const t = ((cp1[0] - s[0]) * ey - (cp1[1] - s[1]) * ex) / (-denom);
      return [s[0] + t * dx, s[1] + t * dy];
    };
    const input = out;
    out = [];
    let s = input[input.length - 1];
    for (let j = 0; j < input.length; j++) {
      const e = input[j];
      if (inside(e)) {
        if (!inside(s)) out.push(intersect(s, e));
        out.push(e);
      } else if (inside(s)) {
        out.push(intersect(s, e));
      }
      s = e;
    }
  }
  return out;
}

function projectTri2D(t, n) {
  // Build orthonormal tangent basis (u, v) perpendicular to normal n
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = ref[1] * n[2] - ref[2] * n[1];
  let uy = ref[2] * n[0] - ref[0] * n[2];
  let uz = ref[0] * n[1] - ref[1] * n[0];
  const ul = Math.hypot(ux, uy, uz) || 1;
  ux /= ul; uy /= ul; uz /= ul;
  const vx = n[1] * uz - n[2] * uy;
  const vy = n[2] * ux - n[0] * uz;
  const vz = n[0] * uy - n[1] * ux;
  const proj = (p) => [p[0] * ux + p[1] * uy + p[2] * uz, p[0] * vx + p[1] * vy + p[2] * vz];
  return [proj(t.a), proj(t.b), proj(t.c)];
}

/** Detector 1: Topology, NaN, Winding, Degenerate Triangles & UV Aspect. */
export function auditGeometryTopology(parts) {
  const defects = [];
  for (const p of parts) {
    const pos = [p.cx, (p.minY + p.maxY) * 0.5, p.cz];
    if (p.hasNonFinite) {
      defects.push({ code: 'NON_FINITE_VERTEX', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, message: `Part ${p.id} contains NaN/Infinity vertices or normals` });
      continue;
    }
    if (p.invalidIndexCount > 0) {
      defects.push({ code: 'INVALID_TRIANGLE_INDEX', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, metric: { invalidIndexCount: p.invalidIndexCount }, message: `Part ${p.id} has ${p.invalidIndexCount} triangle(s) with out-of-range or non-integer indices` });
    }
    if (p.empty) {
      defects.push({ code: 'EMPTY_GEOMETRY', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, message: `Part ${p.id} has 0 triangles` });
      continue;
    }
    if (p.degenerateCount > 0) {
      defects.push({ code: 'DEGENERATE_TRIANGLE', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, metric: { degenerateCount: p.degenerateCount }, message: `Part ${p.id} has ${p.degenerateCount} zero-area degenerate triangle(s)` });
    }
    if (p.closed && p.signedVolume < -1e-4) {
      defects.push({ code: 'INVERTED_WINDING', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, metric: { signedVolume: +p.signedVolume.toFixed(4) }, message: `Closed part ${p.id} has negative signed volume (${p.signedVolume.toFixed(4)}), indicating inside-out winding` });
    } else if (p.triCount > 0 && p.inwardNormalCount / p.triCount > 0.25) {
      defects.push({ code: 'INVERTED_WINDING', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, metric: { inwardRatio: +(p.inwardNormalCount / p.triCount).toFixed(3) }, message: `Part ${p.id} has ${p.inwardNormalCount}/${p.triCount} vertex normals inverted against face winding` });
    }
    if (p.expectedAspect && p.uvAspect !== null) {
      const err = Math.abs(p.uvAspect - p.expectedAspect) / p.expectedAspect;
      if (err > 0.02) {
        defects.push({ code: 'UV_ASPECT_MISMATCH', severity: 'error', partId: p.id, fid: p.fid, role: p.role, pos, metric: { measured: +p.uvAspect.toFixed(3), expected: p.expectedAspect }, message: `Sign part ${p.id} aspect ${p.uvAspect.toFixed(3)} deviates from expected ${p.expectedAspect}` });
      }
    }
  }
  return defects;
}

/** Detector 2: Connected-Component Anti-Floating Graph + Bridge Dual-End Validation. */
export function auditConnectivity(parts, opts = {}) {
  const groundEps = opts.groundEps ?? 0.05;
  const contactEps = opts.contactEps ?? 0.08;
  const bridgeSnapEps = opts.bridgeSnapEps ?? 0.15;
  const defects = [];
  const valid = parts.filter(p => !p.empty && !p.hasNonFinite);
  const n = valid.length;
  if (n === 0) return defects;

  const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!boxesOverlapExpanded(valid[i].box, valid[j].box, contactEps)) continue;
      const d = minPartDistance(valid[i], valid[j], contactEps);
      if (d <= contactEps) {
        adj[i].push(j);
        adj[j].push(i);
      }
    }
  }

  const visited = new Uint8Array(n);
  const queue = [];
  for (let i = 0; i < n; i++) {
    const p = valid[i];
    if (p.grounded || p.role === 'ground' || p.minY <= p.groundY + groundEps) {
      visited[i] = 1;
      queue.push(i);
    }
  }
  for (let qi = 0; qi < queue.length; qi++) {
    const u = queue[qi];
    for (const v of adj[u]) {
      if (!visited[v]) {
        visited[v] = 1;
        queue.push(v);
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const p = valid[i];
    if (!visited[i]) {
      let nearest = Infinity;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = minPartDistance(p, valid[j], nearest);
        if (d < nearest) nearest = d;
      }
      const gap = Math.min(nearest, Math.max(0, p.minY - p.groundY));
      defects.push({
        code: 'FLOATING_OR_DISCONNECTED',
        severity: 'error',
        partId: p.id,
        fid: p.fid,
        role: p.role,
        pos: [p.cx, p.minY, p.cz],
        box: p.box.clone(),
        metric: { minY: +p.minY.toFixed(3), groundY: +p.groundY.toFixed(3), nearestGapM: +gap.toFixed(3) },
        message: `Part ${p.id} (${p.role}) is floating/disconnected (minY=${p.minY.toFixed(2)}m, nearest gap=${gap.toFixed(2)}m)`,
      });
    }

    if (p.role === 'bridge') {
      if (Array.isArray(p.endAnchors) && p.endAnchors.length === 2) {
        const hitHosts = [];
        for (let ei = 0; ei < 2; ei++) {
          const anchor = p.endAnchors[ei];
          let hostId = null;
          let bestD = Infinity;
          for (let j = 0; j < n; j++) {
            if (j === i || valid[j].role === 'bridge' || valid[j].role === 'ground') continue;
            const d = pointToPartDistance(anchor, valid[j]);
            if (d < bestD) { bestD = d; if (d <= bridgeSnapEps) hostId = valid[j].id; }
          }
          if (!hostId) {
            defects.push({
              code: 'DISCONNECTED_BRIDGE_END',
              severity: 'error',
              partId: p.id,
              fid: p.fid,
              role: p.role,
              pos: anchor.slice(),
              box: p.box.clone(),
              metric: { endIndex: ei, nearestHostDistM: +bestD.toFixed(3) },
              message: `Bridge ${p.id} end #${ei} at [${anchor.map(v => v.toFixed(2)).join(', ')}] is ${bestD.toFixed(2)}m away from any host structure`,
            });
          } else {
            hitHosts.push(hostId);
          }
        }
        if (hitHosts.length === 2 && hitHosts[0] === hitHosts[1]) {
          const span = Math.hypot(
            p.endAnchors[1][0] - p.endAnchors[0][0],
            p.endAnchors[1][1] - p.endAnchors[0][1],
            p.endAnchors[1][2] - p.endAnchors[0][2],
          );
          if (span < 1.0) {
            defects.push({
              code: 'DISCONNECTED_BRIDGE_END',
              severity: 'error',
              partId: p.id,
              fid: p.fid,
              role: p.role,
              pos: [p.cx, p.minY, p.cz],
              box: p.box.clone(),
              metric: { span: +span.toFixed(3) },
              message: `Bridge ${p.id} does not span two separated landing zones (span=${span.toFixed(2)}m)`,
            });
          }
        }
      } else {
        const hostNeighbors = adj[i].filter(j => valid[j].role !== 'bridge' && valid[j].role !== 'ground');
        if (hostNeighbors.length < 2) {
          defects.push({
            code: 'DISCONNECTED_BRIDGE_END',
            severity: 'error',
            partId: p.id,
            fid: p.fid,
            role: p.role,
            pos: [p.cx, p.minY, p.cz],
            box: p.box.clone(),
            metric: { connectedHosts: hostNeighbors.length },
            message: `Bridge ${p.id} touches only ${hostNeighbors.length} non-ground host structure(s) (requires >= 2)`,
          });
        }
      }
    }
  }
  return defects;
}

function _provenancePair(a, b = null) {
  const out = {
    surfaceId: a.surfaceId || a.id,
    domain: a.domain || 'building_shell',
    featureId: a.featureId || (a.fid >= 0 ? `fid_${a.fid}` : a.id),
    owner: a.owner || '',
    sourceFile: a.sourceFile || '',
    matKey: a.matKey || '',
  };
  if (b) {
    out.otherSurfaceId = b.surfaceId || b.id;
    out.otherDomain = b.domain || 'building_shell';
    out.otherFeatureId = b.featureId || (b.fid >= 0 ? `fid_${b.fid}` : b.id);
    out.otherOwner = b.owner || '';
    out.otherSourceFile = b.sourceFile || '';
    out.otherMatKey = b.matKey || '';
  }
  return out;
}

function _isExemptPair(a, b) {
  // Explicit LOD exclusivity: e.g. OVERVIEW_SKYLINE vs REAL_BLDG are never visible simultaneously.
  if (a.coplanarContract === COPLANAR_CONTRACTS.LOD_EXCLUSIVE || b.coplanarContract === COPLANAR_CONTRACTS.LOD_EXCLUSIVE) {
    return a.domain !== b.domain || a.coplanarContract !== b.coplanarContract;
  }
  // Explicit decal-on-host contract (must still pass material contract check: no slope-scaled factor!)
  if (a.coplanarContract === COPLANAR_CONTRACTS.DECAL_ON_HOST && (!a.hostSurfaceId || a.hostSurfaceId === b.surfaceId || a.hostSurfaceId === b.id)) {
    return true;
  }
  if (b.coplanarContract === COPLANAR_CONTRACTS.DECAL_ON_HOST && (!b.hostSurfaceId || b.hostSurfaceId === a.surfaceId || b.hostSurfaceId === a.id)) {
    return true;
  }
  // Transparent non-depth-writing overlay over opaque host
  if (a.coplanarContract === COPLANAR_CONTRACTS.TRANSPARENT_OVERLAY && a.transparent && !a.depthWrite && !b.transparent) return true;
  if (b.coplanarContract === COPLANAR_CONTRACTS.TRANSPARENT_OVERLAY && b.transparent && !b.depthWrite && !a.transparent) return true;
  return false;
}

/**
 * Detector 3: Spatial-Hashed, Zero-Sampling, Depth-Precision-Aware Coplanar & Near-Coplanar Auditor.
 * - Indexes 100% of triangles into quantized normal + plane buckets (eliminates the old 512-tri self-cap and O(N^2) part scan).
 * - Rejects blanket `allowCoplanar: true` without an explicit semantic `coplanarContract`.
 * - Flags `DUPLICATE_COPLANAR_FACE`, `COPLANAR_ZFIGHT`, `NEAR_COPLANAR_DEPTH_RISK` (depth-buffer / asymmetric rangka / polygonOffset),
 *   and `INSUFFICIENT_GLASS_RECESS` (`< 0.45 m` behind spandrel/facade).
 */
export function auditCoplanarZFight(parts, opts = {}) {
  const planeEps = opts.planeEps ?? 0.03;
  const minOverlapArea = opts.minOverlapArea ?? 0.04;
  const glassRecessMin = opts.glassRecessMin ?? 0.44;
  const depthAware = opts.depthAware ?? true;
  const maxViewDistM = opts.maxViewDistM ?? 650;
  const cellSize = opts.spatialCellSize ?? 12;
  const defects = [];
  const valid = parts.filter(p => !p.empty && !p.hasNonFinite);

  // 1) O(T) Spatial + Plane-Quantized intra-part duplicate coplanar detector (NO 512-tri cap!)
  const selfPlaneStep = Math.max(0.012, planeEps * 0.5);
  for (let i = 0; i < valid.length; i++) {
    const a = valid[i];
    if (a.tris.length < 2) continue;
    const buckets = new Map();
    let selfFlagged = false;
    for (let ti = 0; ti < a.tris.length && !selfFlagged; ti++) {
      const t1 = a.tris[ti];
      if (t1.area < minOverlapArea) continue;
      const qnx = Math.round(t1.n[0] * 16), qny = Math.round(t1.n[1] * 16), qnz = Math.round(t1.n[2] * 16);
      const qd = Math.round(t1.d / selfPlaneStep);
      const checkBkt = (db) => {
        const key = `${qnx},${qny},${qnz},${db}`;
        const arr = buckets.get(key);
        if (!arr) return false;
        for (let bi = 0; bi < arr.length; bi++) {
          const t2 = arr[bi];
          if (t1.maxX < t2.minX - selfPlaneStep || t1.minX > t2.maxX + selfPlaneStep ||
              t1.maxY < t2.minY - selfPlaneStep || t1.minY > t2.maxY + selfPlaneStep ||
              t1.maxZ < t2.minZ - selfPlaneStep || t1.minZ > t2.maxZ + selfPlaneStep) continue;
          const ndot = t1.n[0] * t2.n[0] + t1.n[1] * t2.n[1] + t1.n[2] * t2.n[2];
          if (ndot < 0.999) continue;
          const planeDiff = Math.abs(t1.d - t2.d);
          if (planeDiff >= planeEps * 0.5) continue;
          const inter = clipPoly2D(projectTri2D(t1, t1.n), projectTri2D(t2, t1.n));
          const interArea = inter.length >= 3 ? Math.abs(polyArea2D(inter)) : 0;
          if (interArea <= minOverlapArea) continue;
          defects.push({
            code: 'DUPLICATE_COPLANAR_FACE',
            severity: 'error',
            partId: a.id,
            fid: a.fid,
            role: a.role,
            ..._provenancePair(a),
            pos: [(t1.a[0] + t1.b[0] + t1.c[0]) / 3, (t1.a[1] + t1.b[1] + t1.c[1]) / 3, (t1.a[2] + t1.b[2] + t1.c[2]) / 3],
            box: a.box.clone(),
            metric: { planeDiffM: +planeDiff.toFixed(4), overlapAreaM2: +interArea.toFixed(3), triCount: a.triCount },
            message: `Part ${a.id} contains self-overlapping coplanar faces (delta=${planeDiff.toFixed(4)}m, area=${interArea.toFixed(2)}m^2)`,
          });
          return true;
        }
        return false;
      };
      if (checkBkt(qd) || checkBkt(qd - 1) || checkBkt(qd + 1)) {
        selfFlagged = true;
        break;
      }
      const key = `${qnx},${qny},${qnz},${qd}`;
      let arr = buckets.get(key);
      if (!arr) { arr = []; buckets.set(key, arr); }
      arr.push(t1);
    }
  }

  // 2) Spatial-hash broad-phase over part AABBs (replaces O(N^2) all-pairs loop; large parts >128m go to separate list to prevent cell explosion!)
  const partGrid = new Map();
  const largeParts = [];
  const maxExpand = Math.max(glassRecessMin + 0.04, planeEps + 0.14);
  for (let i = 0; i < valid.length; i++) {
    const b = valid[i].box;
    const gx0 = Math.floor((b.min.x - maxExpand) / cellSize);
    const gx1 = Math.floor((b.max.x + maxExpand) / cellSize);
    const gz0 = Math.floor((b.min.z - maxExpand) / cellSize);
    const gz1 = Math.floor((b.max.z + maxExpand) / cellSize);
    if ((gx1 - gx0 + 1) * (gz1 - gz0 + 1) > 64) {
      largeParts.push(i);
      continue;
    }
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = (gx << 16) ^ (gz & 0xffff);
        let arr = partGrid.get(k);
        if (!arr) { arr = []; partGrid.set(k, arr); }
        arr.push(i);
      }
    }
  }

  const testedPairs = new Set();
  const testPairIndices = (i, j) => {
    const pairKey = i < j ? (i * 1048576 + j) : (j * 1048576 + i);
    if (testedPairs.has(pairKey)) return;
    testedPairs.add(pairKey);

    const a = valid[i];
    const b = valid[j];
    if (_isExemptPair(a, b)) return;

    const checkRecess = (a.role === 'glass' && (b.role === 'spandrel' || b.role === 'facade')) ||
      (b.role === 'glass' && (a.role === 'spandrel' || a.role === 'facade'));
    const safeSepM = depthAware
      ? computeDepthSafeSeparationM({
          basePlaneEps: planeEps,
          maxViewDistM,
          polygonOffsetA: a.polygonOffset,
          polygonOffsetB: b.polygonOffset,
          rangkaBucketA: a.rangkaBucket,
          rangkaBucketB: b.rangkaBucket,
        })
      : planeEps;
    const expand = checkRecess ? Math.max(glassRecessMin + 0.02, safeSepM) : safeSepM;
    if (!boxesOverlapExpanded(a.box, b.box, expand)) return;

    let flaggedZ = false;
    let flaggedNear = false;
    let flaggedRecess = false;

    const useBIndex = b.tris.length >= 24;
    let bByNorm = null;
    if (useBIndex) {
      bByNorm = new Map();
      for (let tj = 0; tj < b.tris.length; tj++) {
        const t2 = b.tris[tj];
        const nk = `${Math.round(t2.n[0] * 8)},${Math.round(t2.n[1] * 8)},${Math.round(t2.n[2] * 8)}`;
        let arr = bByNorm.get(nk);
        if (!arr) { arr = []; bByNorm.set(nk, arr); }
        arr.push(t2);
      }
    }

    for (let ti = 0; ti < a.tris.length && (!flaggedZ || (checkRecess && !flaggedRecess)); ti++) {
      const t1 = a.tris[ti];
      if (t1.area < minOverlapArea && !checkRecess) continue;
      const candB = useBIndex
        ? bByNorm.get(`${Math.round(t1.n[0] * 8)},${Math.round(t1.n[1] * 8)},${Math.round(t1.n[2] * 8)}`)
        : b.tris;
      if (!candB) continue;

      for (let tj = 0; tj < candB.length; tj++) {
        const t2 = candB[tj];
        if (t1.maxX + expand < t2.minX || t1.minX - expand > t2.maxX ||
            t1.maxY + expand < t2.minY || t1.minY - expand > t2.maxY ||
            t1.maxZ + expand < t2.minZ || t1.minZ - expand > t2.maxZ) continue;
        const ndot = t1.n[0] * t2.n[0] + t1.n[1] * t2.n[1] + t1.n[2] * t2.n[2];
        if (ndot < 0.998) continue;

        const planeDiff = Math.abs(t1.d - t2.d);
        const isZ = !flaggedZ && planeDiff < planeEps;
        const isNearDepthRisk = !isZ && !flaggedZ && !flaggedNear && depthAware && safeSepM > planeEps + 1e-4 && planeDiff < safeSepM && (
          (a.rangkaBucket !== b.rangkaBucket && (a.rangkaBucket || b.rangkaBucket)) ||
          Math.abs(a.polygonOffset?.[0] ?? 0) > 0 ||
          Math.abs(b.polygonOffset?.[0] ?? 0) > 0
        );
        let isBadRecess = false;
        let signedRecess = 0;
        if (checkRecess && !flaggedRecess && Math.abs(t1.n[1]) < 0.3) {
          const glassTri = a.role === 'glass' ? t1 : t2;
          const wallTri = a.role === 'glass' ? t2 : t1;
          if (glassTri.area >= 0.45) {
            signedRecess = wallTri.d - glassTri.d;
            if (signedRecess >= -0.02 && signedRecess < glassRecessMin) isBadRecess = true;
          }
        }
        if (!isZ && !isNearDepthRisk && !isBadRecess) continue;

        const p1 = projectTri2D(t1, t1.n);
        const p2 = projectTri2D(t2, t1.n);
        const inter = clipPoly2D(p1, p2);
        const interArea = inter.length >= 3 ? Math.abs(polyArea2D(inter)) : 0;
        if (interArea <= minOverlapArea) continue;

        const mid = [
          (t1.a[0] + t1.b[0] + t1.c[0] + t2.a[0] + t2.b[0] + t2.c[0]) / 6,
          (t1.a[1] + t1.b[1] + t1.c[1] + t2.a[1] + t2.b[1] + t2.c[1]) / 6,
          (t1.a[2] + t1.b[2] + t1.c[2] + t2.a[2] + t2.b[2] + t2.c[2]) / 6,
        ];
        if (isZ) {
          flaggedZ = true;
          defects.push({
            code: 'COPLANAR_ZFIGHT',
            severity: 'error',
            partId: a.id,
            otherPartId: b.id,
            fid: a.fid,
            role: a.role,
            ..._provenancePair(a, b),
            pos: mid,
            box: a.box.clone().intersect(b.box.clone().expandByScalar(planeEps)),
            metric: {
              planeDiffM: +planeDiff.toFixed(4),
              safeSepM: +safeSepM.toFixed(4),
              overlapAreaM2: +interArea.toFixed(3),
              polygonOffsetA: a.polygonOffset,
              polygonOffsetB: b.polygonOffset,
              rangkaBucketA: a.rangkaBucket,
              rangkaBucketB: b.rangkaBucket,
            },
            message: `Coplanar z-fighting between ${a.id} (${a.matKey || a.role}) and ${b.id} (${b.matKey || b.role}) (delta=${planeDiff.toFixed(4)}m, area=${interArea.toFixed(2)}m^2)`,
          });
        } else if (isNearDepthRisk) {
          flaggedNear = true;
          defects.push({
            code: 'NEAR_COPLANAR_DEPTH_RISK',
            severity: 'error',
            partId: a.id,
            otherPartId: b.id,
            fid: a.fid,
            role: a.role,
            ..._provenancePair(a, b),
            pos: mid,
            box: a.box.clone().intersect(b.box.clone().expandByScalar(safeSepM)),
            metric: {
              planeDiffM: +planeDiff.toFixed(4),
              safeSepM: +safeSepM.toFixed(4),
              overlapAreaM2: +interArea.toFixed(3),
              polygonOffsetA: a.polygonOffset,
              polygonOffsetB: b.polygonOffset,
              rangkaBucketA: a.rangkaBucket,
              rangkaBucketB: b.rangkaBucket,
            },
            message: `Near-coplanar depth inversion risk between ${a.id} and ${b.id} (delta=${planeDiff.toFixed(4)}m < safeSep=${safeSepM.toFixed(4)}m; rangka=${a.rangkaBucket}/${b.rangkaBucket})`,
          });
        } else if (isBadRecess) {
          flaggedRecess = true;
          defects.push({
            code: 'INSUFFICIENT_GLASS_RECESS',
            severity: 'error',
            partId: a.role === 'glass' ? a.id : b.id,
            otherPartId: a.role === 'glass' ? b.id : a.id,
            fid: a.fid,
            role: 'glass',
            ..._provenancePair(a.role === 'glass' ? a : b, a.role === 'glass' ? b : a),
            pos: mid,
            box: (a.role === 'glass' ? a.box : b.box).clone(),
            metric: { recessM: +signedRecess.toFixed(3), minRequiredM: 0.45 },
            message: `Glass recess ${signedRecess.toFixed(2)}m < 0.45m behind spandrel/facade (w1PO depth-bias risk)`,
          });
        }
      }
    }
  };

  for (const cellParts of partGrid.values()) {
    if (cellParts.length < 2) continue;
    for (let ci = 0; ci < cellParts.length; ci++) {
      for (let cj = ci + 1; cj < cellParts.length; cj++) {
        testPairIndices(cellParts[ci], cellParts[cj]);
      }
    }
  }
  for (let li = 0; li < largeParts.length; li++) {
    const i = largeParts[li];
    for (let j = 0; j < valid.length; j++) {
      if (i === j) continue;
      testPairIndices(i, j);
    }
  }
  return defects;
}

/** Detector 6: Material & Semantic Contract Gate (bans slope-scaled polygonOffsetFactor, world depthTest:false, blanket allowCoplanar). */
export function auditMaterialContracts(parts) {
  const defects = [];
  for (const p of parts) {
    if (p.empty || p.hasNonFinite) continue;
    const pos = [p.cx, (p.minY + p.maxY) * 0.5, p.cz];
    if (p.allowCoplanar && !VALID_COPLANAR_CONTRACTS.has(p.coplanarContract)) {
      defects.push({
        code: 'UNCONTRACTED_COPLANAR_EXEMPTION',
        severity: 'error',
        partId: p.id,
        fid: p.fid,
        role: p.role,
        ..._provenancePair(p),
        pos,
        box: p.box.clone(),
        metric: { coplanarContract: p.coplanarContract },
        message: `Part ${p.id} sets blanket allowCoplanar=true without a valid semantic coplanarContract`,
      });
    }
    if (Array.isArray(p.polygonOffset) && Math.abs(p.polygonOffset[0] || 0) > 1e-4) {
      defects.push({
        code: 'BANNED_SLOPE_POLYGON_OFFSET',
        severity: 'error',
        partId: p.id,
        fid: p.fid,
        role: p.role,
        ..._provenancePair(p),
        pos,
        box: p.box.clone(),
        metric: { polygonOffsetFactor: p.polygonOffset[0], polygonOffsetUnits: p.polygonOffset[1] },
        message: `Part ${p.id} (${p.matKey}) uses banned slope-scaled polygonOffsetFactor=${p.polygonOffset[0]} (causes grazing-angle depth inversion)`,
      });
    }
    if (p.depthTest === false && p.role !== 'debug_overlay') {
      defects.push({
        code: 'BANNED_DEPTH_TEST_DISABLED',
        severity: 'error',
        partId: p.id,
        fid: p.fid,
        role: p.role,
        ..._provenancePair(p),
        pos,
        box: p.box.clone(),
        message: `Part ${p.id} (${p.matKey}) disables depthTest on world geometry`,
      });
    }
  }
  return defects;
}

/** Detector 4: Illegal Solid-Volume Overlaps (distinguishes legal <=0.30m structural embeds from deep clips). */
export function auditSolidOverlaps(parts, opts = {}) {
  const maxLegalEmbed = opts.maxLegalEmbed ?? 0.35;
  const minOverlapVol = opts.minOverlapVol ?? 0.15;
  const defects = [];
  const valid = parts.filter(p => !p.empty && !p.hasNonFinite && p.role !== 'ground' && !p.allowEmbed);

  for (let i = 0; i < valid.length; i++) {
    const a = valid[i];
    for (let j = i + 1; j < valid.length; j++) {
      const b = valid[j];
      if (!boxesOverlapExpanded(a.box, b.box, 0)) continue;
      const ib = a.box.clone().intersect(b.box);
      const sz = new THREE.Vector3();
      ib.getSize(sz);
      const minAxis = Math.min(sz.x, sz.y, sz.z);
      const vol = sz.x * sz.y * sz.z;
      if (minAxis <= maxLegalEmbed || vol <= minOverlapVol) continue;

      // Narrowphase 3x3x3 interior sampling against both meshes to avoid rotated-AABB false positives
      let insideBoth = 0;
      const aClosed = a.closed || a.signedVolume > 1e-4;
      const bClosed = b.closed || b.signedVolume > 1e-4;
      if (aClosed && bClosed) {
        for (let ix = 0; ix < 3; ix++) {
          const px = ib.min.x + sz.x * (ix + 0.5) / 3;
          for (let iy = 0; iy < 3; iy++) {
            const py = ib.min.y + sz.y * (iy + 0.5) / 3;
            for (let iz = 0; iz < 3; iz++) {
              const pz = ib.min.z + sz.z * (iz + 0.5) / 3;
              if (pointInClosedPart(px, py, pz, a) && pointInClosedPart(px, py, pz, b)) insideBoth++;
            }
          }
        }
        if (insideBoth === 0) continue;
      }

      const center = new THREE.Vector3();
      ib.getCenter(center);
      defects.push({
        code: 'ILLEGAL_OVERLAP',
        severity: 'error',
        partId: a.id,
        otherPartId: b.id,
        fid: a.fid,
        role: a.role,
        pos: [center.x, center.y, center.z],
        box: ib,
        metric: { minAxisM: +minAxis.toFixed(3), estVolumeM3: +vol.toFixed(3), insideSamples: insideBoth },
        message: `Illegal solid overlap between ${a.id} and ${b.id} (minDepth=${minAxis.toFixed(2)}m, vol=${vol.toFixed(2)}m^3)`,
      });
    }
  }
  return defects;
}

/** Detector 5: Ground Contact & Sterile/Exclusion Zone Violations. */
export function auditGroundAndExclusions(parts, exclusions = [], opts = {}) {
  const maxFloat = opts.maxBaseFloat ?? 0.03;
  const maxSink = opts.maxBaseSink ?? 0.60;
  const defects = [];

  for (const p of parts) {
    if (p.empty || p.hasNonFinite) continue;
    if (p.expectGrounded) {
      const dy = p.minY - p.groundY;
      if (dy > maxFloat) {
        defects.push({
          code: 'FLOATING_BASE',
          severity: 'error',
          partId: p.id,
          fid: p.fid,
          role: p.role,
          pos: [p.cx, p.minY, p.cz],
          box: p.box.clone(),
          metric: { gapAboveGroundM: +dy.toFixed(3) },
          message: `Grounded part ${p.id} floats ${dy.toFixed(2)}m above groundY=${p.groundY.toFixed(2)}m`,
        });
      } else if (dy < -maxSink) {
        defects.push({
          code: 'EXCESSIVE_SINK',
          severity: 'error',
          partId: p.id,
          fid: p.fid,
          role: p.role,
          pos: [p.cx, p.minY, p.cz],
          box: p.box.clone(),
          metric: { sinkDepthM: +(-dy).toFixed(3) },
          message: `Grounded part ${p.id} sinks ${(-dy).toFixed(2)}m below groundY=${p.groundY.toFixed(2)}m`,
        });
      }
    }

    if (p.checkExclusions && exclusions.length) {
      for (let i = 0; i < exclusions.length; i++) {
        const ex = exclusions[i];
        const yMin = ex.minY ?? -1.0;
        const yMax = ex.maxY ?? 8.0;
        if (p.maxY <= yMin || p.minY >= yMax) continue;
        if (p.box.max.x > ex.x0 && p.box.min.x < ex.x1 && p.box.max.z > ex.z0 && p.box.min.z < ex.z1) {
          defects.push({
            code: 'EXCLUSION_VIOLATION',
            severity: 'error',
            partId: p.id,
            fid: p.fid,
            role: p.role,
            pos: [p.cx, p.minY, p.cz],
            box: p.box.clone(),
            metric: { exclusionTag: ex.tag || 'sterile' },
            message: `Part ${p.id} intrudes into exclusion zone '${ex.tag || 'sterile'}'`,
          });
          break;
        }
      }
    }
  }
  return defects;
}

/** Run all pre-merge & integrity detectors over a session (optionally restricted to an XZ filter box `{ x0, x1, z0, z1 }`). */
export function runGeoAudit(session, opts = {}) {
  let parts = session.parts;
  if (opts.bounds) {
    const { x0, x1, z0, z1 } = opts.bounds;
    parts = parts.filter(p => !p.box.isEmpty() && p.box.max.x >= x0 && p.box.min.x <= x1 && p.box.max.z >= z0 && p.box.min.z <= z1);
  }
  const defects = [
    ...auditGeometryTopology(parts),
    ...auditConnectivity(parts, opts),
    ...auditCoplanarZFight(parts, opts),
    ...auditSolidOverlaps(parts, opts),
    ...auditGroundAndExclusions(parts, opts.exclusions ?? session.exclusions, opts),
    ...auditMaterialContracts(parts),
  ];
  const byCode = {};
  for (const d of defects) byCode[d.code] = (byCode[d.code] || 0) + 1;
  return {
    ok: defects.length === 0,
    partCount: parts.length,
    defectCount: defects.length,
    byCode,
    defects,
  };
}

/**
 * Universal Cross-System Scene Geometry Auditor (on-demand / offline / inspector ONLY — NEVER per-frame!).
 * Scans live Three.js meshes inside `bounds` (covering roads, sidewalks, terrain, plazas, procedural buildings,
 * LMK, LMK_DETAIL, decals, bridges, vegetation planters, and regional seams) to catch cross-system
 * coplanar/near-coplanar z-fighting and banned material hacks (`polygonOffsetFactor !== 0`, `depthTest: false`).
 *
 * Note: skips meshes whose CPU vertex array was dropped after GPU upload unless `geo.attributes.position.array`
 * is present (pre-merge `session` or offline Node build has 100% CPU vertex coverage).
 */
export function auditSceneGeometry(scene, opts = {}) {
  if (!scene) return { ok: true, meshCount: 0, triCount: 0, defectCount: 0, byCode: {}, defects: [] };
  const bounds = opts.bounds || null;
  const planeEps = opts.planeEps ?? 0.03;
  const minOverlapArea = opts.minOverlapArea ?? 0.05;
  const defects = [];
  const sceneParts = [];
  let meshCount = 0;
  let totalTris = 0;

  const boxTmp = new THREE.Box3();
  const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

  scene.traverse(obj => {
    if (!obj || !obj.isMesh || !obj.visible || !obj.geometry) return;
    if (obj.name === 'ArchGeoAuditOverlay' || obj.userData?.isTreeLOD || obj.userData?.isShrub) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;
    const geo = obj.geometry;
    const posAttr = geo.attributes?.position;
    if (geo.boundingBox) {
      boxTmp.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
    } else if (posAttr?.array) {
      geo.computeBoundingBox();
      if (!geo.boundingBox) return;
      boxTmp.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
    } else if (geo.boundingSphere) {
      geo.boundingSphere.getBoundingBox(boxTmp);
      boxTmp.applyMatrix4(obj.matrixWorld);
    } else {
      return;
    }
    if (bounds) {
      if (boxTmp.max.x < bounds.x0 || boxTmp.min.x > bounds.x1 || boxTmp.max.z < bounds.z0 || boxTmp.min.z > bounds.z1) return;
      if (Number.isFinite(bounds.y0) && boxTmp.max.y < bounds.y0) return;
      if (Number.isFinite(bounds.y1) && boxTmp.min.y > bounds.y1) return;
    }
    meshCount++;
    const matKey = mat.userData?.origKey || mat.userData?.patchKey || mat.name || mat.type || 'mat';
    const po = mat.polygonOffset ? [mat.polygonOffsetFactor ?? 0, mat.polygonOffsetUnits ?? 0] : null;
    const rkBucket = geo.attributes?.aRkFade ? 'rangka' : 'macro';
    const owner = obj.userData?.owner || obj.name || matKey;
    const sourceFile = obj.userData?.sourceFile || '';

    if (po && Math.abs(po[0]) > 1e-4) {
      defects.push({
        code: 'BANNED_SLOPE_POLYGON_OFFSET',
        severity: 'error',
        partId: obj.name || `mesh_${obj.id}`,
        fid: -1,
        role: 'scene_mesh',
        surfaceId: `${matKey}@${owner}`,
        domain: inferDomainFromMeta({ matKey }),
        owner,
        sourceFile,
        matKey,
        pos: [(boxTmp.min.x + boxTmp.max.x) * 0.5, (boxTmp.min.y + boxTmp.max.y) * 0.5, (boxTmp.min.z + boxTmp.max.z) * 0.5],
        box: boxTmp.clone(),
        metric: { polygonOffsetFactor: po[0], polygonOffsetUnits: po[1] },
        message: `Live mesh ${obj.name || matKey} uses banned slope-scaled polygonOffsetFactor=${po[0]}`,
      });
    }
    if (mat.depthTest === false && !mat.transparent) {
      defects.push({
        code: 'BANNED_DEPTH_TEST_DISABLED',
        severity: 'error',
        partId: obj.name || `mesh_${obj.id}`,
        fid: -1,
        role: 'scene_mesh',
        surfaceId: `${matKey}@${owner}`,
        domain: inferDomainFromMeta({ matKey }),
        owner,
        sourceFile,
        matKey,
        pos: [(boxTmp.min.x + boxTmp.max.x) * 0.5, (boxTmp.min.y + boxTmp.max.y) * 0.5, (boxTmp.min.z + boxTmp.max.z) * 0.5],
        box: boxTmp.clone(),
        message: `Live opaque mesh ${obj.name || matKey} disables depthTest`,
      });
    }

    if (!posAttr || !posAttr.array || posAttr.count < 3) return;
    const idx = geo.index;
    if (idx && !idx.array) return;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posAttr.count / 3);
    const tris = [];
    const mw = obj.matrixWorld;
    const isIdentity = mw.elements[0] === 1 && mw.elements[5] === 1 && mw.elements[10] === 1 &&
      mw.elements[12] === 0 && mw.elements[13] === 0 && mw.elements[14] === 0;
    const partBox = new THREE.Box3();
    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      v0.fromBufferAttribute(posAttr, i0);
      v1.fromBufferAttribute(posAttr, i1);
      v2.fromBufferAttribute(posAttr, i2);
      if (!isIdentity) { v0.applyMatrix4(mw); v1.applyMatrix4(mw); v2.applyMatrix4(mw); }
      const minX = Math.min(v0.x, v1.x, v2.x), maxX = Math.max(v0.x, v1.x, v2.x);
      const minY = Math.min(v0.y, v1.y, v2.y), maxY = Math.max(v0.y, v1.y, v2.y);
      const minZ = Math.min(v0.z, v1.z, v2.z), maxZ = Math.max(v0.z, v1.z, v2.z);
      if (bounds) {
        if (maxX < bounds.x0 || minX > bounds.x1 || maxZ < bounds.z0 || minZ > bounds.z1) continue;
        if (Number.isFinite(bounds.y0) && maxY < bounds.y0) continue;
        if (Number.isFinite(bounds.y1) && minY > bounds.y1) continue;
      }
      _e1.subVectors(v1, v0);
      _e2.subVectors(v2, v0);
      _cr.crossVectors(_e1, _e2);
      const area2 = _cr.length();
      if (area2 * 0.5 < 1e-6) continue;
      const nx = _cr.x / area2, ny = _cr.y / area2, nz = _cr.z / area2;
      const d = nx * v0.x + ny * v0.y + nz * v0.z;
      partBox.expandByPoint(v0); partBox.expandByPoint(v1); partBox.expandByPoint(v2);
      tris.push({ a: [v0.x, v0.y, v0.z], b: [v1.x, v1.y, v1.z], c: [v2.x, v2.y, v2.z], n: [nx, ny, nz], d, area: area2 * 0.5, minX, maxX, minY, maxY, minZ, maxZ });
    }
    if (tris.length > 0) {
      totalTris += tris.length;
      sceneParts.push({
        id: obj.name || `scene_${matKey}_${obj.id}`,
        surfaceId: makeCanonicalSurfaceId({ domain: inferDomainFromMeta({ matKey }), featureId: obj.name || `mesh_${obj.id}`, role: matKey, owner }),
        domain: inferDomainFromMeta({ matKey }),
        featureId: obj.name || `mesh_${obj.id}`,
        fid: -1,
        role: inferDomainFromMeta({ matKey }),
        matKey,
        owner,
        sourceFile,
        polygonOffset: po,
        renderOrder: obj.renderOrder || 0,
        rangkaBucket: rkBucket,
        transparent: !!mat.transparent,
        depthWrite: mat.depthWrite !== false,
        depthTest: mat.depthTest !== false,
        coplanarContract: (mat.transparent && mat.depthWrite === false) ? COPLANAR_CONTRACTS.TRANSPARENT_OVERLAY : null,
        hostSurfaceId: null,
        empty: false,
        hasNonFinite: false,
        triCount: tris.length,
        tris,
        box: partBox,
        cx: (partBox.min.x + partBox.max.x) * 0.5,
        cz: (partBox.min.z + partBox.max.z) * 0.5,
        minY: partBox.min.y,
        maxY: partBox.max.y,
      });
    }
  });

  if (sceneParts.length > 0) {
    defects.push(...auditCoplanarZFight(sceneParts, { planeEps, minOverlapArea, depthAware: true, maxViewDistM: opts.maxViewDistM ?? 650 }));
  }
  const byCode = {};
  for (const d of defects) byCode[d.code] = (byCode[d.code] || 0) + 1;
  return {
    ok: defects.length === 0,
    meshCount,
    triCount: totalTris,
    defectCount: defects.length,
    byCode,
    defects,
  };
}

/**
 * Post-merge / post-quantization / post-spatial-split geometry validator.
 * Verifies that optimization passes (mergeGeometries, quantizeMobileGeometry, splitGeometryByGrid)
 * introduce ZERO NaN/Infinity vertices, ZERO triangle loss, and ZERO unexpected degenerate collapse.
 */
export function auditPostMergeGeometry(geo, opts = {}) {
  const expectedTris = opts.expectedTris ?? null;
  const maxDegenerateRatio = opts.maxDegenerateRatio ?? 0.005;
  const m = extractPartMetrics(geo, { maxTris: 0 });
  const defects = [];
  if (m.hasNonFinite) {
    defects.push({ code: 'POST_MERGE_NON_FINITE', severity: 'error', message: 'Post-merge geometry contains NaN/Infinity vertices or normals' });
  }
  if (m.empty && (expectedTris === null || expectedTris > 0)) {
    defects.push({ code: 'POST_MERGE_EMPTY', severity: 'error', message: 'Post-merge geometry has 0 triangles' });
  }
  if (expectedTris !== null && m.triCount !== expectedTris) {
    defects.push({
      code: 'POST_MERGE_TRI_MISMATCH',
      severity: 'error',
      metric: { expectedTris, actualTris: m.triCount },
      message: `Post-merge triangle count ${m.triCount} !== expected ${expectedTris}`,
    });
  }
  if (m.triCount > 0 && m.degenerateCount / m.triCount > maxDegenerateRatio) {
    defects.push({
      code: 'POST_MERGE_DEGENERATE_COLLAPSE',
      severity: 'error',
      metric: { degenerateCount: m.degenerateCount, triCount: m.triCount },
      message: `Post-merge optimization collapsed ${m.degenerateCount}/${m.triCount} triangles to zero area`,
    });
  }
  return { ok: defects.length === 0, triCount: m.triCount, degenerateCount: m.degenerateCount, defects };
}
