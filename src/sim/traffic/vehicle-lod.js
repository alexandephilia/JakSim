// One draw per vehicle type. In ortho every member of that draw has the
// same projected scale. Retain the earlier close-up cutoffs in perspective,
// where a single group can also contain vehicles very close to the eye.
export function updateVehicleGeometry(mesh, bike, zoom, ppm, perspective, mobileLite) {
  const { geoHi, geoLo, geoFar } = mesh.userData;
  if (!geoLo) return;
  const current = mesh.geometry;
  if (current !== geoLo && current !== geoFar && current !== geoHi) return;
  const hiZoom = bike ? (mobileLite ? 2.1 : 1.45) : (mobileLite ? 3.4 : 2.6);
  const far = perspective ? zoom < 1.25
    : zoom < 2 && ppm < (current === geoFar ? 1.95 : 1.75);
  // A 1.8m bike at 2px/m is under four pixels long. Keep its rider,
  // passenger/cargo and lights via the model-specific intermediate mesh.
  const detailed = zoom >= hiZoom && (!bike || perspective || zoom >= 2.6 ||
    ppm >= (current === geoHi ? 2.1 : 2.35));
  const next = geoFar && far ? geoFar : detailed ? geoHi : geoLo;
  if (current !== next) mesh.geometry = next;
}
