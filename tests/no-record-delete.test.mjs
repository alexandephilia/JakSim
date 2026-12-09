import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// `delete obj.prop` moves a V8 object into dictionary mode for good. On the ~48k OSM records that cost
// ~100 MB of JS heap on mobile (2 KB per record). Clear fields with `= undefined` instead.
// Only these single-object deletes are allowed; extend the list only for objects that are not per-feature.
const ALLOWED = new Set([
  'ui/camera-picking-hud.js: delete phaseIconEl.dataset.cond',
  'core/compiled-loader.js: delete coreBakes.greenBlur',
  'core/compiled-loader.js: delete coreBakes.smog',
  'world/roads.js: delete ctx._jpoCompsTmp',
  'world/roads.js: delete ctx.WORLD_ANCHORS._procXw',
  'loop/frame-loop.js: delete o.updateMatrixWorld',
]);

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
};

test('no property delete on per-feature objects (V8 dictionary-mode memory blowup)', () => {
  const found = [];
  for (const file of walk(SRC)) {
    const text = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const m of text.matchAll(/\bdelete\s+([A-Za-z_$][\w$]*(?:\??\.[\w$]+|\[[^\]]+\])+)/g)) {
      found.push(`${path.relative(SRC, file).split(path.sep).join('/')}: delete ${m[1]}`);
    }
  }
  assert.ok(found.length >= ALLOWED.size - 1, `scanner found only ${found.length} deletes`);
  const bad = found.filter(f => !ALLOWED.has(f));
  assert.deepEqual(bad, [], `use "= undefined" instead of delete:\n${bad.join('\n')}`);
});
