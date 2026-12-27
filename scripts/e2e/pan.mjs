#!/usr/bin/env node
/**
 * Streaming stress: fly a fixed route across the city and report frame pacing, long tasks, memory and the
 * state of the residency systems. Use it to compare two configurations of one build:
 *
 *   node scripts/e2e/pan.mjs --profile desktop --configs "cold=0;cold=1" [--dist .dev/e2e-dist] [--seconds 40]
 *   node scripts/e2e/pan.mjs --dist dist --profile hd --regions --seconds 32
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { serveStatic } from './lib/server.mjs';

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i < 0 ? f : (args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]); };
const root = fileURLToPath(new URL('../../', import.meta.url));
const strip = ({ defaultBrowserType, ...d }) => d;
const PROFILES = { hd: { viewport: { width: 1280, height: 720 } }, desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, iphone: strip(devices['iPhone 15']), android: strip(devices['Pixel 7']) };
const server = await serveStatic(path.join(root, opt('dist', '.dev/e2e-dist')));
const seconds = +opt('seconds', 40);
const regions = opt('regions', false);
try {
  for (const q of String(opt('configs', '')).split(';')) {
    const browser = await chromium.launch({ channel: opt('channel', 'chrome'), headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
    try { await run(browser, q); }
    finally { await browser.close(); }
  }
} finally {
  await server.close();
}

async function run(browser, q) {
  const page = await (await browser.newContext(PROFILES[opt('profile', 'desktop')])).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${server.url}/?e2e=1${q ? '&' + q : ''}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__bootProfile && window.__bootProfile.hydratedMs, null, { timeout: 600000, polling: 500 });
  if (regions) await page.waitForFunction(() => window.__bootProfile.presentedMs, null, { timeout: 300000 });
  else await new Promise(r => setTimeout(r, 6000));
  const measure = async phase => page.evaluate(async ({ secs, phase }) => {
    const d = window.__dio, R = d.renderer, dts = [];
    const stages = window.__profStats;
    if (stages) for (const stage of Object.values(stages)) stage.max = 0;
    const stagePeaks = () => stages && Object.entries(stages).map(([k,v]) => [k, Math.round(v.max)])
      .sort((a,b) => b[1] - a[1]).slice(0, 5);
    const gl = R.getContext(), timings = {}, originals = [];
    let calls = 0, bytes = 0, largest = null;
    if (stages) {
      for (const key of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'getProgramParameter',
        'getUniformLocation', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const fn = gl[key], info = timings[key] = { ms: 0, max: 0 };
        originals.push(() => { gl[key] = fn; });
        gl[key] = function(...args) {
          if (key === 'bufferData') { calls++; bytes += args[1]?.byteLength || 0; }
          const start = performance.now();
          const result = fn.apply(this, args);
          const ms = performance.now() - start;
          info.ms += ms;
          info.max = Math.max(info.max, ms);
          return result;
        };
      }
      const draw = R.renderBufferDirect;
      originals.push(() => { R.renderBufferDirect = draw; });
      R.renderBufferDirect = function(camera, scene, geo, mat, obj, group) {
        const count = Math.min(geo.drawRange.count, group?.count ?? geo.index?.count ?? geo.attributes.position?.count)
          * (obj.isInstancedMesh ? obj.count : 1);
        if (count > (largest?.count ?? 0)) largest = { count, name: obj.name, material: mat.name, unit: obj.userData.unit, instances: obj.count };
        return draw.apply(this, arguments);
      };
    }
    // Waypoints: Monas -> Thamrin -> Semanggi -> Senayan -> Grogol -> Tanah Abang -> Monas, at street-detail zoom.
    const route = [[-42, -910], [-600, 1300], [-1700, 3600], [-2500, 4800], [-3900, -900], [-1800, -100], [-42, -910]];
    if (phase) route.splice(-1, 0, [-2900, 470]);
    const tasks = [];
    const collect = entries => { for (const e of entries) tasks.push(e.duration); };
    const observer = new PerformanceObserver(list => collect(list.getEntries()));
    observer.observe({ type: 'longtask' });
    // Attribute long frames separately from tasks. A compositor stall can
    // leave a large rAF gap without a corresponding long script.
    let slowFrame = null, worstGap = 0, gapContext = null;
    const recordFrame = entries => {
      for (const e of entries) {
        if (e.startTime < t0 || e.duration <= (slowFrame?.duration || 0)) continue;
        const s = e.scripts.reduce((a, b) => a?.duration > b.duration ? a : b, null);
        slowFrame = { duration: Math.round(e.duration), scriptMs: Math.round(s?.duration || 0),
          source: s && `${s.sourceURL.split('/').pop()}:${s.sourceCharPosition}`, invoker: s?.invoker };
      }
    };
    const frames = phase && PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')
      ? new PerformanceObserver(list => recordFrame(list.getEntries())) : null;
    frames?.observe({ type: 'long-animation-frame' });
    const t0 = performance.now(); let p = t0, lost = 0;
    let openFrames = 0, crossingFrames = 0, movingWithDoors = 0, badLodFrames = 0;
    let peakBytes = 0, overBudget = 0;
    const onLoss = () => lost++;
    R.domElement.addEventListener('webglcontextlost', onLoss);
    let last = -1, lastJump = -Infinity;
    const dwell = secs * 1000 / route.length;
    while (phase ? last < route.length - 1 || p - lastJump < dwell : p - t0 < secs * 1000) {
      if (phase) {
        // A long frame must not collapse all remaining stops into consecutive jumps.
        if (last < route.length - 1 && p - lastJump >= dwell) {
          lastJump = p;
          window.__jaksimJump(...route[++last], 3, .785, 0, 14);
        }
      } else {
        const u = ((performance.now() - t0) / (secs * 1000)) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(u)), f = u - i;
        d.CAM.goal.x = route[i][0] + (route[i + 1][0] - route[i][0]) * f;
        d.CAM.goal.z = route[i][1] + (route[i + 1][1] - route[i][1]) * f;
        d.CAM.goal.zoom = 3.2;
      }
      await new Promise(r => requestAnimationFrame(r));
      const n = performance.now();
      const store = window.__coldStore;
      if (store) {
        peakBytes = Math.max(peakBytes, store.gpuBytes);
        if (store.gpuBytes > store.gpuBudgetBytes) overBudget++;
      }
      if (phase) {
        const lod = window.__architectureAudit().lod;
        if (lod.gaps || lod.duplicate || lod.premature) badLodFrames++;
        let open = false, crossing = false;
        for (const train of d.TRAINS) {
          open ||= train.doorOpen > 0.01;
          crossing ||= train.passengersCrossing > 0;
          if ((train.doorOpen > 0.01 || train.passengersCrossing > 0) && Math.abs(train.v) >= 0.1) movingWithDoors++;
        }
        if (open) openFrames++;
        if (crossing) crossingFrames++;
      }
      if (phase && n - p > worstGap) {
        worstGap = n - p;
        gapContext = { waypoint: last, moduleAtResume: window.__modKey, heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), stagePeaks: stagePeaks(),
          uploads: stages ? calls : null, uploadMB: stages ? +(bytes / 1048576).toFixed(2) : null };
      }
      bytes = calls = 0;
      dts.push(n - p); p = n;
    }
    collect(observer.takeRecords());
    for (const restore of originals) restore();
    observer.disconnect();
    if (frames) { recordFrame(frames.takeRecords()); frames.disconnect(); }
    R.domElement.removeEventListener('webglcontextlost', onLoss);
    dts.sort((a, b) => a - b);
    const q = f => +dts[Math.min(dts.length - 1, Math.floor(dts.length * f))].toFixed(1);
    if (!phase && typeof gc === 'function') { gc(); gc(); }
    const metrics = {
      frames: dts.length, p50: q(.5), p95: q(.95), p99: q(.99), max: q(1),
      over100: dts.filter(v => v > 100).length, longTasks: tasks.length, longestTask: Math.max(0, ...tasks),
      heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576),
      geometries: R.info.memory.geometries, textures: R.info.memory.textures,
      contextLost: lost, cold: window.__coldStore?.getStats() ?? null, peakMB: peakBytes / 1048576, overBudget,
    };
    if (phase) {
      const { lod, regions, places } = window.__architectureAudit();
      // Expensive city audits are snapshots, taken outside the timed route.
      const rail = window.__railAudit(), npc = window.__npcAudit(), traffic = window.__tollTrafficAudit();
      const ctrl = d.junctionController;
      let arms = 0, signalMismatch = 0;
      for (const j of ctrl.signalized) for (const a of j.arms) {
        if (j.blackout || a.isToll || !a.edge.light) continue;
        const { sig, grp } = a.edge.light;
        const movement = ctrl.getMovementSignal(j.id, a.armIdx);
        arms++;
        if ((movement === 'G' || movement === 'g') !== (d.sigState(sig, grp) === 'g')) signalMismatch++;
      }
      const { bodies, satOverlaps, maxPenM, offenders } = traffic.spatialPhysics;
      metrics.sim = { arms, signalMismatch, bodies, satOverlaps, maxPenM, offenders, sameLaneOverlaps: traffic.overlapCount,
        slips: traffic.nonholonomicKinematics.stationarySlipEvents, trains: rail.totalTrains,
        openFrames, crossingFrames, movingWithDoors, transactions: rail.transactions,
        activePeds: npc.activePeds, spawnShortfall: npc.spawnShortfall, invariants: npc.invariantsPassed, boardings: npc.transitBoardings,
        alightings: npc.transitAlightings, loopFaults: window.__worldClock?.().loopFaultCount,
        violations: npc.invariantsPassed === '8/8' ? undefined : npc.invariants, nav: npc.navWorld };
      const driver = stages && Object.entries(timings).map(([key, t]) => [key, Math.round(t.ms), Math.round(t.max)]);
      return { phase, durationMs: Math.round(p - t0), ...metrics, slowFrame, gapContext, stagePeaks: stagePeaks(), driver, largest, gpu: window.__passGpuMs, states: regions.byState, places, lod, badLodFrames, worker: window.__lmkDedupStats?.worker,
        presented: window.__bootProfile.presentedMs, perf: JSON.parse(document.documentElement.dataset.perf || '{}') };
    }
    return metrics;
  }, { secs: seconds, phase });
  for (const phase of regions ? ['first', 'resident'] : [null]) {
    if (phase === 'resident') {
      // Mobile deliberately does not idle-build distant districts. Request
      // the stress set between routes without bypassing the memory governor.
      await page.evaluate(preload => {
        const start = performance.now();
        window.__panSettle = { start, last: start, maxMs: 0, over100: 0, badLodFrames: 0, peakBytes: 0, overBudget: 0 };
        if (preload) for (const zone of __worldStreamer.getStats().zones) {
          if (zone.state !== 'resident') __worldStreamer.requestRegion(zone.id);
        }
      }, !!opt('preload-resident', false));
      // Don't let deferred work disappear between the two timed routes.
      const wait = await page.waitForFunction(() => {
        const now = performance.now();
        const s = window.__panSettle;
        s.maxMs = Math.max(s.maxMs, now - s.last);
        if (now - s.last > 100) s.over100++;
        s.last = now;
        const store = window.__coldStore;
        if (store) {
          s.peakBytes = Math.max(s.peakBytes, store.gpuBytes);
          if (store.gpuBytes > store.gpuBudgetBytes) s.overBudget++;
        }
        const { lod, regions } = window.__architectureAudit();
        if (lod.gaps || lod.duplicate || lod.premature) s.badLodFrames++;
        const states = regions.byState, lost = window.__dio.renderer.getContext().isContextLost();
        if (!__worldStreamer.allDone() && !states.failed && !lost) return false;
        delete window.__panSettle;
        return { phase: 'settling', durationMs: Math.round(now - s.start), maxMs: Math.round(s.maxMs),
          over100: s.over100, badLodFrames: s.badLodFrames, contextLost: lost, peakMB: s.peakBytes / 1048576, overBudget: s.overBudget,
          sincePresentationMs: Math.round(now - __bootProfile.presentedMs), states };
      }, null, { timeout: 300000 });
      const settling = await wait.jsonValue();
      await wait.dispose();
      console.log(`[${q}] ${JSON.stringify(settling)}`);
      if (settling.states.failed || settling.contextLost) { process.exitCode = 1; break; }
      if (settling.over100 || settling.badLodFrames || settling.overBudget) process.exitCode = 1;
    }
    const r = await measure(phase);
    console.log(`[${q}] ${JSON.stringify(r)}${errors.length ? ' errors ' + JSON.stringify([...new Set(errors)].slice(0, 3)) : ''}`);
    if (r.contextLost || r.states?.failed || r.badLodFrames || r.overBudget || r.lod?.gaps || r.lod?.duplicate || r.lod?.premature || errors.length) process.exitCode = 1;
    if (r.sim && (r.over100 || !r.sim.arms || !r.sim.bodies || !r.sim.trains || r.sim.signalMismatch || r.sim.movingWithDoors ||
      r.sim.sameLaneOverlaps !== 0 || r.sim.slips || r.worker?.fallbacks ||
      r.sim.loopFaults || r.sim.satOverlaps || r.sim.spawnShortfall || !r.sim.transactions.conserved || r.sim.invariants !== '8/8')) process.exitCode = 1;
  }
}
