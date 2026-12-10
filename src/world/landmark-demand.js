import { Box3, Frustum, Matrix4 } from 'three';

const view = new Frustum();
const projection = new Matrix4();
const box = new Box3();

// Use the active camera projection for both ortho and perspective. In skyline overview
// the lower-detail buildings already cover these sites.
export function nearestCentralTask(tasks, x, z, zoom, camera) {
  if (!tasks.length || zoom < 0.66) return -1;
  view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    camera.coordinateSystem, camera.reversedDepth);
  let nearest = -1;
  let distance = Infinity;
  for (let i = 0; i < tasks.length; i++) {
    const [x0, x1, z0, z1] = tasks[i].bounds;
    // Pad the footprint along the approaching camera edge. Include tall towers.
    box.min.set(x0 - 75, 0, z0 - 75);
    box.max.set(x1 + 75, 300, z1 + 75);
    if (!view.intersectsBox(box)) continue;
    const dx = Math.max(x0 - x, x - x1, 0);
    const dz = Math.max(z0 - z, z - z1, 0);
    const d2 = dx * dx + dz * dz;
    if (d2 < distance) {
      nearest = i;
      distance = d2;
    }
  }
  return nearest;
}

// The OSM footprint is available before the mesh. Keep neighboring facades in
// one flush, while leaving the shared palette and picking IDs with the builder.
export function createFacadeRegistrar(ctx, pending, moduleName) {
  if (!pending) return ctx.addDet;
  const cells = new Map();
  return (id, build) => ctx.addDet(id, site => {
    const { cx, cz } = site;
    const key = Math.floor(cx / 420) + ',' + Math.floor(cz / 420);
    let cell = cells.get(key);
    if (!cell) {
      const jobs = [];
      const bounds = [Infinity, -Infinity, Infinity, -Infinity];
      cell = { jobs, bounds };
      cells.set(key, cell);
      pending.push({
        name: moduleName + '/' + key,
        bounds,
        facadeOnly: true,
        build() { for (const job of jobs) job(); },
      });
    }
    const [x0, z0, x1, z1] = site.r._bb || [cx, cz, cx, cz];
    cell.bounds[0] = Math.min(cell.bounds[0], x0);
    cell.bounds[1] = Math.max(cell.bounds[1], x1);
    cell.bounds[2] = Math.min(cell.bounds[2], z0);
    cell.bounds[3] = Math.max(cell.bounds[3], z1);
    cell.jobs.push(() => build(site));
  });
}
