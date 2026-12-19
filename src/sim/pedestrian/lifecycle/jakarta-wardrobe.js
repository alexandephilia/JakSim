/**
 * Authentic Jakarta Citizen Wardrobe, Role Distribution & Bone-Locked Bag/Prop Catalog.
 *
 * Pure deterministic data + resolver (`0` Three.js, `0` random state).
 * Explicitly prevents double-bag clipping (crossbody sling & over-shoulder bags clear
 * backpack bit 17 on `traitWord`).
 */
import {
  PROFILE_OFFICE,
  PROFILE_EXECUTIVE,
  PROFILE_OJOL,
  PROFILE_PKL,
  PROFILE_SATPAM,
  PROFILE_COURIER,
  PROFILE_WAITER,
  PROFILE_STUDENT,
  PROFILE_CLEANER,
  PROFILE_JOGGER,
  PROFILE_RESIDENT,
  PROFILE_CHILD,
  PROFILE_ELDER,
  PROFILE_TOURIST,
  PROFILE_MUSICIAN,
} from '../../human-rig-bat.js';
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
  PROP_THERMAL,
  PROP_PARCEL,
  PROP_SLING,
  PROP_SHOULDER_BAG,
} from '../contracts/states.js';

export const JAKARTA_SHIRT_PAL = Object.freeze([
  [0.93, 0.94, 0.96], [0.15, 0.32, 0.60], [0.16, 0.48, 0.30], [0.68, 0.20, 0.22],
  [0.78, 0.54, 0.18], [0.22, 0.25, 0.32], [0.86, 0.79, 0.68], [0.30, 0.46, 0.56],
  [0.54, 0.26, 0.44], [0.18, 0.52, 0.56], [0.88, 0.84, 0.70], [0.34, 0.22, 0.16],
  [0.74, 0.36, 0.24], [0.42, 0.50, 0.36], [0.24, 0.36, 0.28], [0.78, 0.74, 0.84],
]);

export const BAG_PAL = Object.freeze([
  [0.14, 0.16, 0.20], [0.30, 0.20, 0.14], [0.18, 0.26, 0.36], [0.44, 0.36, 0.26],
  [0.46, 0.16, 0.18], [0.22, 0.32, 0.24], [0.78, 0.74, 0.66], [0.72, 0.32, 0.20],
]);

export const UMB_PAL = Object.freeze([
  [0.78, 0.16, 0.16], [0.10, 0.38, 0.75], [0.95, 0.65, 0.14], [0.02, 0.52, 0.56],
  [0.42, 0.12, 0.60], [0.80, 0.84, 0.86], [0.18, 0.48, 0.20], [0.68, 0.08, 0.34],
]);

export function pickRoleForSlot(i, hasCrossBorder) {
  const m = i % 25;
  if (m <= 4) return 'office';
  if (m <= 6) return 'executive';
  if (m <= 9) return 'resident';
  if (m <= 11) return 'traveler';
  if (m <= 13) return 'student';
  if (m <= 15) return 'ojol';
  if (m === 16) return 'courier';
  if (m === 17) return 'satpam';
  if (m === 18) return 'waiter';
  if (m === 19) return 'jogger';
  if (m === 20) return 'elder';
  if (m === 21) return 'pkl';
  if (m === 22) return 'cleaner';
  if (m === 23) return hasCrossBorder ? 'office' : 'child';
  return 'musician';
}

export function resolveJakartaRoleAndGear(role, seedU32, rng) {
  const r = (seedU32 % 1000) / 1000;
  const bCol = BAG_PAL[seedU32 % BAG_PAL.length];
  let styleId = PROFILE_OFFICE;
  let propType = PROP_NONE;
  let propCol = bCol;
  let wantBackpack = false;
  let shirtOverride = null;

  if (role === 'traveler') {
    styleId = PROFILE_TOURIST;
    if (r < 0.42) { propType = PROP_SUITCASE; propCol = [0.16, 0.28, 0.44]; wantBackpack = r < 0.22; }
    else if (r < 0.74) { propType = PROP_SLING; propCol = bCol; }
    else { propType = PROP_NONE; wantBackpack = true; }
  } else if (role === 'jogger') {
    styleId = PROFILE_JOGGER;
  } else if (role === 'ojol') {
    styleId = PROFILE_OJOL;
    shirtOverride = [0.04, 0.62, 0.14];
    propType = r < 0.52 ? PROP_THERMAL : PROP_SLING;
    propCol = propType === PROP_THERMAL ? [0.04, 0.60, 0.16] : [0.14, 0.16, 0.18];
  } else if (role === 'courier') {
    styleId = PROFILE_COURIER;
    shirtOverride = r < 0.5 ? [0.90, 0.36, 0.08] : [0.14, 0.34, 0.76];
    propType = r < 0.58 ? PROP_PARCEL : PROP_SLING;
    propCol = propType === PROP_PARCEL ? [0.84, 0.72, 0.54] : [0.14, 0.16, 0.20];
  } else if (role === 'satpam') {
    styleId = PROFILE_SATPAM;
    shirtOverride = [0.90, 0.88, 0.80];
  } else if (role === 'waiter') {
    styleId = PROFILE_WAITER;
    shirtOverride = r < 0.5 ? [0.72, 0.14, 0.14] : [0.14, 0.16, 0.18];
    propType = r < 0.45 ? PROP_TRAY : PROP_COFFEE;
    propCol = [0.94, 0.90, 0.84];
  } else if (role === 'pkl') {
    styleId = PROFILE_PKL;
    propType = r < 0.5 ? PROP_SLING : PROP_HANDBAG;
  } else if (role === 'cleaner') {
    styleId = PROFILE_CLEANER;
    shirtOverride = [0.92, 0.44, 0.08];
  } else if (role === 'student') {
    styleId = PROFILE_STUDENT;
    shirtOverride = [0.95, 0.96, 0.98];
    if (r < 0.65) { wantBackpack = true; }
    else if (r < 0.88) { propType = PROP_SLING; }
    else { propType = PROP_TOTE; propCol = [0.84, 0.80, 0.72]; }
  } else if (role === 'executive') {
    styleId = PROFILE_EXECUTIVE;
    if (r < 0.42) { propType = PROP_BRIEFCASE; propCol = [0.22, 0.16, 0.12]; }
    else if (r < 0.72) { propType = PROP_SHOULDER_BAG; propCol = [0.16, 0.15, 0.16]; }
    else { propType = PROP_COFFEE; propCol = [0.94, 0.90, 0.84]; }
  } else if (role === 'elder') {
    styleId = PROFILE_ELDER;
    propType = r < 0.40 ? PROP_HANDBAG : (r < 0.70 ? PROP_SLING : PROP_NONE);
  } else if (role === 'child') {
    styleId = PROFILE_CHILD;
    wantBackpack = r < 0.75;
  } else if (role === 'musician') {
    styleId = PROFILE_MUSICIAN;
    propType = PROP_GUITAR;
    propCol = [0.84, 0.58, 0.30];
  } else if (role === 'resident') {
    styleId = PROFILE_RESIDENT;
    if (r < 0.24) propType = PROP_SLING;
    else if (r < 0.46) { propType = PROP_SHOPPING; propCol = [0.78, 0.30, 0.22]; }
    else if (r < 0.66) propType = PROP_TOTE;
    else if (r < 0.82) propType = PROP_SHOULDER_BAG;
    else if (r < 0.92) propType = PROP_HANDBAG;
    else wantBackpack = rng() < 0.35;
  } else {
    styleId = PROFILE_OFFICE;
    if (r < 0.22) propType = PROP_SLING;
    else if (r < 0.42) propType = PROP_SHOULDER_BAG;
    else if (r < 0.58) wantBackpack = true;
    else if (r < 0.72) { propType = PROP_BRIEFCASE; propCol = [0.20, 0.18, 0.17]; }
    else if (r < 0.84) propType = PROP_TOTE;
    else if (r < 0.94) { propType = PROP_COFFEE; propCol = [0.94, 0.90, 0.84]; wantBackpack = r > 0.89; }
    else { propType = PROP_PHONE; propCol = [0.16, 0.18, 0.22]; wantBackpack = true; }
  }

  if (propType === PROP_SLING || propType === PROP_SHOULDER_BAG) wantBackpack = false;
  return { styleId, propType, propCol, wantBackpack, shirtOverride };
}
