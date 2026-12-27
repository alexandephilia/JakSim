import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const ACTIVE_NOTES = [
  'memory/world-reconstruction.md',
  'memory/destruction-runtime.md',
  'memory/rendering-and-geography-pilots.md',
];
const ARCHIVE = 'memory/archive/handoff-2026-12-22.md';
const HANDOFF_MAX_BYTES = 4000; // 4 chars/token heuristic => ~1,000 token active handoff budget.
const NOTE_MAX_BYTES = 12000;

test('AGENTS.md defines retrieval, consolidation and learning rules for handoff and memory', () => {
  const agents = read('AGENTS.md');
  assert.match(agents, /## 5\. Handoff & Memory/);
  assert.match(agents, /At session initialization read `memory\/INDEX\.md` and current `HANDOFF\.md`/);
  assert.match(agents, /Load only memory notes relevant to the task; never recursively load the whole vault/);
  assert.match(agents, /Follow linked notes only when their dependencies are relevant/);
  assert.match(agents, /Memory navigates; verify current source before trusting it/);
  assert.match(agents, /rolling snapshot, not an append-only log/);
  assert.match(agents, /Rewrite and consolidate it instead of appending; target <= 1,000 tokens/);
  assert.match(agents, /Promote verified architectural findings, root causes, decisions and reusable lessons into existing memory notes before creating duplicates/);
  assert.match(agents, /mark outdated or unverified claims/);
  assert.match(agents, /archive obsolete history under `memory\/archive\/` outside default retrieval/);
  assert.match(agents, /Preserve confirmed mistakes and prevention strategies/);
  assert.match(agents, /Cite real source paths, symbols, commits and verification evidence/);
  assert.match(agents, /Never store raw logs, full source files, transcripts or speculative conclusions as permanent knowledge/);
});

test('memory/INDEX.md is the default retrieval hub and links only existing notes', () => {
  assert.ok(exists('memory/INDEX.md'), 'memory/INDEX.md missing');
  const index = read('memory/INDEX.md');
  assert.match(index, /Never recursively load the whole directory|never recursively load/i);
  assert.match(index, /Read this file and the current `HANDOFF\.md`|read `HANDOFF\.md`/i);
  assert.match(index, /verify current source code/i);
  assert.match(index, /## Active notes/);
  assert.match(index, /## Archive/);
  assert.match(index, /Rolling snapshot|rolling snapshot/);
  assert.match(index, /1,000/);

  for (const note of ACTIVE_NOTES) {
    assert.ok(index.includes(note.replace('memory/', '')), `INDEX missing active note link: ${note}`);
    assert.ok(exists(note), `active memory note missing: ${note}`);
  }
  assert.ok(index.includes('memory/archive/'), 'INDEX must name archive location');
  assert.ok(exists(ARCHIVE), `archive missing: ${ARCHIVE}`);

  // Resolve every markdown link from INDEX and verify local targets exist.
  for (const match of index.matchAll(/\]\(([^)]+)\)/g)) {
    const target = match[1];
    if (/^https?:/.test(target)) continue;
    assert.ok(exists(path.join('memory', target)), `INDEX link target missing: ${target}`);
  }
});

test('active memory notes carry status, evidence, real source paths and stay bounded', () => {
  for (const note of ACTIVE_NOTES) {
    const src = read(note);
    assert.ok(Buffer.byteLength(src) <= NOTE_MAX_BYTES, `${note} exceeds ${NOTE_MAX_BYTES} bytes; split or consolidate`);
    assert.match(src, /^Status: /m, `${note} needs a Status: line`);
    assert.match(src, /^Evidence: /m, `${note} needs an Evidence: line`);
    assert.match(src, /`(src|scripts|tests|docs|public)\/[^`]+`/, `${note} must cite at least one real source path`);
    assert.doesNotMatch(src, /^```/m, `${note} must not embed full source files or logs`);
    const unverified = /unverified|not verified|not certified|not signoff|not full-city/i;
    assert.match(src, unverified, `${note} must state unverified limits`);
  }
});

test('HANDOFF.md is a consolidated rolling snapshot within the 1,000 token budget', () => {
  const handoff = read('HANDOFF.md');
  const bytes = Buffer.byteLength(handoff);
  assert.ok(
    bytes <= HANDOFF_MAX_BYTES,
    `HANDOFF.md is ${bytes} bytes (~${Math.ceil(handoff.length / 4)} tokens); consolidate to <= ${HANDOFF_MAX_BYTES} bytes (~1,000 tokens)`
  );
  assert.match(handoff, /rolling snapshot/i);
  assert.match(handoff, /memory\/INDEX\.md/);
  assert.match(handoff, /Active lanes/i);
  assert.match(handoff, /memory\/archive\//);
  for (const lane of ['World reconstruction and curation', 'Astra 6.2 Ultra']) {
    assert.ok(handoff.includes(lane), `HANDOFF.md missing lane summary: ${lane}`);
  }
  const activeSection = handoff.split(/^## /m).find((part) => part.startsWith('Active lanes'));
  assert.ok(activeSection, 'HANDOFF.md must keep an Active lanes section');
  const activeNotes = ACTIVE_NOTES.filter((note) => activeSection.includes(note));
  assert.ok(activeNotes.length >= 2, 'HANDOFF.md must point active lanes at promoted memory notes');
});

test('obsolete history is archived outside the default retrieval table', () => {
  const archive = read(ARCHIVE);
  assert.ok(Buffer.byteLength(archive) > HANDOFF_MAX_BYTES, 'archive should hold the removed handoff history');
  assert.match(archive, /^# /);
  const index = read('memory/INDEX.md');
  const activeTable = index.split(/^## /m).find((part) => part.startsWith('Active notes'));
  assert.ok(activeTable, 'INDEX active notes table missing');
  assert.ok(!activeTable.includes('handoff-2026-12-22.md'), 'archive must stay outside the default Active notes table');
});
