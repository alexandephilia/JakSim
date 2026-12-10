import * as THREE from 'three';

/**
 * City-wide merged meshes (flyover steel, JPO decks, haltes, river walls, fences) used to be one draw each.
 * Their bounding sphere covered the whole city, so the frustum never culled them: every frame, and every
 * shadow pass, pushed all of their triangles through the vertex stage no matter where the camera was.
 *
 * splitGeometryByGrid partitions a non-indexed triangle soup by triangle centroid into square cells and
 * returns one geometry per occupied cell. Triangles are copied whole, in order, so the rendered result is
 * identical; only culling granularity changes.
 */
export function splitGeometryByGrid(geometry, cell) {
  const pos = geometry.attributes.position;
  if (!pos || geometry.index || pos.count % 3 !== 0) return null;
  const p = pos.array, tris = pos.count / 3, keys = new Int32Array(tris), counts = new Map();
  for (let t = 0; t < tris; t++) {
    const o = t * 9;
    const gx = Math.floor((p[o] + p[o + 3] + p[o + 6]) / (3 * cell)), gz = Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / (3 * cell));
    const k = (gx + 2048) * 4096 + (gz + 2048);
    keys[t] = k;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  if (counts.size < 2) return null;
  const parts = new Map();
  for (const [k, n] of counts) {
    const g = new THREE.BufferGeometry();
    for (const name in geometry.attributes) {
      const a = geometry.attributes[name];
      const b = new THREE.BufferAttribute(new a.array.constructor(n * 3 * a.itemSize), a.itemSize, a.normalized);
      b.setUsage(a.usage); b.gpuType = a.gpuType; b.name = a.name;
      g.setAttribute(name, b);
    }
    parts.set(k, g);
  }
  for (const name in geometry.attributes) {
    const a = geometry.attributes[name], src = a.array, sz = a.itemSize * 3, at = new Map();
    for (let t = 0; t < tris; t++) {
      const k = keys[t], o = at.get(k) || 0;
      parts.get(k).attributes[name].array.set(src.subarray(t * sz, t * sz + sz), o);
      at.set(k, o + sz);
    }
  }
  const out = [...parts.values()];
  for (const g of out) { g.computeBoundingBox(); g.computeBoundingSphere(); }
  return out;
}

/** True for a static mesh the giant splitter would cut into cells (it has to keep its CPU arrays until then). */
export function isGiantSplitCandidate(o, minVerts = 45000, minRadius = 1200) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || o.userData?.dyn || o.userData?.noSplit) return false;
  const g = o.geometry;
  if (!g || g.index || Array.isArray(o.material) || g.groups.length || Object.keys(g.morphAttributes || {}).length) return false;
  const pos = g.attributes.position;
  if (!pos || pos.count < minVerts || pos.count % 3 !== 0 || !(pos.array instanceof Float32Array)) return false;
  for (const name in g.attributes) { const a = g.attributes[name]; if (!a.array || a.isInterleavedBufferAttribute || a.usage !== THREE.StaticDrawUsage || a.count !== pos.count) return false; }
  if (!g.boundingSphere) g.computeBoundingSphere();
  return g.boundingSphere.radius >= minRadius;
}

const PARKED = new THREE.Sphere(new THREE.Vector3(0, -1e9, 0), 1);

/**
 * Replace each not-yet-uploaded, city-spanning static mesh with per-cell children. The original object stays
 * in place as their parent (so code holding a reference can still toggle `.visible`), with an empty geometry.
 * Returns the number of meshes split. Safe to call repeatedly: each mesh is examined once.
 */
export function createGiantMeshSplitter(ctx, opts = {}) {
  const cell = opts.cell ?? 1024, minRadius = opts.minRadius ?? 1200, minVerts = opts.minVerts ?? 45000;
  const seen = new WeakSet();
  const stats = { split: 0, children: 0, verts: 0 };
  const EMPTY = new THREE.BufferGeometry();
  EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  EMPTY.boundingSphere = PARKED; EMPTY.boundingBox = new THREE.Box3();

  const eligible = o => isGiantSplitCandidate(o, minVerts, minRadius);

  function split(o) {
    const src = o.geometry, parts = splitGeometryByGrid(src, cell);
    if (!parts) return false;
    const pickable = ctx.PICK ? ctx.PICK.includes(o) : false;
    for (const g of parts) {
      for (const name in g.attributes) {
        const a = src.attributes[name];
        if (a._cpuDropBound) { const b = g.attributes[name]; b._cpuDropBound = true; b.onUpload(function dropAfterUpload() { this.array = null; }); }
      }
      const m = new THREE.Mesh(g, o.material);
      m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.layers.mask = o.layers.mask;
      m.name = o.name; m.userData = Object.assign({}, o.userData);
      if (o.customDepthMaterial) m.customDepthMaterial = o.customDepthMaterial;
      if (o.customDistanceMaterial) m.customDistanceMaterial = o.customDistanceMaterial;
      m.matrixAutoUpdate = false; m.updateMatrix();
      o.add(m);
      if (pickable) ctx.PICK.push(m);
      stats.children++;
    }
    stats.split++; stats.verts += src.attributes.position.count;
    o.geometry = EMPTY;
    src.dispose();
    o.updateMatrixWorld(true);
    return true;
  }

  function run() {
    let n = 0;
    const visit = o => {
      if (o.isMesh && !seen.has(o)) { seen.add(o); if (eligible(o) && split(o)) { n++; return; } }
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) visit(ch[i]);
    };
    visit(ctx.scene);
    if (n) { ctx.state._rescanShadows = true; ctx.state._staticVisDirty = true; if (ctx.SH) ctx.SH.needStatic = true; ctx.rebuildPickIndex?.(); }
    return n;
  }

  return { run, stats };
}
