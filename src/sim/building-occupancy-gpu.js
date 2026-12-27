/**
 * Living Buildings GPU Occupancy Texture (`uBldgOccTex`, 512x512 RGBA8 = 262,144 building `fid`s, 1 MB VRAM).
 *
 * Architecture & Hardware Invariants:
 *   - Sampled STRICTLY in the VERTEX shader (`texelFetch(uBldgOccTex, ivec2(fid & 511, fid >> 9), 0)`)
 *     on `buildingMat` ('bld') and `_archGlassMergedBase` ('archGlassMerged'), passing `flat varying vec4 vBldgOcc`
 *     to fragment shader -> 0 extra fragment samplers (respects `bld` 15/16 WebGL2 limit!), 0 new `patch()` keys!
 *   - Drives BOTH real occupancy-coupled window illumination AND animated behind-glass Meso occupant silhouettes
 *     inside `evalInteriorV2Occ()` (`src/engine/renderer.js`), coupled 1:1 to `CITY_INTEL`, `WorldContext`,
 *     operating hours, Ramadan/Lebaran/GBK/Nightlife calendars, power blackouts, and persistent disaster evacuations.
 *   - Pure deterministic math (`computeBuildingOccTexel`) exported without Three.js dependency for Node tests.
 */

import * as THREE from 'three';
import {
  AFF_HOME,
  AFF_APARTMENT,
  AFF_RUKO,
  AFF_OFFICE,
  AFF_MALL,
  AFF_MARKET,
  AFF_CAFE,
  AFF_MINIMARKET,
  AFF_SCHOOL,
  AFF_UNIVERSITY,
  AFF_HOTEL,
  AFF_HOSPITAL,
  AFF_MOSQUE,
  AFF_CIVIC,
  AFF_STATION,
  AFF_SPBU,
} from './citywide-world-intelligence.js';
import { clamp } from './unified-agent-kernel.js';
import {
  BLDG_ZONE_GROUND_PUBLIC,
  BLDG_ZONE_MID_WORK_STUDY,
  BLDG_ZONE_UPPER_RES_GUEST,
  BLDG_ZONE_STAFF_DUTY,
  BLDG_ZONE_COUNT,
} from './world-state-store.js';

export const BLDG_OCC_TEX_W = 512;
export const BLDG_OCC_TEX_H = 512;
export const BLDG_OCC_MAX_FID = BLDG_OCC_TEX_W * BLDG_OCC_TEX_H;

/* Mirror numeric interior role indices from citywide-world-intelligence.js (keeps zero-race standalone loading). */
const ROLE_DESK = 1;
const ROLE_MEETING = 2;
const ROLE_PANTRY = 3;
const ROLE_OVERTIME = 4;
const ROLE_CLEANING = 5;
const ROLE_SECURITY = 6;
const ROLE_SHOP = 7;
const ROLE_DINE = 8;
const ROLE_REST = 9;
const ROLE_SLEEP = 10;
const ROLE_PRAYER = 11;
const ROLE_STUDY = 12;
const ROLE_PATIENT = 13;
const ROLE_COUNT = 14;

const OCC_IDX_TO_KIND = [
  AFF_HOME,       // 0
  AFF_APARTMENT,  // 1
  AFF_RUKO,       // 2
  AFF_OFFICE,     // 3
  AFF_MALL,       // 4
  AFF_MARKET,     // 5
  AFF_CAFE,       // 6
  AFF_MINIMARKET, // 7
  AFF_SCHOOL,     // 8
  AFF_HOSPITAL,   // 9
  AFF_MOSQUE,     // 10
  AFF_CIVIC,      // 11
  AFF_STATION,    // 12
  AFF_HOTEL,      // 13
  AFF_UNIVERSITY, // 14
  AFF_SPBU,       // 15
];
const OCC_KIND_COUNT = OCC_IDX_TO_KIND.length;
const OCC_KIND_TO_IDX = new Map(OCC_IDX_TO_KIND.map((k, idx) => [k, idx]));
const IDX_HOME = 0, IDX_APARTMENT = 1, IDX_RUKO = 2, IDX_OFFICE = 3, IDX_MALL = 4, IDX_CAFE = 6, IDX_MINIMARKET = 7, IDX_CIVIC = 11, IDX_HOTEL = 13, IDX_UNIVERSITY = 14;

function smooth01(a, b, x) {
  const t = clamp((x - a) / ((b - a) || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/*
 * Alpha byte (`out4[3]`) compact role/status encoding (zero extra textures/varyings/samplers!):
 *   0       : destroyed / burning / power outage / empty authoritative building (strict zero glow)
 *   1..36   : closed-but-occupied packed (otQ 0..3, svcQ 0..2, deskQ 0..2) -> 1 + otQ + 4*(svcQ + 3*deskQ)
 *   37..64  : legacy closed (unpacked, e.g. 46 = 0.18)
 *   65..244 : open packed (deskQ 0..4, meetQ 0..3, otQ 0..2, svcQ 0..2) -> 65 + deskQ + 5*(meetQ + 4*(otQ + 3*svcQ))
 *   245..254: open semantic dominant-role palette (245 patient, 246 prayer, 247 study, 248 sleep,
 *             249 rest, 250 dine, 251 shop, 252 pantry, 253 night-ops, 254 security)
 *   255     : open unpacked fallback (shader derives role mix from hour/kind/zones)
 */
function quantDesk5(r) { return r < 0.08 ? 0 : r < 0.30 ? 1 : r < 0.54 ? 2 : r < 0.77 ? 3 : 4; }
function quantMeet4(r) { return r < 0.05 ? 0 : r < 0.20 ? 1 : r < 0.40 ? 2 : 3; }
function quantOt3(r)   { return r < 0.08 ? 0 : r < 0.44 ? 1 : 2; }
function quantSvc3(r)  { return r < 0.05 ? 0 : r < 0.30 ? 1 : 2; }
function quantOt4(r)   { return r < 0.08 ? 0 : r < 0.35 ? 1 : r < 0.68 ? 2 : 3; }
function quantDesk3(r) { return r < 0.08 ? 0 : r < 0.46 ? 1 : 2; }

export function packOccRoleAlpha(kind, isClosed, deskR, meetR, otR, svcR, domSemCode = 0) {
  if (isClosed) {
    const otQ = quantOt4(otR);
    const svcQ = quantSvc3(svcR);
    const dQ = quantDesk3(deskR);
    return 1 + otQ + 4 * (svcQ + 3 * dQ);
  }
  if (domSemCode >= 245 && domSemCode <= 254) return domSemCode;
  if (kind === AFF_OFFICE || kind === AFF_CIVIC || deskR + meetR + otR + svcR >= 0.08) {
    const dQ = quantDesk5(deskR);
    const mQ = quantMeet4(meetR);
    const oQ = quantOt3(otR);
    const sQ = quantSvc3(svcR);
    return 65 + dQ + 5 * (mQ + 4 * (oQ + 3 * sQ));
  }
  return 255;
}

function mergeSubVenueAlpha(pa, sa, pr, pb, sr, sb, parentDead) {
  if (parentDead || sa === 0) return parentDead ? 0 : pa;
  if (pa === 0) return sa;
  if (pa === 255 && sa === 255) return 255;
  if (pa === 255) return sa;
  if (sa === 255) return pa;
  const pClosed = pa < 65;
  const sClosed = sa < 65;
  if (pClosed !== sClosed) return sClosed ? pa : sa;
  const pScore = pr * 2 + pb, sScore = sr * 2 + sb;
  if (sScore !== pScore) return sScore > pScore ? sa : pa;
  return Math.max(pa, sa);
}

function computeOccSig(aff, occ, liveAuth, zoneOccArr) {
  let s = (occ & 0xFFFF)
    | (aff.isClosed ? 0x10000 : 0)
    | (aff.destroyed ? 0x20000 : 0)
    | (aff.burning ? 0x40000 : 0);
  if (occ > 0) {
    const rc = aff._roleCounts;
    if (rc && rc.length >= ROLE_COUNT) {
      const rm = ((rc[ROLE_DESK] * 3
        + rc[ROLE_MEETING] * 7
        + rc[ROLE_PANTRY] * 13
        + rc[ROLE_OVERTIME] * 19
        + rc[ROLE_CLEANING] * 29
        + rc[ROLE_SECURITY] * 31
        + rc[ROLE_SLEEP] * 37
        + rc[ROLE_DINE] * 41) & 0x3FFF);
      s ^= (rm << 19) | 0x80000;
    } else if (liveAuth && zoneOccArr && aff.id >= 0) {
      const zb = aff.id * BLDG_ZONE_COUNT;
      const zm = ((zoneOccArr[zb + BLDG_ZONE_GROUND_PUBLIC] * 3
        + zoneOccArr[zb + BLDG_ZONE_MID_WORK_STUDY] * 11
        + zoneOccArr[zb + BLDG_ZONE_UPPER_RES_GUEST] * 17
        + zoneOccArr[zb + BLDG_ZONE_STAFF_DUTY] * 23) & 0x3FFF);
      s ^= (zm << 19);
    }
  }
  return s | 0;
}

/**
 * Compute per-building RGBA8 GPU occupancy texel `[occNorm, floorActivity, groundActivity, roleOrStatus]` (0..255)
 * from authoritative `AffordanceRecord` + live `WorldContext` (time-of-day, dayMode, eventMode, weather, blackout, disaster).
 * Zero allocations (writes directly into `out4` Uint8Array/Array).
 */
export function computeBuildingOccTexel(aff, wCtx, out4) {
  if (!aff) {
    out4[0] = 128; out4[1] = 255; out4[2] = 160; out4[3] = 255;
    return out4;
  }

  /* 1) Disaster destruction, fire, contamination, or power outage immediately darkens/evacuates the building */
  const inOutage = wCtx && typeof wCtx.isOutageAt === 'function' ? wCtx.isOutageAt(aff.x, aff.z) : false;
  if (aff.destroyed || aff.burning || inOutage) {
    out4[0] = 0;
    out4[1] = 0;
    out4[2] = 0;
    out4[3] = 0;
    return out4;
  }

  const h = wCtx ? (wCtx.hour ?? 12) : 12;
  const dayModeCode = wCtx
    ? (wCtx.dayModeCode ?? (wCtx.dayMode === 'cfd' || wCtx.dayMode === 'weekend' || wCtx.dayMode === 2 ? 2 : (wCtx.dayMode === 'friday' || wCtx.dayMode === 'jumat' || wCtx.dayMode === 1 ? 1 : 0)))
    : 0;
  const isCfd = dayModeCode === 2;
  const isFri = dayModeCode === 1;
  const workK = wCtx?.workK ?? 0.5;
  const lunchK = wCtx?.lunchK ?? 0;
  const retailK = wCtx?.retailK ?? 0.5;
  const nightK = wCtx?.nightlifeK ?? 0;
  const sahurK = wCtx?.sahurK ?? 0;
  const iftarK = wCtx?.iftarK ?? 0;
  const tarawihK = wCtx?.tarawihK ?? 0;
  const ramadanK = wCtx?.ramadanK ?? (wCtx?.eventMode === 'ramadan' ? 1 : 0);
  const lebaranK = wCtx?.lebaranK ?? 0;
  const rain = wCtx?.rainIntensity ?? 0;
  const kind = aff.kind || AFF_HOME;

  /* 1b) Optional per-role interior counts published by CitizenPopulationLedger (zero-alloc read) */
  const rc = aff._roleCounts;
  let roleSum = 0;
  let rDesk = 0, rMeet = 0, rPantry = 0, rOt = 0, rClean = 0, rSec = 0;
  let rShop = 0, rDine = 0, rRest = 0, rSleep = 0, rPrayer = 0, rStudy = 0, rPatient = 0;
  if (rc && rc.length >= ROLE_COUNT) {
    rDesk = rc[ROLE_DESK] || 0;
    rMeet = rc[ROLE_MEETING] || 0;
    rPantry = rc[ROLE_PANTRY] || 0;
    rOt = rc[ROLE_OVERTIME] || 0;
    rClean = rc[ROLE_CLEANING] || 0;
    rSec = rc[ROLE_SECURITY] || 0;
    rShop = rc[ROLE_SHOP] || 0;
    rDine = rc[ROLE_DINE] || 0;
    rRest = rc[ROLE_REST] || 0;
    rSleep = rc[ROLE_SLEEP] || 0;
    rPrayer = rc[ROLE_PRAYER] || 0;
    rStudy = rc[ROLE_STUDY] || 0;
    rPatient = rc[ROLE_PATIENT] || 0;
    roleSum = rDesk + rMeet + rPantry + rOt + rClean + rSec + rShop + rDine + rRest + rSleep + rPrayer + rStudy + rPatient;
  }

  let packedRoleAlpha = 255;
  let sleepFrac = 0;
  let pantryFrac = 0;
  if (roleSum > 0) {
    const invR = 1 / roleSum;
    const deskR = rDesk * invR;
    const meetR = rMeet * invR;
    const otR = rOt * invR;
    const svcR = (rClean + rSec) * invR;
    pantryFrac = rPantry * invR;
    sleepFrac = rSleep * invR;
    const isOffice = kind === AFF_OFFICE || kind === AFF_CIVIC;
    let domSem = 0;
    if (rPatient * invR >= 0.42) domSem = 245;
    else if (rPrayer * invR >= 0.42) domSem = 246;
    else if (rStudy * invR >= 0.45 && !isOffice) domSem = 247;
    else if (!isOffice) {
      if (sleepFrac >= 0.50) domSem = 248;
      else if (rRest * invR >= 0.45) domSem = 249;
      else if (rDine * invR >= 0.45) domSem = 250;
      else if (rShop * invR >= 0.45) domSem = 251;
    } else if (pantryFrac >= 0.55 && deskR < 0.25 && otR < 0.12) {
      domSem = 252;
    }
    packedRoleAlpha = packOccRoleAlpha(kind, Boolean(aff.isClosed), deskR, meetR, otR, svcR, domSem);
  }

  /* 2) Authoritative live 4-zone occupancy mode (when backed by CitizenPopulationLedger — ZERO fake empty glow!) */
  const cap = Math.max(1, aff.expectedLiveCap || aff.capacity || 12);
  const liveOcc = aff.occCount || 0;
  const liveRatio = clamp(liveOcc / cap, 0, 1);

  if (aff._liveAuthoritative) {
    const z0 = aff._zone0 || 0; // ground public
    const z1 = aff._zone1 || 0; // mid work/study
    const z2 = aff._zone2 || 0; // upper residential/hotel guest
    const z3 = aff._zone3 || 0; // staff on duty
    const totalLive = z0 + z1 + z2 + z3;
    const effTotal = totalLive > 0 ? totalLive : (liveOcc > 0 ? liveOcc : roleSum);
    if (effTotal <= 0) {
      out4[0] = 0;
      out4[1] = 0;
      out4[2] = 0;
      out4[3] = 0;
      return out4;
    }
    const rawRatio = clamp(effTotal / cap, 0, 1);
    /* Strictly monotonic blend: preserves proportional lunch dips (40% drop -> ~36% R drop) while keeping 1-2 night guards visible. */
    const normTotal = clamp(0.80 * rawRatio + 0.20 * Math.sqrt(rawRatio), 0.016, 1.0);
    const upperCap = Math.max(1, cap * 0.68);
    const groundCap = Math.max(1, cap * 0.36);
    const upperCount = totalLive > 0
      ? (z1 + z2 * (1 - sleepFrac * 0.45))
      : (roleSum > 0 ? (rDesk + rMeet + rOt + rStudy + rRest + rSleep * 0.45) : effTotal * 0.65);
    const groundCount = totalLive > 0
      ? (z0 + z3)
      : (roleSum > 0 ? (rShop + rDine + rPantry + rClean * 0.65 + rSec + rPrayer + rPatient) : effTotal * 0.35);
    const upperRatio = clamp(upperCount / upperCap, 0, 1);
    const groundRatio = clamp(groundCount / groundCap, 0, 1);
    const lunchDim = 1 - pantryFrac * 0.22;
    const flVal = upperCount > 0 ? clamp((0.16 + 0.70 * upperRatio + 0.14 * Math.sqrt(upperRatio)) * lunchDim, 0.06, 1.0) : normTotal * 0.20;
    const grVal = groundCount > 0 ? clamp(0.18 + 0.68 * groundRatio + 0.14 * Math.sqrt(groundRatio), 0.08, 1.0) : normTotal * 0.20;
    let alphaByte = packedRoleAlpha;
    if (roleSum === 0) {
      if (z3 > 0 && z1 === 0 && z2 === 0 && z0 === 0 && (kind === AFF_OFFICE || kind === AFF_CIVIC)) {
        alphaByte = packOccRoleAlpha(kind, Boolean(aff.isClosed), 0, 0, 0, 0.90, 0);
      } else {
        alphaByte = aff.isClosed ? 46 : 255;
      }
    }
    out4[0] = Math.min(255, Math.max(0, (normTotal * 255 + 0.5) | 0));
    out4[1] = Math.min(255, Math.max(0, (flVal * 255 + 0.5) | 0));
    out4[2] = Math.min(255, Math.max(0, (grVal * 255 + 0.5) | 0));
    out4[3] = alphaByte;
    return out4;
  }

  /* 3) Operating-hours & Jakarta urban-rhythm baseline (standalone/unseeded fallback) */
  let schedOcc = 0.40;
  let floorAct = 0.65;
  let groundAct = 0.50;
  let openFlag = 1.0;

  if (kind === AFF_OFFICE || kind === AFF_CIVIC) {
    const workDay = isCfd ? 0.14 : (1 - lebaranK * 0.72);
    const arrival = smooth01(6.5, 8.8, h);
    const outflow = 1 - smooth01(17.0, 19.6, h);
    const lunchDip = smooth01(11.6, 12.15, h) * (1 - smooth01(13.0, 13.7, h)) * (1 - ramadanK * 0.55);
    const core = arrival * outflow * (1 - lunchDip * 0.38);
    const overtime = smooth01(18.0, 19.5, h) * (1 - smooth01(22.2, 24.0, h)) * 0.24;
    const dawnSvc = smooth01(4.2, 5.2, h) * (1 - smooth01(6.2, 7.0, h)) * 0.06;
    const lobby = smooth01(5.8, 7.8, h) * (1 - smooth01(21.0, 23.0, h)) * 0.85;
    schedOcc = clamp((core * 0.88 + overtime) * workDay + dawnSvc + 0.04, 0.03, 0.96);
    floorAct = clamp(core * workDay * 0.94 + overtime * 0.42 + dawnSvc + 0.05, 0.04, 1.0);
    groundAct = clamp(lobby * (0.45 + 0.55 * workDay) + dawnSvc * 1.4 + 0.12, 0.10, 0.95);
  } else if (kind === AFF_CAFE) {
    const is24h = aff.openH === 0 && aff.closeH >= 24;
    const openH = Number.isFinite(aff.openH) && aff.openH >= 0 ? aff.openH : 7;
    const closeH = Number.isFinite(aff.closeH) && aff.closeH >= 0 ? aff.closeH : 22.5;
    const isOpen = is24h || (closeH < openH ? (h >= openH || h <= closeH) : (h >= openH && h <= closeH));
    const mealPeak = Math.max(
      smooth01(7.0, 9.5, h) * (1 - smooth01(10.5, 11.5, h)) * 0.68,
      lunchK * 0.95,
      smooth01(17.2, 19.2, h) * (1 - smooth01(21.5, 23.5, h)) * 0.92,
      iftarK * 1.0,
      is24h ? Math.max(0.42, nightK * 0.85, sahurK * 0.88) : nightK * 0.65,
    );
    schedOcc = isOpen ? clamp(0.32 + mealPeak * 0.65, 0.24, 1.0) : 0.04;
    floorAct = isOpen ? clamp(0.45 + mealPeak * 0.55, 0.30, 1.0) : 0.05;
    groundAct = isOpen ? clamp(0.62 + mealPeak * 0.38, 0.55, 1.0) : 0.06;
    openFlag = isOpen ? 1.0 : 0.18;
  } else if (kind === AFF_MALL || kind === AFF_MARKET) {
    const isMarket = kind === AFF_MARKET;
    const open = isMarket
      ? smooth01(4.5, 6.2, h) * (1 - smooth01(15.5, 18.0, h))
      : smooth01(9.5, 10.6, h) * (1 - smooth01(21.5, 22.8, h));
    const peak = isMarket ? smooth01(5.5, 9.0, h) * (1 - smooth01(12.0, 16.0, h))
      : Math.max(retailK, lunchK * 0.85, iftarK * 0.96, nightK * 0.65);
    schedOcc = clamp(open * (0.38 + 0.62 * peak) + (rain > 0.25 ? 0.14 * open : 0), 0.05, 1.0);
    floorAct = clamp(open * (0.55 + 0.45 * peak), 0.06, 1.0);
    groundAct = clamp(open * 0.92 + 0.10, 0.08, 1.0);
  } else if (kind === AFF_MINIMARKET) {
    schedOcc = clamp(0.45 + 0.40 * Math.max(retailK, nightK * 0.7, sahurK * 0.8), 0.38, 0.95);
    floorAct = 0.75;
    groundAct = 0.96;
  } else if (kind === AFF_RUKO) {
    const open = smooth01(7.5, 9.2, h) * (1 - smooth01(20.5, 22.5, h));
    const eveRes = smooth01(18.0, 19.5, h) * (1 - smooth01(23.2, 24.8, h)) * 0.58;
    schedOcc = clamp(Math.max(open * (0.45 + 0.45 * retailK), eveRes, sahurK * 0.55), 0.12, 0.95);
    floorAct = clamp(Math.max(open * 0.55, eveRes * 0.9, sahurK * 0.7), 0.14, 0.95);
    groundAct = clamp(open * 0.88 + iftarK * 0.35 + 0.10, 0.10, 0.98);
  } else if (kind === AFF_HOSPITAL || kind === AFF_STATION || kind === AFF_SPBU) {
    schedOcc = clamp(0.62 + 0.32 * Math.max(workK, retailK), 0.55, 0.98);
    floorAct = kind === AFF_SPBU ? 0.50 : 0.88;
    groundAct = 0.95;
  } else if (kind === AFF_HOTEL) {
    /* Dedicated 24/7 Hotel profile: warm bright lobby/porte-cochere always, evening/night guest rooms + restaurant */
    const guestEve = smooth01(17.5, 20.5, h) * (1 - smooth01(23.2, 25.0, h)) * 0.86;
    const guestMorn = smooth01(5.8, 7.5, h) * (1 - smooth01(9.8, 11.2, h)) * 0.62;
    schedOcc = clamp(Math.max(0.38, guestEve, guestMorn, nightK * 0.65), 0.35, 0.96);
    floorAct = clamp(Math.max(0.28, guestEve * 0.94, guestMorn * 0.72), 0.24, 0.96);
    groundAct = clamp(0.76 + Math.max(lunchK, nightK, guestEve) * 0.22, 0.72, 0.98);
  } else if (kind === AFF_UNIVERSITY) {
    const uniDay = (isCfd || lebaranK > 0.4) ? 0.14 : 1.0;
    const cls = smooth01(7.0, 8.2, h) * (1 - smooth01(20.0, 22.0, h));
    schedOcc = clamp(cls * 0.90 * uniDay + 0.05, 0.04, 0.95);
    floorAct = clamp(cls * uniDay, 0.05, 0.95);
    groundAct = clamp(cls * 0.86 * uniDay + 0.12, 0.10, 0.94);
  } else if (kind === AFF_SCHOOL) {
    const schoolDay = (isCfd || lebaranK > 0.4) ? 0.05 : 1.0;
    const cls = smooth01(6.5, 7.5, h) * (1 - smooth01(14.5, 16.5, h));
    schedOcc = clamp(cls * 0.92 * schoolDay + 0.04, 0.03, 0.95);
    floorAct = clamp(cls * schoolDay, 0.04, 0.95);
    groundAct = clamp(cls * 0.85 * schoolDay + 0.10, 0.08, 0.92);
  } else if (kind === AFF_MOSQUE) {
    const prayer = Math.max(
      smooth01(4.2, 4.8, h) * (1 - smooth01(5.4, 6.0, h)) * 0.85,
      isFri ? smooth01(11.3, 12.1, h) * (1 - smooth01(13.1, 13.7, h)) * 1.0 : 0.30,
      smooth01(17.7, 18.2, h) * (1 - smooth01(19.6, 20.5, h)) * 0.90,
      tarawihK * 1.0,
      sahurK * 0.65,
    );
    schedOcc = clamp(0.20 + prayer * 0.80, 0.18, 1.0);
    floorAct = clamp(0.35 + prayer * 0.65, 0.25, 1.0);
    groundAct = clamp(0.45 + prayer * 0.55, 0.35, 1.0);
  } else {
    /* AFF_APARTMENT & AFF_HOME: warm evening/night occupancy + Subuh + Ramadan Sahur surge! */
    const homeDay = isCfd ? 0.62 : (0.28 + 0.35 * lebaranK);
    const eve = smooth01(17.2, 19.2, h) * (1 - smooth01(22.5, 24.8, h)) * 0.92;
    const subuh = smooth01(4.1, 4.7, h) * (1 - smooth01(5.8, 6.8, h)) * 0.72;
    const sahur = sahurK * 0.92;
    const rainHome = rain > 0.2 ? 0.16 : 0;
    schedOcc = clamp(Math.max(homeDay, eve, subuh, sahur) + rainHome, 0.15, 0.98);
    floorAct = clamp(Math.max(0.24, eve * 0.95, subuh * 0.75, sahur * 0.90), 0.18, 1.0);
    groundAct = kind === AFF_APARTMENT ? clamp(0.58 + eve * 0.35, 0.45, 0.95) : clamp(schedOcc * 0.85, 0.18, 0.92);
  }

  /* Blend live CITY_INTEL occupancy (boosts buildings with real active agents inside!) */
  const occFinal = clamp(schedOcc * 0.62 + liveRatio * 0.58, 0.02, 1.0);
  const flFinal = clamp(floorAct * 0.78 + liveRatio * 0.32, 0.04, 1.0);
  const grFinal = clamp(groundAct * 0.75 + liveRatio * 0.35, 0.04, 1.0);

  out4[0] = Math.min(255, Math.max(0, (occFinal * 255 + 0.5) | 0));
  out4[1] = Math.min(255, Math.max(0, (flFinal * 255 + 0.5) | 0));
  out4[2] = Math.min(255, Math.max(0, (grFinal * 255 + 0.5) | 0));
  out4[3] = roleSum > 0 ? packedRoleAlpha : (openFlag < 0.5 ? 46 : 255);
  return out4;
}

/**
 * Create the live GPU `uBldgOccTex` controller bound to `ctx.U.uBldgOccTex` & `ctx.U.uBldgOccOn`.
 */
export function createBuildingOccupancyGpu(ctx, registry) {
  const data = new Uint8Array(BLDG_OCC_MAX_FID * 4);
  // Unmapped FIDs have no evidence of occupants. Only mapped venues publish activity.
  const tex = new THREE.DataTexture(data, BLDG_OCC_TEX_W, BLDG_OCC_TEX_H, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  if (ctx?.U) {
    if (ctx.U.uBldgOccTex) ctx.U.uBldgOccTex.value = tex;
    if (ctx.U.uBldgOccOn) ctx.U.uBldgOccOn.value = 1;
  }

  /* Compact flat arrays mapping indexed CITY_INTEL affordances -> GPU `fid` (zero per-frame Map lookups!) */
  let affIds = new Int32Array(0);
  let fids = new Int32Array(0);
  let kinds = new Uint8Array(0);
  let specialFlags = new Uint8Array(0); // bit 0: sub-venue (has parentOsmId), bit 1: custom cafe openH/closeH
  let parentAffIdx = new Int32Array(0);
  let lastSig = new Int32Array(0);
  let mappedCount = 0;
  let lastIndexedLen = 0;
  let _accDt = 0;
  let _lastHourBucket = -999;
  let _lastEventMode = '';
  let _lastDayMode = -1;
  let _lastRainBucket = -1;
  let _lastHadHazard = false;
  let _updates = 0;
  let _lastMs = 0;
  let _forceDirty = true;
  let _lastFullRecomputeT = -Infinity;
  let _localClockT = 0;
  const _tmp4 = new Uint8Array(4);
  const _baseR = new Uint8Array(16);
  const _baseG = new Uint8Array(16);
  const _baseB = new Uint8Array(16);
  const _baseA = new Uint8Array(16);
  const _kindDummy = { kind: 0, capacity: 12, occCount: 0, openH: -1, closeH: -1, destroyed: false, burning: false, x: 0, z: 0 };
  let fidGroups = new Map();
  const _dirtyMultiFids = new Set();

  const stats = {
    mappedFids: 0,
    activeLitBuildings: 0,
    evacuatedDarkBuildings: 0,
    avgOfficeOcc: 0,
    avgRetailOcc: 0,
    avgHomeOcc: 0,
    updatesCount: 0,
    lastUpdateMs: 0,
  };

  function rebuildMapping() {
    if (!registry || !ctx?.BID) return;
    const items = registry.items;
    if (items.length === lastIndexedLen && mappedCount > 0) return;
    // Transit stops, parks and street vendors do not own a window texel.
    // Only rebuild groups if a new owner or sub-venue can change a mapped fid.
    if (lastIndexedLen && items.length > lastIndexedLen) {
      let i = lastIndexedLen;
      for (; i < items.length; i++) {
        const aff = items[i];
        if (aff && (ctx.BID.has(aff.osmId) || (aff.parentOsmId && ctx.BID.has(aff.parentOsmId)))) break;
      }
      if (i === items.length) { lastIndexedLen = i; return; }
    }
    lastIndexedLen = items.length;
    const tmpA = [];
    const tmpF = [];
    const tmpK = [];
    const tmpS = [];
    const tmpP = [];
    const bidMap = ctx.BID;
    const fidToFirstAff = new Map();
    const fidToEntries = new Map();
    for (let i = 0; i < items.length; i++) {
      const aff = items[i];
      if (!aff) continue;
      let fid = bidMap.get(aff.osmId);
      const isSub = fid === undefined && Boolean(aff.parentOsmId);
      if (isSub) fid = bidMap.get(aff.parentOsmId);
      if (fid === undefined || fid < 0 || fid >= BLDG_OCC_MAX_FID) continue;
      if (!isSub && !fidToFirstAff.has(fid)) fidToFirstAff.set(fid, i);
      const k = OCC_KIND_TO_IDX.get(aff.kind) ?? IDX_HOME;
      const customCafe = k === IDX_CAFE && (aff.openH >= 0 || aff.closeH > 0);
      const entryIdx = tmpA.length;
      tmpA.push(i);
      tmpF.push(fid);
      tmpK.push(k);
      tmpS.push((isSub ? 1 : 0) | (customCafe ? 2 : 0));
      tmpP.push(-1);
      let list = fidToEntries.get(fid);
      if (!list) { list = []; fidToEntries.set(fid, list); }
      list.push(entryIdx);
    }
    fidGroups = new Map();
    for (const [fid, list] of fidToEntries) {
      const pAffI = fidToFirstAff.get(fid) ?? -1;
      for (let j = 0; j < list.length; j++) {
        const ei = list[j];
        if ((tmpS[ei] & 1) !== 0) tmpP[ei] = pAffI;
        if (list.length > 1) tmpS[ei] |= 4;
      }
      if (list.length > 1) fidGroups.set(fid, new Int32Array(list));
    }
    mappedCount = tmpA.length;
    affIds = new Int32Array(tmpA);
    fids = new Int32Array(tmpF);
    kinds = new Uint8Array(tmpK);
    specialFlags = new Uint8Array(tmpS);
    parentAffIdx = new Int32Array(tmpP);
    lastSig = new Int32Array(mappedCount);
    lastSig.fill(-1);
    stats.mappedFids = mappedCount;
    _forceDirty = true;
  }

  function markDirty() {
    _forceDirty = true;
  }

  let _lastPfEpoch = 0;
  function _pfPresenceK(pf, i) {
    if (!(i >= 0 && i < pf.nItems)) return 1;
    const a = pf.alive[i], res = pf.res[i];
    return res > 0 ? a * Math.max(0, 1 - pf.displaced[i] / res) * 0.5 + a * 0.5 : a;
  }

  function update(wCtx, dt = 0) {
    if (!registry || !ctx?.BID) return false;
    if (registry.items.length !== lastIndexedLen) rebuildMapping();
    if (mappedCount === 0) return false;

    const hourBucket = Math.floor(((wCtx?.hour ?? 12) % 24) * 12); // every 5 sim-minutes
    const dayMode = wCtx?.dayModeCode ?? wCtx?.dayMode ?? 0;
    const evMode = wCtx?.eventMode || 'none';
    const rainBucket = Math.round((wCtx?.rainIntensity || 0) * 5);
    const hasHazard = Boolean(
      (wCtx?.activeDisasterCount || 0) > 0
      || (wCtx?.disasterSeverity || 0) > 0.01
      || (wCtx?.outageZones?.length || 0) > 0
      || (ctx?.disaster?.ledger?.zones?.length || 0) > 0,
    );
    _accDt += dt;
    _localClockT += dt;
    const simT = Number.isFinite(wCtx?.simTimeSec) ? wCtx.simTimeSec : _localClockT;
    if (simT < _lastFullRecomputeT) _lastFullRecomputeT = simT;
    const urgentChanged = _forceDirty
      || dayMode !== _lastDayMode
      || evMode !== _lastEventMode
      || rainBucket !== _lastRainBucket
      || hasHazard !== _lastHadHazard
      || (ctx.populationField?._damageEpoch || 0) !== _lastPfEpoch;
    const fastPlay = (wCtx?.todRate || 0) > 0.05;
    const globalChanged = urgentChanged || hourBucket !== _lastHourBucket;
    if (!urgentChanged) {
      if (fastPlay && (simT - _lastFullRecomputeT) < 1.5) return false;
      if (!globalChanged && _accDt < 0.35) return false;
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    _accDt = 0;
    _forceDirty = false;
    _lastFullRecomputeT = simT;
    _lastHourBucket = hourBucket;
    _lastDayMode = dayMode;
    _lastEventMode = evMode;
    _lastRainBucket = rainBucket;
    _lastHadHazard = hasHazard;
    _lastPfEpoch = ctx.populationField?._damageEpoch || 0;
    /* Partial structural loss and displaced residents from the population field dim the building's
       windows and occupants the same way the logical census counts them (full loss stays aff.destroyed). */
    const pf = ctx.populationField && ctx.populationField.nItems ? ctx.populationField : null;
    const zoneOccArr = registry.affZoneOcc || null;
    const liveAuth = Boolean(registry._liveAuthoritativeOccupancy && zoneOccArr);

    /* Precompute per-kind baseline RGBA8 LUT (16 entries -> 50x-100x faster when unseeded) */
    const lutWCtx = hasHazard ? { ...wCtx, isOutageAt: null } : wCtx;
    for (let k = 0; k < OCC_KIND_COUNT; k++) {
      _kindDummy.kind = OCC_IDX_TO_KIND[k];
      _kindDummy._liveAuthoritative = liveAuth;
      computeBuildingOccTexel(_kindDummy, lutWCtx, _tmp4);
      _baseR[k] = _tmp4[0];
      _baseG[k] = _tmp4[1];
      _baseB[k] = _tmp4[2];
      _baseA[k] = _tmp4[3];
    }

    const items = registry.items;
    let changed = false;

    const syncAffZones = (aff) => {
      aff._liveAuthoritative = liveAuth;
      if (liveAuth && aff.id >= 0) {
        const zb = aff.id * BLDG_ZONE_COUNT;
        aff._zone0 = zoneOccArr[zb + BLDG_ZONE_GROUND_PUBLIC] | 0;
        aff._zone1 = zoneOccArr[zb + BLDG_ZONE_MID_WORK_STUDY] | 0;
        aff._zone2 = zoneOccArr[zb + BLDG_ZONE_UPPER_RES_GUEST] | 0;
        aff._zone3 = zoneOccArr[zb + BLDG_ZONE_STAFF_DUTY] | 0;
      }
    };

    const evalSingle = (i, allowBaseLut, applyPfK = true) => {
      const aff = items[affIds[i]];
      const k = kinds[i];
      const sp = specialFlags[i];
      const occ = aff.occCount | 0;
      if (allowBaseLut && !hasHazard && occ === 0 && (sp & 3) === 0 && !aff.destroyed && !aff.burning && !aff.isClosed && !aff._roleCounts) {
        _tmp4[0] = _baseR[k]; _tmp4[1] = _baseG[k]; _tmp4[2] = _baseB[k]; _tmp4[3] = _baseA[k];
      } else {
        computeBuildingOccTexel(aff, wCtx, _tmp4);
      }
      if (applyPfK && pf) {
        const pfK = _pfPresenceK(pf, aff.id);
        if (pfK < 0.999) {
          _tmp4[0] = (_tmp4[0] * pfK + 0.5) | 0;
          _tmp4[1] = (_tmp4[1] * pfK + 0.5) | 0;
          _tmp4[2] = (_tmp4[2] * pfK + 0.5) | 0;
          if (_tmp4[0] === 0 && _tmp4[1] === 0 && _tmp4[2] === 0) _tmp4[3] = 0;
        }
      }
    };

    // Order-independent (commutative + associative) reducer across all entries sharing one building fid.
    const recomputeFidGroup = (fid) => {
      const grp = fidGroups.get(fid);
      if (!grp) return 0;
      let anyParentDead = false;
      let minParentPfK = 1;
      let r = 0, g = 0, b = 0;
      let bestTier = -1, bestScore = -1, bestA = 0;
      for (let j = 0; j < grp.length; j++) {
        const ei = grp[j];
        const aff = items[affIds[ei]];
        const isSub = (specialFlags[ei] & 1) !== 0;
        syncAffZones(aff);
        lastSig[ei] = computeOccSig(aff, aff.occCount | 0, liveAuth, zoneOccArr);
        if (!isSub) {
          if (aff.destroyed || aff.burning) anyParentDead = true;
          if (pf) {
            const pk = _pfPresenceK(pf, aff.id);
            if (pk < minParentPfK) minParentPfK = pk;
          }
        }
        if (anyParentDead) continue;
        evalSingle(ei, !isSub, isSub);
        const er = _tmp4[0], eg = _tmp4[1], eb = _tmp4[2], ea = _tmp4[3];
        if (er > r) r = er;
        if (eg > g) g = eg;
        if (eb > b) b = eb;
        if (ea > 0) {
          const tier = ea === 255 ? 0 : (ea < 65 ? 1 : 2);
          const sc = (er * 2 + eb) * 256 + ea;
          if (tier > bestTier || (tier === bestTier && sc > bestScore)) {
            bestTier = tier; bestScore = sc; bestA = ea;
          }
        }
      }
      if (anyParentDead) { r = 0; g = 0; b = 0; bestA = 0; }
      else if (minParentPfK < 0.999) {
        r = (r * minParentPfK + 0.5) | 0;
        g = (g * minParentPfK + 0.5) | 0;
        b = (b * minParentPfK + 0.5) | 0;
        if (r === 0 && g === 0 && b === 0) bestA = 0;
      }
      const o = fid * 4;
      if (data[o] !== r || data[o + 1] !== g || data[o + 2] !== b || data[o + 3] !== bestA) {
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = bestA;
        changed = true;
      }
      _tmp4[0] = r; _tmp4[1] = g; _tmp4[2] = b; _tmp4[3] = bestA;
      return grp[0];
    };

    if (globalChanged || hasHazard) {
      let litCnt = 0, darkCnt = 0;
      let offSum = 0, offN = 0, retSum = 0, retN = 0, homSum = 0, homN = 0;
      for (let i = 0; i < mappedCount; i++) {
        const sp = specialFlags[i];
        if ((sp & 4) !== 0) continue;
        const aff = items[affIds[i]];
        const fid = fids[i];
        const k = kinds[i];
        syncAffZones(aff);
        lastSig[i] = computeOccSig(aff, aff.occCount | 0, liveAuth, zoneOccArr);
        evalSingle(i, true);
        const r = _tmp4[0], g = _tmp4[1], b = _tmp4[2], a = _tmp4[3];
        const o = fid * 4;
        if (data[o] !== r || data[o + 1] !== g || data[o + 2] !== b || data[o + 3] !== a) {
          data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = a;
          changed = true;
        }
        if (a === 0) darkCnt++;
        else if (r > 35 || b > 80) litCnt++;
        if (k === IDX_OFFICE || k === IDX_CIVIC || k === IDX_UNIVERSITY) { offSum += r; offN++; }
        else if (k === IDX_CAFE || k === IDX_MALL || k === IDX_RUKO || k === IDX_MINIMARKET || k === IDX_HOTEL) { retSum += r; retN++; }
        else if (k === IDX_HOME || k === IDX_APARTMENT) { homSum += r; homN++; }
      }
      if (fidGroups.size > 0) {
        for (const [fid, grp] of fidGroups) {
          recomputeFidGroup(fid);
          const r = _tmp4[0], b = _tmp4[2], a = _tmp4[3];
          let k = kinds[grp[0]];
          for (let j = 0; j < grp.length; j++) {
            if ((specialFlags[grp[j]] & 1) === 0) { k = kinds[grp[j]]; break; }
          }
          if (a === 0) darkCnt++;
          else if (r > 35 || b > 80) litCnt++;
          if (k === IDX_OFFICE || k === IDX_CIVIC || k === IDX_UNIVERSITY) { offSum += r; offN++; }
          else if (k === IDX_CAFE || k === IDX_MALL || k === IDX_RUKO || k === IDX_MINIMARKET || k === IDX_HOTEL) { retSum += r; retN++; }
          else if (k === IDX_HOME || k === IDX_APARTMENT) { homSum += r; homN++; }
        }
      }
      stats.activeLitBuildings = litCnt;
      stats.evacuatedDarkBuildings = darkCnt;
      stats.avgOfficeOcc = offN ? +(offSum / (offN * 255)).toFixed(3) : 0;
      stats.avgRetailOcc = retN ? +(retSum / (retN * 255)).toFixed(3) : 0;
      stats.avgHomeOcc = homN ? +(homSum / (homN * 255)).toFixed(3) : 0;
    } else {
      /* Incremental steady-state scan: recompute only changed entries; multi-entry fids reduce their whole group atomically. */
      if (_dirtyMultiFids.size > 0) _dirtyMultiFids.clear();
      for (let i = 0; i < mappedCount; i++) {
        const aff = items[affIds[i]];
        const occ = aff.occCount | 0;
        const sig = computeOccSig(aff, occ, liveAuth, zoneOccArr);
        if (sig === lastSig[i]) continue;
        lastSig[i] = sig;
        if ((specialFlags[i] & 4) !== 0) {
          _dirtyMultiFids.add(fids[i]);
          continue;
        }
        syncAffZones(aff);
        evalSingle(i, true);
        const o = fids[i] * 4;
        if (data[o] !== _tmp4[0] || data[o + 1] !== _tmp4[1] || data[o + 2] !== _tmp4[2] || data[o + 3] !== _tmp4[3]) {
          data[o] = _tmp4[0]; data[o + 1] = _tmp4[1]; data[o + 2] = _tmp4[2]; data[o + 3] = _tmp4[3];
          changed = true;
        }
      }
      if (_dirtyMultiFids.size > 0) {
        for (const fid of _dirtyMultiFids) recomputeFidGroup(fid);
        _dirtyMultiFids.clear();
      }
    }

    if (changed) {
      tex.needsUpdate = true;
      _updates++;
    }
    _lastMs = typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(2) : 0;
    stats.updatesCount = _updates;
    stats.lastUpdateMs = _lastMs;
    return changed;
  }

  function dispose() {
    tex.dispose();
  }

  rebuildMapping();
  return {
    texture: tex,
    rebuildMapping,
    markDirty,
    update,
    dispose,
    getAudit: () => ({ ...stats }),
  };
}
