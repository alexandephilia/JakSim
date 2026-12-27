/**
 * Physical Disaster Prop-Drop Pool, Radial Trap-Escape Watchdog & Bench Repulsion.
 * Pure ES Module: zero Three.js, deterministic, zero hot-loop heap allocations.
 */
import {
  PROP_NONE,
  PROP_HANDBAG,
  PROP_TRAY,
  PROP_GUITAR,
  PROP_SHOPPING,
  PROP_TOTE,
  PROP_BRIEFCASE,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_PHONE,
  PROP_PARCEL,
  PROP_SLING,
  PROP_SHOULDER_BAG,
  PROP_THERMAL,
  SURF_SOLID,
} from '../contracts/states.js';
import { bindCapture, capturedAtClosure } from '../../../disaster/rift-capture.js';
import { evalGravityKinematics } from '../../../disaster/alien-tuning.js';

export const MAX_DROPPED_PROPS = 256;

const _dropSmp = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };
const _escSmpA = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };
const _escSmpB = { walkable: false, surf: 0, y: 0.24, isRoad: false, isBusway: false };

const _ANGLES = [0, 0.5236, -0.5236, 1.0472, -1.0472, 1.5708, -1.5708, 2.0944, -2.0944, 2.6180, -2.6180, 3.1416];

const DROP_HANDHELD_SET = new Set([
  PROP_HANDBAG,
  PROP_TRAY,
  PROP_GUITAR,
  PROP_SHOPPING,
  PROP_TOTE,
  PROP_BRIEFCASE,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_PHONE,
  PROP_PARCEL,
]);

function _hash01(seed, salt) {
  let x = ((seed >>> 0) ^ Math.imul(salt >>> 0, 0x9e3779b9)) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0x27d4eb2d) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x & 0xFFFF) / 65536.0;
}

export function createDroppedPropPool(cap = MAX_DROPPED_PROPS) {
  const items = new Array(cap);
  for (let i = 0; i < cap; i++) {
    items[i] = {
      active: false,
      type: PROP_NONE,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      yaw: 0, pitch: 0, roll: 0,
      spinP: 0, spinR: 0,
      r: 0.5, g: 0.5, b: 0.5,
      scale: 1.0,
      bounces: 0,
      settled: false,
      age: 0,
    };
  }
  return { items, cap, cursor: 0, activeCount: 0, closures:0, kin:{} };
}

export function shouldDropPropInDisaster(h, haz, physMode, inDisaster = false) {
  if (!h || !(h.propType > PROP_NONE)) return false;
  const pt = h.propType;
  const isStrapped = pt === PROP_SLING || pt === PROP_SHOULDER_BAG || pt === PROP_THERMAL;
  if (physMode === 'ballistic' || physMode === 'disintegrating') return true;
  if (isStrapped) return false;
  if (!DROP_HANDHELD_SET.has(pt)) return false;
  if (physMode === 'burning') return true;
  const overP = haz?.overpressure || 0;
  const fire = haz?.fireHeat || 0;
  const thermal = haz?.thermalFlux || 0;
  const mmi = haz?.mmi || 0;
  if (overP >= 0.08 || fire >= 0.14 || thermal >= 0.25 || mmi >= 4.0) return true;
  if (inDisaster && (h._disState === 'panic' || h._disState === 'flee' || h._disState === 'casualty' || h._disState === 'injured')) return true;
  return false;
}

export function dropCitizenProp(h, haz, pool, stats = null) {
  if (!h || !(h.propType > PROP_NONE) || !pool) return false;
  const slot = pool.items[pool.cursor];
  pool.cursor = (pool.cursor + 1) % pool.cap;
  if (!slot.active) pool.activeCount++;

  const seed = (h.seed || h.id || 1) >>> 0;
  const r0 = _hash01(seed, 311);
  const r1 = _hash01(seed, 353);
  const r2 = _hash01(seed, 397);

  let ax = Math.sin(h.yaw || 0), az = Math.cos(h.yaw || 0);
  if (Number.isFinite(haz?.sourceX) && Number.isFinite(haz?.sourceZ)) {
    const dx = h.x - haz.sourceX, dz = h.z - haz.sourceZ;
    const dl = Math.hypot(dx, dz);
    if (dl > 0.2) { ax = dx / dl; az = dz / dl; }
  }
  const boost = 1.6 + (haz?.overpressure || 0) * 6.5 + r0 * 2.2;
  const side = (r1 - 0.5) * 1.8;

  slot.active = true;
  slot.capturedBy = h.capturedBy ?? null;
  slot.type = h.propType;
  slot.x = h.x + ax * 0.22 - az * 0.18;
  slot.y = (h.y || 0.24) + (h.propType === PROP_COFFEE || h.propType === PROP_TRAY || h.propType === PROP_PHONE ? 1.05 : 0.72);
  slot.z = h.z + az * 0.22 + ax * 0.18;
  slot.vx = (h._physVx || 0) * 0.45 + ax * boost - az * side;
  slot.vz = (h._physVz || 0) * 0.45 + az * boost + ax * side;
  slot.vy = 1.9 + (haz?.overpressure || 0) * 3.8 + r2 * 1.8;
  slot.yaw = h.yaw || 0;
  slot.pitch = (r0 - 0.5) * 0.8;
  slot.roll = (r1 - 0.5) * 0.8;
  slot.spinP = (r0 > 0.5 ? 1 : -1) * (4.5 + r1 * 5.0);
  slot.spinR = (r2 > 0.5 ? 1 : -1) * (3.5 + r0 * 4.5);
  slot.r = Number.isFinite(h.propR) ? h.propR : 0.62;
  slot.g = Number.isFinite(h.propG) ? h.propG : 0.58;
  slot.b = Number.isFinite(h.propB) ? h.propB : 0.52;
  slot.scale = 1.05;
  slot.bounces = 0;
  slot.settled = false;
  slot.age = 0;

  if (h._savedPropType == null) h._savedPropType = h.propType;
  h.propType = PROP_NONE;
  if (stats) stats.propsDropped = (stats.propsDropped || 0) + 1;
  return true;
}

export function restoreCitizenProp(h) {
  if (!h || h._savedPropType == null) return;
  if (h.propType === PROP_NONE && h._savedPropType > PROP_NONE) {
    h.propType = h._savedPropType;
  }
  h._savedPropType = null;
}

export function stepDroppedProps(pool, navWorld, dt, sim) {
  if (!pool) return;
  const discs=sim?.clearedRifts, wells=sim?.gravityWells;
  const start=pool.closures;
  pool.closures=discs?.length??0;
  if (pool.activeCount <= 0) return;
  const safeDt = dt > 0 ? Math.min(0.10, dt) : 0.016;
  const drag = Math.exp(-1.15 * safeDt);
  const items = pool.items;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (!p.active) continue;
    for(let j=start;j<pool.closures;j++){
      const d=discs[j];
      if(!capturedAtClosure(p,d,(p.x-d.x)**2+(p.z-d.z)**2<=d.r2)) continue;
      p.active=false;
      pool.activeCount--;
      break;
    }
    if(!p.active) continue;
    if(wells?.length){
      bindCapture(p,wells,p.x,p.z);
      let best=null, distance=Infinity;
      for(const w of wells){
        if(!w.active || !(w.strength>.01) || (p.capturedBy!=null && p.capturedBy!==w.riftId)) continue;
        const d2=(w.x-p.x)**2+(w.z-p.z)**2;
        if(d2<distance && d2<w.pullRadius*w.pullRadius){ best=w; distance=d2; }
      }
      if(best){
        if(p.capturedBy!=null && distance<(best.Rx*.85)**2){
          p.active=false;
          pool.activeCount--;
          continue;
        }
        const k=evalGravityKinematics(p.x,p.y,p.z,p.vx,p.vy,p.vz,best,1.45,safeDt,pool.kin);
        p.settled=false;
        p.vx+=k.ax*safeDt;
        p.vy+=k.ay*safeDt;
        p.vz+=k.az*safeDt;
        const scale=Math.min(1,k.maxSpeed/(Math.hypot(p.vx,p.vy,p.vz)||1));
        p.vx*=scale; p.vy*=scale; p.vz*=scale;
      }
    }
    if(p.settled) continue;
    p.age += safeDt;
    p.vx *= drag;
    p.vz *= drag;
    p.vy -= 9.81 * safeDt;
    const nx = p.x + p.vx * safeDt;
    const nz = p.z + p.vz * safeDt;
    let gY = 0.24;
    let hitWall = false;
    if (navWorld?.sample) {
      navWorld.sample(nx, nz, p.y, _dropSmp);
      if (_dropSmp.surf === SURF_SOLID && p.y < (_dropSmp.y || 0.24) + 2.5) hitWall = true;
      else if (Number.isFinite(_dropSmp.y)) gY = _dropSmp.y;
    }
    if (hitWall) { p.vx *= -0.3; p.vz *= -0.3; p.spinP *= 0.5; }
    else { p.x = nx; p.z = nz; }
    p.y += p.vy * safeDt;
    p.pitch += p.spinP * safeDt;
    p.roll += p.spinR * safeDt;
    if (p.y <= gY + 0.06) {
      p.y = gY + 0.06;
      if (p.bounces < 1 && Math.abs(p.vy) > 1.8) {
        p.bounces++;
        p.vy = Math.abs(p.vy) * 0.28;
        p.vx *= 0.45; p.vz *= 0.45;
        p.spinP *= 0.35; p.spinR *= 0.35;
      } else {
        p.vx = p.vy = p.vz = 0;
        p.spinP = p.spinR = 0;
        // Lie flat on the ground surface
        p.pitch = 1.48;
        p.roll = 0.12;
        p.settled = true;
      }
    }
  }
}

export function clearDroppedProps(pool) {
  if (!pool) return;
  for (let i = 0; i < pool.items.length; i++) {
    pool.items[i].active = false;
    pool.items[i].settled = false;
  }
  pool.cursor = 0;
  pool.closures = 0;
  pool.activeCount = 0;
}

export function pickLocalOpenWalkDir(h, navWorld, prefX, prefZ, outDir, stats = null) {
  const baseL = Math.hypot(prefX, prefZ);
  const bx = baseL > 1e-4 ? prefX / baseL : Math.sin(h.yaw || 0);
  const bz = baseL > 1e-4 ? prefZ / baseL : Math.cos(h.yaw || 0);
  let bestX = -bx, bestZ = -bz, bestScore = -1e9;
  const sideBias = ((h.id || 0) & 1) ? 1 : -1;

  for (let k = 0; k < _ANGLES.length; k++) {
    const a = _ANGLES[k] * sideBias;
    const ca = Math.cos(a), sa = Math.sin(a);
    const dx = bx * ca - bz * sa;
    const dz = bx * sa + bz * ca;
    if (!navWorld?.sample) {
      outDir.x = dx; outDir.z = dz;
      return true;
    }
    navWorld.sample(h.x + dx * 1.2, h.z + dz * 1.2, h.y, _escSmpA);
    if (!_escSmpA.walkable || _escSmpA.isBusway || _escSmpA.surf === SURF_SOLID) continue;
    navWorld.sample(h.x + dx * 2.8, h.z + dz * 2.8, h.y, _escSmpB);
    const open2 = _escSmpB.walkable && !_escSmpB.isBusway && _escSmpB.surf !== SURF_SOLID;
    const roadPen = (_escSmpA.isRoad ? -1.4 : 0) + (_escSmpB.isRoad ? -0.9 : 0);
    const align = dx * bx + dz * bz;
    const score = (open2 ? 3.6 : 0.2) + align * 1.15 + roadPen + (Math.min(_escSmpA.clearanceM || 0.4, 2.0) * 0.25);
    if (score > bestScore) { bestScore = score; bestX = dx; bestZ = dz; }
  }
  if (bestScore > -1e8) {
    outDir.x = bestX;
    outDir.z = bestZ;
    if (stats) stats.trapEscapes = (stats.trapEscapes || 0) + 1;
    return true;
  }
  return false;
}

export function beginStickyEscape(h, navWorld, prefX, prefZ, outDir, stats = null, simT = 0, countStat = true) {
  if (!h) return false;
  const canCount = countStat && !(simT < (h._escCooldownUntil || 0));
  const ok = pickLocalOpenWalkDir(h, navWorld, prefX, prefZ, outDir, canCount ? stats : null);
  if (!ok) return false;
  h._escDirX = outDir.x;
  h._escDirZ = outDir.z;
  h._escHoldT = 1.65 + ((h.id || 0) % 5) * 0.14;
  if (canCount) h._escCooldownUntil = simT + 4.5;
  return true;
}

export function stepStickyEscape(h, committer, navWorld, dt, wantSpd = 1.05, allowXw = false) {
  if (!h || !(h._escHoldT > 0)) return false;
  h._escHoldT = Math.max(0, h._escHoldT - dt);
  const dx = Number.isFinite(h._escDirX) ? h._escDirX : Math.sin(h.yaw || 0);
  const dz = Number.isFinite(h._escDirZ) ? h._escDirZ : Math.cos(h.yaw || 0);
  const moved = committer.commitStep(h, dx, dz, wantSpd, dt, allowXw);
  if (!moved) {
    // Rotate 90 deg once if escape path hits a second wall; end hold cleanly if still blocked
    const s = ((h.id || 0) & 1) ? 1 : -1;
    const rx = -dz * s, rz = dx * s;
    if (committer.commitStep(h, rx, rz, wantSpd * 0.85, dt, allowXw)) {
      h._escDirX = rx; h._escDirZ = rz;
    } else {
      h._escHoldT = 0;
    }
  }
  return true;
}

export function stepBenchRepulsion(h, seats, outForce) {
  outForce.x = 0; outForce.z = 0;
  if (!h || !seats || !seats.length) return false;
  let pushed = false;
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    if (!s || s === h.seatRef) continue;
    const dx = h.x - s.x, dz = h.z - s.z;
    if (Math.abs(dx) > 0.85 || Math.abs(dz) > 0.85) continue;
    const d2 = dx * dx + dz * dz;
    if (d2 >= 0.72 * 0.72) continue;
    const d = Math.sqrt(d2) || 0.01;
    const w = (0.72 - d) / 0.72;
    outForce.x += (dx / d) * w;
    outForce.z += (dz / d) * w;
    pushed = true;
  }
  return pushed;
}
