/**
 * Zero-Float GPU-Parity Prop Socket Solver (`pedestrian/rendering/prop-sockets.js`).
 *
 * Computes exact world transform (`position`, `quaternion`, `scale`) for EVERY prop
 * (handheld bags, suitcases, coffee, phones, thermal delivery bags, parcels, trays,
 * guitars, crossbody sling bags, over-shoulder work bags, and umbrellas) directly
 * from the baked 22-bone BAT skeleton, mirroring the GPU vertex shader's exact:
 *   - Palm grip center `(0.008, 0.836, ±0.212)` (not wrist `(0, 0.900)`)
 *   - Standard (1..8) AND Extended (9..12) upper-body overlay tracks
 *   - Exact `chestDelta` walk bob and exact `uPh` time phase
 *   - Exact `_pedMorphBindPose` somatotype build & elder lean
 */
import * as THREE from 'three';
import {
  sampleBatSocketWorldInto,
  computeBatUpperPhase,
  SOCKET_HAND_R,
  SOCKET_CHEST_SLING,
  SOCKET_SHOULDER_R,
} from '../../human-rig-bat.js';
import { clamp } from '../../unified-agent-kernel.js';
import {
  PROP_SOCKET_MAP,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_PHONE,
  PROP_SLING,
  PROP_SHOULDER_BAG,
  PROP_TRAY,
  PROP_PARCEL,
  PROP_GUITAR,
} from '../contracts/states.js';

const _Y = new THREE.Vector3(0, 1, 0);
const _Z = new THREE.Vector3(0, 0, 1);
const _Q2 = new THREE.Quaternion();
const _posTmp = new Float32Array(3);
const _quatTmp = new Float32Array(4);

/**
 * Compute build horizontal factor matching GPU `_pedMorphBindPose` torso band
 * so crossbody sling straps & over-shoulder bags hug slim/average/wide torsos flush.
 */
function _torsoBuildScale(traitWord, ageBuildRain) {
  const tr = Math.max(0, Math.floor((traitWord || 0) + 0.5)) >>> 0;
  const ab = Math.max(0, Math.floor(ageBuildRain || 0)) >>> 0;
  const buildN = ab > 0 ? ((ab & 15) / 15.0) : 0.5;
  const patM = (tr >>> 5) & 7;
  const stIdM = tr & 31;
  let bScale = 1.0 + (buildN - 0.5) * 0.24;
  if (patM === 7) bScale *= 1.11;
  else if (patM === 2 || patM === 3) bScale *= 1.07;
  else if (patM === 4 || stIdM === 1) bScale *= 1.07;
  return bScale;
}

/**
 * Compose exact world `Matrix4` for a pedestrian's attached bag / prop (zero GC).
 */
export function composePropWorldMatrix(
  batHalf, propType, clipA, phNow, clipB, clipBlend,
  upperClip, upperW, uTime, freqJitter, seed24, traitWord, ageBuildRain, slopePitch,
  agentX, agentY, agentZ, yaw, sx, sy, sz, mv,
  outPos, outQuat, outScale, outMatrix
) {
  const socketId = PROP_SOCKET_MAP[propType] ?? SOCKET_HAND_R;
  const uPh = upperClip > 0
    ? computeBatUpperPhase(uTime, freqJitter, upperClip, seed24)
    : phNow;

  sampleBatSocketWorldInto(
    batHalf, socketId, clipA, phNow,
    agentX, agentY, agentZ, yaw,
    sx, sy, sz, _posTmp, _quatTmp,
    upperClip, upperW, clipB, clipBlend, uPh,
    traitWord, ageBuildRain, slopePitch
  );

  outPos.set(_posTmp[0], _posTmp[1], _posTmp[2]);

  // 1) Torso-mounted bags (Crossbody Sling & Over-Shoulder Tote): lock directly to BONE_CHEST orientation!
  if (propType === PROP_SLING || propType === PROP_SHOULDER_BAG) {
    const bScale = _torsoBuildScale(traitWord, ageBuildRain);
    outQuat.set(_quatTmp[0], _quatTmp[1], _quatTmp[2], _quatTmp[3]).normalize();
    outScale.set(sx * bScale, sy, sz * bScale);
    outMatrix.compose(outPos, outQuat, outScale);
    return outMatrix;
  }

  const walkSwing = mv > 0.05 ? Math.sin(phNow * Math.PI * 2) * Math.min(1, mv) : 0;

  // 2) Rolling Cabin Suitcase: lock handle directly inside right palm & tilt smoothly to roll on ground!
  if (propType === PROP_SUITCASE) {
    outQuat.setFromAxisAngle(_Y, yaw);
    const hAbove = Math.max(0.45, outPos.y - agentY);
    const fullH = 0.93 * sy;
    const cosT = clamp(hAbove / Math.max(0.3, fullH), 0.48, 0.995);
    const tilt = -Math.acos(cosT);
    // Keep handle apex locked to the exact right palm (never shift grip away from hand!)
    _Q2.setFromAxisAngle(_Z, tilt);
    outQuat.multiply(_Q2);
    outScale.set(sy, sy, sy);
    outMatrix.compose(outPos, outQuat, outScale);
    return outMatrix;
  }

  // 3) Rigid Hand-Oriented Props (Coffee cup, Smartphone, Tray, Parcel, Acoustic Guitar)
  if (propType === PROP_COFFEE || propType === PROP_PHONE || propType === PROP_TRAY || propType === PROP_PARCEL || propType === PROP_GUITAR) {
    if (propType === PROP_PHONE) {
      outQuat.set(_quatTmp[0], _quatTmp[1], _quatTmp[2], _quatTmp[3]).normalize();
      _Q2.setFromAxisAngle(_Z, -0.36);
      outQuat.multiply(_Q2);
    } else if (propType === PROP_COFFEE) {
      // Keep iced coffee upright in palm while following exact arm lift/sip position!
      outQuat.setFromAxisAngle(_Y, yaw);
      _Q2.setFromAxisAngle(_Z, -0.05 * walkSwing);
      outQuat.multiply(_Q2);
    } else if (propType === PROP_TRAY) {
      // Keep serving tray level on palm
      outQuat.setFromAxisAngle(_Y, yaw);
      outPos.y += 0.03 * sy;
    } else if (propType === PROP_PARCEL) {
      outQuat.setFromAxisAngle(_Y, yaw);
      outPos.y += 0.04 * sy;
    } else {
      // Acoustic guitar carried at side/chest
      outQuat.set(_quatTmp[0], _quatTmp[1], _quatTmp[2], _quatTmp[3]).normalize();
    }
    outScale.set(sy, sy, sy);
    outMatrix.compose(outPos, outQuat, outScale);
    return outMatrix;
  }

  // 4) Hanging Handheld Bags (Handbag, Briefcase, Shopping Bags, Left-Hand Canvas Tote, GoFood Thermal):
  //    Grip apex sits directly inside closed palm with natural gravity-pendulum sway!
  outQuat.setFromAxisAngle(_Y, yaw);
  const swingSign = socketId === SOCKET_HAND_R ? 1 : -1;
  _Q2.setFromAxisAngle(_Z, 0.12 * walkSwing * swingSign);
  outQuat.multiply(_Q2);
  outScale.set(sy, sy, sy);
  outMatrix.compose(outPos, outQuat, outScale);
  return outMatrix;
}

/**
 * Compute exact hand-anchored umbrella transform so the umbrella shaft sits inside the raised right hand.
 */
export function composeUmbrellaWorldMatrix(
  batHalf, clipA, phNow, clipB, clipBlend,
  upperClip, upperW, uTime, freqJitter, seed24, traitWord, ageBuildRain, slopePitch,
  agentX, agentY, agentZ, yaw, sx, sy, sz, umbAmount, sitAmount,
  outPos, outQuat, outScale, outMatrix
) {
  const uPh = upperClip > 0 ? computeBatUpperPhase(uTime, freqJitter, upperClip, seed24) : phNow;
  sampleBatSocketWorldInto(
    batHalf, SOCKET_HAND_R, clipA, phNow,
    agentX, agentY, agentZ, yaw,
    sx, sy, sz, _posTmp, null,
    upperClip, upperW, clipB, clipBlend, uPh,
    traitWord, ageBuildRain, slopePitch
  );
  // Umbrella shaft bottom in geometry is at y = -0.58; offset canopy center +0.54 m straight above raised palm!
  outPos.set(_posTmp[0], _posTmp[1] + (0.54 - sitAmount * 0.14) * sy, _posTmp[2]);
  outQuat.setFromAxisAngle(_Y, yaw);
  outScale.setScalar(umbAmount * sy);
  outMatrix.compose(outPos, outQuat, outScale);
  return outMatrix;
}

export { SOCKET_HAND_R, SOCKET_CHEST_SLING, SOCKET_SHOULDER_R };
