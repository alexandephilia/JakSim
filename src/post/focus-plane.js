// Prefilter and composite must agree on both sign and radius at depth edges.
export const focusPlaneGLSL = /* glsl */`
  float scrimAt(vec2 uv) {
    float s = smoothstep(1.0 - uTopH * 1.65, 1.0, uv.y);
    return s * s * (3.0 - 2.0 * s);
  }
  float airKeepAt(vec3 wp) {
    float k = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 a = uAirKeep[i];
      if (a.w <= 0.5) break;
      k = max(k, 1.0 - smoothstep(a.w * 0.78, a.w * 1.18, length(wp - a.xyz)));
    }
    return k;
  }
  float focusCoc(vec3 wp, float strength) {
    float span = max(uFocusSpan, 32.0);
    float sd = dot(wp - uFocusPos, uFocusNorm);
    float band = max(uBand * span, 6.5);
    /* Refined asymmetric macro-lens falloff: creamy foreground bokeh without aggressively swallowing the hero street! */
    float ramp = sd < 0.0 ? max(0.50 * span, 26.0) : max(0.62 * span, 32.0);
    float blur = smoothstep(band, band + ramp, abs(sd));
    return sign(sd) * blur * strength;
  }
`;
