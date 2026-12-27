import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

// Run wall-clock budgets outside the parallel world compilers and city soaks.
const timed = new Set([
  // Regional activation has a per-pump deadline. The full-city corridor
  // pass also measures elapsed time against an explicit frame budget.
  'architecture-presentation.test.mjs', 'corridor-ownership.test.mjs',
  'disaster-alien-v4.test.mjs', 'gambir-clean-human-sim.test.mjs', 'human-rig-nav.test.mjs',
  'population-field.test.mjs', 'sim-property-invariants.test.mjs',
  'unified-living-world-engine.test.mjs', 'urban-life-occupancy.test.mjs',
  'urban-world-core.test.mjs', 'vehicle-spatial-physics.test.mjs',
]);
const files = readdirSync('tests').filter(f => f.endsWith('.test.mjs')).sort();
for (const isolated of [true, false]) {
  const batch = files.filter(f => timed.has(f) === isolated).map(f => `tests/${f}`);
  if (!batch.length) continue;
  const args = ['--test', ...process.argv.slice(2)];
  if (isolated) args.push('--test-concurrency=1');
  const result = spawnSync(process.execPath, [...args, ...batch], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.signal) process.exit(1);
  if (result.status) process.exitCode = result.status;
}
