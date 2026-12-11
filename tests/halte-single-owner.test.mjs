import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../src/world/', import.meta.url), halte = readFileSync(new URL('streetscape/transjakarta-haltes.js', root), 'utf8');
// built by one module only: Grogol Reformasi (split platforms, roxy-grogol.js) and Senayan Bank Jakarta (retyped, so the kit skips it, scbd-district-env.js)
const SPLIT = ['w1284871161', 'w1214084116'];
const ids = [...halte.matchAll(/^  (w\d+):\s*\{ name:/gm)].map(m => m[1]).filter(id => !SPLIT.includes(id));

/* A second shell over a kit-built halte swallows its roof, name board and logo. */
test('no landmark module builds a second shell over a TransJakarta halte', () => {
  assert.ok(ids.length > 30);
  for (const f of readdirSync(new URL('landmarks/', root))) {
    const src = readFileSync(new URL('landmarks/' + f, root), 'utf8');
    for (const m of src.matchAll(/for \(const \w+ of \[([^\]]*)\]\) addDet\(|addDet\('(w\d+)'/g)) for (const id of (m[1] ?? m[2]).match(/w\d+/g) ?? []) assert.ok(!ids.includes(id), `${f} rebuilds halte ${id}`);
  }
});
