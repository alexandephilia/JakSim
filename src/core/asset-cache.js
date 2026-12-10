/**
 * Persistent binary asset cache shared across main thread and Dedicated Web Workers.
 *
 * Features:
 * - Zero DOM dependencies (works identically in Window and DedicatedWorkerGlobalScope)
 * - In-flight request deduplication (prevents duplicate concurrent fetches for the same URL)
 * - Dual persistent backend: Cache Storage (`jaksim-assets-v1`) with automatic IndexedDB
 *   (`jaksim-asset-cache-v1`) fallback for Safari/WebKit or contexts where Cache API is disabled
 * - Namespaced versioned cache keys (`__jkn` + `__jkv`) so pruning one asset family (e.g.
 *   `prebaked`) NEVER evicts another family (e.g. `parcels`)
 * - Returns fresh detachable ArrayBuffers ready for zero-copy transferable handoff + telemetry
 */

export const ASSET_CACHE_NAME = 'jaksim-assets-v1';
const IDB_NAME = 'jaksim-asset-cache-v1';
const IDB_STORE = 'assets';

const _inFlight = new Map();
let _idbPromise = null;

function hasCacheApi() {
  try {
    return typeof caches !== 'undefined' && typeof caches.open === 'function';
  } catch (_) {
    return false;
  }
}

function hasIdb() {
  try {
    return typeof indexedDB !== 'undefined' && typeof indexedDB.open === 'function';
  } catch (_) {
    return false;
  }
}

function openAssetIdb() {
  if (_idbPromise) return _idbPromise;
  _idbPromise = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { _idbPromise = null; reject(req.error || new Error('IDB open failed')); };
    } catch (e) {
      _idbPromise = null;
      reject(e);
    }
  });
  return _idbPromise;
}

async function readIdb(key) {
  if (!hasIdb()) return null;
  try {
    const db = await openAssetIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        const v = req.result;
        if (v instanceof ArrayBuffer) resolve(v);
        else if (ArrayBuffer.isView(v)) resolve(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength));
        else resolve(null);
      };
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

async function writeIdb(key, buf) {
  if (!hasIdb() || !buf || !buf.byteLength) return false;
  try {
    const db = await openAssetIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(buf, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (_) {
    return false;
  }
}

function makeCacheKey(url, versionTag = '', namespace = '') {
  if (!versionTag && !namespace) return url;
  try {
    const u = new URL(url, typeof location !== 'undefined' ? location.href : 'http://localhost/');
    if (namespace) u.searchParams.set('__jkn', String(namespace));
    if (versionTag) u.searchParams.set('__jkv', String(versionTag));
    return u.href;
  } catch (_) {
    return `${url}#${namespace}:${versionTag}`;
  }
}

function isCacheDisabled(url) {
  try {
    if (typeof location !== 'undefined' && /[?&]nocache=1\b/.test(location.search)) return true;
    if (typeof url === 'string' && /[?&]nocache=1\b/.test(url)) return true;
  } catch (_) {}
  return false;
}

/**
 * Fetch a binary asset as an ArrayBuffer with persistent Cache Storage / IndexedDB + in-flight dedup.
 * When multiple concurrent callers await the same URL, each caller receives its own detachable
 * ArrayBuffer so transferable `postMessage(..., [buf])` never fails.
 */
export async function fetchCachedArrayBuffer(url, opts = {}) {
  const versionTag = opts.versionTag || '';
  const namespace = opts.namespace || '';
  const skipCache = !!opts.skipCache || isCacheDisabled(url);
  const signal = opts.signal || undefined;
  const dedupKey = `${url}|${namespace}|${versionTag}|${skipCache ? 1 : 0}`;

  const existing = _inFlight.get(dedupKey);
  if (existing) {
    const res = await existing;
    return {
      buf: res.buf.slice(0),
      cacheHit: res.cacheHit,
      bytes: res.bytes,
      fetchMs: res.fetchMs,
      deduped: true,
    };
  }

  const run = (async () => {
    const t0 = performance.now();
    const cacheKey = makeCacheKey(url, versionTag, namespace);

    // 1) Try persistent Cache API first, then IndexedDB fallback (e.g. Safari/WebKit non-secure or restricted Cache API)
    if (!skipCache) {
      if (hasCacheApi()) {
        try {
          const cache = await caches.open(ASSET_CACHE_NAME);
          const cached = await cache.match(cacheKey);
          if (cached && cached.ok) {
            const buf = await cached.arrayBuffer();
            if (buf && buf.byteLength > 0) {
              return {
                buf,
                cacheHit: true,
                bytes: buf.byteLength,
                fetchMs: Math.round(performance.now() - t0),
                deduped: false,
              };
            }
          }
        } catch (_) {}
      }
      const idbBuf = await readIdb(cacheKey);
      if (idbBuf && idbBuf.byteLength > 0) {
        return {
          buf: idbBuf,
          cacheHit: true,
          bytes: idbBuf.byteLength,
          fetchMs: Math.round(performance.now() - t0),
          deduped: false,
        };
      }
    }

    // 2) Fetch from network
    const res = await fetch(url, signal ? { signal } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);

    let storedInCacheApi = false;
    let cloneForCache = null;
    if (!skipCache && hasCacheApi()) {
      try {
        cloneForCache = res.clone();
      } catch (_) {}
    }

    const buf = await res.arrayBuffer();

    // Persist compressed wire bytes (awaited by short-lived workers like osm.worker.js before terminate)
    let persistPromise = null;
    if (!skipCache) {
      if (cloneForCache && hasCacheApi()) {
        persistPromise = caches.open(ASSET_CACHE_NAME)
          .then(cache => cache.put(cacheKey, cloneForCache))
          .then(() => { storedInCacheApi = true; })
          .catch(() => {
            // If Cache API put fails (Safari/WebKit quota or context restriction), persist to IndexedDB
            if (!storedInCacheApi && buf && buf.byteLength) {
              return writeIdb(cacheKey, buf.slice(0)).catch(() => {});
            }
          });
      } else if (hasIdb() && buf && buf.byteLength) {
        persistPromise = writeIdb(cacheKey, buf.slice(0)).catch(() => {});
      }
    }
    if (opts.awaitPersist && persistPromise) {
      await persistPromise;
    }

    return {
      buf,
      cacheHit: false,
      bytes: buf.byteLength,
      fetchMs: Math.round(performance.now() - t0),
      deduped: false,
    };
  })();

  _inFlight.set(dedupKey, run);
  try {
    const out = await run;
    return out;
  } finally {
    if (_inFlight.get(dedupKey) === run) _inFlight.delete(dedupKey);
  }
}

/**
 * Remove stale versioned entries from `jaksim-assets-v1` (and IndexedDB fallback) scoped to
 * `namespace` so pruning one manifest (e.g. `prebaked`) never evicts another (e.g. `parcels`).
 */
export async function pruneAssetCache(activeVersionTag = '', namespace = '') {
  if (!activeVersionTag) return 0;
  const verToken = `__jkv=${encodeURIComponent(String(activeVersionTag))}`;
  const nsToken = namespace ? `__jkn=${encodeURIComponent(String(namespace))}` : '';
  const isStaleKey = (k) => {
    if (typeof k !== 'string' || !k.includes('__jkv=')) return false;
    if (nsToken && !k.includes(nsToken)) return false;
    return !k.includes(verToken);
  };

  let removed = 0;
  if (hasCacheApi()) {
    try {
      const cache = await caches.open(ASSET_CACHE_NAME);
      const keys = await cache.keys();
      for (let i = 0; i < keys.length; i++) {
        const reqUrl = keys[i].url || '';
        if (isStaleKey(reqUrl)) {
          const ok = await cache.delete(keys[i]);
          if (ok) removed++;
        }
      }
    } catch (_) {}
  }
  if (hasIdb()) {
    try {
      const db = await openAssetIdb();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const req = store.getAllKeys();
        req.onsuccess = () => {
          const keys = req.result || [];
          for (let i = 0; i < keys.length; i++) {
            if (isStaleKey(keys[i])) {
              store.delete(keys[i]);
              removed++;
            }
          }
        };
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {}
  }
  return removed;
}

export async function gunzipArrayBuffer(buf) {
  const u8 = new Uint8Array(buf);
  const isGz = u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b;
  if (!isGz) return buf;
  return await new Response(
    new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
}
