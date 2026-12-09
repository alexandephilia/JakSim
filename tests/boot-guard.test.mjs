import test from 'node:test';
import assert from 'node:assert/strict';
import { beginBoot, releaseBoot, resetBootGuard, BOOT_GUARD_KEY, BOOT_GUARD_WINDOW_MS, createBootLog, readBootLog } from '../src/core/boot-guard.js';

const mem = () => {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m };
};

test('killed boots escalate: boot, then lite reload, then stop (never an endless loop)', () => {
  const s = mem();
  assert.equal(beginBoot(s, 0).action, 'boot');
  const second = beginBoot(s, 1000);
  assert.equal(second.action, 'lite');
  assert.equal(beginBoot(s, 2000, { alreadyLite: true }).action, 'boot');
  assert.equal(beginBoot(s, 3000, { alreadyLite: true }).action, 'stop');
  assert.equal(beginBoot(s, 4000, { alreadyLite: true }).action, 'stop');
});

test('any sequence of killed boots stops within 3 attempts', () => {
  for (let lite = 0; lite < 2; lite++) {
    const s = mem();
    let attempts = 0, action = 'boot', alreadyLite = !!lite;
    while (action !== 'stop' && attempts < 10) {
      action = beginBoot(s, attempts * 1000, { alreadyLite }).action;
      if (action === 'lite') alreadyLite = true;
      attempts++;
    }
    assert.equal(action, 'stop');
    assert.ok(attempts <= 4, `took ${attempts} attempts`);
  }
});

test('manual reloads mid-boot (pagehide) are not counted as crashes', () => {
  const s = mem();
  for (let i = 0; i < 20; i++) {
    assert.equal(beginBoot(s, i * 1000).action, 'boot');
    releaseBoot(s, i * 1000 + 500);
  }
  assert.equal(s.getItem(BOOT_GUARD_KEY), null);
});

test('a successful session clears the record, and old crashes expire', () => {
  const s = mem();
  beginBoot(s, 0);
  resetBootGuard(s);
  assert.equal(beginBoot(s, 10).action, 'boot');
  assert.equal(beginBoot(s, 10 + BOOT_GUARD_WINDOW_MS + 1).action, 'boot');
});

test('corrupt or unavailable storage never blocks boot', () => {
  for (const junk of ['{', 'null', '{"n":"x","t":0}', '[]', '{"n":-5,"t":0}']) {
    const s = mem(); s.setItem(BOOT_GUARD_KEY, junk);
    assert.equal(beginBoot(s, 1).action, 'boot', junk);
  }
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  assert.equal(beginBoot(broken, 0).action, 'boot');
  assert.doesNotThrow(() => { releaseBoot(broken, 0); resetBootGuard(broken); });
});

test('boot log persists the last step of a killed boot and keeps only 8 boots', () => {
  const s = mem();
  for (let i = 0; i < 11; i++) {
    const log = createBootLog(s, { t: i, q: '?mobile=1', action: 'boot', prof: '' });
    log.step('roads', 1000 + i);
    if (i === 10) log.event('ctxlost', 5000);
  }
  const all = readBootLog(s);
  assert.equal(all.length, 8);
  assert.equal(all[7].step, 'roads');
  assert.deepEqual(all[7].ev, ['ctxlost@5s']);
  assert.equal(all[0].t, 3);
  s.setItem('jaksim_boot_log', '{oops');
  assert.deepEqual(readBootLog(s), []);
});
