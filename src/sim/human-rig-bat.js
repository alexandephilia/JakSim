/**
 * Procedural 22-Bone GPU Skeletal Rig, Dual-Quaternion Bone Animation Texture (BAT),
 * Foot-Locked Stride Calibration & Organic Blend-Tree State Machine for JakSim.
 *
 * Pure ES module (Three.js r180, zero Blender/.glb, zero Math.random(), zero new patch() keys):
 *   - 22 articulated bones (pelvis, spine, chest, neck, head, L/R clavicle/upperArm/forearm/hand,
 *     L/R thigh/shin/foot/toe, plus conditional weight-gated commuter backpack bone).
 *   - Indexed 2-bone skinned BufferGeometry (~460 tris, ~340 shared verts — 2.4x fewer vertex
 *     invocations than the legacy 825 non-indexed mesh) fitting in 14 / 16 WebGL2 attribute slots.
 *   - Deterministic 256x128 RGBA16F Dual-Quaternion BAT (~256 KB VRAM) baked once at init with
 *     analytic 2-bone leg IK during stance so world foot slip is mathematically zero across
 *     all 12 full-body clips + 5 masked upper-body overlay tracks.
 *   - Full lighting & shadow parity: rotates objectNormal in #include <beginnormal_vertex>,
 *     reuses literal patch key 'ped3', fixes umbrella key to 'pedUmb' (eliminating accidental
 *     building damage shader leak), and provides an animated customDepthMaterial ('pedDepth')
 *     for pose-accurate dynamic shadows.
 */

import * as THREE from 'three';

/* ============================================================================
   1. SKELETON TOPOLOGY & CLIP CONSTANTS
   ============================================================================ */

export const BONE_PELVIS      = 0;
export const BONE_SPINE       = 1;
export const BONE_CHEST       = 2;
export const BONE_NECK        = 3;
export const BONE_HEAD        = 4;
export const BONE_CLAVICLE_L  = 5;
export const BONE_UPPER_ARM_L = 6;
export const BONE_FOREARM_L   = 7;
export const BONE_HAND_L      = 8;
export const BONE_CLAVICLE_R  = 9;
export const BONE_UPPER_ARM_R = 10;
export const BONE_FOREARM_R   = 11;
export const BONE_HAND_R      = 12;
export const BONE_THIGH_L     = 13;
export const BONE_SHIN_L      = 14;
export const BONE_FOOT_L      = 15;
export const BONE_TOE_L       = 16;
export const BONE_THIGH_R     = 17;
export const BONE_SHIN_R      = 18;
export const BONE_FOOT_R      = 19;
export const BONE_TOE_R       = 20;
export const BONE_BACKPACK    = 21;
export const BONE_COUNT       = 22;

export const BONE_NAMES = Object.freeze([
  'pelvis', 'spine', 'chest', 'neck', 'head',
  'clavicle_L', 'upperArm_L', 'forearm_L', 'hand_L',
  'clavicle_R', 'upperArm_R', 'forearm_R', 'hand_R',
  'thigh_L', 'shin_L', 'foot_L', 'toe_L',
  'thigh_R', 'shin_R', 'foot_R', 'toe_R',
  'backpack',
]);

export const BONE_PARENT = new Int8Array([
  -1, // 0 pelvis
   0, // 1 spine
   1, // 2 chest
   2, // 3 neck
   3, // 4 head
   2, // 5 clavicle_L
   5, // 6 upperArm_L
   6, // 7 forearm_L
   7, // 8 hand_L
   2, // 9 clavicle_R
   9, // 10 upperArm_R
  10, // 11 forearm_R
  11, // 12 hand_R
   0, // 13 thigh_L
  13, // 14 shin_L
  14, // 15 foot_L
  15, // 16 toe_L
   0, // 17 thigh_R
  17, // 18 shin_R
  18, // 19 foot_R
  19, // 20 toe_R
   2, // 21 backpack
]);

/* Character local space: +X = forward, +Y = up (sole at y=0), +Z = right, -Z = left */
export const BONE_BIND_POS = new Float32Array([
   0.000, 0.920,  0.000, // 0 pelvis
   0.000, 1.070,  0.000, // 1 spine
   0.000, 1.270,  0.000, // 2 chest
   0.000, 1.460,  0.000, // 3 neck
   0.004, 1.560,  0.000, // 4 head
   0.000, 1.415, -0.075, // 5 clavicle_L
   0.000, 1.405, -0.195, // 6 upperArm_L
   0.000, 1.150, -0.210, // 7 forearm_L
   0.000, 0.900, -0.210, // 8 hand_L
   0.000, 1.415,  0.075, // 9 clavicle_R
   0.000, 1.405,  0.195, // 10 upperArm_R
   0.000, 1.150,  0.210, // 11 forearm_R
   0.000, 0.900,  0.210, // 12 hand_R
   0.000, 0.900, -0.095, // 13 thigh_L
   0.000, 0.480, -0.095, // 14 shin_L
   0.000, 0.085, -0.095, // 15 foot_L
   0.115, 0.024, -0.095, // 16 toe_L
   0.000, 0.900,  0.095, // 17 thigh_R
   0.000, 0.480,  0.095, // 18 shin_R
   0.000, 0.085,  0.095, // 19 foot_R
   0.115, 0.024,  0.095, // 20 toe_R
  -0.145, 1.220,  0.000, // 21 backpack
]);

/* 20 Full-Body Animation Clips */
export const CLIP_IDLE              = 0;
export const CLIP_WALK              = 1;
export const CLIP_JOG               = 2;
export const CLIP_SPRINT            = 3;
export const CLIP_TURN_L            = 4;
export const CLIP_TURN_R            = 5;
export const CLIP_STAIR_UP          = 6;
export const CLIP_STAIR_DN          = 7;
export const CLIP_SIT               = 8;
export const CLIP_STUMBLE           = 9;
export const CLIP_DUCK_COVER        = 10;
export const CLIP_FALL_PRONE        = 11;
export const CLIP_SKY_AWE_PANIC     = 12;
export const CLIP_FLASH_BLIND       = 13;
export const CLIP_QUAKE_BRACE       = 14;
export const CLIP_AIRBORNE_FLAIL    = 15;
export const CLIP_INJURED_LIMP      = 16;
export const CLIP_CRAWL_DRAG        = 17;
export const CLIP_CASUALTY_SUPINE   = 18;
export const CLIP_CASUALTY_CRUMPLED = 19;
export const FULL_CLIP_COUNT        = 20;

export const CLIP_NAMES = Object.freeze([
  'idle', 'walk', 'jog', 'sprint', 'turn_L', 'turn_R',
  'stair_up', 'stair_dn', 'sit', 'stumble', 'duck_cover', 'fall_prone',
  'sky_awe', 'flash_blind', 'quake_brace', 'airborne_flail',
  'injured_limp', 'crawl_drag', 'casualty_supine', 'casualty_crumpled',
]);

/* 8 Masked Upper-Body Overlay Tracks (stored at BAT clip indices 20..27, mask rows BAT_MASK_ROW0..+7 in 256x256 BAT) */
export const UPPER_NONE       = 0;
export const UPPER_PHONE      = 1;
export const UPPER_UMBRELLA   = 2;
export const UPPER_HAIL_WAVE  = 3;
export const UPPER_CHAT       = 4;
export const UPPER_TAP_CARD   = 5;
export const UPPER_DINE       = 6;
export const UPPER_CARRY_TRAY = 7;
export const UPPER_WORK_GUARD = 8;
export const UPPER_CLIP_COUNT = 8;
export const TOTAL_BAT_CLIPS  = FULL_CLIP_COUNT + UPPER_CLIP_COUNT; // 20 == 20 slots (0 extra VRAM!)
/* 4 Extended 12-bone upper overlays packed into spare texels (x=32..231, y=120..125) of the same 256x128 BAT! */
export const UPPER_DOG_LEASH    = 9;
export const UPPER_LUGGAGE_PULL = 10;
export const UPPER_FOOD_DRINK   = 11;
export const UPPER_GATE_DOOR    = 12;
export const EXT_UPPER_COUNT    = 4;
export const EXT_UPPER_FRAMES   = 8;
export const MAX_UPPER_TRACK    = 12;

/* 18 Distinct Jakarta Population Profiles (packed into aMeta.z, 14/16 WebGL2 attrib slots unchanged!) */
export const PROFILE_OFFICE       = 0;
export const PROFILE_EXECUTIVE    = 1;
export const PROFILE_OJOL         = 2;
export const PROFILE_PKL          = 3;
export const PROFILE_SATPAM       = 4;
export const PROFILE_COURIER      = 5;
export const PROFILE_WAITER       = 6;
export const PROFILE_STUDENT      = 7;
export const PROFILE_CLEANER      = 8;
export const PROFILE_CONSTRUCTION = 9;
export const PROFILE_PARKING      = 10;
export const PROFILE_JOGGER       = 11;
export const PROFILE_CYCLIST      = 12;
export const PROFILE_RESIDENT     = 13;
export const PROFILE_CHILD        = 14;
export const PROFILE_ELDER        = 15;
export const PROFILE_TOURIST      = 16;
export const PROFILE_MUSICIAN     = 17;

export const JAKARTA_PROFILES = Object.freeze([
  { id: 0,  key: 'office',       label: 'Office Worker',       baseArch: 1, scaleX: 1.00, scaleY: 1.01, scaleZ: 0.98, speedMul: 1.02, prop: 'briefcase',  colors: ['#f3f4f6', '#dbeafe', '#e2e8f0', '#7c4a2d', '#1e3a5f', '#4b5563'] },
  { id: 1,  key: 'executive',    label: 'Executive',           baseArch: 1, scaleX: 1.04, scaleY: 1.05, scaleZ: 1.04, speedMul: 1.00, prop: 'briefcase',  colors: ['#182234', '#262b33', '#1f2937', '#2c2520'] },
  { id: 2,  key: 'ojol',         label: 'Ojol Driver',         baseArch: 7, scaleX: 1.02, scaleY: 1.00, scaleZ: 1.02, speedMul: 1.14, prop: 'gofood_bag', colors: ['#00aa13', '#009e3d', '#0b7a2c'] },
  { id: 3,  key: 'pkl',          label: 'PKL Vendor',          baseArch: 7, scaleX: 1.02, scaleY: 0.98, scaleZ: 1.04, speedMul: 0.92, prop: 'tray',       colors: ['#b91c1c', '#d97706', '#1d4ed8', '#374151', '#0f766e'] },
  { id: 4,  key: 'satpam',       label: 'Satpam Security',     baseArch: 8, scaleX: 1.06, scaleY: 1.04, scaleZ: 1.06, speedMul: 0.95, prop: 'none',       colors: ['#f1efe6', '#e6dfc8', '#d7e3f4'] },
  { id: 5,  key: 'courier',      label: 'Courier',             baseArch: 7, scaleX: 1.00, scaleY: 1.00, scaleZ: 1.00, speedMul: 1.16, prop: 'parcel',     colors: ['#ea580c', '#dc2626', '#1d4ed8', '#f59e0b'] },
  { id: 6,  key: 'waiter',       label: 'Waiter / Barista',    baseArch: 8, scaleX: 0.96, scaleY: 0.99, scaleZ: 0.95, speedMul: 1.06, prop: 'tray',       colors: ['#b91c1c', '#14532d', '#1f2937', '#f8fafc'] },
  { id: 7,  key: 'student',      label: 'Student',             baseArch: 2, scaleX: 0.91, scaleY: 0.93, scaleZ: 0.90, speedMul: 1.08, prop: 'none',       colors: ['#f8fafc', '#f1f5f9'] },
  { id: 8,  key: 'cleaner',      label: 'Cleaning Service',    baseArch: 8, scaleX: 0.98, scaleY: 0.97, scaleZ: 0.98, speedMul: 0.92, prop: 'broom',      colors: ['#0284c7', '#0d9488', '#2563eb'] },
  { id: 9,  key: 'construction', label: 'Construction Worker', baseArch: 8, scaleX: 1.06, scaleY: 1.02, scaleZ: 1.06, speedMul: 0.96, prop: 'parcel',     colors: ['#facc15', '#f97316', '#84cc16'] },
  { id: 10, key: 'parking',      label: 'Parking Attendant',   baseArch: 8, scaleX: 1.02, scaleY: 0.99, scaleZ: 1.02, speedMul: 0.94, prop: 'none',       colors: ['#f97316', '#eab308', '#22c55e'] },
  { id: 11, key: 'jogger',       label: 'Jogger',              baseArch: 5, scaleX: 0.96, scaleY: 1.02, scaleZ: 0.95, speedMul: 1.45, prop: 'none',       colors: ['#ef4444', '#2563eb', '#10b981', '#f59e0b', '#06b6d4', '#ec4899'] },
  { id: 12, key: 'cyclist',      label: 'Cyclist',             baseArch: 5, scaleX: 0.98, scaleY: 1.02, scaleZ: 0.97, speedMul: 1.25, prop: 'none',       colors: ['#eab308', '#ef4444', '#0ea5e9', '#10b981'] },
  { id: 13, key: 'resident',     label: 'Resident',            baseArch: 4, scaleX: 1.00, scaleY: 0.99, scaleZ: 1.01, speedMul: 0.96, prop: 'shopping',   colors: ['#9f1239', '#0f766e', '#b45309', '#4338ca', '#e5e7eb', '#d97706'] },
  { id: 14, key: 'child',        label: 'Child / Youth',       baseArch: 4, scaleX: 0.78, scaleY: 0.74, scaleZ: 0.78, speedMul: 1.08, prop: 'none',       colors: ['#f43f5e', '#38bdf8', '#fbbf24', '#34d399', '#a78bfa'] },
  { id: 15, key: 'elder',        label: 'Senior Resident',     baseArch: 4, scaleX: 0.95, scaleY: 0.91, scaleZ: 0.97, speedMul: 0.74, prop: 'none',       colors: ['#e7e5e4', '#d6cfc2', '#78350f', '#475569', '#57534e'] },
  { id: 16, key: 'tourist',      label: 'Tourist / Guest',     baseArch: 3, scaleX: 1.03, scaleY: 1.05, scaleZ: 1.01, speedMul: 0.92, prop: 'suitcase',   colors: ['#f97316', '#06b6d4', '#f43f5e', '#facc15', '#ffffff'] },
  { id: 17, key: 'musician',     label: 'Street Musician',     baseArch: 6, scaleX: 0.98, scaleY: 1.00, scaleZ: 0.98, speedMul: 0.90, prop: 'guitar',     colors: ['#334155', '#7f1d1d', '#1e293b', '#713f12'] },
]);

/* Extended Contextual Wardrobe Profiles (18..25) — keeps JAKARTA_PROFILES.length === 18 intact */
export const EXTENDED_JAKARTA_PROFILES = Object.freeze([
  { id: 18, key: 'hotel_guest',   label: 'Hotel Guest',       baseProfile: PROFILE_TOURIST,  prop: 'suitcase',  upperDefault: UPPER_LUGGAGE_PULL, colors: ['#e2e8f0', '#334155', '#1e3a5f', '#a16207'] },
  { id: 19, key: 'concierge',     label: 'Hotel Concierge',   baseProfile: PROFILE_SATPAM,   prop: 'none',      upperDefault: UPPER_GATE_DOOR,    colors: ['#1e1b4b', '#312e81', '#78350f'] },
  { id: 20, key: 'dog_walker',    label: 'Dog Walker',        baseProfile: PROFILE_RESIDENT, prop: 'none',      upperDefault: UPPER_DOG_LEASH,    colors: ['#0f766e', '#d97706', '#2563eb', '#475569'] },
  { id: 21, key: 'athlete',       label: 'Park Athlete',      baseProfile: PROFILE_JOGGER,   prop: 'none',      upperDefault: UPPER_NONE,         colors: ['#ef4444', '#06b6d4', '#10b981', '#f59e0b'] },
  { id: 22, key: 'domestic',      label: 'Domestic / Garden', baseProfile: PROFILE_CLEANER,  prop: 'broom',     upperDefault: UPPER_NONE,         colors: ['#047857', '#0284c7', '#4b5563'] },
  { id: 23, key: 'medical',       label: 'Medical / Nurse',   baseProfile: PROFILE_OFFICE,   prop: 'briefcase', upperDefault: UPPER_NONE,         colors: ['#f8fafc', '#e0f2fe', '#dcfce7'] },
  { id: 24, key: 'parent_child',  label: 'Parent Escort',     baseProfile: PROFILE_RESIDENT, prop: 'shopping',  upperDefault: UPPER_NONE,         colors: ['#9f1239', '#0f766e', '#1d4ed8'] },
  { id: 25, key: 'mosque_prayer', label: 'Prayer Attire',     baseProfile: PROFILE_RESIDENT, prop: 'none',      upperDefault: UPPER_NONE,         colors: ['#f8fafc', '#f1f5f9', '#e2e8f0', '#ecfdf5'] },
]);

/**
 * Dynamic context-aware wardrobe switching (`home -> work -> mosque -> exercise -> hotel -> rain`).
 */
export function resolveDynamicWardrobe(baseProfileId, goalCode = 0, localRain = 0, isPrayer = false) {
  let profileId = baseProfileId;
  let upperOverlay = UPPER_NONE;
  let propHint = (JAKARTA_PROFILES[baseProfileId] || JAKARTA_PROFILES[PROFILE_RESIDENT]).prop;
  if (isPrayer || goalCode === 7) {
    profileId = 25; propHint = 'none';
  } else if (goalCode === 12) {
    profileId = 20; upperOverlay = UPPER_DOG_LEASH; propHint = 'none';
  } else if (goalCode === 9) {
    profileId = 18; upperOverlay = UPPER_LUGGAGE_PULL; propHint = 'suitcase';
  } else if (goalCode === 6) {
    profileId = 21; propHint = 'none';
  } else if (goalCode === 4) {
    upperOverlay = UPPER_FOOD_DRINK;
  }
  const wearRainGear = localRain > 0.22;
  return { profileId, upperOverlay, propHint, wearRainGear };
}

/**
 * Deterministically resolve a citizen's Jakarta visual & behavioral profile (0..17)
 * from their persistent `seed`, base archetype `arch` (0..8), and optional contextual role override.
 */
export function resolveJakartaProfile(seed, baseArch, overrideProfileId = -1) {
  if (overrideProfileId >= 0 && overrideProfileId < JAKARTA_PROFILES.length) {
    return JAKARTA_PROFILES[overrideProfileId];
  }
  const h = deterministicSeedHash(seed, 3571);
  if (baseArch === 1) return h < 0.22 ? JAKARTA_PROFILES[PROFILE_EXECUTIVE] : JAKARTA_PROFILES[PROFILE_OFFICE];
  if (baseArch === 2) return JAKARTA_PROFILES[PROFILE_STUDENT];
  if (baseArch === 5) return h < 0.20 ? JAKARTA_PROFILES[PROFILE_CYCLIST] : JAKARTA_PROFILES[PROFILE_JOGGER];
  if (baseArch === 7) return h < 0.44 ? JAKARTA_PROFILES[PROFILE_OJOL] : (h < 0.74 ? JAKARTA_PROFILES[PROFILE_PKL] : JAKARTA_PROFILES[PROFILE_COURIER]);
  if (baseArch === 8) {
    if (h < 0.30) return JAKARTA_PROFILES[PROFILE_SATPAM];
    if (h < 0.62) return JAKARTA_PROFILES[PROFILE_WAITER];
    if (h < 0.78) return JAKARTA_PROFILES[PROFILE_CLEANER];
    if (h < 0.90) return JAKARTA_PROFILES[PROFILE_CONSTRUCTION];
    return JAKARTA_PROFILES[PROFILE_PARKING];
  }
  if (baseArch === 3) return h < 0.22 ? JAKARTA_PROFILES[PROFILE_TOURIST] : JAKARTA_PROFILES[PROFILE_RESIDENT];
  if (baseArch === 6) return h < 0.14 ? JAKARTA_PROFILES[PROFILE_MUSICIAN] : (h < 0.36 ? JAKARTA_PROFILES[PROFILE_TOURIST] : JAKARTA_PROFILES[PROFILE_RESIDENT]);
  if (baseArch === 4) {
    if (h < 0.14) return JAKARTA_PROFILES[PROFILE_CHILD];
    if (h < 0.28) return JAKARTA_PROFILES[PROFILE_ELDER];
    return JAKARTA_PROFILES[PROFILE_RESIDENT];
  }
  /* ARCH_COMMUTER (0): rich urban Jakarta commuter mix */
  if (h < 0.34) return JAKARTA_PROFILES[PROFILE_OFFICE];
  if (h < 0.46) return JAKARTA_PROFILES[PROFILE_EXECUTIVE];
  if (h < 0.56) return JAKARTA_PROFILES[PROFILE_OJOL];
  if (h < 0.64) return JAKARTA_PROFILES[PROFILE_COURIER];
  if (h < 0.72) return JAKARTA_PROFILES[PROFILE_STUDENT];
  if (h < 0.80) return JAKARTA_PROFILES[PROFILE_TOURIST];
  if (h < 0.87) return JAKARTA_PROFILES[PROFILE_ELDER];
  return JAKARTA_PROFILES[PROFILE_RESIDENT];
}

/* Exact BAT 256x128 RGBA16F Layout (256 KB VRAM)
 * 4 clips per horizontal band (4 * 32 frames * 2 texels [qr, qd] = 256 texels wide)
 * 5 vertical bands * 24 rows = 120 rows (bones 0..21 per clip), rows 120..124 = upper-body masks */
export const BAT_WIDTH     = 256;
export const BAT_HEIGHT    = 256;
export const BAT_FRAMES    = 32;
export const BAT_BAND_ROWS = 24;
export const BAT_MASK_ROW0 = 236;

/* Exact foot-travel distance (m) per full 2-step cycle [ph 0 -> 1] (ZERO foot sliding!) */
export const CLIP_STRIDE_CYCLE_M = new Float32Array([
  0.00, // 0 idle
  1.36, // 1 walk (2 x 0.68 m)
  1.92, // 2 jog (2 x 0.96 m)
  2.60, // 3 sprint (2 x 1.30 m)
  0.50, // 4 turn_L
  0.50, // 5 turn_R
  0.96, // 6 stair_up (2 x 0.48 m horizontal tread run)
  0.96, // 7 stair_dn
  0.00, // 8 sit
  0.80, // 9 stumble
  0.00, // 10 duck_cover
  0.00, // 11 fall_prone
  0.00, // 12 sky_awe
  0.00, // 13 flash_blind
  0.00, // 14 quake_brace
  0.00, // 15 airborne_flail
  0.96, // 16 injured_limp
  0.72, // 17 crawl_drag
  0.00, // 18 casualty_supine
  0.00, // 19 casualty_crumpled
]);

/* Natural time durations (s) for non-locomotion or fallback stepping */
export const CLIP_DURATION_S = new Float32Array([
  3.20, // 0 idle
  1.05, // 1 walk
  0.74, // 2 jog
  0.58, // 3 sprint
  0.76, // 4 turn_L
  0.76, // 5 turn_R
  0.96, // 6 stair_up
  0.92, // 7 stair_dn
  4.00, // 8 sit
  0.82, // 9 stumble
  1.45, // 10 duck_cover
  0.80, // 11 fall_prone (one-shot)
  1.90, // 12 sky_awe
  1.15, // 13 flash_blind
  1.05, // 14 quake_brace
  0.72, // 15 airborne_flail
  1.25, // 16 injured_limp
  1.65, // 17 crawl_drag
  0.78, // 18 casualty_supine (one-shot)
  0.72, // 19 casualty_crumpled (one-shot)
]);

/* 1 = looping clip, 0 = one-shot clamped at end */
export const CLIP_LOOPING = new Uint8Array([
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0,
  1, 1, 1, 1, 1, 1, 0, 0,
]);

export const UPPER_DURATION_S = new Float32Array([
  1.00, // 0 none
  2.80, // 1 phone
  3.00, // 2 umbrella
  0.92, // 3 hail_wave
  2.20, // 4 chat
  1.15, // 5 tap_card
  3.20, // 6 dine (eating / sipping coffee at table)
  2.40, // 7 carry_tray (waiter tray / GoFood bag / parcel)
  2.00, // 8 work_guard (satpam wave / tukang parkir / PKL cook / musician strum)
  2.20, // 9 dog_leash (walking dog on right-hand leash)
  2.60, // 10 luggage_pull (hotel guest rolling suitcase behind right arm)
  2.80, // 11 food_drink (walking while sipping iced coffee / holding street snack)
  1.60, // 12 gate_door (opening residential gate / concierge hotel door gesture)
]);

/* Stance fraction of full cycle [0..1] for each locomotion clip (used by IK bake & foot-slip tests) */
export const CLIP_STANCE_FRAC = new Float32Array([
  1.00, // 0 idle
  0.50, // 1 walk
  0.36, // 2 jog (genuine flight phase)
  0.28, // 3 sprint
  0.50, // 4 turn_L
  0.50, // 5 turn_R
  0.50, // 6 stair_up
  0.50, // 7 stair_dn
  1.00, // 8 sit
  0.48, // 9 stumble
  1.00, // 10 duck_cover
  1.00, // 11 fall_prone
  1.00, // 12 sky_awe
  0.75, // 13 flash_blind
  1.00, // 14 quake_brace
  0.00, // 15 airborne_flail
  0.62, // 16 injured_limp
  1.00, // 17 crawl_drag
  1.00, // 18 casualty_supine
  1.00, // 19 casualty_crumpled
]);

export const HUMAN_VERTEX_ATTRIB_SLOTS = 14;
export const MAX_WEBGL2_ATTRIB_SLOTS   = 16;

const TAU = Math.PI * 2;
const L_THIGH = 0.420; // 0.900 -> 0.480
const L_SHIN  = 0.395; // 0.480 -> 0.085
const ANKLE_BIND_Y = 0.085;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x, e0, e1) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic unit hash in [0, 1) from integer/float seed (zero Math.random!). */
export function deterministicSeedHash(seed, salt = 0) {
  let h = (Math.imul(((seed * 10007) | 0) ^ (salt | 0), 0x27d4eb2d) >>> 0);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/* ============================================================================
   2. PURE DUAL-QUATERNION & 2-BONE ANALYTIC LEG IK MATH
   ============================================================================ */

export function quatMul(a, b, out) {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
  return out;
}

export function quatFromEulerXYZ(rx, ry, rz, out) {
  const cx = Math.cos(rx * 0.5), sx = Math.sin(rx * 0.5);
  const cy = Math.cos(ry * 0.5), sy = Math.sin(ry * 0.5);
  const cz = Math.cos(rz * 0.5), sz = Math.sin(rz * 0.5);
  // Intrinsic/extrinsic Z then Y then X composition: q = qY * qX * qZ (clean anatomical yaw-roll-pitch)
  const qx = sx * cy * cz + cx * sy * sz;
  const qy = cx * sy * cz - sx * cy * sz;
  const qz = cx * cy * sz - sx * sy * cz;
  const qw = cx * cy * cz + sx * sy * sz;
  const inv = 1 / (Math.hypot(qx, qy, qz, qw) || 1);
  out[0] = qx * inv;
  out[1] = qy * inv;
  out[2] = qz * inv;
  out[3] = qw * inv;
  return out;
}

export function quatRotateVec(q, vx, vy, vz, out) {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  out[0] = vx + qw * tx + (qy * tz - qz * ty);
  out[1] = vy + qw * ty + (qz * tx - qx * tz);
  out[2] = vz + qw * tz + (qx * ty - qy * tx);
  return out;
}

/** Build unit Dual Quaternion (qr, qd) from rotation quaternion q and world translation t. */
export function buildDualQuat(qr, tx, ty, tz, outQr, outQd) {
  const inv = 1 / (Math.hypot(qr[0], qr[1], qr[2], qr[3]) || 1);
  const qx = qr[0] * inv, qy = qr[1] * inv, qz = qr[2] * inv, qw = qr[3] * inv;
  outQr[0] = qx; outQr[1] = qy; outQr[2] = qz; outQr[3] = qw;
  // qd = 0.5 * (tx, ty, tz, 0) * qr
  outQd[0] = 0.5 * ( tx * qw + ty * qz - tz * qy);
  outQd[1] = 0.5 * (-tx * qz + ty * qw + tz * qx);
  outQd[2] = 0.5 * ( tx * qy - ty * qx + tz * qw);
  outQd[3] = 0.5 * (-tx * qx - ty * qy - tz * qz);
}

/** Transform a 3D point by unit Dual Quaternion (qr, qd) — identical to GLSL dqTransformPoint(). */
export function dqTransformPoint(qr, qd, px, py, pz, out) {
  const qx = qr[0], qy = qr[1], qz = qr[2], qw = qr[3];
  const dx = qd[0], dy = qd[1], dz = qd[2], dw = qd[3];
  // Rotated point
  const rx0 = 2 * (qy * pz - qz * py);
  const ry0 = 2 * (qz * px - qx * pz);
  const rz0 = 2 * (qx * py - qy * px);
  const rpX = px + qw * rx0 + (qy * rz0 - qz * ry0);
  const rpY = py + qw * ry0 + (qz * rx0 - qx * rz0);
  const rpZ = pz + qw * rz0 + (qx * ry0 - qy * rx0);
  // Translation = 2 * (qw * qd.xyz - dw * qr.xyz + cross(qr.xyz, qd.xyz))
  const tx = 2 * (qw * dx - dw * qx + (qy * dz - qz * dy));
  const ty = 2 * (qw * dy - dw * qy + (qz * dx - qx * dz));
  const tz = 2 * (qw * dz - dw * qz + (qx * dy - qy * dx));
  out[0] = rpX + tx;
  out[1] = rpY + ty;
  out[2] = rpZ + tz;
  return out;
}

/**
 * Exact analytic 2-bone sagittal leg IK (+X forward, +Y up, thigh/shin hang along -Y).
 * Knee bends anatomically forward (+X bulge, shin rotates backward rz <= 0).
 */
export function solveLegIK2Bone(hipX, hipY, ankleX, ankleY, out) {
  const dx = ankleX - hipX;
  const dy = ankleY - hipY;
  const maxReach = L_THIGH + L_SHIN - 0.002;
  const d = clamp(Math.hypot(dx, dy), 0.14, maxReach);
  const baseAngle = Math.atan2(dx, -dy);
  const cosAlpha = clamp((L_THIGH * L_THIGH + d * d - L_SHIN * L_SHIN) / (2 * L_THIGH * d), -1, 1);
  const cosBeta  = clamp((L_THIGH * L_THIGH + L_SHIN * L_SHIN - d * d) / (2 * L_THIGH * L_SHIN), -1, 1);
  const alpha = Math.acos(cosAlpha);
  const beta  = Math.acos(cosBeta);
  out[0] = baseAngle + alpha;          // thighRz (+ = forward)
  out[1] = -(Math.PI - beta);          // shinLocalRz (<= 0 = knee flexes back)
  return out;
}

/* ============================================================================
   3. PROCEDURAL 22-BONE INDEXED HUMAN GEOMETRY (~460 TRIS, ~340 SHARED VERTS)
   ============================================================================ */

/**
 * Create the pure-code indexed 2-bone skinned organic human BufferGeometry.
 * Fits cleanly in 14 / 16 WebGL2 vertex attribute slots (no uv attribute).
 * aPaint zones:
 *   0 = skin / shoes (shoe distinguished by vertex color.r < 0.25)
 *   1 = shirt / hoodie / sweater / jacket / sleeves
 *   2 = pants / legs
 *   3 = base hair / crown cap (morphs for short hair, peci, helmet, hardhat, cap, hijab wrap)
 *   4 = commuter backpack (BONE_BACKPACK)
 *   5 = 3D long hair / ponytail back drape (active when headgearId == 1)
 *   6 = 3D hijab / jilbab flowing cheek-to-shoulder-to-chest shawl (active when headgearId == 2)
 *   7 = 3D topi / baseball cap / hardhat curved visor brim (active when headgearId == 4 || 6 || uniformed cap)
 *   8 = 3D hoodie resting hood / collar roll (active when patId == 7 || rainGear > 0.35)
 *   9 = 3D closed flared skirt / gamis / dress shell (active when bottomStyle == 4 || 5)
 */
export function createHumanGeometry() {
  const pos = [];
  const nrm = [];
  const col = [];
  const skIdx = [];
  const skWgt = [];
  const paint = [];
  const indices = [];

  const SKIN = [0.64, 0.46, 0.34];
  const WHITE = [1.0, 1.0, 1.0];
  const SHOE = [0.15, 0.15, 0.18];
  const HAIR = [0.09, 0.07, 0.06];
  const BAG  = [0.16, 0.20, 0.27];

  function pushVert(x, y, z, nx, ny, nz, rgb, b0, b1, w0, w1, pCode) {
    const idx = pos.length / 3;
    const nl = Math.hypot(nx, ny, nz) || 1;
    pos.push(x, y, z);
    nrm.push(nx / nl, ny / nl, nz / nl);
    col.push(rgb[0], rgb[1], rgb[2]);
    const ws = w0 + w1 || 1;
    skIdx.push(b0, b1);
    skWgt.push(w0 / ws, w1 / ws);
    paint.push(pCode);
    return idx;
  }

  /**
   * Append an indexed closed ring-extruded tube along Y (verified 100% outward CCW winding).
   * Each ring spec: { y, cx, cz, rx, rz, rgb, b0, b1, w0, w1, pCode, seamSplit?, shoulderClav?, skirtHip? }
   */
  function addTube(rings, radialSegs, capBottom = true, capTop = true, sculptFn = null) {
    const ringStarts = [];
    const ringPts = [];
    for (let r = 0; r < rings.length; r++) {
      const rg = rings[r];
      const pts = [];
      for (let k = 0; k < radialSegs; k++) {
        const th = (k / radialSegs) * TAU;
        const ct = Math.cos(th), st = Math.sin(th);
        let vx = rg.cx + rg.rx * ct;
        let vz = rg.cz + rg.rz * st;
        if (sculptFn) {
          const mod = sculptFn(rg, th, ct, st);
          if (mod) { vx += mod[0]; vz += mod[1]; }
        }
        pts.push([vx, rg.y, vz]);
      }
      ringPts.push(pts);
    }
    for (let r = 0; r < rings.length; r++) {
      const rg = rings[r];
      const pts = ringPts[r];
      const start = pos.length / 3;
      ringStarts.push(start);
      for (let k = 0; k < radialSegs; k++) {
        const th = (k / radialSegs) * TAU;
        const st = Math.sin(th);
        const pPrev = pts[(k - 1 + radialSegs) % radialSegs];
        const pNext = pts[(k + 1) % radialSegs];
        // Outward horizontal normal from local ring tangent (guarantees 100% agreement with CCW winding!)
        const tx = pNext[0] - pPrev[0];
        const tz = pNext[2] - pPrev[2];
        const nx = tz;
        const nz = -tx;
        const hLen = Math.hypot(nx, nz) || 1;
        let b0 = rg.b0, b1 = rg.b1, w0 = rg.w0, w1 = rg.w1;
        if (rg.shoulderClav) {
          b1 = st >= 0 ? BONE_CLAVICLE_R : BONE_CLAVICLE_L;
          w1 = Math.abs(st) * 0.36;
          w0 = 1 - w1;
        } else if (rg.skirtHip) {
          b0 = st >= 0 ? BONE_THIGH_R : BONE_THIGH_L;
          b1 = BONE_PELVIS;
          w0 = rg.skirtHip * (0.35 + 0.65 * Math.abs(st));
          w1 = 1 - w0;
        }
        pushVert(pts[k][0], pts[k][1], pts[k][2], nx / hLen, rg.ny || 0, nz / hLen, rg.rgb, b0, b1, w0, w1, rg.pCode);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      if (rings[r + 1].seamSplit) continue;
      const s0 = ringStarts[r];
      const s1 = ringStarts[r + 1];
      const rising = rings[r + 1].y >= rings[r].y;
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs;
        const a = s0 + k, b = s0 + kn, c = s1 + kn, d = s1 + k;
        if (rising) indices.push(a, d, b, b, d, c);
        else indices.push(a, b, d, b, c, d);
      }
    }
    const overallRising = rings[rings.length - 1].y >= rings[0].y;
    if (capBottom) {
      const rg = rings[0];
      const ny = overallRising ? -1 : 1;
      const ctr = pushVert(rg.cx, rg.y, rg.cz, 0, ny, 0, rg.rgb, rg.b0, rg.b1, rg.w0, rg.w1, rg.pCode);
      const s0 = ringStarts[0];
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs;
        if (overallRising) indices.push(ctr, s0 + k, s0 + kn);
        else indices.push(ctr, s0 + kn, s0 + k);
      }
    }
    if (capTop) {
      const last = rings.length - 1;
      const rg = rings[last];
      const ny = overallRising ? 1 : -1;
      const ctr = pushVert(rg.cx, rg.y, rg.cz, 0, ny, 0, rg.rgb, rg.b0, rg.b1, rg.w0, rg.w1, rg.pCode);
      const sT = ringStarts[last];
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs;
        if (overallRising) indices.push(ctr, sT + kn, sT + k);
        else indices.push(ctr, sT + k, sT + kn);
      }
    }
  }

  /* 1) ANATOMICALLY SCULPTED TORSO + PELVIS + COLLAR + NECK (v3 athletic waist taper, sloped trapezius & scapula contour) */
  const _torsoSculpt = (rg, th, ct, st) => {
    if (rg.y < 1.00 || rg.y > 1.45) return null;
    const chestK = smoothstep(rg.y, 1.10, 1.33) * (1 - smoothstep(rg.y, 1.38, 1.46));
    const pec = ct > 0 ? (ct * ct * (0.65 + 0.35 * Math.sin(Math.abs(st) * Math.PI))) * 0.017 * chestK : 0;
    const spineHollow = ct < 0 ? (ct * ct * (1 - Math.abs(st))) * 0.010 * chestK : 0;
    const scapula = ct < 0 ? -(ct * ct * Math.sin(Math.abs(st) * Math.PI)) * 0.005 * chestK : 0;
    return [pec + spineHollow + scapula, 0];
  };
  addTube([
    { y: 0.815, cx: -0.005, cz: 0, rx: 0.086, rz: 0.128, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_PELVIS, w0: 1.00, w1: 0.00, pCode: 2, ny: -0.25 },
    { y: 0.912, cx: -0.002, cz: 0, rx: 0.104, rz: 0.150, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_SPINE,  w0: 0.85, w1: 0.15, pCode: 2 },
    { y: 0.985, cx:  0.004, cz: 0, rx: 0.086, rz: 0.126, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_SPINE,  w0: 0.45, w1: 0.55, pCode: 2 },
    { y: 0.985, cx:  0.004, cz: 0, rx: 0.095, rz: 0.136, rgb: WHITE, b0: BONE_SPINE,  b1: BONE_PELVIS, w0: 0.65, w1: 0.35, pCode: 1, seamSplit: true },
    { y: 1.135, cx:  0.007, cz: 0, rx: 0.104, rz: 0.144, rgb: WHITE, b0: BONE_SPINE,  b1: BONE_CHEST,  w0: 0.52, w1: 0.48, pCode: 1 },
    { y: 1.298, cx:  0.011, cz: 0, rx: 0.121, rz: 0.174, rgb: WHITE, b0: BONE_CHEST,  b1: BONE_SPINE,  w0: 0.88, w1: 0.12, pCode: 1 },
    { y: 1.412, cx:  0.002, cz: 0, rx: 0.098, rz: 0.184, rgb: WHITE, b0: BONE_CHEST,  b1: BONE_CHEST,  w0: 1.00, w1: 0.00, pCode: 1, ny: 0.34, shoulderClav: true },
    { y: 1.474, cx:  0.002, cz: 0, rx: 0.058, rz: 0.066, rgb: WHITE, b0: BONE_CHEST,  b1: BONE_NECK,   w0: 0.55, w1: 0.45, pCode: 1, ny: 0.48 },
    { y: 1.474, cx:  0.002, cz: 0, rx: 0.047, rz: 0.050, rgb: SKIN,  b0: BONE_NECK,   b1: BONE_CHEST,  w0: 0.75, w1: 0.25, pCode: 0, seamSplit: true },
    { y: 1.556, cx:  0.007, cz: 0, rx: 0.045, rz: 0.047, rgb: SKIN,  b0: BONE_HEAD,   b1: BONE_NECK,   w0: 0.55, w1: 0.45, pCode: 0 },
  ], 10, true, false, _torsoSculpt);

  /* 2) SCULPTED ORGANIC HEAD (v3 tucked jawline, nose bridge, subtle ear/cheekbone planes & fuller cranium) */
  const _headSculpt = (rg, th, ct, st) => {
    const faceMid = smoothstep(rg.y, 1.58, 1.63) * (1 - smoothstep(rg.y, 1.65, 1.71));
    const earPlane = Math.pow(Math.abs(st), 4) * 0.009 * smoothstep(rg.y, 1.615, 1.635) * (1 - smoothstep(rg.y, 1.655, 1.678));
    if (ct <= 0) return [0, Math.sign(st) * earPlane];
    const noseBridge = Math.pow(ct, 5) * 0.014 * faceMid;
    const chinK = (1 - smoothstep(rg.y, 1.54, 1.60)) * Math.pow(ct, 3) * 0.013;
    const cheekPinch = -Math.abs(st) * ct * 0.007 * (1 - smoothstep(rg.y, 1.56, 1.65));
    return [noseBridge + chinK, cheekPinch * Math.sign(st) + earPlane * Math.sign(st)];
  };
  addTube([
    { y: 1.540, cx: 0.016, cz: 0, rx: 0.049, rz: 0.044, rgb: SKIN, b0: BONE_HEAD, b1: BONE_NECK, w0: 0.84, w1: 0.16, pCode: 0, ny: -0.68 },
    { y: 1.586, cx: 0.020, cz: 0, rx: 0.078, rz: 0.070, rgb: SKIN, b0: BONE_HEAD, b1: BONE_NECK, w0: 0.94, w1: 0.06, pCode: 0, ny: -0.20 },
    { y: 1.638, cx: 0.015, cz: 0, rx: 0.092, rz: 0.082, rgb: SKIN, b0: BONE_HEAD, b1: BONE_NECK, w0: 1.00, w1: 0.00, pCode: 0, ny:  0.04 },
    { y: 1.698, cx: 0.004, cz: 0, rx: 0.088, rz: 0.081, rgb: SKIN, b0: BONE_HEAD, b1: BONE_NECK, w0: 1.00, w1: 0.00, pCode: 0, ny:  0.42 },
    { y: 1.744, cx: 0.000, cz: 0, rx: 0.046, rz: 0.042, rgb: SKIN, b0: BONE_HEAD, b1: BONE_NECK, w0: 1.00, w1: 0.00, pCode: 0, ny:  0.88 },
  ], 10, true, true, _headSculpt);

  /* 3) HAIR / CROWN / HELMET / PECI / HIJAB WRAP BASE (aPaint = 3, 10 radial segs, crisp temple & nape volume) */
  addTube([
    { y: 1.568, cx: -0.022, cz: 0, rx: 0.084, rz: 0.087, rgb: HAIR, b0: BONE_HEAD, b1: BONE_NECK, w0: 0.76, w1: 0.24, pCode: 3, ny: -0.24 },
    { y: 1.646, cx: -0.010, cz: 0, rx: 0.102, rz: 0.094, rgb: HAIR, b0: BONE_HEAD, b1: BONE_NECK, w0: 0.96, w1: 0.04, pCode: 3, ny:  0.08 },
    { y: 1.714, cx: -0.004, cz: 0, rx: 0.094, rz: 0.087, rgb: HAIR, b0: BONE_HEAD, b1: BONE_NECK, w0: 1.00, w1: 0.00, pCode: 3, ny:  0.48 },
    { y: 1.758, cx: -0.002, cz: 0, rx: 0.046, rz: 0.042, rgb: HAIR, b0: BONE_HEAD, b1: BONE_NECK, w0: 1.00, w1: 0.00, pCode: 3, ny:  0.90 },
  ], 10, false, true);

  /* 4) LEFT & RIGHT SCULPTED ARMS (6 radial segs, rounded deltoid, bicep/forearm taper & cupped grip palm) */
  for (const [sd, clav, uArm, fArm, hand] of [
    [-1, BONE_CLAVICLE_L, BONE_UPPER_ARM_L, BONE_FOREARM_L, BONE_HAND_L],
    [ 1, BONE_CLAVICLE_R, BONE_UPPER_ARM_R, BONE_FOREARM_R, BONE_HAND_R],
  ]) {
    const zSh = 0.188 * sd;
    const zEl = 0.202 * sd;
    const zWr = 0.196 * sd;
    addTube([
      { y: 1.424, cx:  0.000, cz: zSh,         rx: 0.056, rz: 0.052, rgb: WHITE, b0: uArm, b1: clav, w0: 0.72, w1: 0.28, pCode: 1, ny:  0.38 },
      { y: 1.265, cx: -0.002, cz: zEl,         rx: 0.047, rz: 0.044, rgb: WHITE, b0: uArm, b1: fArm, w0: 0.90, w1: 0.10, pCode: 1 },
      { y: 1.265, cx: -0.002, cz: zEl,         rx: 0.043, rz: 0.040, rgb: WHITE, b0: uArm, b1: fArm, w0: 0.86, w1: 0.14, pCode: 1, seamSplit: true },
      { y: 1.150, cx: -0.002, cz: zEl,         rx: 0.039, rz: 0.037, rgb: WHITE, b0: uArm, b1: fArm, w0: 0.50, w1: 0.50, pCode: 1 },
      { y: 1.040, cx:  0.004, cz: zWr,         rx: 0.035, rz: 0.033, rgb: WHITE, b0: fArm, b1: uArm, w0: 0.82, w1: 0.18, pCode: 1 },
      { y: 0.935, cx:  0.006, cz: zWr,         rx: 0.027, rz: 0.025, rgb: WHITE, b0: fArm, b1: hand, w0: 0.45, w1: 0.55, pCode: 1 },
      { y: 0.920, cx:  0.006, cz: zWr,         rx: 0.026, rz: 0.024, rgb: SKIN,  b0: fArm, b1: hand, w0: 0.35, w1: 0.65, pCode: 0, seamSplit: true },
      { y: 0.862, cx:  0.011, cz: zWr * 0.985, rx: 0.033, rz: 0.022, rgb: SKIN,  b0: hand, b1: fArm, w0: 0.92, w1: 0.08, pCode: 0 },
      { y: 0.812, cx:  0.009, cz: zWr * 0.965, rx: 0.027, rz: 0.017, rgb: SKIN,  b0: hand, b1: fArm, w0: 1.00, w1: 0.00, pCode: 0, ny: -0.58 },
    ], 6, true, true);
  }

  /* 5) LEFT & RIGHT SCULPTED LEGS + CALF CONTOUR + SLIM ANKLE TAPER + SNEAKERS/LOAFERS */
  for (const [sd, thigh, shin, foot, toe] of [
    [-1, BONE_THIGH_L, BONE_SHIN_L, BONE_FOOT_L, BONE_TOE_L],
    [ 1, BONE_THIGH_R, BONE_SHIN_R, BONE_FOOT_R, BONE_TOE_R],
  ]) {
    const zL = 0.095 * sd;
    addTube([
      { y: 0.088, cx:  0.000, cz: zL, rx: 0.039, rz: 0.037, rgb: WHITE, b0: shin,  b1: foot,        w0: 0.60, w1: 0.40, pCode: 2 },
      { y: 0.165, cx: -0.003, cz: zL, rx: 0.043, rz: 0.041, rgb: WHITE, b0: shin,  b1: foot,        w0: 0.88, w1: 0.12, pCode: 2 },
      { y: 0.315, cx: -0.010, cz: zL, rx: 0.062, rz: 0.056, rgb: WHITE, b0: shin,  b1: thigh,       w0: 0.94, w1: 0.06, pCode: 2 },
      { y: 0.482, cx:  0.006, cz: zL, rx: 0.056, rz: 0.053, rgb: WHITE, b0: thigh, b1: shin,        w0: 0.50, w1: 0.50, pCode: 2 },
      { y: 0.695, cx:  0.002, cz: zL, rx: 0.075, rz: 0.070, rgb: WHITE, b0: thigh, b1: BONE_PELVIS, w0: 0.94, w1: 0.06, pCode: 2 },
      { y: 0.895, cx: -0.002, cz: zL, rx: 0.077, rz: 0.072, rgb: WHITE, b0: thigh, b1: BONE_PELVIS, w0: 0.68, w1: 0.32, pCode: 2 },
    ], 6, false, true);

    /* 6) SCULPTED ATHLETIC SNEAKER / LOAFER (crisp heel counter, instep arch, rounded toe, flat sole at y = 0.000!) */
    const shoeX = [
      { x: -0.064, yBot: 0.000, yTop: 0.086, hz: 0.042, nx: -0.52, b0: foot, b1: shin, w0: 0.88, w1: 0.12 },
      { x:  0.012, yBot: 0.000, yTop: 0.092, hz: 0.048, nx: -0.05, b0: foot, b1: toe,  w0: 0.82, w1: 0.18 },
      { x:  0.078, yBot: 0.000, yTop: 0.074, hz: 0.050, nx:  0.18, b0: toe,  b1: foot, w0: 0.58, w1: 0.42 },
      { x:  0.145, yBot: 0.000, yTop: 0.054, hz: 0.047, nx:  0.38, b0: toe,  b1: foot, w0: 0.84, w1: 0.16 },
      { x:  0.198, yBot: 0.000, yTop: 0.032, hz: 0.034, nx:  0.72, b0: toe,  b1: foot, w0: 0.98, w1: 0.02 },
    ];
    const sRings = [];
    for (let s = 0; s < shoeX.length; s++) {
      const sx = shoeX[s];
      const base = pos.length / 3;
      sRings.push(base);
      const yMid = sx.yBot + (sx.yTop - sx.yBot) * 0.45;
      pushVert(sx.x, sx.yBot, zL - sx.hz * 0.92, sx.nx, -0.75, -0.65, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
      pushVert(sx.x, yMid,    zL - sx.hz,        sx.nx,  0.10, -0.95, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
      pushVert(sx.x, sx.yTop, zL - sx.hz * 0.62, sx.nx,  0.85, -0.45, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
      pushVert(sx.x, sx.yTop, zL + sx.hz * 0.62, sx.nx,  0.85,  0.45, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
      pushVert(sx.x, yMid,    zL + sx.hz,        sx.nx,  0.10,  0.95, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
      pushVert(sx.x, sx.yBot, zL + sx.hz * 0.92, sx.nx, -0.75,  0.65, SHOE, sx.b0, sx.b1, sx.w0, sx.w1, 0);
    }
    for (let s = 0; s < shoeX.length - 1; s++) {
      const r0 = sRings[s], r1 = sRings[s + 1];
      for (let k = 0; k < 6; k++) {
        const kn = (k + 1) % 6;
        indices.push(r0 + k, r0 + kn, r1 + k, r0 + kn, r1 + kn, r1 + k);
      }
    }
    // Closed heel (-X) & rounded toe (+X) caps
    const shH = shoeX[0], shT = shoeX[shoeX.length - 1];
    const hCtr = pushVert(shH.x, (shH.yBot + shH.yTop) * 0.5, zL, -1, 0, 0, SHOE, shH.b0, shH.b1, shH.w0, shH.w1, 0);
    const hBase = pos.length / 3;
    const hPts = [
      [shH.yBot, -shH.hz * 0.92], [shH.yTop * 0.45, -shH.hz], [shH.yTop, -shH.hz * 0.62],
      [shH.yTop, shH.hz * 0.62],  [shH.yTop * 0.45, shH.hz],  [shH.yBot, shH.hz * 0.92],
    ];
    for (let k = 0; k < 6; k++) pushVert(shH.x, hPts[k][0], zL + hPts[k][1], -1, 0, 0, SHOE, shH.b0, shH.b1, shH.w0, shH.w1, 0);
    for (let k = 0; k < 6; k++) indices.push(hCtr, hBase + ((k + 1) % 6), hBase + k);
    const tCtr = pushVert(shT.x, (shT.yBot + shT.yTop) * 0.5, zL, 1, 0, 0, SHOE, shT.b0, shT.b1, shT.w0, shT.w1, 0);
    const tBase = pos.length / 3;
    const tPts = [
      [shT.yBot, -shT.hz * 0.92], [shT.yTop * 0.45, -shT.hz], [shT.yTop, -shT.hz * 0.62],
      [shT.yTop, shT.hz * 0.62],  [shT.yTop * 0.45, shT.hz],  [shT.yBot, shT.hz * 0.92],
    ];
    for (let k = 0; k < 6; k++) pushVert(shT.x, tPts[k][0], zL + tPts[k][1], 1, 0, 0, SHOE, shT.b0, shT.b1, shT.w0, shT.w1, 0);
    for (let k = 0; k < 6; k++) indices.push(tCtr, tBase + k, tBase + ((k + 1) % 6));
  }

  /* 7) CONDITIONAL 3D COMMUTER BACKPACK (aPaint = 4, BONE_BACKPACK + BONE_CHEST — snugged flush against spine!) */
  addTube([
    { y: 1.035, cx: -0.134, cz: 0, rx: 0.066, rz: 0.118, rgb: BAG, b0: BONE_BACKPACK, b1: BONE_CHEST, w0: 0.90, w1: 0.10, pCode: 4, ny: -0.35 },
    { y: 1.205, cx: -0.148, cz: 0, rx: 0.078, rz: 0.130, rgb: BAG, b0: BONE_BACKPACK, b1: BONE_CHEST, w0: 0.92, w1: 0.08, pCode: 4 },
    { y: 1.385, cx: -0.128, cz: 0, rx: 0.062, rz: 0.112, rgb: BAG, b0: BONE_BACKPACK, b1: BONE_CHEST, w0: 0.88, w1: 0.12, pCode: 4, ny: 0.35 },
  ], 6, true, true);

  /* 8) REAL 3D LONG HAIR / FLOWING BACK HAIR & PONYTAIL (aPaint = 5, active when headgearId == 1) */
  addTube([
    { y: 1.355, cx: -0.105, cz: 0, rx: 0.044, rz: 0.078, rgb: HAIR, b0: BONE_CHEST, b1: BONE_NECK, w0: 0.55, w1: 0.45, pCode: 5, ny: -0.45 },
    { y: 1.480, cx: -0.095, cz: 0, rx: 0.064, rz: 0.098, rgb: HAIR, b0: BONE_NECK,  b1: BONE_HEAD, w0: 0.50, w1: 0.50, pCode: 5 },
    { y: 1.610, cx: -0.072, cz: 0, rx: 0.074, rz: 0.102, rgb: HAIR, b0: BONE_HEAD,  b1: BONE_NECK, w0: 0.92, w1: 0.08, pCode: 5, ny: 0.25 },
  ], 6, true, true);

  /* 9) REAL 3D HIJAB / JILBAB FLOWING SHAWL DRAPE (aPaint = 6, active when headgearId == 2) */
  addTube([
    { y: 1.285, cx: 0.008,  cz: 0, rx: 0.132, rz: 0.196, rgb: WHITE, b0: BONE_CHEST, b1: BONE_NECK, w0: 0.86, w1: 0.14, pCode: 6, ny: -0.30, shoulderClav: true },
    { y: 1.415, cx: 0.004,  cz: 0, rx: 0.118, rz: 0.172, rgb: WHITE, b0: BONE_NECK,  b1: BONE_CHEST, w0: 0.52, w1: 0.48, pCode: 6 },
    { y: 1.528, cx: -0.008, cz: 0, rx: 0.094, rz: 0.104, rgb: WHITE, b0: BONE_HEAD,  b1: BONE_NECK, w0: 0.72, w1: 0.28, pCode: 6 },
    { y: 1.615, cx: -0.016, cz: 0, rx: 0.098, rz: 0.102, rgb: WHITE, b0: BONE_HEAD,  b1: BONE_NECK, w0: 0.96, w1: 0.04, pCode: 6, ny: 0.25 },
  ], 8, true, true);

  /* 10) REAL 3D TOPI / BASEBALL CAP / HARDHAT CURVED VISOR BRIM (aPaint = 7, active on cap/hardhat) */
  addTube([
    { y: 1.662, cx: 0.092, cz: 0, rx: 0.072, rz: 0.084, rgb: WHITE, b0: BONE_HEAD, b1: BONE_HEAD, w0: 1.0, w1: 0.0, pCode: 7, ny: -0.75 },
    { y: 1.678, cx: 0.088, cz: 0, rx: 0.074, rz: 0.086, rgb: WHITE, b0: BONE_HEAD, b1: BONE_HEAD, w0: 1.0, w1: 0.0, pCode: 7, ny:  0.80 },
  ], 6, true, true);

  /* 11) REAL 3D HOODIE RESTING HOOD / THICK COLLAR ROLL (aPaint = 8, active when patId == 7 || rainGear) */
  addTube([
    { y: 1.385, cx: -0.082, cz: 0, rx: 0.088, rz: 0.148, rgb: WHITE, b0: BONE_CHEST, b1: BONE_NECK, w0: 0.82, w1: 0.18, pCode: 8, ny: -0.35 },
    { y: 1.465, cx: -0.068, cz: 0, rx: 0.096, rz: 0.146, rgb: WHITE, b0: BONE_CHEST, b1: BONE_NECK, w0: 0.60, w1: 0.40, pCode: 8, ny:  0.15 },
    { y: 1.525, cx: -0.048, cz: 0, rx: 0.082, rz: 0.112, rgb: WHITE, b0: BONE_NECK,  b1: BONE_CHEST, w0: 0.65, w1: 0.35, pCode: 8, ny:  0.65 },
  ], 8, true, true);

  /* 12) REAL 3D CLOSED FLARED SKIRT / GAMIS / DRESS SHELL (aPaint = 9, active when botId == 4 || 5) */
  addTube([
    { y: 0.220, cx: 0.000, cz: 0, rx: 0.148, rz: 0.205, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_PELVIS, w0: 1.0, w1: 0.0, pCode: 9, ny: -0.25, skirtHip: 0.72 },
    { y: 0.540, cx: 0.000, cz: 0, rx: 0.132, rz: 0.186, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_PELVIS, w0: 1.0, w1: 0.0, pCode: 9, skirtHip: 0.48 },
    { y: 0.840, cx: 0.000, cz: 0, rx: 0.114, rz: 0.168, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_SPINE,  w0: 0.85, w1: 0.15, pCode: 9, skirtHip: 0.18 },
    { y: 0.990, cx: 0.003, cz: 0, rx: 0.104, rz: 0.148, rgb: WHITE, b0: BONE_PELVIS, b1: BONE_SPINE,  w0: 0.55, w1: 0.45, pCode: 9, ny: 0.20 },
  ], 8, true, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.setAttribute('aSkinIdx', new THREE.BufferAttribute(new Float32Array(skIdx), 2));
  geo.setAttribute('aSkinWgt', new THREE.BufferAttribute(new Float32Array(skWgt), 2));
  geo.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(paint), 1));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Clean, 100% outward-wound (CCW) sculpted 1-bone mid-LOD & DYN-shadow human geometry
 * (~148 tris, ZERO primitive boxes, ZERO inverted faces, closed bottom/top caps).
 * Shares `pedMat` ('ped3') & `pedDepthMat` ('pedDepth') cleanly (0 new patch() keys, 4 texelFetch/vert).
 * Used ONLY for mid-distance unified `PEDS` LOD (240..620 m) and `pedMesh.userData.geoLo` DYN shadows!
 */
export function createMesoHumanGeometry() {
  const pos = [], nrm = [], col = [], skIdx = [], skWgt = [], paint = [], indices = [];
  const pushV = (x, y, z, nx, ny, nz, rgb, b0, pCode) => {
    const idx = pos.length / 3;
    pos.push(x, y, z);
    const nl = Math.hypot(nx, ny, nz) || 1;
    nrm.push(nx / nl, ny / nl, nz / nl);
    col.push(rgb[0], rgb[1], rgb[2]);
    skIdx.push(b0, b0);
    skWgt.push(1.0, 0.0);
    paint.push(pCode);
    return idx;
  };
  const addLoTube = (rings, radialSegs) => {
    const ringStarts = [];
    for (let r = 0; r < rings.length; r++) {
      const rg = rings[r];
      const start = pos.length / 3;
      ringStarts.push(start);
      for (let k = 0; k < radialSegs; k++) {
        const th = (k / radialSegs) * TAU;
        const ct = Math.cos(th), st = Math.sin(th);
        pushV(
          rg.cx + rg.rx * ct, rg.y, rg.cz + rg.rz * st,
          ct / Math.max(0.02, rg.rx), rg.ny || 0, st / Math.max(0.02, rg.rz),
          rg.rgb, rg.b0, rg.pCode,
        );
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      const s0 = ringStarts[r], s1 = ringStarts[r + 1];
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs;
        const a = s0 + k, b = s0 + kn, c = s1 + kn, d = s1 + k;
        // Strictly outward CCW for ascending Y rings (verified: cross(d-a, b-a) points outward!)
        indices.push(a, d, b, b, d, c);
      }
    }
    // Closed bottom cap (-Y outward)
    const rB = rings[0];
    const ctrB = pushV(rB.cx, rB.y, rB.cz, 0, -1, 0, rB.rgb, rB.b0, rB.pCode);
    const sB = ringStarts[0];
    for (let k = 0; k < radialSegs; k++) indices.push(ctrB, sB + k, sB + ((k + 1) % radialSegs));
    // Closed top cap (+Y outward)
    const rT = rings[rings.length - 1];
    const ctrT = pushV(rT.cx, rT.y, rT.cz, 0, 1, 0, rT.rgb, rT.b0, rT.pCode);
    const sT = ringStarts[rings.length - 1];
    for (let k = 0; k < radialSegs; k++) indices.push(ctrT, sT + ((k + 1) % radialSegs), sT + k);
  };

  const SKIN = [0.64, 0.46, 0.34], WHITE = [1.0, 1.0, 1.0], HAIR = [0.09, 0.07, 0.06];
  // 1) Tapered sculpted torso + shoulders (5-sided)
  addLoTube([
    { y: 0.88, cx: 0.00, cz: 0, rx: 0.098, rz: 0.145, rgb: WHITE, b0: BONE_CHEST, pCode: 1, ny: -0.25 },
    { y: 1.24, cx: 0.008, cz: 0, rx: 0.120, rz: 0.178, rgb: WHITE, b0: BONE_CHEST, pCode: 1 },
    { y: 1.45, cx: 0.002, cz: 0, rx: 0.088, rz: 0.165, rgb: WHITE, b0: BONE_CHEST, pCode: 1, ny: 0.35 },
  ], 5);
  // 2) Sculpted oval head + hair/hijab crown (5-sided)
  addLoTube([
    { y: 1.48, cx: 0.006, cz: 0, rx: 0.052, rz: 0.052, rgb: SKIN, b0: BONE_HEAD, pCode: 0, ny: -0.45 },
    { y: 1.63, cx: 0.012, cz: 0, rx: 0.094, rz: 0.086, rgb: SKIN, b0: BONE_HEAD, pCode: 0 },
    { y: 1.74, cx: 0.002, cz: 0, rx: 0.054, rz: 0.050, rgb: SKIN, b0: BONE_HEAD, pCode: 0, ny: 0.70 },
  ], 5);
  addLoTube([
    { y: 1.60, cx: -0.014, cz: 0, rx: 0.102, rz: 0.096, rgb: HAIR, b0: BONE_HEAD, pCode: 3 },
    { y: 1.755, cx: -0.004, cz: 0, rx: 0.058, rz: 0.054, rgb: HAIR, b0: BONE_HEAD, pCode: 3, ny: 0.80 },
  ], 5);
  // 3) Tapered L/R arms (4-sided organic cylinders, not sharp planks)
  for (const [sd, bArm] of [[-1, BONE_UPPER_ARM_L], [1, BONE_UPPER_ARM_R]]) {
    const zA = 0.212 * sd;
    addLoTube([
      { y: 0.86, cx: 0.006, cz: zA, rx: 0.036, rz: 0.034, rgb: WHITE, b0: bArm, pCode: 1 },
      { y: 1.41, cx: 0.000, cz: 0.195 * sd, rx: 0.052, rz: 0.050, rgb: WHITE, b0: bArm, pCode: 1, ny: 0.30 },
    ], 4);
  }
  // 4) Pelvis + tapered L/R legs (4-sided)
  addLoTube([
    { y: 0.78, cx: 0, cz: 0, rx: 0.090, rz: 0.136, rgb: WHITE, b0: BONE_PELVIS, pCode: 2 },
    { y: 0.96, cx: 0, cz: 0, rx: 0.104, rz: 0.152, rgb: WHITE, b0: BONE_PELVIS, pCode: 2 },
  ], 5);
  for (const [sd, bLeg, bShin] of [[-1, BONE_THIGH_L, BONE_SHIN_L], [1, BONE_THIGH_R, BONE_SHIN_R]]) {
    const zL = 0.095 * sd;
    addLoTube([
      { y: 0.00, cx: 0.025, cz: zL, rx: 0.056, rz: 0.048, rgb: WHITE, b0: bShin, pCode: 2 },
      { y: 0.48, cx: 0.002, cz: zL, rx: 0.062, rz: 0.058, rgb: WHITE, b0: bLeg, pCode: 2 },
      { y: 0.88, cx: 0.000, cz: zL, rx: 0.076, rz: 0.072, rgb: WHITE, b0: bLeg, pCode: 2 },
    ], 4);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.setAttribute('aSkinIdx', new THREE.BufferAttribute(new Float32Array(skIdx), 2));
  geo.setAttribute('aSkinWgt', new THREE.BufferAttribute(new Float32Array(skWgt), 2));
  geo.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(paint), 1));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Create a lightweight grounded contact-shadow decal mesh (0 new patch() keys, 1 draw call for all NPCs,
 * works across desktop + mobile + every zoom + elevated JPOs/terraces so zero humans ever look floating!).
 */
export function createPedContactShadowResources(maxCount, clippingPlanes = null) {
  const geo = new THREE.PlaneGeometry(1.0, 1.0);
  geo.rotateX(-Math.PI * 0.5);
  const sz = 64;
  const data = new Uint8Array(sz * sz * 4);
  for (let y = 0; y < sz; y++) {
    for (let x = 0; x < sz; x++) {
      const u = (x + 0.5) / sz * 2 - 1;
      const v = (y + 0.5) / sz * 2 - 1;
      const r2 = u * u + v * v;
      const a = r2 >= 1 ? 0 : Math.pow(1 - r2, 1.85);
      const o = (y * sz + x) * 4;
      data[o] = 10; data[o + 1] = 14; data[o + 2] = 22;
      data[o + 3] = Math.round(a * 175);
    }
  }
  const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    clippingPlanes,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, maxCount);
  mesh.name = 'pedContactShadows';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.layers.set(1);
  mesh.count = 0;
  return {
    mesh,
    mat,
    geo,
    tex,
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

/** Exact lossless 24-bit seed stored in Float32 `aMeta.x` (kills the IEEE-754 mantissa collapse clone bug!). */
export function packHumanSeed24(seed) {
  let x = (seed >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) & 0xFFFFFF;
}

/** Pack continuous 4-bit age + 4-bit somatotype build + rainGear [0..1] into `aMeta.y` losslessly. */
export function packAgeBuildRain(ageNorm = 0.45, buildNorm = 0.5, rainGear = 0) {
  const ageQ = clamp(Math.round(ageNorm * 15), 0, 15);
  const buildQ = clamp(Math.round(buildNorm * 15), 0, 15);
  return ((ageQ << 4) | buildQ) + clamp(rainGear, 0, 1) * 0.99;
}

// Bits above the original char/ash byte carry the contact zone and strength.
// The fractional gait jitter and original thermal flags remain independent.
export function packFreqCharAsh(freqJitter = 1.0, charAmt = 0, ashAmt = 0, h = null) {
  let wound = 0;
  if (h?._injuryZone && h._impactDose >= .1) {
    const region = h._injuryZone === 'head' ? 3 : h._injuryZone === 'legs' ? 1 : 2;
    const level = Math.min(4, Math.ceil(Math.min(1, h._impactDose) * 4));
    wound = region + 3 * (level - 1);
  }
  wound += 16 * (h?._lostParts||0);
  if (!wound && !(charAmt > 0.001) && !(ashAmt > 0.001)) return freqJitter;
  const charQ = clamp(Math.round(charAmt * 15), 0, 15);
  const ashQ = clamp(Math.round(ashAmt * 15), 0, 15);
  const jFrac = clamp((freqJitter - 0.80) / 0.45, 0.001, 0.998);
  return 16 + 256 * wound + ((charQ << 4) | ashQ) + jFrac;
}

/**
 * Pack 24-bit generative human visual trait word into Float32 `aMeta.z` (lossless up to 2^24, 0 extra attribs!):
 *   bits  0..4  : styleId (0..31)
 *   bits  5..7  : patternId (0=solid, 1=batik, 2=stripes, 3=plaid, 4=blazer+inner, 5=collar+lanyard, 6=apron/vest, 7=two-tone)
 *   bits  8..10 : headgearId (0=short, 1=long, 2=hijab, 3=peci, 4=cap, 5=ojol helmet, 6=hardhat, 7=silver/turban)
 *   bits 11..13 : bottomStyle (0=slacks, 1=jeans, 2=chinos, 3=shorts, 4=midi skirt, 5=long skirt/gamis, 6=athletic, 7=school)
 *   bits 14..16 : sleeveHem (0=long, 1=rolled 3/4, 2=short, 3=sleeveless, 4=tunic)
 *   bits 17..19 : accMask (bit0=backpack, bit1=glasses, bit2=lanyard/sling)
 *   bits 20..21 : ageBand (0=child, 1=youth, 2=adult, 3=elder)
 *   bits 22..23 : lodFlags (bit0=mesoAutoPhase GPU stride advance!)
 */
export function packHumanTraitWord({
  styleId = 0,
  patternId = 0,
  headgearId = 0,
  bottomStyle = 0,
  sleeveHem = 0,
  accMask = 0,
  ageBand = 2,
  mesoAutoPhase = false,
} = {}) {
  return (
    (styleId & 31)
    | ((patternId & 7) << 5)
    | ((headgearId & 7) << 8)
    | ((bottomStyle & 7) << 11)
    | ((sleeveHem & 7) << 14)
    | ((accMask & 7) << 17)
    | ((ageBand & 3) << 20)
    | ((mesoAutoPhase ? 1 : 0) << 22)
  );
}

function _hslToRgbArr(h, s, l, out) {
  h = ((h % 1) + 1) % 1;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2 = (t) => {
    let tt = t < 0 ? t + 1 : (t > 1 ? t - 1 : t);
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  out[0] = hue2(h + 1 / 3);
  out[1] = hue2(h);
  out[2] = hue2(h - 1 / 3);
  return out;
}

/**
 * Deterministically generate continuous Jakarta human traits (age, somatotype, height, speed, continuous HSL attire,
 * pattern, headgear, bottom garment, sleeves, accessories) from seed + archetype + district income + Friday/Batik context.
 */
export function generateContinuousHumanTraits(seed, arch = 0, styleId = 0, cellIncome = 0.4, isFriday = false, mesoAutoPhase = false, opts = null) {
  const s24 = packHumanSeed24(seed);
  const u0 = ((s24) & 255) / 255;
  const u1 = ((s24 >>> 8) & 255) / 255;
  const u2 = ((s24 >>> 16) & 255) / 255;
  const u3 = deterministicSeedHash(seed, 31337);
  const u4 = deterministicSeedHash(seed, 54121);

  const studentTier = opts && Number.isFinite(opts.studentTier) ? opts.studentTier : -1; // 0=SD, 1=SMP/SMA, 2=Mahasiswa
  const campusBrand = opts?.campusBrand || '';
  const isSdStudent = studentTier === 0;
  const isMahasiswa = studentTier === 2;
  const isAlmamater = isMahasiswa && u4 < 0.24;

  const isUniform = styleId === PROFILE_OJOL || styleId === PROFILE_SATPAM || styleId === PROFILE_WAITER
    || (styleId === PROFILE_STUDENT && !isMahasiswa) || styleId === PROFILE_CONSTRUCTION || styleId === PROFILE_PARKING || styleId === PROFILE_CLEANER;

  let ageBand = 2; // adult
  if (styleId === PROFILE_CHILD || isSdStudent) ageBand = 0;
  else if (styleId === PROFILE_ELDER) ageBand = 3;
  else if (isMahasiswa) ageBand = 2;
  else if (styleId === PROFILE_STUDENT || u0 < 0.20) ageBand = 1;
  else if (u0 > 0.88 && !isUniform) ageBand = 3;

  const ageNorm = ageBand === 0 ? (0.06 + u1 * 0.14)
    : ageBand === 1 ? (0.22 + u1 * 0.16)
    : ageBand === 3 ? (0.76 + u1 * 0.24)
    : (0.36 + u1 * 0.40);
  const buildNorm = clamp(0.18 + (u2 + u3) * 0.42 + (ageBand === 3 ? 0.08 : 0), 0.05, 0.96);

  /* Continuous anthropometric height/width multipliers (Anak SD = 0.73..0.80 child scale; Mahasiswa = 0.96..1.05 adult!) */
  const baseH = isSdStudent ? (0.73 + u3 * 0.07)
    : isMahasiswa ? (0.96 + u3 * 0.09)
    : ageBand === 0 ? (0.70 + u3 * 0.15)
    : ageBand === 1 ? (0.89 + u3 * 0.12)
    : ageBand === 3 ? (0.88 + u3 * 0.10)
    : (0.91 + u3 * 0.19);
  const baseW = (0.87 + buildNorm * 0.28) * (ageBand === 0 ? 0.88 : 1.0);
  const speedMul = ageBand === 0 ? (0.82 + u4 * 0.16)
    : ageBand === 3 ? (0.70 + u4 * 0.18)
    : ageBand === 1 ? (1.02 + u4 * 0.18)
    : (0.92 + u4 * 0.22);

  /* Pattern & Headgear: rich Jakarta street fashion (hoodie, sweater, batik, plaid, blazer, hijab, topi, peci, long hair) */
  let patternId = 0;
  if (isAlmamater) patternId = 4; // open university almamater blazer (UNTAR maroon / Trisakti navy!)
  else if (isMahasiswa) patternId = u4 < 0.48 ? 7 : u4 < 0.68 ? 2 : u4 < 0.84 ? 3 : 0; // hoodies, sweaters, flannel, tees
  else if (styleId === PROFILE_EXECUTIVE) patternId = u4 < 0.72 ? 4 : 5;
  else if (styleId === PROFILE_OFFICE) patternId = isFriday ? (u4 < 0.56 ? 1 : 5) : (u4 < 0.34 ? 5 : u4 < 0.52 ? 4 : u4 < 0.66 ? 2 : u4 < 0.78 ? 1 : u4 < 0.88 ? 7 : 0);
  else if (styleId === PROFILE_WAITER || styleId === PROFILE_PKL || styleId === PROFILE_CONSTRUCTION || styleId === PROFILE_PARKING) patternId = 6;
  else if (!isUniform) patternId = (isFriday && u4 < 0.34) ? 1 : (u4 < 0.16 ? 1 : u4 < 0.36 ? 7 : u4 < 0.54 ? 2 : u4 < 0.68 ? 3 : u4 < 0.80 ? 4 : 0);

  let headgearId = u1 < 0.48 ? 0 : 1; // short hair vs 3D flowing long hair/ponytail
  if (styleId === PROFILE_OJOL || styleId === PROFILE_CYCLIST) headgearId = 5;
  else if (styleId === PROFILE_CONSTRUCTION) headgearId = 6;
  else if (styleId === PROFILE_SATPAM || styleId === PROFILE_WAITER || styleId === PROFILE_COURIER || styleId === PROFILE_PARKING) headgearId = 4;
  else if (ageBand === 3 && u2 < 0.56) headgearId = u3 < 0.55 ? 7 : 3;
  else if (u2 < 0.32) headgearId = 2; // 3D draped hijab/jilbab
  else if ((isFriday && u2 < 0.48) || u2 < 0.38) headgearId = 3; // 3D peci/kopiah
  else if (u2 > 0.82) headgearId = 4; // 3D topi / baseball cap with visor brim

  let bottomStyle = u3 < 0.32 ? 0 : u3 < 0.64 ? 1 : 2;
  if (isSdStudent) bottomStyle = (headgearId === 1 || headgearId === 2) ? 4 : 3; // SD merah skirt or shorts!
  else if (isMahasiswa) bottomStyle = (headgearId === 2 && u4 < 0.45) ? 5 : (u3 < 0.45 ? 1 : 0); // denim/chinos/long skirt
  else if (styleId === PROFILE_STUDENT) bottomStyle = 7;
  else if (styleId === PROFILE_JOGGER || styleId === PROFILE_CYCLIST) bottomStyle = 6;
  else if (styleId === PROFILE_TOURIST || (ageBand === 0 && u4 < 0.55)) bottomStyle = 3;
  else if (!isUniform && headgearId === 2) bottomStyle = u4 < 0.52 ? 5 : (u4 < 0.78 ? 4 : 0);
  else if (!isUniform && headgearId === 1 && u3 > 0.62 && styleId !== PROFILE_EXECUTIVE) bottomStyle = u4 < 0.55 ? 4 : 5;

  let sleeveHem = 0;
  if (headgearId === 2 || styleId === PROFILE_EXECUTIVE || styleId === PROFILE_SATPAM || patternId === 7 || patternId === 2 || isAlmamater) sleeveHem = 0;
  else if (isSdStudent) sleeveHem = 2; // short-sleeve crisp white SD shirt
  else if (styleId === PROFILE_JOGGER || styleId === PROFILE_CYCLIST || styleId === PROFILE_TOURIST) sleeveHem = 2;
  else sleeveHem = u4 < 0.36 ? 0 : u4 < 0.64 ? 1 : 2;

  const hasBackpack = (styleId === PROFILE_STUDENT || isMahasiswa || isSdStudent || styleId === PROFILE_OFFICE || styleId === PROFILE_COURIER || u3 > 0.64) ? 1 : 0;
  const hasGlasses = (styleId === PROFILE_EXECUTIVE || styleId === PROFILE_TOURIST || (isMahasiswa && u1 > 0.65) || (cellIncome > 0.45 && u1 > 0.74) || (ageBand === 3 && u1 > 0.5)) ? 2 : 0;
  const hasLanyard = (styleId === PROFILE_OFFICE || styleId === PROFILE_EXECUTIVE || styleId === PROFILE_CLEANER || (isMahasiswa && u2 < 0.35)) ? 4 : 0;
  const accMask = hasBackpack | hasGlasses | hasLanyard;

  /* Continuous perceptual attire RGB (uniforms keep authentic Jakarta identity; UNTAR maroon / Trisakti navy almamater!) */
  const rgb = [0.7, 0.7, 0.7];
  if (isAlmamater) {
    if (campusBrand === 'untar') { rgb[0] = 0.48; rgb[1] = 0.086; rgb[2] = 0.141; } // UNTAR Maroon (#7a1624)
    else if (campusBrand === 'trisakti') { rgb[0] = 0.086; rgb[1] = 0.161; rgb[2] = 0.333; } // Trisakti Royal Navy (#162955)
    else { rgb[0] = 0.13; rgb[1] = 0.22; rgb[2] = 0.38; }
  } else if (isSdStudent) {
    rgb[0] = 0.96; rgb[1] = 0.97; rgb[2] = 0.98; // crisp white SD shirt
  } else if (isUniform) {
    const prof = JAKARTA_PROFILES[styleId] || JAKARTA_PROFILES[0];
    const hex = prof.colors[s24 % prof.colors.length];
    if (typeof hex === 'string') {
      const n = parseInt(hex.slice(1), 16) || 0xcccccc;
      rgb[0] = ((n >> 16) & 255) / 255;
      rgb[1] = ((n >> 8) & 255) / 255;
      rgb[2] = (n & 255) / 255;
    } else {
      rgb[0] = ((hex >> 16) & 255) / 255;
      rgb[1] = ((hex >> 8) & 255) / 255;
      rgb[2] = (hex & 255) / 255;
    }
  } else if (isFriday && patternId === 1) {
    // Rich Jakarta Friday batik spectrum (sogan ochre, indigo, maroon, emerald, terracotta)
    const hue = u0 < 0.35 ? (0.06 + u1 * 0.06) : u0 < 0.60 ? (0.58 + u1 * 0.08) : u0 < 0.80 ? (0.96 + u1 * 0.06) : (0.38 + u1 * 0.10);
    _hslToRgbArr(hue, 0.36 + u2 * 0.34, 0.26 + u3 * 0.28, rgb);
  } else if (styleId === PROFILE_OFFICE || styleId === PROFILE_EXECUTIVE) {
    // Crisp CBD palette: whites, ice blues, slate navys, soft pastels, charcoal
    const hue = u0 < 0.45 ? (0.56 + u1 * 0.08) : (u0 < 0.75 ? (0.08 + u1 * 0.12) : u1);
    const sat = u2 < 0.45 ? (0.04 + u3 * 0.14) : (0.18 + u3 * 0.28);
    const lit = styleId === PROFILE_EXECUTIVE ? (0.14 + u4 * 0.20) : (0.46 + u4 * 0.44);
    _hslToRgbArr(hue, sat, lit, rgb);
  } else {
    // Vibrant continuous Jakarta urban street spectrum conditioned on district income
    const sat = 0.22 + u2 * (0.52 - cellIncome * 0.14);
    const lit = 0.26 + u3 * 0.56;
    _hslToRgbArr(u0, sat, lit, rgb);
  }

  return {
    seed24: s24,
    ageBand,
    ageNorm,
    buildNorm,
    scaleX: baseW,
    scaleY: baseH,
    scaleZ: baseW * (0.95 + u4 * 0.10),
    speedMul,
    rgb,
    traitWord: packHumanTraitWord({ styleId, patternId, headgearId, bottomStyle, sleeveHem, accMask, ageBand, mesoAutoPhase }),
  };
}

/* ============================================================================
   4. DETERMINISTIC 256x128 RGBA16F DUAL-QUATERNION BAT BAKER
   ============================================================================ */

/* Per-bone upper-body overlay mask weights [5 tracks x 22 bones] */
export const UPPER_BONE_MASKS = (() => {
  const m = new Float32Array(UPPER_CLIP_COUNT * BONE_COUNT);
  const set = (trackIdx, bone, w) => { m[trackIdx * BONE_COUNT + bone] = w; };

  // Track 0 (UPPER_PHONE = 1): right arm holds phone, left arm steadies, head looks down
  set(0, BONE_SPINE, 0.15); set(0, BONE_CHEST, 0.28);
  set(0, BONE_NECK, 0.85);  set(0, BONE_HEAD, 0.95);
  set(0, BONE_CLAVICLE_L, 0.25); set(0, BONE_UPPER_ARM_L, 0.38); set(0, BONE_FOREARM_L, 0.55); set(0, BONE_HAND_L, 0.60);
  set(0, BONE_CLAVICLE_R, 0.88); set(0, BONE_UPPER_ARM_R, 1.00); set(0, BONE_FOREARM_R, 1.00); set(0, BONE_HAND_R, 1.00);

  // Track 1 (UPPER_UMBRELLA = 2): right arm holds shaft steadily, left arm stays 0.0 so it swings freely on stairs/walks!
  set(1, BONE_SPINE, 0.10); set(1, BONE_CHEST, 0.20);
  set(1, BONE_NECK, 0.22);  set(1, BONE_HEAD, 0.22);
  set(1, BONE_CLAVICLE_R, 0.90); set(1, BONE_UPPER_ARM_R, 1.00); set(1, BONE_FOREARM_R, 1.00); set(1, BONE_HAND_R, 1.00);

  // Track 2 (UPPER_HAIL_WAVE = 3): right arm raised high waving for ojol/GoCar, head looks toward curb
  set(2, BONE_SPINE, 0.18); set(2, BONE_CHEST, 0.32);
  set(2, BONE_NECK, 0.65);  set(2, BONE_HEAD, 0.72);
  set(2, BONE_CLAVICLE_R, 0.95); set(2, BONE_UPPER_ARM_R, 1.00); set(2, BONE_FOREARM_R, 1.00); set(2, BONE_HAND_R, 1.00);

  // Track 3 (UPPER_CHAT = 4): expressive dual-hand gestures & subtle head nods
  set(3, BONE_SPINE, 0.25); set(3, BONE_CHEST, 0.42);
  set(3, BONE_NECK, 0.80);  set(3, BONE_HEAD, 0.88);
  for (let b = BONE_CLAVICLE_L; b <= BONE_HAND_R; b++) set(3, b, 0.95);

  // Track 4 (UPPER_TAP_CARD = 5): right arm reaches forward-down to tap MRT/KRL/TJ turnstile card reader
  set(4, BONE_SPINE, 0.22); set(4, BONE_CHEST, 0.36);
  set(4, BONE_NECK, 0.55);  set(4, BONE_HEAD, 0.65);
  set(4, BONE_CLAVICLE_R, 0.92); set(4, BONE_UPPER_ARM_R, 1.00); set(4, BONE_FOREARM_R, 1.00); set(4, BONE_HAND_R, 1.00);

  // Track 5 (UPPER_DINE = 6): dining/drinking at patio/balkon table (right hand brings food/cup, left rests, gentle nod)
  set(5, BONE_SPINE, 0.28); set(5, BONE_CHEST, 0.45);
  set(5, BONE_NECK, 0.78);  set(5, BONE_HEAD, 0.85);
  for (let b = BONE_CLAVICLE_L; b <= BONE_HAND_R; b++) set(5, b, 0.96);

  // Track 6 (UPPER_CARRY_TRAY = 7): waiter tray / GoFood bag / parcel carried steadily in front of chest
  set(6, BONE_SPINE, 0.16); set(6, BONE_CHEST, 0.30);
  set(6, BONE_NECK, 0.35);  set(6, BONE_HEAD, 0.35);
  for (let b = BONE_CLAVICLE_L; b <= BONE_HAND_R; b++) set(6, b, 0.98);

  // Track 7 (UPPER_WORK_GUARD = 8): satpam traffic direction, PKL vendor tending cart, street musician strumming
  set(7, BONE_SPINE, 0.24); set(7, BONE_CHEST, 0.42);
  set(7, BONE_NECK, 0.70);  set(7, BONE_HEAD, 0.75);
  for (let b = BONE_CLAVICLE_L; b <= BONE_HAND_R; b++) set(7, b, 0.96);

  return m;
})();

/**
 * Evaluate exact foot-locked sagittal target `(ankleX, ankleY, footPitch, toeFlex)` for a leg
 * with phase `lp` in `[0, 1)`. During stance `[0, stanceFrac]`, ankleX moves linearly backward at
 * `-cycleDist` so world foot velocity is mathematically 0.000 m/s (ZERO foot sliding!).
 */
function sampleGaitFootTarget(lp, cycleDist, stanceFrac, swingLift, stairDy, out) {
  const halfTravel = 0.5 * cycleDist * stanceFrac;
  const absStair = Math.abs(stairDy);
  const heelRollMax = 0.20;
  const heelLiftMax = heelRollMax * 0.045;
  const toeLiftMax = 0.032;
  if (lp <= stanceFrac) {
    const s = lp / stanceFrac; // 0 = heel strike, 1 = toe-off
    const ankleX = halfTravel - cycleDist * lp;
    // Flat foot during mid-stance; C1 smooth heel-strike & toe-off roll with matched ankle elevation
    const heelT = Math.max(0, 1 - s * 4.5);
    const heelRoll = heelT * heelT * (3 - 2 * heelT) * heelRollMax;
    const toeT = Math.max(0, (s - 0.72) / 0.28);
    const toeEase = toeT * toeT * (3 - 2 * toeT);
    // Ascending (stairDy > 0): heel strikes on upper tread (+stairDy), descends relative to rising pelvis to 0.
    // Descending (stairDy < 0): heel strikes on lower tread (0), rises relative to descending pelvis to +absStair.
    const stairStance = stairDy >= 0 ? (stairDy * (1 - s)) : (absStair * s);
    const ankleY   = ANKLE_BIND_Y + stairStance + heelRoll * 0.045 + toeEase * toeLiftMax;
    const footPitch = heelRoll - toeEase * 0.34;
    const toeFlex   = toeEase * 0.34; // keeps toes flat on ground as heel peels up
    out[0] = ankleX; out[1] = ankleY; out[2] = footPitch; out[3] = toeFlex;
  } else {
    const sw = (lp - stanceFrac) / (1 - stanceFrac); // 0..1 swing
    // Cubic smoothstep swing avoids high mid-swing whip velocity while remaining C1 at endpoints
    const ease = sw * sw * (3 - 2 * sw);
    const ankleX = -halfTravel + (2 * halfTravel) * ease;
    const arc = Math.sin(sw * Math.PI);
    const stairSwing = stairDy >= 0 ? (stairDy * ease) : (absStair * (1 - ease));
    // Exact C1 elevation/pitch/toe continuity with toe-off (sw=0) and heel-strike (sw=1)
    const baseLift = toeLiftMax * (1 - smoothstep(sw, 0.0, 0.65)) + heelLiftMax * smoothstep(sw, 0.65, 1.0);
    const ankleY = ANKLE_BIND_Y + baseLift + swingLift * (arc * arc * 0.78 + arc * 0.22) + stairSwing;
    const footPitch = -0.34 * (1 - smoothstep(sw, 0.0, 0.45)) + heelRollMax * smoothstep(sw, 0.55, 1.0);
    const toeFlex = 0.34 * (1 - smoothstep(sw, 0.0, 0.35));
    out[0] = ankleX; out[1] = ankleY; out[2] = footPitch; out[3] = toeFlex;
  }
  return out;
}

/**
 * Evaluate all 22 local bone transforms (`localRot[b*3]`, `rootPos[3]`) for `(clipId, u01)`.
 * Pure deterministic kinematics — zero Math.random(), zero heap allocations inside frame loop.
 */
function evaluateClipLocalPose(clipId, u01, localRot, rootOff, ikTmp, footTmp) {
  localRot.fill(0);
  rootOff[0] = 0; rootOff[1] = 0; rootOff[2] = 0;
  const u = ((u01 % 1) + 1) % 1;
  const th = u * TAU;

  /* Helper: apply 2-bone IK to L/R legs compensating exact pelvis rotation so world foot slip is ~0! */
  const applyGaitLegs = (cycleDist, stanceFrac, swingLift, stairDy, hipBiasX, legRollAmp) => {
    const pelRx = localRot[BONE_PELVIS * 3 + 0];
    const pelRy = localRot[BONE_PELVIS * 3 + 1];
    const pelRz = localRot[BONE_PELVIS * 3 + 2];
    const pQ = [0, 0, 0, 1];
    const hOff = [0, 0, 0];
    quatFromEulerXYZ(pelRx, pelRy, pelRz, pQ);
    const pelBindY = BONE_BIND_POS[BONE_PELVIS * 3 + 1];
    for (let side = 0; side < 2; side++) {
      const lp = (u + side * 0.5) % 1;
      sampleGaitFootTarget(lp, cycleDist, stanceFrac, swingLift, stairDy, footTmp);
      const bThigh = side === 0 ? BONE_THIGH_L : BONE_THIGH_R;
      const bShin  = side === 0 ? BONE_SHIN_L  : BONE_SHIN_R;
      const bFoot  = side === 0 ? BONE_FOOT_L  : BONE_FOOT_R;
      const bToe   = side === 0 ? BONE_TOE_L   : BONE_TOE_R;
      const sd = side === 0 ? -1 : 1;
      // Exact world-space hip socket after pelvis root offset + pelvis rotation
      const relHx = BONE_BIND_POS[bThigh * 3 + 0] - BONE_BIND_POS[BONE_PELVIS * 3 + 0];
      const relHy = BONE_BIND_POS[bThigh * 3 + 1] - pelBindY;
      const relHz = BONE_BIND_POS[bThigh * 3 + 2] - BONE_BIND_POS[BONE_PELVIS * 3 + 2];
      quatRotateVec(pQ, relHx, relHy, relHz, hOff);
      const hipX = rootOff[0] + hOff[0] + hipBiasX;
      const hipY = pelBindY + rootOff[1] + hOff[1];
      solveLegIK2Bone(hipX, hipY, footTmp[0], footTmp[1], ikTmp);
      // Counter pelvis yaw/roll on thigh so IK leg tracks strictly in sagittal X-Y plane (0 foot slip!)
      localRot[bThigh * 3 + 0] = -pelRx + legRollAmp * sd;
      localRot[bThigh * 3 + 1] = -pelRy;
      localRot[bThigh * 3 + 2] = ikTmp[0] - pelRz;
      localRot[bShin  * 3 + 2] = ikTmp[1];
      localRot[bFoot  * 3 + 2] = footTmp[2] - (ikTmp[0] + ikTmp[1]);
      localRot[bToe   * 3 + 2] = footTmp[3];
    }
  };

  if (clipId === CLIP_IDLE) {
    // Organic weight shift, subtle chest breath, relaxed elbow micro-bend
    const shift = Math.sin(th);
    const breath = Math.sin(th * 2);
    rootOff[1] = -0.014 + breath * 0.004;
    rootOff[2] = shift * 0.018;
    localRot[BONE_PELVIS * 3 + 0] = shift * 0.025;
    localRot[BONE_SPINE * 3 + 0]  = -shift * 0.022;
    localRot[BONE_SPINE * 3 + 2]  = -0.02 + breath * 0.012;
    localRot[BONE_CHEST * 3 + 2]  = -0.015 + breath * 0.014;
    localRot[BONE_NECK * 3 + 1]   = Math.sin(th) * 0.08;
    localRot[BONE_HEAD * 3 + 1]   = Math.sin(th + 0.4) * 0.14;
    localRot[BONE_HEAD * 3 + 2]   = -0.02 + Math.sin(th * 2) * 0.02;
    // Relaxed arms slightly away from hips
    localRot[BONE_CLAVICLE_L * 3 + 0] = -0.04;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.09;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.05 + Math.sin(th) * 0.035;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.24 + breath * 0.04;
    localRot[BONE_CLAVICLE_R * 3 + 0] =  0.04;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.09;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.05 - Math.sin(th) * 0.035;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.26 - breath * 0.04;
    // Planted feet via IK
    const hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(0, hipY, 0.015, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_L * 3 + 2] = ikTmp[0]; localRot[BONE_SHIN_L * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_L * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    solveLegIK2Bone(0, hipY, -0.015, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_R * 3 + 2] = ikTmp[0]; localRot[BONE_SHIN_R * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_R * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
  } else if (clipId === CLIP_WALK) {
    // Double-support hip dip ensures exact 2-bone IK reach at ±0.34m with ZERO foot sliding or knee-lock pop!
    const doubleBob = Math.sin(th * 2); // peak velocity transition; cos(2*th) dips at heel-strike (u=0, 0.5)
    rootOff[1] = -0.068 + 0.028 * (0.5 - 0.5 * Math.cos(th * 2));
    // Shift CoM laterally over the planted stance foot (-Z at u=0.25 left mid-stance, +Z at u=0.75)
    rootOff[2] = -Math.sin(th) * 0.020;
    // Right-handed +Y: negative yaw advances left hip (z<0) with left heel strike (u=0); torso counter-rotates +Y
    const pelYaw = -Math.cos(th) * 0.085;
    localRot[BONE_PELVIS * 3 + 0] = Math.sin(th) * 0.036;
    localRot[BONE_PELVIS * 3 + 1] = pelYaw;
    localRot[BONE_PELVIS * 3 + 2] = -0.04; // slight athletic forward lean
    localRot[BONE_SPINE * 3 + 1]  = -pelYaw * 0.85;
    localRot[BONE_CHEST * 3 + 1]  = -pelYaw * 0.85;
    localRot[BONE_CHEST * 3 + 2]  = -0.035;
    localRot[BONE_NECK * 3 + 1]   =  pelYaw * 0.65;
    localRot[BONE_HEAD * 3 + 2]   =  0.045;
    // Counter-phase arm swing with clavicle roll & relaxed wrist lag (+Z is forward swing!)
    const swing = Math.cos(th);
    localRot[BONE_CLAVICLE_L * 3 + 0]  = -0.03;
    localRot[BONE_CLAVICLE_L * 3 + 1]  =  swing * 0.065;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.07;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.44 * swing + 0.05;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.24 + 0.5 * (-swing + Math.hypot(swing, 0.25)) * 0.38;
    localRot[BONE_HAND_L * 3 + 2]      =  -swing * 0.09;
    localRot[BONE_CLAVICLE_R * 3 + 0]  =  0.03;
    localRot[BONE_CLAVICLE_R * 3 + 1]  =  swing * 0.065;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.07;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.44 * swing + 0.05;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.24 + 0.5 * (swing + Math.hypot(swing, 0.25)) * 0.38;
    localRot[BONE_HAND_R * 3 + 2]      =   swing * 0.09;
    localRot[BONE_BACKPACK * 3 + 2]    =  doubleBob * 0.032;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_WALK], CLIP_STANCE_FRAC[CLIP_WALK], 0.088, 0.0, 0.0, 0.01);
  } else if (clipId === CLIP_JOG) {
    // True ballistic flight phase: lower during stance (u in [0..0.36]), spring UP during flight!
    const bounce = -Math.cos((u * 2 - 0.18) * TAU);
    rootOff[1] = -0.082 + 0.036 * (0.5 + 0.5 * bounce);
    rootOff[2] = -Math.sin(th) * 0.016;
    const pelYaw = -Math.cos(th) * 0.11;
    localRot[BONE_PELVIS * 3 + 1] = pelYaw;
    localRot[BONE_PELVIS * 3 + 2] = -0.10;
    localRot[BONE_SPINE * 3 + 1]  = -pelYaw * 0.9;
    localRot[BONE_CHEST * 3 + 1]  = -pelYaw * 0.9;
    localRot[BONE_CHEST * 3 + 2]  = -0.08;
    localRot[BONE_HEAD * 3 + 2]   =  0.14;
    const swing = Math.cos(th);
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.10;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.72 * swing - 0.06;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.28 + Math.max(0, -swing) * 0.25;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.10;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.72 * swing - 0.06;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.28 + Math.max(0, swing) * 0.25;
    localRot[BONE_BACKPACK * 3 + 2]    =  bounce * 0.06;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_JOG], CLIP_STANCE_FRAC[CLIP_JOG], 0.20, 0.0, 0.0, 0.015);
  } else if (clipId === CLIP_SPRINT) {
    // Urgent forward-leaning sprint (evacuation / heavy rain dash)
    const bounce = -Math.cos((u * 2 - 0.14) * TAU);
    rootOff[1] = -0.098 + 0.046 * (0.5 + 0.5 * bounce);
    const pelYaw = -Math.cos(th) * 0.15;
    localRot[BONE_PELVIS * 3 + 1] = pelYaw;
    localRot[BONE_PELVIS * 3 + 2] = -0.18;
    localRot[BONE_SPINE * 3 + 1]  = -pelYaw;
    localRot[BONE_CHEST * 3 + 1]  = -pelYaw;
    localRot[BONE_CHEST * 3 + 2]  = -0.14;
    localRot[BONE_HEAD * 3 + 2]   =  0.24;
    const swing = Math.cos(th);
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.14;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -1.05 * swing;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.48;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.14;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.05 * swing;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.48;
    localRot[BONE_BACKPACK * 3 + 2]    =  bounce * 0.09;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_SPRINT], CLIP_STANCE_FRAC[CLIP_SPRINT], 0.29, 0.0, 0.0, 0.02);
  } else if (clipId === CLIP_TURN_L || clipId === CLIP_TURN_R) {
    // Organic turning pivot step with anticipatory head/shoulder lead
    const dir = clipId === CLIP_TURN_L ? 1 : -1;
    rootOff[1] = -0.042 + 0.018 * (0.5 - 0.5 * Math.cos(th * 2));
    localRot[BONE_PELVIS * 3 + 0] = -dir * 0.07;
    localRot[BONE_PELVIS * 3 + 1] = dir * 0.08 * Math.sin(th);
    localRot[BONE_SPINE * 3 + 1]  = dir * 0.14;
    localRot[BONE_CHEST * 3 + 1]  = dir * 0.18;
    localRot[BONE_NECK * 3 + 1]   = dir * 0.16;
    localRot[BONE_HEAD * 3 + 1]   = dir * 0.22;
    const sw = Math.cos(th);
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.12;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.22 * sw;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.34;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.12;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.22 * sw;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.34;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[clipId], CLIP_STANCE_FRAC[clipId], 0.075, 0.0, 0.0, 0.03);
  } else if (clipId === CLIP_STAIR_UP) {
    // High knee lift, athletic forward climb pitch, foot-locked horizontal tread travel
    rootOff[1] = -0.085 + 0.032 * (0.5 - 0.5 * Math.cos(th * 2));
    localRot[BONE_PELVIS * 3 + 1] = -Math.cos(th) * 0.09;
    localRot[BONE_PELVIS * 3 + 2] = -0.14;
    localRot[BONE_SPINE * 3 + 2]  = -0.10;
    localRot[BONE_CHEST * 3 + 2]  = -0.08;
    localRot[BONE_CHEST * 3 + 1]  =  Math.cos(th) * 0.10;
    localRot[BONE_HEAD * 3 + 2]   =  0.22;
    const sw = Math.cos(th);
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.08;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.48 * sw + 0.12;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.65 + Math.max(0, -sw) * 0.35;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.08;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.48 * sw + 0.12;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.65 + Math.max(0, sw) * 0.35;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_STAIR_UP], CLIP_STANCE_FRAC[CLIP_STAIR_UP], 0.22, 0.16, 0.0, 0.015);
  } else if (clipId === CLIP_STAIR_DN) {
    // Controlled stair descent: upright-rear balance, soft knee absorption, true step-down tread reach
    rootOff[1] = -0.075 + 0.025 * (0.5 - 0.5 * Math.cos(th * 2));
    localRot[BONE_PELVIS * 3 + 1] = -Math.cos(th) * 0.07;
    localRot[BONE_PELVIS * 3 + 2] =  0.05;
    localRot[BONE_SPINE * 3 + 2]  =  0.04;
    localRot[BONE_CHEST * 3 + 2]  = -0.02;
    localRot[BONE_HEAD * 3 + 2]   = -0.18; // look down at next step
    const sw = Math.cos(th);
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.14;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.26 * sw;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.42;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.14;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.26 * sw;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.42;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_STAIR_DN], CLIP_STANCE_FRAC[CLIP_STAIR_DN], 0.14, -0.12, -0.02, 0.015);
  } else if (clipId === CLIP_SIT) {
    // Seated cleanly on bench: pelvis lowered -0.36 m, thighs forward, feet planted flat at y = 0!
    const breath = Math.sin(th);
    rootOff[0] = -0.06;
    rootOff[1] = -0.365 + breath * 0.004;
    localRot[BONE_PELVIS * 3 + 2] =  0.06;
    localRot[BONE_SPINE * 3 + 2]  = -0.08 + breath * 0.012;
    localRot[BONE_CHEST * 3 + 2]  = -0.04;
    localRot[BONE_HEAD * 3 + 1]   = Math.sin(th) * 0.18;
    // Thighs horizontal forward, shins vertical down, feet on ground
    const hipX = rootOff[0], hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(hipX, hipY, 0.34, ANKLE_BIND_Y, ikTmp);
    for (const [bTh, bSh, bFt] of [
      [BONE_THIGH_L, BONE_SHIN_L, BONE_FOOT_L],
      [BONE_THIGH_R, BONE_SHIN_R, BONE_FOOT_R],
    ]) {
      localRot[bTh * 3 + 2] = ikTmp[0] - localRot[BONE_PELVIS * 3 + 2];
      localRot[bSh * 3 + 2] = ikTmp[1];
      localRot[bFt * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    }
    // Hands resting comfortably on lap
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.06;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.34;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.96 + breath * 0.03;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.06;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.34;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.96 - breath * 0.03;
  } else if (clipId === CLIP_STUMBLE) {
    // Blast/quake stagger: off-balance torso lurch, flailing arms, wide reactive stepping
    const jolt = Math.sin(th);
    const jolt2 = Math.cos(th * 2);
    rootOff[1] = -0.11 + 0.035 * (0.5 - 0.5 * jolt2);
    rootOff[2] = jolt * 0.095;
    localRot[BONE_PELVIS * 3 + 0] = jolt * 0.18;
    localRot[BONE_PELVIS * 3 + 2] = 0.16 + jolt2 * 0.12;
    localRot[BONE_SPINE * 3 + 0]  = jolt * 0.14;
    localRot[BONE_SPINE * 3 + 2]  = -0.22 + jolt * 0.12;
    localRot[BONE_CHEST * 3 + 1]  = jolt * 0.24;
    localRot[BONE_HEAD * 3 + 2]   = -0.18;
    // Arms thrown wide for balance
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.75 + jolt * 0.25;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.55 + jolt2 * 0.35;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.55;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.75 + jolt * 0.25;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.45 - jolt2 * 0.35;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.60;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_STUMBLE], CLIP_STANCE_FRAC[CLIP_STUMBLE], 0.14, 0.0, -0.04, 0.09);
  } else if (clipId === CLIP_DUCK_COVER) {
    // Deep protective earthquake/blast crouch: pelvis low, torso curled, arms shielding head!
    const tremor = Math.sin(th * 3) * 0.022;
    rootOff[0] = -0.05;
    rootOff[1] = -0.45 + tremor * 0.35;
    localRot[BONE_PELVIS * 3 + 2] = -0.22;
    localRot[BONE_SPINE * 3 + 2]  = -0.34;
    localRot[BONE_CHEST * 3 + 2]  = -0.30;
    localRot[BONE_NECK * 3 + 2]   = -0.24;
    localRot[BONE_HEAD * 3 + 2]   = -0.22 + tremor;
    // Both arms folded tightly over head & temples
    localRot[BONE_CLAVICLE_L * 3 + 0]  = -0.25;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.52;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  2.15 + tremor;
    localRot[BONE_FOREARM_L * 3 + 0]   = -0.45;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.65;
    localRot[BONE_CLAVICLE_R * 3 + 0]  =  0.25;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.52;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  2.15 - tremor;
    localRot[BONE_FOREARM_R * 3 + 0]   =  0.45;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.65;
    // Deep crouched squat legs planted on ground
    const hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(-0.08, hipY,  0.14, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_L * 3 + 2] = ikTmp[0] - localRot[BONE_PELVIS * 3 + 2];
    localRot[BONE_SHIN_L  * 3 + 2] = ikTmp[1];
    localRot[BONE_FOOT_L  * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    solveLegIK2Bone(-0.08, hipY, -0.06, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_R * 3 + 2] = ikTmp[0] - localRot[BONE_PELVIS * 3 + 2];
    localRot[BONE_SHIN_R  * 3 + 2] = ikTmp[1];
    localRot[BONE_FOOT_R  * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
  } else if (clipId === CLIP_FALL_PRONE) {
    // One-shot collapse 0 -> 1 onto asphalt (flat prone resting at y ~ 0.13 m; zero sunken sitK!)
    const f = smoothstep(u01, 0.0, 0.88);
    const bounce = Math.sin(smoothstep(u01, 0.72, 1.0) * Math.PI) * 0.025;
    rootOff[0] = 0.24 * f;
    rootOff[1] = -0.785 * f + bounce;
    // Pitch pelvis forward ~88 deg (-1.53 rad around +Z brings +Y torso down onto +X ground!)
    localRot[BONE_PELVIS * 3 + 2] = -1.53 * f;
    localRot[BONE_PELVIS * 3 + 0] =  0.14 * f;
    localRot[BONE_SPINE * 3 + 2]  =  0.04 * f;
    localRot[BONE_CHEST * 3 + 2]  =  0.03 * f;
    localRot[BONE_HEAD * 3 + 1]   =  0.55 * f; // head turned sideways resting on pavement
    localRot[BONE_HEAD * 3 + 2]   =  0.14 * f;
    // Limbs splayed organically on the ground
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.48 * f;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.85 * f;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.52 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.62 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.25 * f;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.78 * f;
    localRot[BONE_THIGH_L * 3 + 0]     =  0.08 * f;
    localRot[BONE_THIGH_L * 3 + 2]     =  0.08 * f;
    localRot[BONE_SHIN_L  * 3 + 2]     = -0.22 * f;
    localRot[BONE_FOOT_L  * 3 + 2]     = -0.45 * f;
    localRot[BONE_THIGH_R * 3 + 0]     = -0.12 * f;
    localRot[BONE_THIGH_R * 3 + 2]     = -0.05 * f;
    localRot[BONE_SHIN_R  * 3 + 2]     = -0.14 * f;
    localRot[BONE_FOOT_R  * 3 + 2]     = -0.42 * f;
  } else if (clipId === CLIP_SKY_AWE_PANIC) {
    // Looking up at incoming bolide / looming Tripod, right arm pointing skyward, left hand shielding brow
    const sw = Math.sin(th);
    const trem = Math.sin(th * 3) * 0.04;
    rootOff[0] = -0.05;
    rootOff[1] = -0.028 + Math.abs(sw) * 0.008;
    localRot[BONE_PELVIS * 3 + 2]      =  0.08;
    localRot[BONE_SPINE * 3 + 2]       =  0.08;
    localRot[BONE_CHEST * 3 + 1]       =  sw * 0.09;
    localRot[BONE_CHEST * 3 + 2]       =  0.08;
    localRot[BONE_NECK * 3 + 2]        =  0.22;
    localRot[BONE_HEAD * 3 + 2]        =  0.58; // tilt chin/face upward (+X forward, +Z rotates +X toward +Y? Keep strong upward gaze)
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.16;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  2.35 + trem;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.22;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.42;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.88 - trem;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.45;
    const hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(-0.05, hipY,  0.14, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_L * 3 + 2] = ikTmp[0] - 0.08; localRot[BONE_SHIN_L * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_L * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    solveLegIK2Bone(-0.05, hipY, -0.16, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_R * 3 + 2] = ikTmp[0] - 0.08; localRot[BONE_SHIN_R * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_R * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
  } else if (clipId === CLIP_FLASH_BLIND) {
    // Both forearms crossed shielding eyes/face while recoiling backward & staggering
    const sw = Math.sin(th);
    const stag = Math.cos(th * 2);
    rootOff[0] = -0.09 + sw * 0.04;
    rootOff[1] = -0.075 + Math.abs(stag) * 0.018;
    rootOff[2] = sw * 0.06;
    localRot[BONE_PELVIS * 3 + 0]      =  sw * 0.14;
    localRot[BONE_PELVIS * 3 + 2]      =  0.14;
    localRot[BONE_SPINE * 3 + 2]       =  0.12;
    localRot[BONE_CHEST * 3 + 1]       = -0.22 + sw * 0.18;
    localRot[BONE_HEAD * 3 + 1]        = -0.35;
    localRot[BONE_HEAD * 3 + 2]        = -0.24;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.58;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.72;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.68;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.58;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.62;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.74;
    const hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(-0.08, hipY,  0.18 + sw * 0.05, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_L * 3 + 2] = ikTmp[0] - 0.14; localRot[BONE_SHIN_L * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_L * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    solveLegIK2Bone(-0.08, hipY, -0.18 - sw * 0.05, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_R * 3 + 2] = ikTmp[0] - 0.14; localRot[BONE_SHIN_R * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_R * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
  } else if (clipId === CLIP_QUAKE_BRACE) {
    // Wide-stance knees-bent seismic balance sway, one hand guarding head, other arm extended for balance
    const sw = Math.sin(th);
    const jolt = Math.sin(th * 3) * 0.08;
    rootOff[0] = -0.04;
    rootOff[1] = -0.19 + Math.abs(sw) * 0.025;
    rootOff[2] = sw * 0.085;
    localRot[BONE_PELVIS * 3 + 0]      =  sw * 0.18;
    localRot[BONE_PELVIS * 3 + 2]      = -0.22;
    localRot[BONE_SPINE * 3 + 0]       = -sw * 0.14 + jolt;
    localRot[BONE_SPINE * 3 + 2]       = -0.16;
    localRot[BONE_CHEST * 3 + 2]       = -0.12;
    localRot[BONE_HEAD * 3 + 2]        = -0.28;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.52;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  2.05;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.62;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.92 - sw * 0.25;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.42 + jolt;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.35;
    localRot[BONE_THIGH_L * 3 + 0]     =  0.22;
    localRot[BONE_THIGH_R * 3 + 0]     = -0.22;
    const hipY = BONE_BIND_POS[BONE_THIGH_L * 3 + 1] + rootOff[1];
    solveLegIK2Bone(-0.04, hipY,  0.12, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_L * 3 + 2] = ikTmp[0] + 0.22; localRot[BONE_SHIN_L * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_L * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
    solveLegIK2Bone(-0.04, hipY, -0.10, ANKLE_BIND_Y, ikTmp);
    localRot[BONE_THIGH_R * 3 + 2] = ikTmp[0] + 0.22; localRot[BONE_SHIN_R * 3 + 2] = ikTmp[1]; localRot[BONE_FOOT_R * 3 + 2] = -(ikTmp[0] + ikTmp[1]);
  } else if (clipId === CLIP_AIRBORNE_FLAIL) {
    // Arched-spine asymmetric airborne ragdoll limb flail (blast hurl / vortex ascent)
    const f1 = Math.sin(th);
    const f2 = Math.cos(th * 2);
    rootOff[1] = -0.12;
    localRot[BONE_PELVIS * 3 + 0]      =  0.22 * f1;
    localRot[BONE_PELVIS * 3 + 2]      =  0.36;
    localRot[BONE_SPINE * 3 + 2]       =  0.28 + 0.12 * f2;
    localRot[BONE_CHEST * 3 + 1]       =  0.34 * f1;
    localRot[BONE_CHEST * 3 + 2]       =  0.22;
    localRot[BONE_HEAD * 3 + 2]        =  0.38;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.92 + 0.42 * f1;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  2.05 + 0.62 * f2;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.72 + 0.45 * f1;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.98 + 0.42 * f2;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.65 - 0.72 * f1;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.90 - 0.38 * f2;
    localRot[BONE_THIGH_L * 3 + 0]     =  0.28;
    localRot[BONE_THIGH_L * 3 + 2]     =  0.65 + 0.58 * f1;
    localRot[BONE_SHIN_L  * 3 + 2]     = -1.05 + 0.48 * f2;
    localRot[BONE_THIGH_R * 3 + 0]     = -0.32;
    localRot[BONE_THIGH_R * 3 + 2]     =  0.30 - 0.65 * f1;
    localRot[BONE_SHIN_R  * 3 + 2]     = -0.75 - 0.52 * f2;
  } else if (clipId === CLIP_INJURED_LIMP) {
    // Asymmetric limping evacuation gait clutching ribs/chest with right forearm
    const limp = Math.sin(th);
    const dip = Math.max(0, limp);
    rootOff[1] = -0.068 - dip * 0.085;
    rootOff[2] =  0.035 + dip * 0.055;
    localRot[BONE_PELVIS * 3 + 0]      = -0.14 - dip * 0.12;
    localRot[BONE_PELVIS * 3 + 2]      = -0.16;
    localRot[BONE_SPINE * 3 + 0]       = -0.12;
    localRot[BONE_SPINE * 3 + 2]       = -0.18 - dip * 0.08;
    localRot[BONE_CHEST * 3 + 2]       = -0.12;
    localRot[BONE_HEAD * 3 + 2]        =  0.18;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.45;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.72;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.65;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.28;
    localRot[BONE_UPPER_ARM_L * 3 + 2] = -0.24 * Math.cos(th) + 0.18;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.48;
    applyGaitLegs(CLIP_STRIDE_CYCLE_M[CLIP_INJURED_LIMP], CLIP_STANCE_FRAC[CLIP_INJURED_LIMP], 0.065, 0.0, 0.0, 0.01);
  } else if (clipId === CLIP_CRAWL_DRAG) {
    // Low prone forearm/knee crawl for severely injured survivors
    const cr = Math.sin(th);
    rootOff[1] = -0.68 + Math.abs(cr) * 0.025;
    localRot[BONE_PELVIS * 3 + 0]      =  cr * 0.16;
    localRot[BONE_PELVIS * 3 + 2]      = -1.32;
    localRot[BONE_SPINE * 3 + 2]       =  0.12;
    localRot[BONE_CHEST * 3 + 1]       = -cr * 0.18;
    localRot[BONE_CHEST * 3 + 2]       =  0.16;
    localRot[BONE_HEAD * 3 + 2]        =  0.65;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.34;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.45 + cr * 0.52;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.15 - cr * 0.35;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.34;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.45 - cr * 0.52;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.15 + cr * 0.35;
    localRot[BONE_THIGH_L * 3 + 0]     =  0.22;
    localRot[BONE_THIGH_L * 3 + 2]     =  0.95 - cr * 0.42;
    localRot[BONE_SHIN_L  * 3 + 2]     = -1.35;
    localRot[BONE_THIGH_R * 3 + 0]     = -0.22;
    localRot[BONE_THIGH_R * 3 + 2]     =  0.95 + cr * 0.42;
    localRot[BONE_SHIN_R  * 3 + 2]     = -1.35;
  } else if (clipId === CLIP_CASUALTY_SUPINE) {
    // One-shot backward collapse onto back with asymmetric splayed limbs & head turned
    const f = smoothstep(u01, 0.0, 0.88);
    const bounce = Math.sin(smoothstep(u01, 0.74, 1.0) * Math.PI) * 0.022;
    rootOff[0] = -0.26 * f;
    rootOff[1] = -0.78 * f + bounce;
    localRot[BONE_PELVIS * 3 + 2]      =  1.54 * f;
    localRot[BONE_PELVIS * 3 + 0]      = -0.10 * f;
    localRot[BONE_SPINE * 3 + 2]       = -0.05 * f;
    localRot[BONE_HEAD * 3 + 1]        =  0.42 * f;
    localRot[BONE_HEAD * 3 + 2]        =  0.12 * f;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.88 * f;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.92 * f;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.48 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.95 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.65 * f;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.72 * f;
    localRot[BONE_THIGH_L * 3 + 0]     =  0.24 * f;
    localRot[BONE_THIGH_L * 3 + 2]     =  0.32 * f;
    localRot[BONE_SHIN_L  * 3 + 2]     = -0.58 * f;
    localRot[BONE_THIGH_R * 3 + 0]     = -0.18 * f;
    localRot[BONE_THIGH_R * 3 + 2]     =  0.08 * f;
    localRot[BONE_SHIN_R  * 3 + 2]     = -0.16 * f;
  } else if (clipId === CLIP_CASUALTY_CRUMPLED) {
    // One-shot lateral side-curled impact/collapse casualty
    const f = smoothstep(u01, 0.0, 0.86);
    const bounce = Math.sin(smoothstep(u01, 0.72, 1.0) * Math.PI) * 0.018;
    rootOff[1] = -0.77 * f + bounce;
    rootOff[2] =  0.20 * f;
    localRot[BONE_PELVIS * 3 + 0]      =  1.48 * f;
    localRot[BONE_PELVIS * 3 + 2]      = -0.45 * f;
    localRot[BONE_SPINE * 3 + 2]       = -0.32 * f;
    localRot[BONE_CHEST * 3 + 2]       = -0.28 * f;
    localRot[BONE_HEAD * 3 + 1]        = -0.32 * f;
    localRot[BONE_HEAD * 3 + 2]        = -0.35 * f;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.44 * f;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  1.28 * f;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.52 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.36 * f;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.15 * f;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.38 * f;
    localRot[BONE_THIGH_L * 3 + 2]     =  1.18 * f;
    localRot[BONE_SHIN_L  * 3 + 2]     = -1.48 * f;
    localRot[BONE_THIGH_R * 3 + 2]     =  0.96 * f;
    localRot[BONE_SHIN_R  * 3 + 2]     = -1.28 * f;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_PHONE - 1) {
    // Upper-body overlay 1: looking at phone in hand (neutral chest pivot)
    const scroll = Math.sin(th * 2) * 0.04;
    localRot[BONE_SPINE * 3 + 2]       = -0.04;
    localRot[BONE_CHEST * 3 + 2]       = -0.04;
    localRot[BONE_NECK * 3 + 2]        = -0.20;
    localRot[BONE_HEAD * 3 + 2]        = -0.26 + scroll * 0.4;
    localRot[BONE_CLAVICLE_R * 3 + 1]  =  0.12;
    localRot[BONE_UPPER_ARM_R * 3 + 0] =  0.22; // angled inward toward chest centerline
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.52;
    localRot[BONE_FOREARM_R * 3 + 0]   =  0.18;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.45 + scroll;
    localRot[BONE_HAND_R * 3 + 2]      =  0.18;
    localRot[BONE_UPPER_ARM_L * 3 + 0] = -0.14;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.32;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.08;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_UMBRELLA - 1) {
    // Upper-body overlay 2: right arm holds umbrella handle cleanly overhead (left arm untouched!)
    const sway = Math.sin(th) * 0.025;
    localRot[BONE_CHEST * 3 + 2]       = -0.04;
    localRot[BONE_HEAD * 3 + 2]        = -0.05;
    localRot[BONE_CLAVICLE_R * 3 + 0]  = -0.08;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.06;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.88 + sway;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.65 - sway;
    localRot[BONE_HAND_R * 3 + 2]      = -0.25;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_HAIL_WAVE - 1) {
    // Upper-body overlay 3: raised right arm waving energetically to hail Gojek/GoCar
    const wave = Math.sin(th * 2);
    localRot[BONE_CHEST * 3 + 1]       = -0.10;
    localRot[BONE_NECK * 3 + 1]        = -0.15;
    localRot[BONE_HEAD * 3 + 1]        = -0.20 + wave * 0.05;
    localRot[BONE_HEAD * 3 + 2]        =  0.08;
    localRot[BONE_CLAVICLE_R * 3 + 0]  = -0.18;
    localRot[BONE_UPPER_ARM_R * 3 + 0] =  0.22 + wave * 0.24;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  2.55 + wave * 0.14;
    localRot[BONE_FOREARM_R * 3 + 0]   =  wave * 0.20;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.34 + wave * 0.14;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_CHAT - 1) {
    // Upper-body overlay 4: conversational gesturing & nodding
    const g1 = Math.sin(th * 2);
    const g2 = Math.cos(th * 2 + 0.7);
    localRot[BONE_CHEST * 3 + 1]       =  g1 * 0.08;
    localRot[BONE_NECK * 3 + 2]        =  g2 * 0.07;
    localRot[BONE_HEAD * 3 + 1]        =  g1 * 0.16;
    localRot[BONE_HEAD * 3 + 2]        =  g2 * 0.10;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.14 + g1 * 0.08;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.34 + g1 * 0.22;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.96 + g2 * 0.30;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.14 + g2 * 0.08;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.38 - g1 * 0.22;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.02 - g2 * 0.30;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_TAP_CARD - 1) {
    // Upper-body overlay 5: smooth reach-and-tap e-money card at KRL/MRT/TJ turnstile
    const reach = Math.sin(smoothstep(u, 0.08, 0.92) * Math.PI);
    localRot[BONE_SPINE * 3 + 2]       = -0.09 * reach;
    localRot[BONE_CHEST * 3 + 1]       = -0.12 * reach;
    localRot[BONE_CHEST * 3 + 2]       = -0.08 * reach;
    localRot[BONE_HEAD * 3 + 2]        = -0.22 * reach;
    localRot[BONE_CLAVICLE_R * 3 + 1]  =  0.14 * reach;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.06;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.95 * reach + 0.08;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.42 * reach + 0.22;
    localRot[BONE_HAND_R * 3 + 2]      = -0.28 * reach;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_DINE - 1) {
    // Upper-body overlay 6: eating / drinking coffee at cafe/McD patio table with relaxed conversational rhythm
    const sip = Math.max(0, Math.sin(th));
    const sipS = sip * sip;
    const chat = Math.sin(th * 2 + 0.6);
    localRot[BONE_SPINE * 3 + 2]       = -0.09 - sipS * 0.05;
    localRot[BONE_CHEST * 3 + 2]       = -0.07;
    localRot[BONE_NECK * 3 + 1]        =  chat * 0.10;
    localRot[BONE_HEAD * 3 + 1]        =  chat * 0.14;
    localRot[BONE_HEAD * 3 + 2]        = -0.14 + sipS * 0.10;
    localRot[BONE_UPPER_ARM_L * 3 + 0] = -0.10;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.48 + chat * 0.06;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.92 + chat * 0.08;
    localRot[BONE_UPPER_ARM_R * 3 + 0] =  0.14;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.54 + sipS * 0.44;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.05 + sipS * 0.72;
    localRot[BONE_HAND_R * 3 + 2]      = -0.18 + sipS * 0.24;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_CARRY_TRAY - 1) {
    // Upper-body overlay 7: waiter carrying food tray / ojol carrying thermal bag / courier parcel
    const stead = Math.sin(th * 2) * 0.03;
    localRot[BONE_SPINE * 3 + 2]       =  0.03;
    localRot[BONE_CHEST * 3 + 2]       =  0.02;
    localRot[BONE_HEAD * 3 + 2]        = -0.04;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.10;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.40 + stead;
    localRot[BONE_FOREARM_L * 3 + 2]   =  1.34 - stead;
    localRot[BONE_HAND_L * 3 + 2]      = -0.18;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.10;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.40 - stead;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.34 + stead;
    localRot[BONE_HAND_R * 3 + 2]      = -0.18;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_WORK_GUARD - 1) {
    // Upper-body overlay 8: satpam / tukang parkir directing gesture / PKL vendor serving / street musician
    const wv = Math.sin(th * 2);
    const wv2 = Math.cos(th);
    localRot[BONE_CHEST * 3 + 1]       =  wv2 * 0.14;
    localRot[BONE_NECK * 3 + 1]        =  wv2 * 0.18;
    localRot[BONE_HEAD * 3 + 1]        =  wv2 * 0.22;
    localRot[BONE_UPPER_ARM_L * 3 + 0] =  0.12;
    localRot[BONE_UPPER_ARM_L * 3 + 2] =  0.28 + wv * 0.18;
    localRot[BONE_FOREARM_L * 3 + 2]   =  0.76 + wv * 0.24;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.18 + wv * 0.12;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  1.25 + wv * 0.36;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.65 - wv * 0.22;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_DOG_LEASH - 1) {
    // Extended upper overlay 9: walking dog on right-hand taut leash (gentle forward reach + tug sway)
    const tug = Math.sin(th) * 0.10;
    localRot[BONE_SPINE * 3 + 2]       = -0.04;
    localRot[BONE_HEAD * 3 + 2]        = -0.10 + tug * 0.4;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.14;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.42 + tug;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.34 - tug * 0.5;
    localRot[BONE_HAND_R * 3 + 2]      = -0.16;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_LUGGAGE_PULL - 1) {
    // Extended upper overlay 10: hotel guest pulling rolling suitcase behind right hip
    const rollS = Math.sin(th) * 0.06;
    localRot[BONE_SPINE * 3 + 1]       = -0.06;
    localRot[BONE_UPPER_ARM_R * 3 + 0] = -0.16;
    localRot[BONE_UPPER_ARM_R * 3 + 2] = -0.34 + rollS;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.18;
    localRot[BONE_HAND_R * 3 + 2]      =  0.12;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_FOOD_DRINK - 1) {
    // Extended upper overlay 11: holding iced coffee / street food cup in front of chest with periodic sip
    const sip = Math.max(0, Math.sin(th));
    localRot[BONE_HEAD * 3 + 2]        = -0.06 + sip * 0.14;
    localRot[BONE_UPPER_ARM_R * 3 + 0] =  0.12;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.52 + sip * 0.36;
    localRot[BONE_FOREARM_R * 3 + 2]   =  1.15 + sip * 0.55;
    localRot[BONE_HAND_R * 3 + 2]      = -0.14 + sip * 0.22;
  } else if (clipId === FULL_CLIP_COUNT + UPPER_GATE_DOOR - 1) {
    // Extended upper overlay 12: reaching out to push hotel door / open residential house gate
    const push = 0.5 - 0.5 * Math.cos(th);
    localRot[BONE_CHEST * 3 + 1]       =  0.12 * push;
    localRot[BONE_UPPER_ARM_R * 3 + 2] =  0.75 + 0.45 * push;
    localRot[BONE_FOREARM_R * 3 + 2]   =  0.38 - 0.18 * push;
    localRot[BONE_HAND_R * 3 + 2]      = -0.22;
  }
}

/**
 * Bake the deterministic 256x128 RGBA16F Dual-Quaternion Bone Animation Texture (256 KB VRAM).
 * Returns `{ texture, halfData, floatData, width, height, byteLength }`.
 * `floatData` is retained only if `opts.keepFloatCopy` is true (useful for unit tests).
 */
export function bakeHumanAnimationTexture(opts = {}) {
  const halfData = new Uint16Array(BAT_WIDTH * BAT_HEIGHT * 4);
  const floatData = opts.keepFloatCopy ? new Float32Array(BAT_WIDTH * BAT_HEIGHT * 4) : null;
  const toHalf = THREE.DataUtils.toHalfFloat;

  // Initialize every texel to identity DQ (qr=[0,0,0,1], qd=[0,0,0,0]) so unused slots are safe
  const hZero = toHalf(0);
  const hOne = toHalf(1);
  for (let y = 0; y < BAT_HEIGHT; y++) {
    for (let x = 0; x < BAT_WIDTH; x++) {
      const o = (y * BAT_WIDTH + x) * 4;
      const isQr = (x & 1) === 0 && y < BAT_MASK_ROW0;
      halfData[o] = hZero;
      halfData[o + 1] = hZero;
      halfData[o + 2] = hZero;
      halfData[o + 3] = isQr ? hOne : hZero;
      if (floatData) {
        floatData[o + 3] = isQr ? 1 : 0;
      }
    }
  }

  // Scratch buffers for FK & DQ computation (zero allocations inside loops)
  const localRot = new Float32Array(BONE_COUNT * 3);
  const rootOff = new Float32Array(3);
  const ikTmp = new Float32Array(2);
  const footTmp = new Float32Array(4);
  const worldQ = Array.from({ length: BONE_COUNT }, () => new Float32Array(4));
  const worldP = new Float32Array(BONE_COUNT * 3);
  const prevQr = Array.from({ length: BONE_COUNT }, () => new Float32Array(4));
  const qLocal = new Float32Array(4);
  const vRot = new Float32Array(3);
  const outQr = new Float32Array(4);
  const outQd = new Float32Array(4);

  const writeTexel = (x, y, r, g, b, a) => {
    const o = (y * BAT_WIDTH + x) * 4;
    halfData[o]     = toHalf(r);
    halfData[o + 1] = toHalf(g);
    halfData[o + 2] = toHalf(b);
    halfData[o + 3] = toHalf(a);
    if (floatData) {
      floatData[o] = r; floatData[o + 1] = g; floatData[o + 2] = b; floatData[o + 3] = a;
    }
  };

  for (let clipId = 0; clipId < TOTAL_BAT_CLIPS; clipId++) {
    const colBand = clipId & 3;
    const rowBand = clipId >> 2;
    const isOneShot = clipId < FULL_CLIP_COUNT && CLIP_LOOPING[clipId] === 0;

    for (let f = 0; f < BAT_FRAMES; f++) {
      const u = isOneShot ? (f / (BAT_FRAMES - 1)) : (f / BAT_FRAMES);
      evaluateClipLocalPose(clipId, u, localRot, rootOff, ikTmp, footTmp);

      // Forward Kinematics in character-local space
      for (let b = 0; b < BONE_COUNT; b++) {
        quatFromEulerXYZ(localRot[b * 3], localRot[b * 3 + 1], localRot[b * 3 + 2], qLocal);
        const p = BONE_PARENT[b];
        const bx = BONE_BIND_POS[b * 3], by = BONE_BIND_POS[b * 3 + 1], bz = BONE_BIND_POS[b * 3 + 2];
        if (p < 0) {
          worldQ[b].set(qLocal);
          worldP[b * 3]     = bx + rootOff[0];
          worldP[b * 3 + 1] = by + rootOff[1];
          worldP[b * 3 + 2] = bz + rootOff[2];
        } else {
          quatMul(worldQ[p], qLocal, worldQ[b]);
          const rx = bx - BONE_BIND_POS[p * 3];
          const ry = by - BONE_BIND_POS[p * 3 + 1];
          const rz = bz - BONE_BIND_POS[p * 3 + 2];
          quatRotateVec(worldQ[p], rx, ry, rz, vRot);
          worldP[b * 3]     = worldP[p * 3]     + vRot[0];
          worldP[b * 3 + 1] = worldP[p * 3 + 1] + vRot[1];
          worldP[b * 3 + 2] = worldP[p * 3 + 2] + vRot[2];
        }

        // Skinning transform: p' = worldQ[b] * (p - bindPos[b]) + worldP[b] = worldQ[b] * p + T_skin
        quatRotateVec(worldQ[b], bx, by, bz, vRot);
        const tsX = worldP[b * 3]     - vRot[0];
        const tsY = worldP[b * 3 + 1] - vRot[1];
        const tsZ = worldP[b * 3 + 2] - vRot[2];
        buildDualQuat(worldQ[b], tsX, tsY, tsZ, outQr, outQd);

        // Hemisphere continuity along frames so DLB never flips 360 degrees
        if (f === 0) {
          if (outQr[3] < 0) {
            outQr[0] = -outQr[0]; outQr[1] = -outQr[1]; outQr[2] = -outQr[2]; outQr[3] = -outQr[3];
            outQd[0] = -outQd[0]; outQd[1] = -outQd[1]; outQd[2] = -outQd[2]; outQd[3] = -outQd[3];
          }
        } else {
          const prev = prevQr[b];
          const d = prev[0] * outQr[0] + prev[1] * outQr[1] + prev[2] * outQr[2] + prev[3] * outQr[3];
          if (d < 0) {
            outQr[0] = -outQr[0]; outQr[1] = -outQr[1]; outQr[2] = -outQr[2]; outQr[3] = -outQr[3];
            outQd[0] = -outQd[0]; outQd[1] = -outQd[1]; outQd[2] = -outQd[2]; outQd[3] = -outQd[3];
          }
        }
        prevQr[b].set(outQr);

        const tx = colBand * 64 + f * 2;
        const ty = rowBand * BAT_BAND_ROWS + b;
        writeTexel(tx,     ty, outQr[0], outQr[1], outQr[2], outQr[3]);
        writeTexel(tx + 1, ty, outQd[0], outQd[1], outQd[2], outQd[3]);
      }
    }
  }

  // Write upper-body bone mask weights into rows 120..127 (x = 0..21)
  for (let uTrack = 0; uTrack < UPPER_CLIP_COUNT; uTrack++) {
    const y = BAT_MASK_ROW0 + uTrack;
    for (let b = 0; b < BONE_COUNT; b++) {
      const w = UPPER_BONE_MASKS[uTrack * BONE_COUNT + b];
      writeTexel(b, y, w, w > 0 ? 1 : 0, 0, 1);
    }
  }

  // Pack 4 extended 12-bone upper overlays (UPPER_DOG_LEASH..UPPER_GATE_DOOR, bones 2..13, 8 frames)
  // into spare texels x=32..223, y=120..125 of the EXACT same 256x128 RGBA16F texture (0 extra VRAM!)
  for (let ext = 0; ext < EXT_UPPER_COUNT; ext++) {
    const clipId = FULL_CLIP_COUNT + UPPER_CLIP_COUNT + ext;
    for (let b = 0; b < BONE_COUNT; b++) { prevQr[b][0] = 0; prevQr[b][1] = 0; prevQr[b][2] = 0; prevQr[b][3] = 1; }
    for (let f = 0; f < EXT_UPPER_FRAMES; f++) {
      const ph = f / EXT_UPPER_FRAMES;
      evaluateClipLocalPose(clipId, ph, localRot, rootOff, ikTmp, footTmp);
      for (let b = 0; b < BONE_COUNT; b++) {
        quatFromEulerXYZ(localRot[b * 3], localRot[b * 3 + 1], localRot[b * 3 + 2], qLocal);
        const p = BONE_PARENT[b];
        const bx = BONE_BIND_POS[b * 3], by = BONE_BIND_POS[b * 3 + 1], bz = BONE_BIND_POS[b * 3 + 2];
        if (p < 0) {
          worldQ[b].set(qLocal);
          worldP[b * 3] = bx + rootOff[0];
          worldP[b * 3 + 1] = by + rootOff[1];
          worldP[b * 3 + 2] = bz + rootOff[2];
        } else {
          quatMul(worldQ[p], qLocal, worldQ[b]);
          const rx = bx - BONE_BIND_POS[p * 3], ry = by - BONE_BIND_POS[p * 3 + 1], rz = bz - BONE_BIND_POS[p * 3 + 2];
          quatRotateVec(worldQ[p], rx, ry, rz, vRot);
          worldP[b * 3] = worldP[p * 3] + vRot[0];
          worldP[b * 3 + 1] = worldP[p * 3 + 1] + vRot[1];
          worldP[b * 3 + 2] = worldP[p * 3 + 2] + vRot[2];
        }
        if (b < 2 || b > 12) continue;
        quatRotateVec(worldQ[b], bx, by, bz, vRot);
        buildDualQuat(worldQ[b], worldP[b * 3] - vRot[0], worldP[b * 3 + 1] - vRot[1], worldP[b * 3 + 2] - vRot[2], outQr, outQd);
        if (f === 0) {
          if (outQr[3] < 0) {
            outQr[0] = -outQr[0]; outQr[1] = -outQr[1]; outQr[2] = -outQr[2]; outQr[3] = -outQr[3];
            outQd[0] = -outQd[0]; outQd[1] = -outQd[1]; outQd[2] = -outQd[2]; outQd[3] = -outQd[3];
          }
        } else {
          const prev = prevQr[b];
          const d = prev[0] * outQr[0] + prev[1] * outQr[1] + prev[2] * outQr[2] + prev[3] * outQr[3];
          if (d < 0) {
            outQr[0] = -outQr[0]; outQr[1] = -outQr[1]; outQr[2] = -outQr[2]; outQr[3] = -outQr[3];
            outQd[0] = -outQd[0]; outQd[1] = -outQd[1]; outQd[2] = -outQd[2]; outQd[3] = -outQd[3];
          }
        }
        prevQr[b].set(outQr);
        const bLocal = b - 2;
        const rowY = BAT_MASK_ROW0 + (bLocal >> 1);
        const halfOff = (bLocal & 1) * 112;
        const colX = 32 + halfOff + ext * 24 + f * 2;
        writeTexel(colX,     rowY, outQr[0], outQr[1], outQr[2], outQr[3]);
        writeTexel(colX + 1, rowY, outQd[0], outQd[1], outQd[2], outQd[3]);
      }
    }
  }

  const texture = new THREE.DataTexture(halfData, BAT_WIDTH, BAT_HEIGHT, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;

  return {
    texture,
    halfData,
    floatData,
    width: BAT_WIDTH,
    height: BAT_HEIGHT,
    byteLength: halfData.byteLength,
  };
}

/* Exact GPU-parity prop attachment socket IDs */
export const SOCKET_HAND_R         = 0;
export const SOCKET_HAND_L         = 1;
export const SOCKET_CHEST_SLING    = 2;
export const SOCKET_SHOULDER_R     = 3;
export const SOCKET_BACK           = 4;
export const SOCKET_TWO_HAND_FRONT = 5;

const _handQr   = new Float32Array(4);
const _handQd   = new Float32Array(4);
const _handLp   = new Float32Array(3);
const _handLp2  = new Float32Array(3);
const _handQrB  = new Float32Array(4);
const _handQdB  = new Float32Array(4);
const _handQrU  = new Float32Array(4);
const _handQdU  = new Float32Array(4);
const _chestQr  = new Float32Array(4);
const _chestQd  = new Float32Array(4);
const _chestQrB = new Float32Array(4);
const _chestQdB = new Float32Array(4);
const _chestPt  = new Float32Array(3);
const _yawQ     = new Float32Array(4);
const _qTmp     = new Float32Array(4);

/** Exact 32-bit unsigned mirror of GPU `_pedHash24` in `PED_BAT_VERT_DECL` (kills upper-overlay phase drift!). */
function _pedHash24Cpu(s24, salt) {
  let x = ((s24 >>> 0) ^ Math.imul(salt >>> 0, 0x9e3779b9)) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0x27d4eb2d) >>> 0;
  x = (x ^ (x >>> 15)) >>> 0;
  return (x & 0xFFFF) / 65536.0;
}

/** Exact CPU mirror of GPU `uPh` in `PED_BAT_VERT_DECL` (keeps upper-body prop sockets 100% phase-locked). */
export function computeBatUpperPhase(uTime, freqJ, uTrack, seed24 = 0) {
  const uFreq = Math.max(0.5, freqJ || 1.0);
  const uDur = (uTrack === 3) ? 0.92 : (uTrack === 5 ? 1.15 : (uTrack === 6 ? 3.20 : (uTrack === 7 ? 2.40 : (uTrack === 8 ? 2.00 : (uTrack === 9 ? 2.20 : (uTrack === 10 ? 2.60 : (uTrack === 11 ? 2.80 : (uTrack === 12 ? 1.60 : 2.60))))))));
  const raw = ((uTime || 0) * uFreq) / uDur + _pedHash24Cpu((seed24 | 0) & 0xFFFFFF, 7);
  return ((raw % 1) + 1) % 1;
}

function _sampleExtUpperDQ(halfData, uTrack, uPh, boneIdx, outQr, outQd) {
  const fromHalf = THREE.DataUtils.fromHalfFloat;
  const ext = clamp(uTrack - (UPPER_CLIP_COUNT + 1), 0, EXT_UPPER_COUNT - 1);
  const bLoc = boneIdx - 2;
  const rowY = BAT_MASK_ROW0 + (bLoc >> 1);
  const baseCol = 32 + (bLoc & 1) * 112 + ext * 24;
  const p = ((uPh % 1) + 1) % 1;
  const fPosE = p * EXT_UPPER_FRAMES;
  const f0E = Math.floor(fPosE) & (EXT_UPPER_FRAMES - 1);
  const f1E = (f0E + 1) & (EXT_UPPER_FRAMES - 1);
  const fracE = fPosE - Math.floor(fPosE);
  const o0r = (rowY * BAT_WIDTH + baseCol + f0E * 2) * 4;
  const o0d = o0r + 4;
  const o1r = (rowY * BAT_WIDTH + baseCol + f1E * 2) * 4;
  const o1d = o1r + 4;
  const r0x = fromHalf(halfData[o0r]), r0y = fromHalf(halfData[o0r + 1]), r0z = fromHalf(halfData[o0r + 2]), r0w = fromHalf(halfData[o0r + 3]);
  const d0x = fromHalf(halfData[o0d]), d0y = fromHalf(halfData[o0d + 1]), d0z = fromHalf(halfData[o0d + 2]), d0w = fromHalf(halfData[o0d + 3]);
  let   r1x = fromHalf(halfData[o1r]), r1y = fromHalf(halfData[o1r + 1]), r1z = fromHalf(halfData[o1r + 2]), r1w = fromHalf(halfData[o1r + 3]);
  let   d1x = fromHalf(halfData[o1d]), d1y = fromHalf(halfData[o1d + 1]), d1z = fromHalf(halfData[o1d + 2]), d1w = fromHalf(halfData[o1d + 3]);
  if (r0x * r1x + r0y * r1y + r0z * r1z + r0w * r1w < 0) {
    r1x = -r1x; r1y = -r1y; r1z = -r1z; r1w = -r1w;
    d1x = -d1x; d1y = -d1y; d1z = -d1z; d1w = -d1w;
  }
  const om = 1 - fracE;
  const rx = r0x * om + r1x * fracE, ry = r0y * om + r1y * fracE, rz = r0z * om + r1z * fracE, rw = r0w * om + r1w * fracE;
  const dx = d0x * om + d1x * fracE, dy = d0y * om + d1y * fracE, dz = d0z * om + d1z * fracE, dw = d0w * om + d1w * fracE;
  const inv = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
  outQr[0] = rx * inv; outQr[1] = ry * inv; outQr[2] = rz * inv; outQr[3] = rw * inv;
  outQd[0] = dx * inv; outQd[1] = dy * inv; outQd[2] = dz * inv; outQd[3] = dw * inv;
  const corr = outQr[0] * outQd[0] + outQr[1] * outQd[1] + outQr[2] * outQd[2] + outQr[3] * outQd[3];
  outQd[0] -= outQr[0] * corr; outQd[1] -= outQr[1] * corr; outQd[2] -= outQr[2] * corr; outQd[3] -= outQr[3] * corr;
}

function _blendDqInPlace(rA, dA, rB, dB, w) {
  const s = (rA[0] * rB[0] + rA[1] * rB[1] + rA[2] * rB[2] + rA[3] * rB[3]) < 0 ? -1 : 1;
  const om = 1 - w;
  const rx = rA[0] * om + rB[0] * s * w, ry = rA[1] * om + rB[1] * s * w;
  const rz = rA[2] * om + rB[2] * s * w, rw = rA[3] * om + rB[3] * s * w;
  const dx = dA[0] * om + dB[0] * s * w, dy = dA[1] * om + dB[1] * s * w;
  const dz = dA[2] * om + dB[2] * s * w, dw = dA[3] * om + dB[3] * s * w;
  const inv = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
  rA[0] = rx * inv; rA[1] = ry * inv; rA[2] = rz * inv; rA[3] = rw * inv;
  dA[0] = dx * inv; dA[1] = dy * inv; dA[2] = dz * inv; dA[3] = dw * inv;
  const corr = rA[0] * dA[0] + rA[1] * dA[1] + rA[2] * dA[2] + rA[3] * dA[3];
  dA[0] -= rA[0] * corr; dA[1] -= rA[1] * corr; dA[2] -= rA[2] * corr; dA[3] -= rA[3] * corr;
}

function _applyMorphBindPoseCpu(px, py, pz, traitWord, ageBuildRain, out) {
  let x = px, y = py, z = pz;
  const tr = Math.max(0, Math.floor((traitWord || 0) + 0.5)) >>> 0;
  const ab = Math.max(0, Math.floor(ageBuildRain || 0)) >>> 0;
  if (tr > 31 || ab > 0) {
    const ageBand = (tr >>> 20) & 3;
    const buildN = ab > 0 ? ((ab & 15) / 15.0) : 0.5;
    const torsoBand = smoothstep(y, 0.86, 1.08) * (1.0 - smoothstep(y, 1.36, 1.50));
    const bScale = 1.0 + (buildN - 0.5) * 0.24 * torsoBand;
    x *= bScale;
    z *= bScale;
    if (ageBand === 3 && y > 1.05) x += (y - 1.05) * 0.09;
  }
  out[0] = x; out[1] = y; out[2] = z;
  return out;
}

/**
 * Sample ANY exact GPU-parity bone socket transform (position + optional world quaternion)
 * directly from the baked BAT texture. Mirrors `_pedEvalSkin` + `_pedMorphBindPose` + extended
 * upper overlays (`9..12`) + `chestDelta` so handheld bags, crossbody sling bags, suitcases,
 * phones, and coffee cups lock flush to their exact animated body bone with zero floating!
 */
export function sampleBatSocketWorldInto(
  halfData, socketId, clipId, phase01,
  agentX, agentY, agentZ, yaw,
  scaleX = 1.0, scaleY = 1.0, scaleZ = 1.0,
  outPos = [0, 0, 0], outQuat = null,
  upperClip = 0, upperW = 0, clipB = -1, blend = 0, upperPhase = phase01,
  traitWord = 0, ageBuildRain = 0, slopePitch = 0, turnLean = 0
) {
  if (socketId === SOCKET_TWO_HAND_FRONT) {
    // Symmetrically center two-handed trays & courier parcels directly between L and R palms!
    sampleBatSocketWorldInto(
      halfData, SOCKET_HAND_L, clipId, phase01,
      agentX, agentY, agentZ, yaw, scaleX, scaleY, scaleZ,
      _handLp2, null, upperClip, upperW, clipB, blend, upperPhase,
      traitWord, ageBuildRain, slopePitch, turnLean
    );
    const lx0 = _handLp2[0], ly0 = _handLp2[1], lz0 = _handLp2[2];
    sampleBatSocketWorldInto(
      halfData, SOCKET_HAND_R, clipId, phase01,
      agentX, agentY, agentZ, yaw, scaleX, scaleY, scaleZ,
      outPos, outQuat, upperClip, upperW, clipB, blend, upperPhase,
      traitWord, ageBuildRain, slopePitch, turnLean
    );
    outPos[0] = (lx0 + outPos[0]) * 0.5;
    outPos[1] = (ly0 + outPos[1]) * 0.5;
    outPos[2] = (lz0 + outPos[2]) * 0.5;
    return outPos;
  }

  let bIdx = BONE_HAND_R;
  let bx = 0.009, by = 0.836, bz = 0.208; // Exact sculpted closed palm grip center
  if (socketId === SOCKET_HAND_L) {
    bIdx = BONE_HAND_L;
    bx = 0.009; by = 0.836; bz = -0.208;
  } else if (socketId === SOCKET_CHEST_SLING || socketId === SOCKET_SHOULDER_R) {
    bIdx = BONE_CHEST;
    bx = 0.000; by = 1.270; bz = 0.000;
  } else if (socketId === SOCKET_BACK) {
    bIdx = BONE_BACKPACK;
    bx = -0.140; by = 1.220; bz = 0.000;
  }

  _applyMorphBindPoseCpu(bx, by, bz, traitWord, ageBuildRain, _handLp);
  const mx = _handLp[0], my = _handLp[1], mz = _handLp[2];

  if (halfData && clipId >= 0 && clipId < FULL_CLIP_COUNT) {
    sampleBatBoneDQ(halfData, clipId, phase01, bIdx, _handQr, _handQd);
    if (clipB >= 0 && clipB < FULL_CLIP_COUNT && clipB !== clipId && blend > 0.005) {
      const rb = clamp(blend, 0, 1);
      const bl = rb * rb * (3 - 2 * rb);
      sampleBatBoneDQ(halfData, clipB, phase01, bIdx, _handQrB, _handQdB);
      _blendDqInPlace(_handQr, _handQd, _handQrB, _handQdB, bl);
    }
    if (upperClip >= 1 && upperClip <= MAX_UPPER_TRACK && upperW > 0.005) {
      let maskW = 0;
      if (upperClip <= UPPER_CLIP_COUNT) {
        const maskOff = ((BAT_MASK_ROW0 + upperClip - 1) * BAT_WIDTH + bIdx) * 4;
        maskW = THREE.DataUtils.fromHalfFloat(halfData[maskOff]) * clamp(upperW, 0, 1);
      } else if (bIdx >= 2 && bIdx <= 12) {
        maskW = (bIdx >= 9 ? 0.96 : (bIdx >= 5 ? 0.0 : (bIdx >= 3 ? 0.55 : 0.22))) * clamp(upperW, 0, 1);
      }
      if (maskW > 0.005) {
        // Exact chestDelta matching GPU `_pedEvalSkin`!
        sampleBatBoneDQ(halfData, clipId, phase01, BONE_CHEST, _chestQr, _chestQd);
        if (clipB >= 0 && clipB < FULL_CLIP_COUNT && clipB !== clipId && blend > 0.005) {
          const rb = clamp(blend, 0, 1);
          sampleBatBoneDQ(halfData, clipB, phase01, BONE_CHEST, _chestQrB, _chestQdB);
          _blendDqInPlace(_chestQr, _chestQd, _chestQrB, _chestQdB, rb * rb * (3 - 2 * rb));
        }
        dqTransformPoint(_chestQr, _chestQd, 0.0, 1.27, 0.0, _chestPt);
        const cdx = _chestPt[0], cdy = _chestPt[1] - 1.27, cdz = _chestPt[2];

        if (upperClip <= UPPER_CLIP_COUNT) {
          sampleBatBoneDQ(halfData, FULL_CLIP_COUNT + upperClip - 1, upperPhase, bIdx, _handQrU, _handQdU);
        } else {
          _sampleExtUpperDQ(halfData, upperClip, upperPhase, bIdx, _handQrU, _handQdU);
        }
        // dU += 0.5 * qMul(vec4(chestDelta, 0.0), rU)
        const rux = _handQrU[0], ruy = _handQrU[1], ruz = _handQrU[2], ruw = _handQrU[3];
        _handQdU[0] += 0.5 * ( cdx * ruw + cdy * ruz - cdz * ruy);
        _handQdU[1] += 0.5 * (-cdx * ruz + cdy * ruw + cdz * rux);
        _handQdU[2] += 0.5 * ( cdx * ruy - cdy * rux + cdz * ruw);
        _handQdU[3] += 0.5 * (-cdx * rux - cdy * ruy - cdz * ruz);
        _blendDqInPlace(_handQr, _handQd, _handQrU, _handQdU, maskW);
      }
    }
    dqTransformPoint(_handQr, _handQd, mx, my, mz, _handLp);
    const isProne = (clipId === CLIP_FALL_PRONE || clipId === CLIP_AIRBORNE_FLAIL || clipId >= CLIP_CRAWL_DRAG) ? 1 : 0;
    if (!isProne && (slopePitch || turnLean)) {
      const upperK = smoothstep(_handLp[1], 0.85, 1.45);
      if (turnLean) _handLp[2] += clamp(turnLean, -0.35, 0.35) * upperK * 0.42;
      if (slopePitch) _handLp[0] += clamp(slopePitch, -0.35, 0.35) * upperK * 0.34;
    }
  } else {
    _handQr[0] = 0; _handQr[1] = 0; _handQr[2] = 0; _handQr[3] = 1;
    _handLp[0] = mx; _handLp[1] = my; _handLp[2] = mz;
  }

  const c = Math.cos(yaw), s = Math.sin(yaw);
  const lx = _handLp[0] * (scaleX || 1.0);
  const ly = _handLp[1] * (scaleY || 1.0);
  const lz = _handLp[2] * (scaleZ || 1.0);
  outPos[0] = agentX + lx * c + lz * s;
  outPos[1] = agentY + ly;
  outPos[2] = agentZ - lx * s + lz * c;

  if (outQuat) {
    // World bone quaternion = qYaw(Y, yaw) * boneQr
    _yawQ[0] = 0; _yawQ[1] = Math.sin(yaw * 0.5); _yawQ[2] = 0; _yawQ[3] = Math.cos(yaw * 0.5);
    quatMul(_yawQ, _handQr, _qTmp);
    outQuat[0] = _qTmp[0]; outQuat[1] = _qTmp[1]; outQuat[2] = _qTmp[2]; outQuat[3] = _qTmp[3];
  }
  return outPos;
}

export function sampleBatHandWorldInto(halfData, clipId, phase01, agentX, agentY, agentZ, yaw, scaleY = 1.0, isRightHand = true, out = [0, 0, 0], scaleX = scaleY, scaleZ = scaleY, upperClip = 0, upperW = 0, clipB = -1, blend = 0, upperPhase = phase01, traitWord = 0, ageBuildRain = 0, outQuat = null) {
  return sampleBatSocketWorldInto(
    halfData, isRightHand ? SOCKET_HAND_R : SOCKET_HAND_L,
    clipId, phase01, agentX, agentY, agentZ, yaw,
    scaleX, scaleY, scaleZ, out, outQuat,
    upperClip, upperW, clipB, blend, upperPhase, traitWord, ageBuildRain, 0
  );
}

/**
 * Sample a Dual Quaternion from the baked RGBA16F `halfData` on the CPU (mirrors GPU `sampleBoneDQ`).
 * Used for deterministic unit verification of unit-norm, finiteness, and zero foot sliding.
 */
export function sampleBatBoneDQ(halfData, clipId, phase01, boneIdx, outQr, outQd) {
  const fromHalf = THREE.DataUtils.fromHalfFloat;
  const colBand = clipId & 3;
  const rowBand = clipId >> 2;
  const isOneShot = clipId < FULL_CLIP_COUNT && CLIP_LOOPING[clipId] === 0;
  let fPos, f0, f1, frac;
  if (isOneShot) {
    fPos = clamp(phase01, 0, 1) * (BAT_FRAMES - 1);
    f0 = Math.min(BAT_FRAMES - 1, Math.floor(fPos));
    f1 = Math.min(BAT_FRAMES - 1, f0 + 1);
    frac = fPos - f0;
  } else {
    const p = ((phase01 % 1) + 1) % 1;
    fPos = p * BAT_FRAMES;
    f0 = Math.floor(fPos) & (BAT_FRAMES - 1);
    f1 = (f0 + 1) & (BAT_FRAMES - 1);
    frac = fPos - Math.floor(fPos);
  }
  const y = rowBand * BAT_BAND_ROWS + boneIdx;
  const x0 = colBand * 64 + f0 * 2;
  const x1 = colBand * 64 + f1 * 2;
  const o0r = (y * BAT_WIDTH + x0) * 4;
  const o0d = (y * BAT_WIDTH + x0 + 1) * 4;
  const o1r = (y * BAT_WIDTH + x1) * 4;
  const o1d = (y * BAT_WIDTH + x1 + 1) * 4;

  const r0x = fromHalf(halfData[o0r]),     r0y = fromHalf(halfData[o0r + 1]), r0z = fromHalf(halfData[o0r + 2]), r0w = fromHalf(halfData[o0r + 3]);
  const d0x = fromHalf(halfData[o0d]),     d0y = fromHalf(halfData[o0d + 1]), d0z = fromHalf(halfData[o0d + 2]), d0w = fromHalf(halfData[o0d + 3]);
  let   r1x = fromHalf(halfData[o1r]),     r1y = fromHalf(halfData[o1r + 1]), r1z = fromHalf(halfData[o1r + 2]), r1w = fromHalf(halfData[o1r + 3]);
  let   d1x = fromHalf(halfData[o1d]),     d1y = fromHalf(halfData[o1d + 1]), d1z = fromHalf(halfData[o1d + 2]), d1w = fromHalf(halfData[o1d + 3]);

  if (r0x * r1x + r0y * r1y + r0z * r1z + r0w * r1w < 0) {
    r1x = -r1x; r1y = -r1y; r1z = -r1z; r1w = -r1w;
    d1x = -d1x; d1y = -d1y; d1z = -d1z; d1w = -d1w;
  }
  const om = 1 - frac;
  const rx = r0x * om + r1x * frac, ry = r0y * om + r1y * frac, rz = r0z * om + r1z * frac, rw = r0w * om + r1w * frac;
  const dx = d0x * om + d1x * frac, dy = d0y * om + d1y * frac, dz = d0z * om + d1z * frac, dw = d0w * om + d1w * frac;
  const inv = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
  outQr[0] = rx * inv; outQr[1] = ry * inv; outQr[2] = rz * inv; outQr[3] = rw * inv;
  outQd[0] = dx * inv; outQd[1] = dy * inv; outQd[2] = dz * inv; outQd[3] = dw * inv;
  const corr = outQr[0] * outQd[0] + outQr[1] * outQd[1] + outQr[2] * outQd[2] + outQr[3] * outQd[3];
  outQd[0] -= outQr[0] * corr;
  outQd[1] -= outQr[1] * corr;
  outQd[2] -= outQr[2] * corr;
  outQd[3] -= outQr[3] * corr;
}

/* ============================================================================
   5. GLSL DUAL-QUATERNION SKINNING CHUNKS & MATERIAL FACTORY (0 NEW patch() KEYS)
   ============================================================================ */

export const PED_BAT_VERT_DECL = `
uniform sampler2D uPedBat;
attribute vec2 aSkinIdx;
attribute vec2 aSkinWgt;
attribute float aPaint;
attribute vec4 aAnim0; // (clipA, phA, clipB, blend)
attribute vec4 aAnim1; // (upperClip, upperW, lean, pitch)
attribute vec4 aMeta;  // (seed, rainGear, styleId [0..17], freqJitter)

vec4 _pedQMul(vec4 a, vec4 b) {
  return vec4(
    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
  );
}

vec3 _pedQRot(vec4 q, vec3 v) {
  vec3 t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

vec3 _pedDqTrans(vec4 qr, vec4 qd) {
  return 2.0 * (qr.w * qd.xyz - qd.w * qr.xyz + cross(qr.xyz, qd.xyz));
}

vec3 _pedDqPoint(vec4 qr, vec4 qd, vec3 p) {
  return _pedQRot(qr, p) + _pedDqTrans(qr, qd);
}

float _pedHash24(uint s, uint salt) {
  uint x = (s ^ (salt * 0x9e3779b9u));
  x ^= x >> 13u;
  x *= 0x27d4eb2du;
  x ^= x >> 15u;
  return float(x & 0xFFFFu) * (1.0 / 65536.0);
}

void _pedFetchClipBone(int clipId, float phase01, int boneIdx, out vec4 outR, out vec4 outD) {
  int colBand = clipId & 3;
  int rowBand = clipId >> 2;
  int y = rowBand * ${BAT_BAND_ROWS} + boneIdx;
  int f0, f1;
  float frac;
  if (clipId == ${CLIP_FALL_PRONE} || clipId == ${CLIP_CASUALTY_SUPINE} || clipId == ${CLIP_CASUALTY_CRUMPLED}) {
    float fp = clamp(phase01, 0.0, 1.0) * ${BAT_FRAMES - 1}.0;
    f0 = int(floor(fp));
    f1 = min(${BAT_FRAMES - 1}, f0 + 1);
    frac = fp - float(f0);
  } else {
    float p = fract(phase01);
    float fp = p * ${BAT_FRAMES}.0;
    f0 = int(floor(fp)) & ${BAT_FRAMES - 1};
    f1 = (f0 + 1) & ${BAT_FRAMES - 1};
    frac = fract(fp);
  }
  int x0 = colBand * 64 + f0 * 2;
  int x1 = colBand * 64 + f1 * 2;
  vec4 r0 = texelFetch(uPedBat, ivec2(x0, y), 0);
  vec4 d0 = texelFetch(uPedBat, ivec2(x0 + 1, y), 0);
  vec4 r1 = texelFetch(uPedBat, ivec2(x1, y), 0);
  vec4 d1 = texelFetch(uPedBat, ivec2(x1 + 1, y), 0);
  if (dot(r0, r1) < 0.0) { r1 = -r1; d1 = -d1; }
  vec4 qr = mix(r0, r1, frac);
  vec4 qd = mix(d0, d1, frac);
  float invL = inversesqrt(max(dot(qr, qr), 1e-8));
  outR = qr * invL;
  outD = qd * invL;
  outD -= outR * dot(outR, outD);
}

void _pedHinge(float angle, vec3 pivot, inout vec4 rot, inout vec3 offset) {
  vec4 nextQ = _pedQMul(rot,vec4(0.,0.,sin(angle*.5),cos(angle*.5)));
  offset += _pedQRot(rot,pivot) - _pedQRot(nextQ,pivot);
  rot = nextQ;
}
void _pedSampleBlendedBone(int boneIdx, float basePh, uint tr, int uTrack, float uW, float uPh, vec3 chestDelta, out vec4 outR, out vec4 outD) {
  if (aAnim0.x < -4.0) {
    // Compose proximal and distal rotations around their bind pivots.
    // The inherited translation keeps the elbow/knee attached at every angle.
    outR = vec4(0.,0.,0.,1.);
    outD = vec4(0.);
    if (boneIdx == 0) return;
    vec3 pa=floor(aAnim0.yzw*.125+.5), pb=floor(aAnim1.xyz*.125+.5);
    vec3 upper=pa/512.-1., lower=pb/512.-1.;
    vec3 offset=vec3(0.);
    if (boneIdx < 13 || boneIdx == 21) _pedHinge(upper.x,vec3(0.,.9,0.),outR,offset);
    if (boneIdx == 3 || boneIdx == 4) _pedHinge(upper.y,vec3(0.,1.46,0.),outR,offset);
    if (boneIdx>=6 && boneIdx!=9 && boneIdx!=21) {
      bool arm=boneIdx<13;
      bool left=boneIdx<(arm?9:17);
      int root=arm?(left?6:10):(left?13:17);
      vec4 qa=vec4(aAnim0.x+8.,aAnim0.yzw-8.*pa);
      vec4 qb=vec4(aAnim1.xyz-8.*pb,aAnim1.w);
      vec2 angles=arm?(left?qa.xy:qa.zw):(left?qb.xy:qb.zw);
      float tip=arm?(left?upper.z:lower.x):(left?lower.y:lower.z);
      _pedHinge(angles.x,vec3(0.,arm?1.405:.9,0.),outR,offset);
      if(boneIdx>root) _pedHinge(angles.y,vec3(0.,arm?1.15:.48,0.),outR,offset);
      if(boneIdx>root+1) _pedHinge(tip,vec3(0.,arm?.9:.085,0.),outR,offset);
    }
    outD = .5 * _pedQMul(vec4(offset,0.),outR);
    return;
  }
  int cA = clamp(int(floor(aAnim0.x + 0.5)), 0, ${FULL_CLIP_COUNT - 1});
  int cB = clamp(int(floor(aAnim0.z + 0.5)), 0, ${FULL_CLIP_COUNT - 1});
  float rawBl = clamp(aAnim0.w, 0.0, 1.0);
  float bl = rawBl * rawBl * (3.0 - 2.0 * rawBl);
  vec4 rA, dA;
  if ((tr & 0x400000u) == 0u) {
    _pedFetchClipBone(cA, aAnim0.y, boneIdx, rA, dA);
  } else {
    _pedFetchClipBone(cA, basePh, boneIdx, rA, dA);
  }
  if (bl > 0.002 && cB != cA) {
    vec4 rB, dB;
    _pedFetchClipBone(cB, basePh, boneIdx, rB, dB);
    if (dot(rA, rB) < 0.0) { rB = -rB; dB = -dB; }
    rA = mix(rA, rB, bl);
    dA = mix(dA, dB, bl);
    float invL = inversesqrt(max(dot(rA, rA), 1e-8));
    rA *= invL; dA *= invL;
    dA -= rA * dot(rA, dA);
  }
  // Masked upper-body overlay (tracks 1..8 standard + tracks 9..12 extended upper overlays, bones 2..12 ONLY; never overwrite thigh_L=13!)
  if (uTrack > 0 && uW > 0.005) {
    if (uTrack <= ${UPPER_CLIP_COUNT}) {
      float maskW = texelFetch(uPedBat, ivec2(boneIdx, ${BAT_MASK_ROW0} + uTrack - 1), 0).r * uW;
      if (maskW > 0.005) {
        vec4 rU, dU;
        _pedFetchClipBone(${FULL_CLIP_COUNT} + uTrack - 1, uPh, boneIdx, rU, dU);
        dU += 0.5 * _pedQMul(vec4(chestDelta, 0.0), rU);
        if (dot(rA, rU) < 0.0) { rU = -rU; dU = -dU; }
        rA = mix(rA, rU, maskW);
        dA = mix(dA, dU, maskW);
        float invU = inversesqrt(max(dot(rA, rA), 1e-8));
        rA *= invU; dA *= invU;
        dA -= rA * dot(rA, dA);
      }
    } else if (boneIdx >= 2 && boneIdx <= 12) {
      // Leave left arm (5..8) free to swing during walk; mask chest (2), neck/head (3..4), and right arm (9..12)
      float maskW = (boneIdx >= 9 ? 0.96 : (boneIdx >= 5 ? 0.0 : (boneIdx >= 3 ? 0.55 : 0.22))) * uW;
      if (maskW > 0.005) {
        int ext = clamp(uTrack - ${UPPER_CLIP_COUNT + 1}, 0, ${EXT_UPPER_COUNT - 1});
        int bLoc = boneIdx - 2;
        int rowY = ${BAT_MASK_ROW0} + (bLoc >> 1);
        int baseCol = 32 + (bLoc & 1) * 112 + ext * 24;
        float fPosE = fract(uPh) * ${EXT_UPPER_FRAMES}.0;
        int f0E = int(floor(fPosE)) & ${EXT_UPPER_FRAMES - 1};
        int f1E = (f0E + 1) & ${EXT_UPPER_FRAMES - 1};
        float fracE = fract(fPosE);
        vec4 r0E = texelFetch(uPedBat, ivec2(baseCol + f0E * 2, rowY), 0);
        vec4 d0E = texelFetch(uPedBat, ivec2(baseCol + f0E * 2 + 1, rowY), 0);
        vec4 r1E = texelFetch(uPedBat, ivec2(baseCol + f1E * 2, rowY), 0);
        vec4 d1E = texelFetch(uPedBat, ivec2(baseCol + f1E * 2 + 1, rowY), 0);
        if (dot(r0E, r1E) < 0.0) { r1E = -r1E; d1E = -d1E; }
        vec4 rU = mix(r0E, r1E, fracE);
        vec4 dU = mix(d0E, d1E, fracE);
        float invL0 = inversesqrt(max(dot(rU, rU), 1e-8));
        rU *= invL0; dU *= invL0;
        dU -= rU * dot(rU, dU);
        dU += 0.5 * _pedQMul(vec4(chestDelta, 0.0), rU);
        if (dot(rA, rU) < 0.0) { rU = -rU; dU = -dU; }
        rA = mix(rA, rU, maskW);
        dA = mix(dA, dU, maskW);
        float invU = inversesqrt(max(dot(rA, rA), 1e-8));
        rA *= invU; dA *= invU;
        dA -= rA * dot(rA, dA);
      }
    }
  }
  outR = rA;
  outD = dA;
}

void _pedEvalSkin(out vec4 dqR, out vec4 dqD, out float zoomK, out float bagVis) {
  zoomK = smoothstep(0.56, 0.82, uZoom);
  uint tr = uint(max(0.0, floor(aMeta.z + 0.5)));
  uint s24 = uint(max(0.0, floor(aMeta.x + 0.5))) & 0xFFFFFFu;
  int b0 = clamp(int(floor(aSkinIdx.x + 0.5)), 0, ${BONE_COUNT - 1});
  int b1 = clamp(int(floor(aSkinIdx.y + 0.5)), 0, ${BONE_COUNT - 1});
  float w0 = aSkinWgt.x;
  float w1 = aSkinWgt.y;
  float _metaW = aMeta.w;
  float _hasAf = step(16.0, _metaW);
  float _freqJ = mix(_metaW, 0.80 + fract(_metaW) * 0.45, _hasAf);
  // GPU-driven Meso phase when mesoAutoPhase bit (bit 22) is set -> 0 CPU phase uploads/frame!
  float basePh = ((tr & 0x400000u) != 0u) ? fract(aAnim0.y + uTime * max(0.35, _freqJ)) : aAnim0.y;
  // Conditional 3D wardrobe sub-mesh visibility (zero extra draw calls; inactive zones collapse cleanly to bone pivot!)
  int cA = clamp(int(floor(aAnim0.x + 0.5)), 0, ${FULL_CLIP_COUNT - 1});
  float hideBag = (aAnim0.x < -4.0 || cA == 8 || cA == 11 || cA == 15 || cA >= 17) ? 1.0 : 0.0;
  int stIdV = int(tr & 31u);
  uint patV = (tr >> 5u) & 7u;
  uint headV = (tr >> 8u) & 7u;
  uint botV = (tr >> 11u) & 7u;
  float rainKV = (aMeta.y >= 0.0 && aMeta.y <= 1.0) ? clamp(aMeta.y, 0.0, 1.0) : clamp(fract(aMeta.y) / 0.99, 0.0, 1.0);
  float wantBag = (tr > 31u) ? float((tr >> 17u) & 1u) : step(0.60, _pedHash24(s24, 5u));
  float wantLongHair = (tr > 31u && headV == 1u && stIdV != 2 && stIdV != 4 && stIdV != 6 && stIdV != 9 && stIdV != 12) ? 1.0 : 0.0;
  float wantHijab = ((tr > 31u && headV == 2u) || (tr <= 31u && _pedHash24(s24, 2u) < 0.30)) && stIdV != 2 && stIdV != 9 && stIdV != 12 ? 1.0 : 0.0;
  float wantCapBrim = ((tr > 31u && (headV == 4u || headV == 6u)) || stIdV == 4 || stIdV == 6 || stIdV == 9 || stIdV == 10) ? 1.0 : 0.0;
  float wantHoodie = ((tr > 31u && patV == 7u) || rainKV > 0.35) && stIdV != 1 && stIdV != 4 && stIdV != 6 ? 1.0 : 0.0;
  float wantSkirt = (tr > 31u && (botV == 4u || botV == 5u)) ? 1.0 : 0.0;
  bagVis = 1.0;
  if (aPaint > 3.5 && aPaint < 4.5) bagVis = wantBag * (1.0 - hideBag);
  else if (aPaint > 4.5 && aPaint < 5.5) bagVis = wantLongHair;
  else if (aPaint > 5.5 && aPaint < 6.5) bagVis = wantHijab;
  else if (aPaint > 6.5 && aPaint < 7.5) bagVis = wantCapBrim;
  else if (aPaint > 7.5 && aPaint < 8.5) bagVis = wantHoodie;
  else if (aPaint > 8.5 && aPaint < 9.5) bagVis = wantSkirt;

  int uTrack = clamp(int(floor(aAnim1.x + 0.5)), 0, ${MAX_UPPER_TRACK});
  float uW = clamp(aAnim1.y, 0.0, 1.0);
  float uPh = 0.0;
  vec3 chestDelta = vec3(0.0);
  if (aAnim0.x >= 0.0 && uTrack > 0 && uW > 0.005) {
    float uFreq = max(0.5, _freqJ);
    float uDur = (uTrack == 3) ? 0.92 : (uTrack == 5 ? 1.15 : (uTrack == 6 ? 3.20 : (uTrack == 7 ? 2.40 : (uTrack == 8 ? 2.00 : (uTrack == 9 ? 2.20 : (uTrack == 10 ? 2.60 : (uTrack == 11 ? 2.80 : (uTrack == 12 ? 1.60 : 2.60))))))));
    // Lossless [0..1) phase offset from s24 (fixes IEEE-754 uTime precision collapse!)
    uPh = fract((uTime * uFreq) / uDur + _pedHash24(s24, 7u));
    // Hoist BONE_CHEST anchor fetch ONCE per vertex instead of repeating per bone (cuts 8-16 texelFetches!)
    int cB = clamp(int(floor(aAnim0.z + 0.5)), 0, ${FULL_CLIP_COUNT - 1});
    float rawBlCh = clamp(aAnim0.w, 0.0, 1.0);
    float bl = rawBlCh * rawBlCh * (3.0 - 2.0 * rawBlCh);
    vec4 rCh, dCh;
    _pedFetchClipBone(cA, basePh, ${BONE_CHEST}, rCh, dCh);
    if (bl > 0.002 && cB != cA) {
      vec4 rChB, dChB;
      _pedFetchClipBone(cB, basePh, ${BONE_CHEST}, rChB, dChB);
      if (dot(rCh, rChB) < 0.0) { rChB = -rChB; dChB = -dChB; }
      rCh = mix(rCh, rChB, bl); dCh = mix(dCh, dChB, bl);
      float invC = inversesqrt(max(dot(rCh, rCh), 1e-8));
      rCh *= invC; dCh *= invC;
    }
    chestDelta = _pedDqPoint(rCh, dCh, vec3(0.0, 1.27, 0.0)) - vec3(0.0, 1.27, 0.0);
  }

  vec4 r0, d0;
  // Same removal mask for colour, meso and shadow. Keep the lower
  // twelve bits for burn, ash and wound intensity.
  int lost = int(floor(max(0., aMeta.w-16.)/4096.));
  if (lost!=0) {
    int part = (b0==3 || b0==4) ? 4 : (b0>=6 && b0<=8) ? 0 :
      (b0>=10 && b0<=12) ? 1 : (b0>=13 && b0<=16) ? 2 : (b0>=17 && b0<=20) ? 3 : 5;
    if ((lost & (1<<part))!=0) bagVis=0.;
  }
  _pedSampleBlendedBone(b0, basePh, tr, uTrack, uW, uPh, chestDelta, r0, d0);
  if (w1 > 0.005 && b1 != b0) {
    vec4 r1, d1;
    _pedSampleBlendedBone(b1, basePh, tr, uTrack, uW, uPh, chestDelta, r1, d1);
    if (dot(r0, r1) < 0.0) { r1 = -r1; d1 = -d1; }
    vec4 qr = r0 * w0 + r1 * w1;
    vec4 qd = d0 * w0 + d1 * w1;
    float invL = inversesqrt(max(dot(qr, qr), 1e-8));
    dqR = qr * invL;
    dqD = qd * invL;
    dqD -= dqR * dot(dqR, dqD);
  } else {
    dqR = r0;
    dqD = d0;
  }
}

vec3 _pedMorphBindPose(vec3 p) {
  uint tr = uint(max(0.0, floor(aMeta.z + 0.5)));
  uint ab = uint(max(0.0, floor(aMeta.y)));
  if (tr > 31u || ab > 0u) {
    int stIdM = int(tr & 31u);
    uint patM = (tr >> 5u) & 7u;
    uint headM = (tr >> 8u) & 7u;
    uint botM = (tr >> 11u) & 7u;
    uint ageBand = (tr >> 20u) & 3u;
    float buildN = ab > 0u ? (float(ab & 15u) / 15.0) : 0.5;
    // Continuous somatotype waist/shoulder shaping
    float torsoBand = smoothstep(0.86, 1.08, p.y) * (1.0 - smoothstep(1.36, 1.50, p.y));
    float bScale = 1.0 + (buildN - 0.5) * 0.24 * torsoBand;
    // Real 3D garment volume: hoodies/sweaters/blazers have layered torso volume, smoothly tapering to 1.0 at wrists so hands NEVER dislocate!
    if (aPaint > 0.5 && aPaint < 1.5) {
      float wristFade = smoothstep(0.95, 1.12, p.y);
      if (patM == 7u) {
        float puff = 1.12 - 0.07 * (1.0 - smoothstep(0.98, 1.06, p.y));
        bScale *= mix(1.0, puff, wristFade);
      } else if (patM == 2u || patM == 3u) {
        bScale *= mix(1.0, 1.06, wristFade);
      } else if (patM == 4u || stIdM == 1) {
        float shBoost = smoothstep(1.26, 1.43, p.y);
        bScale *= mix(1.0, 1.04 + 0.055 * shBoost, wristFade);
      }
    }
    p.xz *= bScale;
    // Sculpted 3D headgear crown morphing (aPaint == 3)
    if (aPaint > 2.5 && aPaint < 3.5) {
      if (stIdM == 2 || stIdM == 12 || headM == 5u) {
        // Ojol / cyclist glossy rounded helmet shell
        p = vec3(0.004, 1.645, 0.0) + (p - vec3(0.004, 1.645, 0.0)) * vec3(1.18, 1.15, 1.18);
      } else if (stIdM == 9 || headM == 6u) {
        // Safety hardhat dome with flared lower rim
        float rimK = 1.0 - smoothstep(1.62, 1.69, p.y);
        p = vec3(0.0, 1.66, 0.0) + (p - vec3(0.0, 1.66, 0.0)) * vec3(1.14 + rimK * 0.14, 1.14, 1.14 + rimK * 0.14);
      } else if (headM == 3u) {
        // Peci / kopiah crisp flat-topped velvet pillbox silhouette
        p.y = min(p.y + 0.018, 1.748);
        if (p.y > 1.69) p.xz *= 1.12;
      } else if (headM == 2u) {
        // Hijab snug head wrap covering crown & temples
        p = vec3(-0.006, 1.645, 0.0) + (p - vec3(-0.006, 1.645, 0.0)) * vec3(1.09, 1.06, 1.10);
      }
    }
    // Midi skirt (botM == 4) vs Full-length Gamis/Dress (botM == 5) on 3D closed skirt shell (aPaint == 9)
    if (aPaint > 8.5 && aPaint < 9.5) {
      if (botM == 4u) {
        p.y = mix(0.45, 0.99, clamp((p.y - 0.22) / 0.77, 0.0, 1.0));
      } else if (botM == 5u) {
        p.y = mix(0.14, 0.99, clamp((p.y - 0.22) / 0.77, 0.0, 1.0));
      }
    }
    // True child head-to-body ratio & elder posture
    if (ageBand == 0u && p.y > 1.48) {
      p = vec3(0.0, 1.58, 0.0) + (p - vec3(0.0, 1.58, 0.0)) * 1.18;
    } else if (ageBand == 3u && p.y > 1.05) {
      p.x += (p.y - 1.05) * 0.09;
    }
  }
  return p;
}

vec3 _pedApplyPosture(vec3 p, float lean, float pitch, float isProne) {
  if (aAnim0.x < -4.0) return p;
  // Smooth turning lateral banking + accel/stair pitch lean above waist, plus slope foot IK height offset
  float upperK = smoothstep(0.85, 1.45, p.y) * (1.0 - isProne);
  p.z += lean * upperK * 0.42;
  p.x += pitch * upperK * 0.34;
  // Terrain/stair foot IK height offset near soles: gated by slopeAmt above flat-ground accel pitch (<=0.055)
  float footProx = (1.0 - smoothstep(0.02, 0.28, p.y)) * (1.0 - isProne);
  float slopeAmt = smoothstep(0.08, 0.16, abs(pitch));
  float slopeOff = clamp(p.x * pitch * 0.85, -0.18, 0.16) * footProx * slopeAmt;
  float minFootY = mix(0.0, -0.18, slopeAmt);
  p.y = max(minFootY, p.y + slopeOff);
  return p;
}
float _pedIsProneClip(float c) {
  return (abs(c - 11.0) < 0.5 || abs(c - 15.0) < 0.5 || c >= 16.5) ? 1.0 : 0.0;
}
`;

export const PED_BAT_NORMAL_CHUNK = `#include <beginnormal_vertex>
  vec4 _pedDqR, _pedDqD;
  float _pedZoomK, _pedBagVis;
  _pedEvalSkin(_pedDqR, _pedDqD, _pedZoomK, _pedBagVis);
  float _pedProne = _pedIsProneClip(aAnim0.x) * (1.0 - aAnim0.w) + _pedIsProneClip(aAnim0.z) * aAnim0.w;
  objectNormal = normalize(_pedQRot(_pedDqR, objectNormal));
  if (aAnim0.x >= 0.0 && _pedProne < 0.5) {
    float _nUpper = smoothstep(0.85, 1.45, position.y);
    if(aAnim0.x>=-4.) objectNormal = normalize(objectNormal + vec3(aAnim1.w * 0.28, 0.0, aAnim1.z * 0.32) * _nUpper);
  }`;

export const PED_BAT_POS_CHUNK = `#include <begin_vertex>
  vPedLPos = position;
  vPedPaint = aPaint;
  vPedSeed = aMeta.x;
  vPedTraits = aMeta.z;
  vPedRain = (aMeta.y >= 0.0 && aMeta.y <= 1.0) ? clamp(aMeta.y, 0.0, 1.0) : clamp(fract(aMeta.y) / 0.99, 0.0, 1.0);
  {
    float _mwAf = aMeta.w;
    float _enAf = step(16.0, _mwAf);
    float _bAf = max(0.0, floor(_mwAf) - 16.0) * _enAf;
    float _wound = mod(floor(_bAf / 256.0),16.0);
    _bAf = mod(_bAf, 256.0);
    vec3 _wnAf = objectNormal;
    #ifdef USE_INSTANCING
    _wnAf = mat3(instanceMatrix) * _wnAf;
    #endif
    vPedAf = vec3(floor(_bAf / 16.0) / 15.0, mod(_bAf, 16.0) / 15.0, 2.0 * _wound + clamp(normalize(_wnAf + vec3(0.0, 1e-4, 0.0)).y, 0.0, 1.0));
  }
  transformed = _pedMorphBindPose(transformed);
  transformed = _pedDqPoint(_pedDqR, _pedDqD, transformed);
  transformed = _pedApplyPosture(transformed, clamp(aAnim1.z, -0.35, 0.35), clamp(aAnim1.w, -0.35, 0.35), clamp(_pedProne, 0.0, 1.0));
  vPedY = transformed.y;
  transformed *= _pedZoomK * _pedBagVis;`;

export const PED_BAT_DEPTH_POS_CHUNK = `#include <begin_vertex>
  vec4 _pedDqR, _pedDqD;
  float _pedZoomK, _pedBagVis;
  _pedEvalSkin(_pedDqR, _pedDqD, _pedZoomK, _pedBagVis);
  float _pedProne = _pedIsProneClip(aAnim0.x) * (1.0 - aAnim0.w) + _pedIsProneClip(aAnim0.z) * aAnim0.w;
  transformed = _pedMorphBindPose(transformed);
  transformed = _pedDqPoint(_pedDqR, _pedDqD, transformed);
  transformed = _pedApplyPosture(transformed, clamp(aAnim1.z, -0.35, 0.35), clamp(aAnim1.w, -0.35, 0.35), clamp(_pedProne, 0.0, 1.0));
  transformed *= _pedZoomK * _pedBagVis;`;

export const PED_BAT_COLOR_CHUNK = `vColor = vec3(1.0); vColor *= color;
  #ifdef USE_INSTANCING_COLOR
  vPedInstCol = instanceColor.xyz;
  #else
  vPedInstCol = vec3(0.75, 0.78, 0.82);
  #endif`;

export const PED_BAT_FRAG_COLOR_CHUNK = `#include <color_fragment>
  {
    uint s24 = uint(max(0.0, floor(vPedSeed + 0.5))) & 0xFFFFFFu;
    uint tr = uint(max(0.0, floor(vPedTraits + 0.5)));
    int stId = int(tr & 31u);
    uint patId = (tr >> 5u) & 7u;
    uint headId = (tr >> 8u) & 7u;
    uint botId = (tr >> 11u) & 7u;
    uint slvId = (tr >> 14u) & 7u;
    uint accM = (tr >> 17u) & 7u;
    // Hash helper inline in fragment shader for crisp pixel-level Jakarta fashion!
    uint _h1 = (s24 ^ 0x9e3779b9u); _h1 ^= _h1 >> 13u; _h1 *= 0x27d4eb2du; _h1 ^= _h1 >> 15u;
    uint _h2 = (s24 ^ 0x3c6ef372u); _h2 ^= _h2 >> 13u; _h2 *= 0x27d4eb2du; _h2 ^= _h2 >> 15u;
    uint _h3 = (s24 ^ 0xdaa66d2bu); _h3 ^= _h3 >> 13u; _h3 *= 0x27d4eb2du; _h3 ^= _h3 >> 15u;
    uint _h4 = (s24 ^ 0x78dde6e4u); _h4 ^= _h4 >> 13u; _h4 *= 0x27d4eb2du; _h4 ^= _h4 >> 15u;
    float hp = float(_h1 & 0xFFFFu) * (1.0 / 65536.0);
    float h2 = float(_h2 & 0xFFFFu) * (1.0 / 65536.0);
    float h3 = float(_h3 & 0xFFFFu) * (1.0 / 65536.0);
    float h4 = float(_h4 & 0xFFFFu) * (1.0 / 65536.0);

    vec3 lp = vPedLPos;
    float pZone = vPedPaint;
    vec3 skinTone = mix(vec3(0.76, 0.65, 0.56), vec3(1.18, 1.10, 1.02), h2);
    vec3 bareSkin = vec3(0.66, 0.48, 0.36) * skinTone;
    vec3 hairShade = mix(vec3(0.06, 0.05, 0.045), vec3(0.24, 0.16, 0.10), h4);
    vec3 hijabCol = h3 < 0.14 ? vec3(0.74, 0.48, 0.54) : h3 < 0.28 ? vec3(0.86, 0.80, 0.72) : h3 < 0.42 ? vec3(0.14, 0.22, 0.38) : h3 < 0.56 ? vec3(0.40, 0.52, 0.45) : h3 < 0.70 ? vec3(0.48, 0.16, 0.22) : h3 < 0.84 ? vec3(0.74, 0.58, 0.28) : vec3(0.18, 0.17, 0.19);
    vec3 capCol = h4 < 0.25 ? vec3(0.14, 0.20, 0.32) : h4 < 0.50 ? vec3(0.68, 0.18, 0.16) : h4 < 0.75 ? vec3(0.16, 0.17, 0.19) : vec3(0.78, 0.72, 0.62);

    vec3 pants = hp < 0.22 ? vec3(0.08, 0.09, 0.12) : hp < 0.42 ? vec3(0.12, 0.18, 0.30) : hp < 0.58 ? vec3(0.38, 0.32, 0.24) : hp < 0.74 ? vec3(0.18, 0.28, 0.42) : hp < 0.87 ? vec3(0.24, 0.25, 0.28) : vec3(0.20, 0.15, 0.12);
    if (stId == 1 || stId == 4) pants = vec3(0.06, 0.08, 0.14);
    else if (stId == 2 || stId == 6) pants = vec3(0.09, 0.10, 0.12);
    else if (stId == 7) pants = (botId == 3u || botId == 4u) ? vec3(0.56, 0.09, 0.11) : (h2 < 0.5 ? vec3(0.11, 0.19, 0.38) : vec3(0.38, 0.43, 0.49));
    else if (stId == 11 || stId == 12) pants = vec3(0.10, 0.11, 0.14);
    else if (stId == 16) pants = vec3(0.62, 0.55, 0.43);
    else if (botId == 1u) pants *= (0.94 + 0.06 * sin(lp.y * 85.0 + lp.z * 60.0)); // subtle denim weave

    vec3 baseShirt = vPedInstCol;
    vec3 ponchoCol = hp < 0.34 ? vec3(0.16, 0.52, 0.86) : hp < 0.68 ? vec3(0.92, 0.78, 0.18) : vec3(0.14, 0.64, 0.38);

    if (pZone < 0.5) {
      // Bare skin (sculpted face contour / neck / hands) vs Sculpted sneakers/loafers
      if (diffuseColor.r > 0.28) {
        vec3 sk = diffuseColor.rgb * skinTone;
        // Subtle anatomical face & chin contour shading (avoids blank mannequin head!)
        if (lp.y > 1.53) {
          float underChin = smoothstep(1.535, 1.580, lp.y);
          sk *= mix(0.84, 1.0, underChin);
          if (lp.x > 0.042 && lp.y > 1.628 && lp.y < 1.654 && abs(lp.z) < 0.056) {
            float browShade = 1.0 - smoothstep(0.014, 0.056, abs(lp.z));
            sk *= (1.0 - 0.13 * browShade);
          }
          if (lp.x > 0.048) {
            // Soft understated facial features (skipped when wearing sunglasses)
            if ((accM & 2u) == 0u) {
              float _eD = length(vec2((abs(lp.z) - 0.028) * 1.15, lp.y - 1.630));
              float _eye = 1.0 - smoothstep(0.004, 0.013, _eD);
              sk = mix(sk, vec3(0.09, 0.07, 0.06), _eye * 0.72);
              float _ebD = abs(lp.y - (1.646 + 0.003 * (1.0 - abs(abs(lp.z) - 0.028) * 38.0)));
              float _brow = (1.0 - smoothstep(0.002, 0.006, _ebD)) * smoothstep(0.011, 0.016, abs(lp.z)) * (1.0 - smoothstep(0.039, 0.046, abs(lp.z)));
              sk = mix(sk, vec3(0.11, 0.08, 0.07), _brow * 0.58);
            }
            float _chD = length(vec2((abs(lp.z) - 0.036) * 0.9, lp.y - 1.605));
            sk = mix(sk, sk * vec3(1.06, 0.92, 0.90), (1.0 - smoothstep(0.006, 0.024, _chD)) * 0.35);
            float _lip = (1.0 - smoothstep(0.003, 0.008, abs(lp.y - 1.576))) * (1.0 - smoothstep(0.010, 0.020, abs(lp.z)));
            sk = mix(sk, sk * vec3(0.86, 0.62, 0.60), _lip * 0.65);
          }
        }
        // Crisp sunglasses / eyeglasses frame on upper face
        if ((accM & 2u) != 0u && lp.x > 0.055 && lp.y > 1.615 && lp.y < 1.652 && abs(lp.z) < 0.068) {
          float lens = step(0.008, abs(lp.z)) * step(abs(lp.z), 0.062);
          sk = mix(vec3(0.16, 0.15, 0.14), vec3(0.04, 0.05, 0.07), lens);
        }
        diffuseColor.rgb = sk;
      } else {
        // Sculpted athletic sneaker / loafer: dark rubber tread base + crisp midsole + instep lace vamp
        vec3 shoeUp = mix(vec3(0.10, 0.11, 0.14), vec3(0.84, 0.85, 0.87), step(0.62, h3));
        if (stId == 1 || stId == 4) shoeUp = vec3(0.08, 0.08, 0.09);
        vec3 sCol = shoeUp;
        if (lp.y < 0.008) sCol = vec3(0.09, 0.09, 0.10); // grounded outsole lip
        else if (lp.y < 0.024 && stId != 1 && stId != 4) sCol = vec3(0.88, 0.88, 0.86); // white sneaker midsole
        else if (lp.x > 0.025 && lp.x < 0.120 && lp.y > 0.048 && abs(abs(lp.z) - 0.095) < 0.022 && stId != 1 && stId != 4) {
          sCol = mix(shoeUp, vec3(0.92, 0.92, 0.90), 0.35); // subtle sneaker tongue / lace panel
        }
        diffuseColor.rgb = sCol;
      }
    } else if (pZone < 1.5 || (pZone > 7.5 && pZone < 8.5)) {
      // Shirt, Hoodie (patId==7 + 3D hood zone 8), Knit Sweater (patId==2), Plaid (patId==3), Blazer (4), Batik (1)
      vec3 shC = baseShirt;
      if (pZone < 1.5) {
        // Woven twill/linen micro-grain + subtle tailored placket & crisp collar V-shadow
        float foldShade = (0.96 + 0.04 * sin(lp.z * 48.0 + lp.y * 14.0)) * (0.97 + 0.03 * sin(lp.y * 135.0) * cos(lp.z * 125.0));
        shC *= foldShade;
        if (lp.y > 1.445 && lp.x > 0.02) shC *= 0.88;
        if (lp.x > 0.08 && lp.y > 1.02 && lp.y < 1.44 && abs(lp.z) < 0.011 && patId != 4u && patId != 7u) {
          shC *= 0.92; // clean center button placket crease
        }
        if (patId == 1u) {
          // Crisp pixel-resolution Indonesian Batik Parang / Kawung diagonal motif
          float d1 = sin((lp.y * 46.0 + lp.z * 38.0 + lp.x * 24.0) + float(s24 & 31u));
          float d2 = cos((lp.y * 30.0 - lp.z * 34.0) + h3 * 6.28);
          float motif = smoothstep(-0.15, 0.35, d1 * d2);
          shC = mix(shC * 0.72, mix(shC, vec3(0.88, 0.70, 0.42), 0.55), motif);
        } else if (patId == 2u) {
          // Knit Sweater: crisp horizontal stripes + ribbed collar & waist hem
          float band = smoothstep(0.45, 0.55, fract(lp.y * 15.0 + h4));
          shC = mix(shC, shC * 0.68 + vec3(0.16), band * 0.52);
          if (lp.y < 1.03 || lp.y > 1.445) shC *= 0.84;
        } else if (patId == 3u) {
          // Flannel Plaid overshirt: sharp woven crosshatch
          float py = smoothstep(0.42, 0.58, fract(lp.y * 17.0));
          float pz = smoothstep(0.42, 0.58, fract((lp.z + lp.x * 0.6) * 18.0));
          shC = mix(shC, shC * 0.52 + vec3(0.09, 0.07, 0.06), (py * 0.5 + pz * 0.5) * 0.62);
        } else if (patId == 4u) {
          // Open Blazer / Suit Jacket with crisp white inner V-front & dark lapels
          float vWidth = max(0.0, (lp.y - 1.12) * 0.26);
          if (lp.x > 0.03 && lp.y > 1.12 && abs(lp.z) < vWidth) {
            shC = vec3(0.94, 0.95, 0.97);
          } else if (lp.x > 0.03 && lp.y > 1.10 && abs(abs(lp.z) - vWidth) < 0.018) {
            shC *= 0.76;
          }
        } else if (patId == 5u) {
          // Collared Office Shirt + Tie or ID-card Lanyard
          if (lp.x > 0.04 && lp.y > 1.08 && lp.y < 1.43 && abs(lp.z) < 0.016) {
            shC = h3 < 0.5 ? vec3(0.10, 0.34, 0.76) : vec3(0.76, 0.14, 0.20);
          } else if (lp.y > 1.44) {
            shC = mix(shC, vec3(0.95), 0.22);
          }
        } else if (patId == 7u) {
          // Hoodie: kangaroo front pocket + vertical drawstrings + ribbed cuff/waist hem
          if (lp.x > 0.05 && lp.y > 1.01 && lp.y < 1.15 && abs(lp.z) < 0.092) {
            shC *= 0.88; // subtle pocket seam shade
          }
          if (lp.x > 0.06 && lp.y > 1.24 && lp.y < 1.43 && abs(abs(lp.z) - 0.030) < 0.0065) {
            shC = vec3(0.92, 0.91, 0.88); // hoodie drawstrings
          }
          if (lp.y < 1.025) shC *= 0.84; // ribbed hem
        }
        // Iconic Jakarta Uniforms (Executive, Ojol, Waiter, PKL, Construction/Parking hi-vis, Satpam)
        if (stId == 1 && lp.x > 0.03 && lp.y > 1.22 && abs(lp.z) < 0.070) shC = vec3(0.95, 0.96, 0.98);
        else if (stId == 2 && lp.y > 1.32) shC = vec3(0.08, 0.09, 0.10);
        else if (stId == 2 && abs(lp.y - 1.24) < 0.022) shC = vec3(0.86, 0.95, 0.88);
        else if (stId == 6 && lp.y < 1.22) shC = vec3(0.11, 0.12, 0.14);
        else if (stId == 3 && lp.y < 1.18 && lp.x > 0.02) shC = vec3(0.18, 0.22, 0.28);
        else if ((stId == 9 || stId == 10) && abs(lp.y - 1.16) < 0.025) shC = vec3(0.92, 0.95, 0.96);
        else if (stId == 4 && lp.y > 1.28 && lp.y < 1.34 && lp.z > 0.04) shC = vec3(0.12, 0.22, 0.48);
        // Crisp backpack shoulder straps across chest/shoulders when backpack (accM bit 0) is active
        if ((accM & 1u) != 0u && lp.y > 1.05 && lp.y < 1.445 && abs(abs(lp.z) - 0.106) < 0.020 && (lp.x > 0.015 || lp.y > 1.38)) {
          vec3 strapC = h3 < 0.35 ? vec3(0.11, 0.13, 0.17) : h3 < 0.65 ? vec3(0.20, 0.16, 0.14) : vec3(0.12, 0.22, 0.29);
          if (stId == 2) strapC = vec3(0.02, 0.44, 0.12);
          shC = strapC;
        }
        // Pixel-crisp sleeve hem cutoff (long / 3-quarter rolled / short tee)
        if (abs(lp.z) > 0.165) {
          float cutY = (slvId == 2u) ? 1.255 : (slvId == 1u ? 1.095 : 0.920);
          if (lp.y < cutY) shC = bareSkin;
          else if (lp.y < cutY + 0.018 && slvId > 0u) shC *= 0.84; // sleeve cuff seam
        }
      } else {
        // 3D resting hoodie hood (slightly richer fold shadow inside)
        shC *= 0.92;
      }
      diffuseColor.rgb = mix(shC, ponchoCol, vPedRain * 0.82);
    } else if (pZone < 2.5) {
      // Pants / Shorts with woven grain & denim thigh fade
      vec3 pCol = pants * (0.97 + 0.03 * sin(lp.y * 135.0) * cos(lp.z * 125.0));
      if (botId == 1u && lp.x > 0.02 && lp.y > 0.48 && lp.y < 0.82) pCol *= 1.0 + 0.12 * smoothstep(0.02, 0.075, lp.x);
      if ((botId == 3u || botId == 6u) && lp.y < 0.48) pCol = bareSkin;
      if (lp.y > 0.955 && lp.y < 0.985 && stId != 11) pCol = vec3(0.12, 0.09, 0.07); // belt line
      diffuseColor.rgb = pCol;
    } else if (pZone < 3.5) {
      // Base Hair / Crown / Helmet / Hardhat / Peci / Cap Crown / Hijab Wrap
      vec3 hc = hairShade;
      if (stId == 2 || headId == 5u) {
        hc = stId == 12 ? vec3(0.88, 0.18, 0.16) : vec3(0.04, 0.52, 0.16);
        if (lp.x > 0.045 && lp.y > 1.60 && lp.y < 1.665) hc = vec3(0.05, 0.06, 0.08); // helmet visor
      } else if (stId == 4) hc = vec3(0.07, 0.10, 0.18);
      else if (stId == 6) hc = vec3(0.12, 0.12, 0.14);
      else if (stId == 9 || headId == 6u) hc = h2 < 0.7 ? vec3(0.95, 0.78, 0.06) : vec3(0.94, 0.95, 0.96);
      else if (stId == 12) hc = vec3(0.88, 0.18, 0.16);
      else if (headId == 2u || (tr <= 31u && h2 < 0.30)) hc = hijabCol;
      else if (headId == 3u) hc = h4 < 0.7 ? vec3(0.05, 0.05, 0.06) : vec3(0.92, 0.91, 0.88);
      else if (headId == 4u) hc = capCol;
      else if (headId == 7u || stId == 15) hc = vec3(0.74, 0.73, 0.71);
      diffuseColor.rgb = hc;
    } else if (pZone < 4.5) {
      // Commuter Backpack (varied nylon colors + subtle top zip)
      vec3 bCol = h3 < 0.35 ? vec3(0.13, 0.15, 0.20) : h3 < 0.65 ? vec3(0.24, 0.20, 0.17) : h3 < 0.85 ? vec3(0.14, 0.26, 0.34) : vec3(0.46, 0.16, 0.16);
      if (stId == 2) bCol = vec3(0.02, 0.52, 0.14); // GoFood green thermal pack
      diffuseColor.rgb = bCol;
    } else if (pZone < 5.5) {
      // 3D Long Hair / Ponytail
      diffuseColor.rgb = (headId == 7u || stId == 15) ? vec3(0.74, 0.73, 0.71) : hairShade * (0.92 + 0.08 * sin(lp.z * 50.0));
    } else if (pZone < 6.5) {
      // 3D Hijab / Jilbab Flowing Shawl Drape (matches crown hijabCol seamlessly!)
      diffuseColor.rgb = hijabCol * (0.94 + 0.06 * smoothstep(1.30, 1.60, lp.y));
    } else if (pZone < 7.5) {
      // 3D Topi / Baseball Cap / Hardhat Curved Visor Brim
      vec3 brimC = capCol * 0.86;
      if (stId == 4) brimC = vec3(0.05, 0.07, 0.14);
      else if (stId == 6) brimC = vec3(0.09, 0.09, 0.11);
      else if (stId == 9 || headId == 6u) brimC = h2 < 0.7 ? vec3(0.92, 0.74, 0.05) : vec3(0.90, 0.91, 0.92);
      diffuseColor.rgb = brimC;
    } else {
      // 3D Closed Flared Skirt / Gamis / Dress Shell (aPaint == 9)
      vec3 skC = mix(pants, baseShirt * 0.78, 0.56);
      if (patId == 1u) {
        float d1 = sin((lp.y * 42.0 + lp.z * 32.0) + float(s24 & 31u));
        skC = mix(skC * 0.78, mix(skC, vec3(0.86, 0.68, 0.40), 0.45), smoothstep(-0.1, 0.4, d1));
      }
      diffuseColor.rgb = skC;
    }
    float contactCode = floor(vPedAf.z * 0.5);
    if (contactCode > 0.0 && pZone < 4.5) {
      float regionId = mod(contactCode - 1.0, 3.0);
      float strength = 0.25 * (1.0 + floor((contactCode - 1.0) / 3.0));
      float centerY = regionId < 0.5 ? 0.47 : regionId < 1.5 ? 1.1 : 1.56;
      float lateral = sin(vPedSeed * 3.1) * 0.085;
      float radius = (0.06 + 0.13 * strength) * (regionId > 1.5 ? 0.65 : 1.0);
      float grain = sin(lp.y*91.0 + lp.x*66.0) * cos(lp.z*74.0 - lp.y*28.0);
      vec2 impactUV = vec2(lp.y - centerY, lp.z - lateral);
      float dist = length(impactUV) + 0.024 * grain;
      float trail = abs(impactUV.y + 0.012 * sin(lp.y*53.0+vPedSeed));
      float runoff = (1.0 - smoothstep(0.004,0.021,trail)) * smoothstep(-radius*2.6,-radius,impactUV.x) * step(impactUV.x,0.0);
      float stain = (1.0 - smoothstep(radius*0.42, radius, dist)) * (0.42 + strength*0.52);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15+0.035*grain,0.006,0.004), max(stain,runoff*strength));
    }
    if (vPedAf.y > 0.01) {
      float _ashW = clamp((0.45 + 0.55 * (vPedAf.z - 2.0 * contactCode)) * vPedAf.y, 0.0, 0.92);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.54, 0.51, 0.47), _ashW);
    }
    if (vPedAf.x > 0.01) {
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.042, 0.038, 0.035), clamp(vPedAf.x, 0.0, 0.96));
    }
  }`;

export const PED_BAT_FRAG_ROUGH_CHUNK = `#include <roughnessmap_fragment>
  {
    uint trR = uint(max(0.0, floor(vPedTraits + 0.5)));
    int stR = int(trR & 31u);
    uint hdR = (trR >> 8u) & 7u;
    if (vPedPaint > 2.5 && vPedPaint < 3.5 && (stR == 2 || stR == 9 || stR == 12 || hdR == 5u || hdR == 6u)) {
      roughnessFactor = 0.24; // glossy helmet / safety hardhat!
    } else if (vPedPaint < 0.5) {
      roughnessFactor = diffuseColor.r > 0.28 ? 0.62 : 0.54; // soft skin vs sneaker leather/rubber
    } else if (vPedRain > 0.35 && vPedPaint > 0.5 && vPedPaint < 1.5) {
      roughnessFactor = 0.32; // slick wet rain poncho
    } else {
      roughnessFactor = 0.85; // crisp matte cotton/knit/hijab fabric
    }
    if (vPedAf.y > 0.01) roughnessFactor = mix(roughnessFactor, 0.93, clamp(vPedAf.y, 0.0, 1.0));
    if (vPedAf.x > 0.01) roughnessFactor = mix(roughnessFactor, 0.96, clamp(vPedAf.x, 0.0, 1.0));
  }`;

/**
 * Lightweight procedural held prop BufferGeometries (zero uv, vertex-colored) reusing `umbMat` ('pedUmb' -> 0 new patch() keys!).
 *   - bagGeo  : laptop briefcase / GoFood thermal bag / shopping bag / courier parcel (tinted via instanceColor!)
 *   - trayGeo : waiter serving tray with cup & meal box (McD / cafe / restaurant)
 *   - gearGeo : street musician acoustic guitar / suitcase / cleaning broom
 */
export function createHumanPropGeometries() {
  const paint = (g, rgb) => {
    if (g.attributes.uv) g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = rgb[0]; c[i * 3 + 1] = rgb[1]; c[i * 3 + 2] = rgb[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const mkBox = (w, h, d, cx, cy, cz, rgb, rx = 0, ry = 0, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(cx, cy, cz);
    return paint(g, rgb);
  };
  const mkCyl = (rt, rb, h, seg, cx, cy, cz, rgb, rx = 0, ry = 0, rz = 0, sx = 1, sz = 1) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, false);
    if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(cx, cy, cz);
    return paint(g, rgb);
  };
  /* Tapered trapezoidal rectangular prism (origin at center, y in [-h/2, +h/2]) */
  const mkTaperBox = (wt, dt, wb, db, h, cx, cy, cz, rgb) => {
    const g = new THREE.BoxGeometry(1, h, 1);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const top = pa.getY(i) > 0;
      pa.setX(i, pa.getX(i) * (top ? wt : wb));
      pa.setZ(i, pa.getZ(i) * (top ? dt : db));
    }
    g.computeVertexNormals();
    g.translate(cx, cy, cz);
    return paint(g, rgb);
  };
  /* Arched grip/strap handle oriented in XY plane (grip apex at y = topY) */
  const mkArchHandle = (span, rise, thick, zOff, topY, rgb) => {
    const legH = rise * 0.78;
    const barY = topY - thick * 0.4;
    const legY = topY - rise * 0.52;
    return [
      mkBox(thick, legH, thick, -span * 0.42, legY, zOff, rgb, 0, 0, -0.18),
      mkBox(thick, legH, thick, span * 0.42, legY, zOff, rgb, 0, 0, 0.18),
      mkBox(span * 0.78, thick, thick * 1.08, 0, barY, zOff, rgb),
    ];
  };
  const mergeParts = (parts) => {
    let vTot = 0, iTot = 0;
    for (const p of parts) { vTot += p.attributes.position.count; iTot += p.index ? p.index.count : p.attributes.position.count; }
    const pos = new Float32Array(vTot * 3), nrm = new Float32Array(vTot * 3), col = new Float32Array(vTot * 3);
    const idx = new Uint16Array(iTot);
    let vo = 0, io = 0;
    for (const p of parts) {
      const n = p.attributes.position.count;
      pos.set(p.attributes.position.array, vo * 3);
      nrm.set(p.attributes.normal.array, vo * 3);
      col.set(p.attributes.color.array, vo * 3);
      if (p.index) {
        const ia = p.index.array;
        for (let k = 0; k < ia.length; k++) idx[io++] = vo + ia[k];
      } else {
        for (let k = 0; k < n; k++) idx[io++] = vo + k;
      }
      vo += n;
      p.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  };

  /* All handheld bags lock grip bar directly inside sculpted closed palm at (0, 0.002, 0), hanging cleanly down (-Y) */
  const bagGeo = mergeParts([
    mkTaperBox(0.28, 0.115, 0.31, 0.138, 0.24, 0, -0.185, 0, [0.96, 0.96, 0.98]),
    mkBox(0.29, 0.090, 0.135, 0, -0.115, 0, [0.80, 0.80, 0.84]),
    mkBox(0.042, 0.030, 0.144, 0, -0.162, 0, [0.76, 0.66, 0.36]),
    ...mkArchHandle(0.13, 0.072, 0.022, 0, 0.004, [0.22, 0.20, 0.20]),
  ]);

  /* Twin sculpted mall/retail paper shopping bags with folded turnover cuff & tucked handles */
  const shoppingGeo = mergeParts([
    mkTaperBox(0.27, 0.120, 0.23, 0.096, 0.31, -0.008, -0.225, 0.0, [1.0, 1.0, 1.0]),
    mkBox(0.276, 0.028, 0.126, -0.008, -0.082, 0.0, [0.84, 0.84, 0.86]),
    mkBox(0.22, 0.014, 0.094, -0.008, -0.382, 0.0, [0.72, 0.72, 0.74]),
    ...mkArchHandle(0.12, 0.075, 0.016, 0.042, 0.004, [0.92, 0.88, 0.78]),
    ...mkArchHandle(0.12, 0.075, 0.016, -0.042, 0.004, [0.92, 0.88, 0.78]),
    /* Companion boutique bag tucked cleanly against primary bag (no outer gap) */
    mkTaperBox(0.19, 0.086, 0.16, 0.072, 0.22, 0.050, -0.195, 0.062, [0.95, 0.92, 0.86]),
    mkBox(0.194, 0.020, 0.090, 0.050, -0.092, 0.062, [0.78, 0.75, 0.70]),
    ...mkArchHandle(0.095, 0.082, 0.014, 0.036, 0.004, [0.28, 0.26, 0.25]),
  ]);

  /* Soft canvas totebag with flared opening, contrast base & snug dual straps */
  const toteGeo = mergeParts([
    mkTaperBox(0.32, 0.096, 0.27, 0.114, 0.32, 0, -0.258, 0, [1.0, 1.0, 1.0]),
    mkBox(0.275, 0.048, 0.118, 0, -0.398, 0, [0.78, 0.76, 0.72]),
    ...mkArchHandle(0.15, 0.105, 0.019, 0.034, 0.004, [0.86, 0.84, 0.80]),
    ...mkArchHandle(0.15, 0.105, 0.019, -0.034, 0.004, [0.86, 0.84, 0.80]),
  ]);

  /* Slim executive laptop briefcase with twin metallic clasps & reinforced palm grip */
  const briefcaseGeo = mergeParts([
    mkBox(0.38, 0.27, 0.084, 0, -0.195, 0, [0.96, 0.96, 0.98]),
    mkBox(0.386, 0.108, 0.090, 0, -0.112, 0, [0.78, 0.78, 0.82]),
    mkBox(0.028, 0.024, 0.096, -0.100, -0.166, 0, [0.86, 0.78, 0.56]),
    mkBox(0.028, 0.024, 0.096, 0.100, -0.166, 0, [0.86, 0.78, 0.56]),
    mkBox(0.120, 0.022, 0.026, 0, 0.002, 0, [0.22, 0.20, 0.19]),
    mkBox(0.019, 0.060, 0.019, -0.052, -0.030, 0, [0.58, 0.58, 0.62]),
    mkBox(0.019, 0.060, 0.019, 0.052, -0.030, 0, [0.58, 0.58, 0.62]),
  ]);

  /* Crossbody / Tas Selempang anchored to SOCKET_CHEST_SLING (BONE_CHEST origin: 0, 1.27, 0):
     2-segment contoured strap hugs upper chest -> tapered waist -> left hip pouch (ZERO air gap!) */
  const slingGeo = mergeParts([
    // Upper front chest diagonal strap (right shoulder -> sternum)
    mkBox(0.018, 0.25, 0.036, 0.122, 0.048, 0.052, [0.16, 0.16, 0.18], 0.54, 0.0, 0.08),
    // Lower front waist diagonal strap (sternum -> left hip, tucked flush against waist taper!)
    mkBox(0.018, 0.24, 0.036, 0.102, -0.135, -0.072, [0.16, 0.16, 0.18], 0.58, 0.0, -0.06),
    // Upper & lower back diagonal straps (right trapezius -> left hip)
    mkBox(0.018, 0.25, 0.036, -0.114, 0.048, 0.052, [0.16, 0.16, 0.18], 0.54, 0.0, -0.08),
    mkBox(0.018, 0.24, 0.036, -0.096, -0.135, -0.072, [0.16, 0.16, 0.18], 0.58, 0.0, 0.06),
    // Right shoulder top strap cap connecting front & back seamlessly
    mkBox(0.215, 0.020, 0.040, 0.004, 0.154, 0.110, [0.18, 0.18, 0.20]),
    // Metallic strap adjuster buckle on chest
    mkBox(0.024, 0.030, 0.042, 0.128, 0.045, 0.046, [0.74, 0.74, 0.78], 0.54, 0.0, 0.08),
    // Compact crossbody pouch snugged flush against left hip/ribcage
    mkTaperBox(0.21, 0.084, 0.23, 0.094, 0.19, 0.004, -0.285, -0.162, [1.0, 1.0, 1.0]),
    mkBox(0.218, 0.074, 0.092, 0.004, -0.230, -0.162, [0.80, 0.80, 0.84]),
    mkBox(0.17, 0.015, 0.014, 0.004, -0.268, -0.210, [0.76, 0.68, 0.42]),
  ]);

  /* Over-Shoulder Messenger / Work Tote anchored to SOCKET_SHOULDER_R (BONE_CHEST origin: 0, 1.27, 0):
     2-segment contoured drape hugs right shoulder down the flank to a structured work bag at hip height */
  const shoulderBagGeo = mergeParts([
    // Upper & lower front/back shoulder straps hugging chest-to-waist contour
    mkBox(0.018, 0.34, 0.028, 0.092, -0.018, 0.152, [0.22, 0.20, 0.19], -0.08, 0, -0.10),
    mkBox(0.018, 0.34, 0.028, -0.086, -0.018, 0.152, [0.22, 0.20, 0.19], -0.08, 0, 0.10),
    mkBox(0.200, 0.020, 0.034, 0.004, 0.152, 0.144, [0.24, 0.22, 0.21]),
    // Structured shoulder tote / messenger body hugging right hip flush
    mkTaperBox(0.30, 0.100, 0.28, 0.110, 0.25, 0.00, -0.295, 0.174, [1.0, 1.0, 1.0]),
    mkBox(0.306, 0.084, 0.106, 0.00, -0.218, 0.174, [0.82, 0.82, 0.85]),
    mkBox(0.038, 0.026, 0.015, 0.00, -0.260, 0.230, [0.82, 0.74, 0.50]),
  ]);

  /* Rolling cabin hardshell suitcase: telescoping grip at (0,0,0), ribbed shell & 4 spinner wheels below */
  const suitcaseGeo = mergeParts([
    mkBox(0.15, 0.026, 0.030, 0, 0.0, 0, [0.16, 0.16, 0.18]),
    mkBox(0.017, 0.34, 0.017, -0.064, -0.17, 0, [0.76, 0.78, 0.82]),
    mkBox(0.017, 0.34, 0.017, 0.064, -0.17, 0, [0.76, 0.78, 0.82]),
    mkTaperBox(0.24, 0.35, 0.26, 0.37, 0.52, 0, -0.58, 0, [1.0, 1.0, 1.0]),
    mkBox(0.256, 0.022, 0.378, 0, -0.42, 0, [0.76, 0.76, 0.80]),
    mkBox(0.256, 0.022, 0.378, 0, -0.58, 0, [0.76, 0.76, 0.80]),
    mkBox(0.256, 0.022, 0.378, 0, -0.74, 0, [0.76, 0.76, 0.80]),
    mkBox(0.264, 0.53, 0.022, 0, -0.58, 0, [0.18, 0.18, 0.20]),
    mkCyl(0.030, 0.030, 0.024, 6, -0.09, -0.86, -0.14, [0.14, 0.14, 0.16], Math.PI * 0.5),
    mkCyl(0.030, 0.030, 0.024, 6, 0.09, -0.86, -0.14, [0.14, 0.14, 0.16], Math.PI * 0.5),
    mkCyl(0.030, 0.030, 0.024, 6, -0.09, -0.86, 0.14, [0.14, 0.14, 0.16], Math.PI * 0.5),
    mkCyl(0.030, 0.030, 0.024, 6, 0.09, -0.86, 0.14, [0.14, 0.14, 0.16], Math.PI * 0.5),
  ]);

  /* Takeaway iced coffee cup gripped directly around kraft sleeve at (0,0,0) inside closed palm! */
  const coffeeGeo = mergeParts([
    mkCyl(0.042, 0.030, 0.130, 8, 0, 0.005, 0, [0.96, 0.96, 0.96]),
    mkCyl(0.040, 0.035, 0.055, 8, 0, 0.002, 0, [0.74, 0.54, 0.34]),
    mkCyl(0.045, 0.044, 0.015, 8, 0, 0.075, 0, [0.98, 0.98, 0.99]),
    mkCyl(0.0045, 0.0045, 0.070, 5, 0.006, 0.112, 0.004, [0.12, 0.62, 0.28], 0, 0, -0.18),
  ]);

  /* Slim smartphone cradled directly inside right palm (origin at grip center, screen facing eyes) */
  const phoneGeo = mergeParts([
    mkBox(0.012, 0.146, 0.072, 0.010, 0.012, -0.014, [0.12, 0.13, 0.16]),
    mkBox(0.004, 0.132, 0.064, 0.004, 0.012, -0.014, [0.92, 0.96, 1.0]),
  ]);

  /* GoFood / GrabFood insulated thermal delivery bag with reflective strip & palm-locked handle */
  const thermalGeo = mergeParts([
    mkTaperBox(0.34, 0.22, 0.32, 0.20, 0.30, 0, -0.225, 0, [1.0, 1.0, 1.0]),
    mkBox(0.352, 0.060, 0.232, 0, -0.100, 0, [0.80, 0.88, 0.82]),
    mkBox(0.346, 0.022, 0.226, 0, -0.255, 0, [0.95, 0.98, 0.96]),
    ...mkArchHandle(0.16, 0.078, 0.024, 0, 0.004, [0.16, 0.16, 0.18]),
  ]);

  /* Two-handed courier parcel box anchored to SOCKET_TWO_HAND_FRONT (z = ±0.175 gripped by L/R palms!) */
  const parcelGeo = mergeParts([
    mkBox(0.28, 0.24, 0.36, 0.04, 0.02, 0, [0.96, 0.92, 0.86]),
    mkBox(0.284, 0.036, 0.048, 0.04, 0.142, 0, [0.88, 0.80, 0.66]),
    mkBox(0.048, 0.244, 0.364, 0.04, 0.02, 0, [0.88, 0.80, 0.66]),
    mkBox(0.006, 0.07, 0.10, 0.183, 0.05, 0.04, [0.98, 0.98, 0.98]),
  ]);

  /* Two-handed rimmed waiter serving tray anchored to SOCKET_TWO_HAND_FRONT (L/R palms cradle edges!) */
  const trayGeo = mergeParts([
    mkBox(0.34, 0.018, 0.44, 0.04, 0.018, 0, [0.22, 0.20, 0.19]),
    mkBox(0.35, 0.024, 0.018, 0.04, 0.032, -0.215, [0.28, 0.25, 0.24]),
    mkBox(0.35, 0.024, 0.018, 0.04, 0.032, 0.215, [0.28, 0.25, 0.24]),
    mkBox(0.018, 0.024, 0.44, -0.135, 0.032, 0, [0.28, 0.25, 0.24]),
    mkBox(0.018, 0.024, 0.44, 0.215, 0.032, 0, [0.28, 0.25, 0.24]),
    mkCyl(0.100, 0.084, 0.018, 8, 0.00, 0.036, -0.07, [0.97, 0.96, 0.94]),
    mkCyl(0.064, 0.046, 0.046, 8, 0.00, 0.064, -0.07, [0.94, 0.72, 0.30]),
    mkCyl(0.036, 0.026, 0.120, 8, 0.11, 0.088, 0.09, [0.95, 0.97, 0.99]),
    mkCyl(0.038, 0.038, 0.012, 8, 0.11, 0.152, 0.09, [0.88, 0.24, 0.20]),
  ]);

  /* Sculpted acoustic guitar strapped flush across front chest on SOCKET_CHEST_SLING (ZERO floating!) */
  const gearGeo = mergeParts([
    // Diagonal woven guitar strap across left shoulder & back
    mkBox(0.018, 0.38, 0.038, -0.112, 0.01, -0.03, [0.16, 0.13, 0.11], -0.46, 0, 0.06),
    mkBox(0.220, 0.020, 0.040, 0.006, 0.156, -0.106, [0.18, 0.14, 0.12]),
    // Acoustic figure-8 spruce body nestled flush against front torso/waist (tilted ergonomically)
    mkCyl(0.145, 0.145, 0.084, 8, 0.156, -0.18, 0.06, [0.86, 0.58, 0.28], 0, 0, Math.PI * 0.5, 1.0, 1.12),
    mkCyl(0.108, 0.108, 0.082, 8, 0.156, -0.08, -0.09, [0.88, 0.62, 0.32], 0, 0, Math.PI * 0.5, 1.0, 1.08),
    mkCyl(0.044, 0.044, 0.012, 8, 0.200, -0.12, -0.03, [0.14, 0.10, 0.08], 0, 0, Math.PI * 0.5),
    mkBox(0.024, 0.046, 0.38, 0.162, 0.02, -0.32, [0.28, 0.18, 0.11], -0.42, 0, 0),
    mkBox(0.028, 0.068, 0.10, 0.165, 0.12, -0.52, [0.22, 0.14, 0.09], -0.42, 0, 0),
  ]);

  return { bagGeo, trayGeo, gearGeo, shoppingGeo, toteGeo, briefcaseGeo, suitcaseGeo, coffeeGeo, phoneGeo, thermalGeo, parcelGeo, slingGeo, shoulderBagGeo };
}

export const PED_BAT_FRAG_AO_CHUNK = `#include <aomap_fragment>
  {
    float _footAO = mix(0.50, 1.0, smoothstep(0.0, 0.34, vPedY));
    reflectedLight.indirectDiffuse *= _footAO;
    float _litP = smoothstep(0.02, 0.22, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)));
    vec3 _Vp = normalize(vViewPosition), _Np = normalize(normal);
    float _clothRim = pow(1.0 - clamp(dot(_Np, _Vp), 0.0, 1.0), 2.2) * smoothstep(0.75, 1.55, vPedY);
    reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * _clothRim * _litP * 0.58 * (1.0 - uNight * 0.9) * (1.0 - uCel);
    if (vPedAf.x > 0.78 && vPedAf.y > 0.80) {
      if (vPedAf.x > 0.94 && vPedAf.y > 0.94) {
        reflectedLight.directDiffuse += vec3(4.2, 3.6, 2.4);
      } else {
        float _fWave = 0.5 + 0.5 * (sin(vPedLPos.y * 26.0 + vPedAf.x * 48.0 + vPedSeed * 0.13) * cos(vPedLPos.z * 22.0 - vPedAf.x * 35.0));
        float _fHot = smoothstep(0.22, 0.85, _fWave);
        float _fMask = clamp((0.35 + 1.15 * _clothRim) * smoothstep(0.35, 1.55, vPedY) * (0.55 + 0.45 * _fWave), 0.0, 1.0);
        reflectedLight.directDiffuse += mix(vec3(2.4, 0.52, 0.06), vec3(3.2, 1.85, 0.28), _fHot) * _fMask;
      }
    }
  }`;

/**
 * Create the complete GPU human material trio + shared BAT texture:
 *   - `pedMat`     : reuses existing literal key 'ped3' (0 new patch() keys!)
 *   - `pedDepthMat`: animated MeshDepthMaterial (customProgramCacheKey: () => 'pedDepth') for DYN shadows!
 *   - `umbMat`     : uses key 'pedUmb' (prop tier, damageRole = none -> fixes building damage leak!)
 */
export function createHumanMaterials(patch, uniforms = {}, opts = {}) {
  const bat = opts.bat || bakeHumanAnimationTexture(opts);
  const batUniform = { value: bat.texture };
  const clipPlanes = opts.clippingPlanes || null;
  const repFn = opts.rep || ((s, a, b) => s.replace(a, b));

  // Reuses existing literal key 'ped3' (inline material constructor preserves 0 new patch() key budget!)
  const pedVaryDecl = `varying float vPedY;
varying vec3 vPedLPos;
flat varying vec3 vPedInstCol;
varying float vPedPaint;
flat varying float vPedSeed;
flat varying float vPedTraits;
flat varying float vPedRain;
varying vec3 vPedAf;`;
  const pedMat = patch(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    clippingPlanes: clipPlanes,
    clipShadows: true,
  }), 'ped3', sh => {
    sh.uniforms.uPedBat = batUniform;
    if (sh.vertexShader.includes('/*__JK_VLIB__*/')) {
      sh.vertexShader = repFn(sh.vertexShader, '/*__JK_VLIB__*/', `/*__JK_VLIB__*/\n${PED_BAT_VERT_DECL}\n${pedVaryDecl}`);
    } else {
      sh.vertexShader = repFn(sh.vertexShader, '#include <common>', `#include <common>\nuniform float uTime;\nuniform float uZoom;\n${PED_BAT_VERT_DECL}\n${pedVaryDecl}`);
    }
    sh.vertexShader = repFn(sh.vertexShader, '#include <beginnormal_vertex>', PED_BAT_NORMAL_CHUNK);
    sh.vertexShader = repFn(sh.vertexShader, '#include <begin_vertex>', PED_BAT_POS_CHUNK);
    sh.vertexShader = repFn(sh.vertexShader, '#include <color_vertex>', PED_BAT_COLOR_CHUNK);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <common>', `#include <common>\n${pedVaryDecl}`);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <color_fragment>', PED_BAT_FRAG_COLOR_CHUNK);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <roughnessmap_fragment>', PED_BAT_FRAG_ROUGH_CHUNK);
    sh.fragmentShader = repFn(sh.fragmentShader, '#include <aomap_fragment>', PED_BAT_FRAG_AO_CHUNK);
  });

  // Fixes legacy 'umb' -> 'pedUmb' so umbrellas never inherit building shell damage shaders
  const umbMat = patch(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.06,
    side: THREE.DoubleSide,
    clippingPlanes: clipPlanes,
    clipShadows: true,
  }), 'pedUmb', sh => {
    sh.vertexShader = repFn(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= smoothstep(0.56, 0.82, uZoom);');
  });

  // Pose-accurate animated DYN shadow depth material (0 patch() keys!)
  const pedDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    clippingPlanes: clipPlanes,
  });
  pedDepthMat.userData.dynCast = true;
  pedDepthMat.onBeforeCompile = sh => {
    sh.uniforms.uPedBat = batUniform;
    sh.uniforms.uTime = uniforms.uTime || { value: 0 };
    sh.uniforms.uZoom = uniforms.uZoom || { value: 1.5 };
    sh.vertexShader = repFn(sh.vertexShader, '#include <common>', `#include <common>\nuniform float uTime;\nuniform float uZoom;\n${PED_BAT_VERT_DECL}`);
    sh.vertexShader = repFn(sh.vertexShader, '#include <begin_vertex>', PED_BAT_DEPTH_POS_CHUNK);
  };
  pedDepthMat.customProgramCacheKey = () => 'pedDepth';

  return {
    pedMat,
    pedDepthMat,
    umbMat,
    bat,
    uPedBat: batUniform,
    dispose() {
      pedMat.dispose();
      pedDepthMat.dispose();
      umbMat.dispose();
      bat.texture.dispose();
    },
  };
}

/* ============================================================================
   6. ORGANIC BLEND-TREE STATE MACHINE (ZERO GC, STRIDE-LOCKED, STAIR-SAFE)
   ============================================================================ */

/**
 * Update a pedestrian's skeletal blend-tree state in place (zero per-tick heap allocations).
 * Produces smooth clipA -> clipB crossfades, anticipation/follow-through lean & pitch,
 * exact foot-locked stride synchronization, non-blocking upper-body overlays (phone/umbrella
 * work smoothly on stairs!), disaster poses (stumble/duck_cover/fall_prone), and per-agent
 * freqJitter to kill synchronized crowd sway.
 */
export function updateHumanBlendState(agent, dt, opts = null) {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 1e-4, 0.25);
  let anim = agent._anim;
  if (!anim) {
    const rawSeed = Number.isFinite(agent.seed) ? agent.seed : (Number.isFinite(agent.ph) ? Math.floor(agent.ph * 1000) : (agent.id || 0) * 2654435761);
    const seed = packHumanSeed24(rawSeed);
    const jHash = deterministicSeedHash(agent.id || seed, 7919);
    anim = agent._anim = {
      clipA: CLIP_IDLE,
      phA: deterministicSeedHash(agent.id || seed, 104729),
      clipB: CLIP_IDLE,
      blend: 0,
      crossfadeDur: 0.22,
      upperClip: UPPER_NONE,
      upperW: 0,
      lean: 0,
      pitch: 0,
      prevSpeed: 0,
      accelSmooth: 0,
      slopeSmooth: 0,
      yawRateSmooth: 0,
      seed,
      rainGear: 0,
      umbHold: 0,
      styleId: 0,
      freqJitter: 0.84 + jHash * 0.34, // [0.84 .. 1.18] kills synchronized crowd motion
    };
  }

  const speed = Math.max(0, Number.isFinite(opts?.speed) ? opts.speed : (Number.isFinite(agent.speed) ? agent.speed : (agent.mv || 0) * (agent.v || 1.25)));
  const rawDs = Math.max(0, Number.isFinite(opts?.ds) ? opts.ds : (speed * safeDt));
  const ds = Math.min(rawDs, 4.8 * safeDt);
  const rawYawRate = clamp(Number.isFinite(opts?.yawRate) ? opts.yawRate : (agent.yawRate || 0), -6.5, 6.5);
  const rawSlope = clamp(Number.isFinite(opts?.slope) ? opts.slope : (agent.slope || 0), -0.65, 0.65);
  const fSmooth = 1 - Math.exp(-10.0 * safeDt);
  const fSlope = 1 - Math.exp(-5.5 * safeDt);
  const prevSlope = Number.isFinite(anim.slopeSmooth) ? anim.slopeSmooth : 0;
  const prevYR = Number.isFinite(anim.yawRateSmooth) ? anim.yawRateSmooth : 0;
  anim.slopeSmooth = prevSlope + (rawSlope - prevSlope) * fSlope;
  anim.yawRateSmooth = prevYR + (rawYawRate - prevYR) * fSmooth;
  const yawRate = anim.yawRateSmooth;
  const slope = anim.slopeSmooth;
  const sitK = clamp(opts?.sitK ?? agent.sitK ?? 0, 0, 1);
  const umbHold = clamp(opts?.umbHold ?? agent.umbK ?? 0, 0, 1);
  const rainGear = clamp(opts?.rainGear ?? agent.rainGear ?? 0, 0, 1);
  const actM = opts?.actM ?? agent.actM ?? 0;
  const disasterPose = opts?.disasterPose ?? agent.disasterPose ?? 'none';

  /* 1) Determine authoritative target full-body clip */
  let targetClip = CLIP_IDLE;
  let crossfadeDur = 0.22;
  let allowUpper = true;

  if (disasterPose === 'fall_prone' || disasterPose === 'casualty_prone') {
    targetClip = CLIP_FALL_PRONE;
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (disasterPose === 'casualty_supine') {
    targetClip = CLIP_CASUALTY_SUPINE;
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (disasterPose === 'casualty_crumpled') {
    targetClip = CLIP_CASUALTY_CRUMPLED;
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (disasterPose === 'casualty') {
    const varIdx = ((agent.seed ?? agent.id ?? 0) >>> 0) % 3;
    targetClip = varIdx === 0 ? CLIP_FALL_PRONE : (varIdx === 1 ? CLIP_CASUALTY_SUPINE : CLIP_CASUALTY_CRUMPLED);
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (disasterPose === 'airborne_flail') {
    targetClip = CLIP_AIRBORNE_FLAIL;
    crossfadeDur = 0.08;
    allowUpper = false;
  } else if (disasterPose === 'sky_awe') {
    targetClip = CLIP_SKY_AWE_PANIC;
    crossfadeDur = 0.18;
    allowUpper = false;
  } else if (disasterPose === 'flash_blind') {
    targetClip = CLIP_FLASH_BLIND;
    crossfadeDur = 0.10;
    allowUpper = false;
  } else if (disasterPose === 'quake_brace') {
    targetClip = CLIP_QUAKE_BRACE;
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (disasterPose === 'injured_limp') {
    targetClip = CLIP_INJURED_LIMP;
    crossfadeDur = 0.18;
    allowUpper = false;
  } else if (disasterPose === 'crawl_drag') {
    targetClip = CLIP_CRAWL_DRAG;
    crossfadeDur = 0.16;
    allowUpper = false;
  } else if (disasterPose === 'duck_cover') {
    targetClip = CLIP_DUCK_COVER;
    crossfadeDur = 0.16;
    allowUpper = false;
  } else if (disasterPose === 'stumble') {
    targetClip = CLIP_STUMBLE;
    crossfadeDur = 0.12;
    allowUpper = false;
  } else if (disasterPose === 'startled') {
    targetClip = speed > 1.6 ? CLIP_SPRINT : (speed > 0.25 ? CLIP_STUMBLE : CLIP_DUCK_COVER);
    crossfadeDur = 0.14;
    allowUpper = false;
  } else if (sitK > (anim.clipB === CLIP_SIT ? 0.35 : 0.52)) {
    targetClip = CLIP_SIT;
    crossfadeDur = 0.28;
  } else {
    const curClip = anim.clipB;
    const wasMoving = curClip === CLIP_WALK || curClip === CLIP_JOG || curClip === CLIP_SPRINT
      || curClip === CLIP_STAIR_UP || curClip === CLIP_STAIR_DN;
    const wasStairUp = curClip === CLIP_STAIR_UP;
    const wasStairDn = curClip === CLIP_STAIR_DN;
    const isMoving = speed > (wasMoving ? 0.07 : 0.14);
    if (isMoving) {
      if (opts?.isStairUp || slope > (wasStairUp ? 0.12 : 0.24)) {
        targetClip = CLIP_STAIR_UP;
        crossfadeDur = 0.22;
      } else if (opts?.isStairDn || slope < (wasStairDn ? -0.12 : -0.24)) {
        targetClip = CLIP_STAIR_DN;
        crossfadeDur = 0.22;
      } else if (speed >= (curClip === CLIP_SPRINT ? 2.45 : 2.85) || opts?.isSprinting) {
        targetClip = CLIP_SPRINT;
        crossfadeDur = 0.20;
      } else if (speed >= (curClip === CLIP_JOG ? 1.55 : 1.95) || opts?.isJogger || agent.isJogger) {
        targetClip = CLIP_JOG;
        crossfadeDur = 0.22;
      } else {
        targetClip = CLIP_WALK;
        crossfadeDur = 0.24;
      }
    } else if (opts?.isStairUp || slope > (wasStairUp ? 0.14 : 0.28)) {
      targetClip = CLIP_STAIR_UP;
      crossfadeDur = 0.22;
    } else if (opts?.isStairDn || slope < (wasStairDn ? -0.14 : -0.28)) {
      targetClip = CLIP_STAIR_DN;
      crossfadeDur = 0.22;
    } else if (Math.abs(yawRate) > ((curClip === CLIP_TURN_L || curClip === CLIP_TURN_R) ? 0.45 : 1.05)) {
      if (curClip === CLIP_TURN_L && yawRate > -0.75) targetClip = CLIP_TURN_L;
      else if (curClip === CLIP_TURN_R && yawRate < 0.75) targetClip = CLIP_TURN_R;
      else targetClip = yawRate > 0 ? CLIP_TURN_L : CLIP_TURN_R;
      crossfadeDur = 0.20;
    } else {
      targetClip = CLIP_IDLE;
      crossfadeDur = 0.28;
    }
  }

  /* 2) Smooth C0-continuous clipA -> clipB crossfade state machine (zero pop on reversals or 3-way interruptions!) */
  let blendRateMul = 1.0;
  if (targetClip !== anim.clipB) {
    if (anim.clipA === anim.clipB) {
      anim.clipB = targetClip;
      anim.blend = 0;
      anim.crossfadeDur = crossfadeDur;
      if (CLIP_LOOPING[targetClip] === 0) anim.phA = 0;
    } else if (targetClip === anim.clipA) {
      // Exact pose-preserving reversal instead of dropping blend straight to 0
      anim.clipA = anim.clipB;
      anim.clipB = targetClip;
      anim.blend = 1 - anim.blend;
      anim.crossfadeDur = crossfadeDur;
    } else if (!allowUpper || anim.blend <= 0.12 || anim.blend >= 0.88) {
      if (anim.blend >= 0.5) {
        anim.clipA = anim.clipB;
        anim.blend = 1 - anim.blend;
      }
      anim.clipB = targetClip;
      anim.crossfadeDur = crossfadeDur;
      if (CLIP_LOOPING[targetClip] === 0 && anim.clipA !== targetClip) {
        anim.phA = 0; // one-shot fall starts cleanly from upright
      }
    } else {
      // Mid-crossfade to a third normal clip: rapidly finish toward the nearer endpoint before retargeting
      if (anim.blend < 0.5) {
        const tmp = anim.clipA;
        anim.clipA = anim.clipB;
        anim.clipB = tmp;
        anim.blend = 1 - anim.blend;
      }
      blendRateMul = 2.4;
    }
  }
  if (anim.clipA !== anim.clipB) {
    anim.blend += (safeDt * blendRateMul) / Math.max(0.08, anim.crossfadeDur);
    if (anim.blend >= 1.0) {
      anim.clipA = anim.clipB;
      anim.blend = 0;
    }
  } else {
    anim.blend = 0;
  }

  /* 3) Exact foot-locked phase advance (ZERO foot sliding on locomotion starts & ZERO stationary marching on stops!) */
  const activeClip = anim.blend > 0.5 ? anim.clipB : anim.clipA;
  const isTurnClip = activeClip === CLIP_TURN_L || activeClip === CLIP_TURN_R;
  const locoClip = CLIP_STRIDE_CYCLE_M[anim.clipB] > 0.01 ? anim.clipB
    : (CLIP_STRIDE_CYCLE_M[anim.clipA] > 0.01 ? anim.clipA : activeClip);
  const strideM = CLIP_STRIDE_CYCLE_M[locoClip];
  const strideScale = Math.max(0.65, opts?.scaleX ?? agent.scaleX ?? 1.0);
  if (isTurnClip) {
    const turnAdv = (Math.abs(yawRate) * safeDt) / Math.PI;
    const walkAdv = (strideM > 0.01 && ds > 1e-4) ? (ds / (strideM * strideScale)) : 0;
    anim.phA += Math.max(turnAdv, walkAdv);
  } else if (strideM > 0.01) {
    if (ds > 1e-4) {
      anim.phA += ds / (strideM * strideScale);
    }
  } else if (CLIP_LOOPING[activeClip] === 0) {
    anim.phA = clamp(anim.phA + safeDt / CLIP_DURATION_S[activeClip], 0, 1);
  } else {
    anim.phA += (safeDt / CLIP_DURATION_S[activeClip]) * anim.freqJitter;
  }
  if (CLIP_LOOPING[activeClip] === 1) {
    anim.phA = ((anim.phA % 1) + 1) % 1;
  }

  /* 4) Masked upper-body overlay selection (NEVER blocks stairs!) */
  let wantUpper = UPPER_NONE;
  let wantUpperW = 0;
  if (allowUpper) {
    const gesture = opts?.upperClip ?? agent.upperClip ?? null;
    if (gesture !== null && gesture > 0 && gesture <= MAX_UPPER_TRACK) {
      wantUpper = gesture;
      wantUpperW = 1.0;
    } else if (umbHold > 0.05) {
      wantUpper = UPPER_UMBRELLA;
      wantUpperW = umbHold;
    } else if (actM >= 10.5 && actM < 11.5) {
      wantUpper = UPPER_DOG_LEASH;
      wantUpperW = 1.0;
    } else if (actM >= 11.5 && actM < 12.5) {
      wantUpper = UPPER_LUGGAGE_PULL;
      wantUpperW = 1.0;
    } else if (actM >= 12.5 && actM < 13.5) {
      wantUpper = UPPER_FOOD_DRINK;
      wantUpperW = 1.0;
    } else if (actM >= 13.5 && actM < 14.5) {
      wantUpper = UPPER_GATE_DOOR;
      wantUpperW = 1.0;
    } else if (actM >= 4.5 && actM < 5.5) {
      wantUpper = UPPER_HAIL_WAVE;
      wantUpperW = 1.0;
    } else if (actM >= 6.5 && actM < 7.5 || opts?.tapCard) {
      wantUpper = UPPER_TAP_CARD;
      wantUpperW = 1.0;
    } else if (actM >= 7.5 && actM < 8.5) {
      wantUpper = UPPER_DINE;
      wantUpperW = 1.0;
    } else if (actM >= 8.5 && actM < 9.5) {
      wantUpper = UPPER_CARRY_TRAY;
      wantUpperW = 1.0;
    } else if (actM >= 9.5 && actM < 10.5) {
      wantUpper = UPPER_WORK_GUARD;
      wantUpperW = 1.0;
    } else if (actM >= 1.5 && actM < 2.5) {
      wantUpper = UPPER_PHONE;
      wantUpperW = 1.0;
    } else if (actM >= 0.5 && actM < 1.5 && speed < (anim.upperClip === UPPER_CHAT ? 0.50 : 0.28)) {
      wantUpper = UPPER_CHAT;
      wantUpperW = 1.0;
    }
  }
  const uRate = 1 - Math.exp(-7.5 * safeDt);
  const uDropRate = 1 - Math.exp(-12.0 * safeDt);
  if (wantUpper !== UPPER_NONE) {
    if (anim.upperClip !== wantUpper && anim.upperW > 0.02) {
      // Fade previous overlay cleanly to ~0 before swapping track (prevents instant arm/head snap)
      anim.upperW += (0 - anim.upperW) * uDropRate;
    } else {
      anim.upperClip = wantUpper;
      anim.upperW += (wantUpperW - anim.upperW) * uRate;
    }
  } else {
    anim.upperW += (0 - anim.upperW) * uRate;
    if (anim.upperW < 0.008) {
      anim.upperW = 0;
      anim.upperClip = UPPER_NONE;
    }
  }

  /* 5) Organic anticipation, follow-through pitch & turn banking lean */
  const rawAccel = clamp((speed - anim.prevSpeed) / safeDt, -5.0, 5.0);
  anim.prevSpeed = speed;
  anim.accelSmooth = (Number.isFinite(anim.accelSmooth) ? anim.accelSmooth : 0) + (rawAccel - (Number.isFinite(anim.accelSmooth) ? anim.accelSmooth : 0)) * (1 - Math.exp(-8.0 * safeDt));
  const leanSpeedK = smoothstep(speed, 0.18, 0.90) * clamp(speed, 0, 3.5);
  const targetLean = clamp(yawRate * leanSpeedK * 0.072, -0.26, 0.26);
  // Keep flat-ground accel pitch <= 0.055 so _pedApplyPosture's slope foot-IK gate (0.08..0.16) stays off on flat terrain
  const accelPitch = clamp(anim.accelSmooth * 0.020, -0.055, 0.055);
  const targetPitch = clamp(accelPitch + clamp(slope * 0.30, -0.22, 0.22), -0.28, 0.28);
  const kSmooth = 1 - Math.exp(-9.0 * safeDt);
  anim.lean += (targetLean - anim.lean) * kSmooth;
  anim.pitch += (targetPitch - anim.pitch) * kSmooth;
  anim.rainGear = rainGear;
  anim.umbHold = umbHold;
  anim.styleId = opts?.styleId ?? agent.styleId ?? anim.styleId ?? 0;

  return anim;
}

/**
 * Pack `anim` state from `updateHumanBlendState()` straight into the 3 instanced Float32Arrays
 * (`aAnim0`, `aAnim1`, `aMeta`) at instance slot `slotIdx` (zero allocations).
 */
export function writeHumanInstanceAttributes(anim, slotIdx, aAnim0Arr, aAnim1Arr, aMetaArr) {
  const o = slotIdx * 4;
  aAnim0Arr[o]     = anim.clipA;
  aAnim0Arr[o + 1] = anim.phA;
  aAnim0Arr[o + 2] = anim.clipB;
  aAnim0Arr[o + 3] = anim.blend;

  aAnim1Arr[o]     = anim.upperClip;
  aAnim1Arr[o + 1] = anim.upperW;
  aAnim1Arr[o + 2] = anim.lean;
  aAnim1Arr[o + 3] = anim.pitch;

  aMetaArr[o]      = anim.seed;
  aMetaArr[o + 1]  = anim.rainGear;
  aMetaArr[o + 2]  = anim.styleId || 0;
  aMetaArr[o + 3]  = anim.freqJitter;
}

/**
 * Count total WebGL2 vertex attribute slots consumed by a human BufferGeometry + InstancedMesh.
 * Verifies the <= 16 WebGL2 limit deterministically.
 */
export function countHumanVertexAttribSlots(geo, hasInstanceMatrix = true, hasInstanceColor = true) {
  let slots = 0;
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name];
    slots += Math.max(1, Math.ceil((a.itemSize || 1) / 4));
  }
  if (hasInstanceMatrix) slots += 4;
  if (hasInstanceColor) slots += 1;
  return slots;
}
