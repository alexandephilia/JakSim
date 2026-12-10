import * as THREE from 'three';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { createGroundGrammar } from './ground-grammar.js';
import {
  MAJAPAHIT_ISLAND_SEEDS,
  MAJAPAHIT_MEDIAN_BOUNDS,
  planMajapahitIsland,
  planMajapahitMedians,
  planBuswayMedianTrees,
  planMerdekaBaratNorthNose,
  computeMajapahitPlan,
} from '../vegetation/majapahit-plan.js';

export {
  MAJAPAHIT_ISLAND_SEEDS,
  MAJAPAHIT_MEDIAN_BOUNDS,
  planMajapahitIsland,
  planMajapahitMedians,
  planBuswayMedianTrees,
  planMerdekaBaratNorthNose,
  computeMajapahitPlan,
};

export function initMajapahitIslandPark(ctx) {
  const roadIntel = getRoadCorridorIntel(ctx);
  if (!roadIntel || typeof roadIntel.traceRoadIsland !== 'function') return;
  const gg = createGroundGrammar(ctx);
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];

  // Reuse the Stage-0 cached plan (0 ms) so Stage-0 trees and Stage-1 curbs/lawns/hedges share one exact geometry.
  const cached = ctx.state._majapahitPlan || computeMajapahitPlan(ctx.ROADS, roadIntel);
  if (!cached) return;
  const { islands, med, bwTrees, nose, treesEmittedStage0 } = cached;
  ctx.state._majapahitPlan = null;

  const medFid = ctx.addFeat ? ctx.addFeat('m', { id: 'majapahit_median', n: 'Median Jl. Majapahit', t: 'streetscape', h: 1 }, [-690, -1560], 8) : -1;
  for (const run of med.runs) gg.emitRaisedMedianStrip(run, { fid: medFid, yTop: 0.74 });
  if (!treesEmittedStage0) {
    for (const [x, z, sp, sc] of med.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4, 0.74]);
  }
  for (let h = 0; h < med.hedge.length; h++) {
    const [x, z] = med.hedge[h];
    const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    window.__EXTRA_SHRUBS.push([x, 0.74, z, q * 6.28, 1.35, 0.66, 1.25, 0.16 + q * 0.05, 0.4 + q * 0.08, 0.14]);
  }
  if (!treesEmittedStage0) {
    for (const [x, z, sp, sc] of bwTrees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4]);
    for (const [x, z, sp, sc] of nose.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4]);
  }
  for (let i = 0; i < nose.shrubs.length; i++) {
    const [x, z] = nose.shrubs[i];
    const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    const red = (i % 4) === 0;
    window.__EXTRA_SHRUBS.push([x, 0.24, z, q * 6.28, 1.55, 0.78, 1.45, red ? 0.40 + q * 0.06 : 0.16 + q * 0.05, red ? 0.13 : 0.40 + q * 0.08, red ? 0.10 : 0.14]);
  }
  for (const { seed, plan } of islands) {
    if (seed.kind === 'grove') {
      if (!treesEmittedStage0) {
        for (const [x, z, sp, sc] of plan.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4]);
      }
      continue;
    }
    const fid = ctx.addFeat ? ctx.addFeat('m', { id: seed.id, n: seed.n || seed.id, t: 'park', h: 1 }, [seed.x, seed.z], 8) : -1;
    const lawn = gg.emitTrafficIslandLawn(plan.island, { fid });
    if (plan.gore.length) {
      const P = [], c = plan.island.cell * 0.5 + 0.35, y = 0.45;
      for (const [x, z] of plan.gore) P.push(x - c, y, z - c, x - c, y, z + c, x + c, y, z + c, x - c, y, z - c, x + c, y, z + c, x + c, y, z - c);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      ctx.LMK.put(gg.matDriveAsphalt, g, fid, { keepMacro: true });
    }
    if (!lawn) continue;
    const y = lawn.yTop;
    if (!treesEmittedStage0) {
      for (const [x, z, sp, sc] of plan.trees) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.65, 4, y]);
    }
    for (let h = 0; h < plan.hedge.length; h++) {
      const [x, z] = plan.hedge[h];
      const q = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      const red = Math.floor(h / 14) % 3 !== 2;
      window.__EXTRA_SHRUBS.push([x, y, z, q * 6.28, 1.48, 0.7, 1.35, red ? 0.42 + q * 0.06 : 0.17, red ? 0.12 : 0.38 + q * 0.06, red ? 0.1 : 0.14]);
    }
  }
}
