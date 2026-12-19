import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createPedestrianPathPlanner } from '../src/sim/pedestrian/navigation/path-planner.js';
import { classifyOsmBuildings } from '../scripts/audit-osm-quarantine.mjs';

test('1. Tahap 1 bundle purge: dynamic site-cohorts, zero motion vendor, zero human shims & capped citizen seed', () => {
  const fm = fs.readFileSync(path.resolve('src/world/buildings/facade-modules.js'), 'utf8');
  assert.equal(/^\s*import\s+.*site-cohorts/m.test(fm), false, 'facade-modules.js must NOT statically import site-cohorts*.json');
  assert.ok(fm.includes("import('./site-cohorts.json'") && fm.includes("import('./site-cohorts-canonical.json'"), 'facade-modules.js must lazily import site-cohorts JSON');

  const hud = fs.readFileSync(path.resolve('src/ui/camera-picking-hud.js'), 'utf8');
  assert.equal(/from\s+['"]motion['"]/.test(hud), false, 'camera-picking-hud.js must NOT import motion (uses native WAAPI)');

  const life = fs.readFileSync(path.resolve('src/sim/trains-peds-life.js'), 'utf8');
  assert.ok(life.includes('Math.min(LIVING_DESKTOP_CITIZENS, 80000)'), 'trains-peds-life.js must cap live boot desktop ledger to <= 80000');
  assert.ok(life.includes('Math.min(LIVING_MOBILE_CITIZENS, 32000)'), 'trains-peds-life.js must cap live boot mobile ledger to <= 32000');
  assert.ok(life.split('\n').length <= 520, 'trains-peds-life.js must stay <= 520 lines');

  assert.equal(fs.existsSync(path.resolve('src/sim/human-sim.js')), false, 'dead shim human-sim.js must stay deleted');
  assert.equal(fs.existsSync(path.resolve('src/sim/human-presenter.js')), false, 'dead shim human-presenter.js must stay deleted');
});

test('2. path-planner beginTick(6) strictly caps real findPath calls per tick without inflating pathFails', () => {
  let calls = 0;
  const nav = {
    findPath(_sx, _sz, gx, gz, outX, outZ) {
      calls++;
      outX[0] = gx; outZ[0] = gz;
      return 1;
    },
  };
  const stats = { pathPlans: 0, pathFails: 0, adaptiveReplans: 0 };
  const planner = createPedestrianPathPlanner(nav, stats);
  planner.beginTick(6);

  let okCount = 0;
  for (let i = 0; i < 20; i++) {
    const h = { x: 0, z: 0, wpX: new Float64Array(64), wpZ: new Float64Array(64), wpLen: 0, wpIdx: 0 };
    if (planner.planPath(h, 10 + i, 10, 0)) okCount++;
  }
  assert.equal(calls, 6, 'findPath must never execute more than beginTick(6) per tick');
  assert.equal(okCount, 6);
  assert.equal(stats.pathFails, 0, 'budget-throttled requests must NOT inflate honest pathFails telemetry');
  assert.equal(planner.hasBudget(), false);

  planner.beginTick(6);
  assert.equal(planner.hasBudget(), true);
});

test('3. audit-osm-quarantine deterministically classifies all 6 evidence statuses with zero Math.random()', () => {
  const src = fs.readFileSync(path.resolve('scripts/audit-osm-quarantine.mjs'), 'utf8');
  assert.equal(/\bMath\.random\s*\(/.test(src), false, 'audit-osm-quarantine.mjs must not use Math.random()');

  const res = classifyOsmBuildings({
    roads: [{ id: 'r_main', w: 10, p: [-50, 0, 50, 0], c: 'primary' }],
    verifiedIds: new Set(['w_ver']),
    curatedCleanupIds: new Set(['w_cln']),
    corroboratedIds: new Set(['w_cor']),
    buildings: [
      { id: 'w_inv', r: [[0, 0, 2, 0, 2, 2]] },                                  // Invalid (< 10 m^2)
      { id: 'w_ver', r: [[0, 20, 20, 20, 20, 40, 0, 40]] },                     // Verified
      { id: 'w_cor', r: [[40, 20, 60, 20, 60, 40, 40, 40]] },                   // Corroborated
      { id: 'w_inf', r: [[80, 20, 100, 20, 100, 40, 80, 40]] },                 // Inferred
      { id: 'w_rd',  r: [[-5, -4, 5, -4, 5, 4, -5, 4]] },                       // Conflicting (road)
      { id: 'w_cln', r: [[120, 20, 140, 20, 140, 40, 120, 40]] },               // Conflicting (cleanup clash)
      { id: 'w_dup', r: [[42, 22, 58, 22, 58, 38, 42, 38]] },                   // Duplicate (>60% inside w_cor)
    ],
  });

  assert.equal(res.total, 7);
  assert.deepEqual(res.counts, {
    Verified: 1,
    Corroborated: 1,
    Inferred: 1,
    Conflicting: 2,
    Duplicate: 1,
    Invalid: 1,
  });
  assert.equal(res.quarantined, 4);
});
