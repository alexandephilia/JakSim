// Clear daylight calibration. Irradiance acts on existing BRDFs: painted walls/roads retain
// their pigment; conductors and glazing still receive their own specular environment.
import { sampleDaylightPilot } from './daylight-pilot.js';

export function reviewDaylightLook(query) {
  const params = new URLSearchParams(query);
  return params.get('daylightLookOnly') === '1' || (params.get('daylightV2') === '1' && params.get('daylightPilot') !== '1');
}

export function sampleDaylightLook(out, hour, sinElevation, cloud, wet, cel) {
  sampleDaylightPilot(out, hour, sinElevation, Math.max(cloud, wet), cel);
  const w = out.weight;
  const mu = Math.max(0, Math.min(1, sinElevation));
  // Keep the first pilot's beam headroom, NOT its loss of reflected sky. Positive
  // diffuse irradiance in open shade is an integral of sky AND illuminated ground;
  // the zenith colour alone is not the chromaticity of either integral.
  out.direct = 1 - w * (0.36 - 0.19 * mu);
  out.env = 1 - .09 * w * mu;
  out.diffuse = 1 + w * (0.78 + 0.47 * mu);
  out.skyBlend = 0.56 * w;
  return out;
}
