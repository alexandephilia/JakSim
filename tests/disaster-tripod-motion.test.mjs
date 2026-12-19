import * as THREE from 'three';
import { createAlienIncursion } from '../src/disaster/alien-incursion.js';
import { createDebris } from '../src/disaster/debris.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createFractureLattice } from '../src/disaster/fracture-lattice.js';
import { createGranularMPM } from '../src/disaster/granular-mpm.js';
import { createTerrainEngine } from '../src/world/terrain-engine.js';
import { createTerrain } from '../src/disaster/terrain.js';
import { createSimulation } from '../src/disaster/simulation.js';
import { createMultiphysics } from '../src/disaster/multiphysics.js';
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

test('Breach follows surface contact and heavy slabs settle close to the seam with or without Rapier', async () => {
  const R = await import('@dimforge/rapier3d-compat');
  await R.init();
  for (const name of ['colossus', 'titan']) for (const rigid of [false, true]) {
    const world = rigid ? new R.World({ x: 0, y: -9.81, z: 0 }) : null;
    const ctx = { resources: createResourceRegistry(), getGroundY: () => 0 };
    const sim = { time: 0, debris: { getPhysicsWorld: () => ({ R, world }) } };
    const lattice = createFractureLattice(ctx, sim);
    let lat, peak = 0, bodyHits = 0;
    const contacts = new Set();
    try {
      const rig = createTripodEntity(ALIEN_PROFILES[name], { x: 0, z: 0 }, 9911, 0, {
        onFracture(st, x, z, radius, seed) {
          lat = lattice.spawnLattice(1, x, 0, z, radius, seed);
        },
        onSubsurfaceStep: (st, proxies, dt) => lattice.solveSubsurfaceContacts(1, proxies, dt),
        onLegBreach(st, i, x, y, z) {
          const leg = st.legs[i];
          assert.ok(!contacts.has(i) && leg.y >= y && leg.vy > 0);
          assert.equal(leg.x, x);
          assert.equal(leg.z, z);
          contacts.add(i);
        },
        onBodyBreach(st) {
          assert.equal(contacts.size, 3);
          assert.ok(st.legs.every(l => l.anchored));
          bodyHits++;
        },
      });
      for (let t = 0; t < 2400 && rig.state.phase !== 'ROAMING'; t++) {
        sim.time += 1 / 60;
        rig.step(1 / 60);
        world?.step();
        lattice.step(1 / 60);
        if (lat) for (const tile of lat.tiles) peak = Math.max(peak, tile.py);
      }
      assert.equal(bodyHits, 1);
      const free = lat.tiles.filter(t => t.detached);
      assert.ok(free.length >= 4 && free.every(t => !!t.body === rigid));
      assert.ok(peak > 0 && peak < 5, name + ' peak ' + peak);
      assert.ok(free.every(t => t.py < 2.5), name + ' suspended slab');
    } finally {
      lattice.dispose();
      world?.free();
    }
  }
});

test('Soil shears around rising proxies without accumulating vertical impulse', () => {
  const ctx = { resources: createResourceRegistry(), scene: new THREE.Scene(), getGroundY: () => 0 };
  const sim = { time: 0 };
  const soil = createGranularMPM(ctx, sim);
  try {
    soil.activateAt(0, 0, 0, 32, 'emergence');
    soil.injectBreakthroughSoil(0, 1, 0, 0, 14, 0, 8);
    const head = { x: 0, y: -10, z: 0, r: 28, vx: 0, vy: 120, vz: 0, pushing: true };
    soil.setEmergenceColliders({ head, legs: [] }, 1);
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      sim.time += 1 / 60;
      head.y += head.vy / 60;
      soil.step(1 / 60);
      soil.render();
      const mesh = ctx.scene.getObjectByName('disaster-granular-mpm');
      for (let j = 0; j < mesh.count; j++) peak = Math.max(peak, mesh.instanceMatrix.array[j * 16 + 13]);
    }
    assert.ok(peak > 0 && peak < 7, 'soil peak ' + peak);
  } finally {
    soil.dispose();
  }
});

test('Breach ejecta have limited launch energy and the large asphalt sheets fall under gravity', () => {
  const ctx = {
    resources: createResourceRegistry(), scene: new THREE.Scene(), U: {}, CFG: {},
    terrain: createTerrainEngine({ mode: 'flat' }), getGroundY: () => 0,
    analyticalPicker: { setSupportedHeight() {}, buildingsInBox: () => [] },
    inRing: () => false, waterSurfaces: [], fountainBasins: [],
  };
  const sim = createSimulation(ctx);
  const terrain = createTerrain(ctx, sim);
  const mp = createMultiphysics(ctx, sim);
  const debris = [];
  sim.debris = { spawn: part => debris.push(part) };
  try {
    for (const R of [48, 108]) {
      const x = -R * 6;
      terrain.emergenceBreach({ x, y: 0, z: 0, R, seed: R });
      assert.equal(mp.spawnEmergenceSlabs(x, 0, 0, R, R), 4);
    }
    assert.equal(debris.length, 32);
    for (const d of debris) {
      assert.ok(Number.isFinite(d.y) && d.vy > 0 && d.vy ** 2 / (2 * 9.81) < 2.6);
      assert.ok(d.vy * d.sy >= 1.19 && d.vy * d.sy <= 1.71);
    }
    const slabs = ctx.scene.children.filter(o => o.name === 'disaster-asphalt-slab');
    assert.ok(slabs.length);
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      sim.time += 1 / 60;
      mp.step(1 / 60);
      for (const slab of slabs) peak = Math.max(peak, slab.position.y);
    }
    assert.ok(peak > 0.6 && peak < 1.6);
    assert.ok(slabs.every(s => s.position.y < 0.4));
  } finally {
    ctx.resources.disposeAll();
  }
});

test('The motorized Titan cannot catapult soft asphalt or rigid tiles during the hoist', async () => {
  const terrain = createTerrainEngine({ mode: 'flat' });
  const ctx = {
    resources: createResourceRegistry(), scene: new THREE.Scene(), U: {}, CFG: {},
    terrain, getGroundY: (x, z) => terrain.getGroundY(x, z),
    analyticalPicker: { setSupportedHeight() {}, buildingsInBox: () => [], pickRay: () => [] },
    inRing: () => false, waterSurfaces: [], fountainBasins: [],
    SX0: -4450, SX1: 1185, SZ0: -1985, SZ1: 7150,
  };
  const sim = createSimulation(ctx);
  try {
    sim.install('terrain', createTerrain(ctx, sim));
    sim.install('debris', await createDebris(ctx, sim));
    sim.install('multiphysics', createMultiphysics(ctx, sim));
    sim.install('lattice', createFractureLattice(ctx, sim));
    sim.install('alien', createAlienIncursion(ctx, sim));
    assert.ok(sim.launch('titan', { x: 0, y: 0, z: 0 }, 5));
    const st = sim.alien.units[0].rig.state;
    let rigid = 0, flexible = 0;
    for (let tick = 0; tick < 2100 && st.phase !== 'ROAMING'; tick++) {
      sim.advanceFrame(1 / 60);
      for (const o of ctx.scene.children) {
        if (!o.visible) continue;
        if (o.name === 'disaster-fracture-slab') rigid = Math.max(rigid, o.position.y);
        if (o.name !== 'disaster-asphalt-slab') continue;
        // Soft bodies write world positions to the vertex buffer, leaving the root at zero.
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) flexible = Math.max(flexible, o.position.y + pos.getY(i));
      }
    }
    assert.equal(st.phase, 'ROAMING');
    assert.ok(sim.debris.stats().physicsReady && sim.lattice.stats().detached > 0);
    assert.ok(rigid > 0 && rigid < 15, 'rigid slab peak ' + rigid);
    assert.ok(flexible > 0 && flexible < 16, 'asphalt peak ' + flexible);
  } finally {
    sim.dispose();
  }
});
