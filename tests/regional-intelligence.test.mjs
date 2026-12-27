import assert from 'node:assert/strict';
import test from 'node:test';
import { createCitizenLedger } from '../src/sim/citizen-ledger.js';
import { CitywideAffordanceRegistry } from '../src/sim/citywide-world-intelligence.js';
import { createLocalCrowdNavigator } from '../src/sim/local-crowd-nav.js';
import { createNavWorldTiles } from '../src/sim/pedestrian/spatial/nav-field-tiles.js';
import { createPopulationField } from '../src/sim/population-field.js';
import { createRegionalIntelligence } from '../src/sim/regional-intelligence.js';

test('half-meter checks agree with point queries across tile seams and obstacle revisions', () => {
  const nav = createNavWorldTiles({
    WORLD_ANCHORS: { walkSurfaces: [{ x0: -145, x1: 145, z0: -275, z1: -235, y: .24 }] },
  });
  const x = new Float64Array(64), z = new Float64Array(64);
  for (const seam of [-128, 0, 128]) {
    const route = opts => {
      const n = nav.findPath(seam - 12, -256, seam + 12, -256, x, z, 64, opts);
      assert.ok(n > 0);
      return [x.slice(0, n), z.slice(0, n)];
    };
    const direct = route();
    assert.equal(direct[0].length, 1);
    nav.addDynamicBlockZone('wall', seam - 0.5, -259, seam + 0.5, -253);
    const detour = route();
    assert.ok(detour[0].length > 1);
    assert.deepEqual(detour, route({ penaltyFn: () => 0 }));
    for (let i = -32; i <= 32; i++) {
      const start = seam - 6, end = seam + 6, height = -256 + i / 4;
      for (const clearance of [0, 0.3, 0.7]) {
        let clear = true;
        for (let j = 0; j <= 24; j++) {
          const p = nav.sample(start + j / 2, height);
          if (!p.walkable || p.clearanceM < clearance) clear = false;
        }
        assert.equal(nav.isSegmentWalkable(start, height, end, height, true, clearance), clear);
      }
    }
    nav.removeDynamicBlockZone('wall');
    assert.deepEqual(route(), direct);
  }
});

test('regional anchors extend the live registry, preserve ids and release only excluded tree slots', () => {
  const registry = new CitywideAffordanceRegistry();
  registry.addAffordance({ osmId: 'home', kind: 'home', x: 150, z: -450 });
  const anchors = {
    walkSurfaces: [], seats: [], venues: [], interactions: [],
    halteDecks: [{ id: 'old', kind: 'disc', r: 2, cx: 10000, cz: 10000 }],
  };
  const trees = [[125.25, -489.25, 0, 0, 1, 0, .08]];
  const culled = new WeakSet();
  const ctx = {
    CITY_INTEL: registry, WORLD_ANCHORS: anchors, TREES: trees, treeWind: { culled },
    citizenLedger: createCitizenLedger({ registry, capacity: 100 }),
    populationField: createPopulationField().build(registry),
    localCrowdNav: createLocalCrowdNavigator({ maxAgents: 1, useWorker: false }),
  };
  const crowd = ctx.localCrowdNav;
  crowd.syncObstacles({ trees: { list: trees, culled } });
  const nav = ctx.navWorld = createNavWorldTiles(ctx);
  const refresh = createRegionalIntelligence(ctx);
  const bbox = { x0: 80, x1: 180, z0: -530, z1: -410 };
  const distant = nav.getTile(10, 10);
  assert.equal(nav.sample(124.25, -486.25).walkable, false);
  anchors.walkSurfaces.push({ x0: 100, x1: 155, z0: -508, z1: -444, y: .24 });
  anchors.seats.push({ x: 120, z: -480 });
  anchors.halteDecks.push({ id: 'late', kind: 'disc', r: 3, cx: 110, cz: -500, y: 1.15 });
  anchors.venues.push({ osmId: 'cafe', x: 121, z: -477, kind: 'cafe' });
  anchors.interactions.push({ x: 112, z: -489, kind: 'atm' });
  trees.push([125.25, -489.25, 0, 0, 1, 0, 15], [132.25, -484.25, 1]);
  assert.equal(refresh(bbox).addedCount, 2);
  assert.equal(registry.items[registry.byOsmId.get('late')].deckId, 1);
  assert.equal(nav.haltePortals[0].deckId, 1);
  assert.equal(ctx.populationField.nItems, registry.items.length);
  assert.equal(ctx.citizenLedger.count, 0, 'streaming does not fill unused citizen slots');
  assert.equal(nav.sample(124.25, -486.25).walkable, true);
  assert.equal(nav.sample(125.25, -489.25).walkable, false);
  assert.equal(nav.sample(132.25, -484.25).walkable, false);
  const seat = nav.verifiedSeats[0];
  seat.occ = 7;
  const count = crowd.obstacles.circleCount;
  assert.equal(refresh(bbox).addedCount, 0);
  assert.equal(crowd.obstacles.circleCount, count);
  assert.equal(registry.interactions.length, 1);
  assert.equal(nav.verifiedSeats.length, 1);
  assert.equal(seat.occ, 7);
  culled.add(trees[0]);
  refresh(bbox, [0]);
  assert.equal(nav.sample(125.25, -489.25).walkable, true, 'rooftop trunk must not block the ground');
  assert.equal(crowd.isStaticBlocked(125.25, .24, -489.25, .1, 0), false);
  assert.equal(crowd.isStaticBlocked(125.25, 15, -489.25, .1, 0), true);
  assert.strictEqual(nav.getTile(10, 10), distant);
});

function fixture(count) {
  const kinds = ['home', 'office', 'school', 'park', 'station', 'halte', 'mall', 'mosque'];
  return Array.from({ length: count }, (_, i) => ({
    kind: kinds[i % kinds.length], x: (i % 9 - 5) * 256, z: (i % 11 - 3) * 256,
    area: 600 + (i % 47), floors: i % 6 + 1,
  }));
}

test('incremental census and sliced gravity rows equal a full rebuild after damage, growth and interrupted work', () => {
  const items = fixture(1031), registry = { items: items.slice(0, 502) };
  const field = createPopulationField().build(registry);
  const clock = { hour: 9, dayMode: 'cfd', rainIntensity: 1 };
  field.buildStep(Infinity);
  field.onAffordanceDamaged(0, 3, 9, .1);
  const before = field.cellRes[0];
  field.update(clock);
  assert.ok(field.cellRes[0] < before);
  for (const end of [507, 514, 1031]) {
    registry.items.push(...items.slice(registry.items.length, end));
    field.onRegionLoaded();
    assert.equal(field.buildStep(0), false);
  }
  registry.items.push({ kind: 'office', x: 1500, z: -3200, area: 900, floors: 9 });
  field.onRegionLoaded();
  const reference = createPopulationField().build(registry);
  reference._gravity = null; // Direct hypot/exp path for comparison with the regular-grid table.
  reference.onAffordanceDamaged(0, 3, 9, .1);
  reference.flushDamage();
  reference.buildStep(Infinity);
  while (!field.buildStep(0));
  for (const f of [field, reference]) do { f.update(clock); } while (!f.referencePeak);
  for (const key of ['cellItems', 'cellStart', 'cellRes', 'cellIncome', 'cellAttr', 'cellTransit',
    'portalW', 'hubWeight', 'alive', 'displaced', 'casualties', 'rowDest', 'rowCdf', 'rowMeanDist',
    'resRowDest', 'resRowCdf', 'rowSplit', 'rowDur', 'depRate', 'cellFlow', 'inProgress', 'referencePeak']) {
    assert.deepEqual(field[key], reference[key], key);
  }
});

test('weekday reference sampling cannot change live trip choices on a rainy Sunday', () => {
  const field = createPopulationField().build({ items: fixture(400) });
  field.buildStep(Infinity);
  const clock = { hour: 9, dayMode: 'cfd', rainIntensity: 1 };
  field.update(clock);
  const trips = () => Array.from({ length: 100 }, (_, i) =>
    field.sampleDestination('car', 0, 0, 9, i / 100, .2, .99));
  const expected = trips();
  field.update({ hour: 8, dayMode: 'work' }, new Float32Array(field.inProgress.length));
  field.update(clock);
  assert.deepEqual(trips(), expected);
});
