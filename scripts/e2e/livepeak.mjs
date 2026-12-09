#!/usr/bin/env node
/**
 * Peak LIVE memory during boot: forces a full GC every 400 ms so uncollected garbage does not inflate the
 * number. This is the figure a memory-limited phone actually has to survive. Real Chrome only; timings are
 * distorted by the forced collections, so read memory from this run and timing from run.mjs.
 *
 *   node scripts/e2e/livepeak.mjs --profile iphone [--query mobile=ultra] [--dist .dev/e2e-dist]
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { serveStatic } from './lib/server.mjs';

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i < 0 ? f : (args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]); };
const root = fileURLToPath(new URL('../../', import.meta.url));
const strip = ({ defaultBrowserType, ...d }) => d;
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, iphone: strip(devices['iPhone 15']), android: strip(devices['Pixel 7']) };
const server = await serveStatic(path.join(root, opt('dist', '.dev/e2e-dist')));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const page = await (await browser.newContext(PROFILES[opt('profile', 'iphone')])).newPage();
await page.addInitScript(`window.__live=[];setInterval(()=>{if(typeof gc==='function'){gc();const m=performance.memory;window.__live.push([Math.round(performance.now()),Math.round(m.usedJSHeapSize/1048576)]);}},400);`);
const q = opt('query', '');
await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__bootProfile && window.__bootProfile.hydratedMs, null, { timeout: 600000, polling: 500 });
await new Promise(r => setTimeout(r, 4000));
const r = await page.evaluate(() => {
  const bp = window.__bootProfile, L = window.__live;
  let acc = 0; const stepsAt = bp.steps.map(([n, ms]) => [n, acc += ms]);
  const peak = L.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
  const atLoader = L.filter(x => x[0] <= bp.totalMs + 500).reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
  return { loaderMs: bp.totalMs, hydratedMs: bp.hydratedMs, peak, peakBeforeLoaderDone: atLoader, steady: L[L.length - 1], series: L.filter((_, i) => i % Math.max(1, Math.floor(L.length / 28)) === 0), steps: bp.steps.filter(s => s[1] > 300) };
});
await browser.close(); await server.close();
console.log(JSON.stringify(r));
