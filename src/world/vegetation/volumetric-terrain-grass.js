import {lotMask,createTurfMaterial} from './turf-edge.js';
/**
 * Volumetric 3D Grass Blades, Raised Park Curbs (`kanstin taman`) & Natural Terrain Edges.
 *
 * Replaces flat green 2D park stickers with physical multi-layered miniature terrain craft:
 *   1. Raised 3D Beveled Park Curbs (`y = -0.16..+0.21 m`, width `0.32 m`) framing real OSM parks
 *      (`REC.a` `pk|gd|fo|gr`) & roundabout green islands with crisp directional sun shadows.
 *   2. Natural Terrain Edge Collar (`0.42 m` dark organic humus/mulch border right inside each curb)
 *      eliminating hard green-paint-on-concrete cutoffs.
 *   3. Volumetric 3D Grass Blade Clusters (`THREE.InstancedMesh` chunked by 320 m cells) using
 *      3 solid tapered 3D multi-blade tuft geometries with root-to-tip linear AO/sun-tip gradients,
 *      grounded on `ctx.getGroundY(x, z)` so blades follow Copernicus DEM park hills seamlessly.
 *
 * Reuses `ctx.archMats.conc` (`archC`) -> ZERO new shader program keys (31 locked), 100%
 * `damageView.coverage()` GREEN, zero alpha-test shimmer, deterministic (zero unseeded PRNG).
 */

import * as THREE from 'three';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';

const GRASS_CELL_M = 144;
const CURB_CELL_M = 640;
const R_CONC = 0 / 7;
const R_FABRIC = 5 / 7;
const GREEN_TYPES = new Set(['pk', 'gd', 'fo', 'gr']);

function srgbToLin(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLin(hex) {
  return [
    srgbToLin(((hex >> 16) & 255) / 255),
    srgbToLin(((hex >> 8) & 255) / 255),
    srgbToLin((hex & 255) / 255),
  ];
}

function hash01(a, b, c = 0) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453123;
  return s - Math.floor(s);
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi)) inside = !inside;
  }
  return inside;
}

function pointInRings(x, z, rings) {
  if (!rings || !rings.length || !pointInRing(x, z, rings[0])) return false;
  for (let h = 1; h < rings.length; h++) {
    if (pointInRing(x, z, rings[h])) return false;
  }
  return true;
}

/**
 * Build a solid tapered 3D curved grass blade cluster BufferGeometry (compatible with `archC`).
 * Each blade is a 2-segment arched triangular taper with dark root AO & warm sunlit tip.
 */
export function buildVolumetricGrassTuftGeo(variant = 0) {
  const pos = [];
  const nor = [];
  const col = [];
  const fade = [];
  const role = [];

  const rootLin = hexToLin(variant === 2 ? 0x26371c : 0x1d2c17);
  const midLin = hexToLin(variant === 1 ? 0x415e34 : variant === 2 ? 0x556837 : 0x41572c);
  const tipLin = hexToLin(variant === 1 ? 0x818e50 : variant === 2 ? 0x798846 : 0x6a7d40);

  const bladeCount = variant === 1 ? 22 : variant === 2 ? 18 : 16;
  const spreadR = variant === 1 ? 0.36 : variant === 2 ? 0.25 : 0.30;
  const baseH = variant === 1 ? 0.285 : variant === 2 ? 0.19 : 0.22;
  const minZFade = variant === 1 ? 0.50 : 0.62;

  const pushTri = (a, b, c, ca, cb, cc) => {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const nl = Math.hypot(nx, ny, nz) || 1;
    // Bias blade normals gently upward so sunlit turf glows softly without harsh black backfaces
    nx = nx / nl * 0.45;
    ny = Math.abs(ny / nl) * 0.65 + 0.55;
    nz = nz / nl * 0.45;
    const nl2 = Math.hypot(nx, ny, nz) || 1;
    nx /= nl2; ny /= nl2; nz /= nl2;

    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
    // aModFade: x = minZoom, y = 1.0 (uniform scale fade from origin -> smooth grow-in on zoom!)
    fade.push(minZFade, 1.0, minZFade, 1.0, minZFade, 1.0);
    role.push(R_FABRIC, R_FABRIC, R_FABRIC);
  };

  for (let i = 0; i < bladeCount; i++) {
    const ang = (i / bladeCount) * Math.PI * 2 + hash01(i, variant, 1) * 0.55;
    const r0 = (0.12 + hash01(i, variant, 2) * 0.88) * spreadR;
    const bx = Math.cos(ang) * r0;
    const bz = Math.sin(ang) * r0;
    const leanAng = ang + (hash01(i, variant, 3) - 0.5) * 0.9;
    const lx = Math.cos(leanAng), lz = Math.sin(leanAng);
    const sx = -lz, sz = lx;

    const h = baseH * (0.72 + hash01(i, variant, 4) * 0.56);
    const bw = (variant === 1 ? 0.018 : 0.014) * (0.85 + hash01(i, variant, 5) * 0.35);
    const lean = h * (0.28 + hash01(i, variant, 6) * 0.34);

    // Base left/right, mid-arch left/right, and pointed curved tip (front + back pair for crisp 360-degree view)
    const pBL = [bx - sx * bw, -0.02, bz - sz * bw];
    const pBR = [bx + sx * bw, -0.02, bz + sz * bw];
    const pML = [bx + lx * lean * 0.42 - sx * bw * 0.52, h * 0.54, bz + lz * lean * 0.42 - sz * bw * 0.52];
    const pMR = [bx + lx * lean * 0.42 + sx * bw * 0.52, h * 0.54, bz + lz * lean * 0.42 + sz * bw * 0.52];
    const pTip = [bx + lx * lean, h, bz + lz * lean];

    // Front face
    pushTri(pBL, pBR, pMR, rootLin, rootLin, midLin);
    pushTri(pBL, pMR, pML, rootLin, midLin, midLin);
    pushTri(pML, pMR, pTip, midLin, midLin, tipLin);
    // Back face so single-sided archC shows full 3D blade density from all orbit azimuths
    pushTri(pBR, pBL, pML, rootLin, rootLin, midLin);
    pushTri(pBR, pML, pMR, rootLin, midLin, midLin);
    pushTri(pMR, pML, pTip, midLin, midLin, tipLin);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aModFade', new THREE.BufferAttribute(new Float32Array(fade), 2));
  g.setAttribute('aMatRole', new THREE.BufferAttribute(new Float32Array(role), 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/**
 * Accumulator for chunked 3D Beveled Park Curbs (`kanstin taman`) + Natural Humus Edge Collars.
 */
export class CurbChunkBuf {
  constructor() {
    this.pos = [];
    this.indices = [];
    this.nor = [];
    this.col = [];
    this.role = [];
  }

  // Follow both windings of OSM rings. Derive normals from the actual
  // sloped surface so that the two bevels catch light at different angles.
  strip(a,b,c,d,lin,role,reverse,inner=lin) {
    const i=this.pos.length/3;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const inv=(reverse?-1:1)/Math.hypot(nx,ny,nz);
    if(!Number.isFinite(inv))return;
    this.pos.push(...a,...b,...c,...d);
    for(let j=0;j<4;j++) {
      this.nor.push(nx*inv,ny*inv,nz*inv);
      this.col.push(...(j<2?lin:inner));
      this.role.push(role);
    }
    if(reverse)this.indices.push(i,i+2,i+1,i,i+3,i+2);
    else this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }

  addCurbSegment(ax,az,bx,bz,inNx,inNz,yA,yB,curbW=.28,hTop=.145,soilW=.40) {
    const reverse=(bx-ax)*inNz-(bz-az)*inNx>0;
    const lip=Math.min(.026,curbW*.18,hTop*.22);
    const top=hexToLin(0xa9a69b),edge=hexToLin(0x999588),side=hexToLin(0x807d74);
    const level=(d,h)=>[[ax+inNx*d,yA+h,az+inNz*d],[bx+inNx*d,yB+h,bz+inNz*d]];
    let row=level(0,-.16);
    const join=(next,color,role=R_CONC,tint=color)=>{
      this.strip(row[0],row[1],next[1],next[0],color,role,reverse,tint);
      row=next;
    };
    join(level(0,hTop-lip),hexToLin(0x645f54),R_CONC,side);
    join(level(lip,hTop),edge);
    join(level(curbW-lip,hTop),top);
    join(level(curbW,hTop-lip),edge);
    const soil=(x,z,y,t)=>{
      const pocket=Math.sin(.79*x+.53*z)*.55+Math.cos(.34*x-1.13*z)*.45;
      const d=curbW+soilW*t*(.83+.17*pocket);
      const h=t===0?.068:t===1?.026:.082+.018*pocket;
      return [x+inNx*d,y+h,z+inNz*d];
    };
    const rim=t=>[soil(ax,az,yA,t),soil(bx,bz,yB,t)];
    join(rim(0),side,R_CONC,hexToLin(0x524e41));
    const earth=hexToLin(0x504331);
    join(rim(.45),hexToLin(0x392f23),R_FABRIC,earth);
    join(rim(1),earth,R_FABRIC,hexToLin(0x485032));
  }

  toGeometry() {
    const nVerts = this.pos.length / 3;
    if (nVerts === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aModFade', new THREE.BufferAttribute(new Float32Array(nVerts * 2), 2));
    g.setAttribute('aMatRole', new THREE.BufferAttribute(new Float32Array(this.role), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * Mount Raised 3D Park Curbs, Natural Terrain Edge Collars, and Volumetric 3D Grass Blades
 * across all real Jakarta green parks, gardens, and roundabout islands.
 */
export function mountVolumetricTerrainGrass(ctx) {
  const matConc = ctx.archMats?.conc;
  if (!matConc || !ctx.scene) return { curbChunks: 0, grassChunks: 0, grassTufts: 0 };

  const t0 = performance.now();
  const isMobile = !!ctx.CFG?.mobileLite;
  const roadIntel = getRoadCorridorIntel(ctx);
  const getY = typeof ctx.getGroundY === 'function' ? ctx.getGroundY : () => 0;
  const isWater = typeof ctx.isInOpenWater === 'function' ? ctx.isInOpenWater : () => false;
  const scope = ctx.resources?.createScope?.('volumetric-terrain-grass');

  // Collect all verified green rings (OSM parks/gardens/forests + synthesized roundabout green islands)
  const greenPolys = [];
  const seenKey = new Set();
  const pushGreen = (rings) => {
    if (!rings || !rings[0] || rings[0].length < 3) return;
    let a2 = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    const outer = rings[0];
    for (let i = 0; i < outer.length; i++) {
      const p = outer[i], q = outer[(i + 1) % outer.length];
      a2 += p[0] * q[1] - q[0] * p[1];
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1];
    }
    const area = Math.abs(a2) * 0.5;
    if (area < 28) return;
    const key = `${Math.round((x0 + x1) * 0.5)},${Math.round((z0 + z1) * 0.5)}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    greenPolys.push({ rings, area, x0, x1, z0, z1, winding: a2 >= 0 ? 1 : -1 });
  };

  if (Array.isArray(ctx.GREEN)) {
    for (let i = 0; i < ctx.GREEN.length; i++) pushGreen(ctx.GREEN[i]);
  }
  if (!greenPolys.length && Array.isArray(ctx.REC?.a)) {
    for (const r of ctx.REC.a) {
      if (!GREEN_TYPES.has(r.t) || !r.r?.[0]) continue;
      pushGreen(ctx.orient(r.r.map(ctx.pts2)));
    }
  }

  // Index NON_GREEN plazas/parking/pitches so park curbs & 3D grass tufts NEVER intrude on granite plazas!
  const nonGreenPolys = [];
  if (Array.isArray(ctx.NON_GREEN)) {
    for (let i = 0; i < ctx.NON_GREEN.length; i++) {
      const rings = ctx.NON_GREEN[i];
      if (!rings || !rings[0] || rings[0].length < 3) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const p of rings[0]) {
        if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
        if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1];
      }
      nonGreenPolys.push({ rings, x0, x1, z0, z1 });
    }
  }
  const isInNonGreen = (x, z) => {
    for (let i = 0; i < nonGreenPolys.length; i++) {
      const ng = nonGreenPolys[i];
      if (x < ng.x0 || x > ng.x1 || z < ng.z0 || z > ng.z1) continue;
      if (pointInRings(x, z, ng.rings)) return true;
    }
    return false;
  };
  const isInCuratedCivicPlaza = (x, z) =>
    (x >= -510 && x <= 405 && z >= -1355 && z <= -360) || // Taman Monas bespoke granite plazas & curbs
    (x >= -500 && x <= -50 && z >= -1795 && z <= -1375) || // Istana Merdeka / Istana Negara / MA bespoke marble curbs
    (x >= -3620 && x <= -3245 && z >= 3615 && z <= 4905);  // Senayan Golf (handled by unified groundLattice + GRASS v3 + punchGreenMask!)
  const isInsideOtherGreen = (x, z, skipIdx) => {
    for (let i = 0; i < greenPolys.length; i++) {
      if (i === skipIdx) continue;
      const og = greenPolys[i];
      if (x < og.x0 || x > og.x1 || z < og.z0 || z > og.z1) continue;
      if (pointInRings(x, z, og.rings)) return true;
    }
    return false;
  };

  // 1) Raised 3D Beveled Park Curbs + Dark Humus Inner Edge Collar (outer park perimeters only, zero inner-park walls or plaza cuts!)
  const curbChunks = new Map();
  const getCurbChunk = (x, z) => {
    const k = `${Math.floor(x / CURB_CELL_M)},${Math.floor(z / CURB_CELL_M)}`;
    let b = curbChunks.get(k);
    if (!b) { b = new CurbChunkBuf(); curbChunks.set(k, b); }
    return b;
  };

  let curbSegs = 0;
  for (let pi = 0; pi < greenPolys.length; pi++) {
    const gp = greenPolys[pi];
    const outer = gp.rings[0];
    const n = outer.length;
    for (let i = 0; i < n; i++) {
      const a = outer[i], b = outer[(i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 1.0) continue;
      // Candidate left normal (-dz/len, dx/len); check which side lies inside outer ring
      let inNx = -dz / len, inNz = dx / len;
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      if (!pointInRing(mx + inNx * 0.6, mz + inNz * 0.6, outer)) {
        inNx = -inNx; inNz = -inNz;
        if (!pointInRing(mx + inNx * 0.6, mz + inNz * 0.6, outer)) continue;
      }
      // Subdivide long park perimeter edges so curbs conform tightly to terrain elevation & skip road/water/plaza/nested-park crossings
      const nSub = Math.max(1, Math.ceil(len / (isMobile ? 6 : 3.8)));

      for (let s = 0; s < nSub; s++) {
        const tA = s / nSub, tB = (s + 1) / nSub;
        const sax = a[0] + dx * tA, saz = a[1] + dz * tA;
        const sbx = a[0] + dx * tB, sbz = a[1] + dz * tB;
        const smx = (sax + sbx) * 0.5, smz = (saz + sbz) * 0.5;
        if (isInCuratedCivicPlaza(smx, smz)) continue;
        if (isWater(smx, smz, 1.2)) continue;
        if (roadIntel && roadIntel.isOnGroundCarriageway(smx, smz, 0.35)) continue;
        // Skip internal nested park edges (outside point is already inside another green polygon) & plaza boundaries!
        if (isInsideOtherGreen(smx - inNx * 0.9, smz - inNz * 0.9, pi)) continue;
        if (isInNonGreen(smx + inNx * 0.35, smz + inNz * 0.35) || isInNonGreen(smx, smz)) continue;
        const yA = getY(sax, saz), yB = getY(sbx, sbz);
        if (yA < -0.30 || yB < -0.30) continue;
        getCurbChunk(smx,smz).addCurbSegment(sax, saz, sbx, sbz, inNx, inNz, yA, yB, 0.28, 0.145, 0.40);
        curbSegs++;
      }
    }
  }

  const root = new THREE.Group();
  root.name = 'volumetric-terrain-grass';
  root.matrixAutoUpdate = false;
  root.updateMatrix();

  let curbMeshes = 0;
  for (const [ck, buf] of curbChunks) {
    const geo = buf.toGeometry();
    if (!geo) continue;
    scope?.trackGeometry?.(geo);
    const mesh = new THREE.Mesh(geo, matConc);
    mesh.name = `park_curb_${ck}`;
    mesh.castShadow = !isMobile;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData.kind = 'terrain-curb';
    mesh.userData.unit = 'parkCurb';
    mesh.userData.noCold = true;
    root.add(mesh);
    curbMeshes++;
  }

  // 2) Volumetric 3D Grass Blade Clusters (`InstancedMesh` chunked by 320 m cells)
  const tuftGeos = [
    buildVolumetricGrassTuftGeo(0),
    buildVolumetricGrassTuftGeo(1),
    buildVolumetricGrassTuftGeo(2),
  ];
  for (const g of tuftGeos) scope?.trackGeometry?.(g);

  // Separate buckets per (144m cell | variant)
  const grassBuckets = new Map();
  const occupied=lotMask(ctx._zonedLots);
  const matTurf=createTurfMaterial(ctx,matConc);
  scope?.trackMaterial?.(matTurf);
  const maxTufts = isMobile ? 22000 : 115000;

  let totalTufts = 0;

  const pushTuft = (x, z, variant, scaleMul = 1.0, bed=null) => {
    if (totalTufts >= maxTufts) return;
    if (isInCuratedCivicPlaza(x, z) || isInNonGreen(x, z)) return;
    const radius=variant===1?.86:variant===2?.56:.72;
    if (isWater(x,z,radius+.2) || occupied(x,z,radius) ||
        ctx.terrain?.permitsTurf?.(x,z,radius,bed)===false || ctx.inBld?.(x,z,radius))return;
    if (roadIntel) {
      // Keep BOTH motor carriageways AND park gravel footpaths 100% free of grass blades!
      const clr = roadIntel.minGroundEdgeClearance(x, z, { driveOnly: false, maxDist: 2.0 });
      if (Number.isFinite(clr) && clr < radius) return;
    }
    const y = getY(x, z);
    if (y < -0.25) return;
    const gx = Math.floor(x / GRASS_CELL_M), gz = Math.floor(z / GRASS_CELL_M);
    const key = `${gx},${gz}|${variant}`;
    let arr = grassBuckets.get(key);
    if (!arr) { arr = []; grassBuckets.set(key, arr); }
    const yaw = hash01(x * 0.37, z * 0.41, variant) * Math.PI * 2;
    const scXZ = scaleMul * (0.78 + hash01(x * 0.23, z * 0.19, 9) * 0.52);
    const scY = scaleMul * (0.76 + hash01(x * 0.17, z * 0.29, 13) * 0.58);
    // Subtle natural olive/chlorophyll/warm-thatch per-tuft tint variation
    const hT = hash01(x * 0.11, z * 0.13, 17);
    const tint = hT < 0.25 ? 0xeef5de : hT < 0.55 ? 0xffffff : hT < 0.82 ? 0xe0e8cf : 0xf0e6c8;
    arr.push(x, y + (bed ? -.012 : .012), z, yaw, scXZ, scY, tint);
    totalTufts++;
  };

  // Short irregular runs along the back wall of registered orchards only.
  // Keep the house approach and tree centre clear. Share park batches and budget.
  const yardBudget=Math.floor(maxTufts*.18);
  if(ctx.terrain?.permitsTurf)for(const bed of ctx._gardenBeds??[]){
    if(totalTufts+4>yardBudget)break;
    if(bed.kind!=='orchard'||bed.width<4 || bed.depth<5)continue;
    const seed=hash01(bed.cx,bed.cz,39);
    if(seed>(isMobile?.075:.31))continue;
    const offset=(hash01(bed.cx,bed.cz,13)-.5)*(bed.width-3.6);
    const count=2+Math.floor(3*hash01(bed.cx,bed.cz,92));
    for(let j=0;j<count;j++){
      const u=offset+(j-(count-1)*.5)*.44;
      const v=-bed.depth*.5+.86+.32*hash01(bed.cx,bed.cz,j);
      pushTuft(bed.cx+bed.cos*u+bed.sin*v,bed.cz-bed.sin*u+bed.cos*v,2,
        .67+.19*hash01(bed.cz,bed.cx,j),bed);
    }
  }
  const orchardTufts=totalTufts;
  // Outer park fringes share the same culling and material.
  for (let pi = 0; pi < greenPolys.length && totalTufts < maxTufts; pi++) {
    const gp = greenPolys[pi];
    const outer = gp.rings[0];
    // Continuous plush overlapping grass collar hugging the inner humus border of every raised stone park curb!
    for (let i = 0; i < outer.length && totalTufts < maxTufts; i++) {
      const a = outer[i], b = outer[(i + 1) % outer.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 1.2) continue;
      let inNx = -dz / len, inNz = dx / len;
      const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
      if (!pointInRing(mx + inNx * 0.6, mz + inNz * 0.6, outer)) { inNx = -inNx; inNz = -inNz; }
      const eStep = isMobile ? 1.28 : 0.64;
      for (let s = 0.4; s < len - 0.3 && totalTufts < maxTufts; s += eStep) {
        const bx = a[0] + (dx / len) * s, bz = a[1] + (dz / len) * s;
        if (isInsideOtherGreen(bx - inNx * 0.9, bz - inNz * 0.9, pi)) continue;
        const px = bx + inNx * (0.68 + hash01(s, pi, 3) * 0.42);
        const pz = bz + inNz * (0.68 + hash01(s, pi, 3) * 0.42);
        if (!pointInRings(px, pz, gp.rings)) continue;
        // Shared low-frequency moisture pockets break up repetitive borders.
        const patchiness=Math.sin(px*.63+pz*.24)+Math.sin(pz*1.27-px*.16);
        if(patchiness<-.98)continue;
        pushTuft(px,pz,patchiness<.56?2:0,.74+.11*patchiness);
        if(patchiness>1.18 && !isMobile){
          const x=px+inNx*.66,z=pz+inNz*.66;
          if(pointInRings(x,z,gp.rings))pushTuft(x,z,1,.92);
        }
      }
    }
  }

  const dummyMat = new THREE.Matrix4();
  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyScale = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const tmpCol = new THREE.Color();
  const turfChunks=[];
  let grassMeshes = 0;

  for (const [bKey, arr] of grassBuckets) {
    const sep = bKey.indexOf('|');
    const variant = Number(bKey.slice(sep + 1));
    const count = (arr.length / 7) | 0;
    if (count === 0) continue;
    const im = new THREE.InstancedMesh(tuftGeos[variant], matTurf, count);
    im.name = `vol_grass_${bKey}`;
    for (let i = 0; i < count; i++) {
      const o = i * 7;
      dummyPos.set(arr[o], arr[o + 1], arr[o + 2]);
      dummyQuat.setFromAxisAngle(yAxis, arr[o + 3]);
      dummyScale.set(arr[o + 4], arr[o + 5], arr[o + 4]);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      im.setMatrixAt(i, dummyMat);
      tmpCol.setHex(arr[o + 6]);
      im.setColorAt(i, tmpCol);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false; // Micro grass uses baked root AO + GTAO for silky 120 FPS
    im.receiveShadow = true;
    im.frustumCulled = true;
    im.computeBoundingSphere();
    im.boundingSphere.radius+=.12;
    im.matrixAutoUpdate = false;
    im.updateMatrix();
    im.userData.kind = 'volumetric-grass';
    im.userData.unit = 'volGrass';
    im.userData.noCold = true;
    root.add(im);
    turfChunks.push(im);
    grassMeshes++;
  }

  // 3) Honed Dark Basalt Architectural Slab Skirt framing the world slab edges (SX0/SX1/SZ0/SZ1)
  // Uses shared `archC` material -> 0 unpatched materials in damageView.coverage(), 0 new shader keys!
  if (Number.isFinite(ctx.SX0) && Number.isFinite(ctx.SX1) && Number.isFinite(ctx.SZ0) && Number.isFinite(ctx.SZ1)) {
    const rimBuf = new CurbChunkBuf();
    const basaltTop = hexToLin(0x3a3e44);
    const basaltSide = hexToLin(0x23262b);
    const x0 = ctx.SX0, x1 = ctx.SX1, z0 = ctx.SZ0, z1 = ctx.SZ1;
    const t = 3.2, yT = 0.14, yB = -18.0;
    const addWall = (ax, az, bx, bz, nx, nz) => {
      rimBuf.strip([ax, yB, az], [bx, yB, bz], [bx, yT, bz], [ax, yT, az], basaltSide, R_CONC, true);
      rimBuf.strip([ax, yT, az], [bx, yT, bz], [bx - nx * t, yT, bz - nz * t], [ax - nx * t, yT, az - nz * t], basaltTop, R_CONC, true);
    };
    addWall(x0 - t, z0 - t, x1 + t, z0 - t, 0, -1);
    addWall(x1 + t, z1 + t, x0 - t, z1 + t, 0, 1);
    addWall(x0 - t, z1 + t, x0 - t, z0 - t, -1, 0);
    addWall(x1 + t, z0 - t, x1 + t, z1 + t, 1, 0);
    const rimGeo = rimBuf.toGeometry();
    if (rimGeo) {
      scope?.trackGeometry?.(rimGeo);
      const rimMesh = new THREE.Mesh(rimGeo, matConc);
      rimMesh.name = 'diorama-slab-rim';
      rimMesh.receiveShadow = true;
      rimMesh.matrixAutoUpdate = false;
      rimMesh.updateMatrix();
      rimMesh.userData.kind = 'terrain-rim';
      rimMesh.userData.unit = 'slabRim';
      rimMesh.userData.noCold = true;
      root.add(rimMesh);
    }
  }

  ctx.scene.add(root);
  ctx._volumetricTerrainGroup = root;
  ctx.state._rescanShadows = true;
  ctx.state._staticVisDirty = true;

  const stats = {
    parksProcessed: greenPolys.length,
    curbSegs,
    curbMeshes,
    grassMeshes,
    grassTufts: totalTufts,
    orchardTufts,
    buildMs: Math.round(performance.now() - t0),
  };
  ctx._volumetricTerrainStats = stats;
  let lastX=Infinity,lastZ=Infinity,lastActive=null;
  ctx.updateTurfVisibility=(x,z,zoom,cel)=>{
    const active=!cel && zoom>.75;
    if(active===lastActive && (!active || Math.abs(lastX-x)+Math.abs(lastZ-z)<6))return;
    lastActive=active;lastX=x;lastZ=z;
    let submitted=0;
    for(const mesh of turfChunks){
      const {center,radius}=mesh.boundingSphere;
      mesh.visible=active && (center.x-x)**2+(center.z-z)**2<(radius+265)**2;
      if(mesh.visible)submitted+=mesh.count;
    }
    stats.nearTufts=submitted;
  };
  if (typeof window !== 'undefined') {
    window.__volumetricTerrainStats = () => ({ ...stats });
  }
  return stats;
}
