import * as THREE from 'three';
import { cachedBoxGeometry } from '../arch/tectonic-kernel.js';

// LMK consumes triangle lists. Expand the template once, not each transformed box.
const flatBox = cachedBoxGeometry(1, 1, 1).toNonIndexed();
const rotation = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
const unit = new THREE.Vector3();
const { fround } = Math;

export function landmarkBox(fr, du, dv, y0, w, h, d) {
  const [x, z] = fr.P(du, dv);
  const g = new THREE.BufferGeometry();
  const src = flatBox.attributes.position.array;
  const p = new Float32Array(src.length), n = new Float32Array(src.length);
  const m = rotation.makeRotationY(fr.ry).elements;
  normalMatrix.getNormalMatrix(rotation);
  // Match the Float32 boundaries of scale, rotate and translate, including
  // Three's second normal normalization. All six vertices share a face normal.
  for (let face = 0; face < src.length; face += 18) {
    unit.fromBufferAttribute(flatBox.attributes.normal, face / 3).applyNormalMatrix(normalMatrix);
    unit.set(fround(unit.x) + 0, fround(unit.y) + 0, fround(unit.z) + 0).normalize();
    for (let i = face; i < face + 18; i += 3) {
      const u = fround(src[i] * w), v = fround(src[i + 2] * d);
      p[i] = fround(m[0] * u + m[8] * v) + x;
      p[i + 1] = fround(src[i + 1] * h) + (y0 + h / 2);
      p[i + 2] = fround(m[2] * u + m[10] * v) + z;
      unit.toArray(n, i);
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', flatBox.attributes.uv.clone());
  for (const group of flatBox.groups) g.addGroup(group.start, group.count, group.materialIndex);
  return g;
}
