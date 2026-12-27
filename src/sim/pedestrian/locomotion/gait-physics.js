/**
 * Physics-Based Grounded Locomotion, 10-Clip Disaster Pose & Event Gesture Blend Controller
 * (`src/sim/pedestrian/locomotion/gait-physics.js`).
 *
 * Guarantees:
 *   1. Zero foot sliding / moonwalking: `dPhase = committedDs / (CLIP_STRIDE_CYCLE_M[clip] * worldScaleY)`.
 *   2. Smooth `clipA -> clipB` crossfading across ALL locomotion + 10 disaster clips
 *      (`IDLE/WALK/JOG/SPRINT/STAIR/SIT/DUCK_COVER/QUAKE_BRACE/SKY_AWE/FLASH_BLIND/STUMBLE/
 *      AIRBORNE_FLAIL/INJURED_LIMP/CRAWL_DRAG/FALL_PRONE/CASUALTY_*`), never 1-frame snapping.
 *   3. Real biomechanical momentum pitch (`slopePitch`) & centripetal turn lean (`turnLean`),
 *      plus reusable citizen event upper-body actions (`cheer_protest`, `argue`, `gawk_record`,
 *      `guard`, `busk`, `chat`, `dine`).
 *
 * Pure ES Module — Zero Three.js, zero hot-loop heap allocations, deterministic.
 */
import { clamp } from '../../unified-agent-kernel.js';
import {
  CLIP_IDLE,
  CLIP_WALK,
  CLIP_JOG,
  CLIP_SPRINT,
  CLIP_STAIR_UP,
  CLIP_STAIR_DN,
  CLIP_SIT,
  CLIP_STUMBLE,
  CLIP_DUCK_COVER,
  CLIP_FALL_PRONE,
  CLIP_SKY_AWE_PANIC,
  CLIP_FLASH_BLIND,
  CLIP_QUAKE_BRACE,
  CLIP_AIRBORNE_FLAIL,
  CLIP_INJURED_LIMP,
  CLIP_CRAWL_DRAG,
  CLIP_CASUALTY_SUPINE,
  CLIP_CASUALTY_CRUMPLED,
  CLIP_STRIDE_CYCLE_M,
  CLIP_DURATION_S,
  CLIP_LOOPING,
  UPPER_NONE,
  UPPER_PHONE,
  UPPER_UMBRELLA,
  UPPER_HAIL_WAVE,
  UPPER_CHAT,
  UPPER_TAP_CARD,
  UPPER_DINE,
  UPPER_CARRY_TRAY,
  UPPER_WORK_GUARD,
  UPPER_LUGGAGE_PULL,
  UPPER_FOOD_DRINK,
} from '../../human-rig-bat.js';
import {
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_TRAY,
  PROP_PARCEL,
  PROP_PHONE,
  PROP_GUITAR,
} from '../contracts/states.js';

export const PRESENTER_WORLD_SCALE = 1.05;

const DISASTER_POSE_TO_CLIP = Object.freeze({
  sky_awe:           CLIP_SKY_AWE_PANIC,
  flash_blind:       CLIP_FLASH_BLIND,
  quake_brace:       CLIP_QUAKE_BRACE,
  airborne_flail:    CLIP_AIRBORNE_FLAIL,
  injured_limp:      CLIP_INJURED_LIMP,
  crawl_drag:        CLIP_CRAWL_DRAG,
  fall_prone:        CLIP_FALL_PRONE,
  casualty:          CLIP_CASUALTY_CRUMPLED,
  casualty_supine:   CLIP_CASUALTY_SUPINE,
  casualty_crumpled: CLIP_CASUALTY_CRUMPLED,
  startled:          CLIP_SKY_AWE_PANIC,
  stumble:           CLIP_STUMBLE,
  duck_cover:        CLIP_DUCK_COVER,
  sprint:            CLIP_SPRINT,
});

const EVENT_ACTION_TO_UPPER = Object.freeze({
  cheer_protest: UPPER_HAIL_WAVE,
  argue:         UPPER_CHAT,
  gawk_record:   UPPER_PHONE,
  guard:         UPPER_WORK_GUARD,
  busk:          UPPER_WORK_GUARD,
  chat:          UPPER_CHAT,
  dine:          UPPER_DINE,
});

/**
 * Resolve exact prop-matched or event-driven upper-body overlay track.
 */
export function resolveUpperOverlay(h, { isBoarding = false, isWaiting = false, isSeated = false, inDisaster = false } = {}) {
  if (inDisaster && h.disasterPose && h.disasterPose !== 'none' && h.disasterPose !== 'sprint') return UPPER_NONE;
  if (h._eventAction && EVENT_ACTION_TO_UPPER[h._eventAction]) {
    return EVENT_ACTION_TO_UPPER[h._eventAction];
  }
  if (isSeated) {
    if (h.propType === PROP_COFFEE) return UPPER_DINE;
    if ((h.id & 3) === 1) return UPPER_CHAT;
    if ((h.id & 3) === 2) return UPPER_PHONE;
    return UPPER_NONE;
  }
  if (isBoarding) return UPPER_TAP_CARD;
  if (h.umb > 0.28) return UPPER_UMBRELLA;
  if (h.propType === PROP_SUITCASE) return UPPER_LUGGAGE_PULL;
  if (h.propType === PROP_COFFEE) return UPPER_FOOD_DRINK;
  if (h.propType === PROP_TRAY || h.propType === PROP_PARCEL) return UPPER_CARRY_TRAY;
  if (h.propType === PROP_PHONE) return UPPER_PHONE;
  if (h.propType === PROP_GUITAR && isWaiting) return UPPER_WORK_GUARD;
  if (isWaiting && h.propType === 0 && (h.id & 3) === 0) return UPPER_PHONE;
  return UPPER_NONE;
}

/**
 * Advance a citizen's skeletal crossfade, foot-locked stride phase, momentum pitch, and turn bank.
 */
export function stepPhysicsGait(h, dt, opts = null) {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 1e-4, 0.12);
  const inDisaster = Boolean(opts?.inDisaster);
  const disasterPose = opts?.disasterPose || h.disasterPose || 'none';
  const isSeated   = Boolean(opts?.isSeated);
  const isWaiting  = Boolean(opts?.isWaiting);
  const isBoarding = Boolean(opts?.isBoarding);
  const isClimbing = Boolean(opts?.isClimbing);
  const climbDir   = opts?.climbDir ?? 0;
  const isSprinting = Boolean(opts?.isSprinting);
  const isJogging   = Boolean(opts?.isJogging);

  const actualDs = Math.max(0, Number.isFinite(opts?.actualDs) ? opts.actualDs : (h._lastStepDist || 0));
  h.prevLean = h.turnLean || 0;
  h.prevPitch = h.slopePitch || 0;
  h.prevUpper = h.upperWeight || 0;
  h.prevBlend = h.clipBlend || 0;
  const stepDy   = Number.isFinite(opts?.stepDy) ? opts.stepDy : (h._lastStepDy || 0);
  const speed    = Number.isFinite(h.speed) ? h.speed : (actualDs / safeDt);
  const yawRate  = clamp(Number.isFinite(h.yawRate) ? h.yawRate : 0, -6.0, 6.0);

  // 1) Smoothed acceleration, terrain incline & centripetal turning bank
  const prevSpd = Number.isFinite(h._gaitPrevSpd) ? h._gaitPrevSpd : speed;
  const rawAccel = clamp((speed - prevSpd) / safeDt, -5.0, 5.0);
  h._gaitPrevSpd = speed;
  const kSmooth = 1 - Math.exp(-9.0 * safeDt);
  h._accelSmooth = (h._accelSmooth || 0) + (rawAccel - (h._accelSmooth || 0)) * kSmooth;

  const rawSlope = actualDs > 0.015 ? clamp(stepDy / actualDs, -0.55, 0.55) : 0;
  const kSlope = 1 - Math.exp(-6.0 * safeDt);
  h._slopeSmooth = (h._slopeSmooth || 0) + (rawSlope - (h._slopeSmooth || 0)) * kSlope;

  const suppressLean = isSeated || (inDisaster && disasterPose !== 'sprint' && disasterPose !== 'none');
  // Anticipate the sidestep with the shoulders. Foot phase still follows
  // committed distance and the normal exponential filter eases the return.
  const dodge=h._avoidTime>0 && actualDs>0 ? (h._avoidSide||0)*Math.min(1,h._avoidTime/.4)*.065 : 0;
  const targetLean = suppressLean
    ? 0
    : clamp(-yawRate * clamp(speed / 1.45, 0, 1.85) * 0.072 - dodge, -0.22, 0.22);
  h.turnLean = (h.turnLean || 0) + (targetLean - (h.turnLean || 0)) * kSmooth;

  const speedLean = speed > 1.75 ? clamp((speed - 1.75) * 0.055, 0, 0.085) : 0;
  const accelPitch = clamp((h._accelSmooth || 0) * 0.022, -0.055, 0.065);
  const targetPitch = suppressLean
    ? 0
    : clamp((h._slopeSmooth || 0) * 0.62 + accelPitch + speedLean, -0.28, 0.28);
  h.slopePitch = (h.slopePitch || 0) + (targetPitch - (h.slopePitch || 0)) * kSmooth;

  // 2) Hysteretic target full-body clip selection (incl. all 10 disaster clips!)
  const curTarget = Number.isFinite(h.clipB) ? h.clipB : (h.clipA ?? CLIP_IDLE);
  let targetClip = CLIP_IDLE;
  let fadeDur = 0.22;

  if (inDisaster && disasterPose !== 'none' && DISASTER_POSE_TO_CLIP[disasterPose] !== undefined) {
    targetClip = DISASTER_POSE_TO_CLIP[disasterPose];
    fadeDur = (targetClip === CLIP_FALL_PRONE || targetClip === CLIP_FLASH_BLIND || targetClip === CLIP_AIRBORNE_FLAIL) ? 0.12 : 0.18;
  } else if (inDisaster) {
    targetClip = speed > 1.85 ? CLIP_SPRINT : CLIP_DUCK_COVER;
    fadeDur = 0.15;
  } else if (isSeated) {
    targetClip = CLIP_SIT;
    fadeDur = 0.26;
  } else if (isClimbing) {
    targetClip = climbDir >= 0 ? CLIP_STAIR_UP : CLIP_STAIR_DN;
    fadeDur = 0.20;
  } else if (isBoarding) {
    targetClip = CLIP_WALK;
    fadeDur = 0.20;
  } else if (isWaiting) {
    targetClip = CLIP_IDLE;
    fadeDur = 0.24;
  } else {
    const wasMoving = curTarget === CLIP_WALK || curTarget === CLIP_JOG || curTarget === CLIP_SPRINT
      || curTarget === CLIP_STAIR_UP || curTarget === CLIP_STAIR_DN;
    const moving = speed > (wasMoving ? 0.07 : 0.13);
    if (moving) {
      if ((h._slopeSmooth || 0) > (curTarget === CLIP_STAIR_UP ? 0.16 : 0.26)) {
        targetClip = CLIP_STAIR_UP; fadeDur = 0.20;
      } else if ((h._slopeSmooth || 0) < (curTarget === CLIP_STAIR_DN ? -0.16 : -0.26)) {
        targetClip = CLIP_STAIR_DN; fadeDur = 0.20;
      } else if (isSprinting || speed >= (curTarget === CLIP_SPRINT ? 2.48 : 2.75)) {
        targetClip = CLIP_SPRINT; fadeDur = 0.18;
      } else if (isJogging || speed >= (curTarget === CLIP_JOG ? 1.62 : 1.92)) {
        targetClip = CLIP_JOG; fadeDur = 0.20;
      } else {
        targetClip = CLIP_WALK; fadeDur = 0.22;
      }
    }
  }
  if (inDisaster && (CLIP_STRIDE_CYCLE_M[targetClip] || 0) > 0.05 && actualDs < 0.003 && speed < 0.08) {
    h._stallGaitT = (h._stallGaitT || 0) + safeDt;
    if (h._stallGaitT > 0.40) targetClip = disasterPose === 'stumble' ? CLIP_QUAKE_BRACE : CLIP_DUCK_COVER;
  } else {
    h._stallGaitT = 0;
  }

  // 3) Smooth clipA -> clipB crossfade state machine (reset phase to 0 when entering one-shot collapse!)
  if (targetClip !== h.clipB) {
    if ((h.clipBlend || 0) >= 0.55) h.clipA = h.clipB;
    h.clipB = targetClip;
    h.prevBlend = 0;
    h.clipBlend = h.clipA === h.clipB ? 0 : 0.001;
    h._fadeDur = fadeDur;
    if (CLIP_LOOPING[targetClip] === 0) h.prevAnimPhase = h.animPhase = 0;
  }
  if (h.clipA !== h.clipB) {
    const dur = Math.max(0.08, h._fadeDur || fadeDur);
    h.clipBlend = Math.min(1, (h.clipBlend || 0) + safeDt / dur);
    if (h.clipBlend >= 0.999) {
      h.clipA = h.clipB;
      h.prevBlend = h.clipBlend = 0;
    }
  } else {
    h.clipBlend = 0;
  }

  // 4) EXACT displacement-locked foot stride advancement (ZERO foot sliding on any height/speed!)
  const activeClip = CLIP_LOOPING[h.clipB] === 0 || CLIP_STRIDE_CYCLE_M[h.clipB] > 0.05 || h.clipBlend >= 0.5 ? h.clipB : h.clipA;
  const worldScaleY = Math.max(0.55, (h.scaleY || 1.0) * PRESENTER_WORLD_SCALE);
  const rawStrideM = CLIP_STRIDE_CYCLE_M[activeClip] || 0;
  let dPhase = 0;
  if (rawStrideM > 0.05) {
    const effectiveStrideM = rawStrideM * worldScaleY;
    const travel = isBoarding ? (0.85 * safeDt) : actualDs;
    dPhase = travel / effectiveStrideM;
  } else {
    const durS = Math.max(0.6, CLIP_DURATION_S[activeClip] || 3.2);
    dPhase = (safeDt / durS) * clamp(h.freqJitter || 1.0, 0.78, 1.25);
  }
  if (CLIP_LOOPING[activeClip] === 0) {
    h.animPhase = Math.min(1.0, (h.animPhase || 0) + dPhase);
  } else {
    h.animPhase = ((h.animPhase || 0) + dPhase) % 1;
    if (h.animPhase < 0) h.animPhase += 1;
  }

  h.mv = clamp(speed / 1.35, 0, 2.2);
  h.stride = (h.stride || 0) + dPhase * Math.PI * 2;

  // 5) Smooth upper-body overlay blending
  const wantUpper = resolveUpperOverlay(h, { isBoarding, isWaiting, isSeated, inDisaster });
  const targetW = wantUpper > 0 ? (isBoarding ? 1.0 : 0.94) : 0;
  if (wantUpper > 0) {
    if (wantUpper !== h.upperClip && h.prevUpper > 0.02) {
      h.upperWeight = Math.max(0, h.prevUpper - safeDt * 8.5);
    } else {
      h.upperClip = wantUpper;
      h.upperWeight = h.prevUpper + (targetW - h.prevUpper) * Math.min(1, safeDt * 8.5);
    }
  } else {
    h.upperWeight = (h.upperWeight || 0) * Math.max(0, 1 - safeDt * 8.5);
    if (h.upperWeight < 0.015) { h.upperWeight = 0; h.upperClip = UPPER_NONE; }
  }
}
