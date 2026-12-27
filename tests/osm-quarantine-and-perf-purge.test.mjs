import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createPedestrianPathPlanner } from '../src/sim/pedestrian/navigation/path-planner.js';
import { classifyOsmBuildings } from '../scripts/audit-osm-quarantine.mjs';
import { validateComplexPilot } from '../scripts/audit-hlod-pilot.mjs';
import { VERIFIED_COMPOUND_GATES } from '../src/sim/spatial/barrier-compound-graph.js';
import { GAMBIR_DROPOFF_SPECS } from '../src/sim/traffic/parking/gambir-dropoff-zone.js';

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
    podiumTowerParts: 0,
  });
  assert.equal(res.quarantined, 4);
});

test('4. Tahap 2b: tower-on-podium protection, multipolygon self-dup guard, world-quarantine.json gate & Gambir Complex Pilot', () => {
  // Tower taller than podium must be preserved (`podiumTowerParts`), and same-id multipolygon pieces must never self-dup!
  const res = classifyOsmBuildings({
    roads: [],
    verifiedIds: new Set(['w_ver']),
    buildings: [
      { id: 'w_pod',   h: 20, lv: 5,  r: [[0, 0, 100, 0, 100, 100, 0, 100]] },
      { id: 'w_tower', h: 80, lv: 20, r: [[20, 20, 60, 20, 60, 60, 20, 60]] },
      { id: 'r_multi', h: 12, lv: 3,  r: [[200, 0, 260, 0, 260, 60, 200, 60]] },
      { id: 'r_multi', h: 12, lv: 3,  r: [[205, 5, 255, 5, 255, 55, 205, 55]] },
      { id: 'w_ver',   h: 10, lv: 2,  r: [[400, 0, 440, 0, 440, 40, 400, 40]] },
    ],
  });
  assert.equal(res.counts.podiumTowerParts, 1, 'tower sitting on podium must NOT be quarantined as duplicate');
  assert.equal(res.counts.Duplicate, 0, 'same-ID multipolygon relation parts must NOT self-duplicate');
  assert.equal(res.strictSuppressIds.includes('w_tower'), false);
  assert.equal(res.strictSuppressIds.includes('r_multi'), false);
  assert.equal(res.strictSuppressIds.includes('w_ver'), false);

  const qPath = path.resolve('src/world/buildings/world-quarantine.json');
  assert.ok(fs.existsSync(qPath), 'world-quarantine.json must exist');
  assert.ok(fs.statSync(qPath).size < 30 * 1024, 'world-quarantine.json must stay < 30 KB');
  const qDoc = JSON.parse(fs.readFileSync(qPath, 'utf8'));
  assert.equal(qDoc.version, 1);
  assert.ok(Array.isArray(qDoc.strictSuppressIds));

  const osmSrc = fs.readFileSync(path.resolve('src/world/buildings/osm-buildings.js'), 'utf8');
  assert.ok(osmSrc.includes("world-quarantine.json") && osmSrc.includes('QUARANTINE_SUPPRESS_IDS.has(r.id)'), 'osm-buildings.js must wire QUARANTINE_SUPPRESS_IDS');

  const pilot = JSON.parse(fs.readFileSync(path.resolve('sites/gambir-complex-pilot.json'), 'utf8'));
  const check = validateComplexPilot(pilot);
  assert.equal(check.ok, true, `gambir-complex-pilot.json invalid: ${check.errors.join(', ')}`);

  const hlodSrc = fs.readFileSync(path.resolve('scripts/audit-hlod-pilot.mjs'), 'utf8');
  assert.equal(/\bMath\.random\s*\(/.test(hlodSrc), false, 'audit-hlod-pilot.mjs must be strictly deterministic');
});

test('5. Tahap 2c: 420m LMK_DETAIL + SignAtlas cell split, dead vendor-motion cleanup & Gambir complex single-source parity', () => {
  const tk = fs.readFileSync(path.resolve('src/world/landmarks/toolkit.js'), 'utf8');
  const batches = fs.readFileSync(path.resolve('src/world/landmarks/landmark-batches.js'), 'utf8');
  assert.ok(batches.includes('const DETAIL_CELL_M = 420;'));
  assert.ok(batches.includes('const DETAIL_CELL_R = 340;'));
  assert.ok(tk.includes('const macroCellM = (canMergeSolid || canMergeSolidDS) ? 1024 : 1680;'), 'toolkit.js must preserve macroCellM for overview draw-call efficiency');
  const detailPushes = batches.match(/details\.push\([^\n]+/g) || [];
  assert.equal(detailPushes.length, 1, 'all detail and sign paths share one spatial registration');
  assert.ok(tk.includes('createLandmarkBatches(ctx, LMK_DETAIL'));
  for (const line of detailPushes) {
    assert.equal(line.includes('1680') || line.includes('cellR: 1200'), false, `stale large cell on LMK_DETAIL.push: ${line}`);
    assert.ok(line.includes('DETAIL_CELL_M') && line.includes('DETAIL_CELL_R'), `LMK_DETAIL.push must use DETAIL_CELL_M/R: ${line}`);
  }

  const sb = fs.readFileSync(path.resolve('src/world/landmarks/sign-atlas-batcher.js'), 'utf8');
  assert.ok(sb.includes('const CELL_M = 420;'), 'sign-atlas-batcher.js must declare CELL_M = 420');

  const vc = fs.readFileSync(path.resolve('vite.config.js'), 'utf8');
  assert.equal(vc.includes('vendor-motion'), false, 'vite.config.js must remove dead vendor-motion chunk rule');

  const pilot = JSON.parse(fs.readFileSync(path.resolve('sites/gambir-complex-pilot.json'), 'utf8'));
  const pilotGates = pilot.physical.vehicleGates;
  assert.equal(VERIFIED_COMPOUND_GATES.length, pilotGates.length, 'VERIFIED_COMPOUND_GATES length must match pilot JSON');
  for (let i = 0; i < pilotGates.length; i++) {
    assert.equal(VERIFIED_COMPOUND_GATES[i].id, pilotGates[i].id);
    assert.equal(VERIFIED_COMPOUND_GATES[i].wayId, pilotGates[i].wayId);
    assert.equal(VERIFIED_COMPOUND_GATES[i].compound, pilotGates[i].compound);
    assert.equal(VERIFIED_COMPOUND_GATES[i].name, pilotGates[i].name);
    assert.equal(VERIFIED_COMPOUND_GATES[i].x, pilotGates[i].x);
    assert.equal(VERIFIED_COMPOUND_GATES[i].z, pilotGates[i].z);
    assert.equal(VERIFIED_COMPOUND_GATES[i].role, pilotGates[i].role);
  }

  const pilotCanopies = pilot.semantic.dropoffCanopies;
  assert.equal(GAMBIR_DROPOFF_SPECS.length, pilotCanopies.length, 'GAMBIR_DROPOFF_SPECS length must match pilot JSON');
  for (let i = 0; i < pilotCanopies.length; i++) {
    assert.equal(GAMBIR_DROPOFF_SPECS[i].id, pilotCanopies[i].id);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].wayId, pilotCanopies[i].wayId);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].targetX, pilotCanopies[i].x);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].targetZ, pilotCanopies[i].z);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].plazaX, pilotCanopies[i].plazaX);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].plazaZ, pilotCanopies[i].plazaZ);
    assert.equal(GAMBIR_DROPOFF_SPECS[i].cap, pilotCanopies[i].capacity);
  }
});
