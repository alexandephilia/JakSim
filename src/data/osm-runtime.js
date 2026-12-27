import { admitGambirTreeData } from '../world/gambir-ground-admission.js';
/**
 * Browser runtime OSM world loader (ZERO build-time polygon-clipping dependencies!).
 * Separated from `osm-loader.js`'s build-time `fuseRecords` / `martinez-polygon-clipping`
 * helpers so Rollup never leaks the 1.56 MB `landmarks-south` chunk into Frame-1 boot.
 */

import { gambirScene } from '../ui/gambir-scene.js';
import { createGambirDrawing } from '../ui/gambir-drawing.js';
import { fetchCachedArrayBuffer, pruneAssetCache } from '../core/asset-cache.js';
import { assetManager } from '../core/asset-manager.js';

async function fetchOsmOffThread(url, skipWorkerClone = false, onMetric = null, cacheOpts = {}) {
  const versionTag = cacheOpts.versionTag || '';
  const namespace = cacheOpts.namespace || 'world';
  if (!skipWorkerClone && typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(new URL('../workers/osm.worker.js', import.meta.url), { type: 'module' });
      return await new Promise((resolve, reject) => {
        worker.onmessage = (ev) => {
          worker.terminate();
          if (ev.data?.ok) {
            if (onMetric && ev.data.metrics) {
              try { onMetric(url, ev.data.metrics); } catch (_) {}
            }
            resolve(ev.data.data);
          } else {
            reject(new Error(ev.data?.error || 'osm-worker failed'));
          }
        };
        worker.onerror = (err) => {
          worker.terminate();
          reject(err);
        };
        worker.onmessageerror = (err) => {
          worker.terminate();
          reject(err);
        };
        worker.postMessage({ url, versionTag, namespace });
      });
    } catch (_) {
      // Fall back cleanly to main-thread fetch + DecompressionStream
    }
  }
  const fetched = await fetchCachedArrayBuffer(url, { versionTag, namespace, expectGzip: true, awaitPersist: true });
  const tDec0 = performance.now();
  let buf = fetched.buf;
  const u8 = new Uint8Array(buf);
  const isGz = u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b;
  let parsed;
  if (!isGz) {
    parsed = JSON.parse(new TextDecoder().decode(u8));
    buf = null;
  } else {
    const text = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    buf = null;
    parsed = JSON.parse(text);
  }
  if (onMetric) {
    try {
      onMetric(url, {
        cacheHit: fetched.cacheHit,
        bytes: fetched.bytes,
        fetchMs: fetched.fetchMs,
        decompMs: Math.round(performance.now() - tDec0),
        deduped: fetched.deduped,
        corruptEvicted: fetched.corruptEvicted,
      });
    } catch (_) {}
  }
  return parsed;
}

export async function initOsmData(ctx) {
  const { $, CFG, LMAP, loaderSet, tick0 } = ctx;
  loaderSet('Memuat data OSM…', 0.05);
  await tick0();

  await assetManager.init(import.meta.env?.BASE_URL || '/');
  const worldParams = new URLSearchParams(window.location.search);
  const worldVariant = worldParams.get('fusion') === 'canonical' || worldParams.get('world') === 'canonical' ? 'canonical' : '';
  const worldLogical = worldVariant === 'canonical' ? 'compiled/world-canonical.json.gz' : 'compiled/world.json.gz';
  const worldEntry = assetManager.getEntry(worldLogical);
  const worldHash = worldEntry?.sha256 || '';
  const dataUrl = new URL(assetManager.resolveUrl(worldLogical), window.location.href).href;

  if (worldHash) {
    pruneAssetCache(worldHash, 'world').catch(() => {});
  }
  const recordAsset = (url, m) => {
    ctx.loaderPipeline?.recordAsset?.(url, m);
    assetManager.recordTransfer(worldLogical, {
      bytes: m?.bytes || 0,
      source: m?.cacheHit ? 'l3' : 'network',
      deduped: !!m?.deduped,
      corruptEvicted: !!m?.corruptEvicted,
    });
  };
  // On mobileLite, decode directly on main thread to avoid 2x structured-clone RAM spike (~380 MB -> ~190 MB)!
  let RAW = await fetchOsmOffThread(dataUrl, !!CFG.mobileLite, recordAsset, {
    versionTag: worldHash,
    namespace: 'world',
  });
  const META = RAW[0];
  const [LON0, LAT0, KX, KZ] = META.o, Qd = META.q;
  const toLL = (x, z) => [x / KX + LON0, -z / KZ + LAT0];
  const toXZ = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
  const [SX0, SZ0, SX1, SZ1] = META.slab, SW = SX1 - SX0, SD = SZ1 - SZ0;
  const pts2 = a => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };

  const REC = { b: [], r: [], a: [], l: [], w: [], p: [] };
  ctx.state.TREEDATA = [];
  ctx.state.ROOFD = [];
  ctx.state.HIREC = null;
  const DX = {};
  for (let i = 1; i < RAW.length; i++) {
    const r = RAW[i];
    if (r.siteRole === 'held' || r.siteRole === 'roof-child') continue;
    if (REC[r.k]) REC[r.k].push(r);
    else if (r.k === 'trees') ctx.state.TREEDATA = r.d;
    else if (r.k === 'roof') ctx.state.ROOFD = r.d;
    else if (r.k === 'hi') ctx.state.HIREC = r;
    else DX[r.k] = r;
  }
  // Before navigation, rendering and parcel registration consume the same source positions.
  ctx.state.TREEDATA=admitGambirTreeData({REC,Qd},ctx.state.TREEDATA);
  RAW = null; // Release parsed root array reference immediately for GC

  // Show only a compact, read-only model of the opening camera. The live world
  // remains the sole owner of navigation, rendering, and presentation readiness.
  const loader = $('#loader');
  let cv = $('#lmap');
  if (loader && cv) {
    const reduced = ctx.REDUCED, lite = CFG.mobileLite;
    let scene = gambirScene(REC, Qd, toXZ(...CFG.start), CFG);
    const viewport = () => {
      const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
      return [w, h, Math.min(devicePixelRatio || 1, 1.6, Math.sqrt((lite ? 550000 : 1600000) / (w * h)))];
    };
    let worker, paint, disposed = false, last = -1;
    const init = () => ({ t: 'init', scene, reduced, lite, paused: document.hidden, size: viewport(), progress: LMAP.p });
    const painted = () => {
      loader.classList.add('mapped');
      if (worker) scene = null; // Worker has taken ownership of the compact copy.
    };
    function fallback() {
      if (disposed || paint) return;
      worker?.terminate();
      worker = null;
      if (!scene) return; // Preserve the last composited frame if the worker stops.
      const replacement = cv.cloneNode(false);
      cv.replaceWith(replacement);
      cv = replacement;
      try {
        paint = createGambirDrawing({ ...init(), canvas: cv }, painted);
      } catch {
        // A missing canvas API must never hold the city behind the loader.
        loader.classList.remove('mapped');
      }
    }
    if (!lite && !reduced && cv.transferControlToOffscreen && typeof Worker !== 'undefined') {
      try {
        worker = new Worker(new URL('../workers/gambir-opening.worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = painted;
        worker.onerror = e => { e.preventDefault(); fallback(); };
        const canvas = cv.transferControlToOffscreen();
        worker.postMessage({ ...init(), canvas }, [canvas]);
      } catch { fallback(); }
    } else fallback();
    const send = msg => {
      try {
        if (worker) worker.postMessage(msg);
        else paint?.(msg);
      } catch {
        // A lost drawing surface must not block the live frame or the HUD.
        LMAP.dispose?.();
      }
    };
    const visibility = () => send(document.hidden ? { t: 'pause' } : { t: 'resume', progress: LMAP.p, size: viewport() });
    const resize = () => { if (!document.hidden) send({ t: 'resize', size: viewport() }); };
    LMAP.draw = () => {
      if (LMAP.p === last || LMAP.p === 1) return;
      last = LMAP.p;
      send({ t: 'progress', progress: last });
    };
    LMAP.finish = () => send({ t: 'finish' });
    LMAP.dispose = () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
      if (worker) worker.terminate();
      else paint?.({ t: 'stop' });
      worker = paint = scene = LMAP.draw = LMAP.finish = LMAP.dispose = null;
    };
    ctx.resources?.createScope('gambir-opening').trackCleanup(() => LMAP.dispose?.());
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
  }

  window.__overtureGapfill = META.gapfill;
  if ($('#osmts')) {
    $('#osmts').textContent = 'data ' + new Date(META.ts).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) + ' WIB';
  }
  Object.assign(ctx, { DX, META, Qd, REC, SD, SW, SX0, SX1, SZ0, SZ1, pts2, toLL, toXZ, worldHash });
}
