/**
 * JakSim Persistent Animal Ecology & Consolidated Urban Fauna Engine.
 *
 * Manages persistent Jakarta street & household animals:
 *   - 2,400 desktop / 800 mobile persistent quadrupeds in compact SoA (`AnimalPopulationLedger`):
 *       * Street & owned territory Cats (`ANIMAL_CAT`, ~62%): warungs, ruko alleys, residential gangs, parks, mosques
 *       * Residential & park-walked Dogs (`ANIMAL_DOG`, ~38%): Menteng, Kebayoran, Senayan, Tomang, parks & estates
 *   - Coupled Owner-Dog `LEASH_WALK` spring-damper solver (`dist <= 1.65 m` hard clamp, sniffing stops,
 *     social dog-dog / cat-dog encounters, parabolic catenary leash geometry reusing `pedUmb` material).
 *   - Consolidated Fauna Material (`'bird2'` patch key -> net +0 new patch() keys!) driving BOTH
 *     existing flying birds (`aB.w < 1.5`) AND vertex-animated sculpted 3D cats/dogs (`aB.w >= 1.5`)
 *     with 4-leg diagonal gait, tail wag/sway, coat variety, and Alien Tripod / disaster flee & cower!
 *
 * 100% deterministic seeded, zero Math.random(), zero hot-loop GC.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { resetHazardSample } from './world-context.js';

export const ANIMAL_CAT = 0;
export const ANIMAL_DOG = 1;
export const ANIMAL_CHICKEN = 2;
export const ANIMAL_GOOSE = 3;

export const ANIMAL_ST_REST = 0;
export const ANIMAL_ST_ROAM = 1;
export const ANIMAL_ST_SNIFF = 2;
export const ANIMAL_ST_LEASH_WALK = 3;
export const ANIMAL_ST_PLAY = 4;
export const ANIMAL_ST_SHELTER = 5;
export const ANIMAL_ST_FLEE = 6;
export const ANIMAL_ST_COWER = 7;

export const ANIMAL_STATE_NAMES = [
  'rest', 'roam', 'sniff', 'leash_walk', 'play', 'shelter', 'flee', 'cower',
];

export const DEFAULT_DESKTOP_ANIMALS = 2400;
export const DEFAULT_MOBILE_ANIMALS = 800;
export const MAX_LEASH_LENGTH_M = 1.65;

function hashU32(a, b) {
  let x = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 3, 0xc2b2ae35)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  return x >>> 0;
}

function hash01(a, b) {
  return (hashU32(a, b) & 0xffffff) / 16777216;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

/**
 * Pure coupled owner-dog spring-damper leash solver.
 * Guarantees physical leash separation `<= MAX_LEASH_LENGTH_M (1.65 m)` with organic lead/sniff pull.
 */
export function stepLeashCoupling(dogX, dogZ, dogYaw, ownerX, ownerZ, ownerYaw, ownerSpeed, dt, sniffActive = false, out = { x: 0, z: 0, yaw: 0, speed: 0, dist: 0 }) {
  const fwdX = Math.cos(ownerYaw), fwdZ = -Math.sin(ownerYaw);
  const rightX = -fwdZ, rightZ = fwdX;
  const leadAhead = sniffActive ? 0.45 : 0.85;
  const sideOff = 0.58;
  const targetX = ownerX + fwdX * leadAhead + rightX * sideOff;
  const targetZ = ownerZ + fwdZ * leadAhead + rightZ * sideOff;

  const dxT = targetX - dogX;
  const dzT = targetZ - dogZ;
  const pullK = sniffActive ? 1.4 : 4.6;
  const stepFrac = Math.min(1.0, pullK * Math.max(0.001, dt));
  let nx = dogX + dxT * stepFrac;
  let nz = dogZ + dzT * stepFrac;

  /* Hard physical leash inextensibility constraint (<= 1.65 m) */
  const odx = nx - ownerX;
  const odz = nz - ownerZ;
  let od = Math.hypot(odx, odz);
  if (od > MAX_LEASH_LENGTH_M) {
    const s = MAX_LEASH_LENGTH_M / od;
    nx = ownerX + odx * s;
    nz = ownerZ + odz * s;
    od = MAX_LEASH_LENGTH_M;
  } else if (od < 0.42 && od > 1e-4) {
    const s = 0.42 / od;
    nx = ownerX + odx * s;
    nz = ownerZ + odz * s;
    od = 0.42;
  }

  const mvX = nx - dogX;
  const mvZ = nz - dogZ;
  const mvD = Math.hypot(mvX, mvZ);
  const spd = dt > 1e-4 ? (mvD / dt) : ownerSpeed;
  const yaw = mvD > 0.015 ? Math.atan2(-mvZ, mvX) : ownerYaw;

  out.x = nx;
  out.z = nz;
  out.yaw = yaw;
  out.speed = clamp(spd, 0, 4.5);
  out.dist = od;
  return out;
}

export class AnimalPopulationLedger {
  constructor(opts = {}) {
    this.capacity = Math.max(64, opts.capacity || DEFAULT_DESKTOP_ANIMALS);
    this.count = 0;

    this.species = new Uint8Array(this.capacity);
    this.state = new Uint8Array(this.capacity);
    this.ownerCid = new Int32Array(this.capacity).fill(-1);
    this.homeAffId = new Int32Array(this.capacity).fill(-1);
    this.coatSeed = new Float32Array(this.capacity);
    this.scale = new Float32Array(this.capacity);

    this.homeX = new Float32Array(this.capacity);
    this.homeZ = new Float32Array(this.capacity);
    this.posX = new Float32Array(this.capacity);
    this.posY = new Float32Array(this.capacity);
    this.posZ = new Float32Array(this.capacity);
    this.targetX = new Float32Array(this.capacity);
    this.targetZ = new Float32Array(this.capacity);
    this.yaw = new Float32Array(this.capacity);
    this.speed = new Float32Array(this.capacity);
    this.stateT = new Float32Array(this.capacity);
    this.leashOwnerSlot = new Int32Array(this.capacity).fill(-1);
    this.steerSide = new Int8Array(this.capacity);
    this.steerHoldT = new Float32Array(this.capacity);
    this.alive = new Uint8Array(this.capacity).fill(1);

    this.catCount = 0;
    this.dogCount = 0;
    this.yards = new Map();
    this.gooseCount = this.chickenCount = 0;
    this.alleyCount = 0;
    this.leashedCount = 0;
    this.fleeingCount = 0;
    this._stepTick = 0;
    this._leashTmp = { x: 0, z: 0, yaw: 0, speed: 0, dist: 0 };
    this._obsHitTmp = { hit: false, x: 0, z: 0, hitKind: 0 };
    this._vehHitTmp = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
    this._steerTmp = { dirX: 0, dirZ: 0, blocked: false, clearSide: 0, hitKind: 0 };
    this._hazTmp = resetHazardSample({});
    this.obsOverlapsResolved = 0;
  }

  resetDisasters() {
    this.alive.fill(1);
    for (let i = 0; i < this.count; i++) {
      if (this.state[i] === ANIMAL_ST_FLEE || this.state[i] === ANIMAL_ST_COWER) {
        this.state[i] = ANIMAL_ST_ROAM;
        this.stateT[i] = 2.0 + hash01(i, 91) * 6.0;
      }
    }
  }

  /**
   * Seed Jakarta cats & dogs deterministically across ALL residential, park, warung,
   * kampung, mosque, and estate affordances citywide.
   */
  seedCitywide(registry, citizenLedger = null, opts = {}) {
    const items = registry?.items || [];
    this.inPrivateGarden=opts.inPrivateGarden;
    const obstacles = opts.obstacles || null;
    const inBld = typeof opts.inBld === 'function' ? opts.inBld : null;
    const roadNear = typeof opts.roadNear === 'function' ? opts.roadNear : null;
    const catAnchors = [];
    const dogAnchors = [];
    const alleys = [], streets=[];
    const coops = [];
    this.yards.clear();
    this.gooseCount = this.chickenCount = this.alleyCount = this.streetCount = 0;
    for (const lot of opts.lots || []) {
      if (lot.garden?.kind==='coop') coops.push(lot.garden);
      if (lot.roadClass!==1 || !Number.isFinite(lot.outX+lot.outZ)) continue;
      const x=lot.outX-Math.sin(lot.yaw)*0.64,z=lot.outZ-Math.cos(lot.yaw)*0.64;
      if (inBld?.(x,z,.32) || roadNear?.(x,z,-1,.22) || obstacles?.isInWater?.(x,.2,z,.5)) continue;
      (lot.alley?alleys:streets).push({x,z,id:lot.fid??-1,alley:lot.alley,yaw:lot.yaw});
    }

    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
      const k = a.kind;
      const isCatSite = k === 'home' || k === 'ruko' || k === 'market' || k === 'cafe' || k === 'mosque' || k === 'park' || k === 'pkl' || k === 'minimarket'
        || k === 0 || k === 2 || k === 5 || k === 6 || k === 12 || k === 14 || k === 17;
      const isDogSite = k === 'home' || k === 'apartment' || k === 'park'
        || k === 0 || k === 1 || k === 14;
      if (isCatSite) catAnchors.push(a);
      if (isDogSite) dogAnchors.push(a);
    }

    this.count = 0;
    this.catCount = 0;
    this.dogCount = 0;
    this.leashedCount = 0;
    this.alive.fill(1);
    const reserved=coops.reduce((n,b)=>n+(b.birds??2),0);
    const targetN = Math.max(0,this.capacity-reserved);
    const nCit = citizenLedger ? citizenLedger.count : 0;

    let ai=0, si=0;
    const quota=Math.max(1,Math.ceil(targetN/6));
    for (let attempt = 0; attempt < targetN; attempt++) {
      const aid=this.count;
      let alley=null;
      if (attempt%3===0 || (!catAnchors.length&&!dogAnchors.length)) {
        if ((attempt%6===0 || si>=streets.length) && ai<alleys.length)
          alley=alleys[Math.floor(ai++*alleys.length/Math.min(alleys.length,quota))];
        if (!alley && si<streets.length)
          alley=streets[Math.floor(si++*streets.length/Math.min(streets.length,quota))];
      }
      if (!alley && !catAnchors.length && !dogAnchors.length) continue;
      const r0 = hash01(attempt + 31, 13);
      const r1 = hash01(aid + 31, 29);
      const r2 = hash01(aid + 31, 53);
      const isDog = alley ? r0>0.64 : dogAnchors.length > 0 && (r0 > 0.62 || catAnchors.length === 0);
      const sp = isDog ? ANIMAL_DOG : ANIMAL_CAT;
      const pool = isDog ? dogAnchors : catAnchors;
      const anchor = alley || pool[hashU32(attempt, 71) % pool.length];

      const ang = r1 * Math.PI * 2;
      const rad = alley ? 0 : 2.5 + r2 * (isDog ? 14.0 : 18.0);
      const rAni = isDog ? 0.24 : 0.18;
      let hx = anchor.x + Math.cos(ang) * rad;
      let hz = anchor.z + Math.sin(ang) * rad;
      const _isBadSpawn = (cx, cz) => {
        if(this.inPrivateGarden?.(cx,cz,rAni)) return true;
        if (inBld && inBld(cx, cz, rAni + 0.15)) return true;
        if (obstacles && typeof obstacles.isInWater === 'function' && obstacles.isInWater(cx, 0.20, cz, rAni + 0.28)) return true;
        if (roadNear && roadNear(cx, cz, -1, 0.35)) return true;
        return false;
      };
      if (_isBadSpawn(hx, hz)) {
        let placed = false;
        for (let ring = 0; ring < 2 && !placed; ring++) {
          for (let tryI = 0; tryI < 8; tryI++) {
            const aTry = ang + tryI * 0.785398;
            const rTry = ring === 0 ? (1.8 + tryI * 0.6) : (6.5 + tryI * 1.1);
            const cx = anchor.x + Math.cos(aTry) * rTry;
            const cz = anchor.z + Math.sin(aTry) * rTry;
            if (!_isBadSpawn(cx, cz)) { hx = cx; hz = cz; placed = true; break; }
          }
        }
        if (!placed && !_isBadSpawn(anchor.x, anchor.z)) { hx = anchor.x; hz = anchor.z; }
      }
      if (obstacles && typeof obstacles.resolveStaticPoint === 'function') {
        const preX = hx, preZ = hz;
        if (obstacles.resolveStaticPoint(hx, 0.20, hz, rAni, this._obsHitTmp, false).hit) {
          const rx = this._obsHitTmp.x, rz = this._obsHitTmp.z;
          if (!(typeof obstacles.isInWater === 'function' && obstacles.isInWater(rx, 0.20, rz, rAni + 0.22))) {
            hx = rx;
            hz = rz;
          } else {
            hx = preX; hz = preZ;
          }
        }
      }

      if (_isBadSpawn(hx,hz)) continue;
      if (alley?.alley) this.alleyCount++;
      else if (alley) this.streetCount++;
      this.species[aid] = sp;
      this.state[aid] = r2 < 0.35 ? ANIMAL_ST_REST : (r2 < 0.55 ? ANIMAL_ST_SNIFF : ANIMAL_ST_ROAM);
      this.ownerCid[aid] = (!alley && isDog && nCit > 0 && r1 < 0.72) ? (hashU32(aid, 97) % nCit) : -1;
      this.homeAffId[aid] = anchor.id ?? -1;
      this.coatSeed[aid] = hash01(aid + 7, 101);
      this.scale[aid] = isDog ? (0.88 + r1 * 0.34) : (0.86 + r1 * 0.24);
      this.homeX[aid] = hx;
      this.homeZ[aid] = hz;
      this.posX[aid] = hx;
      this.posY[aid] = 0.20;
      this.posZ[aid] = hz;
      this.targetX[aid] = hx + (hash01(aid, 107) - 0.5) * 16;
      this.targetZ[aid] = hz + (hash01(aid, 113) - 0.5) * 16;
      if (alley) {
        const along=(r1>.5?1:-1)*(1.4+2*r2);
        this.targetX[aid]=hx+along*Math.cos(alley.yaw);
        this.targetZ[aid]=hz-along*Math.sin(alley.yaw);
      }
      this.yaw[aid] = ang;
      this.speed[aid] = 0;
      this.stateT[aid] = 3.0 + r2 * 12.0;
      this.leashOwnerSlot[aid] = -1;

      this.count++;
      if (isDog) this.dogCount++;
      else this.catCount++;
    }
    for (const b of coops) {
      const size=b.birds??2;
      if(this.count+size>this.capacity)continue;
      for(let slot=0;slot<size;slot++) {
      const i=this.count++, c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      const goose=b.flock==='angsa';
      const breed=goose?5:(Math.floor(hash01(b.cx,b.cz)*5)+slot)%5;
      const offset=(slot-(size-1)/2)*(size===2?1.76:.55);
      const span=(b.width-1.5)/size;
      const runX=(slot-(size-1)/2)*span;
      const rear=b.modules?.[1]?.kind;
      this.yards.set(i,{bed:b,c,s,slot,breed,runX,span,rear,throughDoor:false});
      this.species[i]=goose?ANIMAL_GOOSE:ANIMAL_CHICKEN;
      this.ownerCid[i]=this.leashOwnerSlot[i]=this.homeAffId[i]=-1;
      this.homeX[i]=b.cx+c*offset+s*(b.depth/2-2.19);
      this.homeZ[i]=b.cz-s*offset+c*(b.depth/2-2.19);
      this.posX[i]=this.homeX[i]-s*1.8;
      this.posZ[i]=this.homeZ[i]-c*1.8;
      this.posY[i]=opts.getGroundY?.(this.posX[i],this.posZ[i])??0;
      this.state[i]=ANIMAL_ST_SNIFF;
      this.stateT[i]=hash01(i,12)*2;
      this.scale[i]=.86+hash01(i,28)*.26;
      this.coatSeed[i]=hash01(i,15);
      this.speed[i]=0;
      if(goose)this.gooseCount++;else this.chickenCount++;
      }
    }
    return { count: this.count, cats: this.catCount, dogs: this.dogCount, geese:this.gooseCount,chickens:this.chickenCount };
  }

  /**
   * Bind an owned dog to a live walking Micro pedestrian slot (`LEASH_WALK`).
   */
  attachLeashWalk(animalId, pedSlotIdx, ownerX, ownerZ, ownerYaw) {
    if (animalId < 0 || animalId >= this.count) return false;
    if (this.species[animalId] !== ANIMAL_DOG) return false;
    this.leashOwnerSlot[animalId] = pedSlotIdx;
    this.state[animalId] = ANIMAL_ST_LEASH_WALK;
    this.posX[animalId] = ownerX + Math.cos(ownerYaw) * 0.85;
    this.posZ[animalId] = ownerZ - Math.sin(ownerYaw) * 0.85;
    this.yaw[animalId] = ownerYaw;
    return true;
  }

  detachLeashWalk(animalId) {
    if (animalId < 0 || animalId >= this.count) return;
    this.leashOwnerSlot[animalId] = -1;
    if (this.state[animalId] === ANIMAL_ST_LEASH_WALK) this.state[animalId] = ANIMAL_ST_ROAM;
  }

  onOwnerSlotSwapped(oldSlot, newSlot) {
    if (oldSlot < 0 || oldSlot === newSlot) return;
    for (let i = 0; i < this.count; i++) {
      if (this.leashOwnerSlot[i] === oldSlot) this.leashOwnerSlot[i] = newSlot;
    }
  }

  detachOwnerSlot(slotIdx) {
    if (slotIdx < 0) return;
    for (let i = 0; i < this.count; i++) {
      if (this.leashOwnerSlot[i] === slotIdx) {
        this.leashOwnerSlot[i] = -1;
        if (this.state[i] === ANIMAL_ST_LEASH_WALK) this.state[i] = ANIMAL_ST_ROAM;
      }
    }
  }

  /**
   * Step persistent animal behavior, weather sheltering, Alien Tripod / disaster fleeing,
   * and coupled owner-dog `LEASH_WALK` kinematics.
   */
  step(dt, simT, wCtx = null, opts = {}) {
    if (this.count === 0 || !(dt>0)) return;
    this._stepTick++;
    const peds = opts.peds || null;
    const tripods = opts.tripods || null;
    const hazard = opts.hazardField || null;
    const obstacles = opts.obstacles || null;
    const roadNear = typeof opts.roadNear === 'function' ? opts.roadNear : null;
    const hasWaterCheck = !!(obstacles && typeof obstacles.isInWater === 'function');
    const camX = opts.camX ?? 0;
    const camZ = opts.camZ ?? 0;
    const rain = wCtx?.rain || 0;
    const activeR2 = (opts.activeRadius || 520) ** 2;
    const obsCheckR2 = 340 * 340;
    const _steerAnimal = (idx, ux, uz, la, rAni) => {
      if (this.steerHoldT[idx] > 0) this.steerHoldT[idx] = Math.max(0, this.steerHoldT[idx] - dt);
      const pref = this.steerHoldT[idx] > 0 ? this.steerSide[idx] : 0;
      obstacles.steerAroundStaticInto(this._steerTmp, this.posX[idx], this.posY[idx], this.posZ[idx], ux, uz, la, rAni, NaN, NaN, 0.78, pref);
      if (this._steerTmp.blocked && this._steerTmp.clearSide) {
        this.steerSide[idx] = this._steerTmp.clearSide;
        this.steerHoldT[idx] = 0.85;
      }
      return this._steerTmp;
    };
    const _guardDrySafe = (idx, preX, preZ, rAni, avoidRoad) => {
      const nx = this.posX[idx], nz = this.posZ[idx], py = this.posY[idx];
      if(this.inPrivateGarden?.(nx,nz,rAni)) {
        this.posX[idx]=preX; this.posZ[idx]=preZ;
        return false;
      }
      if (hasWaterCheck && obstacles.isInWater(nx, py, nz, rAni + 0.22) && !obstacles.isInWater(preX, py, preZ, rAni + 0.22)) {
        this.posX[idx] = preX; this.posZ[idx] = preZ;
        return false;
      }
      if (avoidRoad && roadNear && roadNear(nx, nz, -1, 0.25) && !roadNear(preX, preZ, -1, 0.25)) {
        this.posX[idx] = preX; this.posZ[idx] = preZ;
        return false;
      }
      return true;
    };

    let leashedN = 0, fleeN = 0;

    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      const ownerSlot = this.leashOwnerSlot[i];
      const isLeashed = ownerSlot >= 0 && peds && peds[ownerSlot] && peds[ownerSlot].active;
      const ddxC = this.posX[i] - camX, ddzC = this.posZ[i] - camZ;
      const d2Cam = ddxC * ddxC + ddzC * ddzC;
      const rAni = this.species[i] === ANIMAL_DOG ? 0.24 : 0.18;
      const doObs = !!(obstacles && (isLeashed || d2Cam <= obsCheckR2));

      /* Far Macro animals outside camera window step at low amortized cost */
      if (!isLeashed && this.species[i]<ANIMAL_CHICKEN) {
        if (d2Cam > activeR2 && ((i + this._stepTick) & 7) !== 0) continue;
      }
      if (!isLeashed && opts.getGroundY && this.species[i]<ANIMAL_CHICKEN)
        this.posY[i]=Math.max(.14,opts.getGroundY(this.posX[i],this.posZ[i]));

      /* 1) Check Alien Tripod pre-rift threat & disaster hazard (animals bolt/cower early!) */
      let threatX = NaN, threatZ = NaN, threatUrg = 0;
      if (tripods && tripods.length) {
        for (let ti = 0; ti < tripods.length; ti++) {
          const tr = tripods[ti];
          if (!tr) continue;
          const st = tr.rig?.state;
          const alive = st ? !st.done : !!tr.alive;
          if (!alive) continue;
          const tx = st ? st.pelvis.x : tr.x;
          const tz = st ? st.pelvis.z : tr.z;
          const d = Math.hypot(this.posX[i] - tx, this.posZ[i] - tz);
          if (d < 260) {
            threatX = tx; threatZ = tz;
            threatUrg = Math.max(threatUrg, 1.0 - d / 260);
          }
        }
      }
      const ax = this.posX[i], ay = this.posY[i], az = this.posZ[i];
      let hs = null;
      if (wCtx && typeof wCtx.sampleHazard === 'function') {
        hs = wCtx.sampleHazard(ax, ay, az, this._hazTmp);
      } else if (hazard && typeof hazard.sampleHazard === 'function') {
        hs = hazard.sampleHazard(ax, ay, az, this._hazTmp);
      } else if (hazard && typeof hazard.sampleAt === 'function') {
        hs = hazard.sampleAt(ax, az, null);
      }
      if (hs) {
        if ((hs.vaporize || 0) >= 1 || (hs.overpressure || 0) >= 0.55 || (hs.thermalFlux || 0) >= 0.95) {
          if (isLeashed) this.detachLeashWalk(i);
          this.alive[i] = 0;
          this.speed[i] = 0;
          continue;
        }
        const mmi = hs.mmi || 0;
        const vPull = hs.vortexPull || 0;
        if (threatUrg < 0.25 && ((hs.overpressure || 0) > 0.04 || (hs.thermalFlux || hs.thermal || 0) > 0.05 || (hs.fireHeat || 0) > 0.12 || mmi >= 4.8 || (hs.shaking || 0) > 0.12 || vPull > 0.12)) {
          const sx = Number.isFinite(hs.vortexX) && vPull > 0.12 ? hs.vortexX : (Number.isFinite(hs.sourceX) ? hs.sourceX : (hs.srcX ?? (ax + 1)));
          const sz = Number.isFinite(hs.vortexZ) && vPull > 0.12 ? hs.vortexZ : (Number.isFinite(hs.sourceZ) ? hs.sourceZ : (hs.srcZ ?? az));
          threatX = sx;
          threatZ = sz;
          threatUrg = 0.9;
        }
      }

      if (this.species[i]>=ANIMAL_CHICKEN) {
        const yard=this.yards.get(i);
        const {bed,c,s,runX,span,rear}=yard;
        const hour=wCtx?.hour??10;
        const shelter=rain>.25 || hour<5.5 || hour>=18.5 || threatUrg>.12;
        this.stateT[i]-=dt;
        if(shelter) {
          if(this.state[i]!==ANIMAL_ST_SHELTER)
            yard.throughDoor=(ax-bed.cx)*s+(az-bed.cz)*c<bed.depth/2-3.5;
          this.targetX[i]=this.homeX[i]; this.targetZ[i]=this.homeZ[i];
          this.state[i]=ANIMAL_ST_SHELTER;
        } else if(this.state[i]===ANIMAL_ST_SHELTER || this.stateT[i]<=0) {
          yard.throughDoor=this.state[i]===ANIMAL_ST_SHELTER &&
            (ax-bed.cx)*s+(az-bed.cz)*c>bed.depth/2-3.5;
          const visit=rear && hash01(i+this._stepTick,84)<.40;
          const u=visit ? (rear==='pond'?Math.sign(runX)*.61:(yard.slot-((bed.birds??2)-1)/2)*.53)
            : runX+(hash01(i+this._stepTick,29)-.5)*(span-.76);
          const v=visit ? -bed.depth/2+(rear==='pond'?3.27:2.96)
            : bed.depth/2-3.85-hash01(i+this._stepTick,75)*(bed.depth-(rear?7.65:4.65));
          this.targetX[i]=bed.cx+c*u+s*v; this.targetZ[i]=bed.cz-s*u+c*v;
          this.state[i]=ANIMAL_ST_ROAM;
          this.stateT[i]=18;
        }
        // Approach the deck straight on, clear of the corner posts and feeder.
        const dx=(yard.throughDoor?this.homeX[i]-s*1.8:this.targetX[i])-ax;
        const dz=(yard.throughDoor?this.homeZ[i]-c*1.8:this.targetZ[i])-az;
        const d=Math.hypot(dx,dz);
        if(yard.throughDoor && d<=.04) { yard.throughDoor=false; continue; }
        if(d>.04 && (shelter || this.state[i]===ANIMAL_ST_ROAM)) {
          const step=Math.min(d,dt*(shelter?1.28:.54));
          this.posX[i]+=dx*step/d; this.posZ[i]+=dz*step/d;
          this.yaw[i]=Math.atan2(-dz,dx); this.speed[i]=step/dt;
          const localZ=(this.posX[i]-bed.cx)*s+(this.posZ[i]-bed.cz)*c;
          this.posY[i]=(opts.getGroundY?.(this.posX[i],this.posZ[i])??0)+.16*clamp((localZ-bed.depth/2+3.30)/.3,0,1);
        } else {
          this.speed[i]=0;
          if(!shelter && this.state[i]===ANIMAL_ST_ROAM) {
            if(rear && (ax-bed.cx)*s+(az-bed.cz)*c<3.6-bed.depth/2)
              this.yaw[i]=Math.atan2(c,-s);
            this.state[i]=ANIMAL_ST_SNIFF; this.stateT[i]=1.2+3*hash01(i+this._stepTick,17);
          }
        }
        continue;
      }
      if (threatUrg > 0.12) {
        if (isLeashed) this.leashOwnerSlot[i] = -1;
        this.state[i] = threatUrg > 0.65 && this.species[i] === ANIMAL_CAT ? ANIMAL_ST_COWER : ANIMAL_ST_FLEE;
        fleeN++;
        if (this.state[i] === ANIMAL_ST_FLEE) {
          let fx = this.posX[i] - threatX, fz = this.posZ[i] - threatZ;
          const fl = Math.hypot(fx, fz) || 1;
          fx /= fl; fz /= fl;
          if (doObs && typeof obstacles.steerAroundStaticInto === 'function') {
            const stRes = _steerAnimal(i, fx, fz, 2.2, rAni);
            fx = stRes.dirX; fz = stRes.dirZ;
          }
          const preX = this.posX[i], preZ = this.posZ[i];
          const spd = this.species[i] === ANIMAL_DOG ? 4.4 : 4.8;
          this.posX[i] += fx * spd * dt;
          this.posZ[i] += fz * spd * dt;
          _guardDrySafe(i, preX, preZ, rAni, false);
          this.yaw[i] = Math.atan2(-fz, fx);
          this.speed[i] = spd;
        } else {
          this.speed[i] = 0;
        }
        if (doObs) {
          const preX = this.posX[i], preZ = this.posZ[i];
          if (obstacles.resolveStaticPoint(this.posX[i], this.posY[i], this.posZ[i], rAni, this._obsHitTmp, false).hit) {
            this.posX[i] = this._obsHitTmp.x; this.posZ[i] = this._obsHitTmp.z; this.obsOverlapsResolved++;
            _guardDrySafe(i, preX, preZ, rAni, false);
          }
          if (obstacles.resolveVehicleObbPoint?.(this.posX[i], this.posY[i], this.posZ[i], rAni + 0.06, this._vehHitTmp).hit) {
            this.posX[i] = this._vehHitTmp.x; this.posZ[i] = this._vehHitTmp.z;
          }
        }
        continue;
      }

      /* 2) Coupled Owner-Dog LEASH_WALK (hard <= 1.65 m constraint + sniffing stops + zero prop/shrub/water clip!) */
      if (isLeashed) {
        const owner = peds[ownerSlot];
        if (owner.st === 'inside_portal' || owner.st === 'in_vehicle' || owner.st === 'riding_tj' || owner.st === 'riding_rail'
            || owner.st === 'elev_climb_in' || owner.st === 'elev_climb_out' || owner.st === 'casualty') {
          this.detachLeashWalk(i);
          if (owner._leashDogId === i) owner._leashDogId = -1;
          continue;
        }
        this.stateT[i] -= dt;
        const sniff = this.stateT[i] < 0 && this.stateT[i] > -2.4 && (owner.mv || 0) < 0.4;
        if (this.stateT[i] <= -2.4) this.stateT[i] = 8.0 + hash01(i, this._stepTick) * 14.0;
        stepLeashCoupling(
          this.posX[i], this.posZ[i], this.yaw[i],
          owner.x, owner.z, owner.yaw || 0, owner.v || 1.2,
          dt, sniff, this._leashTmp
        );
        let lx = this._leashTmp.x, lz = this._leashTmp.z;
        const ly = owner.y || 0.20;
        if (hasWaterCheck && obstacles.isInWater(lx, ly, lz, rAni + 0.22)) {
          lx = owner.x; lz = owner.z;
        }
        if (doObs) {
          if (obstacles.resolveStaticPoint(lx, ly, lz, rAni, this._obsHitTmp, false).hit) {
            if (!hasWaterCheck || !obstacles.isInWater(this._obsHitTmp.x, ly, this._obsHitTmp.z, rAni + 0.22)) {
              lx = this._obsHitTmp.x; lz = this._obsHitTmp.z; this.obsOverlapsResolved++;
            }
          }
          if (obstacles.resolveVehicleObbPoint?.(lx, ly, lz, rAni + 0.06, this._vehHitTmp).hit) {
            lx = this._vehHitTmp.x; lz = this._vehHitTmp.z;
          }
        }
        this.posX[i] = lx;
        this.posZ[i] = lz;
        this.posY[i] = ly;
        this.yaw[i] = this._leashTmp.yaw;
        this.speed[i] = this._leashTmp.speed;
        this.state[i] = ANIMAL_ST_LEASH_WALK;
        leashedN++;
        continue;
      }

      /* 3) Heavy rain sheltering (cats retreat under eaves/home immediately) */
      if (rain > 0.25) {
        const hx = this.homeX[i] - this.posX[i], hz = this.homeZ[i] - this.posZ[i];
        const hd = Math.hypot(hx, hz);
        if (hd > 1.4) {
          let ux = hx / hd, uz = hz / hd;
          if (doObs && typeof obstacles.steerAroundStaticInto === 'function') {
            const stRes = _steerAnimal(i, ux, uz, Math.min(2.0, hd), rAni);
            ux = stRes.dirX; uz = stRes.dirZ;
          }
          const preX = this.posX[i], preZ = this.posZ[i];
          const spd = 2.6;
          this.posX[i] += ux * Math.min(hd, spd * dt);
          this.posZ[i] += uz * Math.min(hd, spd * dt);
          _guardDrySafe(i, preX, preZ, rAni, false);
          this.yaw[i] = Math.atan2(-uz, ux);
          this.speed[i] = spd;
          this.state[i] = ANIMAL_ST_SHELTER;
        } else {
          this.speed[i] = 0;
          this.state[i] = ANIMAL_ST_SHELTER;
        }
        if (doObs) {
          const preX = this.posX[i], preZ = this.posZ[i];
          if (obstacles.resolveStaticPoint(this.posX[i], this.posY[i], this.posZ[i], rAni, this._obsHitTmp, false).hit) {
            this.posX[i] = this._obsHitTmp.x; this.posZ[i] = this._obsHitTmp.z; this.obsOverlapsResolved++;
            _guardDrySafe(i, preX, preZ, rAni, false);
          }
        }
        continue;
      }

      /* 4) Autonomous territory roam / sniff / rest lifecycle with hysteretic vegetation/wall/water/road avoidance */
      this.stateT[i] -= dt;
      if (this.state[i] === ANIMAL_ST_ROAM || this.state[i] === ANIMAL_ST_PLAY) {
        const dx = this.targetX[i] - this.posX[i], dz = this.targetZ[i] - this.posZ[i];
        const d = Math.hypot(dx, dz);
        if (d < 0.65 || this.stateT[i] <= 0) {
          const rNext = hash01(i + this._stepTick, 17);
          this.state[i] = rNext < 0.45 ? ANIMAL_ST_SNIFF : ANIMAL_ST_REST;
          this.stateT[i] = 3.5 + hash01(i + this._stepTick, 23) * 9.0;
          this.speed[i] = 0;
        } else {
          let ux = dx / d, uz = dz / d;
          if (doObs && typeof obstacles.steerAroundStaticInto === 'function') {
            const stRes = _steerAnimal(i, ux, uz, Math.min(2.0, d), rAni);
            ux = stRes.dirX; uz = stRes.dirZ;
          }
          const preX = this.posX[i], preZ = this.posZ[i];
          const spd = this.species[i] === ANIMAL_DOG ? 1.55 : 1.05;
          const stepD = Math.min(d, spd * dt);
          this.posX[i] += ux * stepD;
          this.posZ[i] += uz * stepD;
          if (!_guardDrySafe(i, preX, preZ, rAni, true)) {
            this.state[i] = ANIMAL_ST_SNIFF;
            this.stateT[i] = 1.8;
            this.speed[i] = 0;
          } else {
            this.yaw[i] = Math.atan2(-uz, ux);
            this.speed[i] = spd;
          }
        }
      } else {
        this.speed[i] = 0;
        if (this.stateT[i] <= 0) {
          let tx = this.homeX[i], tz = this.homeZ[i];
          const baseAng = hash01(i + this._stepTick, 37) * Math.PI * 2;
          const rTerr = 3.0 + hash01(i + this._stepTick, 41) * (this.species[i] === ANIMAL_DOG ? 16.0 : 22.0);
          for (let tries = 0; tries < 4; tries++) {
            const ang = baseAng + tries * 1.5708;
            let cx = this.homeX[i] + Math.cos(ang) * rTerr;
            let cz = this.homeZ[i] + Math.sin(ang) * rTerr;
            if (doObs && obstacles.resolveStaticPoint(cx, this.posY[i], cz, rAni + 0.1, this._obsHitTmp, false).hit) {
              cx = this._obsHitTmp.x; cz = this._obsHitTmp.z;
            }
            const wet = hasWaterCheck && obstacles.isInWater(cx, this.posY[i], cz, rAni + 0.25);
            const onRd = roadNear && roadNear(cx, cz, -1, 0.30);
            if (!wet && !onRd && !this.inPrivateGarden?.(cx,cz,rAni)) { tx = cx; tz = cz; break; }
          }
          this.targetX[i] = tx;
          this.targetZ[i] = tz;
          this.state[i] = ANIMAL_ST_ROAM;
          this.stateT[i] = 6.0 + hash01(i + this._stepTick, 47) * 14.0;
        }
      }
      if (doObs) {
        const preX = this.posX[i], preZ = this.posZ[i];
        if (obstacles.resolveStaticPoint(this.posX[i], this.posY[i], this.posZ[i], rAni, this._obsHitTmp, false).hit) {
          this.posX[i] = this._obsHitTmp.x; this.posZ[i] = this._obsHitTmp.z; this.obsOverlapsResolved++;
          _guardDrySafe(i, preX, preZ, rAni, false);
        }
        if (obstacles.resolveVehicleObbPoint?.(this.posX[i], this.posY[i], this.posZ[i], rAni + 0.06, this._vehHitTmp).hit) {
          this.posX[i] = this._vehHitTmp.x; this.posZ[i] = this._vehHitTmp.z;
        }
      }
    }

    this.leashedCount = leashedN;
    this.fleeingCount = fleeN;
  }

  getAudit() {
    return {
      totalAnimals: this.count,
      cats: this.catCount,
      dogs: this.dogCount,
      geese:this.gooseCount,chickens:this.chickenCount,
      alleySpawns:this.alleyCount,
      residentialSpawns:this.streetCount,
      leashedWalks: this.leashedCount,
      fleeing: this.fleeingCount,
      obsOverlapsResolved: this.obsOverlapsResolved,
    };
  }
}

export function createAnimalLedger(opts = {}) {
  return new AnimalPopulationLedger(opts);
}

/* ============================================================================
 * SCULPTED 3D QUADRUPED GEOMETRY & CONSOLIDATED 'bird2' FAUNA SHADER (+0 KEYS)
 * ============================================================================ */

function _tagQuadPart(raw, partId) {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(partId), 1));
  return g;
}

/**
 * Build sculpted 3D quadruped geometry (nose +X, up +Y, paws at y = 0).
 * Part IDs: 0 = torso, 1 = FL+RR diagonal legs, 2 = FR+RL diagonal legs, 3 = head/ears/snout, 4 = tail.
 */
export { buildPoultryGeometry as buildChickenGeometry } from '../world/assets/poultry.js';

export function buildQuadrupedGeometry() {
  const parts = [];
  // Torso barrel
  const body = new THREE.CapsuleGeometry(0.115, 0.34, 3, 7);
  body.rotateZ(Math.PI * 0.5);
  body.translate(0, 0.28, 0);
  parts.push(_tagQuadPart(body, 0));

  // Neck + sculpted head + snout + twin pointed ears (part 3)
  const neck = new THREE.CylinderGeometry(0.065, 0.085, 0.14, 6);
  neck.rotateZ(-0.42);
  neck.translate(0.22, 0.36, 0);
  parts.push(_tagQuadPart(neck, 3));

  const head = new THREE.SphereGeometry(0.095, 7, 6);
  head.scale(1.18, 0.94, 0.92);
  head.translate(0.30, 0.43, 0);
  parts.push(_tagQuadPart(head, 3));

  const snout = new THREE.BoxGeometry(0.10, 0.055, 0.065);
  snout.translate(0.39, 0.405, 0);
  parts.push(_tagQuadPart(snout, 3));

  for (const sd of [-1, 1]) {
    const ear = new THREE.ConeGeometry(0.032, 0.085, 4);
    ear.translate(0.28, 0.52, sd * 0.055);
    parts.push(_tagQuadPart(ear, 3));
  }

  // 4 legs split into diagonal gait pairs (part 1: FL + RR, part 2: FR + RL)
  const legs = [
    [0.16,  0.072, 1],
    [-0.17, -0.072, 1],
    [0.16, -0.072, 2],
    [-0.17,  0.072, 2],
  ];
  for (let i = 0; i < legs.length; i++) {
    const [lx, lz, pt] = legs[i];
    const leg = new THREE.CylinderGeometry(0.032, 0.024, 0.24, 5);
    leg.translate(lx, 0.12, lz);
    parts.push(_tagQuadPart(leg, pt));
  }

  // Upright/wagging tail (part 4)
  const tail = new THREE.CylinderGeometry(0.018, 0.026, 0.26, 5);
  tail.rotateZ(0.55);
  tail.translate(-0.27, 0.38, 0);
  parts.push(_tagQuadPart(tail, 4));

  return mergeGeometries(parts);
}

/**
 * Consolidated `'bird2'` material supporting BOTH existing birds (`aB.w < 1.5`)
 * AND sculpted 3D quadrupeds (`aB.w = 2` cat, `aB.w = 3` dog) with ZERO new `patch()` keys!
 */
export function createConsolidatedFaunaMaterial(patch, rep) {
  return patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, side: THREE.DoubleSide }), 'bird2', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute float aPart; attribute vec4 aB; varying float vPart; varying float vSp; varying float vSeed;');
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vPart = aPart; vSp = aB.w; vSeed = aB.x;
      if (aB.w < 1.5) {
        float fl = aB.y * (0.55 + 0.45 * smoothstep(-0.4, 0.4, sin(uTime * 0.35 + aB.x * 3.0)));
        float a1 = sin(uTime * aB.z + aB.x) * 0.8 * fl + 0.14, a2 = sin(uTime * aB.z + aB.x - 0.9) * 0.6 * fl + 0.06 - (1.0 - fl) * 0.1;
        if (aPart > 0.5 && aPart < 2.5) {
          float sd = sign(position.x);
          vec2 r = vec2(abs(position.x) - 0.07, position.y - 0.02);
          if (aPart > 1.5) { vec2 e = vec2(0.38, 0.01), d = r - e; d = vec2(d.x * cos(a2) - d.y * sin(a2), d.x * sin(a2) + d.y * cos(a2)); r = e + d; }
          r = vec2(r.x * cos(a1) - r.y * sin(a1), r.x * sin(a1) + r.y * cos(a1));
          transformed.x = sd * (0.07 + r.x); transformed.y = 0.02 + r.y;
        }
        transformed.y += aPart < 0.5 ? -sin(uTime * aB.z + aB.x) * 0.02 * fl : 0.0;
      } else {
        float gaitAmp = clamp(aB.y, 0.0, 1.0);
        float phase = uTime * max(3.5, aB.z) + aB.x * 6.283;
        float sw = sin(phase) * 0.46 * gaitAmp;
        if (aPart > 0.5 && aPart < 2.5) {
          float sgn = aPart < 1.5 ? 1.0 : -1.0;
          float ang = sw * sgn;
          float pivotY = 0.24;
          float dy = transformed.y - pivotY;
          float cx = cos(ang), sx = sin(ang);
          transformed.x += -dy * sx;
          transformed.y = pivotY + dy * cx;
        } else if (aB.w>3.5) {
          if (aPart==3.0 || aPart>4.5) {
            float dip = aB.z>0.0 ? pow(max(0.,sin(phase)),3.) : 0.;
            float bend = dip * (aB.w>8.5 ? 1.12 : 1.56) + .035*sin(phase*.72);
            vec2 q = transformed.xy-vec2(.048,.226);
            transformed.xy = vec2(.048,.226)+mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*q;
          }
        } else if (aPart > 3.5) {
          transformed.z += sin(uTime * (aB.w > 2.5 ? 9.5 : 3.2) + aB.x * 11.0) * (aB.w > 2.5 ? 0.085 : 0.045);
        } else {
          transformed.y += abs(sin(phase)) * 0.018 * gaitAmp;
        }
      }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vPart; varying float vSp; varying float vSeed;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      if (vSp < 1.5) {
        vec3 pg = vPart < 0.5 ? vec3(0.50, 0.52, 0.56) : vPart < 1.5 ? vec3(0.62, 0.64, 0.67) : vPart < 2.5 ? vec3(0.30, 0.31, 0.34) : vPart < 3.5 ? vec3(0.36, 0.40, 0.42) : vec3(0.34, 0.35, 0.38);
        vec3 kt = vPart < 0.5 ? vec3(0.50, 0.24, 0.12) : vPart < 1.5 ? vec3(0.56, 0.27, 0.13) : vPart < 2.5 ? vec3(0.14, 0.09, 0.07) : vPart < 3.5 ? vec3(0.93, 0.91, 0.86) : vec3(0.58, 0.31, 0.16);
        diffuseColor.rgb = pow(mix(pg, kt, vSp), vec3(2.2)) * (gl_FrontFacing ? 1.0 : 0.82);
      } else {
        float isDog = step(2.5, vSp);
        float h = fract(vSeed);
        vec3 catC = h < 0.32 ? vec3(0.82, 0.46, 0.16) : h < 0.58 ? vec3(0.16, 0.16, 0.18) : h < 0.80 ? vec3(0.76, 0.72, 0.66) : vec3(0.46, 0.44, 0.42);
        vec3 dogC = h < 0.34 ? vec3(0.76, 0.56, 0.28) : h < 0.62 ? vec3(0.38, 0.26, 0.16) : h < 0.84 ? vec3(0.18, 0.16, 0.15) : vec3(0.84, 0.80, 0.72);
        vec3 coat = mix(catC, dogC, isDog);
        if (vSp>3.5) {
          coat = vSp<4.5 ? vec3(.72,.44,.23) : vSp<5.5 ? vec3(.62,.245,.082) :
            vSp<6.5 ? vec3(.109,.136,.143) : vSp<7.5 ? vec3(.84,.64,.41) :
            vSp<8.5 ? vec3(.80,.766,.69) : vec3(.923,.909,.845);
          coat*=.89+.14*h;
          if(vPart==4. && vSp>4.5 && vSp<5.5) coat=vec3(.13,.25,.22);
          if(vPart==3. && vSp>7.5 && vSp<8.5) coat*=.42;
          if (vPart==4.) coat*=vSp>8.5?.94:.65;
          if (vPart==1. || vPart==2. || vPart==5.) coat=vec3(.96,.63,.18);
          if (vPart==6.) coat=vec3(.85,.12,.07);
          if (vPart==7.) coat=vec3(.04);
        }
        if (vPart > 0.5 && vPart < 2.5) coat *= 0.82;
        diffuseColor.rgb = pow(coat, vec3(2.2));
      }`);
  });
}
