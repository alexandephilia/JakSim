import { MINIATURE_MATERIAL_PILOT } from './miniature-material-pilot.js';

export { MINIATURE_MATERIAL_PILOT as MATERIAL_METRIC_PILOT };

// Metre coordinates for opaque pilot surfaces. These set the sampling frame,
// not the material repeat. Keep authored/atlas texel periods in their owners.

export const MATERIAL_METRIC_GLSL = MINIATURE_MATERIAL_PILOT ? /* glsl */`
vec3 mmSurfaceNormal(vec3 dx, vec3 dy, vec3 fallbackNormal) {
  vec3 g = cross(dx, dy);
  float g2 = dot(g, g);
  if (g2 < 1e-20) return fallbackNormal;
  g *= inversesqrt(g2);
  return dot(g, fallbackNormal) < 0.0 ? -g : g;
}
vec2 mmWallMeters(vec3 worldPos, vec3 faceNormal) {
  vec2 side = vec2(-faceNormal.z, faceNormal.x);
  float side2 = dot(side, side);
  if (side2 < 1e-8) return worldPos.xy;
  return vec2(dot(worldPos.xz, side * inversesqrt(side2)), worldPos.y);
}
vec2 mmRoofMeters(vec3 worldPos, vec3 faceNormal) {
  vec3 up = faceNormal.y < 0.0 ? -faceNormal : faceNormal;
  float sl = length(up.xz);
  if (sl < 1e-4) return worldPos.xz;
  vec2 dir = up.xz / sl;
  vec3 eave = vec3(-dir.y, 0.0, dir.x);
  vec3 downslope = vec3(dir.x * up.y, -sl, dir.y * up.y);
  return vec2(dot(worldPos, eave), dot(worldPos, downslope));
}
` : '';

// CPU contract used by the metric fixture. Input normal is unit length,
// as in the fragment shader. Offsets are world-anchored; deltas are metres.
export function materialWallMeters([x, y, z], [nx, , nz]) {
  const sl = Math.hypot(nx, nz);
  return sl < 1e-4 ? [x, y] : [(-nz * x + nx * z) / sl, y];
}

export function materialRoofMeters([x, y, z], [nx, ny, nz]) {
  if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const sl = Math.hypot(nx, nz);
  if (sl < 1e-4) return [x, z];
  const dx = nx / sl, dz = nz / sl;
  return [-dz * x + dx * z, (dx * x + dz * z) * ny - sl * y];
}

export function materialHasGroundContact(minHeight) {
  return Number.isFinite(minHeight) && Math.abs(minHeight) < 0.001;
}
