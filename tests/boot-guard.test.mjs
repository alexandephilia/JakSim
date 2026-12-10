import test from 'node:test';
import assert from 'node:assert/strict';
import { beginBoot, releaseBoot, resetBootGuard, BOOT_GUARD_KEY, BOOT_GUARD_WINDOW_MS, createBootLog, readBootLog, crashGuardApplies } from '../src/core/boot-guard.js';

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

test('crash guard runs only on phones and tablets, never on desktop', () => {
  const desk = [
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 'MacIntel', 0],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'MacIntel', 0],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Win32', 10],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', 'Linux x86_64', 0],
  ];
  for (const [ua, platform, maxTouchPoints] of desk) assert.equal(crashGuardApplies({ ua, platform, maxTouchPoints }), false, ua);
  const mob = [
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', 'iPhone', 5],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 'MacIntel', 5],
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36', 'Linux armv8l', 5],
  ];
  for (const [ua, platform, maxTouchPoints] of mob) assert.equal(crashGuardApplies({ ua, platform, maxTouchPoints }), true, ua);
});

test('a reload right after hydration is a pagehide release, not a crash', () => {
  const s = mem();
  assert.equal(beginBoot(s, 0).action, 'boot');
  releaseBoot(s, 5000);
  assert.equal(beginBoot(s, 6000).action, 'boot');
  releaseBoot(s, 7000);
  assert.equal(beginBoot(s, 8000).action, 'boot');
});

test('boot log names the step that was running when the tab died, and clears it when the step finishes', () => {
  const s = mem();
  const log = createBootLog(s, { t: 0, q: '', action: 'boot', prof: '' });
  log.step('traffic', 20000);
  log.begin('streetFurniture', 21300);
  let e = readBootLog(s).at(-1);
  assert.equal(e.step, 'traffic');
  assert.equal(e.cur, 'streetFurniture@21.3s');
  log.step('streetFurniture', 25000);
  e = readBootLog(s).at(-1);
  assert.equal(e.cur, null);
  for (let i = 0; i < 30; i++) log.event(`e${i}`, i * 1000);
  assert.equal(readBootLog(s).at(-1).ev.length, 24);
});
