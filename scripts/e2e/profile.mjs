#!/usr/bin/env node
/**
 * CPU attribution in real Chrome: where does the main thread spend boot, or a steady frame?
 *
 *   node scripts/e2e/profile.mjs --phase boot  --profile iphone
 *   node scripts/e2e/profile.mjs --phase frame --profile desktop --scene cbd --seconds 6
 *
 * Builds an unminified bundle so the report names real functions.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { serveStatic } from './lib/server.mjs';

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i < 0 ? f : (args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]); };
const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.join(root, '.dev/e2e-dist-debug');
const phase = opt('phase', 'boot'), profileName = opt('profile', 'iphone'), top = +opt('top', 28);
const SCENES = { default: null, overview: [0, 1200, 0.45, 0.785, 0, 14], cbd: [-500, 1258, 2.74, 3.927, 0, 14], kampung: [-1718, -1727, 9.5, 0.785, 0, 14], street: [-985, 2512, 6.0, 0.4, 0, 14] };
const strip = ({ defaultBrowserType, ...d }) => d;
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, iphone: strip(devices['iPhone 15']), android: strip(devices['Pixel 7']) };

if (!opt('no-build', false)) {
  const b = spawnSync(path.join(root, 'node_modules/.bin/vite'), ['build', '--outDir', dist, '--emptyOutDir', '--minify', 'false', '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
  if (b.status !== 0) process.exit(b.status ?? 1);
}
const server = await serveStatic(dist);
const browser = await chromium.launch({ channel: 'chrome', headless: !opt('headed', false), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const page = await (await browser.newContext(PROFILES[profileName])).newPage();
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
const q = opt('query', '');
let marks = null;
if (phase === 'boot') {
  await cdp.send('Profiler.start');
  await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => !!window.__bootProfile, null, { timeout: 240000, polling: 250 });
  if (opt('hydrate', false)) await page.waitForFunction(() => window.__bootProfile.hydratedMs, null, { timeout: 300000, polling: 500 });
  marks = await page.evaluate(() => ({ loaderMs: window.__bootProfile.totalMs, hydratedMs: window.__bootProfile.hydratedMs, steps: window.__bootProfile.steps, fl: window.__flProf }));
} else {
  await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__bootProfile && window.__bootProfile.hydratedMs, null, { timeout: 300000, polling: 500 });
  const jump = SCENES[opt('scene', 'default')];
  if (jump) await page.evaluate(j => window.__jaksimJump(...j), jump);
  await new Promise(r => setTimeout(r, 5000));
  await cdp.send('Profiler.start');
  marks = await page.evaluate(async secs => { let f = 0; const t = performance.now(); while (performance.now() - t < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); f++; } const d = window.__dio; return { frames: f, seconds: secs, cpuMs: +d.AQ.cpuMs.toFixed(1), gpuMs: +d.AQ.gpuMs.toFixed(1), aq: d.AQ.lvl }; }, +opt('seconds', 6));
}
const { profile } = await cdp.send('Profiler.stop');
await browser.close();
await server.close();

const byId = new Map(profile.nodes.map(n => [n.id, n]));
const self = new Map();
const dt = profile.timeDeltas, total = dt.reduce((a, b) => a + b, 0) / 1000;
for (let i = 0; i < profile.samples.length; i++) self.set(profile.samples[i], (self.get(profile.samples[i]) || 0) + dt[i] / 1000);
const parent = new Map();
for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const key = n => { const f = n.callFrame; return `${f.functionName || '(anonymous)'} ${f.url ? path.basename(f.url).replace(/-[\w-]{8}\.js$/, '.js') + ':' + (f.lineNumber + 1) : ''}`.trim(); };
const fnSelf = new Map(), fnTotal = new Map(), owner = new Map();
// First application frame above each native/GL sample, so driver time is charged to the code that asked for it.
const appCaller = id => { let cur = parent.get(id); while (cur !== undefined) { const n = byId.get(cur); if (n.callFrame.url && !/node_modules|three/.test(n.callFrame.url) && n.callFrame.functionName) return key(n); cur = parent.get(cur); } return '(root)'; };
for (const [id, ms] of self) {
  const n = byId.get(id), k = key(n);
  fnSelf.set(k, (fnSelf.get(k) || 0) + ms);
  if (!n.callFrame.url) { const o = `${n.callFrame.functionName} <- ${appCaller(id)}`; owner.set(o, (owner.get(o) || 0) + ms); }
  const seen = new Set();
  for (let cur = id; cur !== undefined; cur = parent.get(cur)) { const kk = key(byId.get(cur)); if (!seen.has(kk)) { seen.add(kk); fnTotal.set(kk, (fnTotal.get(kk) || 0) + ms); } }
}
const fmt = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => `${v.toFixed(0).padStart(7)} ms  ${k}`).join('\n');
console.log(`phase=${phase} profile=${profileName} sampled=${total.toFixed(0)} ms marks=${JSON.stringify(marks).slice(0, 900)}`);
console.log(`\n== self time ==\n${fmt(fnSelf)}`);
console.log(`\n== native/GL time by the app function that triggered it ==\n${fmt(owner)}`);
console.log(`\n== inclusive time ==\n${fmt(new Map([...fnTotal].filter(([k]) => !/^\(root\)|^\(program\)|^\(idle\)/.test(k))))}`);
fs.mkdirSync(path.join(root, '.dev/e2e'), { recursive: true });
fs.writeFileSync(path.join(root, `.dev/e2e/${opt('label', phase + '-' + profileName)}.cpuprofile`), JSON.stringify(profile));
