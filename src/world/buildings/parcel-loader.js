/**
 * Async loader & O(1) typed lookup for precompiled Jakarta parcel metadata (public/compiled/parcels.bin.gz)
 * and 1024x1024 site surface trim sheet (public/compiled/site-trim.bin.gz).
 * Isolated from src/core/compiled-loader.js so both systems compose cleanly without collisions.
 */

export function fnv1a32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

async function fetchGunzip(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = await res.arrayBuffer();
  const u8 = new Uint8Array(buf);
  if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b) {
    return await new Response(
      new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer();
  }
  return buf;
}

/**
 * Compact O(1) open-addressing hash table mapping 32-bit FNV-1a OSM building ID hashes
 * to their 16-byte record offset inside parcels.bin. Zero per-building JS objects!
 */
export class ParcelStore {
  constructor(arrayBuffer, count, stride = 16) {
    this.dv = new DataView(arrayBuffer);
    this.count = count;
    this.stride = stride;
    // Next power of 2 >= count * 2 for fast open addressing (<50% load factor)
    let cap = 1024;
    while (cap < count * 2) cap <<= 1;
    this.mask = cap - 1;
    this.keys = new Uint32Array(cap);
    this.vals = new Int32Array(cap);
    this.vals.fill(-1);
    for (let i = 0; i < count; i++) {
      const off = i * stride;
      const h = this.dv.getUint32(off, true);
      let slot = h & this.mask;
      while (this.vals[slot] !== -1) slot = (slot + 1) & this.mask;
      this.keys[slot] = h;
      this.vals[slot] = off;
    }
  }

  getOffset(id) {
    const h = fnv1a32(String(id));
    let slot = h & this.mask;
    while (true) {
      const v = this.vals[slot];
      if (v === -1) return -1;
      if (this.keys[slot] === h) return v;
      slot = (slot + 1) & this.mask;
    }
  }

  /** Populate a reusable target object (zero GC allocation in hot loops) or return null. */
  readInto(id, out) {
    const off = this.getOffset(id);
    if (off < 0) return null;
    const dv = this.dv;
    out.frontEdge = dv.getUint8(off + 4);
    out.secondEdge = dv.getUint8(off + 5);
    out.frontClearM = dv.getUint16(off + 6, true) * 0.01;
    out.sideClearL = dv.getUint8(off + 8) * 0.1;
    out.sideClearR = dv.getUint8(off + 9) * 0.1;
    out.roadClass = dv.getUint8(off + 10);
    const flags = dv.getUint8(off + 11);
    out.flags = flags;
    out.isCorner = (flags & 1) !== 0;
    out.touchRow = (flags & 2) !== 0;
    out.nearArterial = (flags & 4) !== 0;
    out.hasForecourt = (flags & 8) !== 0;
    out.isStandalone = (flags & 16) !== 0;
    out.age = dv.getUint8(off + 12) / 255;
    out.frontEdgeLen = dv.getUint8(off + 13) * 0.1;
    out.secondClearM = dv.getUint16(off + 14, true) * 0.01;
    return out;
  }
}

export async function loadParcelAssets(baseUrl = './') {
  const base = baseUrl.replace(/\/?$/, '/');
  try {
    const metaRes = await fetch(`${base}compiled/parcels-meta.json`);
    if (!metaRes.ok) return null;
    const meta = await metaRes.json();
    if (!meta || meta.version !== 1 || !meta.parcels || !meta.siteTrim) return null;

    const [pBuf, tBuf] = await Promise.all([
      fetchGunzip(`${base}compiled/parcels.bin.gz`),
      fetchGunzip(`${base}compiled/site-trim.bin.gz`),
    ]);

    const store = new ParcelStore(pBuf, meta.parcels.count, meta.parcels.stride || 16);
    const S = meta.siteTrim.size || 1024;
    const planeLen = S * S * 4;
    const trimBytes = new Uint8Array(tBuf);
    if (trimBytes.byteLength !== planeLen * 2) {
      throw new Error(`Invalid site-trim size: ${trimBytes.byteLength}`);
    }
    return {
      meta,
      store,
      siteTrim: {
        size: S,
        albedo: trimBytes.subarray(0, planeLen),
        pbr: trimBytes.subarray(planeLen, planeLen * 2),
      },
    };
  } catch (err) {
    console.warn('[JakSim parcel-loader] Fallback to runtime parcel inference:', err?.message || err);
    return null;
  }
}
