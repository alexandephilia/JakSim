import * as THREE from 'three';
import { geoCodecSupported, pickEvictions } from '../core/geo-codec.js';
import { createCityBuildField } from '../core/city-build-field.js';

/**
 * Bounded residency for static merged geometry.
 *
 * The world builders produce the whole city up front, so every mesh used to stay in memory at full size:
 * on the CPU until first seen, on the GPU forever after. This store keeps a deflated copy of each static
 * mesh instead (about 6x to 18x smaller), restores it off-thread just before it is needed and releases
 * GPU buffers of meshes that have left the view once a byte budget is exceeded.
 *
 * A mesh that is not drawable has its geometry bounding sphere parked far below the world, so the main
 * pass, every shadow pass and the pick ray all cull it. Nothing else about the mesh changes, which keeps
 * visibility rules, shadow layers and the pick index untouched.
 *
 * Only geometry whose creator already declared "drop after upload" for every attribute is adopted.
 */
const PARKED = new THREE.Sphere(new THREE.Vector3(0, -1e9, 0), 1);

export function createGeometryColdStore(ctx, opts = {}) {
  if (!geoCodecSupported() || typeof Worker === 'undefined') return null;
  const budget = opts.gpuBudgetBytes ?? 256 * 1048576;
  const maxRadius = opts.maxRadius ?? 1400;
  const padView = opts.padView ?? 110, padCaster = opts.padCaster ?? 240;
  const maxInFlightBytes = opts.maxInFlightBytes ?? (ctx.CFG?.mobileLite ? 18 : 36) * 1048576; // raw bytes parked in the codec worker at once
  const maxWarmsPerFrame = opts.maxWarmsPerFrame ?? (ctx.CFG?.mobileLite ? 14 : 28);
  const maxWarmBytesPerFrame = opts.maxWarmBytesPerFrame ?? (ctx.CFG?.mobileLite ? 4 : 10) * 1048576;
  const entries = [];
  const byGeo = new Map();
  const seen = new WeakSet();
  const unsafeGeos = new WeakSet();
  const jobs = new Map();
  const stats = { adopted: 0, skipped: 0, packs: 0, warms: 0, evictions: 0, released: 0, rawBytes: 0, cpuBytes: 0, gpuBytes: 0, blobBytes: 0, failed: 0 };
  let inFlight = 0, inFlightBytes = 0, warmInFlight = 0, nextJob = 1, selfDispose = false, disposed = false, lastSweep = 0;
  let pendingShadowDirty = false, lastShadowFlushFrame = -999;
  const _warmCands = [], _packCands = [];

  let worker;
  try {
    worker = new Worker(new URL('../workers/geo-codec.worker.js', import.meta.url), { type: 'module' });
  } catch (_) {
    return null;
  }

  // 4 KB 64x64 R8 build-progress field driving zero-overhead vertex-shader Tectonic Diorama Rise
  const buildField = createCityBuildField({ x0: ctx.SX0 ?? -5000, z0: ctx.SZ0 ?? -4000, w: ctx.SW ?? 10000, d: ctx.SD ?? 10000, size: 64 });
  ctx.buildField = buildField;
  const buildTex = new THREE.DataTexture(buildField.data, buildField.size, buildField.size, THREE.RedFormat, THREE.UnsignedByteType);
  buildTex.minFilter = THREE.LinearFilter;
  buildTex.magFilter = THREE.LinearFilter;
  buildTex.wrapS = THREE.ClampToEdgeWrapping;
  buildTex.wrapT = THREE.ClampToEdgeWrapping;
  buildTex.generateMipmaps = false;
  buildTex.flipY = false;
  buildTex.needsUpdate = true;
  if (ctx.U?.uTileBuildTex) {
    const oldTex = ctx.U.uTileBuildTex.value;
    ctx.U.uTileBuildTex.value = buildTex;
    if (oldTex && oldTex._isPlaceholder) oldTex.dispose();
  }
  let buildTexDirty = false, wasActiveInView = false, _hasFrustum = false;
  let prevTx = NaN, prevTz = NaN, prevUpdateMs = 0, velX = 0, velZ = 0;
  let _leadActive = false, _leadX = 0, _leadZ = 0, _leadR = 0;
  const _cellSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const _isCellInFrustum = (cx, cz, r) => {
    _cellSphere.center.set(cx, 12, cz);
    _cellSphere.radius = r;
    return _frustum.intersectsSphere(_cellSphere);
  };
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

  worker.onmessage = ev => {
    const job = jobs.get(ev.data.id);
    if (!job) return;
    jobs.delete(ev.data.id);
    inFlight--; inFlightBytes -= job.bytes;
    job(ev.data.ok ? ev.data.bufs : null, ev.data.ok ? null : ev.data.bufs);
  };
  worker.onerror = () => { for (const job of jobs.values()) job(null, null); jobs.clear(); inFlight = 0; inFlightBytes = 0; };
  const send = (op, bufs, transfer, bytes, done) => {
    const id = nextJob++;
    done.bytes = bytes;
    jobs.set(id, done);
    inFlight++; inFlightBytes += bytes;
    worker.postMessage({ id, op, bufs }, transfer);
  };

  const _frustum = new THREE.Frustum(), _m4 = new THREE.Matrix4(), _sphere = new THREE.Sphere();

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
    if (unsafeGeos.has(g) || g.userData?.noCold) return false;
    const other = byGeo.get(g);
    if (other) { other.pinned = true; other.shared = true; return false; } // shared geometry: keep it permanently drawable & never dispose on single-mesh removal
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
      mesh, geo: g, attrs, ctors: attrs.map(a => a.array.constructor), sphere: bs, world, bytes, cellBox,
      arrays: true, gpu: false, blob: null, blobBytes: 0, busy: null, pinned: false, shared: false, uploads: 0, last: -1e9,
    };
    for (const a of attrs) a.onUpload(() => { e.uploads++; });
    g.addEventListener('dispose', () => { if (!selfDispose) drop(e, false); });
    entries.push(e);
    byGeo.set(g, e);
    stats.adopted++; stats.rawBytes += bytes; stats.cpuBytes += bytes;
    return true;
  }

  function drop(e, disposeGeo) {
    const i = entries.indexOf(e);
    if (i < 0) return;
    entries[i] = entries[entries.length - 1]; entries.pop();
    byGeo.delete(e.geo);
    if (e.arrays) stats.cpuBytes -= e.bytes;
    if (e.gpu) stats.gpuBytes -= e.bytes;
    stats.blobBytes -= e.blobBytes; stats.rawBytes -= e.bytes;
    e.blob = null; e.dead = true;
    if (e.gpu || e.arrays || e.shared) e.geo.boundingSphere = e.sphere;
    if (disposeGeo && !e.shared) { selfDispose = true; try { e.geo.dispose(); } finally { selfDispose = false; } }
    stats.released++;
  }

  /** Register every eligible static mesh added to the scene since the last scan. */
  function scan() {
    if (disposed) return 0;
    const skipRoot = ctx.placeStreamer?.root || null;
    const streamed = ctx.mobileBldgStreamer ? new Set(ctx.REAL_BLDG || []) : null;
    const candidates = [];
    const visit = o => {
      if (o === skipRoot) return;
      if (o.isMesh && o.geometry) {
        const unsafe = o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || o.userData?.dyn || o.userData?.noCold || o.geometry.userData?.noCold || (streamed && streamed.has(o));
        if (unsafe) {
          unsafeGeos.add(o.geometry);
          const prev = byGeo.get(o.geometry);
          if (prev) { prev.pinned = true; prev.shared = true; }
        } else if (!seen.has(o)) {
          seen.add(o);
          candidates.push(o);
        }
      }
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) visit(ch[i]);
    };
    visit(ctx.scene);
    let added = 0;
    for (let i = 0; i < candidates.length; i++) {
      if (adopt(candidates[i])) added++; else stats.skipped++;
    }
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
    // Predictive velocity look-ahead: start decompressing the next block along camera pan vector before it enters screen
    if (_leadActive) {
      const dx = e.world.center.x - _leadX, dz = e.world.center.z - _leadZ;
      const rr = _leadR + e.world.radius;
      if (dx * dx + dz * dz <= rr * rr) return true;
    }
    return false;
  }

  function isNeeded(e) {
    return isDrawableVisible(e) && isSpatiallyInView(e);
  }

  function pack(e) {
    const bufs = e.attrs.map(a => a.array.buffer);
    for (const a of e.attrs) a.array = null;
    e.arrays = false; stats.cpuBytes -= e.bytes;
    if (!e.gpu) {
      e.geo.boundingSphere = PARKED;
      /* Only major structural meshes (never hidden zoom-only micro/detail sub-LODs) may arm an unvisited offscreen cell! */
      if ((e.mesh.userData?.minZ || 0) <= 0.45 && buildField.markColdOffscreen(e.cellBox, _isCellProtected)) {
        buildTexDirty = true;
      }
    }
    e.busy = 'pack';
    send('pack', bufs, bufs, e.bytes, (out, returned) => {
      e.busy = null;
      if (e.dead) return;
      if (!out) {
        // Codec failed: restore raw arrays when returned; if worker crashed mid-transfer without returning buffers, keep parked & drop cleanly.
        stats.failed++;
        if (returned && returned.length === e.attrs.length) {
          e.pinned = true;
          for (let i = 0; i < e.attrs.length; i++) e.attrs[i].array = new e.ctors[i](returned[i]);
          e.arrays = true; stats.cpuBytes += e.bytes;
          e.geo.boundingSphere = e.sphere;
        } else if (!e.gpu) {
          e.geo.boundingSphere = PARKED;
          drop(e, false);
        } else {
          e.pinned = true;
        }
        return;
      }
      e.blob = out;
      e.blobBytes = out.reduce((s, b) => s + b.byteLength, 0);
      stats.blobBytes += e.blobBytes; stats.packs++;
    });
  }

  function warm(e) {
    e.busy = 'warm';
    warmInFlight++;
    const copies = e.blob.map(b => b.slice(0));
    send('unpack', copies, copies, e.bytes, out => {
      e.busy = null;
      warmInFlight = Math.max(0, warmInFlight - 1);
      if (e.dead) return;
      if (!out) { stats.failed++; return; }
      for (let i = 0; i < e.attrs.length; i++) e.attrs[i].array = new e.ctors[i](out[i]);
      e.arrays = true; e.uploads = 0; stats.cpuBytes += e.bytes;
      e.geo.boundingSphere = e.sphere;
      stats.warms++;
      if (e.mesh.castShadow) pendingShadowDirty = true;
      ctx.state.needRender = true;
    });
  }

  function evict(e) {
    selfDispose = true;
    try { e.geo.dispose(); } finally { selfDispose = false; }
    e.gpu = false; e.uploads = 0; stats.gpuBytes -= e.bytes;
    e.geo.boundingSphere = PARKED;
    stats.evictions++;
  }

  /** Call once per frame after visibility has been decided and before anything is rendered. */
  function update(frame) {
    if (disposed) return;
    if (frame % 300 === 0) scan();
    if (!entries.length) return;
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
    if (Number.isFinite(prevTx)) {
      const dx = tx - prevTx, dz = tz - prevTz, stepD = Math.hypot(dx, dz);
      if (stepD > 480) { velX = 0; velZ = 0; }
      else {
        const ivx = dx / dtSec, ivz = dz / dtSec;
        velX = velX * 0.65 + ivx * 0.35;
        velZ = velZ * 0.65 + ivz * 0.35;
      }
    }
    prevTx = tx; prevTz = tz;
    const spd = Math.hypot(velX, velZ);
    if (spd > 18) {
      const leadDist = Math.min(360, spd * 0.70);
      _leadActive = true;
      _leadX = tx + (velX / spd) * leadDist;
      _leadZ = tz + (velZ / spd) * leadDist;
      _leadR = Math.min(420, Math.max(180, 260 / Math.max(0.4, ctx.CAM?.cur?.zoom || 1.5)));
    } else {
      _leadActive = false;
    }
    buildField.beginFrame();
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i];
      if (!e.mesh.parent) { if (!e.busy) drop(e, true); continue; }
      const inView = isSpatiallyInView(e);
      const needed = e.pinned || (inView && isDrawableVisible(e));
      e.needed = needed;
      // Decouple LOD visibility from GPU residency: if a resident mesh is still spatially in-view
      // (e.g. REAL_BLDG temporarily hidden by OVERVIEW_SKYLINE on zoom-out), preserve its LRU timestamp
      // so zooming back in reuses resident GPU buffers with ZERO eviction/re-decompress thrashing!
      if (needed || (e.gpu && inView)) {
        e.last = frame;
      }
      if (needed) {
        buildField.noteVisibleMesh(e.cellBox, !e.gpu && !e.arrays);
      }
      if (e.busy) continue;
      if (e.arrays && e.uploads >= e.attrs.length) {
        // Uploaded last frame: the GPU owns the data now, so the CPU copy becomes the compressed blob.
        e.gpu = true; e.uploads = 0; stats.gpuBytes += e.bytes;
        if (e.blob) { for (const a of e.attrs) a.array = null; e.arrays = false; stats.cpuBytes -= e.bytes; }
        else _packCands.push(e); // queue background pack after visible warms get priority
        continue;
      }
      if (e.gpu) {
        /* The upload frame is its only other chance to queue a pack, and packs are skipped whenever a warm is pending
           (always, while panning). Without this retry the CPU copy stayed forever and, having no blob, the mesh could
           never be evicted: mobile sat at ~180 MB GPU against a 96 MB budget. */
        if (e.arrays && !e.blob && !e.pinned) _packCands.push(e);
        continue;
      }
      if (e.arrays) {
        if (!needed && !e.pinned && frame - e.last > 2) _packCands.push(e);
      } else if (needed && e.blob) {
        // Prioritize nearby meshes AND large structural ground/road/tower chunks so shells never lag behind trim
        const dist = Math.hypot(e.world.center.x - tx, e.world.center.z - tz);
        e._prio = dist - Math.min(e.world.radius * 0.75, 420);
        _warmCands.push(e);
      }
    }
    // 1) Visible warms ALWAYS take strict priority over background packs (zero 2-3s worker starvation!)
    if (_warmCands.length && inFlight < 64) {
      if (_warmCands.length > maxWarmsPerFrame) _warmCands.sort((a, b) => a._prio - b._prio);
      let started = 0, startedBytes = 0;
      for (let i = 0; i < _warmCands.length && started < maxWarmsPerFrame && inFlight < 64; i++) {
        const e = _warmCands[i];
        if (started > 0 && (startedBytes + e.bytes > maxWarmBytesPerFrame || inFlightBytes >= maxInFlightBytes)) break;
        warm(e);
        started++;
        startedBytes += e.bytes;
      }
    }
    // 2) Only dispatch background packs when NO visible warms are waiting and worker queue has ample headroom
    if (_packCands.length && _warmCands.length === 0 && warmInFlight === 0 && inFlight < 36) {
      for (let i = 0; i < _packCands.length && inFlight < 36 && inFlightBytes < maxInFlightBytes; i++) {
        pack(_packCands[i]);
      }
    }
    if (stats.gpuBytes > budget && frame - lastSweep > 30) {
      lastSweep = frame;
      for (const e of pickEvictions(entries, stats.gpuBytes, budget, frame)) evict(e);
    }
    // Advance 64x64 Tectonic Diorama Rise field strictly for unrevealed incoming cells (0.000 ms steady-state GPU!)
    const snapFrozen = typeof window !== 'undefined' && Boolean(window.__bench?.freeze);
    const res = buildField.step(dtSec, _isCellInFrustum, snapFrozen);
    if (res.texDirty || buildTexDirty) {
      buildTex.needsUpdate = true;
      buildTexDirty = false;
    }
    if (ctx.U?.uBuildAnimOn) ctx.U.uBuildAnimOn.value = res.activeInView ? 1.0 : 0.0;
    const hitShadowMilestone = buildField.consumeShadowMilestone();
    const settledWarm = pendingShadowDirty && _warmCands.length === 0 && warmInFlight === 0 && !res.activeInView;
    const animJustDone = wasActiveInView && !res.activeInView;
    const syncedRiseShadow = res.activeInView && (res.texDirty || pendingShadowDirty) && (frame - lastShadowFlushFrame >= 3);
    /* Sync static shadows smoothly (~20Hz) WHILE the unified pop-up animates (~0.78s), plus crisp flush at finish -> 1:1 synced buildings, elements & shadows! */
    if (syncedRiseShadow || hitShadowMilestone || animJustDone || settledWarm) {
      pendingShadowDirty = false;
      lastShadowFlushFrame = frame;
      ctx.state._staticVisDirty = true;
      if (ctx.SH) ctx.SH.needStatic = true;
    }
    if (res.activeInView) ctx.state.needRender = true;
    wasActiveInView = res.activeInView;
  }

  function getStats() {
    let cold = 0, gpu = 0, hot = 0, busy = 0, waiting = 0;
    for (const e of entries) { if (e.busy) busy++; else if (e.gpu) gpu++; else if (e.arrays) hot++; else cold++; if (e.needed && !e.gpu && !e.arrays) waiting++; }
    const mb = v => +(v / 1048576).toFixed(1);
    return { entries: entries.length, cold, gpu, hot, busy, waiting, rawMB: mb(stats.rawBytes), cpuMB: mb(stats.cpuBytes), gpuMB: mb(stats.gpuBytes), blobMB: mb(stats.blobBytes), budgetMB: mb(budget),
      adopted: stats.adopted, skipped: stats.skipped, packs: stats.packs, warms: stats.warms, evictions: stats.evictions, released: stats.released, failed: stats.failed };
  }

  function adoptMesh(o) {
    if (disposed || !o || !o.isMesh || seen.has(o)) return false;
    seen.add(o);
    const isStreamed = !!(ctx.mobileBldgStreamer && Array.isArray(ctx.REAL_BLDG) && ctx.REAL_BLDG.includes(o));
    const unsafe = o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || !o.geometry || o.userData?.dyn || o.userData?.noCold || o.geometry.userData?.noCold || isStreamed;
    if (unsafe) {
      if (o.geometry) {
        unsafeGeos.add(o.geometry);
        const prev = byGeo.get(o.geometry);
        if (prev) { prev.pinned = true; prev.shared = true; }
      }
      stats.skipped++;
      return false;
    }
    if (adopt(o)) return true;
    stats.skipped++;
    return false;
  }

  function dispose() {
    disposed = true;
    /* Only restore boundingSphere for entries still backed by GPU or CPU arrays; evicted cold entries keep PARKED so draws never crash on null arrays! */
    for (const e of entries) {
      if (e.gpu || e.arrays || e.shared) e.geo.boundingSphere = e.sphere;
    }
    entries.length = 0; byGeo.clear(); jobs.clear();
    if (ctx.U?.uBuildAnimOn) ctx.U.uBuildAnimOn.value = 0;
    try { buildTex.dispose(); } catch (_) {}
    try { worker.terminate(); } catch (_) {}
  }

  return { scan, adoptMesh, update, getStats, getBuildField: () => buildField, dispose };
}
