// Shader fragments for the reload-only surface A/B. Reuse the authoritative metres,
// classified ribbons, HDR-linear pigment, footprint, paint masks and wetness model.
// No random cover inference, new texture reads, geometry or shader program keys.
const CHUNKS = Object.freeze({
  locals: 'float miniBinder = 0.0, miniGrass = 0.0, miniWalk = 0.0;',
  baseTurf: `
          float worn = clamp(gMargin + 0.30 * treeShade, 0.0, 1.0);
          float luma = dot(sLawn, vec3(0.2126, 0.7152, 0.0722));
          sLawn = mix(sLawn, vec3(luma), (0.12 + 0.12 * worn) * (1.0 - uCel));
          sLawn *= mix(1.0, 0.88 + 0.11 * clump, (1.0 - uCel));`,
  baseBinder: 'sAsph *= mix(1.0, 0.94, 1.0 - uCel);',
  baseCoverage: `float dryLand = smoothstep(-0.05, 0.0, vWPos.y) * (1.0 - smoothstep(0.03, 0.35, demCarve));
        miniGrass = wGrass * dryLand * (1.0 - uCel);
        miniBinder = wAsph * dryLand * (1.0 - miniGrass) * (1.0 - uCel);`,
  parkTurf: `
      miniGrass = (1.0 - soil) * (1.0 - uCel);
      float miniLuma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, vec3(miniLuma), (0.12 + 0.12 * soil) * miniGrass);
      c *= mix(1.0, 0.88 + 0.11 * clump, miniGrass);`,
  roadBinder: `
        // Finish bits are authoritative; native class 2 is service/living street,
        // 5/6 collector/arterial. Classless junction disks get the neutral binder.
        if (uNativeAsphalt > 0.5 && finish < 0.5 && isBus < 0.5) {
          float mainRoad = smoothstep(3.5, 5.5, cls);
          float sideRoad = (1.0 - smoothstep(2.0, 3.5, cls)) * step(1.5, cls);
          miniBinder = 1.0 - uCel;
          float binderRatio = 0.94 - 0.055 * mainRoad + sideRoad * (_rdBroad - 0.5) * 0.13;
          c *= mix(1.0, mix(binderRatio, 0.99, uNight), miniBinder);
          rv += miniBinder * (0.047 * sideRoad - 0.055 * mainRoad * wheelWear);
          bk *= mix(1.0, 1.0 - 0.17 * mainRoad * wheelWear, miniBinder);
        }`,
  paint: 'miniBinder *= 1.0 - clamp(mk, 0.0, 1.0) * mkCov;',
  gutter: `
          // Gutter host only. Never invent a kerb at a muted driveway/junction.
          float jointM = (0.5 - kSym) * 1.30;
          float curbJoint = (1.0 - smoothstep(0.008, 0.018 + kFw * 1.30, jointM)) * kFade;
          c *= 1.0 - miniBinder * (kGut * (0.03 + 0.05 * _rdN) * detP + 0.09 * kEdge * curbJoint);
          roadBasin += miniBinder * kGut * 0.065;
          miniBinder *= 1.0 - kEdge;`,
  sidewalk: `
      // Normal longitudinal foot ribbons only (not authored flat parcel quads,
      // disks, or Cideng's surveyed finish). Keep paint/tactile bands intact.
      if (vRoad.z == 4.0 && vRoad2.x > 0.0 && vRoad2.y == 0.0 && vRoad.x > 1.0) {
        miniWalk = 1.0 - uCel;
        float edgeM = min(acSw, vRoad.x - acSw);
        float jointWear = (1.0 - smoothstep(0.0, 0.042 + swFw * 0.5, jt / 0.9)) * swDet;
        float lip = 1.0 - smoothstep(0.04, 0.30, edgeM);
        c *= 1.0 - miniWalk * (0.04 * jointWear + 0.055 * lip);
      }`,
  roughness: `
      // Damp binder is not standing water. Reuse the *same* water sheet mask
      // as the ripple/sky reflection; damp grass keeps a wide, diffuse lobe.
      float miniFloor = mix(0.57, _pudR, _puddleSheet) * miniBinder
                      + mix(0.74, 0.69, wet) * miniGrass + mix(0.58, 0.19, _puddleSheet) * miniWalk;
      roughnessFactor = max(roughnessFactor, miniFloor);`,
  // Attenuate the pre-existing approximate glare outside water-holding patches.
  // Ordinary Three BRDF and solar/night lighting remain intact.
  glint: '_glintAmt *= 1.0 - clamp(miniBinder + miniGrass + miniWalk, 0.0, 1.0) * (1.0 - _puddleSheet) * 0.86;',
  reflectedLamp: '_nwK *= 1.0 - clamp(miniBinder + miniGrass + miniWalk, 0.0, 1.0) * (1.0 - _puddleSheet) * 0.86;',
});

export function groundPilotChunk(enabled, key, kind) {
  if (!enabled || (kind != null && (kind < 0 || kind > 3))) return '';
  return CHUNKS[key];
}
