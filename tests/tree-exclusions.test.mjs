import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh } from 'three';
import { createTreeWind } from '../src/world/vegetation/tree-wind.js';
import { createTreeExclusions } from '../src/world/vegetation/tree-exclusions.js';

test('incremental exclusions match a full rescan across tile, shared, and overview slots', () => {
  const trees = [], wind = createTreeWind(), tiles = [], rects = [], rules = [];
  const expected = new Set();
  let waterChecks = 0, deckChecks = 0, decks = 1;
  const water = x => x % 13 === 0;
  const deck = (x, z) => z < decks;
  const update = createTreeExclusions(trees, tiles, wind.culled,
    x => { waterChecks++; return water(x); },
    (x, z) => { deckChecks++; return deck(x, z); });
  const overview = new InstancedMesh(undefined, undefined, 2000);
  wind.bindCity(0, [overview]);
  for (let i = 0; i < 4; i++) {
    const near = new InstancedMesh(undefined, undefined, 500);
    const far = i % 2 ? near : new InstancedMesh(undefined, undefined, 500);
    tiles.push({
      minX: i * 100, maxX: i * 100 + 99, minZ: 0, maxZ: 99,
      nearBySp: new Map([[0, { meshes: [near] }]]), farBySp: new Map([[0, { meshes: [far] }]]),
    });
  }
  function append(n) {
    for (let k = 0; k < n; k++) {
      const id = trees.length, i = id % tiles.length, tile = tiles[i];
      trees.push([100 * i + id * 7 % 100, id * 17 % 100, 0, 0, 1, id % 4, id % 3 ? 0 : 20]);
      wind.add(tile, 0, id, id);
      wind.bindTile(tile, 0);
    }
  }
  function compare() {
    for (const t of trees) {
      const [x, z] = t;
      if (t[6] <= 1 && water(x)) expected.add(t);
      if (t[5] === 2) continue;
      if (water(x) || deck(x, z) || rules.some(fn => fn(x, z)) ||
          rects.some(r => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3])) expected.add(t);
    }
    update(rects, rules, decks);
    for (const tile of tiles) {
      const batch = tile.wind.get(0);
      for (let i = 0; i < batch.slots.length; i += 2) {
        const tree = trees[batch.slots[i]], hidden = expected.has(tree);
        assert.equal(wind.culled.has(tree), hidden);
        for (const m of batch.meshes) assert.equal(m.instanceMatrix.array[i * 8] === 0, hidden);
        assert.equal(overview.instanceMatrix.array[16 * batch.slots[i + 1]] === 0, hidden);
      }
    }
  }
  append(1000);
  overview.instanceMatrix._uploaded = true;
  const version = overview.instanceMatrix.version;
  compare();
  assert.equal(overview.instanceMatrix._uploaded, false, 'pending culls must survive final CPU buffer release');
  assert.equal(overview.instanceMatrix.version, version + 1, 'mark a shared buffer dirty only once');
  overview.instanceMatrix._uploaded = true;
  const waterBefore = waterChecks, deckBefore = deckChecks;
  compare();
  assert.equal(overview.instanceMatrix._uploaded, true);
  assert.equal(overview.instanceMatrix.version, version + 1, 'clean passes must not trigger more uploads');
  rects.push([10, 35, 50, 99], { 0: 205, 1: 211, 2: 60, 3: 88 }, { x: 30, z: 32 });
  compare();
  rects[0][1] = 177;
  rules.push(x => x > 321);
  compare();
  assert.equal(waterChecks, waterBefore);
  assert.equal(deckChecks, deckBefore);
  append(400);
  compare();
  decks = 37;
  compare();
  assert.ok(deckChecks > deckBefore);
});
