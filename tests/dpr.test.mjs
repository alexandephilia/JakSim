import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveDpr } from '../src/core/dpr.js';

const NATIVE = [1, 1.25, 1.5, 2, 2.625, 3];
const SIZES = [[390, 844], [430, 932], [1024, 1366], [1440, 900], [1920, 1080], [2560, 1440], [2880, 1800], [3840, 2160], [5120, 2880]];
const CAPS = [1, 1.1, 1.2, 1.25, 1.4];
const BUDGETS = [0.55e6, 0.6e6, 1.6e6, 1.8e6, 3.6e6, Infinity];
const SCALES = [1, 0.94, 0.8];

function* grid() {
  for (const native of NATIVE) for (const [cssW, cssH] of SIZES) for (const dprMax of CAPS)
    for (const pxBudget of BUDGETS) for (const dprFloor of [0.5, 0.75, 1]) for (const scale of SCALES)
      yield { native, cssW, cssH, dprMax, pxBudget, dprFloor, scale };
}

test('resolveDpr never exceeds native DPR or the tier cap, at any AQ scale', () => {
  for (const c of grid()) {
    const d = resolveDpr(c);
    assert.ok(d <= Math.min(c.native, c.dprMax) + 0.005, JSON.stringify({ c, d }));
  }
});

test('resolveDpr keeps device pixels within budget unless the floor forbids it', () => {
  for (const c of grid()) {
    const d = resolveDpr(c), px = c.cssW * c.cssH * d * d;
    const floor = Math.min(c.native, c.dprMax, c.dprFloor);
    if (d > floor + 0.005) assert.ok(px <= c.pxBudget, JSON.stringify({ c, d, px }));
  }
});

test('adaptive-quality scale never drops below one CSS pixel unless the pixel budget already did', () => {
  for (const c of grid()) {
    const full = resolveDpr({ ...c, scale: 1 });
    assert.ok(resolveDpr(c) >= Math.min(full, 1) - 0.005, JSON.stringify({ c, full }));
  }
});

test('resolveDpr is monotone in AQ scale and zooming out never raises device pixels past budget', () => {
  for (const c of grid()) {
    assert.ok(resolveDpr({ ...c, scale: 0.8 }) <= resolveDpr({ ...c, scale: 1 }));
  }
  const tier = { dprMax: 1.25, dprFloor: 0.5, pxBudget: 3.6e6 };
  const at100 = resolveDpr({ ...tier, native: 2, cssW: 1440, cssH: 900 });
  const at50 = resolveDpr({ ...tier, native: 1, cssW: 2880, cssH: 1800 });
  const uhd = resolveDpr({ ...tier, native: 1, cssW: 3840, cssH: 2160 });
  assert.ok(2880 * 1800 * at50 * at50 <= 3.6e6, `50% zoom ${at50}`);
  assert.ok(3840 * 2160 * uhd * uhd <= 3.6e6, `4K 1x ${uhd}`);
  assert.equal(at100, 1.25);
});

test('AQ governor scales the resolved DPR, never dprMax directly, and resize stays debounced', () => {
  const aq = fs.readFileSync('src/loop/shadows-wind-aq.js', 'utf8');
  const loop = fs.readFileSync('src/loop/frame-loop.js', 'utf8');
  assert.doesNotMatch(aq, /CFG\.dprMax\s*\*/);
  assert.doesNotMatch(aq, /renderer\.setPixelRatio\(/);
  assert.match(aq, /matchMedia\(`\(resolution:/);
  assert.doesNotMatch(loop, /_lastVpH = vpH; resize\(\)/);
});
