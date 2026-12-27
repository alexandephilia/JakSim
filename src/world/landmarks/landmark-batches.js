import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stampDamageOwners } from '../../disaster/damage-gpu.js';
import { indexTriangleSteps } from '../index-static-triangles.js';
import { landmarkDrawGroups } from '../spatial-split.js';
import { attachCpuDropOnUpload, quantizeMobileGeometry } from '../tile-stream-manager.js';

export const DETAIL_CELL_M = 420;
const DETAIL_CELL_R = 340;

// LMK.put expands indices before face cleanup. Write the common flat layout
// straight into final buffers; leave uncommon layouts to Three's validation.
export function* mergeLandmarkParts(parts, interactive) {
  if (!interactive || parts.length < 512) return mergeGeometries(parts);
  const attrs = parts[0].attributes;
  const keys = Object.keys(attrs);
  let size = 0;
  for (let i = 0; i < parts.length; i++) {
    const g = parts[i];
    if (g.index || Object.keys(g.attributes).length !== keys.length || Object.keys(g.morphAttributes).length) return mergeGeometries(parts);
    const count = g.attributes.position.count;
    for (const key of keys) {
      const a = g.attributes[key], first = attrs[key];
      if (!a?.isBufferAttribute || a.count !== count || a.itemSize !== first.itemSize ||
          a.normalized !== first.normalized || a.gpuType !== first.gpuType ||
          a.array.constructor !== first.array.constructor) return mergeGeometries(parts);
    }
    size += count;
    if ((i & 511) === 511) yield;
  }
  const result = new THREE.BufferGeometry();
  for (const key of keys) {
    const a = attrs[key];
    const data = new a.array.constructor(size * a.itemSize);
    for (let i = 0, offset = 0; i < parts.length; i++) {
      const src = parts[i].attributes[key].array;
      data.set(src, offset);
      offset += src.length;
      if ((i & 511) === 511) yield;
    }
    const attribute = new THREE.BufferAttribute(data, a.itemSize, a.normalized);
    attribute.gpuType = a.gpuType;
    result.setAttribute(key, attribute);
  }
  return result;
}

export function createLandmarkBatches(ctx, details, depth, cloneRangka, interactive) {
  const { mobileLite, mobileUltra } = ctx.CFG || {};
  function* flush(cells, base, rk, policy, collapsed, skip = false) {
    const macro = !policy;
    const blockM = collapsed ? (macro ? 256 : DETAIL_CELL_M / 2) : 0;
    for (const [key, part] of landmarkDrawGroups(cells, !skip && (macro || collapsed), blockM)) {
      if (interactive) yield;
      if (!skip) {
        const g = yield* mergeLandmarkParts(part, interactive);
        if (!g) throw new Error(`Incompatible landmark attributes in ${key}`);
        stampDamageOwners(g, part);
        const count = g.attributes.position.count;
        const chunk = interactive ? 32768 : Infinity;
        for (let i = 0; i < count; i += chunk) {
          if (interactive) yield;
          ctx.sanitizeGeometry(g, i, i + chunk);
        }
        quantizeMobileGeometry(g, { dropMeta: true });
        if (interactive && count > chunk) yield;
        g.computeBoundingSphere();
        if (collapsed && g.attributes.aArchM && g.boundingSphere.radius < 1200) yield* indexTriangleSteps(g);
        attachCpuDropOnUpload(g, false);
        const framed = !macro && !!g.attributes.aRkFade;
        const mat = framed ? rk || cloneRangka(base) : base;
        const m = new THREE.Mesh(g, mat);
        m.castShadow = macro;
        m.receiveShadow = true;
        m.visible = macro;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        if (framed) m.customDepthMaterial = depth;
        ctx.stageArchitecture?.(m);
        ctx.scene.add(m);
        if (macro) ctx.PICK.push(m);
        else {
          const [ix, iz] = key.split(',').map(Number);
          details.push({ m, mat, cx: (ix + 0.5) * DETAIL_CELL_M, cz: (iz + 0.5) * DETAIL_CELL_M, cellR: DETAIL_CELL_R, ...policy });
        }
      }
      for (const g of part) g.dispose();
      part.length = 0;
    }
    cells.clear();
  }

  return {
    *emit(set, base, rk, collapsed = true) {
      yield* flush(set.macro, base, rk, null, collapsed);
      yield* flush(set.detail, base, rk, { minZ: 0.68, castZ: mobileLite ? 99 : 1.55, rangka: false }, collapsed, mobileUltra);
      yield* flush(set.fine, base, rk, { minZ: 0.98, castZ: mobileLite ? 99 : 1.25, rangka: true }, collapsed, mobileLite);
      yield* flush(set.med, base, rk, { minZ: 0.62, castZ: mobileLite ? 99 : 0.95, rangka: true }, collapsed);
    },
    signs: (cells, base) => flush(cells, base, null, { minZ: 0.62, castZ: 99, rangka: false }, false),
  };
}
