// Citywide surface treatment used only by facadeGrammar. Composes on existing
// surface channels, metres, mark masks, and weather. Does not classify/spawn
// cover. No new textures, noise evaluations, uniforms, passes or shader keys.
export function facadeGroundPilot(enabled, keepStreet, bounds) {
  if (!enabled) return {};
  const [x0,z0,x1,z1] = bounds.map(v => v.toFixed(1));
  const preserveKebon = keepStreet ? `
      // Preserve opt-in Kebon Kacang IX's A/B with its old response.
      float fgIxDistance = max(max((${x0}) - vWPos.x, vWPos.x - (${x1})), max((${z0}) - vWPos.z, vWPos.z - (${z1})));
      fgStyle *= smoothstep(0.0, 5.0, fgIxDistance);` : '';
  return {
    locals: `
      float fgStyle = 1.0 - uCel;
      float fgSurface = 0.0, fgDryR = 0.82, fgWetR = 0.62, fgBinder = 0.0;${preserveKebon}`,
    baseMaterial: `
        // Shape pigment only where existing softscape and hardscape converge.
        // The signed distance texture already owns the limits of mapped green.
        float fgGreen = (1.0 - smoothstep(-0.25, 0.75, sGreenW)) * (1.0 - smoothstep(0.02,0.18,demCarve));
        if (fgStyle > 0.0 && fgGreen > 0.0 && wGrass > 0.005) {
          float crown = smoothstep(0.41, 0.74, gaoRaw);
          float grassMat = fgStyle * fgGreen;
          float yLawn = dot(sLawn, vec3(0.2126, 0.7152, 0.0722));
          // Warm mineral influence under canopy, cool leaf tips in open light.
          vec3 turf = mix(vec3(yLawn) * vec3(0.93, 0.99, 0.70), sLawn, 0.56 + 0.25 * crown);
          sLawn = mix(sLawn, turf * (0.91 + 0.13 * _tuft), grassMat);
          if (wSoil > 0.05) {
            float margin = smoothstep(-2.1, 0.2, sGreenW) * (1.0 - smoothstep(0.4, 2.0, dRoad));
            float contact = margin * min(0.82, wSoil * 1.8) * grassMat;
            sLawn = mix(sLawn, sSoil, contact * (0.42 + 0.22 * _tuft));
            sHard *= mix(vec3(1.0), vec3(0.81, 0.74, 0.65), contact * wHard * detL);
          }
        }`,
    baseRoughness: `
        fgSurface = fgStyle * fgGreen * wGrass;
        fgDryR = 0.87 + 0.07 * _tuft;
        fgWetR = 0.77 + 0.04 * wSoil;`,
    turf: `
      if (fgStyle > 0.0 && mapped > 0.01) {
        float style = fgStyle * mapped;
        float parkY = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float openGrass = (1.0 - underT) * (1.0 - soil);
        vec3 parkTurf = mix(vec3(parkY) * vec3(0.93, 0.99, 0.70), c, 0.53 + 0.26 * openGrass);
        c = mix(c, parkTurf * (0.91 + 0.13 * tuft), style);
        // Work only on the current exposed-soil micro-mask, not the park footprint.
        soil *= 1.0 + style * rimG * (0.38 + 0.16 * tuft);
        fgSurface = style;
        fgDryR = 0.88 + 0.05 * tuft;
        fgWetR = 0.77 + 0.03 * soil;
      }`,
    asphaltType: `
      // Ordinary native ribbons only. Explicit finish bits, busways, paths,
      // junction covers/disk and legacy authored pavement are untouched.
      float fgRoad = fgStyle * step(0.5, uNativeAsphalt) * step(0.1, Lr) *
          step(1.5, cls) * (1.0 - step(0.5, max(finish, max(isBus, isFoot))));
      float fgMain = smoothstep(4.0, 5.7, cls);
      float fgSide = 1.0 - smoothstep(2.0, 4.1, cls);`,
    asphaltCracks: `
        // Same noise taps; tighter, quieter crack fragments on main roads.
        crack *= 1.0 - fgRoad * (0.22 + 0.42 * fgMain); `,
    asphalt: `
        if (fgRoad > 0.0) {
          float host = fgRoad * smoothstep(0.7, 5.2, min(al, Lr - al));
          float sideM = min(ac, wR - ac);
          float liveSide = 1.0 - (ac < wR * 0.5 ? muteNeg : mutePos);
          float edgeM = mix(0.68, 0.35, fgSide);
          float dust = liveSide * (1.0 - smoothstep(0.10, edgeM + min(acFw, 0.16), sideM)) *
                       (0.46 + 0.54 * _rdN) * detW;
          float roadPolish = wheelWear * (0.35 + 0.65 * fgMain);
          float variation = mix(_rdBroad, _rdN, 0.66) - 0.5;
          // Dense charcoal on main-road wheel contacts, weathered aggregate
          // and warm mineral dust on quieter roads. Paint is applied later.
          float contact = host * roadPolish;
          c *= 1.0 - contact * 0.22 + fgSide * host * variation * 0.27;
          c *= mix(vec3(1.0), mix(vec3(1.06, 1.04, 1.00), vec3(1.32, 1.25, 1.14), fgSide),
                   dust * host);
          bk *= 1.0 - 0.24 * host * fgMain * wheelWear;
          fgSurface = host;
          fgBinder = host;
          fgDryR = mix(0.78, 0.88, fgSide) - 0.070 * roadPolish + 0.07 * dust;
          fgWetR = mix(0.53, 0.67, fgSide) + 0.04 * dust;
        }`,
    roadPaint: `
        float fgNoPaint = 1.0 - clamp(mk, 0.0, 1.0) * mkCov;
        fgSurface *= fgNoPaint;
        fgBinder *= fgNoPaint;`,
    kerb: 'fgSurface *= 1.0 - kEdge; fgBinder *= 1.0 - kEdge;',
    concrete: `
      // Legitimate sidewalk ribbons only; no district-wide fake curb/paving.
      if (fgStyle > 0.0 && vRoad.z == 4.0 && vRoad2.x > 0.0 && vRoad2.y == 0.0 && vRoad.x > 1.0) {
        float edgeM = min(acSw, vRoad.x - acSw);
        float apronLip = 1.0 - smoothstep(0.06, 0.38 + min(swFw, 0.18), edgeM);
        float jointCover = (1.0 - smoothstep(0.00, 0.04 + swFw * 0.30, jt / 0.90)) * swDet;
        float mineral = (0.44 + 0.56 * tid) * swDet;
        c = mix(c, c * vec3(0.80, 0.74, 0.65), fgStyle * mineral * max(apronLip * 0.66, jointCover * 0.54));
        fgSurface = fgStyle * (0.53 + 0.47 * mineral);
        fgDryR = 0.78 + 0.09 * mineral;
        fgWetR = 0.62 + 0.07 * apronLip;
      }`,
    sidewalkPaint: 'fgSurface *= 1.0 - guideBand;',
    finishBRDF: `
      // A damp substrate stays diffuse; reuse the current puddle mask, never
      // move it or change indirect/ambient occlusion.
      float fgPoreR = clamp(mix(fgDryR, fgWetR, wet) + rv * 0.27 * (1.0 - wet), 0.52, 0.99);
      roughnessFactor = mix(roughnessFactor, fgPoreR, fgSurface * (1.0 - _puddleSheet));`,
    sunGlint: '_glintAmt *= 1.0 - fgBinder * (1.0 - _puddleSheet) * 0.78;',
    lampGlint: '_nwK *= 1.0 - fgBinder * (1.0 - _puddleSheet) * 0.78;',
  };
}
