import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bindWeatherHorizon, computeDayFactor } from '../src/ui/weather-horizon.js';

function makeEventTarget(extra = {}) {
  const map = new Map();
  const classes = new Set();
  const attrs = new Map();
  let captured = new Set();
  return {
    ...extra,
    dataset: {},
    style: { props: {}, setProperty(k, v) { this.props[k] = v; } },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    },
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    setAttribute: (k, v) => attrs.set(k, String(v)),
    hasAttribute: (k) => attrs.has(k),
    removeAttribute: (k) => attrs.delete(k),
    setPointerCapture: (id) => captured.add(id),
    hasPointerCapture: (id) => captured.has(id),
    releasePointerCapture: (id) => captured.delete(id),
    focus() { this.focused = true; },
    addEventListener(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      map.get(type)?.delete(fn);
    },
    dispatch(type, evt = {}) {
      const e = { type, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...evt };
      for (const fn of [...(map.get(type) || [])]) fn(e);
      return e;
    },
    listenerCount() {
      let n = 0;
      for (const s of map.values()) n += s.size;
      return n;
    },
  };
}

function makeFake2D() {
  const badColors = [];
  const nonFinite = [];
  let _fill = '';
  let _stroke = '';
  let curPathYs = [];
  const checkColor = (c) => {
    if (typeof c !== 'string') return;
    const m = c.match(/rgba?\((\d+),(\d+),(\d+)/);
    if (!m) return;
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    const isMono = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b)) <= 8;
    const t = (242 - b) / (242 - 59);
    const onRamp = t >= -0.02 && t <= 1.02 && Math.abs(r - (246 - 45 * t)) <= 3 && Math.abs(g - (247 - 5 * t)) <= 3;
    if (!isMono && !onRamp) badColors.push(c);
  };
  const checkNums = (op, args) => {
    for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) nonFinite.push({ op, args });
  };
  const grad = { addColorStop(s, c) { checkNums('stop', [s]); if (s < 0 || s > 1) nonFinite.push({ op: 'stopRange', s }); checkColor(c); } };
  const ctx = {
    calls: 0,
    radialCalls: 0,
    arcYs: [],
    badColors,
    nonFinite,
    get fillStyle() { return _fill; }, set fillStyle(v) { _fill = v; checkColor(v); },
    get strokeStyle() { return _stroke; }, set strokeStyle(v) { _stroke = v; checkColor(v); },
    setTransform(...a) { checkNums('setTransform', a); },
    clearRect(...a) { checkNums('clearRect', a); this.calls++; },
    save() {}, restore() {}, beginPath() { curPathYs = []; }, closePath() {},
    rect(...a) { checkNums('rect', a); }, clip() {},
    moveTo(...a) { checkNums('moveTo', a); curPathYs.push(a[1]); },
    lineTo(...a) { checkNums('lineTo', a); curPathYs.push(a[1]); },
    quadraticCurveTo(...a) { checkNums('quad', a); },
    arc(...a) { checkNums('arc', a); },
    fill() {}, stroke() { if (ctx.lineWidth === 0.75) this.arcYs.push(...curPathYs); },
    fillRect(...a) { checkNums('fillRect', a); },
    translate(...a) { checkNums('translate', a); },
    scale(...a) { checkNums('scale', a); },
    createLinearGradient(...a) { checkNums('linGrad', a); return grad; },
    createRadialGradient() { this.radialCalls++; return grad; },
  };
  return ctx;
}

function setupHarness({ initialMode = 1, width = 296, height = 74, reduced = false } = {}) {
  const rafQueue = new Map();
  let nextRaf = 1;
  let canceledRafs = 0;
  let roDisconnected = false;
  let moDisconnected = false;
  const win = makeEventTarget({
    devicePixelRatio: 2,
    requestAnimationFrame(fn) { const id = nextRaf++; rafQueue.set(id, fn); return id; },
    cancelAnimationFrame(id) { if (rafQueue.delete(id)) canceledRafs++; },
    matchMedia: (q) => ({ matches: q.includes('reduced-motion') ? reduced : false, addEventListener() {}, removeEventListener() {} }),
  });
  const doc = makeEventTarget({ hidden: false, body: makeEventTarget() });
  const prevWin = globalThis.window, prevDoc = globalThis.document;
  const prevRO = globalThis.ResizeObserver, prevMO = globalThis.MutationObserver;
  let moCb = null;
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.ResizeObserver = class { observe() {} disconnect() { roDisconnected = true; } };
  globalThis.MutationObserver = class { constructor(cb) { moCb = cb; } observe() {} disconnect() { moDisconnected = true; } };

  const g = makeFake2D();
  const rect = { left: 0, top: 0, width, height };
  const cv = makeEventTarget({ id: 'wxCv', width: 0, height: 0, getContext: () => g, getBoundingClientRect: () => rect });
  const buttons = [0, 1, 2, 3].map((v) => {
    const b = makeEventTarget();
    b.dataset.v = String(v);
    b.setAttribute('aria-pressed', String(v === initialMode));
    return b;
  });
  const wx = makeEventTarget({
    id: 'wx',
    getBoundingClientRect: () => rect,
    querySelector: (s) => (s === '#wxCv' ? cv : null),
    querySelectorAll: (s) => (s === 'button[data-v]' ? buttons : []),
  });
  const dock = makeEventTarget({ id: 'dock', inert: false });
  const cityPane = makeEventTarget({ id: 'dockCity', hidden: false, inert: false });

  const cleanups = [];
  const scope = {
    trackListener(t, type, fn, opts) {
      t.addEventListener(type, fn, opts);
      cleanups.push(() => t.removeEventListener(type, fn, opts));
    },
    trackCleanup(fn) { cleanups.push(fn); },
    dispose() { while (cleanups.length) cleanups.pop()(); },
  };
  const picks = [];
  const ticks = [];
  const warms = [];
  const ctx = {
    $: (s) => ({ '#wx': wx, '#dock': dock, '#dockCity': cityPane }[s] || null),
    ENV: { wxMode: initialMode, hour: 10 },
    U: { uFlash: { value: 0 } },
    REDUCED: reduced,
    resources: { createScope: () => scope },
    audio: { playUiTick: (k) => ticks.push(k) },
    warmHudSheet: (n, k) => warms.push(k),
  };
  const api = bindWeatherHorizon(ctx, (v) => { ctx.ENV.wxMode = v; picks.push(v); });
  return {
    api, ctx, wx, cv, g, buttons, dock, cityPane, win, doc, picks, ticks, warms,
    rafQueue, getCanceledRafs: () => canceledRafs,
    getDisconnected: () => ({ ro: roDisconnected, mo: moDisconnected }),
    triggerMutation: () => moCb?.(),
    flushRaf(ts = 16) {
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, fn] of entries) fn(ts);
    },
    restore() {
      api.dispose();
      globalThis.window = prevWin;
      globalThis.document = prevDoc;
      globalThis.ResizeObserver = prevRO;
      globalThis.MutationObserver = prevMO;
    },
  };
}

test('single pointer click + trailing synthetic click fires onPick exactly once (no double-fire)', () => {
  const h = setupHarness({ initialMode: 1 });
  try {
    h.wx.dispatch('pointerdown', { isPrimary: true, pointerType: 'mouse', button: 0, pointerId: 7, clientX: 259 });
    h.wx.dispatch('pointerup', { isPrimary: true, pointerType: 'mouse', button: 0, pointerId: 7, clientX: 259 });
    h.buttons[3].dispatch('click', { detail: 1 });
    assert.deepEqual(h.picks, [3]);
    assert.deepEqual(h.ticks, ['seg']);
    assert.equal(h.buttons[3].getAttribute('aria-pressed'), 'true');
    assert.equal(h.buttons[1].getAttribute('aria-pressed'), 'false');
    assert.equal(h.wx.hasPointerCapture(7), false);
    /* Clicking already-active mode is strictly a no-op */
    h.buttons[3].dispatch('click', { detail: 0 });
    assert.deepEqual(h.picks, [3]);
  } finally { h.restore(); }
});

test('fast drag across all 4 modes scrubs without thrashing onPick, commits once on release, and suppresses stale start-button click', () => {
  const h = setupHarness({ initialMode: 0 });
  try {
    h.wx.dispatch('pointerdown', { isPrimary: true, pointerType: 'touch', pointerId: 2, clientX: 30 });
    h.wx.dispatch('pointermove', { pointerId: 2, clientX: 110 });
    h.wx.dispatch('pointermove', { pointerId: 2, clientX: 185 });
    h.wx.dispatch('pointermove', { pointerId: 2, clientX: 265 });
    assert.deepEqual(h.picks, [], 'no intermediate setWxMode spam during drag');
    assert.equal(h.api.isDragging(), true);
    h.wx.dispatch('pointerup', { pointerId: 2, clientX: 265 });
    /* Even a quirky detail=0 WebKit synthetic click back on start button 0 cannot revert */
    h.buttons[0].dispatch('click', { detail: 0 });
    assert.deepEqual(h.picks, [3]);
    assert.equal(h.api.isDragging(), false);
  } finally { h.restore(); }
});

test('mid-drag cancel via pointercancel, Escape, window blur, and dock switch commits zero modes and releases capture', () => {
  const h = setupHarness({ initialMode: 1 });
  try {
    const startDrag = (id) => {
      h.wx.dispatch('pointerdown', { isPrimary: true, pointerType: 'mouse', button: 0, pointerId: id, clientX: 110 });
      h.wx.dispatch('pointermove', { pointerId: id, clientX: 265 });
      assert.equal(h.api.isDragging(), true);
    };
    startDrag(10);
    h.wx.dispatch('pointercancel', { pointerId: 10 });
    assert.equal(h.api.isDragging(), false);
    assert.equal(h.wx.hasPointerCapture(10), false);

    startDrag(11);
    h.wx.dispatch('keydown', { key: 'Escape' });
    assert.equal(h.api.isDragging(), false);

    startDrag(12);
    h.win.dispatch('blur');
    assert.equal(h.api.isDragging(), false);

    startDrag(13);
    h.cityPane.hidden = true;
    h.triggerMutation();
    assert.equal(h.api.isDragging(), false);
    assert.equal(h.api.isRunning(), false, 'rAF pauses when switching to Disaster panel');

    assert.deepEqual(h.picks, []);
    assert.equal(h.api.getMode(), 1);
  } finally { h.restore(); }
});

test('ignores secondary pointers & right-click, handles keyboard/wheel, reconciles external ENV.wxMode without echo, and cleans up fully', () => {
  const h = setupHarness({ initialMode: 1 });
  try {
    h.wx.dispatch('pointerdown', { isPrimary: true, pointerType: 'mouse', button: 2, pointerId: 1, clientX: 260 });
    h.wx.dispatch('pointerdown', { isPrimary: false, pointerType: 'touch', pointerId: 2, clientX: 260 });
    assert.equal(h.api.isDragging(), false);

    /* Multi-touch while primary active */
    h.wx.dispatch('pointerdown', { isPrimary: true, pointerType: 'touch', pointerId: 3, clientX: 110 });
    h.wx.dispatch('pointermove', { pointerId: 4, clientX: 265 });
    h.wx.dispatch('pointerup', { pointerId: 4, clientX: 265 });
    assert.equal(h.api.isDragging(), true);
    h.wx.dispatch('pointerup', { pointerId: 3, clientX: 110 });
    assert.deepEqual(h.picks, []);

    /* Keyboard stepping */
    h.wx.dispatch('keydown', { key: 'ArrowRight' });
    h.wx.dispatch('keydown', { key: 'End' });
    h.wx.dispatch('keydown', { key: 'Home' });
    assert.deepEqual(h.picks, [2, 3, 0]);

    /* Wheel accumulation threshold */
    h.wx.dispatch('wheel', { deltaY: 12, deltaX: 0 });
    h.wx.dispatch('wheel', { deltaY: 12, deltaX: 0 });
    assert.deepEqual(h.picks, [2, 3, 0]);
    h.wx.dispatch('wheel', { deltaY: 20, deltaX: 0 });
    assert.deepEqual(h.picks, [2, 3, 0, 1]);

    /* External ENV.wxMode update reconciles silently without calling onPick */
    h.ctx.ENV.wxMode = 2;
    h.flushRaf(32);
    assert.equal(h.api.getMode(), 2);
    assert.equal(h.buttons[2].getAttribute('aria-pressed'), 'true');
    assert.deepEqual(h.picks, [2, 3, 0, 1]);

    /* Dispose releases listeners, rAF, observers, and canvas backing store */
    h.api.dispose();
    assert.equal(h.ctx.wxHorizon, undefined);
    assert.equal(h.wx.listenerCount(), 0);
    assert.equal(h.win.listenerCount(), 0);
    assert.equal(h.doc.listenerCount(), 0);
    assert.equal(h.rafQueue.size, 0);
    assert.deepEqual(h.getDisconnected(), { ro: true, mo: true });
    assert.equal(h.cv.width, 0);
    assert.equal(h.cv.height, 0);
  } finally { h.restore(); }
});

test('handles 0x0 canvas safely, computeDayFactor tracks Jakarta diurnal cycle, and source is deterministic with zero patch() calls', () => {
  const h = setupHarness({ initialMode: 1, width: 0, height: 0 });
  try {
    assert.equal(h.api.renderNow(), false);
    assert.equal(h.cv.width, 0);
  } finally { h.restore(); }

  assert.equal(computeDayFactor(2), 0);
  assert.equal(computeDayFactor(12), 1);
  assert.ok(computeDayFactor(6.2) > 0.4 && computeDayFactor(6.2) < 0.6);
  assert.equal(computeDayFactor(22), 0);

  const src = fs.readFileSync('src/ui/weather-horizon.js', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  assert.doesNotMatch(src, /Math\.random|\bpatch\s*\(|createRadialGradient|\bpxTgt\b/);
  const css = fs.readFileSync('src/styles/main.css', 'utf8');
  assert.doesNotMatch(css, /@keyframes shower|@keyframes flash/);
});

test('03B dot-matrix + 03A curved arc stays strictly monochrome/lime, zero radial fog, finite coords, and sleeps under reduced motion', () => {
  const h = setupHarness({ initialMode: 0 });
  try {
    let ts = 16;
    for (const mode of [0, 1, 2, 3, 0]) {
      h.api.setMode(mode, { playAudio: false });
      h.wx.dispatch('pointermove', { clientX: 296 * 0.625 });
      for (let f = 0; f < 10; f++) { ts += 40; h.flushRaf(ts); }
    }
    h.wx.dispatch('pointerleave', {});
    h.flushRaf(ts + 40);
    assert.equal(h.g.radialCalls, 0, 'zero radial fog gradients');
    assert.deepEqual(h.g.badColors, [], 'strictly monochrome + lime ramp');
    assert.deepEqual(h.g.nonFinite, [], 'zero NaN/Infinity coordinates or out-of-range stops');
    assert.ok(h.g.arcYs.length > 0, 'draws 03A curved horizon spine');
    const minY = Math.min(...h.g.arcYs);
    const maxY = Math.max(...h.g.arcYs);
    assert.ok(maxY - minY > 4.0 && maxY - minY < 5.0, `expected ~4.5px convex arc lift, got ${(maxY - minY).toFixed(2)}`);
  } finally { h.restore(); }

  /* Reduced motion: sleeps immediately after mode switch (no continuous rAF spin) */
  const hr = setupHarness({ initialMode: 0, reduced: true });
  try {
    assert.equal(hr.api.isRunning(), false);
    hr.api.setMode(3, { playAudio: false });
    assert.equal(hr.api.isRunning(), false);
    hr.wx.dispatch('pointermove', { clientX: 296 * 0.375 });
    assert.equal(hr.api.isRunning(), false);
    assert.deepEqual(hr.g.badColors, []);
    assert.deepEqual(hr.g.nonFinite, []);
  } finally { hr.restore(); }
});
