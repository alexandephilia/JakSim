import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIEN_PROFILES } from '../src/disaster/alien-profiles.js';
import { createTripodEntity } from '../src/disaster/tripod-rig.js';

for (const name of ['colossus', 'titan']) {
  test(`${name}: planted gait, power cuts and a completed catch before toppling`, () => {
    for (const seed of [1, 5, 12]) {
      const strikes = [];
      for (const fps of [30, 60, 120]) {
        const profile = { ...ALIEN_PROFILES[name], lifetime: 46 };
        let firstStrike, catches = 0, relights = 0, struggle = 0, fall = 0;
        const rig = createTripodEntity(profile, { x: 0, y: 0, z: 0 }, seed, 0, {
          onFootContact({ vy }) {
            if (s.phase === 'ROAMING') firstStrike ??= -vy;
            if (s.deathStage === 'FAILED_RECOVERY') catches++;
          },
        });
        const s = rig.state;
        for (let t = 0; t < 110 * fps && !s.dead; t++) {
          const glow = s.coreGlow;
          const foot = s.legs[s.activeStepLeg];
          const lifting = foot?.cycle === 'LIFT' && foot.airFrac === 0;
          const y = foot?.y;
          rig.step(1 / fps);
          if (s.phase === 'ROAMING') {
            if (lifting) assert.ok((foot.y - y) * fps < 22, 'toe should ease off the ground');
            for (const leg of s.legs) {
              if (leg.anchored) assert.ok(leg.x === leg.lockX && leg.z === leg.lockZ);
            }
          }
          if (s.phase !== 'DYING') continue;
          if (s.deathStage === 'MOTOR_DYSFUNCTION' || s.deathStage === 'FAILED_RECOVERY') {
            struggle += 1 / fps;
            if (glow < 0.05 && s.coreGlow > 0.4) relights++;
          } else if (s.deathStage === 'IRREVERSIBLE_TOPPLING') {
            assert.equal(s.activeStepLeg, -1);
            fall += 1 / fps;
          }
        }
        assert.ok(firstStrike > 0 && s.dead && s.coreGlow === 0);
        assert.ok(struggle > 7 && fall > 2 && relights >= 3 && catches === 1,
          JSON.stringify({ seed, fps, struggle, fall, relights, catches }));
        strikes.push(firstStrike);
      }
      assert.ok(Math.max(...strikes) / Math.min(...strikes) < 1.05, `frame-dependent impact: ${strikes}`);
    }
  });
}
