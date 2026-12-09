import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Landmark tests usually stub ctx without stoneLM, so `ctx.stoneLM ? createJakartaUrbanProps(ctx) : null`
// branches never run there. A call to a method the factory does not return only fails in production,
// where it aborts the whole Stage-1 task (sudirmanBenhilPrecinct called a non-existent putStreetLamp).
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const FACTORY = path.join(SRC, 'world', 'landmarks', 'jakarta-urban-props.js');

function factoryApi() {
  const text = fs.readFileSync(FACTORY, 'utf8');
  const start = text.lastIndexOf('return {');
  const end = text.indexOf('}', start);
  assert.ok(start >= 0 && end > start, 'createJakartaUrbanProps return block not found');
  return new Set(text.slice(start + 'return {'.length, end).split(',').map(s => s.trim().split(/\s|:/)[0]).filter(Boolean));
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}

test('every method called on a createJakartaUrbanProps() result exists in its API', () => {
  const api = factoryApi();
  assert.ok(api.has('putScbdDoublePostLamp') && api.size >= 20, `API parse looks wrong: ${[...api].join(',')}`);
  const missing = [];
  let calls = 0;
  for (const file of walk(SRC)) {
    const text = fs.readFileSync(file, 'utf8');
    const vars = [...text.matchAll(/\b(?:const|let)\s+(\w+)\s*=[^;\n]*createJakartaUrbanProps\(/g)].map(m => m[1]);
    for (const v of new Set(vars)) {
      for (const m of text.matchAll(new RegExp(`\\b${v}\\??\\.(\\w+)\\s*\\(`, 'g'))) {
        calls++;
        if (!api.has(m[1])) missing.push(`${path.relative(SRC, file)}: ${v}.${m[1]}()`);
      }
    }
  }
  assert.ok(calls > 20, `expected to scan many urban-props calls, saw ${calls}`);
  assert.deepEqual(missing, [], `methods not returned by createJakartaUrbanProps:\n${missing.join('\n')}`);
});
