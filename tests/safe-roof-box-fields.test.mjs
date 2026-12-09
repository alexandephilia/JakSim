import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// safeRoofBox() returns pw/pd, not w/d. Reading a missing field yields undefined -> NaN geometry that
// never renders and warns in every shadow pass (Setiabudi One, Kuningan City and other malls).
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const KERNEL = path.join(SRC, 'world', 'arch', 'tectonic-kernel.js');

function returnedFields() {
  const text = fs.readFileSync(KERNEL, 'utf8');
  const fn = text.indexOf('export function safeRoofBox(');
  const ret = text.indexOf('return { cx:', fn);
  assert.ok(fn >= 0 && ret > fn, 'safeRoofBox final return not found');
  const body = text.slice(ret + 'return {'.length, text.indexOf('};', ret));
  const top = body.replace(/\{[^}]*\}/g, '');
  return new Set(top.split(',').map(s => s.trim().split(/\s|:/)[0]).filter(Boolean));
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

test('every field read from a safeRoofBox() result is one it returns', () => {
  const fields = returnedFields();
  for (const f of ['cx', 'cz', 'pw', 'pd', 'ang', 'fr']) assert.ok(fields.has(f), `parser missed ${f}: ${[...fields]}`);
  const bad = [];
  let reads = 0;
  for (const file of walk(SRC)) {
    const text = fs.readFileSync(file, 'utf8');
    // Bindings are block scoped and names like sb/rb get reused for other helpers, so only scan
    // from each binding to the next reassignment of the same name.
    for (const m of text.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*safeRoofBox\(/g)) {
      const v = m[1];
      const rest = text.slice(m.index + m[0].length);
      const next = rest.search(new RegExp(`\\b(?:const|let|var)\\s+${v}\\b|\\b${v}\\s*=(?!=)`));
      const scope = next < 0 ? rest : rest.slice(0, next);
      for (const r of scope.matchAll(new RegExp(`\\b${v}\\??\\.(\\w+)`, 'g'))) {
        reads++;
        if (!fields.has(r[1])) bad.push(`${path.relative(SRC, file)}: ${v}.${r[1]}`);
      }
    }
  }
  assert.ok(reads > 200, `expected many safeRoofBox field reads, saw ${reads}`);
  assert.deepEqual([...new Set(bad)], [], `fields safeRoofBox does not return:\n${[...new Set(bad)].join('\n')}`);
});
