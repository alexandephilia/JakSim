import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MAX_AGENTS_BYTES = 16384; // Keep well below ~24 KB harness truncation ceilings.

test('AGENTS.md stays within 16 KB truncation budget and carries core sandbox world constitution', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'AGENTS.md'));
  assert.ok(
    buf.byteLength <= MAX_AGENTS_BYTES,
    `AGENTS.md is ${buf.byteLength} bytes (limit ${MAX_AGENTS_BYTES}); move deep detail into docs/ playbooks so harnesses never truncate it`
  );
  const src = buf.toString('utf8');
  assert.match(src, /Persistent Agent-Based Urban Life Simulation/);
  assert.match(src, /Activity-Based Mobility Simulation/);
  assert.match(src, /one authoritative world state/i);
  assert.match(src, /Sandbox Destruction Doctrine/);
  assert.match(src, /Zero Decorative Movement/);
  assert.match(src, /Sandbox World is the only world model/);
  assert.match(src, /Cinematic Miniature is presentation language only/);
  assert.match(src, /npm test && npm run audit:perf && npm run audit:geo && npm run audit:world && npm run build/);
  assert.doesNotMatch(src, /\bcomplimentary\b/i, 'use complementary, not complimentary');
  for (const rule of [
    'Four-layer geography, fail closed',
    'Topology-first roads',
    'Building QC',
    'Height provenance',
    'Object provenance',
    'Deterministic seeds',
    'Simulation LOD',
    'Fixed-step time scaling',
    'Persistent destruction',
    'Event-driven emergence',
    'Verified-vs-target status',
  ]) {
    assert.ok(src.includes(rule), `AGENTS.md missing hard rule: ${rule}`);
  }
});

test('CLAUDE.md stays retired and all routed contract docs/scripts exist', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'CLAUDE.md')), false, 'CLAUDE.md stays deleted; AGENTS.md is the single constitution');

  const requiredFiles = [
    'docs/jaksim-contract.md',
    'docs/world-reconstruction.md',
    'docs/simulation-architecture.md',
    'docs/world-reactivity-architecture.md',
    'docs/reconstruction-playbook.md',
    'docs/site-reconstruction.md',
    'docs/disaster-contract.md',
    'docs/research/_TEMPLATE.md',
    'scripts/audit-world-reconstruction.mjs',
  ];
  const agents = read('AGENTS.md');
  for (const rel of requiredFiles) {
    assert.ok(agents.includes(rel), `AGENTS.md router must reference ${rel}`);
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `routed doc/script missing: ${rel}`);
  }
  assert.match(agents, /npm run audit:world/);
  assert.match(agents, /npm run audit:world:release/);

  // Verify every explicit scripts/*.mjs reference in AGENTS.md exists on disk.
  for (const m of agents.matchAll(/`(scripts\/[a-z0-9._/-]+\.mjs)`/gi)) {
    assert.ok(fs.existsSync(path.join(ROOT, m[1])), `AGENTS.md references missing script: ${m[1]}`);
  }
  // Verify every explicit non-template docs/*.md reference in AGENTS.md exists on disk.
  for (const m of agents.matchAll(/`(docs\/[a-zA-Z0-9._/-]+\.md)`/g)) {
    if (m[1].includes('<')) continue;
    assert.ok(fs.existsSync(path.join(ROOT, m[1])), `AGENTS.md references missing doc: ${m[1]}`);
  }
});

test('contract docs and README retire the diorama world-model term', () => {
  const files = [
    'AGENTS.md',
    'README.md',
    'docs/jaksim-contract.md',
    'docs/world-reconstruction.md',
    'docs/cinematic-miniature.md',
    'docs/simulation-architecture.md',
    'docs/world-reactivity-architecture.md',
    'docs/disaster-contract.md',
  ];
  for (const rel of files) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `contract doc missing: ${rel}`);
    assert.doesNotMatch(read(rel), /diorama/i, `${rel} still uses retired world-model terminology`);
  }
  const contract = read('docs/jaksim-contract.md');
  assert.match(contract, /Sandbox World/);
  assert.match(contract, /Cinematic Miniature/);
  for (const phrase of ['One street, one clock', 'Simulation LOD (hard rule)', 'Persistent destruction', 'Emergent urban behaviour', 'Contract gates']) {
    assert.ok(contract.includes(phrase), `jaksim-contract.md missing section: ${phrase}`);
  }
});

test('docs/world-reconstruction.md defines layers, admission, height provenance and honest baseline', () => {
  const wr = read('docs/world-reconstruction.md');
  for (const phrase of [
    'Four-layer authority (fail closed)',
    'Candidate snapshot schemas',
    'Building classification and admission',
    'Height provenance',
    'Road topology first',
    'Mechanical gates',
    'Release status',
  ]) {
    assert.ok(wr.includes(phrase), `world-reconstruction.md missing section: ${phrase}`);
  }
  for (const status of ['Verified', 'Corroborated', 'Inferred', 'Delegated', 'Uncertain', 'Conflicting', 'Invalid', 'Duplicate']) {
    assert.ok(wr.includes(`\`${status}\``), `world-reconstruction.md missing status: ${status}`);
  }
  for (const reason of [
    'owned-site', 'name-or-source', 'geometry', 'held', 'roof-child',
    'podium-tower', 'curated_cleanup_clash', 'road_centroid_overlap',
    'road_area_overlap', 'verified_landmark_overlap', 'invalid-ring',
    'small-footprint', 'overlapping-footprint',
  ]) {
    assert.ok(wr.includes(`\`${reason}\``), `world-reconstruction.md missing classification reason: ${reason}`);
  }
  for (const phrase of ['Approved', 'Needs review', 'Rejected']) {
    assert.ok(wr.includes(phrase), `world-reconstruction.md missing admission label: ${phrase}`);
  }
  for (const source of [
    'exact_osm_height', 'verified_overture_height', 'inferred_osm_levels',
    'heuristic_type_area_estimate', 'missing_procedural_estimate',
    'legacy_compact_height_unprovenanced', 'curated_bespoke_override',
  ]) {
    assert.ok(wr.includes(source), `world-reconstruction.md missing height provenance source: ${source}`);
  }
  assert.match(wr, /live atlas remains authoritative/i);
  assert.match(wr, /audit:world:release.*red|red.*live atlas/i);
});

test('package.json wires world reconstruction audit gates and check chain', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['audit:world'], 'node scripts/audit-world-reconstruction.mjs');
  assert.equal(pkg.scripts['audit:world:release'], 'node scripts/audit-world-reconstruction.mjs --release --variant all');
  assert.match(pkg.scripts.check, /npm run audit:world/);
  assert.match(pkg.scripts.check, /npm test && npm run audit:perf && npm run audit:geo && npm run audit:world && npm run build/);
});

test('docs/simulation-architecture.md defines 6-field activity contract, 12 affordances, and target-spec honesty label', () => {
  const sim = read('docs/simulation-architecture.md');
  assert.match(sim, /6-Field Activity Contract/);
  assert.match(sim, /Citizen #08421/);
  assert.match(sim, /NOT a Current Runtime Trace/);
  for (const env of [
    'Taman', 'GBK', 'CFD', 'Trotoar', 'Cafe & Restoran', 'Mall',
    'Terminal', 'Halte TransJakarta', 'Stasiun', 'Parkiran', 'Perkantoran', 'Perumahan',
  ]) {
    assert.ok(sim.includes(env), `simulation-architecture.md missing affordance environment: ${env}`);
  }
});

test('docs/reconstruction-playbook.md covers 6 scales, tiered sources, fallbacks, and zero-unclassified-terrain', () => {
  const pb = read('docs/reconstruction-playbook.md');
  assert.match(pb, /Zero-Unclassified-Terrain Rule/);
  assert.match(pb, /Google Maps Satellite/);
  assert.match(pb, /Google Maps Street View/);
  assert.match(pb, /Mapillary/);
  assert.match(pb, /Overture Maps/);
  assert.match(pb, /Never bypass a CAPTCHA/i);
  assert.doesNotMatch(pb, /(?<!not "|not ')complimentary/i, 'use complementary, not complimentary');
  for (const scale of ['Object Scale', 'Property Scale', 'Environmental Scale', 'Complex Scale', 'Corridor & Network Scale', 'District Scale']) {
    assert.ok(pb.includes(scale), `reconstruction-playbook.md missing ${scale}`);
  }
});

test('docs/world-reactivity-architecture.md covers unified reactivity, 6 responders, archetypes, 3-tier physics, and 7-step roadmap', () => {
  const wr = read('docs/world-reactivity-architecture.md');
  assert.match(wr, /Unified World Reactivity & Destruction Engine/);
  assert.match(wr, /incremental architectural migration/i);
  assert.match(wr, /Physical Archetype Registry/);
  assert.match(wr, /Adaptive Multi-Fidelity Physics/);
  assert.match(wr, /Full Physical/);
  assert.match(wr, /Approximate Physical/);
  assert.match(wr, /Logical Only/);
  assert.match(wr, /no full-city FEA/i);
  for (const sys of ['Structural', 'Rigid Body', 'Vegetation', 'Human', 'Vehicle', 'Infrastructure']) {
    assert.ok(wr.includes(sys), `world-reactivity-architecture.md missing responder: ${sys}`);
  }
  for (const step of [
    'World Entity Registry',
    'Physical Archetype Registry',
    'Unified Hazard & Reactivity Kernel',
    'Physical Response Systems',
    'Systemic Aftermath',
    'Persistence & Recovery',
    'Sandbox Interaction Layer',
  ]) {
    assert.ok(wr.includes(step), `world-reactivity-architecture.md missing roadmap step: ${step}`);
  }
});

test('repo root contains no stray markdown files outside tool-required allowlist', () => {
  const allowed = new Set(['AGENTS.md', 'README.md', 'HANDOFF.md']);
  const stray = fs.readdirSync(ROOT).filter((f) => f.endsWith('.md') && !allowed.has(f));
  assert.deepEqual(stray, [], `Move extra markdown files into docs/: ${stray.join(', ')}`);
});
