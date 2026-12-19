#!/usr/bin/env node
/**
 * Offline HLOD Cell Granularity & Unified Complex Pilot Auditor (`scripts/audit-hlod-pilot.mjs`).
 *
 * Measures exact runtime `.put()` landmark cost per Stage-1 regional bundle, compares
 * `toolkit.js` `LMK_DETAIL` cell sizes against `PlaceStreamer` 420 m HLOD cell granularity,
 * and validates `sites/gambir-complex-pilot.json` schema completeness.
 * Pure Node ESM, strictly deterministic.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateComplexPilot(doc) {
  const errors = [];
  if (!doc || doc.schema !== 'jaksim.complex.v1') errors.push('schema must be jaksim.complex.v1');
  if (!Array.isArray(doc?.verifiedIds) || doc.verifiedIds.length === 0) errors.push('verifiedIds must be non-empty');
  if (!Array.isArray(doc?.boundsXZ) || doc.boundsXZ.length !== 4 || !doc.boundsXZ.every(Number.isFinite)) {
    errors.push('boundsXZ must be 4 finite numbers');
  }
  const gates = doc?.physical?.vehicleGates;
  if (!Array.isArray(gates) || gates.length < 7) errors.push('physical.vehicleGates must include all 7 verified Gambir gates');
  else {
    for (const g of gates) {
      if (!/^w\d{5,12}$/.test(g.wayId || '') || !Number.isFinite(g.x) || !Number.isFinite(g.z)) {
        errors.push(`invalid gate ${g?.id || '?'}`);
      }
      if (!g.compound || typeof g.compound !== 'string' || !g.name || typeof g.name !== 'string') {
        errors.push(`gate ${g?.id || '?'} missing compound/name`);
      }
    }
  }
  if (!Array.isArray(doc?.physical?.suppressedBarrierIds)) {
    errors.push('physical.suppressedBarrierIds must be an array');
  }
  const barriers = doc?.physical?.barriers;
  if (!Array.isArray(barriers) || barriers.length === 0) {
    errors.push('physical.barriers must be non-empty');
  } else {
    for (const b of barriers) {
      if (!Number.isFinite(b.ax) || !Number.isFinite(b.az) || !Number.isFinite(b.bx) || !Number.isFinite(b.bz)) {
        errors.push(`barrier ${b?.id || '?'} missing finite segment endpoints`);
      }
    }
  }
  if (!Array.isArray(doc?.physical?.walkableZones) || doc.physical.walkableZones.length === 0) {
    errors.push('physical.walkableZones must be non-empty');
  }
  if (!Array.isArray(doc?.semantic?.dropoffCanopies) || doc.semantic.dropoffCanopies.length < 2) {
    errors.push('semantic.dropoffCanopies must include east & west canopies');
  }
  if (!Array.isArray(doc?.semantic?.pedestrianEntrances) || doc.semantic.pedestrianEntrances.length === 0) {
    errors.push('semantic.pedestrianEntrances must be non-empty');
  }
  if (!(doc?.visual?.hlodCellSizeM === 420) || doc?.visual?.destructiblePromotesOnHazard !== true) {
    errors.push('visual must specify hlodCellSizeM=420 and destructiblePromotesOnHazard=true');
  }
  return { ok: errors.length === 0, errors };
}

function _collectStage1Imports(entryFile) {
  const set = new Set();
  if (!fs.existsSync(entryFile)) return set;
  const txt = fs.readFileSync(entryFile, 'utf8');
  const re = /from\s+['"]\.\/([^'"]+\.js)['"]/g;
  let m;
  while ((m = re.exec(txt)) !== null) set.add(m[1]);
  return set;
}

function main() {
  const centralSet = _collectStage1Imports('src/world/landmarks/stage1-central.js');
  const westSet = _collectStage1Imports('src/world/landmarks/stage1-west.js');
  const southSet = _collectStage1Imports('src/world/landmarks/stage1-south.js');

  const buckets = {
    central: { files: 0, lines: 0, kb: 0, puts: 0 },
    west: { files: 0, lines: 0, kb: 0, puts: 0 },
    south: { files: 0, lines: 0, kb: 0, puts: 0 },
    core_or_shared: { files: 0, lines: 0, kb: 0, puts: 0 },
  };

  const dir = 'src/world/landmarks';
  for (const fn of fs.readdirSync(dir)) {
    if (!fn.endsWith('.js')) continue;
    const full = path.join(dir, fn);
    const stat = fs.statSync(full);
    const txt = fs.readFileSync(full, 'utf8');
    const lines = txt.split('\n').length;
    const puts = (txt.match(/LMK\.put|\.put\(/g) || []).length;
    const inC = centralSet.has(fn), inW = westSet.has(fn), inS = southSet.has(fn);
    const key = (inC && !inW && !inS) ? 'central'
      : (inW && !inC && !inS) ? 'west'
      : (inS && !inC && !inW) ? 'south'
      : 'core_or_shared';
    buckets[key].files++;
    buckets[key].lines += lines;
    buckets[key].kb += stat.size / 1024;
    buckets[key].puts += puts;
  }

  const tk = fs.readFileSync('src/world/landmarks/toolkit.js', 'utf8');
  const detM = /const\s+DETAIL_CELL_M\s*=\s*(\d+)/.exec(tk);
  const detR = /const\s+DETAIL_CELL_R\s*=\s*(\d+)/.exec(tk);
  const detailCellM = detM ? Number(detM[1]) : 0;
  const detailCellR = detR ? Number(detR[1]) : 0;
  const macroDenseM = tk.includes('? 1024 : 1680') ? 1024 : 0;
  const macroNonDenseM = tk.includes('? 1024 : 1680') ? 1680 : 0;
  const sb = fs.readFileSync('src/world/landmarks/sign-atlas-batcher.js', 'utf8');
  const sbM = /const\s+CELL_M\s*=\s*(\d+)/.exec(sb);
  const signCellM = sbM ? Number(sbM[1]) : 0;
  const targetHlodM = 420;
  const pilot = JSON.parse(fs.readFileSync('sites/gambir-complex-pilot.json', 'utf8'));
  const pilotCheck = validateComplexPilot(pilot);

  const bcgSrc = fs.readFileSync('src/sim/spatial/barrier-compound-graph.js', 'utf8');
  const gdzSrc = fs.readFileSync('src/sim/traffic/parking/gambir-dropoff-zone.js', 'utf8');
  const bcgSingleSrc = bcgSrc.includes('gambir-complex-pilot.json');
  const gdzSingleSrc = gdzSrc.includes('gambir-complex-pilot.json');

  console.log('=== JakSim HLOD Cell & Unified Complex Pilot Audit ===');
  for (const [k, b] of Object.entries(buckets)) {
    console.log(`  ${k.padEnd(15)} : ${String(b.files).padStart(3)} files | ${String(b.lines).padStart(6)} L | ${b.kb.toFixed(1).padStart(7)} KB | ${String(b.puts).padStart(5)} .put()`);
  }
  console.log(`LMK macro cells: dense=${macroDenseM} m, non-dense=${macroNonDenseM} m`);
  console.log(`LMK_DETAIL cells: ${detailCellM} m (cellR=${detailCellR} m, ${((detailCellM / targetHlodM) ** 2).toFixed(1)}x area vs ${targetHlodM} m HLOD)`);
  console.log(`SignAtlas cells: ${signCellM} m (${((signCellM / targetHlodM) ** 2).toFixed(1)}x area vs ${targetHlodM} m HLOD)`);
  console.log(`Single-source pilot consumers: barrier-compound-graph=${bcgSingleSrc ? 'OK' : 'MISSING'}, gambir-dropoff-zone=${gdzSingleSrc ? 'OK' : 'MISSING'}`);
  console.log(`Pilot sites/gambir-complex-pilot.json: ${pilotCheck.ok ? 'VALID' : 'INVALID -> ' + pilotCheck.errors.join('; ')}`);
  if (!pilotCheck.ok || !bcgSingleSrc || !gdzSingleSrc || detailCellM !== targetHlodM || signCellM !== targetHlodM) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
