// Split only expensive, geographically dispersed instance layers at mount.
// No frame-loop sorting or edits to simulation ownership / canonical lot order.
export function* lotBatches(list, geometry, depth = 0, facade = false) {
  const triangles = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  // Only very dense wall batches justify extra nodes. At depth six the
  // 1.6km parent is typically down to 200m blocks. Keep sparse layers whole.
  const budget = depth < 3 ? 48000 : 96000;
  if (depth >= (facade ? 6 : 3) || list.length < 16 || list.length * triangles <= budget) {
    yield list;
    return;
  }
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const {cx, cz} of list) {
    x0 = Math.min(x0, cx); x1 = Math.max(x1, cx);
    z0 = Math.min(z0, cz); z1 = Math.max(z1, cz);
  }
  if (Math.max(x1-x0, z1-z0) < 240) {
    yield list;
    return;
  }
  const axis = x1-x0 >= z1-z0 ? 'cx' : 'cz';
  const mid = axis === 'cx' ? (x0+x1)/2 : (z0+z1)/2;
  const lo = [], hi = [];
  for (const lot of list) (lot[axis] < mid ? lo : hi).push(lot);
  yield* lotBatches(lo, geometry, depth+1, facade);
  yield* lotBatches(hi, geometry, depth+1, facade);
}
