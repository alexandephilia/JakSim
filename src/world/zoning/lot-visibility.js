import * as THREE from 'three';

// A 1.6 km batch sphere can enclose entire streets with no member of this
// particular model. Test its members before submitting the batch, without
// changing matrix order, draw counts, owner IDs or the shadow camera's view.
export function createLotVisibility(meshes) {
  const frustum = new THREE.Frustum(), vp = new THREE.Matrix4();
  const matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
  const items = [], hidden = [];
  for (const mesh of meshes) {
    if (mesh.count < 2 || !mesh.frustumCulled || !mesh.boundingSphere) continue;
    const geometry = mesh.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const bounds = new Float32Array(mesh.count * 4);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      sphere.copy(geometry.boundingSphere).applyMatrix4(matrix);
      sphere.center.toArray(bounds, i*4);
      bounds[i*4+3] = sphere.radius + 1; // pad subpixel jitter and Float32 rounding
    }
    items.push({mesh, bounds, attr:mesh.instanceMatrix, version:mesh.instanceMatrix.version,
      position:geometry.attributes.position, root:mesh.parent});
  }
  function anyVisible(bounds, count) {
    for (let i=0; i<count*4; i+=4) {
      sphere.center.fromArray(bounds,i);
      sphere.radius=bounds[i+3];
      if (frustum.intersectsSphere(sphere)) return true;
    }
    return false;
  }
  const sharedRoot = items.length && items.every(it => it.root && it.root === items[0].root) ? items[0].root : null;
  const identity = new THREE.Matrix4();
  return {
    skipped:0,
    begin(camera, shadowMap) {
      if (!camera || hidden.length) return;
      if (sharedRoot && !sharedRoot.visible) { this.skipped = 0; return; }
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp,camera.coordinateSystem,camera.reversedDepth);
      const shadow = shadowMap?.enabled && (shadowMap.autoUpdate || shadowMap.needsUpdate);
      for (let i=0; i<items.length; i++) {
        const {mesh, bounds, attr, version, position, root} = items[i];
        if ((root && !root.visible) || !mesh.visible || !mesh.frustumCulled || (shadow && mesh.castShadow) ||
            mesh.instanceMatrix !== attr || attr.version !== version ||
            mesh.count*4 > bounds.length || mesh.geometry.attributes.position !== position ||
            mesh.parent !== root || !mesh.matrixWorld.equals(identity) ||
            !mesh.boundingSphere || !frustum.intersectsSphere(mesh.boundingSphere)) continue;
        if (!anyVisible(bounds,mesh.count)) {
          hidden.push(mesh);
          mesh.visible = false;
        }
      }
      this.skipped=hidden.length;
    },
    end() {
      for (let i=0;i<hidden.length;i++) hidden[i].visible=true;
      hidden.length=0;
    }
  };
}
