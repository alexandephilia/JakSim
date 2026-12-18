import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MAX_AGENTS_BYTES = 16384; // Keep well below ~24 KB harness truncation ceilings.

test('AGENTS.md stays within 16 KB truncation budget and carries core simulation constitution', () => {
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
  assert.match(src, /npm test && npm run audit:perf && npm run audit:geo && npm run build/);
  assert.doesNotMatch(src, /\bcomplimentary\b/i, 'use complementary, not complimentary');
});

test('CLAUDE.md points to @AGENTS.md and all routed docs/scripts/modules exist', () => {
  const claude = read('CLAUDE.md');
  assert.match(claude, /@AGENTS\.md/);

  const requiredFiles = [
    'docs/simulation-architecture.md',
    'docs/world-reactivity-architecture.md',
    'docs/reconstruction-playbook.md',
    'docs/site-reconstruction.md',
    'docs/disaster-contract.md',
    'docs/research/_TEMPLATE.md',
  ];
  const agents = read('AGENTS.md');
  for (const rel of requiredFiles) {
    assert.ok(agents.includes(rel), `AGENTS.md router must reference ${rel}`);
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `routed doc missing: ${rel}`);
  }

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
  const allowed = new Set(['AGENTS.md', 'README.md', 'CLAUDE.md', 'HANDOFF.md']);
  const stray = fs.readdirSync(ROOT).filter((f) => f.endsWith('.md') && !allowed.has(f));
  assert.deepEqual(stray, [], `Move extra markdown files into docs/: ${stray.join(', ')}`);
});
