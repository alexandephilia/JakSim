/**
 * Persistent OPFS / IndexedDB packed binary cache for PlaceStreamer 210m cells.
 *
 * Stores the exact Transferable typed-array output of `geo-pack.worker.js`
 * (`matResults`, `siteRes`, `brandData`, plus procedural `seats` & `interactions`)
 * keyed by `(buildRevision, cellKey, cellVersion, hostCount)`.
 *
 * On revisit after LRU eviction or across browser reloads (F5):
 *  - Zero `emitBuildingDetail`, zero `.bin.gz` decode, zero worker vertex packing
 *  - Checksum-verified (`JKP1` header + FNV-1a 32-bit CRC) with automatic corrupt eviction
 *  - Bounded entry cap (`MAX_CELLS = 192`) + stale-revision auto-pruning
 */

import { isCacheDisabled } from './cache.js';

const CACHE_MAGIC = 0x31504b4a; // 'JKP1' LE
const HEADER_BYTES = 20;
const OPFS_DIR = 'jaksim-place-cells-v1';
const IDB_NAME = 'jaksim-place-cells-v1';
const IDB_STORE = 'cells';
const MAX_CELLS = 192;

function fnv1a32(u8) {
  let h = 2166136261 >>> 0;
  const len = u8.byteLength;
  const step = len > 65536 ? Math.max(1, len >> 14) : 1;
  for (let i = 0; i < len; i += step) {
    h ^= u8[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  if (len > 0) {
    h ^= u8[len - 1];
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= len >>> 0;
  return Math.imul(h, 16777619) >>> 0;
}

function align4(n) {
  return (n + 3) & ~3;
}

function sanitizeKey(s) {
  return String(s || '0').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
}

/**
 * Serialize packed worker output + brandData + affordances into a single
 * 4-byte-aligned binary blob with 20-byte `JKP1` header + FNV-1a checksum.
 */
export function encodePlaceCell(payload, revision = 'v1') {
  const bufs = [];
  let cursor = 0;
  const pushBuf = (ab) => {
    if (!ab || !ab.byteLength) return [0, 0];
    const u8 = ab instanceof Uint8Array
      ? ab
      : (ArrayBuffer.isView(ab)
        ? new Uint8Array(ab.buffer, ab.byteOffset, ab.byteLength)
        : new Uint8Array(ab));
    const off = align4(cursor);
    bufs.push({ off, u8 });
    cursor = off + u8.byteLength;
    return [off, u8.byteLength];
  };

  const matMeta = [];
  const mats = payload.res?.matResults || [];
  for (let i = 0; i < mats.length; i++) {
    const m = mats[i];
    matMeta.push({
      mi: m.mi,
      tris: m.tris,
      idx32: !!m.idx32,
      sphere: m.sphere,
      pos: pushBuf(m.posBuf),
      nrm: pushBuf(m.nrmBuf),
      col: pushBuf(m.colBuf),
      orig: pushBuf(m.origBuf),
      fade: pushBuf(m.fadeBuf),
      role: pushBuf(m.roleBuf),
      idx: pushBuf(m.idxBuf),
    });
  }

  let siteMeta = null;
  const s = payload.res?.siteRes;
  if (s) {
    siteMeta = {
      tris: s.tris,
      idx32: !!s.idx32,
      sphere: s.sphere,
      pos: pushBuf(s.posBuf),
      nrm: pushBuf(s.nrmBuf),
      uv: pushBuf(s.uvBuf),
      edge: pushBuf(s.edgeBuf),
      col: pushBuf(s.colBuf),
      tile: pushBuf(s.tileBuf),
      role: pushBuf(s.roleBuf),
      idx: pushBuf(s.idxBuf),
    };
  }

  const brandRef = (payload.brandData && payload.brandLen > 0)
    ? pushBuf(payload.brandData)
    : [0, 0];
  const brandFidsRef = (payload.brandFids && payload.brandFids.length > 0)
    ? pushBuf(payload.brandFids)
    : [0, 0];

  const metaObj = {
    rev: String(revision || 'v1'),
    matMeta,
    siteMeta,
    brandRef,
    brandLen: payload.brandLen || 0,
    ...(brandFidsRef[1] ? { brandFidsRef } : {}),
    seats: payload.seats?.length ? payload.seats : undefined,
    interactions: payload.interactions?.length ? payload.interactions : undefined,
  };
  const metaBytes = new TextEncoder().encode(JSON.stringify(metaObj));
  const metaPad = align4(metaBytes.byteLength);
  const bodyLen = metaPad + align4(cursor);
  const out = new Uint8Array(HEADER_BYTES + bodyLen);
  out.set(metaBytes, HEADER_BYTES);
  const binStart = HEADER_BYTES + metaPad;
  for (let i = 0; i < bufs.length; i++) {
    out.set(bufs[i].u8, binStart + bufs[i].off);
  }
  const crc = fnv1a32(new Uint8Array(out.buffer, HEADER_BYTES, bodyLen));
  const dv = new DataView(out.buffer);
  dv.setUint32(0, CACHE_MAGIC, true);
  dv.setUint32(4, 0, true); // flags (reserved)
  dv.setUint32(8, metaBytes.byteLength, true);
  dv.setUint32(12, bodyLen, true);
  dv.setUint32(16, crc, true);
  return out;
}

/**
 * Validate header + FNV-1a checksum + revision and reconstruct `{ res, brandData, brandLen, seats, interactions }`.
 * Returns `null` on corrupt, truncated, or mismatched-revision data.
 */
export function decodePlaceCell(raw, expectedRevision = 'v1') {
  if (!raw) return null;
  const ab = raw instanceof ArrayBuffer
    ? raw
    : (ArrayBuffer.isView(raw) ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : null);
  if (!ab || ab.byteLength < HEADER_BYTES) return null;
  const dv = new DataView(ab);
  if (dv.getUint32(0, true) !== CACHE_MAGIC) return null;
  const metaLen = dv.getUint32(8, true);
  const bodyLen = dv.getUint32(12, true);
  const expectedCrc = dv.getUint32(16, true);
  if (HEADER_BYTES + bodyLen > ab.byteLength || metaLen > bodyLen) return null;
  const bodyView = new Uint8Array(ab, HEADER_BYTES, bodyLen);
  if (fnv1a32(bodyView) !== expectedCrc) return null;

  let meta;
  try {
    meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, HEADER_BYTES, metaLen)));
  } catch (_) {
    return null;
  }
  if (!meta || meta.rev !== String(expectedRevision || 'v1')) return null;

  const binStart = HEADER_BYTES + align4(metaLen);
  const sliceBuf = (ref) => {
    if (!ref || !ref[1]) return new ArrayBuffer(0);
    const s0 = binStart + ref[0];
    const s1 = s0 + ref[1];
    if (s1 > ab.byteLength) throw new Error('oob');
    return ab.slice(s0, s1);
  };

  try {
    const matResults = [];
    for (let i = 0; i < (meta.matMeta?.length || 0); i++) {
      const m = meta.matMeta[i];
      matResults.push({
        mi: m.mi,
        tris: m.tris,
        idx32: !!m.idx32,
        sphere: m.sphere,
        posBuf: sliceBuf(m.pos),
        nrmBuf: sliceBuf(m.nrm),
        colBuf: sliceBuf(m.col),
        origBuf: sliceBuf(m.orig),
        fadeBuf: sliceBuf(m.fade),
        roleBuf: sliceBuf(m.role),
        idxBuf: sliceBuf(m.idx),
      });
    }
    let siteRes = null;
    if (meta.siteMeta) {
      const s = meta.siteMeta;
      siteRes = {
        tris: s.tris,
        idx32: !!s.idx32,
        sphere: s.sphere,
        posBuf: sliceBuf(s.pos),
        nrmBuf: sliceBuf(s.nrm),
        uvBuf: sliceBuf(s.uv),
        edgeBuf: sliceBuf(s.edge),
        colBuf: sliceBuf(s.col),
        tileBuf: sliceBuf(s.tile),
        roleBuf: sliceBuf(s.role),
        idxBuf: sliceBuf(s.idx),
      };
    }
    const brandData = meta.brandLen > 0 && meta.brandRef?.[1]
      ? new Float32Array(sliceBuf(meta.brandRef))
      : null;
    const brandFids = meta.brandLen > 0 && meta.brandFidsRef?.[1]
      ? new Int32Array(sliceBuf(meta.brandFidsRef))
      : null;
    return {
      res: { ok: true, matResults, siteRes },
      brandData,
      brandLen: meta.brandLen || 0,
      ...(brandFids ? { brandFids } : {}),
      seats: meta.seats || null,
      interactions: meta.interactions || null,
    };
  } catch (_) {
    return null;
  }
}

let _opfsDirPromise = null;
function getOpfsDir() {
  if (typeof navigator === 'undefined' || typeof navigator.storage?.getDirectory !== 'function') {
    return Promise.resolve(null);
  }
  if (!_opfsDirPromise) {
    _opfsDirPromise = navigator.storage.getDirectory()
      .then(root => root.getDirectoryHandle(OPFS_DIR, { create: true }))
      .catch(() => null);
  }
  return _opfsDirPromise;
}

let _idbPromise = null;
function openIdb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!_idbPromise) {
    _idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { _idbPromise = null; resolve(null); };
      } catch (_) {
        _idbPromise = null;
        resolve(null);
      }
    });
  }
  return _idbPromise;
}

async function readStore(key) {
  const dir = await getOpfsDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(key);
      const file = await fh.getFile();
      return await file.arrayBuffer();
    } catch (_) {}
  }
  const db = await openIdb();
  if (!db) return null;
  return await new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  });
}

async function writeStore(key, u8) {
  const dir = await getOpfsDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(key, { create: true });
      if (typeof fh.createWritable === 'function') {
        const w = await fh.createWritable();
        await w.write(u8);
        await w.close();
        return true;
      }
    } catch (_) {}
  }
  const db = await openIdb();
  if (!db) return false;
  return await new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(u8.buffer, key);
      tx.oncomplete = () => resolve(true);
      tx.onabort = tx.onerror = () => resolve(false);
    } catch (_) { resolve(false); }
  });
}

async function deleteStore(key) {
  const dir = await getOpfsDir();
  if (dir) { try { await dir.removeEntry(key); } catch (_) {} }
  const db = await openIdb();
  if (db) {
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = tx.onerror = () => resolve();
      } catch (_) { resolve(); }
    });
  }
}

export async function clearPlaceCellCache() {
  if (typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function') {
    try {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(OPFS_DIR, { recursive: true }).catch(() => {});
      _opfsDirPromise = null;
    } catch (_) {}
  }
  if (typeof indexedDB !== 'undefined') {
    try {
      indexedDB.deleteDatabase(IDB_NAME);
      _idbPromise = null;
    } catch (_) {}
  }
}

/**
 * Create a revision-scoped persistent PlaceStreamer cell cache.
 * Automatically prunes entries from previous build revisions in the background.
 */
export function createPlaceCellCache(revision = 'v1') {
  // The world hash comes first; truncating it to 24 dropped every site variant.
  const revTag = sanitizeKey(revision || 'v1');
  const prefix = `p_${revTag}_`;
  const writing = new Map();
  let pruned = false;

  const makeKey = (cellKey, version, count) => `${prefix}${sanitizeKey(cellKey)}_v${version}_n${count}`;

  async function pruneStaleOnce() {
    if (pruned || isCacheDisabled()) return;
    pruned = true;
    const dir = await getOpfsDir();
    if (dir && typeof dir.entries === 'function') {
      try {
        const keep = [];
        for await (const [name] of dir.entries()) {
          if (!name.startsWith(prefix)) {
            await dir.removeEntry(name).catch(() => {});
          } else {
            keep.push(name);
          }
        }
        if (keep.length > MAX_CELLS) {
          for (let i = 0; i < keep.length - MAX_CELLS; i++) {
            await dir.removeEntry(keep[i]).catch(() => {});
          }
        }
      } catch (_) {}
    }
  }

  async function load(cellKey, version, count) {
    if (isCacheDisabled()) return null;
    const key = makeKey(cellKey, version, count);
    if (writing.has(key)) await writing.get(key);
    const raw = await readStore(key);
    if (!raw) return null;
    const decoded = decodePlaceCell(raw, revTag);
    if (!decoded) {
      await deleteStore(key);
      return null;
    }
    return decoded;
  }

  async function persist(key, payload) {
    try {
      const blob = encodePlaceCell(payload, revTag);
      const ok = await writeStore(key, blob);
      if (ok && !pruned) {
        if (typeof requestIdleCallback === 'function') requestIdleCallback(() => pruneStaleOnce(), { timeout: 5000 });
        else setTimeout(() => pruneStaleOnce(), 1500);
      }
      return ok;
    } catch (_) {
      return false;
    }
  }

  function save(cellKey, version, count, payload) {
    if (isCacheDisabled()) return Promise.resolve(false);
    const key = makeKey(cellKey, version, count);
    // A pending write is not a hit. Share its actual result, including failure.
    if (!writing.has(key)) writing.set(key, persist(key, payload).finally(() => writing.delete(key)));
    return writing.get(key);
  }

  return { load, save, revision: revTag };
}
