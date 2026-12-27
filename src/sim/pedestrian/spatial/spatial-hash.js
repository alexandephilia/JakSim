/**
 * Global-Coordinate Dual-Scale Pedestrian Spatial Hash.
 *
 * Maintains:
 *   - Coarse `64 m` tile buckets (`PED_TILES` Map compatible with external consumers)
 *   - Fine `4 m` local occupancy buckets for O(1) human-human personal space & collision queries
 *     (zero O(N^2) scans even when scaling to 1,000+ humans across Jakarta!).
 */
import { ST_INDOOR, ST_IN_VEHICLE } from '../contracts/states.js';

const COARSE_SZ = 64;
const INV_COARSE = 1 / COARSE_SZ;
const FINE_SZ = 4;
const INV_FINE = 1 / FINE_SZ;

const _key = (gx, gz) => ((gx + 4096) << 13) | ((gz + 4096) & 0x1fff);

export function createPedestrianSpatialHash() {
  const PED_TILES = new Map();
  const fineBuckets = new Map();

  function rebuild(humans) {
    for (const arr of PED_TILES.values()) arr.length = 0;
    for (const arr of fineBuckets.values()) arr.length = 0;

    for (let i = 0; i < humans.length; i++) {
      const h = humans[i];
      if (!h || !h.active || h._absorbedByVoid || h._inVoidPull || h._disintegrated || h._physActive) continue;
      if (h.st === ST_INDOOR || h.st === ST_IN_VEHICLE) continue;

      const cgx = Math.floor(h.x * INV_COARSE);
      const cgz = Math.floor(h.z * INV_COARSE);
      h._tileGx = cgx;
      h._tileGz = cgz;
      const ck = _key(cgx, cgz);
      let cArr = PED_TILES.get(ck);
      if (!cArr) { cArr = []; PED_TILES.set(ck, cArr); }
      cArr.push(h);

      const fgx = Math.floor(h.x * INV_FINE);
      const fgz = Math.floor(h.z * INV_FINE);
      h._fineGx = fgx;
      h._fineGz = fgz;
      const fk = _key(fgx, fgz);
      let fArr = fineBuckets.get(fk);
      if (!fArr) { fArr = []; fineBuckets.set(fk, fArr); }
      fArr.push(h);
    }
  }

  /** O(1) neighbor iterator within `radiusM` around `(x, z)` (zero allocation). */
  function forEachNeighbor(x, z, radiusM, fn) {
    const fgx = Math.floor(x * INV_FINE);
    const fgz = Math.floor(z * INV_FINE);
    const span = Math.max(1, Math.ceil(radiusM * INV_FINE));
    const r2 = radiusM * radiusM;
    for (let ox = -span; ox <= span; ox++) {
      for (let oz = -span; oz <= span; oz++) {
        const arr = fineBuckets.get(_key(fgx + ox, fgz + oz));
        if (!arr || !arr.length) continue;
        for (let k = 0; k < arr.length; k++) {
          const q = arr[k];
          const dx = q.x - x, dz = q.z - z;
          if (dx * dx + dz * dz <= r2) fn(q, dx, dz);
        }
      }
    }
  }

  /** Check whether a candidate `(nx, nz, ny)` penetrates any other outdoor human (`minSepM`). */
  function hasBodyCollision(self, nx, nz, ny, minSepM) {
    const fgx = Math.floor(nx * INV_FINE);
    const fgz = Math.floor(nz * INV_FINE);
    const r2 = minSepM * minSepM;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -1; oz <= 1; oz++) {
        const arr = fineBuckets.get(_key(fgx + ox, fgz + oz));
        if (!arr || !arr.length) continue;
        for (let k = 0; k < arr.length; k++) {
          const q = arr[k];
          if (q === self || q.st === ST_INDOOR || q.st === ST_IN_VEHICLE || q._physActive || q._inVoidPull || q._disintegrated) continue;
          if (Math.abs((q.y || 0) - ny) > 1.2) continue;
          const dx = nx - q.x, dz = nz - q.z;
          const d2New = dx * dx + dz * dz;
          if (d2New < r2) {
            // Allow stepping ONLY if it strictly increases separation from an already-close neighbor
            const odx = self.x - q.x, odz = self.z - q.z;
            const d2Old = odx * odx + odz * odz;
            if (self.st === ST_INDOOR || self.st === ST_IN_VEHICLE || Math.abs((self.y ?? ny) - q.y) > 1.2 ||
                d2New <= d2Old + 1e-4) return q;
          }
        }
      }
    }
    return null;
  }

  /** Insert a single newly-egressed agent immediately so same-tick peer exits never collide! */
  function insertSingle(h) {
    if (!h || !h.active || h.st === ST_INDOOR || h.st === ST_IN_VEHICLE) return;
    const fgx = Math.floor(h.x * INV_FINE);
    const fgz = Math.floor(h.z * INV_FINE);
    h._fineGx = fgx;
    h._fineGz = fgz;
    const fk = _key(fgx, fgz);
    let fArr = fineBuckets.get(fk);
    if (!fArr) { fArr = []; fineBuckets.set(fk, fArr); }
    fArr.push(h);
  }

  return {
    PED_TILES,
    rebuild,
    insertSingle,
    forEachNeighbor,
    hasBodyCollision,
  };
}
