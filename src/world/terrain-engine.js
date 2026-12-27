import {gardenProfile} from './garden-profile.js';
/**
 * JakSim Unified Architectural Diorama Terrain & Carved Hydrology Engine (`src/world/terrain-engine.js`).
 *
 * Single source of truth shared across offline compilers (`scripts/world-compiler/city-bakes.mjs`),
 * runtime ground/roads/trees/boats/picking (`src/world/ground.js`, `roads.js`, `camera-picking-hud.js`),
 * and automated datum/hydrology tests (`tests/terrain-hydro.test.mjs`).
 *
 * Modes (`?terrain=diorama|dem|flat`, default `diorama`):
 *   - `diorama`: Elevated architectural diorama realism. Real Copernicus bare-earth Jakarta DEM
 *     drives regional soil/slope biome physics and contoured park/embankment relief, while all
 *     open rivers, canals, waduk, and park ponds are physically carved BELOW street grade with
 *     3D concrete turap retaining walls and zero floating buildings/landmarks.
 *   - `dem`: Full macro Copernicus bare-earth elevation relative to Monas datum + carved hydrology.
 *   - `flat`: Legacy flat `y = 0` baseline for A/B comparison.
 */

export const TERRAIN_CONSTANTS = Object.freeze({
  RIVER_BED_Y: -1.75,
  RIVER_WATER_Y: -1.07,
  RIVER_DISK_Y: -1.088,
  RIVER_POLY_WATER_Y: -1.04,
  LAKE_BED_Y: -1.35,
  LAKE_WATER_Y: -0.82,
  POND_BED_Y: -1.02,
  POND_WATER_Y: -0.58,
  FOUNTAIN_WATER_Y: 0.18,
  TURAP_BASE_Y: -1.65,
  TURAP_TOP_Y: 0.44,
  RIVER_BOAT_Y: -1.055,
  RIVER_WAKE_Y: -1.025,
  TRASH_BOOM_Y: -1.03,
  RIVER_CARVE_MAX_M: 1.75,
});

export const RELIEF_FADE_M = 22;

// Even-odd rings leave courtyards open. Measure in source coordinates so
// the index can reference existing rings without cloning the whole city.
export function footprintDistance(x,z,rings,q) {
  x/=q;z/=q;
  let inside=false, best=Infinity;
  for(const ring of rings) {
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2) {
      const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1];
      const dx=bx-ax,dz=bz-az,px=x-ax,pz=z-az;
      if((az>z)!==(bz>z) && px<dx*pz/dz) inside=!inside;
      const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz || 1)));
      best=Math.min(best,(px-t*dx)**2+(pz-t*dz)**2);
    }
  }
  return inside?0:Math.sqrt(best)*q;
}
// Authored Habitat Park hardscape ends inside the Lot 6 service ring. A
// level datum keeps the recessed viewing apron and pond above macro relief.
export const HABITAT_LOT6_DATUM = Object.freeze([-2027, 4683, -1892, 4739]);
// The vegetation mask and authored paving use the identical polygon.
export const HABITAT_PAVED_RING = Object.freeze([[-2017,4702],[-1991.4,4702],[-1991.4,4684],[-1984.6,4684],[-1984.6,4702],
      [-1961.25,4702],[-1961.25,4700.4],[-1956.75,4700.4],[-1956.75,4702],
      [-1935.2,4702],[-1935.2,4685.5],[-1928.8,4685.5],[-1928.8,4702],[-1903,4702],[-1903,4711],
      [-1928.8,4711],[-1928.8,4713],[-1932,4713],[-1932,4733],[-1988,4733],[-1988,4731],
      [-1991.4,4731],[-1991.4,4711],[-2017,4711]].map(p => Object.freeze(p)));

const s01 = (e0, e1, v) => {
  const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Bilinear sampler on a packed Uint8 RGBA buffer (returns 0..1). */
function sampleRgbaChan(data, w, h, u, v, ch) {
  const cu = Math.max(0, Math.min(w - 1, u));
  const cv = Math.max(0, Math.min(h - 1, v));
  const i0 = Math.floor(cu), j0 = Math.floor(cv);
  const fx = cu - i0, fz = cv - j0;
  const i1 = Math.min(w - 1, i0 + 1), j1 = Math.min(h - 1, j0 + 1);
  const k00 = (j0 * w + i0) * 4 + ch;
  const k10 = (j0 * w + i1) * 4 + ch;
  const k01 = (j1 * w + i0) * 4 + ch;
  const k11 = (j1 * w + i1) * 4 + ch;
  const a = data[k00] * (1 - fx) + data[k10] * fx;
  const b = data[k01] * (1 - fx) + data[k11] * fx;
  return (a * (1 - fz) + b * fz) / 255;
}

/** Bilinear sampler on a single-channel Uint8 buffer (returns 0..1). */
function sampleR8(data, w, h, u, v) {
  const cu = Math.max(0, Math.min(w - 1, u));
  const cv = Math.max(0, Math.min(h - 1, v));
  const i0 = Math.floor(cu), j0 = Math.floor(cv);
  const fx = cu - i0, fz = cv - j0;
  const i1 = Math.min(w - 1, i0 + 1), j1 = Math.min(h - 1, j0 + 1);
  const a = data[j0 * w + i0] * (1 - fx) + data[j0 * w + i1] * fx;
  const b = data[j1 * w + i0] * (1 - fx) + data[j1 * w + i1] * fx;
  return (a * (1 - fz) + b * fz) / 255;
}

/**
 * Create a unified terrain & hydrology evaluator.
 * @param {object} opts
 * @param {[number,number,number,number]} opts.slab [SX0, SZ0, SX1, SZ1]
 * @param {{ w: number, h: number, minASL: number, maxASL: number, monasASL: number, elevDm: number[] } | null} [opts.demJson]
 * @param {{ w: number, h: number, data: Uint8Array } | null} [opts.terrainTex] Baked RGBA8 (`R=demNorm, G=slope, B=carveNorm, A=valleyMask`)
 * @param {{ w: number, h: number, data: Uint8Array } | null} [opts.envSdf] Baked RGBA8 (`R=distRoad, G=signedGreen, B=distWater, A=urbanBiome`)
 * @param {Map<string, Array<[number,number,number,number]>> | null} [opts.bGrid] Spatial hash of building footprint boxes (`cell=32m`)
 * @param {Array<[number,number,number,number]>} [opts.flatBoxes]
 * @param {'diorama'|'dem'|'flat'} [opts.mode='diorama']
 * @param {number} [opts.demScale=0.35] Scale factor applied in `dem` mode
 */
export function createTerrainEngine(opts = {}) {
  const slab = opts.slab || [-4450, -1985, 1185, 7150];
  const [SX0, SZ0, SX1, SZ1] = slab;
  const SW = SX1 - SX0;
  const SD = SZ1 - SZ0;
  const mode = opts.mode || 'diorama';
  const demScale = Number.isFinite(opts.demScale) ? opts.demScale : 0.35;
  const demJson = opts.demJson || null;
  const terrainTex = opts.terrainTex || null;
  const carveMap = opts.carveMap || null;
  const riverGrid = opts.riverGrid || null;
  const riverCell = opts.riverCell || 48;
  const envSdf = opts.envSdf || null;
  const bGrid = opts.bGrid || null;
  const bCell = opts.bCell || 32;
  const flatBoxes = opts.flatBoxes || [];

  const minASL = demJson?.minASL ?? 3.0;
  const maxASL = demJson?.maxASL ?? 32.0;
  const monasASL = demJson?.monasASL ?? 6.5;
  const spanASL = Math.max(1.0, maxASL - minASL);

  /** 0 on a flattened box, rising to 1 at RELIEF_FADE_M outside it, so relief never ends in a step. */
  function reliefFade(x, z) {
    let d = RELIEF_FADE_M;
    const near = bGrid?.get(Math.floor(x / bCell) + ',' + Math.floor(z / bCell));
    for (const list of [flatBoxes, near]) {
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const b = list[i], dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]);
        if (dx >= d || dz >= d) continue;
        d = Math.min(d,b.rings?footprintDistance(x,z,b.rings,b.q)-b.margin:Math.hypot(dx,dz));
        if (d <= 0) return 0;
      }
    }
    return s01(0, RELIEF_FADE_M, d);
  }

  /** Real-world Copernicus bare-earth elevation in meters above sea level (ASL). */
  function getDemASL(x, z) {
    if (terrainTex?.data && terrainTex.w > 0 && terrainTex.h > 0) {
      const u = ((x - SX0) / SW) * (terrainTex.w - 1);
      const v = ((z - SZ0) / SD) * (terrainTex.h - 1);
      const norm = sampleRgbaChan(terrainTex.data, terrainTex.w, terrainTex.h, u, v, 0);
      return minASL + norm * spanASL;
    }
    if (demJson?.elevDm && demJson.w > 1 && demJson.h > 1) {
      const gw = demJson.w, gh = demJson.h, arr = demJson.elevDm;
      const u = Math.max(0, Math.min(gw - 1, ((x - SX0) / SW) * (gw - 1)));
      const v = Math.max(0, Math.min(gh - 1, ((z - SZ0) / SD) * (gh - 1)));
      const i0 = Math.floor(u), j0 = Math.floor(v), fx = u - i0, fz = v - j0;
      const i1 = Math.min(gw - 1, i0 + 1), j1 = Math.min(gh - 1, j0 + 1);
      const a = arr[j0 * gw + i0] * (1 - fx) + arr[j0 * gw + i1] * fx;
      const b = arr[j1 * gw + i0] * (1 - fx) + arr[j1 * gw + i1] * fx;
      return (a * (1 - fz) + b * fz) * 0.1;
    }
    // Smooth analytical fallback matching Jakarta N->S coastal plain to southern fan (+5m..+29m)
    const tz = Math.max(0, Math.min(1, (z - SZ0) / SD));
    return 5.0 + tz * tz * 24.0;
  }

  /** Topographic slope magnitude `|grad(DEM)|` in m/m. */
  function getDemSlope(x, z) {
    if (terrainTex?.data && terrainTex.w > 0 && terrainTex.h > 0) {
      const u = ((x - SX0) / SW) * (terrainTex.w - 1);
      const v = ((z - SZ0) / SD) * (terrainTex.h - 1);
      return sampleRgbaChan(terrainTex.data, terrainTex.w, terrainTex.h, u, v, 1) * 0.12;
    }
    const h = 40;
    const gx = (getDemASL(x + h, z) - getDemASL(x - h, z)) / (2 * h);
    const gz = (getDemASL(x, z + h) - getDemASL(x, z - h)) / (2 * h);
    return Math.hypot(gx, gz);
  }

  /** Exact open-river segment carve (`[-RIVER_CARVE_MAX_M .. 0]`) so diagonal canals never poke terrain through water. */
  function getExactRiverCarve(x, z, waterOnly = false) {
    if (!riverGrid) return 0;
    const gx = Math.floor(x / riverCell), gz = Math.floor(z / riverCell);
    const arr = riverGrid.get(gx + ',' + gz);
    if (!arr) return 0;
    let bestC = 0;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i]; // [ax, az, bx, bz, hw]
      const ax = s[0], az = s[1], bx = s[2], bz = s[3], hw = s[4];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / l2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (waterOnly) {
        if (d <= hw) return -TERRAIN_CONSTANTS.RIVER_CARVE_MAX_M;
        continue;
      }
      const innerR = hw + 0.90;
      if (d <= innerR) return -TERRAIN_CONSTANTS.RIVER_CARVE_MAX_M;
      const outerR = hw + 3.60;
      if (d < outerR) {
        const k = 1 - s01(innerR, outerR, d);
        const cv = -k * TERRAIN_CONSTANTS.RIVER_CARVE_MAX_M;
        if (cv < bestC) bestC = cv;
      }
    }
    return bestC;
  }

  /** Fast spatial check whether an AABB overlaps any open river segment. */
  function hasRiverInBox(x0, z0, x1, z1) {
    if (!riverGrid) return false;
    const gx0 = Math.floor(x0 / riverCell), gx1 = Math.floor(x1 / riverCell);
    const gz0 = Math.floor(z0 / riverCell), gz1 = Math.floor(z1 / riverCell);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        if (riverGrid.has(gx + ',' + gz)) return true;
      }
    }
    return false;
  }

  /** Carved hydro-channel depression in meters (`[-RIVER_CARVE_MAX_M .. 0]`). */
  function getHydroCarve(x, z) {
    if (mode === 'flat') return 0;
    let texCarve = 0;
    if (carveMap?.data && carveMap.w > 0 && carveMap.h > 0) {
      const u = ((x - SX0) / SW) * (carveMap.w - 1);
      const v = ((z - SZ0) / SD) * (carveMap.h - 1);
      const cNorm = sampleR8(carveMap.data, carveMap.w, carveMap.h, u, v);
      if (cNorm > 0.002) texCarve = -cNorm * TERRAIN_CONSTANTS.RIVER_CARVE_MAX_M;
    } else if (terrainTex?.data && terrainTex.w > 0 && terrainTex.h > 0) {
      const u = ((x - SX0) / SW) * (terrainTex.w - 1);
      const v = ((z - SZ0) / SD) * (terrainTex.h - 1);
      const cNorm = sampleRgbaChan(terrainTex.data, terrainTex.w, terrainTex.h, u, v, 2);
      if (cNorm > 0.002) texCarve = -cNorm * TERRAIN_CONSTANTS.RIVER_CARVE_MAX_M;
    }
    const segCarve = getExactRiverCarve(x, z);
    return segCarve < texCarve ? segCarve : texCarve;
  }

  /** Local park / embankment contoured relief grounded in real DEM local variation (zero inside buildings/roads). */
  function getParkRelief(x, z) {
    if (mode === 'flat' || !envSdf?.data) return 0;
    const u = ((x - SX0) / SW) * (envSdf.w - 1);
    const v = ((z - SZ0) / SD) * (envSdf.h - 1);
    if (u < 0 || u > envSdf.w - 1 || v < 0 || v > envSdf.h - 1) return 0;

    const dRoad = sampleRgbaChan(envSdf.data, envSdf.w, envSdf.h, u, v, 0) * 32.0;
    if (dRoad <= 3.0) return 0;
    const sGreen = (sampleRgbaChan(envSdf.data, envSdf.w, envSdf.h, u, v, 1) - 0.5) * 48.0;
    if (sGreen >= -1.6) return 0;
    const dWater = sampleRgbaChan(envSdf.data, envSdf.w, envSdf.h, u, v, 2) * 32.0;
    if (dWater <= 2.8) return 0;

    const env = s01(-1.6, -11.5, sGreen) * s01(3.0, 9.5, dRoad) * s01(2.8, 8.5, dWater);
    if (env <= 0.001) return 0;
    const fade = reliefFade(x, z);
    if (fade <= 0) return 0;

    // Gentle miniature park landform relief (0.45..1.15 m) fading smoothly to 0 well clear of roads, paths & plazas!
    const asl = getDemASL(x, z);
    const regionalLift = s01(4.0, 26.0, asl);
    const avgDem = 0.25 * (getDemASL(x + 180, z) + getDemASL(x - 180, z) + getDemASL(x, z + 180) + getDemASL(x, z - 180));
    const localDemDelta = Math.max(-0.4, Math.min(0.8, (asl - avgDem) * 0.45));
    const undul = 0.5 + 0.5 * Math.sin(x * 0.037 + z * 0.025) * Math.cos(x * 0.021 - z * 0.043);
    const mound = 0.46 + 0.34 * regionalLift + Math.max(0, localDemDelta) * 0.42 + 0.28 * undul;
    return env * fade * mound;
  }

  const beds = new Map();
  const bedKey = (x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
  function registerGarden(bed) {
    const court=bed.kind==='terrace' && bed.depth>=13 && bed.modules?.length;
    const raised=mode==='diorama' && (court || bed.kind!=='terrace') && bed.kind!=='coop' &&
      bed.width>=6 && bed.depth>=8 && reliefFade(bed.cx,bed.cz)>=.95 &&
      Math.abs(getBaseY(bed.cx,bed.cz))<=.001 &&
      bed.ring.every(([x,z])=>Math.abs(getBaseY(x,z))<=.001);
    if (!raised && bed.kind==='meadow') return false;
    bed.shoulder=.51+.10*Math.sin(bed.cx*.37+bed.cz*.28);
    // Keep a level pad beneath both end buildings and the complete side rack.
    bed.reliefDepth=bed.border?bed.depth-7.8:court?bed.depth-6.8:bed.depth;
    bed.reliefWidth=bed.border?bed.width*.45:bed.modules?.some(m=>m.x!=null)?bed.width-3:bed.width;
    bed.rise=raised?Math.min(.32,Math.min(bed.width,bed.depth)*(.026+.009*Math.sin(bed.cx*.1+bed.cz*.08))):0;
    bed.cos=Math.cos(bed.yaw); bed.sin=Math.sin(bed.yaw);
    const radius=Math.hypot(bed.width,bed.depth)/2+.6;
    for(let i=Math.floor((bed.cx-radius)/32);i<=Math.floor((bed.cx+radius)/32);i++)
      for(let j=Math.floor((bed.cz-radius)/32);j<=Math.floor((bed.cz+radius)/32);j++){
        const key=i*65536+j;
        if (!beds.has(key)) beds.set(key,[]);
        beds.get(key).push(bed);
      }
    return raised;
  }
  function inPrivateGarden(x,z,pad=0,allowed=null) {
    const local=beds.get(bedKey(x,z));
    if (!local) return false;
    for(const b of local) {
      if(b.kind==='meadow' || b===allowed) continue;
      const dx=x-b.cx,dz=z-b.cz;
      if(Math.abs(dx*b.cos-dz*b.sin)<=b.width/2+pad &&
         Math.abs(dx*b.sin+dz*b.cos)<=b.depth/2+pad) return true;
    }
    return false;
  }
  function gardenHeight(x,z) {
    const local=beds.get(bedKey(x,z));
    if (!local) return 0;
    for (const b of local) {
      if(!b.rise) continue;
      const height=gardenProfile(b,x,z);
      if(height>0)return height;
    }
    return 0;
  }

  function getBaseY(x, z) {
    if (mode === 'flat') return 0;
    const carve = getHydroCarve(x, z);
    // Keep carved river channels strictly recessed even near roads so water flows cleanly under bridges!
    if (carve < -0.02) {
      if (mode === 'dem') {
        return (getDemASL(x, z) - monasASL) * demScale + carve;
      }
      return carve;
    }
    const macro = mode === 'dem' ? (getDemASL(x, z) - monasASL) * demScale : 0;
    return macro + Math.max(getParkRelief(x,z),beds.size ? gardenHeight(x,z) : 0);
  }

  // Existing consumers capture this function before the disaster module loads.
  let deformation = null;
  function getGroundY(x, z) {
    return deformation?.heightAt(x, z) ?? getBaseY(x, z);
  }

  /** Authoritative water elevation by biome type (`0=river/canal, 1=waduk/lake, 2=park pond, 3=architectural fountain`). */
  function getWaterY(wType = 0, layer = 0, isRibbon = false) {
    if (mode === 'flat') {
      if (isRibbon) return 0.158 + layer * 0.0028;
      return 0.176 + layer * 0.0045;
    }
    if (wType === 3) return TERRAIN_CONSTANTS.FOUNTAIN_WATER_Y + layer * 0.004;
    if (wType === 2) return TERRAIN_CONSTANTS.POND_WATER_Y + layer * 0.004;
    if (wType === 1) return TERRAIN_CONSTANTS.LAKE_WATER_Y + layer * 0.0045;
    if (isRibbon) return TERRAIN_CONSTANTS.RIVER_WATER_Y + layer * 0.003;
    return TERRAIN_CONSTANTS.RIVER_POLY_WATER_Y + layer * 0.0045;
  }

  function getNormal(x, z, eps = 2.0) {
    const hx0 = getGroundY(x - eps, z), hx1 = getGroundY(x + eps, z);
    const hz0 = getGroundY(x, z - eps), hz1 = getGroundY(x, z + eps);
    const nx = (hx0 - hx1) / (2 * eps);
    const ny = 1.0;
    const nz = (hz0 - hz1) / (2 * eps);
    const nl = Math.hypot(nx, ny, nz) || 1;
    return [nx / nl, ny / nl, nz / nl];
  }

  /**
   * Intersect a world-space ray with the terrain heightfield (falls back to `y = 0` plane if flat).
   * Used by `camera-picking-hud.js` so panning/zooming stays pixel-accurate over carved canals & DEM slopes.
   */
  function baseRayTime(ox, oy, oz, dx, dy, dz) {
    if (Math.abs(dy) < 1e-6) return null;
    const tPlane = -oy / dy;
    if (tPlane <= 0) return null;
    if (mode === 'flat') return tPlane;
    // 4-step fixed-point refinement around planar hit (exact convergence on gentle slopes & carved canals)
    let t = tPlane;
    for (let k = 0; k < 4; k++) {
      const gy = getBaseY(ox + dx * t, oz + dz * t);
      const yRay = oy + dy * t;
      const err = yRay - gy;
      if (Math.abs(err) < 0.02) break;
      t -= err / dy;
    }
    return t;
  }

  function raycastHeight(ox, oy, oz, dx, dy, dz, out = null) {
    let t = baseRayTime(ox, oy, oz, dx, dy, dz);
    if (deformation) t = deformation.rayTime(ox, oy, oz, dx, dy, dz, t);
    if (t == null) return null;
    const tx = ox + dx * t, tz = oz + dz * t;
    const ty = getGroundY(tx, tz);
    return out ? (out.set(tx, ty, tz), out) : [tx, ty, tz];
  }

  return {
    mode,
    slab,
    minASL,
    maxASL,
    monasASL,
    constants: TERRAIN_CONSTANTS,
    getDemASL,
    getDemSlope,
    getHydroCarve,
    hasRiverInBox,
    getParkRelief,
    registerGarden,
    inPrivateGarden,
    permitsTurf(x,z,radius=.5,bed=null){
      if(bed){
        if(bed.kind!=='orchard' || !beds.get(bedKey(x,z))?.includes(bed))return false;
        const dx=x-bed.cx,dz=z-bed.cz;
        if(Math.abs(dx*bed.cos-dz*bed.sin)+radius+.2>=bed.width/2 ||
           Math.abs(dx*bed.sin+dz*bed.cos)+radius+.2>=bed.depth/2)return false;
      }
      if(inPrivateGarden(x,z,radius,bed))return false;
      if(!bGrid)return true;
      for(let i=Math.floor((x-radius)/bCell);i<=Math.floor((x+radius)/bCell);i++){
        for(let j=Math.floor((z-radius)/bCell);j<=Math.floor((z+radius)/bCell);j++){
          const near=bGrid.get(i+','+j);
          if(!near)continue;
          for(const b of near){
            if(x<b[0]-radius||x>b[2]+radius||z<b[1]-radius||z>b[3]+radius)continue;
            if(!b.rings || footprintDistance(x,z,b.rings,b.q)<=radius)return false;
          }
        }
      }
      return true;
    },
    getBaseY,
    inRiver: (x, z) => getExactRiverCarve(x, z, true) < 0,
    setDeformation(field) { deformation = field; },
    getGroundY,
    getWaterY,
    getNormal,
    raycastHeight,
  };
}

// Values below the blade threshold represent compacted earth at the margins.
export function openLandCover(roadM,waterM,biome) {
  if (!(biome<.63 && roadM>3 && waterM>1.5)) return 0;
  const setback=3+Math.max(0,biome-.46)*38;
  const cover=Math.min(1,(roadM-setback)/6);
  return cover>0 ? Math.round(112+143*cover) : 0;
}

// Share the same warped coordinates between soil colour and blade placement.
export const turfWearGLSL = (point,zoneA,zoneB) => `
  vec2 wearWarp=vec2(${zoneA},${zoneB})-.5;
  vec2 wearP=mat2(.8,-.6,.6,.8)*(${point}+wearWarp*4.1);
  float turfWear=.42*vnoise(wearP*.19)+.27*vnoise(${point}*.49+wearWarp)
                +.19*${zoneB}+.12*vnoise(wearP*1.18);`;
