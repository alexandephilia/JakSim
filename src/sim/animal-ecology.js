/**
 * Persistent Jakarta Animal Ecology: cats & dogs, coupled leash walks and
 * sculpted quadruped fauna (JakSim).
 *
 * A deterministic SoA population ledger (2,400 desktop / 800 mobile) seeded
 * from the citywide affordance registry: strays anchor on markets, parks,
 * mosques and kampung homes; owned dogs anchor on households that actually
 * own a dog (`HH_HAS_DOG`) and can be coupled to a pedestrian for a
 * LEASH_WALK with a hard inextensible-leash constraint (<= 1.65 m).
 * Behaviour is a small honest state machine (ROAM / REST / SHELTER / FLEE /
 * COWER / LEASH_WALK) driven by rain, time of day and disaster fields:
 * animals near an Alien Tripod bolt or cower, animals in heavy rain seek
 * shelter, and nobody walks through a building polygon or a live vehicle
 * OBB when the obstacle index is bound.
 *
 * Rendering reuses the existing consolidated 'bird2' material program
 * (birds + quadrupeds, zero new patch keys): per-instance `aB` carries
 * (coatSeed, gaitSpeedK, gaitFreq, speciesCode) and per-vertex `aPart`
 * selects body/head/leg/tail/wing shading and gait deformation.
 *
 * Deterministic: zero Math.random(), all variation from seeded hashes.
 */

import * as THREE from 'three';

export const ANIMAL_CAT = 0;
export const ANIMAL_DOG = 1;
export const ANIMAL_SPECIES_NAMES = Object.freeze(['cat', 'dog']);

export const ANIMAL_ST_ROAM       = 0;
export const ANIMAL_ST_REST       = 1;
export const ANIMAL_ST_SHELTER    = 2;
export const ANIMAL_ST_FLEE       = 3;
export const ANIMAL_ST_COWER      = 4;
export const ANIMAL_ST_LEASH_WALK = 5;
export const ANIMAL_STATE_NAMES = Object.freeze([
  'ROAM', 'REST', 'SHELTER', 'FLEE', 'COWER', 'LEASH_WALK',
]);

export const DEFAULT_DESKTOP_ANIMALS = 2400;
export const DEFAULT_MOBILE_ANIMALS  = 800;
export const MAX_LEASH_LENGTH_M = 1.65;

function _hash01(seed, salt) {
  let x = ((seed | 0) ^ Math.imul((salt | 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

function _clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function _wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Inextensible leash coupling for one dog.
 *
 * The dog wants to trot at a heel offset beside/behind the owner
 * (side chosen deterministically by `sideSign`), sniffing pauses aside.
 * Whatever the desired point, the result is projected onto the disc of
 * radius MAX_LEASH_LENGTH_M around the owner's hand anchor: the leash
 * can go slack, it can never stretch. Writes {x,z,yaw,speed,dist} into
 * `out` (dist = final hand-to-collar distance, guaranteed <= 1.65 m).
 */
export function stepLeashCoupling(
  ownerX, ownerZ, ownerYaw,
  dogX, dogZ, dogYaw, leashLenM, dt, sniffing, out,
) {
  const leashR = Math.min(MAX_LEASH_LENGTH_M,
    Number.isFinite(leashLenM) && leashLenM > 0.2 ? leashLenM : MAX_LEASH_LENGTH_M);
  /* Hand anchor: slightly ahead-right of the owner, matching the
     UPPER_DOG_LEASH hand pose used by the pedestrian renderer. */
  const fx = Math.cos(ownerYaw), fz = -Math.sin(ownerYaw);
  const rx = -fz, rz = fx; // right vector in XZ
  const handX = ownerX + fx * 0.25 + rx * 0.22;
  const handZ = ownerZ + fz * 0.25 + rz * 0.22;

  /* Desired heel point: beside the owner, a touch behind the hand,
     with a gentle deterministic weave so the dog does not rail-track. */
  const weave = Math.sin((dogX + dogZ) * 0.35) * 0.18;
  let wantX = ownerX + fx * (0.55 + weave) + rx * 0.62;
  let wantZ = ownerZ + fz * (0.55 + weave) + rz * 0.62;
  if (sniffing) {
    /* Sniff stop: dog plants at a nearby point while the owner waits;
       the leash projection below still bounds the distance. */
    wantX = dogX + fx * 0.05;
    wantZ = dogZ + fz * 0.05;
  }

  /* Dog trots toward the heel point at a speed that catches up when
     lagging but never teleports: capped trot + owner-speed matching. */
  const dx = wantX - dogX, dz = wantZ - dogZ;
  const dWant = Math.hypot(dx, dz);
  const maxStep = 3.2 * Math.max(0, dt); // capped trot; projection bounds the rest
  let nx = dogX, nz = dogZ;
  if (dWant > 1e-4) {
    const step = Math.min(dWant, maxStep);
    nx += (dx / dWant) * step;
    nz += (dz / dWant) * step;
  }

  /* Hard inextensibility projection onto the leash disc. */
  let lx = nx - handX, lz = nz - handZ;
  let dist = Math.hypot(lx, lz);
  if (dist > leashR) {
    const k = leashR / dist;
    nx = handX + lx * k;
    nz = handZ + lz * k;
    lx = nx - handX; lz = nz - handZ;
    dist = leashR;
  }

  const moved = Math.hypot(nx - dogX, nz - dogZ);
  out.x = nx;
  out.z = nz;
  out.dist = dist;
  /* Cap reported gait speed: a constraint-projection snap (attach) is
     not locomotion and must not spin the gait shader. */
  out.speed = dt > 0 ? Math.min(6, moved / dt) : 0;
  if (moved > 0.002) {
    const targetYaw = Math.atan2(-(nz - dogZ), nx - dogX);
    const turn = _clamp(_wrapAngle(targetYaw - dogYaw), -6 * dt, 6 * dt);
    out.yaw = dogYaw + turn;
  } else {
    out.yaw = dogYaw;
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * AnimalPopulationLedger
 * ------------------------------------------------------------------ */
export class AnimalPopulationLedger {
  constructor({ capacity = DEFAULT_DESKTOP_ANIMALS } = {}) {
    this.capacity = Math.max(16, capacity | 0);
    const n = this.capacity;
    this.count = 0;
    this.species = new Uint8Array(n);
    this.state = new Uint8Array(n);
    this.alive = new Uint8Array(n);
    this.posX = new Float32Array(n);
    this.posY = new Float32Array(n).fill(0.2);
    this.posZ = new Float32Array(n);
    this.homeX = new Float32Array(n);
    this.homeZ = new Float32Array(n);
    this.yaw = new Float32Array(n);
    this.speed = new Float32Array(n);
    this.scale = new Float32Array(n).fill(1);
    this.coatSeed = new Float32Array(n);
    this.ownerCid = new Int32Array(n).fill(-1);
    this.leashOwnerSlot = new Int32Array(n).fill(-1);
    this._goalX = new Float32Array(n);
    this._goalZ = new Float32Array(n);
    this._stateT = new Float32Array(n);
    this._fleeX = new Float32Array(n);
    this._fleeZ = new Float32Array(n);
    this._sniffT = new Float32Array(n);

    this.cats = 0;
    this.dogs = 0;
    this.leashedCount = 0;
    this._obstacles = null;
    this._inBld = null;
    this._roadNear = null;
    this._stepCount = 0;
    this._leashOut = { x: 0, z: 0, yaw: 0, speed: 0, dist: 0 };
    this._vehOut = { hit: false, x: 0, z: 0, vehSpeed: 0, pushX: 0, pushZ: 0 };
  }

  /**
   * Seed cats/dogs from the affordance registry. Anchors prefer places
   * Jakarta strays actually gather (market, park, mosque, cafe, PKL,
   * minimarket, home/apartment); owned dogs bind to dog-owning
   * households when a citizen ledger is supplied. Spawn points are
   * pushed out of buildings/roads when those probes are bound.
   */
  seedCitywide(registry, citizenLedger = null, opts = {}) {
    if (opts.obstacles) this._obstacles = opts.obstacles;
    if (opts.inBld) this._inBld = opts.inBld;
    if (opts.roadNear) this._roadNear = opts.roadNear;
    const target = Math.min(this.capacity, opts.count ?? this.capacity);
    const items = registry?.items || [];
    const anchors = [];
    const homes = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it || !Number.isFinite(it.x) || !Number.isFinite(it.z) || it.destroyed) continue;
      if (it.kind === 'home' || it.kind === 'apartment') homes.push(it);
      else if (it.kind === 'market' || it.kind === 'park' || it.kind === 'mosque'
        || it.kind === 'cafe' || it.kind === 'pkl' || it.kind === 'minimarket'
        || it.kind === 'ruko' || it.kind === 'mall') anchors.push(it);
    }
    const pool = anchors.length ? anchors : items;
    /* Dog-owning households (HH_HAS_DOG = 1<<3 in citizen-ledger.js). */
    const dogHouseholds = [];
    const hh = citizenLedger?.households;
    if (hh && hh.count && registry) {
      for (let h = 0; h < hh.count && dogHouseholds.length < target; h++) {
        if (hh.flags && (hh.flags[h] & 8) && hh.homeAffId[h] >= 0) dogHouseholds.push(h);
      }
    }

    this.count = target;
    this.cats = 0; this.dogs = 0; this.leashedCount = 0;
    let dogHhCursor = 0;
    for (let i = 0; i < target; i++) {
      const h1 = _hash01(i, 17), h2 = _hash01(i, 29), h3 = _hash01(i, 43), h4 = _hash01(i, 59);
      /* ~62% cats / 38% dogs (2,400 desktop -> ~1,490 cats, ~910 dogs). */
      const isDog = h1 >= 0.62;
      this.species[i] = isDog ? ANIMAL_DOG : ANIMAL_CAT;
      if (isDog) this.dogs++; else this.cats++;
      this.alive[i] = 1;
      this.state[i] = h4 < 0.35 ? ANIMAL_ST_REST : ANIMAL_ST_ROAM;
      this._stateT[i] = 4 + h2 * 40;
      this.leashOwnerSlot[i] = -1;
      this.ownerCid[i] = -1;
      this.speed[i] = 0;
      this.scale[i] = isDog ? 0.85 + h3 * 0.45 : 0.8 + h3 * 0.35;
      this.coatSeed[i] = h2 * 6.2831853;
      this.yaw[i] = h4 * Math.PI * 2;

      let ax = 0, az = 0, ay = 0.2;
      if (isDog && dogHhCursor < dogHouseholds.length) {
        const hIdx = dogHouseholds[dogHhCursor++];
        const homeAff = registry.items[hh.homeAffId[hIdx]];
        if (homeAff) {
          ax = homeAff.x; az = homeAff.z; ay = homeAff.y ?? 0.2;
          this.ownerCid[i] = hIdx;
          if (hh.petAnimalId && hh.petAnimalId[hIdx] < 0) hh.petAnimalId[hIdx] = i;
        }
      }
      if (ax === 0 && az === 0 && pool.length) {
        const src = (!isDog && homes.length && h3 < 0.4)
          ? homes[Math.floor(h2 * homes.length) % homes.length]
          : pool[Math.floor(h2 * pool.length) % pool.length];
        ax = src.x; az = src.z; ay = src.y ?? 0.2;
      }
      /* Scatter around the anchor on a deterministic ring, then reject
         points inside buildings / on carriageways with a few retries. */
      let px = ax, pz = az;
      for (let attempt = 0; attempt < 6; attempt++) {
        const ang = _hash01(i, 71 + attempt) * Math.PI * 2;
        const rad = 3 + _hash01(i, 83 + attempt) * (isDog ? 26 : 18);
        px = ax + Math.cos(ang) * rad;
        pz = az + Math.sin(ang) * rad;
        if (this._pointBlocked(px, pz)) continue;
        break;
      }
      this.posX[i] = px; this.posZ[i] = pz; this.posY[i] = ay;
      this.homeX[i] = px; this.homeZ[i] = pz;
      this._goalX[i] = px; this._goalZ[i] = pz;
    }
    return { count: this.count, cats: this.cats, dogs: this.dogs };
  }

  _pointBlocked(x, z) {
    if (this._inBld && this._inBld(x, z, 0.4)) return true;
    if (this._roadNear && this._roadNear(x, z, -1, 0.3)) return true;
    if (this._obstacles?.isInsideBuilding && this._obstacles.isInsideBuilding(x, 0.2, z)) return true;
    return false;
  }

  /* ---------------- leash binding ---------------- */

  attachLeashWalk(animalId, ownerSlot, ownerX, ownerZ, ownerYaw = 0) {
    if (animalId < 0 || animalId >= this.count) return false;
    if (this.species[animalId] !== ANIMAL_DOG || !this.alive[animalId]) return false;
    if (this.leashOwnerSlot[animalId] >= 0) return false;
    const dx = this.posX[animalId] - ownerX, dz = this.posZ[animalId] - ownerZ;
    if (dx * dx + dz * dz > 40 * 40) return false; // dog must be nearby, no teleport-bonding
    this.leashOwnerSlot[animalId] = ownerSlot;
    this.state[animalId] = ANIMAL_ST_LEASH_WALK;
    this._sniffT[animalId] = 0;
    this.leashedCount++;
    /* Snap only inside the leash disc if the dog was at its edge. */
    stepLeashCoupling(ownerX, ownerZ, ownerYaw,
      this.posX[animalId], this.posZ[animalId], this.yaw[animalId],
      MAX_LEASH_LENGTH_M, 0.5, false, this._leashOut);
    this.posX[animalId] = this._leashOut.x;
    this.posZ[animalId] = this._leashOut.z;
    return true;
  }

  detachLeashWalk(animalId) {
    if (animalId < 0 || animalId >= this.count) return false;
    if (this.leashOwnerSlot[animalId] < 0) return false;
    this.leashOwnerSlot[animalId] = -1;
    if (this.state[animalId] === ANIMAL_ST_LEASH_WALK) {
      this.state[animalId] = ANIMAL_ST_ROAM;
      this._stateT[animalId] = 6;
      this.homeX[animalId] = this.posX[animalId];
      this.homeZ[animalId] = this.posZ[animalId];
    }
    this.leashedCount = Math.max(0, this.leashedCount - 1);
    return true;
  }

  /** Pedestrian slot was removed (swap-pop): release its dog. */
  detachOwnerSlot(ownerSlot) {
    for (let i = 0; i < this.count; i++) {
      if (this.leashOwnerSlot[i] === ownerSlot) this.detachLeashWalk(i);
    }
  }

  /** Pedestrian array swap-pop moved a ped from `fromSlot` to `toSlot`. */
  onOwnerSlotSwapped(fromSlot, toSlot) {
    for (let i = 0; i < this.count; i++) {
      if (this.leashOwnerSlot[i] === fromSlot) this.leashOwnerSlot[i] = toSlot;
    }
  }

  resetDisasters() {
    for (let i = 0; i < this.count; i++) {
      if (this.state[i] === ANIMAL_ST_FLEE || this.state[i] === ANIMAL_ST_COWER) {
        this.state[i] = ANIMAL_ST_ROAM;
        this._stateT[i] = 5;
      }
      if (!this.alive[i]) this.alive[i] = 1;
    }
  }

  /* ---------------- simulation step ---------------- */

  /**
   * Advance the ecology by `dt`. `wCtx` carries hour/rain; `env` carries
   * live couplings: {peds, tripods, hazardField, obstacles, inBld,
   * roadNear, camX, camZ, activeRadius}. Far animals still age their
   * state timers cheaply; full steering runs inside the active radius
   * (and always for leashed/fleeing animals).
   */
  step(dt, simT, wCtx = {}, env = {}) {
    if (dt <= 0 || this.count === 0) return;
    const stepDt = Math.min(dt, 0.5);
    this._stepCount++;
    if (env.obstacles) this._obstacles = env.obstacles;
    if (env.inBld) this._inBld = env.inBld;
    if (env.roadNear) this._roadNear = env.roadNear;
    const hour = wCtx.hour ?? 9;
    const rain = _clamp(wCtx.rain ?? 0, 0, 1);
    const peds = env.peds || null;
    const tripods = env.tripods || null;
    const camX = env.camX ?? 0, camZ = env.camZ ?? 0;
    const activeR = env.activeRadius ?? 480;
    const activeR2 = activeR * activeR;
    const nightK = (hour < 5.5 || hour > 19.5) ? 1 : 0;

    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      const x = this.posX[i], z = this.posZ[i];
      const dxCam = x - camX, dzCam = z - camZ;
      const nearCam = dxCam * dxCam + dzCam * dzCam <= activeR2;
      const st = this.state[i];

      /* --- Disaster reaction: tripods / hazard field --- */
      let threatX = 0, threatZ = 0, threatD2 = Infinity;
      if (tripods) {
        for (let t = 0; t < tripods.length; t++) {
          const tr = tripods[t];
          if (!tr || tr.alive === false) continue;
          const tx = tr.x ?? tr.rig?.x, tz = tr.z ?? tr.rig?.z;
          if (!Number.isFinite(tx) || !Number.isFinite(tz)) continue;
          const ddx = x - tx, ddz = z - tz;
          const d2 = ddx * ddx + ddz * ddz;
          if (d2 < threatD2) { threatD2 = d2; threatX = tx; threatZ = tz; }
        }
      }
      const hazard = env.hazardField?.sample?.(x, z) ?? env.hazardField?.severityAt?.(x, z) ?? 0;
      const inDanger = threatD2 < 220 * 220 || hazard > 0.15;
      if (inDanger && st !== ANIMAL_ST_LEASH_WALK) {
        if (threatD2 < 45 * 45 && _hash01(i, 97) < 0.35) {
          this.state[i] = ANIMAL_ST_COWER; // freeze under cover, trembling
        } else {
          this.state[i] = ANIMAL_ST_FLEE;
          const d = Math.sqrt(threatD2) || 1;
          this._fleeX[i] = threatD2 < Infinity ? (x - threatX) / d : Math.cos(this.yaw[i]);
          this._fleeZ[i] = threatD2 < Infinity ? (z - threatZ) / d : -Math.sin(this.yaw[i]);
        }
        this._stateT[i] = 6;
      }

      if (!nearCam && this.state[i] !== ANIMAL_ST_LEASH_WALK && this.state[i] !== ANIMAL_ST_FLEE) {
        /* Far-field: age timers only, no steering cost. */
        this._stateT[i] -= stepDt;
        this.speed[i] = 0;
        if (this._stateT[i] <= 0) {
          this.state[i] = rain > 0.45 ? ANIMAL_ST_SHELTER
            : _hash01(i, 103 + this._stepCount) < 0.4 + nightK * 0.3 ? ANIMAL_ST_REST : ANIMAL_ST_ROAM;
          this._stateT[i] = 20 + _hash01(i, 107 + this._stepCount) * 80;
        }
        continue;
      }

      this._stateT[i] -= stepDt;
      const isDog = this.species[i] === ANIMAL_DOG;
      let wantSpeed = 0;
      let dirX = Math.cos(this.yaw[i]), dirZ = -Math.sin(this.yaw[i]);

      switch (this.state[i]) {
        case ANIMAL_ST_LEASH_WALK: {
          const slot = this.leashOwnerSlot[i];
          const owner = slot >= 0 && peds ? peds[slot] : null;
          if (!owner || owner.active === false) {
            this.detachLeashWalk(i);
            break;
          }
          this._sniffT[i] -= stepDt;
          const sniffing = this._sniffT[i] > 0;
          if (!sniffing && _hash01(i, 113 + Math.floor(simT / 7)) < stepDt * 0.05) {
            this._sniffT[i] = 2 + _hash01(i, 127) * 3;
          }
          stepLeashCoupling(
            owner.x, owner.z, owner.yaw || 0,
            x, z, this.yaw[i], MAX_LEASH_LENGTH_M, stepDt, sniffing, this._leashOut,
          );
          this.posX[i] = this._leashOut.x;
          this.posZ[i] = this._leashOut.z;
          this.yaw[i] = this._leashOut.yaw;
          this.speed[i] = this._leashOut.speed;
          continue;
        }
        case ANIMAL_ST_FLEE: {
          wantSpeed = isDog ? 5.2 : 4.6;
          dirX = this._fleeX[i]; dirZ = this._fleeZ[i];
          if (!inDanger && this._stateT[i] <= 0) {
            this.state[i] = ANIMAL_ST_ROAM;
            this._stateT[i] = 8;
            this.homeX[i] = x; this.homeZ[i] = z;
          }
          break;
        }
        case ANIMAL_ST_COWER: {
          wantSpeed = 0;
          if (!inDanger && this._stateT[i] <= 0) {
            this.state[i] = ANIMAL_ST_ROAM;
            this._stateT[i] = 8;
          }
          break;
        }
        case ANIMAL_ST_SHELTER: {
          /* Head home (under eaves / warung awning) and wait out rain. */
          const hx = this.homeX[i] - x, hz = this.homeZ[i] - z;
          const hd = Math.hypot(hx, hz);
          if (hd > 1.2) { dirX = hx / hd; dirZ = hz / hd; wantSpeed = isDog ? 1.6 : 1.3; }
          if (rain < 0.25 && this._stateT[i] <= 0) {
            this.state[i] = ANIMAL_ST_ROAM;
            this._stateT[i] = 10;
          }
          break;
        }
        case ANIMAL_ST_REST: {
          wantSpeed = 0;
          if (rain > 0.5) { this.state[i] = ANIMAL_ST_SHELTER; this._stateT[i] = 20; }
          else if (this._stateT[i] <= 0) {
            this.state[i] = ANIMAL_ST_ROAM;
            this._stateT[i] = 15 + _hash01(i, 131 + this._stepCount) * 45;
            this._pickRoamGoal(i, simT);
          }
          break;
        }
        default: { // ROAM
          if (rain > 0.5) { this.state[i] = ANIMAL_ST_SHELTER; this._stateT[i] = 20; break; }
          const gx = this._goalX[i] - x, gz = this._goalZ[i] - z;
          const gd = Math.hypot(gx, gz);
          if (gd < 0.8 || this._stateT[i] <= 0) {
            if (_hash01(i, 137 + this._stepCount) < 0.35 + nightK * 0.25) {
              this.state[i] = ANIMAL_ST_REST;
              this._stateT[i] = 12 + _hash01(i, 139 + this._stepCount) * 50;
              break;
            }
            this._pickRoamGoal(i, simT);
            this._stateT[i] = 20 + _hash01(i, 149 + this._stepCount) * 40;
          } else {
            dirX = gx / gd; dirZ = gz / gd;
            wantSpeed = (isDog ? 1.15 : 0.85) * (0.7 + _hash01(i, 151) * 0.6);
          }
          break;
        }
      }

      /* Integrate with turn-rate limit, then resolve collisions. */
      const curSpeed = this.speed[i];
      const accel = this.state[i] === ANIMAL_ST_FLEE ? 9 : 3.5;
      const newSpeed = curSpeed + _clamp(wantSpeed - curSpeed, -accel * stepDt, accel * stepDt);
      this.speed[i] = Math.max(0, newSpeed);
      if (newSpeed > 0.02) {
        const targetYaw = Math.atan2(-dirZ, dirX);
        const turnRate = this.state[i] === ANIMAL_ST_FLEE ? 5.5 : 3.2;
        this.yaw[i] += _clamp(_wrapAngle(targetYaw - this.yaw[i]), -turnRate * stepDt, turnRate * stepDt);
        let nx = x + Math.cos(this.yaw[i]) * newSpeed * stepDt;
        let nz = z - Math.sin(this.yaw[i]) * newSpeed * stepDt;
        /* Building / road guard: slide along the blocked axis instead of
           entering; if both axes block, turn away. */
        if (this._pointBlocked(nx, nz)) {
          if (!this._pointBlocked(nx, z)) nz = z;
          else if (!this._pointBlocked(x, nz)) nx = x;
          else {
            nx = x; nz = z;
            this.yaw[i] += Math.PI * 0.75;
            if (this.state[i] === ANIMAL_ST_ROAM) this._pickRoamGoal(i, simT);
          }
        }
        /* Live vehicle OBB ejection (never stand inside a car). */
        if (this._obstacles?.resolveVehicleObbPoint) {
          const res = this._obstacles.resolveVehicleObbPoint(nx, this.posY[i], nz, 0.28, this._vehOut);
          if (res.hit) { nx = res.x; nz = res.z; }
        }
        this.posX[i] = nx;
        this.posZ[i] = nz;
      }
    }
  }

  _pickRoamGoal(i, simT) {
    const isDog = this.species[i] === ANIMAL_DOG;
    const radius = isDog ? 42 : 30;
    for (let attempt = 0; attempt < 5; attempt++) {
      const ang = _hash01(i, 157 + attempt + Math.floor(simT / 13)) * Math.PI * 2;
      const rad = 4 + _hash01(i, 163 + attempt + Math.floor(simT / 13)) * radius;
      const gx = this.homeX[i] + Math.cos(ang) * rad;
      const gz = this.homeZ[i] + Math.sin(ang) * rad;
      if (this._pointBlocked(gx, gz)) continue;
      this._goalX[i] = gx;
      this._goalZ[i] = gz;
      return;
    }
    this._goalX[i] = this.homeX[i];
    this._goalZ[i] = this.homeZ[i];
  }

  getAudit() {
    let roaming = 0, resting = 0, sheltering = 0, fleeing = 0, cowering = 0, alive = 0;
    for (let i = 0; i < this.count; i++) {
      if (!this.alive[i]) continue;
      alive++;
      const st = this.state[i];
      if (st === ANIMAL_ST_ROAM) roaming++;
      else if (st === ANIMAL_ST_REST) resting++;
      else if (st === ANIMAL_ST_SHELTER) sheltering++;
      else if (st === ANIMAL_ST_FLEE) fleeing++;
      else if (st === ANIMAL_ST_COWER) cowering++;
    }
    return {
      count: this.count,
      alive,
      cats: this.cats,
      dogs: this.dogs,
      leashedWalks: this.leashedCount,
      roaming, resting, sheltering, fleeing, cowering,
    };
  }

  getMemoryBytes() {
    let bytes = 0;
    for (const a of [
      this.species, this.state, this.alive, this.posX, this.posY, this.posZ,
      this.homeX, this.homeZ, this.yaw, this.speed, this.scale, this.coatSeed,
      this.ownerCid, this.leashOwnerSlot, this._goalX, this._goalZ,
      this._stateT, this._fleeX, this._fleeZ, this._sniffT,
    ]) bytes += a.byteLength;
    return bytes;
  }
}

export function createAnimalLedger(opts = {}) {
  return new AnimalPopulationLedger(opts);
}

/* ------------------------------------------------------------------ *
 * Sculpted quadruped geometry (shared by cats & dogs; species scaling
 * happens per-instance). Local frame: +X forward, +Y up, +Z left.
 * aPart: 0 body, 3 head, 4 tail, 5..8 legs (FL, FR, RL, RR),
 * 9 ears/muzzle detail. Legs swing in the fauna shader by aPart phase.
 * ------------------------------------------------------------------ */
export function buildQuadrupedGeometry() {
  const P = [];
  const PT = [];
  const push = (part, pts) => {
    for (const p of pts) { P.push(p[0], p[1], p[2]); PT.push(part); }
  };
  const quad = (part, a, b, c, d) => push(part, [a, b, c, a, c, d]);
  /* Tapered box: centre, half extents, front/back scale. */
  const box = (part, cx, cy, cz, hx, hy, hz, taperF = 1, taperB = 1) => {
    const f = [
      [cx + hx, cy - hy * taperF, cz - hz * taperF],
      [cx + hx, cy - hy * taperF, cz + hz * taperF],
      [cx + hx, cy + hy * taperF, cz + hz * taperF],
      [cx + hx, cy + hy * taperF, cz - hz * taperF],
    ];
    const b = [
      [cx - hx, cy - hy * taperB, cz - hz * taperB],
      [cx - hx, cy - hy * taperB, cz + hz * taperB],
      [cx - hx, cy + hy * taperB, cz + hz * taperB],
      [cx - hx, cy + hy * taperB, cz - hz * taperB],
    ];
    quad(part, f[0], f[1], f[2], f[3]);       // front
    quad(part, b[1], b[0], b[3], b[2]);       // back
    quad(part, f[3], f[2], b[2], b[3]);       // top
    quad(part, f[1], f[0], b[0], b[1]);       // bottom
    quad(part, f[1], b[1], b[2], f[2]);       // left (+Z)
    quad(part, b[0], f[0], f[3], b[3]);       // right (-Z)
  };

  /* Body: chest deep at front, tucked belly, raised withers. */
  box(0, 0, 0.34, 0, 0.30, 0.145, 0.115, 0.92, 0.78);
  box(0, 0.16, 0.40, 0, 0.16, 0.115, 0.105, 0.85, 1.0);   // shoulder mass
  box(0, -0.20, 0.38, 0, 0.14, 0.12, 0.11, 1.0, 0.82);    // hip mass
  /* Neck + head + muzzle. */
  box(3, 0.34, 0.46, 0, 0.10, 0.10, 0.085, 0.9, 1.05);
  box(3, 0.47, 0.52, 0, 0.105, 0.095, 0.082, 0.78, 1.0);  // skull
  box(9, 0.60, 0.47, 0, 0.075, 0.055, 0.052, 0.72, 1.0);  // muzzle
  /* Ears: two small pyramids. */
  for (const sd of [-1, 1]) {
    const ex = 0.42, ez = sd * 0.055;
    push(9, [
      [ex - 0.045, 0.60, ez - 0.035], [ex + 0.045, 0.60, ez - 0.035], [ex, 0.72, ez],
      [ex + 0.045, 0.60, ez + 0.035], [ex - 0.045, 0.60, ez + 0.035], [ex, 0.72, ez],
      [ex - 0.045, 0.60, ez + 0.035], [ex - 0.045, 0.60, ez - 0.035], [ex, 0.72, ez],
      [ex + 0.045, 0.60, ez - 0.035], [ex + 0.045, 0.60, ez + 0.035], [ex, 0.72, ez],
    ]);
  }
  /* Legs: upper + cannon + paw, hip/shoulder pivots near body underside. */
  const leg = (part, lx, lz) => {
    box(part, lx, 0.20, lz, 0.045, 0.13, 0.038, 0.8, 1.0);
    box(part, lx + 0.008, 0.055, lz, 0.032, 0.06, 0.03, 0.85, 0.95);
    box(part, lx + 0.03, 0.018, lz, 0.055, 0.018, 0.034, 0.9, 1.0); // paw
  };
  leg(5, 0.22, 0.085);   // front-left
  leg(6, 0.22, -0.085);  // front-right
  leg(7, -0.24, 0.09);   // rear-left
  leg(8, -0.24, -0.09);  // rear-right
  /* Tail: two tapered segments curving up-back (shader wag). */
  box(4, -0.40, 0.44, 0, 0.11, 0.032, 0.032, 0.75, 1.0);
  box(4, -0.55, 0.52, 0, 0.09, 0.024, 0.024, 0.55, 0.85);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(PT, 1));
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ *
 * Consolidated fauna material ('bird2' program): pigeons, kites, cats
 * and dogs in one shader. Instance attribute aB =
 *   x: coat/phase seed, y: gait speed factor 0..1, z: gait frequency,
 *   w: species code (0 pigeon, 1 kite, 2 cat, 3 dog).
 * Vertex aPart: birds 0 body/1 inner wing/2 wing tip/3 head/4 tail;
 * quadrupeds 0 body/3 head/4 tail/5-8 legs/9 detail.
 * ------------------------------------------------------------------ */
export function createConsolidatedFaunaMaterial(patch, rep) {
  const repFn = rep || ((s, a, b) => s.replace(a, b));
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const decl = `
attribute float aPart;
attribute vec4 aB;
varying float vFaunaPart;
varying vec4 vFaunaB;
varying vec3 vFaunaLocal;
`;
  const vertMain = `
#include <begin_vertex>
{
  vFaunaPart = aPart;
  vFaunaB = aB;
  vFaunaLocal = position;
  float sp = floor(aB.w + 0.5);
  float gait = aB.y;
  float phase = uTime * aB.z + aB.x;
  if (sp < 1.5) {
    /* Birds: wing flap around the body axis (local +Z forward, wings +-X).
       Kites (sp=1) glide with a slow shallow flap via low aB.z. */
    if (aPart > 0.5 && aPart < 2.5) {
      float flap = sin(phase) * (0.25 + 0.75 * gait);
      float reach = abs(position.x);
      transformed.y += flap * reach * 0.85;
      transformed.x *= 1.0 - abs(flap) * 0.18;
    } else if (aPart > 3.5) {
      transformed.y += sin(phase * 0.5) * 0.02; // tail fan bob
    }
  } else {
    /* Quadrupeds: diagonal-pair trot. Legs 5/8 vs 6/7 swing in
       antiphase around their hip height; amplitude scales with gait. */
    if (aPart > 4.5 && aPart < 8.5) {
      float legPhase = (aPart < 5.5 || aPart > 7.5) ? 0.0 : 3.14159265;
      float swing = sin(phase + legPhase) * gait;
      float drop = clamp(0.34 - position.y, 0.0, 0.36);
      transformed.x += swing * drop * 0.85;
      transformed.y += max(0.0, cos(phase + legPhase)) * gait * drop * 0.22;
    } else if (aPart > 2.5 && aPart < 3.5) {
      transformed.y += sin(phase * 2.0) * 0.012 * gait;      // head bob
      transformed.x += sin(phase) * 0.008 * gait;
    } else if (aPart > 3.5 && aPart < 4.5) {
      float wag = sin(uTime * (sp > 2.5 ? 7.0 : 2.4) + aB.x) * (sp > 2.5 ? 0.5 : 0.3);
      float tailReach = clamp(-position.x - 0.3, 0.0, 0.45);
      transformed.z += wag * tailReach * 0.55;               // tail wag
    } else if (aPart < 0.5) {
      transformed.y += abs(sin(phase)) * 0.014 * gait;       // body bounce
    }
  }
}`;
  const fragDecl = `
varying float vFaunaPart;
varying vec4 vFaunaB;
varying vec3 vFaunaLocal;
vec3 faunaCoat(float seed, float sp) {
  float h = fract(sin(seed * 12.9898) * 43758.5453);
  float h2 = fract(sin(seed * 78.233) * 12543.123);
  if (sp < 0.5) {           /* pigeon: blue-grey, iridescent neck, dark bars */
    vec3 base = mix(vec3(0.42, 0.46, 0.52), vec3(0.62, 0.64, 0.68), h);
    if (vFaunaPart > 2.5 && vFaunaPart < 3.5) base = mix(base, vec3(0.10, 0.38, 0.34), 0.65);
    if (vFaunaPart > 1.5 && vFaunaPart < 2.5) base *= 0.55;
    if (vFaunaPart > 3.5) base *= 0.7;
    return base;
  }
  if (sp < 1.5) {           /* elang bondol: white head/body, dark wings */
    if (vFaunaPart > 2.5 && vFaunaPart < 3.5) return vec3(0.92, 0.91, 0.88);
    if (vFaunaPart > 0.5 && vFaunaPart < 2.5) return vec3(0.16, 0.13, 0.11);
    return mix(vec3(0.85, 0.83, 0.80), vec3(0.55, 0.48, 0.42), h);
  }
  if (sp < 2.5) {           /* cat: orange / grey / black / calico-ish */
    vec3 base = h < 0.34 ? vec3(0.72, 0.42, 0.18)
      : h < 0.58 ? vec3(0.45, 0.46, 0.48)
      : h < 0.78 ? vec3(0.13, 0.12, 0.12)
      : vec3(0.82, 0.78, 0.72);
    float patchM = smoothstep(0.35, 0.75, sin(vFaunaLocal.x * 14.0 + seed * 7.0) * sin(vFaunaLocal.z * 18.0 - seed * 3.0));
    base = mix(base, base * 0.45 + vec3(0.08), patchM * step(0.78, h));
    if (vFaunaLocal.y < 0.22) base = mix(base, vec3(0.88, 0.86, 0.82), 0.35); // pale belly/paws
    return base;
  }
  /* dog: tan / brown / black / cream */
  vec3 base = h < 0.36 ? vec3(0.66, 0.48, 0.28)
    : h < 0.60 ? vec3(0.36, 0.24, 0.15)
    : h < 0.80 ? vec3(0.16, 0.14, 0.13)
    : vec3(0.84, 0.78, 0.66);
  float saddle = smoothstep(0.30, 0.48, vFaunaLocal.y) * step(0.5, h2);
  base = mix(base, base * 0.5, saddle * 0.7);
  if (vFaunaLocal.y < 0.20) base = mix(base, vec3(0.88, 0.85, 0.80), 0.30);
  return base;
}
`;
  const applyShader = (sh, declareTime = false) => {
    /* patch() already declares uTime via its vertex library; only the
       unpatched fallback declares (and owns) it here. */
    sh.vertexShader = repFn(sh.vertexShader, '#include <common>',
      `#include <common>\n${declareTime ? 'uniform float uTime;\n' : ''}${decl}`);
    sh.vertexShader = repFn(sh.vertexShader, '#include <begin_vertex>', vertMain);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <common>',
      `#include <common>\n${fragDecl}`);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <color_fragment>',
      `#include <color_fragment>\n diffuseColor.rgb *= faunaCoat(vFaunaB.x, floor(vFaunaB.w + 0.5));`);
  };
  if (typeof patch === 'function') {
    /* Existing consolidated fauna program key: net zero new patch keys. */
    return patch(mat, 'bird2', applyShader);
  }
  mat.userData.uFaunaTime = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = mat.userData.uFaunaTime;
    applyShader(sh, true);
  };
  mat.customProgramCacheKey = () => 'bird2';
  return mat;
}
