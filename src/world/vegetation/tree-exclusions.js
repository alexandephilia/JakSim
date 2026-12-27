import { Matrix4 } from 'three';
import { rectIndex } from './rect-index.js';

// The wind mapping owns the stable tree id, tile slot and overview slot.
// Test physical trees once, then invalidate all their representations together.
export function createTreeExclusions(trees, tiles, culled, inWater, nearDeck) {
  const zero = new Matrix4().makeScale(0, 0, 0);
  let checked = 0, deckCount = -1, lastRules = [], lastRects = [];

  return function update(rects, rules, decks) {
    const dirty = new Set(), removed = [];
    let count = 0;
    const newRules = rules.filter(fn => !lastRules.includes(fn));
    const changedRects = rects.filter((r, i) => {
      const old = lastRects[i];
      return !old || old[0] !== r[0] || old[1] !== r[1] || old[2] !== r[2] || old[3] !== r[3];
    });
    const allRects = rectIndex(rects);
    const addedRects = changedRects.length === rects.length ? allRects : rectIndex(changedRects);
    const decksChanged = deckCount !== decks;

    function hide(meshes, slot) {
      for (const mesh of meshes) {
        const matrix = mesh.instanceMatrix;
        const data = matrix?.array;
        // Wood/leaves and sometimes near/far share a buffer.
        if (!data || (data[slot * 16] === 0 && data[slot * 16 + 5] === 0)) continue;
        mesh.setMatrixAt(slot, zero);
        dirty.add(matrix);
        count++;
      }
    }

    for (const tile of tiles) {
      const revisit = decksChanged || newRules.length || changedRects.some(r =>
        r[0] <= tile.maxX && r[1] >= tile.minX && r[2] <= tile.maxZ && r[3] >= tile.minZ);
      for (const batch of tile.wind.values()) {
        const slots = batch.slots;
        if (!revisit && slots[slots.length - 2] < checked) continue;
        for (let i = 0; i < slots.length; i += 2) {
          const id = slots[i], fresh = id >= checked;
          if (!fresh && !revisit) continue;
          const tree = trees[id];
          if (!tree || culled.has(tree)) continue;
          const x = tree[0], z = tree[1], protectedTree = tree[5] === 2;
          const roof = Number.isFinite(tree[6]) && tree[6] > 1;
          // Water is immutable. Protected ground trees still cannot stand in it.
          let excluded = fresh && (!protectedTree || !roof) && inWater(x, z, 0.90);
          if (!excluded && !protectedTree) {
            excluded = (fresh ? allRects : addedRects)(x, z);
            const checks = fresh ? rules : newRules;
            for (let f = 0; !excluded && f < checks.length; f++) excluded = checks[f](x, z, tree);
            if (!excluded && (fresh || decksChanged)) excluded = nearDeck(x, z, tree);
          }
          if (!excluded) continue;
          culled.add(tree);
          removed.push(id);
          hide(batch.meshes, i / 2);
          hide(batch.city.meshes, slots[i + 1]);
        }
      }
    }
    for (const matrix of dirty) {
      matrix._uploaded = false;
      matrix.needsUpdate = true;
    }
    checked = trees.length;
    deckCount = decks;
    lastRules = rules.slice();
    lastRects = rects.map(r => [r[0], r[1], r[2], r[3]]);
    return { count, allRects, removed };
  };
}
