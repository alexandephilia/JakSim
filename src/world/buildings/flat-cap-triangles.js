import { ShapeUtils, Vector2 } from 'three';

// Emit a +Y/-Y facing triangulation in world XZ. Keep the small-footprint
// fan allocation-free, but only when the diagonal fan lies inside the ring.
export function emitFlatCapTriangles(rings, down, emit) {
  const outer = rings[0];
  if (!outer || outer.length < 3) return;
  const crossY = (a, b, c) => (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
  const face = (a, b, c) => {
    const y = crossY(a, b, c);
    if (y === 0) return;
    if ((y < 0) !== down) emit(a, c, b);
    else emit(a, b, c);
  };
  if (rings.length === 1 && outer.length <= 5) {
    const a = outer[0], sign = Math.sign(crossY(a, outer[1], outer[2]));
    let fan = sign !== 0;
    for (let i = 2; fan && i < outer.length - 1; i++) {
      fan = Math.sign(crossY(a, outer[i], outer[i + 1])) === sign;
    }
    if (fan) {
      for (let i = 1; i < outer.length - 1; i++) face(a, outer[i], outer[i + 1]);
      return;
    }
  }
  // ShapeUtils strips duplicate closing points before computing hole offsets.
  // Build one matching index space without changing the caller's rings.
  const points = [];
  const contours = rings.map(ring => {
    const n = ring.length, end = n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1] ? n - 1 : n;
    const contour = [];
    for (let i = 0; i < end; i++) {
      points.push(ring[i]);
      contour.push(new Vector2(ring[i][0], ring[i][1]));
    }
    return contour;
  });
  for (const [a, b, c] of ShapeUtils.triangulateShape(contours[0], contours.slice(1))) face(points[a], points[b], points[c]);
}
