import test from 'node:test';
import assert from 'node:assert/strict';
import { OrthographicCamera, PerspectiveCamera, Vector2, Vector3, Vector4 } from 'three';
import { setOrthoDepth } from '../src/post/pipeline.js';

test('city camera preserves sub-millimetre layer order through pan, rotation and zoom', () => {
  const f = Math.fround, depth = new Vector4(), focus = new Vector2();
  const cam = new OrthographicCamera(-800, 800, 450, -450);
  const point = new Vector3();
  for (const reversed of [false, true]) {
    cam._reversedDepth = reversed;
    for (let i = 0; i < 128; i++) {
      const angle = i * Math.PI / 64;
      focus.set(4600 * Math.cos(angle), 4800 * Math.sin(angle));
      cam.position.set(focus.x, 0, focus.y).addScaledVector(
        new Vector3(Math.sin(angle), Math.SQRT1_2, Math.cos(angle)).normalize(), 9124);
      cam.lookAt(focus.x, 0, focus.y);
      cam.near = 8304 + i * 2;
      cam.far = 9944 + i;
      cam.zoom = 3 + i / 8;
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      setOrthoDepth(depth, cam, focus);
      const v = cam.matrixWorldInverse.elements;
      const x = f(focus.x + 23), z = f(focus.y - 17);
      const clip = y => {
        const dz = f(f(f(v[2]) * (x - f(depth.x))) + f(f(v[6]) * y) + f(f(v[10]) * (z - f(depth.y))));
        const result = f(f(depth.z) + f(f(depth.w) * dz));
        assert.ok(Math.abs(result - point.set(x, y, z).project(cam).z) < 4e-7);
        return result;
      };
      assert.ok((clip(0.300385) - clip(0.3)) * (reversed ? 1 : -1) > 0);
    }
  }
  setOrthoDepth(depth, new PerspectiveCamera(), focus);
  assert.equal(depth.w, 0);
});
