import { BufferAttribute, BufferGeometry } from 'three';
import { attributePages } from '../attribute-pages.js';
import { ensureNonIndexed } from '../arch/tectonic-kernel.js';
import { packNormal } from '../tile-stream-manager.js';

// LMK merges these CPU-only parts before publication. Expand just the channels
// the material samples; leave custom layouts and morph targets to Three.
export function createLandmarkInputs() {
  const positions = attributePages(Float32Array);
  const uvs = attributePages(Float32Array);
  const colors = attributePages(Uint8Array);
  const quantize = { dropMeta: true, normalPage: attributePages(Int8Array) };

  function expand(g, uvMask) {
    if (!g.index) return g;
    const { position, normal, uv } = g.attributes;
    if (!position?.isBufferAttribute || !normal?.isBufferAttribute ||
        position.itemSize !== 3 || normal.itemSize !== 3 ||
        !(position.array instanceof Float32Array) || !(normal.array instanceof Float32Array) ||
        Object.keys(g.morphAttributes).length || g.attributes.color || uvMask > 1 ||
        (uvMask && uv && (!uv.isBufferAttribute || uv.itemSize !== 2 || !(uv.array instanceof Float32Array)))) {
      return ensureNonIndexed(g);
    }
    const index = g.index.array, size = index.length * 3;
    const p = positions(size), n = quantize.normalPage(size);
    const tex = uvMask && uv ? uvs(index.length * 2) : null;
    const src = position.array, norm = normal.array;
    for (let i = 0; i < index.length; i++) {
      const v = index[i], j = v * 3, k = i * 3;
      p[k] = src[j]; p[k + 1] = src[j + 1]; p[k + 2] = src[j + 2];
      n[k] = packNormal(norm[j]); n[k + 1] = packNormal(norm[j + 1]); n[k + 2] = packNormal(norm[j + 2]);
      if (tex) { tex[i * 2] = uv.array[v * 2]; tex[i * 2 + 1] = uv.array[v * 2 + 1]; }
    }
    const flat = new BufferGeometry();
    flat.setAttribute('position', new BufferAttribute(p, 3, position.normalized));
    flat.setAttribute('normal', new BufferAttribute(n, 3, true));
    if (tex) flat.setAttribute('uv', new BufferAttribute(tex, 2, uv.normalized));
    flat.morphTargetsRelative = g.morphTargetsRelative;
    for (const group of g.groups) flat.addGroup(group.start, group.count, group.materialIndex);
    return flat;
  }
  return { expand, colors, uvs, quantize };
}
