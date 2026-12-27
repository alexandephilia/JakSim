import { SURFACE_GLSL } from '../arch/surface-realism.js';
// Canonical building albedo: one GLSL source for the near shell (building-mat.js) and the
// overview proxy (osm-buildings.js bldLod2). Both evaluate these functions on the same
// identity (seed, style code, roof code, OSM colour, tier top), so a LOD swap changes
// geometry only. Moved verbatim from building-mat.js; do not fork a far-only palette.
export const BLD_ALBEDO_GLSL = /* glsl */`${SURFACE_GLSL}
      /* Analytical box-filtered periodic square wave of duty w in [0,1] centered at 0.5 over pixel footprint fw.
         Mathematically alias-free at every zoom/pan phase and strictly energy-conserving (converges smoothly to w). */
      float bldBoxPulse(float x, float w, float fw) {
        float f = max(fw, 1e-4);
        float h = 0.5 * clamp(w, 0.0, 1.0);
        float x0 = x - 0.5 * f, x1 = x + 0.5 * f;
        float i0 = floor(x0) * w + clamp(fract(x0) - (0.5 - h), 0.0, w);
        float i1 = floor(x1) * w + clamp(fract(x1) - (0.5 - h), 0.0, w);
        return clamp((i1 - i0) / f, 0.0, 1.0);
      }
      /* Shared 3-tier Nyquist-safe structural bands (3-floor, 6-floor, 10.5m structural bays) — identical on near shell & overview proxy. */
      void bldMacroBands(float H, float yb, float xCoord, float effFloor, vec2 fwUv, float lodX, float lodY, float band, inout vec3 bCol) {
        if (H <= 12.0 || band <= 0.001) return;
        float macY = yb / (effFloor * 3.0), macFw = max(fwUv.y / (effFloor * 3.0), 1e-4);
        float macBand = bldBoxPulse(macY, 0.28, macFw) * (1.0 - smoothstep(0.18, 0.45, macFw));
        float macX = xCoord / 10.5, macFx = max(fwUv.x / 10.5, 1e-4);
        float macBay = bldBoxPulse(macX, 0.24, macFx) * (1.0 - smoothstep(0.18, 0.45, macFx));
        bCol *= (1.0 - 0.18 * macBand * lodY * band) * (1.0 - 0.15 * macBay * lodX * band);
        if (H > 28.0) {
          float supY = yb / (effFloor * 6.0), supFw = max(fwUv.y / (effFloor * 6.0), 1e-4);
          float supBand = bldBoxPulse(supY, 0.26, supFw) * (1.0 - smoothstep(0.18, 0.48, supFw));
          bCol *= 1.0 - 0.20 * supBand * smoothstep(0.14, 0.34, macFw) * band;
        }
      }
      /* Shared Grade-A Jakarta Makro-Artikulasi v2 (metallic fins, shadow-box belts, sky-lobby, crown, podium, solar relief).
         Evaluated identically on near shell (bld) and overview proxy (bldLod2) so towers > 22 m NEVER shift brightness or tint on zoom-out! */
      void bldMacroArtic(float seed, float H, float yBase, float yb, float xCoord, float effFloor, vec2 fwUv, vec3 Nw, vec3 Tw, inout vec3 bCol, inout float winMask) {
        if (H <= 22.0) return;
        float Hb = max(H - yBase, 4.0), tallK = smoothstep(22.0, 68.0, H);
        float hv = hash11(seed * 3.7 + 1.3), hv2 = hash11(seed * 9.1 + 4.7);
        float fwYb = max(fwUv.y, 1e-4);
        float finS = mix(4.6, 7.8, hv), finC = xCoord / finS, finFw = max(fwUv.x / finS, 1e-4);
        float fin = bldBoxPulse(finC, 2.0 * mix(0.42, 0.64, hv2) / finS, finFw) * step(hv, 0.82);
        float beltS = effFloor * (hv > 0.58 ? 4.0 : (hv > 0.28 ? 3.0 : 2.0)), beltC = yb / beltS, beltFw = max(fwUv.y / beltS, 1e-4);
        float belt = bldBoxPulse(beltC, 2.0 * 0.52 / beltS, beltFw) * step(0.18, hv);
        float lobC = (yb + 26.0 * hv) / 52.0, lobFw = max(fwUv.y / 52.0, 1e-4);
        float lobby = bldBoxPulse(lobC, 2.0 * 1.9 / 52.0, lobFw) * smoothstep(75.0, 115.0, H) * smoothstep(10.0 - fwYb, 10.0 + fwYb, yb) * (1.0 - smoothstep(Hb - 11.0 - fwYb, Hb - 11.0 + fwYb, yb));
        float crown = smoothstep(Hb - 9.5, Hb - 7.8, yb) * smoothstep(38.0, 65.0, H);
        float podium = (1.0 - smoothstep(13.5, 15.5, yb)) * smoothstep(50.0, 82.0, H);
        vec3 finTint = hv2 < 0.35 ? vec3(1.16, 1.15, 1.13) : hv2 < 0.68 ? vec3(1.18, 1.11, 0.98) : vec3(0.78, 0.80, 0.84);
        { vec3 sD = normalize(uSunDir); float nl = dot(sD, Nw);
          if (nl > 0.02 && sD.y > 0.0) {
            float inv = 1.0 / max(nl, 0.08);
            float wB = 0.52 / beltS, eB = 0.5 - wB;
            float LsB = clamp(min(0.52 * sD.y * inv, beltS * 0.45) / beltS, 0.0, max(0.0, eB));
            float shB = bldBoxPulse(beltC + (0.5 - eB + 0.5 * LsB), LsB, beltFw) * step(0.18, hv);
            float tS = dot(sD, Tw), LsF = clamp(min(0.56 * abs(tS) * inv, finS * 0.4) / finS, 0.0, 0.48), wF = mix(0.42, 0.64, hv2) / finS;
            float shOffF = tS > 0.0 ? (0.5 - (0.5 - wF - 0.5 * LsF)) : (0.5 - (0.5 + wF + 0.5 * LsF));
            float shF = bldBoxPulse(finC + shOffF, LsF, finFw) * step(hv, 0.82);
            float relief = clamp(shB + shF, 0.0, 1.0) * tallK * smoothstep(0.02, 0.25, nl);
            bCol *= 1.0 - 0.34 * relief; winMask *= 1.0 - 0.34 * relief;
          } }
        bCol = mix(bCol, bCol * finTint + srgb(vec3(0.045)), fin * 0.58 * tallK);
        bCol *= 1.0 - (0.18 * belt + 0.38 * lobby + 0.14 * podium) * tallK;
        bCol = mix(bCol, bCol * mix(vec3(1.12), vec3(1.16, 1.11, 1.02), hv2) + srgb(vec3(0.03, 0.028, 0.024)), crown * 0.65);
        winMask *= 1.0 - clamp(fin * 0.68 + belt * 0.52 + lobby * 0.92 + crown * 0.56, 0.0, 0.96) * tallK;
      }
      void styleOf(float s, out vec3 col, out vec4 win){
        /* PALET ARCHVIZ LUMION TERPADU: menyelaraskan seluruh 9.199 gedung reguler dengan Grand Hyatt, Plaza Indonesia, Grand Indonesia, & Menara BCA! */
        if (s < 0.5)      { col = vec3(0.76,0.69,0.58); win = vec4(3.2, 0.55, 0.50, 0.0); }
        else if (s < 1.5) { col = vec3(0.74,0.47,0.34); win = vec4(3.0, 0.45, 0.55, 0.0); }
        else if (s < 2.5) { col = vec3(0.34,0.48,0.62); win = vec4(1.6, 0.90, 0.78, 1.0); }
        else if (s < 3.5) { col = vec3(0.80,0.74,0.64); win = vec4(4.2, 0.32, 0.62, 0.0); }
        else if (s < 4.5) { col = vec3(0.73,0.68,0.60); win = vec4(1.0, 0.0, 0.0, 0.0); }
        else if (s < 5.5) { col = vec3(0.66,0.70,0.75); win = vec4(5.0, 0.45, 0.70, 0.0); }
        else              { col = vec3(0.78,0.69,0.56); win = vec4(3.4, 0.34, 0.42, 0.0); }
      }
      /* warna OSM di-pack R·65536+G·256+B dalam satu float. Putih (16 777 215) ada di batas mantissa float32: interpolasi koreksi-perspektif
         menggesernya ±2 → 16 777 216 → G=B=0 = bintik MERAH di batang Monas saat mode perspektif. Bulatkan & jepit sebelum dibongkar */
      vec3 unpackCol(float c){ c = clamp(floor(c + 0.5), 0.0, 16777215.0); return vec3(floor(c/65536.0), mod(floor(c/256.0),256.0), mod(c,256.0)) / 255.0; }
vec3 bldWallBase(vec4 inf, float packed, vec3 bpos, out vec4 win) {
      vec3 bCol; styleOf(inf.y, bCol, win);
      if (packed >= 0.0 && inf.z < 0.5) bCol = unpackCol(packed);
      float seed = inf.x; float isRoof = inf.z;
      /* Controlled harmonious per-building variation (0.92..1.06) matching bespoke landmarks & miniature reference! */
      float vJ = 0.92 + 0.14 * hash11(seed*3.1); vec3 hueJ = vJ * vec3(1.0 + 0.03*(hash11(seed*5.7)-0.5), 1.0, 1.0 + 0.03*(hash11(seed*9.3)-0.5));
      if (hash11(seed*11.3) > 0.86 && inf.y < 0.5) hueJ *= vec3(0.93, 0.96, 0.99);
      bool marbleS = inf.y > 3.5 && inf.y < 4.5, ruko = inf.y > 6.5;
      if ((inf.y < 0.5 || (inf.y > 2.5 && inf.y < 3.5) || (inf.y > 4.5 && inf.y < 5.5)) && packed < 0.0 && inf.z < 0.5) {
        float hp = hash11(seed * 23.9);
        /* UNIFIED MINIATURE-REALISM JAKARTA PALETTE v4: warm limestone, crisp plaster, terracotta brick, architectural slate & cool steel-blue (1:1 with bldLod2 & bespoke landmarks). */
        if (inf.w > 34.0) {
          bCol = hp < 0.16 ? vec3(0.76, 0.73, 0.68)
               : hp < 0.30 ? vec3(0.72, 0.65, 0.55)
               : hp < 0.45 ? vec3(0.58, 0.63, 0.69)
               : hp < 0.60 ? vec3(0.32, 0.45, 0.57)
               : hp < 0.74 ? vec3(0.31, 0.46, 0.48)
               : hp < 0.84 ? vec3(0.52, 0.48, 0.44)
               : hp < 0.92 ? vec3(0.66, 0.50, 0.40)
               : vec3(0.36, 0.39, 0.45);
        } else {
          bCol = hp < 0.22 ? vec3(0.78, 0.74, 0.67)
               : hp < 0.40 ? vec3(0.73, 0.64, 0.53)
               : hp < 0.56 ? vec3(0.59, 0.63, 0.67)
               : hp < 0.70 ? vec3(0.57, 0.62, 0.57)
               : hp < 0.85 ? vec3(0.67, 0.49, 0.39)
               : vec3(0.49, 0.51, 0.54);
        }
      }
      if (inf.y > 5.5 && inf.y < 6.5 && packed < 0.0 && inf.z < 0.5) { float hp = hash11(seed * 31.7); /* Harmonized Jakarta miniature residential palette: warm cream plaster, sandstone, cool grey-blue, sage-stone, terracotta brick */
        bCol = hp < 0.28 ? vec3(0.81,0.77,0.70) : hp < 0.48 ? vec3(0.74,0.65,0.54) : hp < 0.64 ? vec3(0.63,0.66,0.70) : hp < 0.78 ? vec3(0.61,0.65,0.58) : hp < 0.90 ? vec3(0.68,0.45,0.34) : vec3(0.56,0.56,0.57); }
      if (ruko && packed < 0.0) { float hp = hash11(seed * 17.3); /* Harmonized Jakarta ruko palette: warm ivory plaster, honey ochre, coastal sage, slate-blue, terracotta brick */
        bCol = hp < 0.28 ? vec3(0.81,0.77,0.70) : hp < 0.48 ? vec3(0.75,0.65,0.53) : hp < 0.66 ? vec3(0.60,0.66,0.62) : hp < 0.84 ? vec3(0.58,0.63,0.68) : vec3(0.68,0.46,0.36); }
      bCol = srgb(marbleS ? bCol * vec3(0.98, 0.985, 1.0) * (0.97 + 0.04 * vnoise(bpos.xz * 0.3 + bpos.y * 0.2)) : bCol * hueJ);
  return bCol;
}
/* Remap baked AO/roughness channels in wall-pbr.webp & roof-tile-pbr.webp directly in GLSL (crisp tactile plaster/masonry relief without muddy dark tiles!). */
float bldWallAO(vec4 wp) {
  return clamp((wp.b - 0.56) * 1.15 + 0.72, 0.68, 1.0) * mix(0.91, 1.0, smoothstep(0.30, 0.56, wp.r));
}
float bldWallRough(vec4 wp) {
  return clamp(wp.a + (wp.a - 0.55) * 0.65 + (0.52 - wp.r) * 0.65, 0.14, 0.98);
}
float bldWallBlotch(vec2 uv, float seed, float fwU) {
  float fade = 1.0 - smoothstep(0.18, 0.55, fwU);
  if (fade <= 0.005) return 1.0;
  float n1 = vnoise(uv * 0.11 + vec2(seed * 2.3, seed * 1.1));
  float n2 = vnoise(uv * 0.31 + vec2(seed * 5.7, seed * 3.9));
  return mix(1.0, 0.91 + 0.15 * (n1 * 0.64 + n2 * 0.36), fade);
}
/* 2x2 wall-pbr.webp cell selector: 0 = precast travertine, 1 = running-bond brick, 2 = brushed ACP, 3 = tropical stucco */
float bldWallCell(float seed, float sty, float H, bool ruko) {
  if ((sty > 6.04 && sty < 6.12) || (sty > 0.5 && sty < 1.5)) return 1.0;
  if (!ruko && H > 8.0 && (sty < 0.5 || (sty > 2.5 && sty < 3.5)) && hash11(seed * 59.3) >= 0.58 && H <= 42.0) return 2.0;
  if (ruko || (sty > 5.5 && sty < 6.5)) return 3.0;
  return 0.0;
}
vec4 bldTileMean(float cell) {
  if (cell < 0.5) return vec4(0.501, 0.500, 0.832, 0.655);
  if (cell < 1.5) return vec4(0.509, 0.501, 0.896, 0.524);
  if (cell < 2.5) return vec4(0.517, 0.500, 0.911, 0.280);
  return vec4(0.499, 0.500, 0.921, 0.721);
}
vec4 bldWallMean(float cell) {
  if (cell < 0.5) return vec4(0.515, 0.505, 0.939, 0.616);
  if (cell < 1.5) return vec4(0.518, 0.500, 0.841, 0.788);
  if (cell < 2.5) return vec4(0.514, 0.500, 0.935, 0.256);
  return vec4(0.511, 0.504, 0.916, 0.695);
}
/* Nyquist pre-filter: preserves hardware-mipped tactile PBR grain across 10m..35m miniature zooms and fades to exact mean only when sub-pixel far. */
vec4 sampleTilePBRFilt(vec2 uv, float cell) {
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  float rate = max(length(dx), length(dy));
  vec4 raw = sampleTilePBR(uv, cell);
  float keep = 1.0 - smoothstep(0.18, 0.62, rate);
  return mix(bldTileMean(cell), raw, keep);
}
vec4 sampleWallPBRFilt(vec2 uv, float cell) {
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  float rate = max(length(dx), length(dy));
  vec4 raw = sampleWallPBR(uv, cell);
  float keep = 1.0 - smoothstep(0.18, 0.58, rate);
  return mix(bldWallMean(cell), raw, keep);
}
/* Broad firing-lot and runoff differences survive loss of individual tile rows.
   Only porous fired clay calls this; never apply to a painted roof, glass or a slab. */
void bldClayPatina(float seed, vec3 n, vec2 slopeM, float fwM, inout vec3 rgb, inout float grain) {
  float generation = hash11(seed * 39.71 + 0.63);
  float lot = mix(0.5, vnoise(slopeM * vec2(0.145, 0.065) + vec2(seed * 2.71, seed)),
                  1.0 - smoothstep(1.5, 5.5, fwM));
  float retained = (0.45 + 0.55 * (1.0 - clamp(length(n.xz), 0.0, 1.0))) * generation;
  float old = retained * smoothstep(0.24, 0.82, lot);
  // Natural kiln-fired clay & rain-weathering patina without scorching tiles pitch black.
  rgb *= mix(vec3(1.035, 1.028, 1.015), vec3(0.70, 0.77, 0.82), old);
  grain = mix(grain, 0.91, old * 0.62);
}

/* A repaint lot spans an elevation, not one triangle or one floor. Ground and
   coping are separately finished parts of the wall, not fake contact shadows.
   packed colour identifies an authored pigment: keep its hue, allow only wear. */
void bldElevationFinish(float seed, vec3 w, float height, float grounded, float fwY,
                        float packed, float finish, float pane, inout vec3 rgb) {
  float mineral = finish < 0.0 ? 1.0 : smoothstep(0.38, 0.74, finish);
  float wall = (1.0 - pane) * mineral * (1.0 - uCel);
  if (wall < 0.005) return;
  float age = hash11(seed * 73.1 + 0.41);
  float halfPx = clamp(0.5 * fwY, 0.025, 4.0);
  float topD = max(height - w.y, 0.0);
  float _copingLip = (1.0 - smoothstep(0.15, 0.55 + halfPx, topD)) *
                      (0.42 / (0.42 + halfPx)) * smoothstep(3.0, 7.0, height);
  float lower = grounded * (1.0 - smoothstep(2.8 - halfPx, 3.35 + halfPx, w.y)) *
                smoothstep(0.50, 0.95, w.y) * smoothstep(5.0, 12.0, height);
  vec2 fieldM = w.xz * 0.070 + vec2(seed * 1.6, w.y * 0.051);
  float lot = mix(0.5, vnoise(fieldM), 1.0 - smoothstep(2.0, 8.0, fwY));
  float _macroTone = 1.0 + (lot - 0.5) * mix(0.14, 0.30, age);
  float chalk = smoothstep(0.40, 0.82, lot) * age;
  vec3 pigmentTint = packed < 0.0 ? vec3(1.0, 0.980, 0.945) : vec3(1.0);
  vec3 face = rgb * _macroTone * mix(vec3(1.0), pigmentTint, chalk);
  face *= mix(vec3(1.0), vec3(0.83, 0.85, 0.88), lower * (0.28 + 0.28 * age));
  face = mix(face, rgb * mix(vec3(0.87), vec3(1.12), lot), _copingLip * 0.65);
  rgb = mix(rgb, face, wall);
}

/* Same physical dry finish in both renderer paths; coverage (roof.y) is exposed
   bare substrate, NOT the fact that a roof or coated ACP panel is made of metal. */
vec2 bldDryFinish(float surf, vec2 roof, float sty, bool marble, float overrideR,
                  float grain, float masonry, float glass, float pane, float frame, float ppm) {
  float farAA = 1.0 - smoothstep(0.32, 1.25, ppm);
  float rough = masonry;
  if (surf > 0.5) {
    float k = roof.x;
    if (k < 1.5) rough = mix(0.80, 0.96, grain);                    // weathered matte concrete deck
    else if (k < 2.5) rough = sty > 6.23 && sty <= 6.29             // satin glazed ceramic vs matte fired clay/concrete tile
        ? mix(0.46, 0.62, grain) : mix(0.74, 0.96, grain);
    else if (k < 3.5) rough = mix(0.44, 0.62, grain);              // painted standing seam metal
    else if (k < 4.5) rough = clamp(grain, 0.40, 0.88);            // oxide / galvanized zinc
    else if (k < 5.5) rough = mix(0.68, 0.90, grain);              // grit coat
    else if (k < 6.5) rough = mix(0.48, 0.74, grain);              // tarp
    else rough = mix(0.32, 0.46, grain);                           // polished marble
  } else {
    if (marble) rough = mix(0.24, 0.38, grain);
    else if (overrideR >= 0.0) rough = clamp(overrideR + (grain - 0.5) * 0.075, 0.20, 0.97);
    rough = mix(rough, mix(mix(0.12, 0.08, glass), 0.46, frame), pane);
  }
  return vec2(mix(rough, max(rough, 0.24), farAA * 0.83), surf > 0.5 ? 0.94 * roof.y : 0.0);
}
void bldRoofSurf(float seed, float sty, float isRoof, float glass, bool marbleS, vec3 bpos, float fwW, float ribAA, float seamAA, float roofNoiseAA, float closeK,
                 inout vec3 bCol, inout float bumpH, inout float pbrAO, inout float pbrR, inout float isZincR, vec3 roofN, out vec2 facadeRoof) {
  facadeRoof = vec2(isRoof > 1.5 ? 2.0 : (marbleS ? 7.0 : 1.0), 0.0);
  vec3 _rNw = dot(roofN, roofN) > 1e-6 ? normalize(roofN) : vec3(0.0, 1.0, 0.0);
  float _rSl = length(_rNw.xz);
  vec2 roofUv = bpos.xz;
  if (_rSl > 0.08) {
    vec2 _rDn2 = _rNw.xz / _rSl;
    vec2 _rEv2 = vec2(-_rDn2.y, _rDn2.x);
    vec3 _rDn3 = normalize(vec3(_rDn2.x * _rNw.y, -_rSl, _rDn2.y * _rNw.y));
    roofUv = vec2(dot(bpos, vec3(_rEv2.x, 0.0, _rEv2.y)), dot(bpos, _rDn3));
  }
  if (isRoof > 1.5) {
        /* 7 MATERIAL ATAP RUMAH INDONESIA 2025-2026 (memecah dominasi genteng merah oranye!):
           - 6.00 (<6.05): Genteng tanah liat terakota klasik (Jatiwangi/Karang Pilang, natural variasi bata-kopi-slate)
           - 6.10 (6.05..6.14): Genteng beton flat charcoal / bitumen shingle hitam doff (Modern Tropis, American, Neo-Klasik)
           - 6.18 (6.14..6.23): Genteng beton flat abu-abu slate / concrete grey (Japandi, Skandinavia)
           - 6.26 (6.23..6.29): Genteng keramik glazur coklat espresso / dark coffee (Warm Minimalism, Biofilik)
           - 6.30 / 6.40 (6.29..6.48): Atap pemukiman padat / kampung kota (seng, asbes, spandek pudar, terpal, genteng tua)
           - 6.52 (6.48..6.56): Atap spandek / standing-seam baja hitam-grafit arsitektural (Industrial, Tropis Industrial)
           - 6.60 (6.56..6.72): Kanopi terbuka spandek cool-grey (building=roof)
           - 6.80 (>6.72): Atap metal berpasir / spandek pasir sage-green, deep-teal & biru-abu modern */
        float rtI = hash11(seed * 7.7);
        vec3 tile = rtI < 0.74
          ? mix(vec3(0.71, 0.35, 0.20), vec3(0.56, 0.27, 0.16), hash11(seed * 3.9))
          : rtI < 0.88
            ? mix(vec3(0.32, 0.22, 0.17), vec3(0.42, 0.28, 0.20), hash11(seed * 4.7))
            : mix(vec3(0.22, 0.24, 0.27), vec3(0.34, 0.35, 0.37), hash11(seed * 5.1));
        float _rCell = (sty > 6.48 || (sty > 6.29 && sty < 6.48 && hash11(seed * 13.3) >= (sty > 6.35 ? 0.08 : 0.03) && hash11(seed * 13.3) < (sty > 6.35 ? 0.85 : 0.66))) ? 2.0 : ((sty > 6.05 && sty <= 6.29) ? 1.0 : 0.0);
        /* Fine 1:1 miniature roof tile repeat (0.62 / 1.45 vs old bloated 0.24 = 4.17 m/sheet!) + crisp horizontal tile course ridges */
        #ifdef MOBILE_SHADER
        vec4 tp = sampleWallPBRFilt(roofUv * 0.62 + vec2(seed * 0.13, 0.0), 0.0);
        vec4 tp2 = tp;
        #else
        vec4 tp = sampleTilePBRFilt(roofUv * 0.62 + vec2(seed * 0.13, 0.0), _rCell);
        vec4 tp2 = sampleTilePBRFilt(roofUv * 1.45 + vec2(0.0, seed * 0.09), _rCell);
        #endif
        float _miniCourse = mix(0.5, 0.5 + 0.5 * sin(roofUv.y * 22.4 + seed * 1.3), ribAA);
        /* Analytical meso-scale tile course & vertical pan-seam (survives 10m..30m miniature zoom without flat playdough collapse!) */
        float _courseStep = bldBoxPulse(roofUv.y * 1.45 + seed * 0.17, 0.26, max(fwW * 1.45, 1e-4)) * (1.0 - smoothstep(0.24, 0.62, fwW));
        float _panStep = bldBoxPulse(roofUv.x * 1.95 + seed * 0.31, 0.22, max(fwW * 1.95, 1e-4)) * (1.0 - smoothstep(0.18, 0.48, fwW));
        float _tileMottle = 0.90 + 0.20 * (vnoise(roofUv * 0.42 + seed * 1.7) * 0.62 + vnoise(roofUv * 1.15 - seed * 2.3) * 0.38);
        float _courseShade = (1.0 - 0.14 * _courseStep) * (1.0 - 0.07 * _panStep) * mix(1.0, _tileMottle, roofNoiseAA);
        if (sty > 6.56 && sty < 6.72) {
          /* kanopi terbuka (gaya 6.6): atap spandek/baja bergelombang rapi (Nyquist AA) */
          facadeRoof = vec2(4.0, 0.86);
          isZincR = 1.0;
          float rib = mix(0.5, 0.5 + 0.5 * sin(dot(roofUv, vec2(1.0, 0.0)) * 18.0 + seed), ribAA);
          float seam = (1.0 - smoothstep(0.0, 0.04, abs(fract(roofUv.y * 0.22) - 0.5))) * seamAA;
          float weath = smoothstep(0.55, 0.88, fbm(bpos.xz * 0.14 + seed));
          vec3 cBase = mix(vec3(0.54,0.58,0.62), vec3(0.42,0.47,0.52), hash11(seed * 5.3));
          tile = mix(cBase, vec3(0.45,0.44,0.42), weath * 0.35) * (0.68 + 0.32 * tp.b) * (0.90 + 0.12 * rib) * (1.0 - 0.20 * seam);
          bumpH = tp.r * 1.0 + tp2.g * 0.28 * closeK; pbrAO = (0.72 + 0.28 * tp.b) * (1.0 - 0.14 * seam); pbrR = mix(0.30, 0.54, weath);
        } else if (sty > 6.48 && sty <= 6.56) {
          /* atap spandek / standing-seam baja hitam-grafit (Nyquist AA) */
          facadeRoof = vec2(3.0, 0.0);
          isZincR = 1.0;
          float rib = mix(0.5, 0.5 + 0.5 * sin(roofUv.x * 20.0 + seed * 1.7), ribAA);
          float seam = (1.0 - smoothstep(0.0, 0.035, abs(fract(roofUv.y * 0.28) - 0.5))) * seamAA;
          vec3 cDark = mix(vec3(0.20, 0.22, 0.26), vec3(0.30, 0.33, 0.38), hash11(seed * 6.3));
          tile = cDark * (0.68 + 0.32 * tp.b) * (0.90 + 0.12 * rib) * (1.0 - 0.18 * seam);
          bumpH = tp.r * 1.0 + tp2.g * 0.28 * closeK; pbrAO = (0.72 + 0.28 * tp.b) * (1.0 - 0.14 * seam); pbrR = mix(0.30, 0.46, hash11(seed * 8.9));
        } else if (sty >= 6.72) {
          /* atap metal berpasir / spandek pasir modern (Nyquist AA) */
          facadeRoof = vec2(5.0, 0.0);
          isZincR = 1.0;
          float rib = mix(0.5, 0.5 + 0.5 * sin(roofUv.x * 19.0 + seed * 2.3), ribAA);
          float sh = hash11(seed * 11.7);
          vec3 mCol = sh < 0.40 ? mix(vec3(0.25, 0.36, 0.32), vec3(0.34, 0.45, 0.38), hash11(seed * 4.1))
                    : sh < 0.72 ? mix(vec3(0.21, 0.34, 0.41), vec3(0.30, 0.42, 0.49), hash11(seed * 4.1))
                    : mix(vec3(0.34, 0.37, 0.42), vec3(0.45, 0.47, 0.52), hash11(seed * 4.1));
          tile = mCol * (0.68 + 0.32 * tp.b) * (0.90 + 0.12 * rib);
          bumpH = tp.r * 1.0 + tp2.g * 0.28 * closeK; pbrAO = 0.74 + 0.26 * tp.b; pbrR = mix(0.50, 0.68, tp2.a);
        } else if (sty > 6.29 && sty < 6.48) {
          bool isSlumR = sty > 6.35;
          float kh = hash11(seed * 13.3);
          float tarpCut = isSlumR ? 0.08 : 0.03;
          float zincCut = isSlumR ? 0.85 : 0.66;
          if (kh < tarpCut) {
            facadeRoof = vec2(6.0, 0.0);
            vec2 tq = fract(bpos.xz * 0.35 + seed);
            float seam = (1.0 - smoothstep(0.0, 0.04, min(min(tq.x, 1.0 - tq.x), min(tq.y, 1.0 - tq.y)))) * seamAA;
            float fold = 0.5 + 0.5 * vnoise(bpos.xz * 1.4 + seed * 3.0);
            float dustT = smoothstep(0.45, 0.85, vnoise(bpos.xz * 0.42 + seed * 7.0));
            vec3 tCol = kh < tarpCut * 0.58 ? vec3(0.18, 0.34, 0.54) : kh < tarpCut * 0.85 ? vec3(0.66, 0.37, 0.20) : vec3(0.18, 0.40, 0.30);
            tCol = mix(tCol, vec3(0.40, 0.38, 0.35), dustT * 0.32);
            bCol = srgb(tCol * (0.86 + 0.20 * fold)) * (1.0 - 0.2 * seam);
            bumpH = fold * 0.42 - seam * 0.22; pbrAO = 0.90 - 0.12 * seam; pbrR = 0.38 + 0.24 * dustT;
          } else if (kh < zincCut) {
            isZincR = 1.0;
            float rust = smoothstep(0.54, 0.90, vnoise(bpos.xz * 0.85 + seed) * 0.64 + vnoise(bpos.xz * 1.9 + seed * 1.7) * 0.36);
            float rib = mix(0.5, 0.5 + 0.5 * sin(dot(bpos.xz, vec2(0.7071, 0.7071)) * 26.0 + seed * 3.0), ribAA);
            float sub = (kh - tarpCut) / max(0.01, zincCut - tarpCut);
            vec3 zBase = sub < 0.48 ? mix(vec3(0.50,0.52,0.55), vec3(0.42,0.44,0.47), hash11(seed * 3.1))
                       : sub < 0.82 ? mix(vec3(0.49,0.48,0.46), vec3(0.41,0.42,0.44), hash11(seed * 4.3))
                       : mix(vec3(0.30,0.42,0.48), vec3(0.31,0.44,0.38), hash11(seed * 5.7));
            float rustK = sub < 0.48 ? (isSlumR ? 0.24 : 0.18) : sub < 0.82 ? 0.10 : 0.14;
            tile = mix(zBase, vec3(0.52,0.34,0.24), rust * rustK);
            float patchAA = 1.0 - smoothstep(0.18, 0.52, fwW);
            vec2 pCell = fract(bpos.xz * 0.16 + vec2(seed * 0.37, seed * 0.71));
            float pFw = fwW * 0.16;
            float hasPatch = step(isSlumR ? 0.86 : 0.94, hash11(seed * 29.1)) * smoothstep(0.54 - pFw, 0.62 + pFw, pCell.x) * smoothstep(0.50 - pFw, 0.58 + pFw, pCell.y) * patchAA;
            facadeRoof = vec2(4.0, (sub < 0.82 ? 1.0 : 0.30) * (1.0 - rust * rustK) * (1.0 - hasPatch));
            vec3 pCol = hash11(seed * 41.9) < 0.65 ? vec3(0.24, 0.40, 0.58) : vec3(0.68, 0.42, 0.25);
            float wtF = max(fwW * 0.6, 0.02);
            float wt = step(0.88, hash12(floor(bpos.xz * 0.6) + seed)) * (1.0 - smoothstep(0.15 - wtF, 0.32 + wtF, length(fract(bpos.xz * 0.6) - 0.5))) * seamAA;
            tile = mix(tile * (0.76 + 0.24 * tp.b) * (0.93 + 0.09 * rib), pCol * (0.90 + 0.12 * vnoise(bpos.xz * 1.6)), hasPatch * 0.86);
            tile *= (1.0 - 0.14 * wt);
            bumpH = mix(tp.r * 0.88 + tp2.g * 0.26 * closeK, 0.3, hasPatch); pbrAO = (0.78 + 0.22 * tp.b) * (1.0 - 0.12 * wt); pbrR = mix(mix(0.36, 0.86, rust), 0.44, hasPatch);
            bCol = srgb(tile);
          } else {
            /* genteng kampung bersih-terawat: variasi terakota hangat & coklat-slate alami (tanpa gosong hitam!) */
            float moss = smoothstep(0.56, 0.88, vnoise(bpos.xz * 0.32 + seed * 2.1) * 0.68 + vnoise(bpos.xz * 0.70 + seed) * 0.32);
            vec3 oldTile = hash11(seed * 9.3) < 0.66
              ? mix(vec3(0.64, 0.35, 0.23), vec3(0.50, 0.29, 0.20), hash11(seed * 6.7))
              : mix(vec3(0.38, 0.36, 0.35), vec3(0.47, 0.42, 0.38), hash11(seed * 6.7));
            oldTile = mix(oldTile, vec3(0.39, 0.38, 0.33), moss * 0.22);
            float rows = (0.72 + 0.28 * tp.b) * (0.93 + 0.12 * _miniCourse) * _courseShade;
            bCol = srgb(oldTile) * rows * mix(0.98, 0.91 + 0.16 * vnoise(bpos.xz * 0.72), roofNoiseAA);
            bumpH = tp.r * 0.88 + _miniCourse * 0.40 * ribAA + (1.0 - _courseStep) * 0.22 + tp2.g * 0.26 * closeK; pbrAO = mix(0.76, tp.b, 0.88) * (1.0 - 0.10 * _courseStep); pbrR = mix(tp.a, 0.94, moss * 0.55);
            bldClayPatina(seed, _rNw, roofUv, fwW, bCol, pbrR);
            #ifdef JAKSIM_SURFACE_REALISM
            jsSurfaceRoof(roofUv, seed, fwW, tp, true, bCol, bumpH, pbrR);
            #endif
          }
        } else if (sty > 6.05 && sty <= 6.29) {
          /* genteng modern Indonesia: 6.10 charcoal/bitumen hitam doff | 6.18 abu slate Japandi/Scandi | 6.26 keramik glazur coklat espresso */
          bool isFlatDark = sty < 6.14;
          bool isSlate = sty >= 6.14 && sty < 6.23;
          vec3 mTile = isFlatDark
            ? mix(vec3(0.22, 0.24, 0.27), vec3(0.31, 0.33, 0.37), hash11(seed * 5.9))
            : isSlate
              ? mix(vec3(0.34, 0.37, 0.41), vec3(0.46, 0.49, 0.53), hash11(seed * 5.9))
              : mix(vec3(0.34, 0.24, 0.19), vec3(0.46, 0.32, 0.23), hash11(seed * 5.9));
          float rows = (0.72 + 0.28 * tp.b) * (0.93 + 0.12 * _miniCourse) * _courseShade;
          bCol = srgb(mTile) * rows * mix(0.98, 0.92 + 0.14 * vnoise(bpos.xz * 0.55), roofNoiseAA);
          bumpH = (isFlatDark || isSlate ? tp.r * 0.76 : tp.r * 0.86) + _miniCourse * 0.38 * ribAA + (1.0 - _courseStep) * 0.20 + tp2.g * 0.24 * closeK;
          pbrAO = mix(0.76, tp.b, isFlatDark || isSlate ? 0.86 : 0.88) * (1.0 - 0.10 * _courseStep);
          pbrR = isFlatDark ? mix(0.68, 0.84, tp.a) : isSlate ? mix(0.66, 0.82, tp.a) : mix(0.48, 0.64, tp.a);
        } else {
          float rows = (0.72 + 0.28 * tp.b) * (0.93 + 0.12 * _miniCourse) * _courseShade;
          bCol = srgb(tile) * rows * mix(0.98, 0.92 + 0.16 * vnoise(bpos.xz * 0.65), roofNoiseAA);
          bumpH = tp.r * 0.90 + _miniCourse * 0.42 * ribAA + (1.0 - _courseStep) * 0.22 + tp2.g * 0.26 * closeK; pbrAO = mix(0.76, tp.b, 0.88) * (1.0 - 0.10 * _courseStep); pbrR = tp.a;
          bldClayPatina(seed, _rNw, roofUv, fwW, bCol, pbrR);
            #ifdef JAKSIM_SURFACE_REALISM
            jsSurfaceRoof(roofUv, seed, fwW, tp, true, bCol, bumpH, pbrR);
            #endif
        }
        if (isZincR > 0.5) bCol = srgb(tile) * mix(0.99, 0.92 + 0.16 * vnoise(bpos.xz * 0.8), roofNoiseAA);
        } else if (marbleS) {
        vec4 wpm = sampleWallPBRFilt(bpos.xz * 0.14 + seed * 0.1, 0.0);
        bCol = srgb(mix(vec3(0.58,0.57,0.54), vec3(0.66,0.65,0.61), vnoise(bpos.xz * 0.2))) * (0.82 + 0.20 * wpm.b) * (1.0 - 0.16 * smoothstep(0.5, 0.8, vnoise(bpos.xz * 0.05 + seed)));
        bumpH = wpm.r * 0.55 + wpm.g * 0.38 * closeK; pbrR = wpm.a;
        } else {
        /* atap datar arsitektural v6: beton tuang 1:1 fine metric scale (0.38 = ~2.6 m/sheet vs old bloated 9.1 m!) */
        vec2 _wp2Uv = vec2(bpos.z * 0.68 - bpos.x * 0.42, bpos.x * 0.68 + bpos.z * 0.42) + vec2(seed * 0.19);
        #ifdef MOBILE_SHADER
        vec4 wp1 = sampleWallPBRFilt(bpos.xz * 0.38 + vec2(seed * 0.07), 0.0);
        vec4 wp2 = closeK > 0.0 ? sampleWallPBRFilt(_wp2Uv, 0.0) : wp1;
        #else
        vec4 wp1 = sampleTilePBRFilt(bpos.xz * 0.38 + vec2(seed * 0.07), 3.0);
        vec4 wp2 = closeK > 0.0 ? sampleTilePBRFilt(_wp2Uv, 3.0) : wp1;
        #endif
        vec2 _rnP = bpos.xz * 0.16 + seed, _rsP = bpos.xz * 0.052 + seed * 2.0;
        float n = vnoise(_rnP) * 0.54 + vnoise(_rnP * 2.2) * 0.30 + vnoise(_rnP * 4.5) * 0.16;
        float stain = smoothstep(0.28, 0.76, vnoise(_rsP) * 0.58 + vnoise(_rsP * 2.4) * 0.42);
        /* Full-scale Night of the Mini Dead weathered concrete roof: mottled blotches, dark water pooling, hairline cracks, tar patches! */
        float _rCrack = (1.0 - smoothstep(0.0, 0.036, abs(vnoise(bpos.xz * 0.34 + seed * 1.9) - 0.5))) * smoothstep(0.38, 0.72, n);
        vec2 _tpC = floor(bpos.xz * 0.13 + vec2(seed * 0.43, seed * 0.71));
        vec2 _tpF = fract(bpos.xz * 0.13 + vec2(seed * 0.43, seed * 0.71));
        float _tarPatch = step(0.66, hash12(_tpC)) * smoothstep(0.12, 0.22, _tpF.x) * (1.0 - smoothstep(0.74, 0.84, _tpF.x)) * smoothstep(0.14, 0.24, _tpF.y) * (1.0 - smoothstep(0.72, 0.82, _tpF.y));
        vec2 rGrid = bpos.xz / 7.5 + vec2(seed * 0.31, seed * 0.17);
        vec2 rF = abs(fract(rGrid) - 0.5);
        float rFw = max(fwW / 7.5, 1e-4);
        float rSeam = max(smoothstep(0.482 - rFw * 1.4, 0.5, rF.x), smoothstep(0.482 - rFw * 1.4, 0.5, rF.y)) * (1.0 - smoothstep(0.12, 0.32, rFw)) * roofNoiseAA;
        float rt = hash11(seed*8.1);
        vec3 rc = rt < 0.45 ? mix(vec3(0.35,0.34,0.32), vec3(0.48,0.46,0.43), n)
                : rt < 0.72 ? mix(vec3(0.32,0.34,0.36), vec3(0.44,0.45,0.48), n)
                : rt < 0.88 ? mix(vec3(0.38,0.35,0.32), vec3(0.50,0.47,0.42), n)
                : mix(vec3(0.28,0.29,0.31), vec3(0.40,0.41,0.43), n);
        float dust = clamp(stain * (0.72 + 0.42 * wp2.g) + rSeam * 0.42, 0.0, 1.0);
        if (glass > 0.5) rc = vec3(0.28,0.32,0.38);
        bCol = srgb(rc) * mix(0.66, 1.02, bldWallAO(wp1)) * (1.0 - 0.20 * rSeam) * (1.0 - 0.30 * _rCrack);
        bCol *= mix(vec3(1.0), vec3(0.64, 0.62, 0.57), dust * (1.0 - 0.55 * glass));
        bCol = mix(bCol, bCol * vec3(0.64, 0.63, 0.62), _tarPatch * 0.42 * (1.0 - glass));
        bumpH = wp1.r * 0.92 + wp2.g * 0.44 * closeK - rSeam * 0.18 - _rCrack * 0.34;
        pbrAO = mix(0.76, bldWallAO(wp1), 0.90) * (1.0 - 0.14 * rSeam);
        pbrR = mix(bldWallRough(mix(wp1, wp2, 0.4 * closeK)), 0.95, clamp(dust * 0.52 + _tarPatch * 0.34, 0.0, 1.0));
        #ifdef JAKSIM_SURFACE_REALISM
        jsSurfaceRoof(roofUv, seed, fwW, wp1, false, bCol, bumpH, pbrR);
        #endif
  }
}
/* Tile/zinc roof sun glint and sky-specular gain (building-mat.js lighting), shared so the proxy roof
   reflects like the near roof instead of reading as matte paint. */
float bldRoofGlint(float isRoof, float isZincR, float ndH, float specVar, float ribAA, float spZ, float exposed, float rough) {
  float e0 = isZincR > 0.5 ? 54.0 : 34.0;
  float e = e0 / (1.0 + e0 * specVar * 2.4);
  float g = (e + 2.0) / (e0 + 2.0);
  float raw = isZincR > 0.5 ? 0.10 : isRoof > 1.5 ? 0.012 : 0.0;
  float coat = isZincR > 0.5 ? mix(0.015 / 0.10, 1.0, exposed) : 1.0;
  return (pow(ndH, e) * g * raw * coat * mix(1.15, 0.18, smoothstep(0.42, 0.88, rough))) * (isZincR > 0.5 ? (0.35 + 0.65 * ribAA) : 1.0) * (0.38 + 0.62 * spZ);
}
float bldRoofSkySpec(float isRoof, float isZincR, float exposed) {
  float raw = isZincR > 0.5 ? 0.10 : isRoof > 1.5 ? 0.012 : 0.0;
  return raw * (isZincR > 0.5 ? mix(0.018 / 0.10, 1.0, exposed) : 1.0);
}
/* Zoom-invariant wall typology (brick, board-form concrete, siding, kampung, ruko tile/ACP, office ACP/stone):
   macro colour by seed and style, only sub-pixel joints fade with fwU. */
void bldWallTypology(float seed, float sty, float yTop, float yBase, vec2 uvw, float fwU, bool ruko,
                     inout vec3 bCol, inout float winMask, inout float bumpH, inout float mRough, inout float mMetal) {
        float det = 1.0 - smoothstep(0.015, 0.050, fwU), detBrick = 1.0 - smoothstep(0.012, 0.040, fwU), yb2 = uvw.y - yBase, wallM = 1.0 - winMask;
        float uid = floor(uvw.x / 4.6 + seed * 3.0), uh = hash11(uid * 1.37 + seed * 7.1), uh2 = hash11(uid * 4.11 + seed * 2.3);
        bool kamp = sty > 6.28 && sty < 6.48;
        bool resBrick = sty > 6.04 && sty < 6.12;
        bool resConc = sty > 6.12 && sty < 6.20;
        bool resSiding = sty > 6.20 && sty < 6.28;
        if (ruko && yb2 > 0.0) {
          if (yb2 < 3.5 && uh < 0.6) {
            vec3 tc = uh < 0.25 ? vec3(0.86,0.86,0.83) : uh < 0.38 ? vec3(0.52,0.2,0.17) : uh < 0.5 ? vec3(0.3,0.42,0.52) : vec3(0.76,0.7,0.58);
            float tjLine = 0.0;
            if (det > 0.01) { vec2 tq = fract(vec2(uvw.x, yb2) / 0.2); float tj = min(min(tq.x, 1.0 - tq.x), min(tq.y, 1.0 - tq.y)); tjLine = (1.0 - smoothstep(0.0, 0.05, tj)) * det; bumpH = mix(bumpH, smoothstep(0.0, 0.05, tj) * 0.45, wallM * det); }
            bCol = mix(bCol, srgb(tc) * (1.0 - 0.32 * tjLine), wallM); mRough = 0.22;
          } else if (yb2 > 3.5 && yb2 < yTop - yBase + 0.5 && uh2 < 0.27) {
            vec3 ac = uh2 < 0.08 ? vec3(0.72,0.73,0.74) : uh2 < 0.14 ? vec3(0.74,0.66,0.52) : uh2 < 0.19 ? vec3(0.16,0.3,0.55) : uh2 < 0.23 ? vec3(0.62,0.12,0.1) : vec3(0.88,0.88,0.86);
            float pVar = 0.97, pSeam = 0.0;
            if (det > 0.01) { vec2 pq = vec2(uvw.x / 1.22, yb2 / 2.44), pf = fract(pq); float pj = min(min(pf.x, 1.0 - pf.x) * 1.22, min(pf.y, 1.0 - pf.y) * 2.44); pVar = mix(0.97, 0.94 + 0.06 * hash12(floor(pq) + uid), det); pSeam = (1.0 - smoothstep(0.0, 0.025, pj)) * det; bumpH = smoothstep(0.0, 0.025, pj) * 0.35 * det; }
            bCol = srgb(ac) * pVar * (1.0 - 0.45 * pSeam); winMask = 0.0; mRough = 0.35; mMetal = 0.0;
          }
        } else if (resBrick && yb2 > 0.25) {
          bool warmBr = hash11(seed * 19.3) < 0.62;
          vec3 avgBr = mix(srgb(vec3(0.58,0.56,0.53)), srgb(warmBr ? vec3(0.615,0.33,0.22) : vec3(0.39,0.335,0.305)), 0.84);
          vec3 brick = avgBr;
          if (detBrick > 0.01) {
            float row = floor(yb2 / 0.075); vec2 bq = vec2(uvw.x / 0.23 + 0.5 * mod(row, 2.0), yb2 / 0.075), bf = fract(bq);
            float mj = min(min(bf.x, 1.0 - bf.x) * 0.23, min(bf.y, 1.0 - bf.y) * 0.075);
            vec3 brTone = warmBr ? mix(vec3(0.55,0.28,0.19), vec3(0.68,0.38,0.25), hash12(floor(bq))) : mix(vec3(0.33,0.29,0.27), vec3(0.45,0.38,0.34), hash12(floor(bq)));
            vec3 brDet = mix(srgb(vec3(0.58,0.56,0.53)), srgb(brTone), smoothstep(0.0, 0.011, mj));
            brick = mix(avgBr, brDet, detBrick);
            bumpH = mix(bumpH, smoothstep(0.0, 0.013, mj) * 0.72, wallM * detBrick);
          }
          bCol = mix(bCol, brick, wallM * 0.92); mRough = 0.88;
        } else if (resConc && yb2 > 0.25) {
          float cGrain = fbm(vec2(uvw.x * 0.55, yb2 * 0.45) + seed);
          float cLine = 0.0;
          if (det > 0.01) {
            vec2 cq = vec2(uvw.x / 1.4, yb2 / 1.15), cf = fract(cq);
            float cj = min(min(cf.x, 1.0 - cf.x) * 1.4, min(cf.y, 1.0 - cf.y) * 1.15);
            float tie = 1.0 - smoothstep(0.03, 0.055, length((cf - 0.5) * vec2(1.4, 1.15)));
            cLine = (0.20 * (1.0 - smoothstep(0.0, 0.018, cj)) + 0.16 * tie) * det;
            bumpH = mix(bumpH, smoothstep(0.0, 0.02, cj) * 0.35 - tie * 0.25, wallM * det);
          }
          bCol = mix(bCol, bCol * (0.90 + 0.16 * cGrain) * (1.0 - cLine), wallM); mRough = 0.86;
        } else if (resSiding && yb2 > 0.3) {
          if (det > 0.01) {
            float sf = fract(yb2 / 0.24);
            float sLine = 1.0 - smoothstep(0.0, 0.14, sf);
            bCol *= 1.0 - 0.14 * sLine * det * wallM;
            bumpH = mix(bumpH, (0.3 + 0.7 * sf) * 0.42, wallM * det);
          }
          mRough = 0.72;
        } else if (kamp && yTop < 8.8 && yb2 > 0.3) {
          float kw = hash11(seed * 47.3);
          if (kw < 0.30) {
            float bm = smoothstep(0.36, 0.52, fbm(vec2(uvw.x * 0.35, yb2 * 0.5) + seed * 3.1)) * (kw < 0.14 ? 1.0 : step(1.4, yb2));
            vec3 avgKB = mix(srgb(vec3(0.55,0.53,0.5)), srgb(vec3(0.615,0.34,0.225)), 0.84);
            vec3 brick = avgKB;
            if (detBrick > 0.01) {
              float row = floor(yb2 / 0.075); vec2 bq = vec2(uvw.x / 0.23 + 0.5 * mod(row, 2.0), yb2 / 0.075), bf = fract(bq); float mj = min(min(bf.x, 1.0 - bf.x) * 0.23, min(bf.y, 1.0 - bf.y) * 0.075);
              vec3 brD = mix(srgb(vec3(0.55,0.53,0.5)), srgb(mix(vec3(0.56,0.29,0.19), vec3(0.67,0.39,0.26), hash12(floor(bq)))), smoothstep(0.0, 0.012, mj));
              brick = mix(avgKB, brD, detBrick);
              bumpH = mix(bumpH, smoothstep(0.0, 0.014, mj) * 0.85, bm * wallM * detBrick);
            }
            bCol = mix(bCol, brick, bm * wallM); mRough = mix(mRough < 0.0 ? 0.88 : mRough, 0.96, bm);
          } else if (kw < 0.54) {
            float cm = step(kw < 0.40 ? 0.3 : 2.6, yb2);
            vec3 rawC = srgb(mix(vec3(0.52,0.52,0.51), vec3(0.61,0.60,0.58), fbm(vec2(uvw.x * 0.45, yb2 * 0.35) + seed)));
            bCol = mix(bCol, rawC, cm * wallM * 0.88); mRough = mix(mRough < 0.0 ? 0.88 : mRough, 0.94, cm);
          } else if (kw < 0.72 && yb2 > 2.9) {
            float plk = 0.0; vec3 wd = srgb(vec3(0.51, 0.395, 0.285));
            if (det > 0.01) {
              plk = (1.0 - smoothstep(0.0, 0.03, abs(fract(uvw.x / 0.28) - 0.5))) * det;
              vec3 wdDet = srgb(mix(vec3(0.46,0.35,0.25), vec3(0.56,0.44,0.32), hash11(floor(uvw.x / 0.28) + seed)));
              wd = mix(wd, wdDet, det) * (1.0 - 0.28 * plk);
              bumpH = mix(bumpH, (1.0 - plk) * 0.55, wallM * det);
            }
            bCol = mix(bCol, wd, wallM * 0.9); mRough = 0.86;
          }
        } else if (!ruko && !kamp && yTop > 8.0 && (sty < 0.5 || (sty > 2.5 && sty < 3.5))) {
          /* Cladding panel ACP anodized logam (komersial/mal/kantor modern) + sambungan batu travertine/granit ashlar (menara batu!) */
          float acpH = hash11(seed * 59.3);
          float acpB = step(0.58, acpH) * step(yTop, 42.0);
          if (acpB > 0.5) {
            float acpT = hash11(seed * 61.1);
            vec3 ac = acpT < 0.30 ? vec3(0.75, 0.77, 0.80)
                    : acpT < 0.58 ? vec3(0.83, 0.78, 0.70)
                    : acpT < 0.80 ? vec3(0.32, 0.36, 0.42)
                    : vec3(0.66, 0.58, 0.48);
            float seamA = 0.0, panelV = 0.98;
            if (det > 0.01) {
              vec2 pq = vec2(uvw.x / 1.22, yb2 / 2.44), pf = fract(pq);
              float pj = min(min(pf.x, 1.0 - pf.x), min(pf.y, 1.0 - pf.y));
              seamA = (1.0 - smoothstep(0.0, 0.022, pj)) * det;
              panelV = mix(0.98, 0.94 + 0.08 * hash12(floor(pq) + seed * 3.1), det);
              bumpH = mix(bumpH, smoothstep(0.0, 0.022, pj) * 0.38, wallM * det);
            }
            bCol = mix(bCol, srgb(ac) * panelV * (1.0 - 0.42 * seamA), wallM); mRough = 0.34; mMetal = 0.0;
          } else if (det > 0.01) {
            vec2 pq = vec2(uvw.x / 1.85, yb2 / 1.25), pf = fract(pq);
            float pj = min(min(pf.x, 1.0 - pf.x), min(pf.y, 1.0 - pf.y));
            float stVar = mix(1.0, 0.95 + 0.09 * hash12(floor(pq) + seed * 2.3), det * wallM);
            bCol *= stVar * (1.0 - 0.17 * (1.0 - smoothstep(0.0, 0.016, pj)) * det * wallM);
            bumpH -= (1.0 - smoothstep(0.0, 0.016, pj)) * 0.28 * wallM * det;
          }
        }
        if (kamp || ruko) bCol *= 1.0 - 0.16 * (1.0 - smoothstep(0.1, 0.9, yb2)) * smoothstep(0.35, 0.65, fbm(vec2(uvw.x * 0.3, seed)));
}
vec3 bldGlassTint(float seed, float glass) {
      float gt = hash11(seed * 41.3);
      vec3 cwTint = gt < 0.22 ? vec3(0.11,0.26,0.40)
                  : gt < 0.42 ? vec3(0.10,0.29,0.33)
                  : gt < 0.58 ? vec3(0.21,0.30,0.38)
                  : gt < 0.74 ? vec3(0.22,0.19,0.16)
                  : gt < 0.88 ? vec3(0.13,0.24,0.40)
                  : vec3(0.19,0.24,0.30);
      vec3 glassC = mix(vec3(0.058,0.082,0.112), cwTint, glass);
  return glassC;
}
/* Opaque-surface sun response of building-mat.js (roof glint + rim + wall sheen), raking light on
   sunlit walls, and the far-limit daytime window interior: one source for near and proxy. */
float bldOpaqueSpec(float isRoof, bool marbleS, float mMetal, float winMask, float spR, float fresRim, float hTop, float ndH,
                    float sunSide, float matSmooth, float lowSun, float spZ, float varDamp) {
  /* Native Three.js GGX already evaluates physical roof directSpecular; keep additive rim/sheen near-zero on roofs to prevent blown-out white roof slopes & hip caps! */
  float rimK = fresRim * sunSide * matSmooth * (isRoof > 0.5 ? 0.04 : (0.24 + 0.32 * hTop)) * (1.0 + lowSun * 0.75) * (0.60 + 0.40 * spZ) * (1.0 - uCel * 0.80) * varDamp;
  float roofTileSheen = (isRoof > 1.5 ? pow(ndH, mix(24.0, 56.0, matSmooth)) * (0.035 * matSmooth * matSmooth) * sunSide * (1.0 + lowSun * 0.45) * (0.55 + 0.45 * spZ) * (1.0 - uMoonK * 0.65) * (1.0 - uCel) * varDamp : 0.0);
  float wallSheen = pow(ndH, mix(8.0, 28.0, matSmooth)) * (0.06 + 0.24 * matSmooth + 0.22 * mMetal + (marbleS ? 0.20 : 0.0)) * (1.0 + lowSun * 0.55) * (1.0 - winMask) * (1.0 - step(0.5, isRoof)) * sunSide * (0.64 + 0.36 * spZ) * (1.0 - uMoonK * 0.58) * (1.0 - uCel) * varDamp;
  /* Selective HDR metallic/ACP & polished marble sun hotspot (crosses Kawase bloom uThr cleanly; zero bloom on matte concrete!) */
  float metMask = clamp(mMetal * 1.15 + (marbleS ? 0.45 : 0.0), 0.0, 1.0) * (1.0 - winMask) * (1.0 - step(0.5, isRoof));
  float metGlint = metMask > 0.05 ? (pow(ndH, mix(48.0, 118.0, matSmooth)) * 1.95 + pow(ndH, 20.0) * 0.36) * metMask * matSmooth * sunSide * (0.55 + 0.45 * spZ) * (1.0 - uMoonK * 0.65) * (1.0 - uCel) * varDamp : 0.0;
  float sheen = mix(.38, 1., max(metMask, smoothstep(.18, .64, matSmooth)));
  return spR + roofTileSheen + (rimK * .54 + wallSheen) * sheen + metGlint;
}
float bldRakingK(float isRoof, float winMask, float sunSide, float lowSun) {
  return sunSide * (1.0 - step(0.5, isRoof)) * (1.0 - winMask * 0.62) * (0.018 + 0.042 * lowSun) * (1.0 - uCel);
}
vec3 bldWindowDayAmb(float glass, float yTop, float glassSun) {
  return (vec3(0.24, 0.28, 0.33) + vec3(0.56, 0.53, 0.46) * ((glass > 0.5 || yTop > 24.0) ? 0.62 : 0.25)) * (0.45 + 0.55 * glassSun);
}
// Local facade UVs restart at every edge. Anchor the coarse lit bays in world space in both LODs.
vec2 bldMacroUV(vec3 world, vec3 n) {
  return vec2(abs(n.x) > abs(n.z) ? world.z : world.x, world.y);
}
vec3 bldMacroNight(float seed, float bKind, float hh, float stormS, vec2 uvw, vec2 fwUv, float cellX, float effFloor) {
          float _mOn = bKind > 1.5 && bKind < 2.5 ? 17.15 : (bKind < 0.5 ? 17.65 : 17.80);
          float _mOff = bKind > 1.5 && bKind < 2.5 ? 22.3 : (bKind < 0.5 ? 21.8 : 23.4);
          float _mSubuh = bKind > 2.5 ? smoothstep(28.35, 28.85, hh) * (1.0 - smoothstep(29.55, 29.85, hh)) * 0.55 : 0.0;
          float frac = max(max(smoothstep(_mOn, _mOn + 1.15, hh) * (1.0 - 0.72 * smoothstep(_mOff, _mOff + 3.2, hh)), _mSubuh), stormS * 0.86);
          vec2 mStep = vec2(max(cellX * 2.4, 6.0), max(effFloor * 1.5, 4.8));
          vec2 mCoord = vec2(uvw.x, uvw.y) / mStep;
          vec2 mFw = max(fwUv / mStep, vec2(1e-4));
          vec2 mCid = floor(mCoord);
          float mFloorBand = bldBoxPulse(mCoord.y - 0.02, 0.66, mFw.y);
          float mColBay = bldBoxPulse(mCoord.x - 0.01, 0.76, mFw.x);
          float nyqX = smoothstep(0.28, 0.72, mFw.x);
          float nyqY = smoothstep(0.28, 0.72, mFw.y);
          float nyqAll = max(nyqX, nyqY);
          float mRnd = hash12(mCid * 3.71 + seed * 11.3);
          float fRnd = hash11(mCid.y * 5.13 + seed * 7.9);
          float _mStag = max(
            smoothstep(_mOn + fRnd * 0.75, _mOn + fRnd * 0.75 + 0.12, hh) * (1.0 - smoothstep(_mOff + fRnd * 3.2, _mOff + fRnd * 3.2 + 0.25, hh)),
            smoothstep(0.12 + fRnd * 0.34, 0.34 + fRnd * 0.34, uStormDark) * 0.88
          );
          float cellLit = step(0.36, mRnd) * mix(mColBay, 0.74, nyqX) * max(_mStag, _mSubuh);
          float rowAvg = (0.44 + 0.52 * fRnd) * mix(mFloorBand, 0.68, nyqY) * frac;
          float mLit = mix(cellLit * mFloorBand, rowAvg, nyqAll * 0.82);
          vec3 mCol = mix(
            bKind < 0.5
              ? (mRnd > 0.38 ? vec3(0.84, 0.93, 1.0) : vec3(1.0, 0.84, 0.58))
              : (mRnd > 0.82 ? vec3(0.82, 0.92, 1.0) : mRnd > 0.55 ? vec3(1.0, 0.84, 0.54) : vec3(1.0, 0.64, 0.30)),
            vec3(1.00, 0.82, 0.52), nyqAll * 0.45
          );
          float farCap = mix(1.95, 1.55, nyqAll);
  float lobbyBoost = 1.0 + 0.45 * (1.0 - smoothstep(4.0, 8.5, uvw.y));
  float gain = mix(0.42, 1.55, smoothstep(0.0, 0.85, vBldgOcc.r)) * bldgOccAlive(vBldgOcc);
  return mCol * farCap * mLit * gain * lobbyBoost;
}
float bldDecorGain(vec4 occ) {
  return bldgOccAlive(occ) * mix(0.45, 1.22, clamp(max(occ.b * 1.15, occ.r * 0.85), 0.0, 1.0));
}
/* building-mat.js architectural night lights (crown line, vertical ribs, lobby band, uplight wash). */
vec3 bldDecorNight(float seed, float yTop, float ybN0, vec2 uvw, vec2 fwUv, float fwYb, bool ruko, float winMask, vec3 alb) {
        float _hhD = uHour < 12.0 ? uHour + 24.0 : uHour;
        float _dh = hash11(seed * 23.7 + 1.9);
        float _stDec = smoothstep(0.18 + _dh * 0.36, 0.42 + _dh * 0.36, uStormDark) * 0.85;
        float _crOn = 17.65 + _dh * 0.58, _crOff = 28.90 + hash11(seed * 6.3) * 0.85;
        float _crGate = max(smoothstep(_crOn, _crOn + 0.08, _hhD) * (1.0 - smoothstep(_crOff, _crOff + 0.10, _hhD)) * max(uNight, smoothstep(17.55, 18.10, _hhD) * (1.0 - smoothstep(29.60, 30.0, _hhD))), _stDec);
        float _lbOn = 17.18 + hash11(seed * 8.1) * 0.42, _lbOff = 22.80 + hash11(seed * 3.9) * 6.8;
        float _lbGate = max(smoothstep(_lbOn, _lbOn + 0.08, _hhD) * (1.0 - smoothstep(_lbOff, _lbOff + 0.12, _hhD)) * max(uNight, smoothstep(17.12, 17.85, _hhD) * (1.0 - smoothstep(29.65, 30.05, _hhD))), _stDec * 0.92);
        vec3 _decEm = vec3(0.0);
        if (_crGate > 0.005 || _lbGate > 0.005) {
          float _ybN = ybN0, _topD = yTop - uvw.y;
          vec3 _decCol = _dh < 0.42 ? vec3(1.0, 0.80, 0.46) : _dh < 0.70 ? vec3(0.95, 0.94, 0.88) : _dh < 0.88 ? vec3(0.45, 0.82, 1.0) : vec3(1.0, 0.62, 0.34);
          if (yTop > 18.0 && _dh < 0.86 && _crGate > 0.005) {
            float _cw = max(0.54, fwYb * 1.5);
            float _crownL = (1.0 - smoothstep(_cw * 0.30, _cw * 1.25, abs(_topD - 0.55))) * min(1.0, 0.54 / _cw) * (1.0 - winMask * 0.4);
            _decEm += _decCol * _crownL * _crGate * (yTop > 45.0 ? 1.04 : 0.78);
          }
          if (yTop > 32.0 && hash11(seed * 41.9) < 0.52 && _ybN > 6.0 && _topD > 1.2 && _crGate > 0.005) {
            float _vx = abs(fract(uvw.x / 18.0 + seed * 0.13) - 0.5);
            float _vFw = fwUv.x / 18.0;
            float _vw = max(0.016, _vFw * 1.4);
            float _vRib = (1.0 - smoothstep(_vw * 0.45, _vw * 1.35, _vx)) * min(1.0, 0.016 / _vw) * (1.0 - smoothstep(0.18, 0.55, fwUv.x));
            _decEm += _decCol * _vRib * _crGate * 0.68 * (1.0 - winMask * 0.5);
          }
          if ((ruko || yTop > 14.0) && _ybN > 0.2 && _ybN < 4.2 && _lbGate > 0.005) {
            float _lw = max(0.38, fwYb * 1.5);
            float _lob = (1.0 - smoothstep(0.0, _lw, abs(_ybN - 3.45))) * min(1.0, 0.38 / _lw) * 0.65 + (1.0 - smoothstep(0.2, 3.8, _ybN)) * 0.18;
            _decEm += vec3(1.0, 0.78, 0.48) * _lob * _lbGate * (1.0 - winMask * 0.5) * (ruko ? 0.78 : 0.56);
          }
          if (yTop > 20.0 && (1.0 - winMask) > 0.5 && _crGate > 0.005) {
            float _upG = exp(-_ybN / 7.5) * 0.14 + exp(-max(_topD, 0.0) / 4.5) * 0.12;
            _decEm += alb * _decCol * _upG * _crGate * 0.30;
          }
        }
  return min(_decEm, vec3(1.08));
}
`;
