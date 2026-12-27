import { createBoundedWorkerPool } from '../../core/world-streamer.js';
import { cleanFaceGroups, compactGeometry } from './face-dedup.js';

const MIN_TRIANGLES = 4096;
const BATCH_TRIANGLES = 65536;

function validMask(result, triangles, buildings) {
  const { stats, mask } = result || {};
  if (!(mask instanceof Uint8Array) || mask.length !== triangles || stats?.buildings !== buildings) return false;
  let count = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] > 1) return false;
    count += mask[i];
  }
  return count === stats.trisRemoved && count === stats.internalCulled + stats.coplanarCulled + stats.selfDupCulled;
}

export function createFaceStream(ctx, factory = () =>
  new Worker(new URL('../../workers/face-mask.worker.js', import.meta.url), { type: 'module' })) {
  let pool = null, stopped = false;
  const stats = { batches: 0, triangles: 0, fallbacks: 0 };

  function dispose() {
    stopped = true;
    pool?.dispose();
    pool = null;
  }

  function submit(rows, positions) {
    if (!pool) {
      pool = createBoundedWorkerPool(factory, { size: 1, maxQueue: 1 });
      if (!pool.size) {
        dispose();
        return null;
      }
      ctx.resources?.createScope('landmark-faces').trackCleanup(dispose);
      ctx._bootCleanups?.push(dispose);
    }
    return new Promise(resolve => {
      // A lost worker or missing reply must not strand activation behind the loader.
      const timer = setTimeout(dispose, 15000);
      pool.submit({ rows, positions }, {
        transfer: [rows.buffer, positions.buffer],
        bytes: rows.byteLength + positions.byteLength,
        onDone(result) {
          clearTimeout(timer);
          resolve(result);
        },
      });
    });
  }

  function* batch(groups, triangles, parts) {
    if (!stopped && triangles >= MIN_TRIANGLES && triangles <= BATCH_TRIANGLES * 2) {
      const rows = new Uint32Array(parts * 3);
      const positions = new Float32Array(triangles * 9);
      let row = 0, offset = 0;
      for (let i = 0; i < groups.length; i++) {
        for (const part of groups[i]) {
          const src = part.geo.attributes.position.array;
          rows[row++] = i;
          rows[row++] = part.roleRank;
          rows[row++] = src.length / 9;
          positions.set(src, offset);
          offset += src.length;
          if (row % 1536 === 0) yield;
        }
      }
      const pending = submit(rows, positions);
      const result = pending && (yield pending);
      if (validMask(result, triangles, groups.length)) {
        stats.batches++;
        stats.triangles += triangles;
        let start = 0, count = 0;
        for (const group of groups) {
          for (const { geo } of group) {
            const end = start + geo.attributes.position.count / 3;
            // Most parts have no removals. Skip allocating a view for them.
            for (let t = start; t < end; t++) {
              if (result.mask[t]) {
                compactGeometry(geo, result.mask.subarray(start, end));
                break;
              }
            }
            start = end;
            if ((++count & 255) === 0) yield;
          }
        }
        return result.stats;
      }
      stats.fallbacks++;
      dispose();
    }
    return yield* cleanFaceGroups(groups, true);
  }

  function* clean(byFid) {
    const total = { buildings: 0, internalCulled: 0, coplanarCulled: 0, selfDupCulled: 0, trisRemoved: 0 };
    const groups = [];
    let triangles = 0, parts = 0;
    function* drain() {
      const result = yield* batch(groups, triangles, parts);
      for (const key of Object.keys(total)) total[key] += result[key];
      for (const group of groups) group.length = 0;
      groups.length = triangles = parts = 0;
    }
    for (const grp of byFid.values()) {
      yield;
      let size = 0, packable = true;
      for (const { geo, roleRank } of grp) {
        const pos = geo.attributes.position;
        if (!(pos.array instanceof Float32Array) || pos.array.length !== pos.count * 3 || pos.array.length % 9 ||
            !Number.isInteger(roleRank) || roleRank < 0 || roleRank > 0xffffffff) packable = false;
        size += pos.array.length / 9;
      }
      // Never split a building across batches: sibling faces can occlude each other.
      if (groups.length && (!packable || triangles + size > BATCH_TRIANGLES)) yield* drain();
      groups.push(grp);
      triangles += packable ? size : 0;
      parts += grp.length;
      if (!packable) yield* drain();
    }
    if (groups.length) yield* drain();
    return total;
  }
  return { clean, dispose, stats };
}

export async function runFlush(steps, yieldFrame, budgetMs) {
  let deadline = performance.now() + budgetMs;
  let reply;
  for (;;) {
    const step = steps.next(reply);
    if (step.done) return step.value;
    reply = undefined;
    try {
      if (step.value) reply = await step.value;
      else if (yieldFrame && performance.now() >= deadline) await yieldFrame();
      else continue;
      deadline = performance.now() + budgetMs;
    } catch (error) {
      steps.return?.();
      throw error;
    }
  }
}
