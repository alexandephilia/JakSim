import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { buildOwnershipIndex, findOwnershipGaps } from '../scripts/lib/ownership-index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const landmark = name => `src/world/landmarks/${name}.js`;
const kebon = landmark('kebon-sirih-hotels');
const showcase = landmark('thamrin-cfd-showcase');
const thamrin = landmark('thamrin-corridor');
const petojo = 'src/world/buildings/osm-buildings.js#PETOJO_CURATION';
const monas = landmark('monas-park-bi') + '#MONAS_RING_CURATION';
const pejambon = landmark('pejambon-rspad-kkp') + '#PEJAMBON_RSPAD_KKP_CURATION';
const hotels = kebon + '#KEBON_SIRIH_HOTELS_CURATION';
const cfd = showcase + '#THAMRIN_CFD_SHOWCASE_CURATION';

// Existing conflicts, not approved model choices. Match the exact sources and
// multiplicity, never a citywide count or an entire file. Retire entries when resolved.
const knownRegistrations = {
  w121706082: [kebon, showcase], // Ascott
  w317753794: [kebon, showcase], // ARTOTEL
  w380531360: [kebon, thamrin], // Holiday Inn Express
};
const knownIdentities = {
  w120827522: [hotels, cfd],
  w120908549: ['src/world/buildings/regional-grammars/sudirman-gatsu-grammar.js#SG_VERIFIED_BUILDINGS', landmark('jakarta-notable-malls') + '#JAKARTA_NOTABLE_MALLS_CURATION'],
  w121706082: [hotels, cfd],
  w122152078: [monas, pejambon],
  w156926462: [petojo, petojo],
  w156926466: [petojo, petojo],
  w157490761: [monas, pejambon],
  w162934217: [petojo, petojo],
  w227442903: [landmark('scbd-district-env') + '#SCBD_ENV_CURATION', landmark('senayan-gbk-dpr') + '#SENAYAN_GBK_DPR_CURATION'],
  w29991024: [monas, pejambon],
  w317753794: [hotels, cfd],
  w380531360: [hotels, thamrin + '#THAMRIN_CORRIDOR_CURATION'],
  w490024506: [monas, pejambon],
  w497105904: [petojo, hotels],
  w518483317: [petojo, petojo],
};

function violations(gaps) {
  const findings = [];
  const report = (d, issue, refs) => findings.push(
    `${issue}: ${d.id} at ${refs.map(r => `${r.file}:${r.line}`).join(', ')}; run node scripts/who-owns.mjs ${d.id}`);
  for (const d of gaps.ownWithoutBuilder) report(d, 'Untraced bespoke shell', [d.own]);
  for (const d of gaps.notInExtract) if (d.own) report(d, 'Missing bespoke footprint', [d.own]);
  function checkKnown(d, refs, key, known, issue) {
    const files = refs.map(key).sort();
    const allowed = known[d.id] ?? [];
    if (allowed.length !== files.length || [...allowed].sort().some((v, i) => v !== files[i])) report(d, issue, refs);
  }
  for (const d of gaps.sharedBuilders) {
    checkKnown(d, d.parent ? [...d.registrations, d.parent] : d.registrations, r => r.file, knownRegistrations, 'Multiple builder registrations');
  }
  for (const d of gaps.duplicateIdentity) {
    checkKnown(d, d.identity, r => `${r.file}#${r.table}`, knownIdentities, 'Multiple curation rows');
  }
  return findings;
}

test('Repository bespoke ownership: traceable footprints, no new duplicate registrations or curation rows', () => {
  const gaps = findOwnershipGaps(buildOwnershipIndex(root));
  assert.deepEqual(violations(gaps), []);
  for (const [known, actual] of [[knownRegistrations, gaps.sharedBuilders], [knownIdentities, gaps.duplicateIdentity]]) {
    const active = new Set(actual.map(d => d.id));
    assert.deepEqual(Object.keys(known).filter(id => !active.has(id)), [], 'Remove these resolved exceptions so regressions cannot return');
  }
});

function fixture(t, ids) {
  const dir = mkdtempSync(path.join(tmpdir(), 'jaksim-ownership-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const name of ['src/world/buildings', 'src/world/landmarks', 'public/data', 'tests']) mkdirSync(path.join(dir, name), { recursive: true });
  writeFileSync(path.join(dir, 'public/data/jakpus.json.gz'), gzipSync(JSON.stringify([
    { k: 'meta', q: 0.5 }, ...ids.map(id => ({ k: 'b', id, r: [[0, 0, 8, 0, 8, 8, 0, 8]] })),
  ])));
  return {
    write: (file, text) => writeFileSync(path.join(dir, file), text),
    scan: () => violations(findOwnershipGaps(buildOwnershipIndex(dir))),
  };
}

test('Removing a registration, a second builder and duplicate curation are caught from source', t => {
  const id = 'w987654321';
  const { write, scan } = fixture(t, [id]);
  const curation = 'src/world/buildings/catalog.js';
  const row = `"${id}": {\n n: "Pilot shop",\n own: true,\n}`;
  write(curation, `export const SITES = {${row}};`);
  const builder = landmark('pilot');
  const register = `addDet(\n "${id}", drawShell);`;
  const noise = `// ${register.replaceAll('\n', ' ')}\nconst SKIP = ["${id}"]; console.log("Inspect ${id}");`;
  write(builder, noise + '\n' + register);
  assert.deepEqual(scan(), []);
  write(builder, noise);
  assert.match(scan().join('\n'), /Untraced bespoke shell: w987654321/);
  write(builder, register);
  write(landmark('another'), register);
  assert.match(scan().join('\n'), /Multiple builder registrations: w987654321/);
  write(landmark('another'), `getB("${id}");`); // Reading the footprint is not a second registration.
  assert.deepEqual(scan(), []);
  write(curation, `export const SITES = {${row}, ${row}};`);
  assert.match(scan().join('\n'), /Multiple curation rows: w987654321/);
});

test('A site built through its parent loses ownership when that parent lookup disappears', t => {
  const store = 'w1319706063', station = 'w1319706062';
  const { write, scan } = fixture(t, [store, station]);
  write('src/world/buildings/catalog.js', `const STORES = { ${store}: { own: true } };`);
  const builder = landmark('spbu-pertamina-sim');
  const register = `addDet('${station}', buildStation);`;
  write(builder, register);
  assert.deepEqual(scan(), []);
  write(builder, `${register}\naddDet('${store}', buildStore);`);
  assert.match(scan().join('\n'), /Multiple builder registrations: w1319706063/);
  write(builder, `// ${register}`);
  assert.match(scan().join('\n'), /Untraced bespoke shell: w1319706063/);
});
