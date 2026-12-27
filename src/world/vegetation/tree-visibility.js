import { Box3, Frustum, Matrix4 } from 'three';

// Each species can have just a few scattered trees across an 840m tile.
// Bound occupied subcells once, while rest matrices are still CPU-resident.
// Both LODs and both materials share these bounds. Never reorder wind slots.
export function buildTreeCells(batch) {
  const local = new Box3(), world = new Box3(), matrix = new Matrix4();
  for (const m of batch.meshes) local.union(m.geometry.boundingBox);
  const mesh = batch.meshes[0], cells = new Map();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    const a = matrix.elements;
    if (!a[0] && !a[1] && !a[2]) continue; // excluded slot
    const key = Math.floor(a[12] / 120) * 65536 + Math.floor(a[14] / 120);
    let cell = cells.get(key);
    if (!cell) cells.set(key, cell = new Box3());
    cell.union(world.copy(local).applyMatrix4(matrix));
  }
  const boxes = Array.from(cells.values());
  for (const box of boxes) box.expandByScalar(8); // canopy sway and wind
  return { boxes, matrix: mesh.instanceMatrix, version: mesh.instanceMatrix.version };
}

export function createTreeVisibility(tiles, root) {
  const vp = new Matrix4(), frustum = new Frustum(), hidden = [];
  return {
    begin(camera, shadowMap) {
      if (!root.visible || hidden.length || (shadowMap?.enabled && (shadowMap.autoUpdate || shadowMap.needsUpdate))) return;
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp, camera.coordinateSystem, camera.reversedDepth);
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        if (!tile.nearGroup.visible && !tile.farGroup.visible) continue;
        const batches = tile.drawBatches;
        if (!batches) continue;
        for (let b = 0; b < batches.length; b++) {
          const batch = batches[b];
          const cells = batch.cells, first = batch.meshes[0];
          // Uprooted trees can leave their rest cell. Fall back to ordinary
          // Three culling throughout a pulse or after a transform edit.
          if (batch.attr || !cells || first.instanceMatrix !== cells.matrix ||
              cells.matrix.version !== cells.version || !frustum.intersectsSphere(first.boundingSphere)) continue;
          let j = 0;
          while (j < cells.boxes.length && !frustum.intersectsBox(cells.boxes[j])) j++;
          if (j < cells.boxes.length) continue;
          for (let k = 0; k < batch.meshes.length; k++) {
            const m = batch.meshes[k];
            if (m.visible && m.parent.visible && m.frustumCulled) {
              hidden.push(m);
              m.visible = false;
            }
          }
        }
      }
    },
    end() {
      for (let i = 0; i < hidden.length; i++) hidden[i].visible = true;
      hidden.length = 0;
    },
  };
}
