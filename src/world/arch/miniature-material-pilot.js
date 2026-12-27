import { FACADE_GRAMMAR_PILOT } from './facade-grammar-pilot.js';

// Enabled by default for unified photorealistic miniature materials; opt out via ?materialPilot=0.
export function isMiniatureMaterialPilot(search = '') {
  return new URLSearchParams(search).get('materialPilot') !== '0';
}

export const MINIATURE_MATERIAL_PILOT = isMiniatureMaterialPilot(
  typeof window === 'undefined' ? '' : window.location.search,
);

// Three's standard BRDF already gives metalness=0 a dielectric F0 of 0.04.
// Match the average finish across LOD while smoothing out subpixel glints.
export const MINIATURE_BUILDING_GLSL = (MINIATURE_MATERIAL_PILOT || FACADE_GRAMMAR_PILOT) ? `
#define JAKSIM_MINIATURE_MATERIAL_PILOT
const float miniBareConductor = 0.94;

float miniPilotPaneRoughness(float wet, float footprint) {
  float farK = 1.0 - smoothstep(0.35, 1.55, footprint);
  return mix(mix(0.135, 0.10, wet), 0.27, farK);
}

float miniPilotShellRoughness(float surface, float zinc, bool marble, float overrideR, float grain, float wet, float footprint) {
  float farK = 1.0 - smoothstep(0.35, 1.55, footprint);
  float baseR = mix(0.74, 0.92, grain);
  float wetR = 0.56;
  if (surface > 0.5) {
    baseR = zinc > 0.5 ? mix(0.40, 0.61, grain) : mix(0.76, 0.91, grain);
    wetR = zinc > 0.5 ? 0.33 : 0.46;
  } else if (marble) {
    baseR = mix(0.30, 0.46, grain);
    wetR = 0.29;
  } else if (overrideR >= 0.0) {
    baseR = clamp(overrideR + (grain - 0.5) * 0.08, 0.34, 0.94);
    wetR = 0.36;
  }
  return mix(baseR, min(baseR, wetR), wet * 0.65) + farK * 0.04 * (1.0 - baseR);
}

// Supplemental low-energy sky cue, shared by all four building paths. It is
// separate from metalness and intentionally not additional solar/HDR glints.
vec3 miniPilotPaneSky(float pane, vec3 n, vec3 v, vec3 sky, float visibility, float night) {
  float invNV = 1.0 - clamp(dot(n, v), 0.0, 1.0);
  float a2 = invNV * invNV;
  float fresnel = 0.04 + 0.96 * a2 * a2 * invNV;
  return max(sky, vec3(0.0)) * (0.18 * fresnel * pane * visibility * (1.0 - 0.82 * night));
}
` : '';
