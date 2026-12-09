#!/usr/bin/env node
/**
 * Where does the memory go? Live JS objects by allocation site (sampling heap profiler), ArrayBuffer backing
 * stores, and CPU-side geometry and texture bytes still referenced by the scene. Real Chrome only.
 *
 *   node scripts/e2e/memory.mjs --profile iphone [--query mobile=ultra] [--no-build]
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { serveStatic } from './lib/server.mjs';

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i < 0 ? f : (args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]); };
const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.join(root, '.dev/e2e-dist-debug');
const strip = ({ defaultBrowserType, ...d }) => d;
const PROFILES = { desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, iphone: strip(devices['iPhone 15']), android: strip(devices['Pixel 7']) };
if (!opt('no-build', false)) {
  const b = spawnSync(path.join(root, 'node_modules/.bin/vite'), ['build', '--outDir', dist, '--emptyOutDir', '--minify', 'false', '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
  if (b.status !== 0) process.exit(b.status ?? 1);
}
const server = await serveStatic(dist);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const page = await (await browser.newContext(PROFILES[opt('profile', 'iphone')])).newPage();
const cdp = await page.context().newCDPSession(page);
await cdp.send('HeapProfiler.enable');
await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768 });
const q = opt('query', '');
await page.addInitScript(`window.__peak=0;setInterval(()=>{const m=performance.memory;if(m&&m.usedJSHeapSize>window.__peak)window.__peak=m.usedJSHeapSize;},200);`);
await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
await page.waitForFunction(() => window.__bootProfile && window.__bootProfile.hydratedMs, null, { timeout: 400000, polling: 500 });
await new Promise(r => setTimeout(r, 3000));
await cdp.send('HeapProfiler.collectGarbage');
await new Promise(r => setTimeout(r, 500));
await cdp.send('HeapProfiler.collectGarbage');
const usage = await cdp.send('Runtime.getHeapUsage');
const { profile } = await cdp.send('HeapProfiler.getSamplingProfile');
const census = await page.evaluate(() => {
  const d = window.__dio, seen = new Set(), geo = new Map(), tex = new Map();
  let geoBytes = 0, texBytes = 0;
  const add = (map, k, b) => map.set(k, (map.get(k) || 0) + b);
  d.scene.traverse(o => {
    const g = o.geometry; if (!g) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const key = String(o.userData?.unit || o.userData?.kind || mat?.userData?.patchKey || o.name || mat?.type || 'x').slice(0, 28) + (o.isInstancedMesh ? ':inst' : '');
    const arrs = Object.values(g.attributes).map(a => a?.array ?? a?.data?.array).concat(g.index?.array, o.instanceMatrix?.array, o.instanceColor?.array);
    for (const a of arrs) if (a && a.buffer && !seen.has(a.buffer)) { seen.add(a.buffer); geoBytes += a.buffer.byteLength; add(geo, key, a.buffer.byteLength); }
    const ms = Array.isArray(o.material) ? o.material : mat ? [mat] : [];
    for (const m of ms) for (const src of [m, ...(m.uniforms ? [Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, u?.value]))] : [])]) for (const k in src) {
      const t = src[k]; const data = t && t.isTexture && t.image && t.image.data;
      if (data && data.buffer && !seen.has(data.buffer)) { seen.add(data.buffer); texBytes += data.buffer.byteLength; add(tex, k, data.buffer.byteLength); }
    }
  });
  const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => [k, +(v / 1048576).toFixed(1)]);
  return { geoMB: +(geoBytes / 1048576).toFixed(1), geoTop: top(geo), texMB: +(texBytes / 1048576).toFixed(1), texTop: top(tex), peakMB: Math.round(window.__peak / 1048576), usedMB: Math.round(performance.memory.usedJSHeapSize / 1048576), gl: d.renderer.info.memory };
});
await browser.close(); await server.close();
const bySite = new Map();
const walk = (n, stack) => {
  const f = n.callFrame, name = `${f.functionName || '(anonymous)'} ${f.url ? path.basename(f.url).replace(/-[\w-]{8}\.js$/, '.js') + ':' + (f.lineNumber + 1) : ''}`.trim();
  if (n.selfSize) bySite.set(name, (bySite.get(name) || 0) + n.selfSize);
  for (const c of n.children || []) walk(c, stack);
};
walk(profile.head);
const mb = v => (v / 1048576).toFixed(0).padStart(6);
console.log(`V8 heap used ${mb(usage.usedSize)} MB | ArrayBuffer backing stores ${mb(usage.backingStorageSize ?? 0)} MB | embedder ${mb(usage.embedderHeapUsedSize ?? 0)} MB | performance.memory ${census.usedMB} MB (peak ${census.peakMB} MB)`);
console.log(`scene geometry still on CPU: ${census.geoMB} MB ${JSON.stringify(census.geoTop)}`);
console.log(`texture pixel data on CPU: ${census.texMB} MB ${JSON.stringify(census.texTop)}`);
console.log(`GL objects: ${JSON.stringify(census.gl)}`);
console.log(`\n== live JS objects by allocation site (sampled) ==`);
for (const [k, v] of [...bySite].sort((a, b) => b[1] - a[1]).slice(0, +opt('top', 34))) console.log(`${mb(v)} MB  ${k}`);
