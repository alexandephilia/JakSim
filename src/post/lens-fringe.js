// Ordinary lateral lens dispersion, not the existing event-specific chromatic distortion.
export function useLateralLensFringe(cfg, gpu, mobile) {
  return !mobile && !cfg.fastMobile && !cfg.mobileShader && !gpu.isIOS
    && !gpu.isSoftware && cfg.bokehMode === 'full' && gpu.tier >= 2;
}

export const lateralLensFringeGLSL = /* glsl */ `
  vec3 applyLateralLensFringe(sampler2D image, vec3 base, vec2 uv, vec2 screenUv, vec2 texel, float strength) {
    // Screen-space radial field: zero in the center, without time/noise dependent phase.
    vec2 radial = 2.0 * screenUv - 1.0;
    float edge = smoothstep(0.70, 1.22, length(radial));
    if (edge <= 0.0 || strength <= 0.0) return base;

    // Fade before either sample leaves the real scene; no mirrored or clamped streak on the border.
    vec2 roomPx = min(uv, 1.0 - uv) / texel;
    float weight = edge * clamp(strength, 0.0, 1.0) * smoothstep(1.0, 3.0, min(roomPx.x, roomPx.y));
    if (weight <= 0.001) return base;

    // Normalize in render-pixel space, even on portrait/ultrawide displays.
    // Max R-to-B separation: 0.61 render pixel before the restrained channel blend.
    vec2 axis = normalize(radial / texel) * texel * weight;
    float red = texture2D(image, uv + 0.26 * axis).r;
    float blue = texture2D(image, uv - 0.35 * axis).b;
    if (!(red >= 0.0) || !(blue >= 0.0)) return base;
    return vec3(mix(base.r, min(red, 48.0), 0.155), base.g, mix(base.b, min(blue, 48.0), 0.155));
  }
`;
