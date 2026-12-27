// Review-only clear daylight calibration. The existing orrery owns all directions and
// shadows. Modulate the incident beam with incident elevation, not horizontal irradiance:
// dot(normal, sun) in the BRDF already supplies the cosine for every receiver.
function smooth(lo, hi, x) {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

export function sampleDaylightPilot(out, hour, sinElevation, cloud, cel) {
  // Feather at the shoulders. Rain/storm/illustration and civil twilight keep the old rig.
  const w = smooth(7.4, 8, hour) * (1 - smooth(15, 15.6, hour))
    * smooth(.10, .27, sinElevation) * (1 - smooth(.02, .38, cloud))
    * (1 - smooth(0, 1, cel));
  const high = smooth(.28, .77, sinElevation);
  out.weight = w;
  // Low, raking light hits street-facing walls at near-normal incidence. Leave headroom
  // here, while allowing a stronger beam at noon as the atmospheric path shortens.
  out.direct = 1 - w * (.34 - .18 * high);
  // Diffuse sky, not an unshadowed second directional. Keep shaded paint readable;
  // rein in the more isotropic PMREM at noon so horizontal planes retain form.
  out.diffuse = 1 + w * (.19 + .14 * high);
  out.skyBlend = w * (.37 + .13 * high);
  out.env = 1 - w * (.05 + .16 * high);
  return out;
}
