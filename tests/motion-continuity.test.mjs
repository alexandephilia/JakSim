import test from 'node:test';
import assert from 'node:assert/strict';
import { TrafficInterpPool, VEH_KINEMATICS, advanceWheel, rollingDistance, stepVehicleKinematics } from '../src/sim/unified-agent-kernel.js';
import { CLIP_IDLE, CLIP_WALK, CLIP_STRIDE_CYCLE_M, CLIP_FALL_PRONE } from '../src/sim/human-rig-bat.js';
import { stepPhysicsGait, PRESENTER_WORLD_SCALE } from '../src/sim/pedestrian/locomotion/gait-physics.js';
import { poseAlpha, sampleGaitPhase } from '../src/sim/pedestrian/rendering/presenter.js';
import { stepCadence } from '../src/sim/pedestrian/locomotion/step-cadence.js';

test('cruise ticks conserve elapsed time and interpolate each step once across rate changes', () => {
  for (let id = 0; id < 12; id++) {
    const h = { id };
    let elapsed = 0, committed = 0, prior = 1;
    for (let i = 0; i < 720; i++) {
      const dt = 1 / [20, 15, 12, 20][Math.floor(i / 45) % 4];
      elapsed += dt;
      const phase = stepCadence(h, i, dt, i % 49 !== 0);
      if (!phase) committed += h._lastStepDt;
      else assert.equal(poseAlpha(phase, 0, h._posePeriod), prior);
      prior = poseAlpha(phase, 1, h._posePeriod);
      assert.ok(Math.abs(committed + h._macroDt - elapsed) < 1e-9);
    }
  }
});

test('one macro displacement plays once over four ticks, including a phase wrap', () => {
  for (let i = 0; i <= 64; i++) {
    const quarter = Math.min(3, i >> 4), alpha = i / 16 - quarter;
    const t = poseAlpha(quarter, alpha);
    assert.equal(t, i / 64);
    assert.equal(sampleGaitPhase(0.75, 0.25, t), (0.75 + t / 2) % 1);
    assert.equal(sampleGaitPhase(0.125, 0.875, t), 0.125 + 0.75 * t);
    assert.equal(poseAlpha(-1, alpha), alpha);
    assert.equal(poseAlpha(4, alpha), 1);
  }
});

test('first walking step uses committed travel, a finished fall never wraps upright', () => {
  const h = { clipA: CLIP_IDLE, clipB: CLIP_IDLE, speed: 1.4, scaleY: 1, animPhase: 0, propType: 0 };
  stepPhysicsGait(h, 0.05, { actualDs: 0.065 });
  assert.equal(h.clipB, CLIP_WALK);
  assert.ok(Math.abs(h.animPhase * CLIP_STRIDE_CYCLE_M[CLIP_WALK] * PRESENTER_WORLD_SCALE - 0.065) < 1e-7);
  h.speed = 0;
  for (let i = 0; i < 60; i++) {
    h.prevAnimPhase = h.animPhase;
    stepPhysicsGait(h, 0.05, { inDisaster: true, disasterPose: 'fall_prone' });
    assert.ok(h.animPhase >= h.prevAnimPhase);
  }
  assert.equal(h.clipA, CLIP_FALL_PRONE);
  assert.equal(sampleGaitPhase(h.prevAnimPhase, h.animPhase, 1), 1);
});

test('rolling distance follows the corrected chassis heading through wrap and ignores sideways pushes', () => {
  assert.equal(rollingDistance(0, 1, 0, 0, 0), 0);
  assert.equal(rollingDistance(-2, 0, Math.PI - 0.1, -Math.PI + 0.1, 0), 2);
  assert.ok(Math.abs(rollingDistance(2, 0, 0, 0, Math.atan(0.25)) - Math.hypot(2, 0.5)) < 1e-10);
});

test('wheels follow signed travel even past a half or whole turn in one tick', () => {
  const pool = new TrafficInterpPool(1), state = {}, out = {};
  for (const kin of [VEH_KINEMATICS.moto, VEH_KINEMATICS.car, VEH_KINEMATICS.bus]) {
    for (const distance of [0, 0.3, 1.6, 3.2, -0.3, -2.7]) {
      const prior = state.wheelPh;
      stepVehicleKinematics(state, 0, 12, 0, 0.08, kin, false, 0, null);
      assert.equal(state.wheelPh, prior);
      const delta = advanceWheel(state, kin, distance);
      pool.pWheel[0] = state.wheelPh - delta;
      pool.cWheel[0] = state.wheelPh;
      for (let i = 0; i <= 10; i++) {
        pool.sampleFrontInto(0, i / 10, out);
        assert.ok(Math.abs((out.wheel - pool.pWheel[0]) * kin.wheelR - distance * i / 10) < 1e-5);
      }
    }
  }
});
