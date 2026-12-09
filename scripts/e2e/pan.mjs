#!/usr/bin/env node
/**
 * Streaming stress: fly a fixed route across the city and report frame pacing, long tasks, memory and the
 * state of the residency systems. Use it to compare two configurations of one build:
 *
 *   node scripts/e2e/pan.mjs --profile desktop --configs "cold=0;cold=1" [--dist .dev/e2e-dist] [--seconds 40]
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
const seconds = +opt('seconds', 40);
for (const q of String(opt('configs', '')).split(';')) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await (await browser.newContext(PROFILES[opt('profile', 'desktop')])).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__bootProfile && window.__bootProfile.hydratedMs, null, { timeout: 600000, polling: 500 });
  await new Promise(r => setTimeout(r, 6000));
  const r = await page.evaluate(async secs => {
    const d = window.__dio, R = d.renderer, dts = [];
    // Waypoints: Monas -> Thamrin -> Semanggi -> Senayan -> Grogol -> Tanah Abang -> Monas, at street-detail zoom.
    const route = [[-42, -910], [-600, 1300], [-1700, 3600], [-2500, 4800], [-3900, -900], [-1800, -100], [-42, -910]];
    const t0 = performance.now(); let p = t0, lost = 0;
    R.domElement.addEventListener('webglcontextlost', () => lost++);
    while (performance.now() - t0 < secs * 1000) {
      const u = ((performance.now() - t0) / (secs * 1000)) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(u)), f = u - i;
      d.CAM.goal.x = route[i][0] + (route[i + 1][0] - route[i][0]) * f; d.CAM.goal.z = route[i][1] + (route[i + 1][1] - route[i][1]) * f; d.CAM.goal.zoom = 3.2;
      await new Promise(r => requestAnimationFrame(r));
      const n = performance.now(); dts.push(n - p); p = n;
    }
    dts.sort((a, b) => a - b);
    const q = f => +dts[Math.min(dts.length - 1, Math.floor(dts.length * f))].toFixed(1);
    if (typeof gc === 'function') { gc(); gc(); }
    return { frames: dts.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +dts[dts.length - 1].toFixed(0), over100: dts.filter(v => v > 100).length, heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), geometries: R.info.memory.geometries, textures: R.info.memory.textures, contextLost: lost, cold: window.__coldStore ? window.__coldStore.getStats() : null };
  }, seconds);
  console.log(`[${q}] ${JSON.stringify(r)}${errors.length ? ' errors ' + JSON.stringify([...new Set(errors)].slice(0, 3)) : ''}`);
  await browser.close();
}
await server.close();
