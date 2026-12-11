/* Solar heat mirage: the sun itself reads as hot.
   Two coupled channels driven by one pure weather function so every sun (Ortho orrery orb,
   Perspective skybox orb, GRADE screen pass) agrees on how hot the sky is:
     glow  -> white-hot core overdrive + warm thermal aura around the disc
     warp  -> screen-space refraction shimmer of the limb and the sky/clouds right around it
   Warp is strongest near the horizon, where sunlight crosses the longest column of turbulent hot air. */

const smooth = (x, e0, e1) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const SOLAR_HEAT_WARP_MAX = 1.25;

export function computeSolarHeat({ day = 0, night = 1, rain = 0, stormDark = 0, midday = 0, sinE = -1 } = {}, out = {}) {
  const clear = Math.max(0, 1 - Math.min(1, rain * 1.15)) * (1 - Math.min(1, stormDark) * 0.85);
  const base = Math.min(1, Math.max(0, day)) * (1 - Math.min(1, Math.max(0, night))) * clear;
  const noonK = Math.min(1, Math.max(0, midday));
  const lowK = (1 - smooth(sinE, 0.04, 0.42)) * smooth(sinE, -0.06, 0.02);
  out.glow = base * (0.55 + 0.45 * noonK);
  out.warp = Math.min(SOLAR_HEAT_WARP_MAX, base * (0.60 + 0.25 * noonK + 0.55 * lowK));
  return out;
}

/* uSunHeat = (screen uv x, screen uv y, sun radius in uv-height units, warp strength).
   Offset returned in uv; exactly zero outside the plume so the rest of the frame is untouched. */
export const SOLAR_HEAT_GLSL = `
    float _shH(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float _shN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(_shH(i), _shH(i + vec2(1.0, 0.0)), f.x), mix(_shH(i + vec2(0.0, 1.0)), _shH(i + vec2(1.0, 1.0)), f.x), f.y); }
    vec2 sunHeatOffset(vec2 uv, vec4 sh, float asp, float t){
      if (sh.w < 0.004 || sh.z < 1e-4) return vec2(0.0);
      vec2 d = (uv - sh.xy) * vec2(asp, 1.0) / sh.z;
      float r = length(d);
      if (r > 7.0) return vec2(0.0);
      float m = exp(-max(r - 0.92, 0.0) * 0.80) * (0.45 + 0.55 * smoothstep(0.30, 0.95, r));
      m *= 1.0 + 0.40 * smoothstep(-0.4, 2.6, d.y);
      /* anisotropic: thin horizontal mirage layers rising through the plume, not isotropic blobs */
      vec2 q = d * vec2(2.0, 5.8) + vec2(0.0, -t * 2.4);
      float n1 = _shN(q) + 0.5 * _shN(q * 2.13 + vec2(7.1, -t * 1.7));
      float n2 = _shN(q + vec2(13.7, 4.2)) + 0.5 * _shN(q * 2.07 + vec2(-3.3, -t * 1.9));
      vec2 o = (vec2(n1, n2) / 1.5 - 0.5) * 2.0 * vec2(1.0, 0.55);
      return o * m * sh.w * 0.15 * sh.z * vec2(1.0 / asp, 1.0);
    }
    vec3 sunHeatGlow(vec2 uv, vec4 sh, float asp, float g, float warm){
      if (g < 0.004 || sh.z < 1e-4) return vec3(0.0);
      float r = length((uv - sh.xy) * vec2(asp, 1.0) / sh.z);
      float a = (exp(-max(r - 1.0, 0.0) * 1.15) * 0.50 + exp(-r * 0.42) * 0.10) * smoothstep(0.80, 1.06, r);
      return mix(vec3(1.0, 0.80, 0.46), vec3(1.0, 0.54, 0.20), warm) * a * g;
    }
`;

/* Shared white-hot photosphere term for both sun core shaders (expects uTime, uHeatK, ndv, gran, p). */
export const SOLAR_CORE_HEAT_GLSL = `
        float _boil = vn3(p * 1.6 + vec3(0.0, -uTime * 0.9, uTime * 0.35)) * 0.6 + vn3(p * 3.7 - vec3(uTime * 0.8)) * 0.4;
        float _hotC = smoothstep(0.20, 1.0, ndv);
        float _heatLift = uHeatK * (1.9 * _hotC + 0.6 * _boil);
        vec3 _whiteHot = vec3(1.0, 0.985, 0.95);
`;
