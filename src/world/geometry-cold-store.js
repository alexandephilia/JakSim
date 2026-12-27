import * as THREE from 'three';
import { geoCodecSupported, pickEvictions } from '../core/geo-codec.js';
import { createCityBuildField } from '../core/city-build-field.js';
import { createBoundedWorkerPool } from '../core/world-streamer.js';
import { attachCpuDropOnUpload, quantizeMobileGeometry } from './tile-stream-manager.js';
import { packSkyline, restoreSkyline } from './skyline-backing.js';

/**
 * Virtualized Geometry Residency & Disk-Backed Cold Store.
 *
 * Architecture:
 *  - Hot GPU Residency   : Bounded by dynamic `MemoryGovernor`-scaled GPU VBO budget (`gpuBudgetBytes`).
 *  - Warm RAM Blobs      : Losslessly compressed blobs (`ramBlobBudgetBytes`) with ZERO-COPY worker `unpack` round-trip.
 *  - Cold OPFS Disk Spill: Off-frustum parked blobs exceeding `ramBlobBudgetBytes` spill to OPFS (`jaksim-coldgeo-v1`)
 *                          so panning across all of Jakarta never accumulates unbounded compressed ArrayBuffers in JS RAM.
 *  - Desktop Vertex Diet : Automatically quantizes unquantized static `Float32` normals (`12B->3B`) & colors (`12B->3B`)
 *                          and adopts `bldLod2` overview skyline meshes instead of pinning 50 MiB VBOs forever.
 *  - Idle Worker Scaling : Scales `geo-codec.worker.js` pool down to 1 worker when idle / under memory pressure,
 *                          respawning on demand for heavy cross-city pans.
 */
const PARKED = new THREE.Sphere(new THREE.Vector3(0, -1e9, 0), 1);
const OPFS_DIR = 'jaksim-coldgeo-v1';

// Writes are count-limited. Once outside the camera guard, recover the most
// RAM per write without sorting or allocating a record for every parked mesh.
export function pickSpillCandidates(entries, x, z, guard, limit) {
  const best = [];
  if (limit <= 0) return best;
  for (const e of entries) {
    if (!e.blob || e.busy || e.staged || e.spilling || e.needed || e.gpu || e.arrays || e.pinned || e.dead) continue;
    if (best.length === limit && e.blobBytes <= best[limit - 1].blobBytes) continue;
    const { center, radius } = e.world;
    if ((center.x - x) ** 2 + (center.z - z) ** 2 < (guard + radius) ** 2) continue;
    let i = Math.min(best.length, limit - 1);
    while (i && best[i - 1].blobBytes < e.blobBytes) {
      best[i] = best[i - 1];
      i--;
    }
    best[i] = e;
  }
  return best;
}

function encodeBlobPack(bufs) {
  const header = new DataView(new ArrayBuffer((1 + bufs.length) * 4));
  header.setUint32(0, bufs.length, true);
  for (let i = 0; i < bufs.length; i++) header.setUint32(4 + i * 4, bufs[i].byteLength, true);
  // Snapshot before the first await: a camera reversal can transfer the buffers to a worker.
  return new Blob([header, ...bufs]);
}

function decodeBlobPack(ab) {
  if (!ab || ab.byteLength < 4) return null;
  const dv = new DataView(ab);
  const n = dv.getUint32(0, true);
  const headerBytes = (1 + n) * 4;
  if (n === 0 || n > 32 || ab.byteLength < headerBytes) return null;
  const out = new Array(n);
  let off = headerBytes;
  for (let i = 0; i < n; i++) {
    const len = dv.getUint32(4 + i * 4, true);
    if (!len || off + len > ab.byteLength) return null;
    out[i] = ab.slice(off, off + len);
    off += len;
  }
  return off === ab.byteLength ? out : null;
}

export function createGeometryColdStore(ctx, opts = {}) {
  if (!geoCodecSupported() || typeof Worker === 'undefined') return null;
  const mLite = !!ctx.CFG?.mobileLite;
  const mUltra = !!ctx.CFG?.memLean;
  const hwCores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
  const poolSize = opts.workers ?? (mUltra ? 1 : mLite ? 2 : Math.min(4, Math.max(2, hwCores >> 1)));

  // Create bounded worker pool FIRST before mutating ctx.buildField or ctx.U.uTileBuildTex!
  const pool = createBoundedWorkerPool(
    () => new Worker(new URL('../workers/geo-codec.worker.js', import.meta.url), { type: 'module' }),
    { size: poolSize, maxQueue: 640 }
  );
  if (!pool.size) {
    pool.dispose();
    return null;
  }

  const baseBudget = opts.gpuBudgetBytes ?? ((mUltra ? 96 : mLite ? 140 : 384) * 1048576);
  const baseRamBlobBudget = opts.ramBlobBudgetBytes ?? ((mUltra ? 24 : mLite ? 40 : 128) * 1048576);
  const maxRadius = opts.maxRadius ?? 1400;
  const padView = opts.padView ?? (mLite ? 180 : 280), padCaster = opts.padCaster ?? 300;
  const maxInFlightBytes = opts.maxInFlightBytes ?? (mLite ? 20 : 56) * 1048576;
  const maxWarmsPerFrame = opts.maxWarmsPerFrame ?? (mLite ? 14 : 28);
  const maxWarmBytesPerFrame = opts.maxWarmBytesPerFrame ?? (mLite ? 6 : 14) * 1048576;
  const maxStageCountPerFrame = opts.maxStageCountPerFrame ?? (mLite ? 5 : 10);
  const maxStageBytesPerFrame = opts.maxStageBytesPerFrame ?? (mLite ? 2.4 : 6.0) * 1048576;
  const maxPacksInFlight = opts.maxPacksInFlight ?? (mLite ? 4 : 10);
  const packHighWater = opts.packHighWater ?? maxInFlightBytes * 3;
  const enableAutoQuantize = opts.autoQuantize !== false && Boolean(ctx.CFG);

  // Optional OPFS cold-blob disk spill (enabled in browser when navigator.storage.getDirectory exists)
  const canOpfs = opts.enableOpfs !== false
    && typeof navigator !== 'undefined'
    && typeof navigator.storage?.getDirectory === 'function'
    && typeof globalThis.crypto?.randomUUID === 'function';
  const storePrefix = canOpfs ? `${crypto.randomUUID()}_` : '';
  let _opfsDirPromise = null;
  function getOpfsDir() {
    if (!canOpfs) return Promise.resolve(null);
    if (!_opfsDirPromise) {
      _opfsDirPromise = navigator.storage.getDirectory()
        .then(root => root.getDirectoryHandle(OPFS_DIR, { create: true }))
        .catch(() => null);
    }
    return _opfsDirPromise;
  }
  async function writeOpfsBlob(key, snapshot) {
    const dir = await getOpfsDir();
    if (!dir || disposed) return false;
    try {
      const fh = await dir.getFileHandle(key, { create: true });
      if (typeof fh.createWritable !== 'function') return false;
      const w = await fh.createWritable();
      await w.write(snapshot);
      await w.close();
      return true;
    } catch (_) {
      return false;
    }
  }
  async function readOpfsBlob(key) {
    const dir = await getOpfsDir();
    if (!dir || disposed) return null;
    try {
      const fh = await dir.getFileHandle(key);
      const file = await fh.getFile();
      const ab = await file.arrayBuffer();
      return decodeBlobPack(ab);
    } catch (_) {
      return null;
    }
  }
  async function deleteOpfsBlob(key) {
    const dir = await getOpfsDir();
    if (!dir) return;
    try { await dir.removeEntry(key); } catch (_) {}
  }

  let codecBytes = 0, peakCodecBytes = 0;
  function fitsCodec(e) {
    return codecBytes === 0 || codecBytes + e.bytes <= maxInFlightBytes;
  }
  function reserveCodec(e) {
    codecBytes += e.bytes;
    peakCodecBytes = Math.max(peakCodecBytes, codecBytes);
  }
  function discardStage(e) {
    if (!e.staged) return;
    codecBytes = Math.max(0, codecBytes - e.bytes);
    e.stagedBufs = null;
    e.staged = false;
  }
  let packBacklog = 0, draining = false;
  function hasPackPressure() {
    return !disposed && (draining || packBacklog >= packHighWater);
  }

  function effectiveGpuBudget() {
    const scale = ctx.memoryGovernor?.getCacheBudgetScale?.() ?? 1.0;
    return Math.max(32 * 1048576, Math.floor(baseBudget * scale));
  }
  function effectiveRamBlobBudget() {
    const scale = ctx.memoryGovernor?.getCacheBudgetScale?.() ?? 1.0;
    return Math.max(8 * 1048576, Math.floor(baseRamBlobBudget * scale));
  }

  const entries = [];
  const active = [], cells = new Map();
  let nextEntryId = 1;
  function removeAt(list, e, slot) {
    const i = e[slot];
    if (i < 0 || i >= list.length) return;
    const last = list.pop();
    if (last !== e) { list[i] = last; last[slot] = i; }
    e[slot] = -1;
  }
  function wake(e) {
    const c = e.cell;
    if (!c) return;
    c.members.delete(e);
    if (!c.members.size) cells.delete(c.key);
    e.cell = null;
    e.activeSlot = active.length;
    active.push(e);
  }
  function pinShared(e) {
    wake(e);
    if (!e.pinned) {
      e.pinned = true;
      stats.pinnedCount++;
      stats.pinnedBytes += e.bytes;
    }
    e.shared = true;
  }
  function park(e) {
    const { x, z } = e.world.center;
    const key = Math.floor(x / 512) + ',' + Math.floor(z / 512);
    let c = cells.get(key);
    if (!c) {
      c = { key, members: new Set(), world: e.world.clone() };
      cells.set(key, c);
    }
    c.world.radius = Math.max(c.world.radius, c.world.center.distanceTo(e.world.center)
      + e.world.radius + Math.max(padCaster, padView) + 1e-5);
    c.members.add(e);
    e.cell = c;
    removeAt(active, e, 'activeSlot');
  }
  function wakeNearby() {
    for (const c of cells.values()) {
      if (!_frustum.intersectsSphere(c.world) && !inLead(c.world)) continue;
      for (const e of c.members) if (isSpatiallyInView(e)) wake(e);
    }
  }
  const byGeo = new Map();
  const seen = new WeakSet();
  const unsafeGeos = new WeakSet();
  const stageQueue = [];
  const stats = {
    adopted: 0, skipped: 0, quantized: 0, quantizedSavedBytes: 0,
    packs: 0, warms: 0, staged: 0, canceled: 0, staleDropped: 0,
    evictions: 0, released: 0, rawBytes: 0, cpuBytes: 0, gpuBytes: 0, blobBytes: 0,
    opfsBytes: 0, opfsSpills: 0, opfsReads: 0,
    pinnedCount: 0, pinnedBytes: 0,
    failed: 0, workers: pool.liveWorkers ?? pool.size,
  };
  let warmInFlight = 0, packInFlight = 0, spillInFlight = 0, selfDispose = false, disposed = false, lastSweep = 0, nextSpillSweep = 0;
  let pendingShadowDirty = false, lastShadowFlushFrame = -999, lastKinEpoch = 0, idlePoolFrames = 0;
  const _warmCands = [], _packCands = [];

  // CPU readiness bookkeeping only.
  const buildField = createCityBuildField({ x0: ctx.SX0 ?? -5000, z0: ctx.SZ0 ?? -4000, w: ctx.SW ?? 10000, d: ctx.SD ?? 10000, size: 64 });
  ctx.buildField = buildField;
  let wasActiveInView = false;
  // Keep a bounded decoded overview for camera jumps. Its arrays are charged
  // to cpuGeo and its VBOs stay independently evictable.
  let overviewBytes = 0;
  const overviewLimit = mLite ? 64 * 1048576 : Math.min(192 * 1048576, Math.floor(baseBudget / 4));
  let skylineRestores = 0, skylineCursor = 0, skylineUploads = 0;
  // Terrain and fleet assets live for the scene lifetime outside the codec.
  // Reserve their shared geometry once, before any upload drops its CPU data.
  const permanent = new Map(), opening = [];
  let permanentBytes = 0, openingCursor = 0;
  function reserveOpening(mesh) {
    if (mLite || ctx.state.presentationReady !== false) return;
    const g = mesh.geometry, tag = mesh.material?.userData?.patchKey;
    if ((mesh.material?.defines?.BASE_LATTICE === undefined && tag !== 'gnd2' && tag !== 'krl') ||
        permanent.has(g) || byGeo.has(g)) return;
    const attrs = trackedAttrs(g);
    if (!attrs) return;
    let bytes = 0;
    for (const a of attrs) bytes += a.array.byteLength;
    if (permanentBytes + bytes > baseBudget / 10 || bytes > maxStageBytesPerFrame) return;
    permanent.set(g, bytes);
    permanentBytes += bytes;
    stats.gpuBytes += bytes;
    g.addEventListener('dispose', releaseOpening);
    opening.push(mesh);
  }
  function releaseOpening({target}) {
    const bytes = permanent.get(target);
    permanent.delete(target);
    target.removeEventListener('dispose', releaseOpening);
    permanentBytes -= bytes;
    stats.gpuBytes -= bytes;
  }

  // Share the skyline's spare loader frames; never delay presentation.
  function warmOverview(target) {
    const meshes = ctx.OVERVIEW_SKYLINE;
    if (!meshes || !ctx.uploadArchitecture || ctx.state.contextLost || ctx.state.__warming) return;
    const deadline = performance.now() + 4;
    let bytes = 0, left = maxStageCountPerFrame;
    while (skylineCursor < meshes.length && left > 0 && performance.now() < deadline) {
      const mesh = meshes[skylineCursor];
      const e = byGeo.get(mesh.geometry);
      if (e?.overviewBacking && !e.gpu && !e.uploads && !e.busy && mesh.parent) {
        if (stats.gpuBytes + e.bytes > target || (bytes && bytes + e.bytes > maxStageBytesPerFrame)) break;
        if (!ctx.uploadArchitecture(mesh)) break;
        bytes += e.bytes;
        skylineUploads++;
      }
      skylineCursor++;
      left--;
    }
    if (skylineCursor < meshes.length || stats.gpuBytes >= target) return;
    while (left-- > 0 && openingCursor < opening.length && performance.now() < deadline) {
      const mesh = opening[openingCursor], size = permanent.get(mesh.geometry);
      if (mesh.parent && size && mesh.geometry.attributes.position.array) {
        if (bytes + size > maxStageBytesPerFrame || !ctx.uploadArchitecture(mesh)) break;
        bytes += size;
      }
      opening[openingCursor++] = null;
    }
  }
  let _hasFrustum = false;
  let prevTx = NaN, prevTz = NaN, prevUpdateMs = 0, velX = 0, velZ = 0;
  let _leadActive = false, _leadX = 0, _leadZ = 0, _leadR = 0, _hystR = 1100;
  const _cellSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const _isCellInFrustum = (cx, cz, r) => {
    _cellSphere.center.set(cx, 12, cz);
    _cellSphere.radius = r;
    return _frustum.intersectsSphere(_cellSphere);
  };
  const byStagePriority = (a, b) => a._stagePrio - b._stagePrio;
  const byWarmPriority = (a, b) => a._prio - b._prio;
  const _isCellProtected = (cx, cz, r) => {
    if (_hasFrustum && _isCellInFrustum(cx, cz, r)) return true;
    const camX = ctx.CAM?.cur?.x, camZ = ctx.CAM?.cur?.z;
    if (Number.isFinite(camX) && Number.isFinite(camZ)) {
      const dx = cx - camX, dz = cz - camZ;
      const safeR = 420 + r;
      if (dx * dx + dz * dz <= safeR * safeR) return true;
    }
    return false;
  };

  const _frustum = new THREE.Frustum(), _m4 = new THREE.Matrix4(), _sphere = new THREE.Sphere();

  function _prepareStaticCandidate(mesh) {
    const g = mesh?.geometry;
    if (!g || !g.attributes) return;
    // Allow overview LOD2 skyline (`bldLod2`) into coldStore so its ~50 MiB VBOs are only resident during overview zoom < 0.60!
    if (mesh.userData?.unit === 'bldLod2' && mesh.userData.noCold) {
      mesh.userData.noCold = false;
    }
    if (!enableAutoQuantize || g.userData?.noQuantize || g.userData?.noCold) return;
    // Recover static station/world meshes that had `keepForPicking=true` even though analyticalPicker handles picking
    const pos = g.attributes.position;
    if (pos?.array && !pos._cpuDropBound && !mesh.userData?.requireCpuRay && !g.userData?.requireCpuRay) {
      let someDropped = false;
      for (const k in g.attributes) if (g.attributes[k]?._cpuDropBound) { someDropped = true; break; }
      if (someDropped) attachCpuDropOnUpload(g, false);
    }
    // Quantize desktop Float32 normals (12B->3B) & [0..1] colors (12B->3B) before GPU upload / packing (-18 B/vertex!)
    const nAttr = g.attributes.normal;
    const cAttr = g.attributes.color;
    const canQuantN = nAttr && nAttr.itemSize === 3 && nAttr.array instanceof Float32Array && nAttr._cpuDropBound;
    const canQuantC = cAttr && cAttr.itemSize === 3 && cAttr.array instanceof Float32Array && cAttr._cpuDropBound;
    if (canQuantN || canQuantC) {
      let beforeB = 0, afterB = 0;
      for (const k in g.attributes) beforeB += g.attributes[k]?.array?.byteLength || 0;
      quantizeMobileGeometry(g, { dropMeta: false });
      attachCpuDropOnUpload(g, false);
      for (const k in g.attributes) afterB += g.attributes[k]?.array?.byteLength || 0;
      if (beforeB > afterB) {
        stats.quantized++;
        stats.quantizedSavedBytes += (beforeB - afterB);
      }
    }
  }

  function trackedAttrs(g) {
    const list = [];
    const buffers = new Set();
    for (const name in g.attributes) {
      const a = g.attributes[name];
      if (!a || a.isInterleavedBufferAttribute || !a._cpuDropBound) return null;
      list.push(a);
    }
    if (g.index) { if (!g.index._cpuDropBound) return null; list.push(g.index); }
    for (const a of list) {
      const arr = a.array;
      if (!arr || arr.byteOffset !== 0 || arr.byteLength !== arr.buffer.byteLength || arr.byteLength === 0 || buffers.has(arr.buffer)) return null;
      buffers.add(arr.buffer);
    }
    return list.length ? list : null;
  }

  function adopt(mesh) {
    const g = mesh.geometry;
    if (!g) return false;
    if (mesh.userData?.unit === 'bldLod2' && mesh.userData.noCold) mesh.userData.noCold = false;
    if (unsafeGeos.has(g) || permanent.has(g) || g.userData?.noCold || mesh.userData?.noCold) return false;
    const other = byGeo.get(g);
    if (other) { pinShared(other); return false; }
    _prepareStaticCandidate(mesh);
    if (Object.keys(g.morphAttributes || {}).length) return false;
    const attrs = trackedAttrs(g);
    if (!attrs) return false;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    const bs = g.boundingSphere;
    if (!bs || !(bs.radius > 0) || bs.radius > maxRadius || !Number.isFinite(bs.center.x)) return false;
    mesh.updateWorldMatrix(true, false);
    const world = bs.clone().applyMatrix4(mesh.matrixWorld);
    let bytes = 0;
    for (const a of attrs) bytes += a.array.byteLength;
    const cellBox = buildField.regionCellBox
      ? buildField.regionCellBox(world.center.x, world.center.z, world.radius)
      : buildField.sphereToCellBox(world.center.x, world.center.z, world.radius);
    const e = {
      id: nextEntryId++,
      mesh, geo: g, attrs, ctors: attrs.map(a => a.array.constructor), sphere: bs, world, bytes, cellBox,
      arrays: true, gpu: false, blob: null, blobBytes: 0, opfsKey: null, spilling: false,
      busy: null, pinned: false, shared: false, uploads: 0, last: -1e9,
    };
    if (mLite && mesh.userData.unit === 'bldLod2' && g.attributes.aSkyMeta) {
      const backing = packSkyline(attrs, g.attributes.position);
      if (overviewBytes + backing.bytes <= overviewLimit && backing.bytes < bytes) {
        e.skyline = backing;
        overviewBytes += backing.bytes;
        stats.cpuBytes += backing.bytes;
      }
    } else if (mesh.userData.unit === 'bldLod2' && overviewBytes + bytes <= overviewLimit) {
      e.overviewBacking = true;
      overviewBytes += bytes;
    }
    const uploaded = () => {
      if (!e.dead && !e.gpu && ++e.uploads === attrs.length) {
        e.gpu = true;
        stats.gpuBytes += bytes;
      }
    };
    for (const a of attrs) a.onUpload(uploaded);
    e.onDispose = () => { if (!selfDispose) drop(e, false); };
    e.onRemove = () => wake(e);
    g.addEventListener('dispose', e.onDispose);
    mesh.addEventListener('removed', e.onRemove);
    e.slot = entries.length;
    e.activeSlot = active.length;
    active.push(e);
    entries.push(e);
    byGeo.set(g, e);
    stats.adopted++; stats.rawBytes += bytes; stats.cpuBytes += bytes;
    packBacklog += bytes;
    return true;
  }

  function detach(e) {
    e.geo.removeEventListener('dispose', e.onDispose);
    e.mesh.removeEventListener('removed', e.onRemove);
  }
  function drop(e, disposeGeo) {
    if (e.dead) return;
    if (e.overviewBacking) overviewBytes -= e.bytes;
    if (e.skyline) {
      overviewBytes -= e.skyline.bytes;
      stats.cpuBytes -= e.skyline.bytes;
      e.skyline = null;
    }
    detach(e);
    wake(e);
    removeAt(active, e, 'activeSlot');
    removeAt(entries, e, 'slot');
    byGeo.delete(e.geo);
    if (e.arrays) stats.cpuBytes -= e.bytes;
    if (e.gpu) stats.gpuBytes -= e.bytes;
    if (e.pinned) { stats.pinnedCount = Math.max(0, stats.pinnedCount - 1); stats.pinnedBytes = Math.max(0, stats.pinnedBytes - e.bytes); }
    if (e.blob) stats.blobBytes = Math.max(0, stats.blobBytes - e.blobBytes);
    if (e.opfsKey) {
      stats.opfsBytes = Math.max(0, stats.opfsBytes - e.blobBytes);
      deleteOpfsBlob(e.opfsKey);
      e.opfsKey = null;
    }
    stats.rawBytes -= e.bytes;
    discardStage(e);
    e.blob = null; e.dead = true;
    if (e.gpu || e.arrays || e.shared) e.geo.boundingSphere = e.sphere;
    if (disposeGeo && !e.shared) { selfDispose = true; try { e.geo.dispose(); } finally { selfDispose = false; } }
    stats.released++;
  }

  function scan(roots = null) {
    if (disposed) return 0;
    const skipRoot = ctx.placeStreamer?.root || null;
    const streamed = ctx.mobileBldgStreamer ? new Set(ctx.REAL_BLDG || []) : null;
    const candidates = [];
    const visit = o => {
      if (o === skipRoot) return;
      if (o.isMesh && o.geometry) {
        const isLod2 = o.userData?.unit === 'bldLod2';
        const unsafe = o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || o.userData?.dyn || (!isLod2 && o.userData?.noCold) || o.geometry.userData?.noCold || (streamed && streamed.has(o));
        if (unsafe) {
          reserveOpening(o);
          unsafeGeos.add(o.geometry);
          const prev = byGeo.get(o.geometry);
          if (prev) { pinShared(prev); }
        } else if (!seen.has(o)) {
          seen.add(o);
          candidates.push(o);
        }
      }
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) visit(ch[i]);
    };
    // Check all new users of shared geometry before adopting any of them.
    if (roots) {
      for (const root of roots) if (root.parent === ctx.scene) visit(root);
    } else visit(ctx.scene);
    let added = 0;
    for (let i = 0; i < candidates.length; i++) {
      if (adopt(candidates[i])) added++;
      else { reserveOpening(candidates[i]); stats.skipped++; }
    }
    _syncGovernorGauges();
    return added;
  }

  function isDrawableVisible(e) {
    let o = e.mesh;
    while (o) { if (!o.visible) return false; o = o.parent; }
    return true;
  }

  function isSpatiallyInView(e) {
    _sphere.copy(e.world);
    _sphere.radius += e.mesh.castShadow ? padCaster : padView;
    if (_frustum.intersectsSphere(_sphere)) return true;
    return inLead(e.world);
  }

  function inLead(world) {
    if (_leadActive) {
      const dx = world.center.x - _leadX, dz = world.center.z - _leadZ;
      const rr = _leadR + world.radius;
      if (dx * dx + dz * dz <= rr * rr) return true;
    }
    return false;
  }

  function hasColdBacking(e) {
    return Boolean(e.blob || e.opfsKey || e.skyline);
  }

  function pack(e) {
    const hadBacking = hasColdBacking(e);
    const bufs = hadBacking ? null : e.attrs.map(a => a.array.buffer);
    for (const a of e.attrs) a.array = null;
    e.arrays = false; stats.cpuBytes -= e.bytes;
    if (!e.gpu) {
      if (e.uploads > 0) {
        selfDispose = true;
        try { e.geo.dispose(); } finally { selfDispose = false; }
        e.uploads = 0;
      }
      e.geo.boundingSphere = PARKED;
      if ((e.mesh.userData?.minZ || 0) <= 0.45) buildField.markColdOffscreen(e.cellBox, _isCellProtected);
    }
    if (hadBacking) return;
    e.busy = 'pack';
    reserveCodec(e);
    packInFlight++;
    pool.submit({ op: 'pack', bufs }, {
      transfer: bufs,
      priority: 50000 + e.bytes * 1e-4,
      bytes: e.bytes,
      tag: 'pack',
      onDone: (res) => {
        e.busy = null;
        codecBytes = Math.max(0, codecBytes - e.bytes);
        packInFlight = Math.max(0, packInFlight - 1);
        if (e.dead) return;
        const out = res?.ok ? res.bufs : null;
        const returned = res?.bufs ?? (!out && bufs.every(b => b.byteLength > 0) ? bufs : null);
        if (!out) {
          stats.failed++;
          if (returned && returned.length === e.attrs.length) {
            pinShared(e);
            for (let i = 0; i < e.attrs.length; i++) e.attrs[i].array = new e.ctors[i](returned[i]);
            e.arrays = true; stats.cpuBytes += e.bytes;
            e.geo.boundingSphere = e.sphere;
          } else if (!e.gpu) {
            e.geo.boundingSphere = PARKED;
            drop(e, false);
          } else {
            pinShared(e);
          }
          return;
        }
        e.blob = out;
        e.blobBytes = out.reduce((s, b) => s + b.byteLength, 0);
        stats.blobBytes += e.blobBytes; stats.packs++;
      },
    });
  }

  function _stageEntryToGpu(e) {
    if (e.dead || !e.stagedBufs) return;
    const out = e.stagedBufs;
    discardStage(e);
    for (let i = 0; i < e.attrs.length; i++) e.attrs[i].array = new e.ctors[i](out[i]);
    e.arrays = true; e.uploads = 0; stats.cpuBytes += e.bytes;
    e.geo.boundingSphere = e.sphere;
    stats.staged++;
    if (e.mesh.castShadow) pendingShadowDirty = true;
    ctx.state.needRender = true;
  }

  function _dispatchUnpack(e, sendBufs, priority, epoch) {
    pool.submit({ op: 'unpack', bufs: sendBufs }, {
      transfer: sendBufs,
      priority,
      bytes: e.bytes,
      tag: 'warm',
      epoch,
      onDone: (res, err) => {
        e.busy = null;
        codecBytes = Math.max(0, codecBytes - e.bytes);
        warmInFlight = Math.max(0, warmInFlight - 1);
        if (e.dead) return;
        // Never discard the only backup. Disk hits, however, need not evict
        // another mesh from RAM merely to retain a second compressed copy.
        const source = res?.srcBufs ?? sendBufs;
        if (!e.blob && (!e.opfsKey || stats.blobBytes + e.blobBytes <= effectiveRamBlobBudget())
            && source.length === e.attrs.length && source.every(b => b?.byteLength > 0)) {
          e.blob = source;
          stats.blobBytes += e.blobBytes;
        }
        if (err === 'canceled' || err === 'evicted' || err === 'disposed') {
          stats.canceled++;
          return;
        }
        const out = res?.ok ? res.bufs : null;
        if (!out) { stats.failed++; return; }
        if (e.warmEpoch !== lastKinEpoch && !isSpatiallyInView(e)) {
          stats.staleDropped++;
          return;
        }
        stats.warms++;
        reserveCodec(e);
        e.stagedBufs = out;
        e.staged = true;
        stageQueue.push(e);
        ctx.state.needRender = true;
      },
    });
  }

  function warm(e, priority, epoch) {
    e.busy = 'warm';
    e.warmEpoch = epoch;
    reserveCodec(e);
    warmInFlight++;
    if (e.blob) {
      // Zero-copy transfer into worker: detach e.blob while in-flight; worker transfers srcBufs back!
      const sendBufs = e.blob;
      e.blob = null;
      stats.blobBytes = Math.max(0, stats.blobBytes - e.blobBytes);
      _dispatchUnpack(e, sendBufs, priority, epoch);
      return;
    }
    if (e.opfsKey) {
      const key = e.opfsKey;
      readOpfsBlob(key).then(bufs => {
        if (disposed || e.dead || (epoch !== lastKinEpoch && !isSpatiallyInView(e))) {
          if (!disposed && !e.dead) stats.staleDropped++;
          e.busy = null;
          codecBytes = Math.max(0, codecBytes - e.bytes);
          warmInFlight = Math.max(0, warmInFlight - 1);
          return;
        }
        if (!bufs || bufs.length !== e.attrs.length) {
          e.busy = null;
          codecBytes = Math.max(0, codecBytes - e.bytes);
          warmInFlight = Math.max(0, warmInFlight - 1);
          stats.failed++;
          return;
        }
        stats.opfsReads++;
        _dispatchUnpack(e, bufs, priority, epoch);
      });
      return;
    }
    e.busy = null;
    codecBytes = Math.max(0, codecBytes - e.bytes);
    warmInFlight = Math.max(0, warmInFlight - 1);
    stats.failed++;
  }

  function evict(e) {
    selfDispose = true;
    try { e.geo.dispose(); } finally { selfDispose = false; }
    e.gpu = false; e.uploads = 0; stats.gpuBytes = Math.max(0, stats.gpuBytes - e.bytes);
    // Park evicted meshes even if CPU arrays stay hot (overviewBacking or pending pack)
    // so wide shadow-map passes (sun.shadow / CITYSH) cannot immediately re-upload them in a thrash loop.
    e.geo.boundingSphere = PARKED;
    stats.evictions++;
  }
  function ensureBounds(mesh) {
    const e = byGeo.get(mesh?.geometry);
    if (e && e.arrays && e.geo.boundingSphere === PARKED) e.geo.boundingSphere = e.sphere;
  }

  function restoreOverview(mesh) {
    const e = byGeo.get(mesh.geometry);
    if (!e?.skyline || e.dead || disposed || e.gpu || e.arrays) return false;
    wake(e);
    restoreSkyline(e.skyline, e.attrs, e.ctors);
    e.arrays = true;
    e.geo.boundingSphere = e.sphere;
    stats.cpuBytes += e.bytes;
    skylineRestores++;
    return true;
  }

  function spillColdBlobsToOpfs(targetFreeBytes = 0, maxSpills = 8) {
    if (!canOpfs || disposed || spillInFlight >= 4) return 0;
    const tx = ctx.CAM?.cur?.x ?? 0, tz = ctx.CAM?.cur?.z ?? 0;
    const cands = pickSpillCandidates(entries, tx, tz, _hystR, maxSpills);
    let scheduledBytes = 0;
    for (const e of cands) {
      if (spillInFlight >= 6) break;
      const key = e.opfsKey || `${storePrefix}${e.id}.bin`;
      if (e.opfsKey) {
        // Already persisted on OPFS from an earlier spill: drop the RAM copy immediately!
        e.blob = null;
        stats.blobBytes = Math.max(0, stats.blobBytes - e.blobBytes);
        scheduledBytes += e.blobBytes;
      } else {
        const snapshot = e.blob;
        e.spilling = true;
        spillInFlight++;
        scheduledBytes += e.blobBytes;
        writeOpfsBlob(key, encodeBlobPack(snapshot)).then(ok => {
          spillInFlight = Math.max(0, spillInFlight - 1);
          e.spilling = false;
          if (!ok) return;
          if (disposed || e.dead) return deleteOpfsBlob(key);
          e.opfsKey = key;
          stats.opfsSpills++;
          stats.opfsBytes += e.blobBytes;
          if (e.blob === snapshot && !e.busy && !e.needed && !e.gpu && !e.arrays) {
            e.blob = null;
            stats.blobBytes = Math.max(0, stats.blobBytes - e.blobBytes);
            _syncGovernorGauges();
          }
        });
      }
      if (targetFreeBytes > 0 && scheduledBytes >= targetFreeBytes) break;
    }
    return scheduledBytes;
  }

  function _syncGovernorGauges() {
    const gov = ctx.memoryGovernor;
    if (!gov) return;
    stats.workers = pool.liveWorkers ?? pool.size;
    gov.setDomainGauge('gpuGeo', 'coldStore.vbo', stats.gpuBytes);
    gov.setDomainGauge('cpuGeo', 'coldStore.arrays', stats.cpuBytes);
    gov.setDomainGauge('cpuGeo', 'coldStore.ramBlobs', stats.blobBytes);
    const perWorkerEst = (mLite ? 12 : 18) * 1048576;
    gov.setDomainGauge('workers', 'coldStore.codecPool', stats.workers * perWorkerEst + codecBytes);
  }

  if (ctx.memoryGovernor) {
    ctx.memoryGovernor.registerEvictor('coldStore.idleWorkers', {
      priority: 22,
      domain: 'workers',
      evict: () => {
        const killed = pool.scaleDownIdle?.(1) || 0;
        _syncGovernorGauges();
        return killed * (mLite ? 12 : 18) * 1048576;
      },
    });
    ctx.memoryGovernor.registerEvictor('coldStore.opfsSpill', {
      priority: 36,
      domain: 'cpuGeo',
      evict: (needBytes) => spillColdBlobsToOpfs(Math.max(needBytes, 8 * 1048576), 12),
    });
    ctx.memoryGovernor.registerEvictor('coldStore.gpuVbo', {
      priority: 58,
      domain: 'gpuGeo',
      evict: (needBytes) => {
        const curBudget = effectiveGpuBudget();
        const targetCap = Math.max(32 * 1048576, Math.min(curBudget, stats.gpuBytes - Math.max(needBytes, 16 * 1048576)));
        if (stats.gpuBytes <= targetCap) return 0;
        const toEvict = pickEvictions(entries, stats.gpuBytes, targetCap, ctx.state?.frame || 0, 20);
        let freed = 0;
        for (let i = 0; i < toEvict.length && i < 96; i++) {
          freed += toEvict[i].bytes;
          evict(toEvict[i]);
        }
        _syncGovernorGauges();
        return freed;
      },
    });
  }

  function update(frame) {
    if (disposed) return;
    if (!entries.length) { packBacklog = 0; draining = false; _syncGovernorGauges(); return; }
    const cam = ctx.state.cam;
    if (!cam) return;
    _frustum.setFromProjectionMatrix(_m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
    _hasFrustum = true;
    _warmCands.length = 0;
    _packCands.length = 0;
    const tx = ctx.CAM?.cur?.x ?? 0, tz = ctx.CAM?.cur?.z ?? 0;
    const nowMs = performance.now();
    const dtSec = prevUpdateMs > 0 ? Math.min(0.1, Math.max(0.004, (nowMs - prevUpdateMs) * 0.001)) : 0.016;
    prevUpdateMs = nowMs;

    const kin = ctx.worldStreamer?.getKinematics?.() || null;
    if (kin) {
      _leadActive = kin.leadActive;
      _leadX = kin.leadX;
      _leadZ = kin.leadZ;
      _leadR = Math.min(mLite ? 720 : 1150, kin.leadR * 1.15);
      _hystR = kin.hysteresisR;
      if (kin.epoch !== lastKinEpoch) {
        lastKinEpoch = kin.epoch;
        pool.cancelWhere(item => item.tag === 'warm' && item.epoch !== lastKinEpoch);
      }
    } else {
      if (Number.isFinite(prevTx)) {
        const dx = tx - prevTx, dz = tz - prevTz, stepD = Math.hypot(dx, dz);
        if (stepD > 480) { velX = 0; velZ = 0; lastKinEpoch++; }
        else {
          const ivx = dx / dtSec, ivz = dz / dtSec;
          velX = velX * 0.65 + ivx * 0.35;
          velZ = velZ * 0.65 + ivz * 0.35;
        }
      }
      prevTx = tx; prevTz = tz;
      const spd = Math.hypot(velX, velZ);
      if (spd > 14) {
        const leadDist = Math.min(mLite ? 560 : 880, Math.max(260, spd * 1.15));
        _leadActive = true;
        _leadX = tx + (velX / spd) * leadDist;
        _leadZ = tz + (velZ / spd) * leadDist;
        _leadR = Math.min(mLite ? 520 : 780, Math.max(240, 340 / Math.max(0.4, ctx.CAM?.cur?.zoom || 1.5)));
      } else {
        _leadActive = false;
      }
    }

    // 0) Frame-budgeted GPU staging activation
    if (stageQueue.length > 0) {
      if (stageQueue.length > 1) {
        for (let i = 0; i < stageQueue.length; i++) {
          const se = stageQueue[i];
          const inF = _frustum.intersectsSphere(se.world);
          se._stagePrio = (inF ? 0 : 10000) + Math.hypot(se.world.center.x - tx, se.world.center.z - tz);
        }
        stageQueue.sort(byStagePriority);
      }
      const movingNow = Boolean((ctx.ptrs && ctx.ptrs.size > 0) || (ctx.JIT && (ctx.JIT.stillF || 0) < 4));
      const urgentGap = (ctx.architectureLOD?.stats?.().gaps || 0) > 0;
      const effStageCnt = urgentGap ? Math.max(maxStageCountPerFrame, 24) : (movingNow ? Math.min(maxStageCountPerFrame, mLite ? 2 : 3) : maxStageCountPerFrame);
      const effStageBytes = urgentGap ? Math.max(maxStageBytesPerFrame, 24 * 1048576) : (movingNow ? Math.min(maxStageBytesPerFrame, (mLite ? 1.2 : 2.2) * 1048576) : maxStageBytesPerFrame);
      let stagedN = 0, stagedBytes = 0;
      let kept = 0;
      for (let i = 0; i < stageQueue.length; i++) {
        const se = stageQueue[i];
        if (se.dead || !se.stagedBufs) continue;
        if (!isSpatiallyInView(se) && Math.hypot(se.world.center.x - tx, se.world.center.z - tz) > _hystR + se.world.radius) {
          discardStage(se);
          stats.staleDropped++;
          continue;
        }
        if (stagedN < effStageCnt && (stagedN === 0 || stagedBytes + se.bytes <= effStageBytes)) {
          _stageEntryToGpu(se);
          stagedN++;
          stagedBytes += se.bytes;
        } else {
          stageQueue[kept++] = se;
        }
      }
      stageQueue.length = kept;
    }

    const reserveCap = Math.min(overviewLimit, effectiveGpuBudget()/4);
    let incoming = 0;
    buildField.beginFrame();
    wakeNearby();
    for (let i = active.length - 1; i >= 0; i--) {
      const e = active[i];
      if (!e.mesh.parent) { if (!e.busy) drop(e, true); continue; }
      const inView = isSpatiallyInView(e);
      const activeWanted = Boolean(e.mesh.userData.lodWanted || isDrawableVisible(e));
      const needed = e.pinned || e.mesh.userData.activationWanted === true || (inView && activeWanted);
      e.needed = needed;
      if (needed && e.arrays && e.geo.boundingSphere === PARKED) e.geo.boundingSphere = e.sphere;
      // Only keep hysteresis recency on meshes that are actually drawable or LOD-wanted;
      // hidden LODs (e.g. near REAL_BLDG / LMK_DETAIL during 500m overview) must age out for eviction.
      const inHyst = e.gpu && activeWanted && (inView || Math.hypot(e.world.center.x - tx, e.world.center.z - tz) <= _hystR + e.world.radius);
      if (needed || inHyst) {
        e.last = frame;
      }
      if (needed) {
        buildField.noteVisibleMesh(e.cellBox, !e.gpu && !e.arrays);
        if (!e.gpu && (e.arrays || e.skyline) && _frustum.intersectsSphere(e.world)) incoming += e.bytes;
      }
      if (e.busy || e.staged) continue;
      if (!inView && !needed && !e.gpu && !e.arrays && hasColdBacking(e)) {
        park(e);
        continue;
      }
      if (e.overviewBacking) {
        if (overviewBytes <= reserveCap) continue;
        e.overviewBacking = false;
        overviewBytes -= e.bytes;
      }
      if (e.gpu) {
        if (e.arrays && !e.pinned) {
          if (hasColdBacking(e)) pack(e);
          else _packCands.push(e);
        }
        continue;
      }
      if (e.arrays) {
        if (!needed && !e.pinned && frame - e.last > 2) _packCands.push(e);
      } else if (needed && !e.skyline && hasColdBacking(e)) {
        const inFrustum = _frustum.intersectsSphere(e.world);
        const dist = Math.hypot(e.world.center.x - tx, e.world.center.z - tz);
        e._prio = (inFrustum ? 0 : 12000) + dist - Math.min(e.world.radius * 0.75, 420);
        _warmCands.push(e);
      }
    }

    const poolBusyTotal = pool.inFlight + pool.queued;
    if (_warmCands.length && poolBusyTotal < 64) {
      if (_warmCands.length > 1) _warmCands.sort(byWarmPriority);
      let started = 0, startedBytes = 0;
      for (let i = 0; i < _warmCands.length && started < maxWarmsPerFrame && (pool.inFlight + pool.queued) < 64; i++) {
        const e = _warmCands[i];
        if (!fitsCodec(e) || (started > 0 && startedBytes + e.bytes > maxWarmBytesPerFrame)) break;
        warm(e, e._prio, lastKinEpoch);
        started++;
        startedBytes += e.bytes;
      }
    }

    packBacklog = 0;
    for (const e of _packCands) packBacklog += e.bytes;
    draining = packBacklog >= packHighWater * (draining ? .5 : 1);
    const warming = _warmCands.length || warmInFlight;
    const limit = warming ? (draining && pool.size > 1 ? 1 : 0) : maxPacksInFlight;
    if (_packCands.length && packInFlight < limit) {
      if (draining) _packCands.sort((a, b) => b.bytes - a.bytes);
      const cap = Math.min(_packCands.length, limit - packInFlight);
      for (let i = 0; i < cap; i++) {
        if (!hasColdBacking(_packCands[i]) && !fitsCodec(_packCands[i])) break;
        pack(_packCands[i]);
      }
    }

    // Dynamic GPU VBO residency cap (governed by UnifiedMemoryGovernor pressure scale)
    const budget = effectiveGpuBudget();
    // Reclaim idle buffers before the main draw, not several frames after
    // a jump. Never sacrifice the current view to satisfy a byte target.
    const target = Math.floor(budget * 0.9);
    if (!mLite && ctx.state.presentationReady === false && !stageQueue.length) warmOverview(target - incoming);
    else if (ctx.state.presentationReady && opening.length) opening.length = 0;
    const projected = stats.gpuBytes + incoming;
    const overSevere = projected > budget;
    const sweepInterval = overSevere ? 1 : (stats.gpuBytes > budget * 0.95 ? 3 : 8);
    if (projected > target && frame - lastSweep >= sweepInterval) {
      lastSweep = frame;
      const toEvict = pickEvictions(active, projected, target, frame, overSevere ? 0 : 45);
      const maxPerSweep = mLite ? 4 : 6;
      const emergencyLimit = 96;
      for (let i = 0; i < toEvict.length && i < emergencyLimit; i++) {
        if (i >= maxPerSweep && stats.gpuBytes + incoming <= budget) break;
        evict(toEvict[i]);
      }
    }

    // Background OPFS disk spill when RAM compressed blobs exceed ramBlobBudgetBytes
    const ramBlobBudget = effectiveRamBlobBudget();
    if (canOpfs && stats.blobBytes > ramBlobBudget && frame >= nextSpillSweep && !spillInFlight) {
      const scheduled = spillColdBlobsToOpfs(stats.blobBytes - ramBlobBudget, 6);
      // Thirty frames per batch cannot keep pace with ten packs per frame.
      // Back off if the remaining blobs are all protected by the camera.
      nextSpillSweep = frame + (scheduled ? 4 : 30);
    }

    // Auto-scale idle codec worker V8 isolates down to 1 after ~10s of zero codec activity
    if (pool.inFlight === 0 && pool.queued === 0 && _packCands.length === 0 && _warmCands.length === 0) {
      idlePoolFrames++;
      if (idlePoolFrames >= 600 && (pool.liveWorkers ?? pool.size) > 1) {
        pool.scaleDownIdle?.(1);
        idlePoolFrames = 0;
      }
    } else {
      idlePoolFrames = 0;
    }

    _syncGovernorGauges();

    // Readiness bookkeeping never deforms the city, including depth/shadow passes.
    const res = buildField.step(dtSec, _isCellInFrustum, true);
    if (ctx.U?.uBuildAnimOn) ctx.U.uBuildAnimOn.value = 0;
    const hitShadowMilestone = buildField.consumeShadowMilestone();
    const settledWarm = pendingShadowDirty && _warmCands.length === 0 && warmInFlight === 0 && stageQueue.length === 0 && !res.activeInView;
    const animJustDone = wasActiveInView && !res.activeInView;
    const syncedRiseShadow = res.activeInView && (res.texDirty || pendingShadowDirty) && (frame - lastShadowFlushFrame >= 18);
    if (syncedRiseShadow || hitShadowMilestone || animJustDone || settledWarm) {
      pendingShadowDirty = false;
      lastShadowFlushFrame = frame;
      ctx.state._staticVisDirty = true;
      if (ctx.SH) ctx.SH.needStatic = true;
    }
    if (res.activeInView || stageQueue.length > 0) ctx.state.needRender = true;
    wasActiveInView = res.activeInView;
  }

  function getStats() {
    let cold = 0, gpu = 0, hot = 0, busy = 0, waiting = 0, disk = 0;
    for (const e of entries) {
      if (e.busy || e.staged) busy++;
      else if (e.gpu) gpu++;
      else if (e.arrays) hot++;
      else { cold++; if (!e.blob && e.opfsKey) disk++; }
      if (e.needed && !e.gpu && !e.arrays) waiting++;
    }
    const mb = v => +(v / 1048576).toFixed(1);
    return {
      entries: entries.length, activeEntries: active.length, parkedCells: cells.size,
      cold, disk, gpu, hot, busy, waiting, stagedQueue: stageQueue.length,
      overviewMB: mb(overviewBytes), skylineRestores, skylineUploads, permanentMB: mb(permanentBytes),
      rawMB: mb(stats.rawBytes), cpuMB: mb(stats.cpuBytes), gpuMB: mb(stats.gpuBytes),
      blobMB: mb(stats.blobBytes), opfsMB: mb(stats.opfsBytes),
      budgetMB: mb(effectiveGpuBudget()), baseBudgetMB: mb(baseBudget), ramBlobBudgetMB: mb(effectiveRamBlobBudget()),
      pinnedCount: stats.pinnedCount, pinnedMB: mb(stats.pinnedBytes),
      quantized: stats.quantized, quantizedSavedMB: mb(stats.quantizedSavedBytes),
      codecBytes, peakCodecBytes, maxInFlightBytes, packBacklogMB: mb(packBacklog), draining: hasPackPressure(),
      workers: pool.liveWorkers ?? stats.workers, maxWorkers: pool.size,
      adopted: stats.adopted, skipped: stats.skipped, packs: stats.packs, warms: stats.warms, staged: stats.staged,
      opfsSpills: stats.opfsSpills, opfsReads: stats.opfsReads,
      canceled: stats.canceled, staleDropped: stats.staleDropped, evictions: stats.evictions, released: stats.released, failed: stats.failed,
    };
  }

  function adoptMesh(o) {
    if (disposed || !o || !o.isMesh || seen.has(o)) return false;
    seen.add(o);
    const isStreamed = !!(ctx.mobileBldgStreamer && Array.isArray(ctx.REAL_BLDG) && ctx.REAL_BLDG.includes(o));
    const isLod2 = o.userData?.unit === 'bldLod2';
    const unsafe = o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || !o.geometry || o.userData?.dyn || (!isLod2 && o.userData?.noCold) || o.geometry.userData?.noCold || isStreamed;
    if (unsafe) {
      if (o.geometry) {
        unsafeGeos.add(o.geometry);
        const prev = byGeo.get(o.geometry);
        if (prev) { pinShared(prev); }
      }
      stats.skipped++;
      return false;
    }
    if (adopt(o)) {
      _syncGovernorGauges();
      return true;
    }
    stats.skipped++;
    return false;
  }

  function dispose() {
    disposed = true;
    for (let i = 0; i < stageQueue.length; i++) {
      discardStage(stageQueue[i]);
    }
    stageQueue.length = 0;
    for (const g of permanent.keys()) g.removeEventListener('dispose', releaseOpening);
    permanent.clear();
    opening.length = 0;
    for (const e of entries) {
      detach(e);
      if (e.opfsKey) deleteOpfsBlob(e.opfsKey);
      e.dead = true;
      if (e.gpu || e.arrays || e.shared) e.geo.boundingSphere = e.sphere;
    }
    _warmCands.length = _packCands.length = 0;
    entries.length = active.length = 0; cells.clear(); byGeo.clear();
    if (ctx.memoryGovernor) {
      ctx.memoryGovernor.setDomainGauge('gpuGeo', 'coldStore.vbo', 0);
      ctx.memoryGovernor.setDomainGauge('cpuGeo', 'coldStore.arrays', 0);
      ctx.memoryGovernor.setDomainGauge('cpuGeo', 'coldStore.ramBlobs', 0);
      ctx.memoryGovernor.setDomainGauge('workers', 'coldStore.codecPool', 0);
    }
    if (ctx.U?.uBuildAnimOn) ctx.U.uBuildAnimOn.value = 0;

    try { pool.dispose(); } catch (_) {}
  }

  return {
    get gpuBytes() { return stats.gpuBytes; },
    get gpuBudgetBytes() { return effectiveGpuBudget(); },
    wakeForActivation: wake, residency: mesh => byGeo.get(mesh.geometry), ensureBounds, restoreOverview,
    scan, adoptMesh, update, getStats, hasPackPressure, spillColdBlobsToOpfs, getBuildField: () => buildField, dispose,
  };
}
