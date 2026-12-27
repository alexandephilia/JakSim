import {validateReviews} from './world-compiler/validate-reviews.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const DEFAULT_ROOT = path.join(REPO_ROOT, '.cache/world-review');

const BUILDING_STATUS = {
  Verified: { admission: 'approved', reasons: ['owned-site'] },
  Corroborated: { admission: 'approved', reasons: ['name-or-source'] },
  Inferred: { admission: 'approved', reasons: ['geometry'] },
  Delegated: { admission: 'approved', reasons: ['held', 'roof-child'] },
  Uncertain: { admission: 'needs-review', reasons: ['podium-tower'] },
  Conflicting: {
    admission: 'needs-review',
    reasons: ['curated_cleanup_clash', 'road_centroid_overlap', 'road_area_overlap', 'verified_landmark_overlap'],
  },
  Invalid: { admission: 'rejected', reasons: ['invalid-ring', 'small-footprint'] },
  Duplicate: { admission: 'rejected', reasons: ['overlapping-footprint'] },
};
const BLOCKING_STATUSES = new Set(['Uncertain', 'Conflicting', 'Invalid', 'Duplicate']);
const HEIGHT_SOURCES = new Set([
  'exact_osm_height',
  'verified_overture_height',
  'inferred_osm_levels',
  'inferred_osm_levels_minlevel_conflict_repaired',
  'inferred_overture_floors',
  'heuristic_type_area_estimate',
  'missing_procedural_estimate',
  'legacy_compact_height_unprovenanced',
  'curated_bespoke_override',
  'curated_levels_estimate',
  'curated_bespoke_estimate',
  'procedural_roof_canopy_repair',
  'overture_enrichment_height',
  'estimated_seat_from_osm_layer_2',
]);
const ESTIMATE_ONLY_HEIGHTS = new Set([
  'missing_procedural_estimate',
  'heuristic_type_area_estimate',
  'legacy_compact_height_unprovenanced',
]);
const SAMPLE_LIMIT = 8;

function parseArgs(argv) {
  const opts = { release: false, json: false, variant: 'all', root: DEFAULT_ROOT };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--release') opts.release = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--variant') {
      const value = argv[++i];
      if (!value || !['core', 'canonical', 'all'].includes(value)) {
        throw Error('--variant expects core, canonical or all');
      }
      opts.variant = value;
    } else if (arg === '--root') {
      const value = argv[++i];
      if (!value) throw Error('--root expects a directory');
      opts.root = path.resolve(value);
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function readGzJson(file) {
  return JSON.parse(gunzipSync(fs.readFileSync(file)));
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function validRing(ring) {
  return Array.isArray(ring) && ring.length >= 6 && ring.length % 2 === 0 && ring.every(isFiniteNumber);
}

function variantFiles(root, variant) {
  const suffix = variant === 'canonical' ? '-canonical' : '';
  return {
    world: path.join(root, `world${suffix}.json.gz`),
    coverage: path.join(root, `coverage${suffix}.json.gz`),
    curation: path.join(root, `curation${suffix}.json.gz`),
  };
}

function auditVariant(root, variant) {
  const errors = [];
  const fail = (code, message) => errors.push({ code, message });
  const files = variantFiles(root, variant);
  const missing = Object.entries(files).filter(([, file]) => !fs.existsSync(file)).map(([, file]) => path.basename(file));
  if (missing.length) {
    fail('missing-snapshot', `${variant}: missing candidate snapshot files (${missing.join(', ')}). Run npm run curate:world first.`);
    return { variant, ready: false, structuralOk: false, errors, blockers: null };
  }

  let world, coverage, curation;
  try {
    world = readGzJson(files.world);
    coverage = readGzJson(files.coverage);
    curation = readGzJson(files.curation);
  } catch (err) {
    fail('unreadable-snapshot', `${variant}: failed to parse snapshot: ${err.message}`);
    return { variant, ready: false, structuralOk: false, errors, blockers: null };
  }

  if (!Array.isArray(world)) fail('world-shape', `${variant}: world snapshot must be an array`);
  if (!Array.isArray(coverage?.revisions)) fail('coverage-revisions-shape', `${variant}: coverage.revisions must be an array`);
  if (!Array.isArray(coverage?.rejected)) fail('coverage-rejected-shape', `${variant}: coverage.rejected must be an array`);
  if (!Array.isArray(curation?.inventory)) fail('inventory-shape', `${variant}: curation.inventory must be an array`);
  if (!curation?.report || typeof curation.report !== 'object') fail('report-shape', `${variant}: curation.report missing`);
  if (!curation?.graph || typeof curation.graph !== 'object') fail('graph-shape', `${variant}: curation.graph missing`);
  if (!curation?.audit || typeof curation.audit !== 'object') fail('audit-shape', `${variant}: curation.audit missing`);
  if (errors.length) return { variant, ready: false, structuralOk: false, errors, blockers: null };

  const report = curation.report;
  const graph = curation.graph;
  const audit = curation.audit;
  const inventory = curation.inventory;
  const revisions = coverage.revisions;
  const meta = world[0];

  if (meta?.k !== 'meta') fail('meta-missing', `${variant}: world row 0 must be the meta row`);
  if (!isFiniteNumber(meta?.q) || meta.q <= 0) fail('meta-quantum', `${variant}: meta.q must be a positive number`);
  if (!Array.isArray(meta?.slab) || meta.slab.length !== 4 || !meta.slab.every(isFiniteNumber)) {
    fail('meta-slab', `${variant}: meta.slab must be four finite numbers`);
  }
  if (Number.isFinite(meta?.q) && curation.q !== meta.q) {
    fail('quantum-mismatch', `${variant}: curation.q (${curation.q}) differs from world meta.q (${meta.q})`);
  }
  if (report.variant !== variant) fail('variant-mismatch', `${variant}: report.variant is ${JSON.stringify(report.variant)}`);

  if (revisions.length !== world.length) {
    fail('revision-length', `${variant}: coverage.revisions length ${revisions.length} differs from world length ${world.length}`);
  }

  const rejectedIds = new Set();
  for (const [i, item] of coverage.rejected.entries()) {
    if (!item || typeof item !== 'object') {
      fail('rejected-shape', `${variant}: rejected[${i}] is not an object`);
      continue;
    }
    if (!item.id || typeof item.id !== 'string') fail('rejected-id', `${variant}: rejected[${i}] lacks id`);
    if (!item.k || typeof item.k !== 'string') fail('rejected-kind', `${variant}: rejected[${i}] lacks k`);
    if (!item.reason || typeof item.reason !== 'string' || !item.reason.trim()) fail('rejected-reason', `${variant}: rejected[${i}] lacks reason`);
    if (!item.evidence || (typeof item.evidence !== 'object' && typeof item.evidence !== 'string')) {
      fail('rejected-evidence', `${variant}: rejected[${i}] lacks evidence`);
    }
    if (item.id) rejectedIds.add(item.id);
  }

  const accounting = coverage.entityAccounting;
  if (!accounting || typeof accounting !== 'object') {
    fail('accounting-missing', `${variant}: coverage.entityAccounting missing`);
  } else {
    for (const [kind, entry] of Object.entries(accounting)) {
      const numbers = ['source', 'accepted', 'retained', 'generated', 'rejected'].map((key) => entry?.[key]);
      if (!numbers.every((n) => Number.isFinite(n) && n >= 0)) {
        fail('accounting-numbers', `${variant}: entityAccounting.${kind} has non-numeric counts`);
        continue;
      }
      const [source, accepted, retained, generated, rejected] = numbers;
      if (source !== retained + rejected) {
        fail('accounting-source', `${variant}: ${kind} source ${source} !== retained ${retained} + rejected ${rejected}`);
      }
      if (accepted !== retained + generated) {
        fail('accounting-accepted', `${variant}: ${kind} accepted ${accepted} !== retained ${retained} + generated ${generated}`);
      }
      if (!Array.isArray(entry.generatedIds) || entry.generatedIds.length !== generated) {
        fail('accounting-generated', `${variant}: ${kind} generated ${generated} !== generatedIds length ${entry.generatedIds?.length}`);
      }
    }
    if (isFiniteNumber(accounting.b?.source) && coverage.sourceCount !== accounting.b.source) {
      fail('accounting-source-count', `${variant}: coverage.sourceCount ${coverage.sourceCount} !== building source ${accounting.b.source}`);
    }
  }

  const inventoryByIndex = new Map();
  for (const [position, item] of inventory.entries()) {
    if (!item || typeof item !== 'object') {
      fail('inventory-item', `${variant}: inventory[${position}] is not an object`);
      continue;
    }
    if (!Number.isInteger(item.index) || item.index < 0 || item.index >= world.length) {
      fail('inventory-index', `${variant}: inventory[${position}] has invalid index ${item.index}`);
      continue;
    }
    if (inventoryByIndex.has(item.index)) fail('inventory-duplicate-index', `${variant}: inventory index ${item.index} appears more than once`);
    inventoryByIndex.set(item.index, item);
    const row = world[item.index];
    if (row?.id !== item.id) fail('inventory-id', `${variant}: inventory[${position}] id ${item.id} !== world id ${row?.id}`);
    if (row?.k !== item.k) fail('inventory-kind', `${variant}: inventory[${position}] k ${item.k} !== world k ${row?.k}`);
    if (revisions[item.index] !== item.expected) {
      fail('inventory-revision', `${variant}: inventory[${position}] expected revision differs from coverage.revisions[${item.index}]`);
    }
  }

  let worldEntities = 0;
  let buildingCount = 0;
  let roadCount = 0;
  const statusCounts = {};
  const admissionBlockers = {};
  const blockerSamples = [];
  const heightCodes = {};
  const heightSources = {};
  const heightBlockers = { count: 0, bySource: {}, samples: [] };
  const kindCounts = {};

  for (const [index, row] of world.entries()) {
    if (!row || typeof row !== 'object') {
      fail('world-row', `${variant}: world[${index}] is not an object`);
      continue;
    }
    if (!row.k || typeof row.k !== 'string') {
      fail('world-row-kind', `${variant}: world[${index}] lacks kind`);
      continue;
    }
    kindCounts[row.k] = (kindCounts[row.k] || 0) + 1;
    const hasId = row.id != null;
    if (hasId) {
      worldEntities++;
      const item = inventoryByIndex.get(index);
      if (!item) {
        fail('inventory-missing', `${variant}: world[${index}] (${row.k} ${row.id}) has no inventory record`);
      } else if (item.id !== row.id || item.k !== row.k) {
        fail('inventory-mismatch', `${variant}: inventory index ${index} does not match world row ${row.k} ${row.id}`);
      }
    } else if (inventoryByIndex.has(index)) {
      fail('inventory-stray', `${variant}: inventory references world[${index}] without an id`);
    }

    if (row.k === 'b' || row.k === 'p') {
      const isBuilding = row.k === 'b';
      if (isBuilding) buildingCount++;
      if (!Array.isArray(row.r) || !row.r.length || !row.r.every(validRing)) {
        fail('building-ring', `${variant}: ${row.k} ${row.id ?? index} has an invalid ring`);
      }
      if (!isFiniteNumber(row.h) || row.h <= 0) {
        fail('building-height', `${variant}: ${row.k} ${row.id ?? index} has invalid height ${row.h}`);
      }
      if (![0, 1, 2, 3].includes(row.hs)) {
        fail('building-hs', `${variant}: ${row.k} ${row.id ?? index} has invalid hs ${row.hs}`);
      }
      if (row.heightSource !== undefined) {
        if (typeof row.heightSource !== 'string' || !HEIGHT_SOURCES.has(row.heightSource)) {
          fail('building-height-source', `${variant}: ${row.k} ${row.id ?? index} has unknown heightSource ${JSON.stringify(row.heightSource)}`);
        }
      }
      const hsKey = `hs:${row.hs}`;
      heightCodes[hsKey] = (heightCodes[hsKey] || 0) + 1;
      const source = row.heightSource || '(hs-mapping)';
      heightSources[source] = (heightSources[source] || 0) + 1;
      const estimate =
        row.hs === 2 ||
        ESTIMATE_ONLY_HEIGHTS.has(row.heightSource) ||
        (row.hs === 1 && row.heightSource === 'inferred_osm_levels_minlevel_conflict_repaired');
      if (estimate) {
        heightBlockers.count++;
        const bucket = row.heightSource || `hs:${row.hs}`;
        heightBlockers.bySource[bucket] = (heightBlockers.bySource[bucket] || 0) + 1;
        if (heightBlockers.samples.length < SAMPLE_LIMIT) {
          heightBlockers.samples.push({ id: row.id ?? null, k: row.k, hs: row.hs, heightSource: row.heightSource ?? null });
        }
      }
    }

    if (row.k === 'r') {
      roadCount++;
      if (!Array.isArray(row.p) || row.p.length < 4 || row.p.length % 2 || !row.p.every(isFiniteNumber)) {
        fail('road-geometry', `${variant}: road ${row.id ?? index} has invalid point list`);
      } else {
        for (let i = 2; i < row.p.length; i += 2) {
          if (row.p[i] === row.p[i - 2] && row.p[i + 1] === row.p[i - 1]) {
            fail('road-zero-segment', `${variant}: road ${row.id ?? index} has a zero-length segment`);
            break;
          }
        }
      }
    }

    if (row.k === 'b') {
      const item = inventoryByIndex.get(index);
      if (!item) continue;
      if (typeof item.status !== 'string' || typeof item.reason !== 'string' || !item.reason.trim()) {
        fail('building-status', `${variant}: building ${row.id} lacks an explicit classification status and reason`);
        continue;
      }
      const spec = BUILDING_STATUS[item.status];
      if (!spec) {
        fail('building-status-unknown', `${variant}: building ${row.id} has unknown status ${JSON.stringify(item.status)}`);
        continue;
      }
      if (!spec.reasons.includes(item.reason)) {
        fail('building-reason-unknown', `${variant}: building ${row.id} status ${item.status} has unknown reason ${JSON.stringify(item.reason)}`);
      }
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
      if (BLOCKING_STATUSES.has(item.status)) {
        admissionBlockers[item.status] = (admissionBlockers[item.status] || 0) + 1;
        if (blockerSamples.length < SAMPLE_LIMIT) {
          blockerSamples.push({ id: row.id, status: item.status, reason: item.reason, ref: item.ref ?? null });
        }
      }
    }
  }

  let inventoryEntities = 0;
  for (const item of inventory) {
    if (item && Number.isInteger(item.index) && world[item.index]?.id != null) inventoryEntities++;
  }
  if (worldEntities !== inventoryEntities) {
    fail('inventory-coverage', `${variant}: ${worldEntities} world rows carry ids but inventory covers ${inventoryEntities}`);
  }

  for (const status of Object.keys(BUILDING_STATUS)) {
    const reported = report.counts?.[status] ?? 0;
    const observed = statusCounts[status] ?? 0;
    if (reported !== observed) {
      fail('status-count', `${variant}: report.counts.${status} ${reported} !== observed ${observed}`);
    }
  }
  const countedBuildings = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
  if (countedBuildings !== buildingCount) {
    fail('status-total', `${variant}: classified buildings ${countedBuildings} !== building rows ${buildingCount}`);
  }
  if (report.buildings !== buildingCount) fail('report-buildings', `${variant}: report.buildings ${report.buildings} !== ${buildingCount}`);
  if (report.roads !== roadCount) fail('report-roads', `${variant}: report.roads ${report.roads} !== ${roadCount}`);
  if (report.entities !== inventory.length) fail('report-entities', `${variant}: report.entities ${report.entities} !== inventory ${inventory.length}`);

  if (!Array.isArray(graph.turns)) fail('graph-turns', `${variant}: graph.turns must be an array`);
  if (!Array.isArray(graph.edges)) fail('graph-edges', `${variant}: graph.edges must be an array`);
  if (!Array.isArray(graph.nodes)) fail('graph-nodes', `${variant}: graph.nodes must be an array`);
  if (!Array.isArray(graph.overlaps)) fail('graph-overlaps', `${variant}: graph.overlaps must be an array`);
  if (!Array.isArray(graph.separated)) fail('graph-separated', `${variant}: graph.separated must be an array`);

  if (Array.isArray(graph.turns)) {
    const unresolved = graph.turns.filter((turn) => turn?.unresolved).length;
    if (report.turns !== graph.turns.length) fail('report-turns', `${variant}: report.turns ${report.turns} !== ${graph.turns.length}`);
    if (report.unresolvedTurns !== unresolved) {
      fail('report-unresolved', `${variant}: report.unresolvedTurns ${report.unresolvedTurns} !== ${unresolved}`);
    }
  }
  if (Array.isArray(graph.edges) && report.segments !== graph.edges.length) {
    fail('report-segments', `${variant}: report.segments ${report.segments} !== ${graph.edges.length}`);
  }
  if (Array.isArray(graph.nodes) && report.vertices !== graph.nodes.length) {
    fail('report-vertices', `${variant}: report.vertices ${report.vertices} !== ${graph.nodes.length}`);
  }
  if (Array.isArray(graph.overlaps) && report.sharedSegments !== graph.overlaps.length) {
    fail('report-overlaps', `${variant}: report.sharedSegments ${report.sharedSegments} !== ${graph.overlaps.length}`);
  }
  if (Array.isArray(graph.separated) && report.separatedCoordinates !== graph.separated.length) {
    fail('report-separated', `${variant}: report.separatedCoordinates ${report.separatedCoordinates} !== ${graph.separated.length}`);
  }

  if (!Array.isArray(audit.errors)) fail('audit-errors-shape', `${variant}: audit.errors must be an array`);
  else if (audit.errors.length) fail('audit-errors', `${variant}: audit reports ${audit.errors.length} error(s)`);
  if (!Array.isArray(audit.reviews)) fail('audit-reviews-shape', `${variant}: audit.reviews must be an array`);
  const overlap = report.overlap;
  if (!overlap || typeof overlap !== 'object') {
    fail('overlap-report', `${variant}: report.overlap missing`);
  } else {
    for (const key of ['checked', 'confirmed', 'additional', 'small', 'errors']) {
      if (!Number.isFinite(overlap[key])) fail('overlap-numbers', `${variant}: report.overlap.${key} is not numeric`);
    }
    if (overlap.errors > 0) fail('overlap-errors', `${variant}: overlap audit reports ${overlap.errors} error(s)`);
    if (audit.report && JSON.stringify(audit.report) !== JSON.stringify(overlap)) {
      fail('overlap-drift', `${variant}: report.overlap differs from audit.report`);
    }
  }
  if (audit.reviews?.length || overlap?.laneIntrusions !== undefined) {
    try { validateReviews(world, coverage, curation); }
    catch (error) { fail('review-evidence', variant + ' ' + error.message); }
  }
  const pavement = report.pavement;
  if (!pavement || typeof pavement !== 'object') {
    fail('pavement-report', `${variant}: report.pavement missing`);
  } else {
    if (!Array.isArray(pavement.errors)) fail('pavement-errors-shape', `${variant}: report.pavement.errors must be an array`);
    else if (pavement.errors.length) fail('pavement-errors', `${variant}: pavement audit reports ${pavement.errors.length} error(s)`);
  }

  const structuralOk = errors.length === 0;
  const unresolvedTurns = Array.isArray(graph.turns) ? graph.turns.filter((turn) => turn?.unresolved).length : 0;
  const sharedSegments = Array.isArray(graph.overlaps) ? graph.overlaps.length : 0;
  const admissionTotal = Object.values(admissionBlockers).reduce((sum, n) => sum + n, 0);
  const overlapTotal = (overlap?.confirmed ?? 0) + (overlap?.additional ?? 0);
  const blockerCount = admissionTotal + overlapTotal + sharedSegments + unresolvedTurns + heightBlockers.count;
  const blockers = {
    admission: { total: admissionTotal, byStatus: admissionBlockers, samples: blockerSamples },
    roads: {
      confirmedOverlaps: overlap?.confirmed ?? 0,
      additionalOverlaps: overlap?.additional ?? 0,
      smallOverlaps: overlap?.small ?? 0,
      sharedSegments,
      unresolvedTurns,
      total: overlapTotal + sharedSegments + unresolvedTurns,
    },
    heightProvenance: heightBlockers,
    total: blockerCount,
  };

  return {
    variant,
    structuralOk,
    ready: structuralOk && blockerCount === 0,
    errors,
    blockers,
    summary: {
      entities: inventory.length,
      buildings: buildingCount,
      roads: roadCount,
      kinds: kindCounts,
      statuses: statusCounts,
      rejectionRecords: coverage.rejected.length,
      turns: Array.isArray(graph.turns) ? graph.turns.length : 0,
      unresolvedTurns,
      sharedSegments,
      overlap: overlap
        ? { checked: overlap.checked, confirmed: overlap.confirmed, additional: overlap.additional, small: overlap.small, errors: overlap.errors }
        : null,
      pavement: pavement ? { checked: pavement.checked, errors: pavement.errors?.length ?? null } : null,
      heightCodes,
      heightSources,
    },
  };
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  if (opts.help) {
    console.log('Usage: node scripts/audit-world-reconstruction.mjs [--release] [--variant core|canonical|all] [--root DIR] [--json]');
    console.log('Structural failures exit 1. In --release mode, unresolved admission blockers exit 2.');
    return;
  }
  const variants = opts.variant === 'all' ? ['core', 'canonical'] : [opts.variant];
  const results = {};
  for (const variant of variants) {
    results[variant] = auditVariant(opts.root, variant);
  }
  const structuralErrors = Object.entries(results).flatMap(([variant, result]) =>
    result.errors.map((error) => ({ variant, ...error }))
  );
  const structuralOk = structuralErrors.length === 0;
  const releaseReady = structuralOk && Object.values(results).every((result) => result.ready);
  const blockerTotal = Object.values(results).reduce((sum, result) => sum + (result.blockers?.total ?? 0), 0);
  const report = {
    mode: opts.release ? 'release' : 'audit',
    variant: opts.variant,
    root: opts.root,
    ok: structuralOk && (!opts.release || releaseReady),
    structuralOk,
    releaseReady,
    structuralErrors,
    blockerTotal,
    variants: results,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`World reconstruction audit (${report.mode}, variant ${report.variant})`);
    console.log(`Snapshot root: ${report.root}`);
    for (const [variant, result] of Object.entries(results)) {
      if (!result.structuralOk) {
        console.log(`\n[${variant}] STRUCTURAL FAIL (${result.errors.length} error(s))`);
        for (const error of result.errors.slice(0, 20)) console.log(`  - ${error.code}: ${error.message}`);
        if (result.errors.length > 20) console.log(`  - ... ${result.errors.length - 20} more`);
        continue;
      }
      const b = result.blockers;
      const s = result.summary;
      console.log(`\n[${variant}] structural: PASS | release-ready: ${result.ready ? 'YES' : 'NO'}`);
      console.log(`  entities ${s.entities} | buildings ${s.buildings} | roads ${s.roads} | rejection records ${s.rejectionRecords}`);
      console.log(`  statuses ${JSON.stringify(s.statuses)}`);
      console.log(`  turns ${s.turns} | unresolved ${s.unresolvedTurns} | shared road segments ${s.sharedSegments}`);
      console.log(`  overlaps checked ${s.overlap.checked} | confirmed ${s.overlap.confirmed} | additional ${s.overlap.additional} | small ${s.overlap.small} | errors ${s.overlap.errors}`);
      console.log(`  admission blockers ${b.admission.total} ${JSON.stringify(b.admission.byStatus)}`);
      console.log(`  height provenance blockers ${b.heightProvenance.count} ${JSON.stringify(b.heightProvenance.bySource)}`);
      console.log(`  blocker total ${b.total}`);
      if (b.admission.samples.length) {
        console.log(`  admission samples: ${b.admission.samples.map((x) => `${x.id}:${x.status}:${x.reason}`).join(', ')}`);
      }
    }
    if (!structuralOk) {
      console.log('\nResult: FAIL (structural violations). Candidate geometry is not admissible.');
    } else if (opts.release) {
      console.log(releaseReady ? '\nResult: PASS (all variants satisfy the release gate).' : `\nResult: FAIL (release gate red; ${blockerTotal} blocker(s) remain). The live atlas stays authoritative.`);
    } else {
      console.log(`\nResult: PASS (structural audit clean). Admission blockers remain: ${blockerTotal}. Release gate: ${releaseReady ? 'green' : 'red'}.`);
    }
  }

  if (!structuralOk) process.exit(1);
  if (opts.release && !releaseReady) process.exit(2);
}

main();
