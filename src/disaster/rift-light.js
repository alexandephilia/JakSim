// The live ring is one bounded area emitter, shared by opaque materials and the
// existing participating medium. Two visual slots, no scene lights or shadow maps.
export function riftLightUniforms(ctx) {
  return ctx.riftLightUniforms ??= {
    uRiftLitCount: { value: 0 },
    uRiftLight: { value: new Float32Array(16) },
    uRiftWorldOutages: { value: new Float32Array(16) },
    uRiftNight: { value: 0 }
  };
}

export function syncRiftLight(ctx, rifts, tuning) {
  const uniforms = riftLightUniforms(ctx), dst = uniforms.uRiftLight.value;
  const night = Math.min(1, Math.max(0, ctx.U?.uNight?.value ?? 0));
  uniforms.uRiftNight.value = night;
  // Optics updates this array in place during the same submitted frame.
  // Bind it instead of copying a possibly stale blackout snapshot.
  const outages = ctx.GRADE?.uniforms?.uOutages?.value;
  if (outages) uniforms.uRiftWorldOutages.value = outages;
  let n = 0;
  if (tuning.dbgEmissive > .5 && tuning.nightLightMul > 0 && tuning.ringGlowMul > 0) {
    for (const r of rifts) {
      if (n === 2) break;
      if (!(r.Rx > .25 && r.Ry > .25 && r.strength > .01)) continue;
      const fade = Math.pow(1 - Math.min(1, Math.max(0, r.collapsePinch || 0)), 1.55);
      const gain = Math.min(30, (23 - 6 * night) * tuning.nightLightMul * Math.min(1.5,tuning.ringGlowMul) * Math.min(1.35,r.strength) * fade);
      if (gain <= .001) continue;
      const j = n++ * 8, rz = r.Rz > .25 ? r.Rz : r.Rx;
      dst[j] = r.x; dst[j+1] = r.groundY; dst[j+2] = r.z; dst[j+3] = r.Rx;
      dst[j+4] = rz; dst[j+5] = Math.max(.35,r.Ry*.46);
      dst[j+6] = Math.min(240,Math.max(r.Rx,rz)*3.35); dst[j+7] = gain;
    }
  }
  dst.fill(0, n*8); uniforms.uRiftLitCount.value = n;
}

export const RIFT_LIGHT_GLSL = /* glsl */`
  uniform int uRiftLitCount;
  uniform vec4 uRiftLight[4]; // center.xyz / rx, then rz / emitter height / reach from rim / power
  const vec3 riftSpectrum = vec3(1.0, .036, .025);
  // Nearest emitting arc of the ellipse: soft finite local fill, never a global tint.
  // xyz = world-space vector to emitting arc, w = attenuated radiance.
  vec4 sampleRiftArc(vec3 p, vec4 a, vec4 b) {
    vec3 rel = p-a.xyz;
    float bound = max(a.w,b.x) + b.z + b.y;
    if (b.w <= .001 || dot(rel,rel) >= bound*bound) return vec4(0.);
    vec2 radii = max(vec2(.25),vec2(a.w,b.x));
    vec2 radial = rel.xz / radii;
    vec2 arc = radial * inversesqrt(max(1e-5,dot(radial,radial))) * radii * .92;
    vec3 delta = vec3(arc.x-rel.x, b.y-rel.y, arc.y-rel.z);
    float q = dot(delta,delta) / max(1e-4,b.z*b.z);
    float edge = max(0.,1.-q);
    return vec4(delta, b.w*edge*edge/(1.+6.5*q));
  }
`;

// Called after the stock material has prepared its BRDF, including normal,
// vertex albedo, metalness and roughness. Basic/depth materials have no hook.
export function installRiftReceiver(ctx, sh, worldPos) {
  const anchor = '#include <lights_fragment_end>';
  if (!sh.fragmentShader.includes(anchor) || sh.fragmentShader.includes('vec4 sampleRiftArc(')) return;
  Object.assign(sh.uniforms, riftLightUniforms(ctx));
  sh.fragmentShader = RIFT_LIGHT_GLSL + /* glsl */`
    uniform vec4 uRiftWorldOutages[4];
    uniform float uRiftNight;
    float riftCompensateOutage(vec3 p) {
      if (uRiftNight <= .05 || uRiftWorldOutages[0].w <= 0.) return 1.;
      float outage = 0.;
      for (int j=0;j<4;++j) {
        vec4 z = uRiftWorldOutages[j];
        if (z.w <= 0.) break;
        outage = max(outage,z.w*(1.-smoothstep(.7,1.,length(p.xz-z.xy)/max(1.,z.z))));
      }
      // GRADE dims all opaque radiance in a blackout. Cancel that attenuation
      // for this local emitter ONLY, not the damaged street/window lighting.
      return 1./(1.-.72*outage*uRiftNight);
    }
  ` + sh.fragmentShader.replace(anchor, anchor + `
    #if defined(RE_Direct) && !defined(DISASTER_GHOST)
    for (int rl=0; rl<2; ++rl) {
      if (rl >= uRiftLitCount) break;
      vec4 arc = sampleRiftArc(${worldPos}, uRiftLight[2*rl], uRiftLight[2*rl+1]);
      if (arc.w <= .001) continue;
      IncidentLight ringLight;
      ringLight.direction = mat3(viewMatrix) * (arc.xyz * inversesqrt(max(.0001,dot(arc.xyz,arc.xyz))));
      ringLight.color = riftSpectrum*arc.w*riftCompensateOutage(${worldPos});
      ringLight.visible = true;
      RE_Direct(ringLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
    #endif`);
}
