import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = path.join(ROOT, 'scripts/audit-world-reconstruction.mjs');
const REAL_ROOT = path.join(ROOT, '.cache/world-review');

function baseSnapshot(variant) {
  const world = [
    { k: 'meta', q: 0.5, slab: [-100, -100, 100, 100] },
    { k: 'b', id: 'w1', r: [[0, 0, 10, 0, 10, 10, 0, 10]], h: 10, hs: 0 },
    { k: 'r', id: 'r1', p: [0, 0, 10, 0, 20, 0], w: 6 },
  ];
  const inventory = [
    { index: 1, k: 'b', id: 'w1', expected: 'rev-b', status: 'Verified', reason: 'owned-site' },
    { index: 2, k: 'r', id: 'r1', expected: 'rev-r' },
  ];
  const revisions = [null, 'rev-b', 'rev-r'];
  const overlap = { checked: 1, previous: 0, confirmed: 0, additional: 0, small: 0, errors: 0 };
  const report = {
    variant,
    entities: 2,
    buildings: 1,
    counts: { Verified: 1 },
    roads: 1,
    vertices: 2,
    segments: 1,
    sharedSegments: 0,
    separatedCoordinates: 0,
    turns: 1,
    unresolvedTurns: 0,
    scheduled: 0,
    viaWayPaths: 0,
    surfaces: 1,
    junctionPatches: 0,
    overlap,
    pavement: { checked: 1, clipped: 0, shared: 0, ramps: 0, retried: 0, errors: [] },
    narrowWalkOnly: 0,
  };
  const coverage = {
    sourceCount: 1,
    accepted: 1,
    rejected: [],
    entityAccounting: {
      b: { source: 1, accepted: 1, retained: 1, generated: 0, generatedIds: [], rejected: 0 },
      r: { source: 1, accepted: 1, retained: 1, generated: 0, generatedIds: [], rejected: 0 },
    },
    revisions,
  };
  const curation = {
    report,
    inventory,
    graph: {
      nodes: [{ x: 0, z: 0 }, { x: 10, z: 0 }],
      edges: [{ a: 0, b: 1 }],
      ways: [{ id: 'r1' }],
      turns: [{ id: 't1', unresolved: false }],
      overlaps: [],
      separated: [],
    },
    atlas: { surfaces: [], junctions: [], lanes: [] },
    audit: { report: overlap, reviews: [], errors: [] },
    q: 0.5,
    footprints: [],
  };
  return { world, coverage, curation };
}

function writeSnapshot(root, variant, snapshot) {
  const suffix = variant === 'canonical' ? '-canonical' : '';
  fs.mkdirSync(root, { recursive: true });
  for (const name of ['world', 'coverage', 'curation']) {
    fs.writeFileSync(path.join(root, `${name}${suffix}.json.gz`), gzipSync(JSON.stringify(snapshot[name])));
  }
}

function makeRoot(t, variants = ['core', 'canonical']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'jaksim-world-gate-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const variant of variants) writeSnapshot(root, variant, baseSnapshot(variant));
  return root;
}

function runAudit(root, extra = []) {
  const result = spawnSync(process.execPath, [SCRIPT, '--root', root, '--json', ...extra], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  let json = null;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    // Structural CLI failures keep stdout empty and explain on stderr.
  }
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, json };
}

function addBuilding(snapshot, { id = 'w2', status = 'Conflicting', reason = 'road_area_overlap', hs = 0, heightSource } = {}) {
  const index = snapshot.world.length;
  snapshot.world.push({ k: 'b', id, r: [[20, 0, 30, 0, 30, 10, 20, 10]], h: 8, hs, ...(heightSource ? { heightSource } : {}) });
  snapshot.coverage.revisions.push(`rev-${id}`);
  snapshot.coverage.sourceCount++;
  snapshot.coverage.accepted++;
  snapshot.coverage.entityAccounting.b.source++;
  snapshot.coverage.entityAccounting.b.accepted++;
  snapshot.coverage.entityAccounting.b.retained++;
  snapshot.curation.inventory.push({ index, k: 'b', id, expected: `rev-${id}`, status, reason });
  snapshot.curation.report.entities++;
  snapshot.curation.report.buildings++;
  snapshot.curation.report.counts[status] = (snapshot.curation.report.counts[status] || 0) + 1;
}

test('audit passes a clean fixture in audit and release modes', (t) => {
  const root = makeRoot(t);
  const audit = runAudit(root);
  assert.equal(audit.status, 0, audit.stderr);
  assert.equal(audit.json.structuralOk, true);
  assert.equal(audit.json.releaseReady, true);
  assert.equal(audit.json.variants.core.blockers.total, 0);
  assert.equal(audit.json.variants.canonical.blockers.total, 0);

  const release = runAudit(root, ['--release', '--variant', 'core']);
  assert.equal(release.status, 0, release.stderr);
  assert.equal(release.json.ok, true);
  assert.equal(release.json.releaseReady, true);
});

test('audit reports admission and height blockers without structural failure; release mode exits 2', (t) => {
  const root = makeRoot(t, ['core']);
  const snapshot = baseSnapshot('core');
  addBuilding(snapshot, { id: 'w2', status: 'Conflicting', reason: 'road_area_overlap' });
  addBuilding(snapshot, { id: 'w3', status: 'Inferred', reason: 'geometry', hs: 2, heightSource: 'missing_procedural_estimate' });
  writeSnapshot(root, 'core', snapshot);

  const audit = runAudit(root, ['--variant', 'core']);
  assert.equal(audit.status, 0, audit.stderr);
  assert.equal(audit.json.structuralOk, true);
  assert.equal(audit.json.releaseReady, false);
  const blockers = audit.json.variants.core.blockers;
  assert.equal(blockers.admission.total, 1);
  assert.equal(blockers.admission.byStatus.Conflicting, 1);
  assert.equal(blockers.heightProvenance.count, 1);
  assert.equal(blockers.heightProvenance.bySource.missing_procedural_estimate, 1);
  assert.equal(blockers.total, 2);

  const release = runAudit(root, ['--release', '--variant', 'core']);
  assert.equal(release.status, 2, release.stderr);
  assert.equal(release.json.ok, false);
  assert.equal(release.json.releaseReady, false);
});

test('release gate blocks unresolved turns, overlap conflicts and shared road segments', (t) => {
  const root = makeRoot(t, ['core']);
  const snapshot = baseSnapshot('core');
  snapshot.curation.graph.turns.push({ id: 't2', unresolved: true });
  snapshot.curation.graph.overlaps.push([0, 1]);
  snapshot.curation.report.turns = 2;
  snapshot.curation.report.unresolvedTurns = 1;
  snapshot.curation.report.sharedSegments = 1;
  snapshot.curation.report.overlap.confirmed = 2;
  snapshot.curation.audit.report = { ...snapshot.curation.report.overlap };
  writeSnapshot(root, 'core', snapshot);

  const audit = runAudit(root, ['--variant', 'core']);
  assert.equal(audit.status, 0, audit.stderr);
  assert.equal(audit.json.variants.core.blockers.roads.total, 4);
  assert.equal(audit.json.variants.core.blockers.roads.unresolvedTurns, 1);
  assert.equal(audit.json.variants.core.blockers.roads.sharedSegments, 1);
  assert.equal(audit.json.releaseReady, false);

  const release = runAudit(root, ['--release', '--variant', 'core']);
  assert.equal(release.status, 2, release.stderr);
});

test('structural violations fail the audit with exit 1', async (t) => {
  await t.test('missing building status', (t) => {
    const root = makeRoot(t, ['core']);
    const snapshot = baseSnapshot('core');
    delete snapshot.curation.inventory[0].status;
    delete snapshot.curation.inventory[0].reason;
    writeSnapshot(root, 'core', snapshot);
    const audit = runAudit(root, ['--variant', 'core']);
    assert.equal(audit.status, 1);
    assert.ok(audit.json.structuralErrors.some((error) => error.code === 'building-status'));
  });

  await t.test('revision mismatch', (t) => {
    const root = makeRoot(t, ['core']);
    const snapshot = baseSnapshot('core');
    snapshot.coverage.revisions[1] = 'stale-revision';
    writeSnapshot(root, 'core', snapshot);
    const audit = runAudit(root, ['--variant', 'core']);
    assert.equal(audit.status, 1);
    assert.ok(audit.json.structuralErrors.some((error) => error.code === 'inventory-revision'));
  });

  await t.test('invalid height provenance', (t) => {
    const root = makeRoot(t, ['core']);
    const snapshot = baseSnapshot('core');
    snapshot.world[1].hs = 9;
    snapshot.world[1].heightSource = 'made_up_source';
    writeSnapshot(root, 'core', snapshot);
    const audit = runAudit(root, ['--variant', 'core']);
    assert.equal(audit.status, 1);
    const codes = audit.json.structuralErrors.map((error) => error.code);
    assert.ok(codes.includes('building-hs'));
    assert.ok(codes.includes('building-height-source'));
  });

  await t.test('report and graph count drift', (t) => {
    const root = makeRoot(t, ['core']);
    const snapshot = baseSnapshot('core');
    snapshot.curation.report.unresolvedTurns = 1;
    snapshot.curation.report.segments = 99;
    writeSnapshot(root, 'core', snapshot);
    const audit = runAudit(root, ['--variant', 'core']);
    assert.equal(audit.status, 1);
    const codes = audit.json.structuralErrors.map((error) => error.code);
    assert.ok(codes.includes('report-unresolved'));
    assert.ok(codes.includes('report-segments'));
  });

  await t.test('audit errors', (t) => {
    const root = makeRoot(t, ['core']);
    const snapshot = baseSnapshot('core');
    snapshot.curation.audit.errors.push({ id: 'w1', reason: 'fixture' });
    writeSnapshot(root, 'core', snapshot);
    const audit = runAudit(root, ['--variant', 'core']);
    assert.equal(audit.status, 1);
    assert.ok(audit.json.structuralErrors.some((error) => error.code === 'audit-errors'));
  });

  await t.test('missing candidate snapshot names the rebuild command', (t) => {
    const root = makeRoot(t, ['core']);
    const audit = runAudit(root, ['--variant', 'all']);
    assert.equal(audit.status, 1);
    assert.ok(audit.json.structuralErrors.some((error) => error.code === 'missing-snapshot' && /npm run curate:world/.test(error.message)));
  });
});

const hasRealSnapshots = ['core', 'canonical'].every((variant) => {
  const suffix = variant === 'canonical' ? '-canonical' : '';
  return ['world', 'coverage', 'curation'].every((name) => fs.existsSync(path.join(REAL_ROOT, `${name}${suffix}.json.gz`)));
});

test('real candidate snapshots pass structural audit and stay honest about release readiness', { skip: !hasRealSnapshots }, () => {
  const audit = runAudit(REAL_ROOT, ['--variant', 'all']);
  assert.equal(audit.status, 0, audit.stderr);
  assert.equal(audit.json.structuralOk, true);
  for (const variant of ['core', 'canonical']) {
    const result = audit.json.variants[variant];
    assert.equal(result.structuralOk, true);
    assert.ok(result.summary.buildings > 100000, `${variant}: expected full candidate building inventory`);
    assert.ok(result.summary.kinds.b === result.summary.buildings);
  }
  if (audit.json.releaseReady) {
    const release = runAudit(REAL_ROOT, ['--release', '--variant', 'all']);
    assert.equal(release.status, 0, release.stderr);
  } else {
    assert.ok(audit.json.blockerTotal > 0, 'a non-ready snapshot must report at least one blocker');
    const release = runAudit(REAL_ROOT, ['--release', '--variant', 'all']);
    assert.equal(release.status, 2, release.stderr);
    assert.equal(release.json.releaseReady, false);
  }
});
