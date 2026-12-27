// Local B treatment for the evidence-backed Kebon Kacang IX pilot. Coordinates
// are metres. No new materials, geometry, weather, texture reads or noise taps.
// Surface wear is simulated shading on an existing asphalt host, not a survey
// of individual cracks, trenches or drains. Existing authored finishes win.
export function streetGroundPilot(enabled, bounds) {
  if (!enabled) return {};
  const [x0,z0,x1,z1] = bounds.map(v => v.toFixed(1));
  const scope = `
    float streetEdgeM = min(min(vWPos.x - (${x0}), ${x1} - vWPos.x),
                          min(vWPos.z - ${z0}, ${z1} - vWPos.z));
    float streetGeo = smoothstep(0.0, 6.0, streetEdgeM) * (1.0 - uCel);`;
  return {
    repairLocals: 'float streetTar = 0.0;',
    roadLocals: `${scope}
      float streetB = streetGeo * step(0.5, uNativeAsphalt) * (1.0 - step(0.5, max(finish, max(isBus, isFoot)))) *
                     step(1.5, cls) * (1.0 - step(3.5, cls)) *
                     smoothstep(-0.50, -0.12, vWPos.y) * (1.0 - smoothstep(0.8, 1.6, vWPos.y));`,
    cracks: `
        // Keep small sealed hairlines, not the generic alligator-crack net.
        crack *= 1.0 - 0.74 * streetB;`,
    covers: `
          // This periodic maintenance-cover pattern is unverified on site.
          mhDisc *= 1.0 - streetB;
          mhRing *= 1.0 - streetB;`,
    repairs: `
          if (streetB > 0.0) {
            // Existing repair seed ensures stable patches. Shift/break up the
            // old regular 8 m grid *inside* each section. All lengths in metres.
            float gang = 1.0 - smoothstep(2.0, 2.9, cls);
            float patchS = al - (section * 8.0 + mix(3.0, 5.0, repair));
            float halfS = mix(0.78, 1.78, repair) - 0.24 * gang;
            float patchT = _lanePos + (_rdN - 0.5) * 0.44 - (repair - 0.5) * lw * 0.40;
            float halfT = min(lw * mix(0.24, 0.19, gang), 1.18);
            // Rounded shoulders and a broken seam, not repeated boxes.
            float e2 = dot(vec2(patchS / halfS, patchT / halfT), vec2(patchS / halfS, patchT / halfT));
            float edgeAA = 0.17 + min(fwR, 0.55) * 0.78;
            float edgeQuality = 1.0 - smoothstep(0.32, 0.95, fwR);
            float patchGate = smoothstep(0.68, 0.91, repair) * smoothstep(2.2, 6.6, min(al, Lr - al));
            float sealedBody = (1.0 - smoothstep(0.72, 1.0 + edgeAA, e2)) * patchGate * edgeQuality;
            float sealedEdge = (1.0 - smoothstep(0.04, edgeAA + 0.13, abs(e2 - 1.0))) *
                              patchGate * edgeQuality * (0.50 + 0.50 * aggregate);
            patchA = mix(patchA, sealedBody, streetB);
            seam = mix(seam, (e2 - 1.0) * min(halfS, halfT), streetB);
            streetTar = sealedEdge;
          }`,
    tar: `
          tarSeam = mix(tarSeam, streetTar, streetB);`,
    shoulder: `
        if (streetB > 0.0) {
          float curbD = min(ac, wR - ac);
          float muteSide = ac < wR * 0.5 ? muteNeg : mutePos;
          float gang = 1.0 - smoothstep(2.0, 2.9, cls);
          float edgeDist = mix(0.36, 0.22, gang);
          float distFade = 1.0 - smoothstep(0.09, edgeDist + min(acFw, 0.19), curbD);
          float edgeUse = distFade * (1.0 - muteSide) * smoothstep(1.0, 4.0, min(al, Lr - al));
          float grit = edgeUse * (0.42 + 0.58 * _rdN) * (0.60 + 0.40 * aggregate) * detW;
          // Traces of curb dust and runoff stay on the asphalt shoulder.
          // Wetness still comes from the production wet/puddle mask.
          c = mix(c, c * vec3(1.15, 1.11, 1.05), grit * streetB);
          rv += grit * streetB * 0.072;
          roadBasin += grit * streetB * 0.045;
          // Smoother wheel contact without painting over lane markings.
          c *= 1.0 - streetB * wheelWear * detW * mix(0.060, 0.026, gang);
          rv -= streetB * wheelWear * detW * mix(0.038, 0.018, gang);
        }`,
    terrain: `${scope}
        // Dossier: NO lawns in the surveyed core. Only existing mapped-green
        // margins and real soil mixtures outside it; no weight/cover changes.
        if (streetGeo > 0.0 && sGreenW < -0.2 && wSoil > 0.05 && wGrass > 0.05 && demCarve < 0.03) {
          float side = smoothstep(0.62, 1.1, dRoad) * (1.0 - smoothstep(1.8, 3.4, dRoad));
          float rim = smoothstep(-2.4, -0.2, sGreenW) * side;
          float wear = rim * clamp(wSoil * 1.4, 0.0, 1.0) * (0.42 + 0.58 * _tuft);
          sLawn = mix(sLawn, sSoil, 0.28 * streetGeo * wear);
        }`,
  };
}
