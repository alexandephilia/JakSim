import { injectSurface, SURFACE_REALISM } from '../arch/surface-realism.js';
import { buildImmanuel, IMMANUEL_HOST } from './immanuel-gambir.js';
import { createLandmarkBatches, DETAIL_CELL_M } from './landmark-batches.js';
import { attributePages } from '../attribute-pages.js';
import { MINIATURE_BUILDING_GLSL, MINIATURE_MATERIAL_PILOT } from '../arch/miniature-material-pilot.js';
import { createLandmarkInputs } from './landmark-inputs.js';
import * as THREE from 'three';
import { MATERIAL_METRIC_GLSL, MATERIAL_METRIC_PILOT } from '../arch/material-metric.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { quantizeMobileGeometry } from '../tile-stream-manager.js';
import { createTectonicGrammar } from './tectonic-grammar.js';
import {
  offR as kernelOffR,
  safeInset as kernelSafeInset,
  chamferRing as kernelChamferRing,
  dominantWallAngle as kernelDominantWallAngle,
  safeRoofBox as kernelSafeRoofBox,
  tubeBetween,
  cachedBoxGeometry,
  cachedCylinderGeometry,
} from '../arch/tectonic-kernel.js';
import { createGeoAuditSession } from '../arch/geo-audit.js';
import { cleanFaceGroups, inferSemanticRoleRank } from '../arch/face-dedup.js';
import { createFaceStream, runFlush } from '../arch/face-stream.js';
import { registerWalkSurface, registerWorldObstacleBox, OBS_WALL, OBS_PROP } from '../../sim/local-crowd-nav.js';
import { ensureWorldSimRegistry } from '../arch/world-sim-registry.js';

// Standard landmark materials sample these maps through Three's per-texture UV channel.
const UV_MAPS = ['map', 'alphaMap', 'aoMap', 'lightMap', 'bumpMap', 'normalMap', 'displacementMap', 'emissiveMap', 'metalnessMap', 'roughnessMap'];
const UV_NAMES = ['uv', 'uv1', 'uv2', 'uv3'];
function sampledUVMask(mat) {
  let mask = 0;
  for (const key of UV_MAPS) if (mat[key]) mask |= 1 << mat[key].channel;
  return mask;
}

export async function initLandmarkToolkit(ctx) {
  const {
    BID, FT, GPU, LATTICE, Qd, REC, areaR, centroid, goldM, hoverable, loaderSet, marble, monasPlazaMat, orient, patch, pts2, rep, scene, setMeta, tick0
  } = ctx;
const spireM = patch(new THREE.MeshStandardMaterial({ color: 0x454a50, roughness: 0.42, metalness: 0.72 }), 'spire', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    { vec4 sp = sampleWallPBR(vec2(vWPos.x + vWPos.z, vWPos.y) * 0.45, 0.0);
      diffuseColor.rgb *= (0.9 + 0.14 * sp.b) * (1.0 - 0.20 * wetAt(vWPos.xz)); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(0.32 + 0.24 * sampleWallPBR(vec2(vWPos.x + vWPos.z, vWPos.y) * 0.45, 0.0).a, 0.14, wetAt(vWPos.xz) * 0.72);`); });
// rangka besi berongga: pola belah ketupat di ruang dunia dengan Nyquist smoothstep aperture close (bebas binary discard pop saat zoom out!)
const LATTICE_F = `float lattCov(vec3 p, out float lFw, out float openK){ vec2 q = vec2(p.y * 1.1 + (p.x + p.z) * 0.9, p.y * 1.1 - (p.x - p.z) * 0.9); vec2 fw2 = fwidth(q); lFw = max(fw2.x, fw2.y); openK = 1.0 - smoothstep(0.10, 0.24, lFw); float cutX = 0.13 + (1.0 - openK) * 0.38; float cutY = 0.07 + (1.0 - openK) * 0.94; vec2 f = abs(fract(q) - 0.5); return (min(f.x, f.y) < cutX || fract(p.y * 0.45) < cutY) ? 1.0 : 0.0; }`;
const latticeM = patch(new THREE.MeshStandardMaterial({ color: 0x3e444a, roughness: 0.4, metalness: 0.75, side: THREE.DoubleSide }), 'lattice', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, 'void main() {', LATTICE_F + '\nvoid main() {');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float _lFw = 0.0, _lOpen = 1.0; if (lattCov(vWPos, _lFw, _lOpen) < 0.5) discard;');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.78, 1.0, _lOpen);'); });
const katLatticeM = patch(new THREE.MeshStandardMaterial({ color: 0xf1efe7, roughness: 0.34, metalness: 0.36, side: THREE.DoubleSide }), 'katLattice', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, 'void main() {', LATTICE_F + '\nvoid main() {');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float _lFw = 0.0, _lOpen = 1.0; if (lattCov(vWPos, _lFw, _lOpen) < 0.5) discard;');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.80, 1.0, _lOpen);');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * vec3(1.15, 0.96, 0.72) * 0.45;'); });
const latticeD = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'latticeD', sh => {
  sh.fragmentShader = rep(sh.fragmentShader, 'void main() {', LATTICE_F + '\nvoid main() {'); sh.fragmentShader = rep(sh.fragmentShader, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float _lFw = 0.0, _lOpen = 1.0; if (lattCov(vWPos, _lFw, _lOpen) < 0.5) discard;'); });
/* ---------- material PBR landmark & toolkit ornamen arsitektural (ORN) ---------- */
function projectRoofMeters(sh, flatScale = "0.55", pitchScale = "0.44") {
  // A derivative normal rotates the tile grid during camera motion at city-scale coordinates.
  sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vRoofMeters;');
  sh.vertexShader = rep(sh.vertexShader, '#include <fog_vertex>', `#include <fog_vertex>
    vec3 roofN = objectNormal;
    #ifdef USE_INSTANCING
      mat3 roofM = mat3(instanceMatrix);
      roofN /= max(vec3(dot(roofM[0],roofM[0]),dot(roofM[1],roofM[1]),dot(roofM[2],roofM[2])),vec3(1e-9));
      roofN = roofM * roofN;
    #endif
    mat3 roofModel = mat3(modelMatrix);
    roofN /= max(vec3(dot(roofModel[0],roofModel[0]),dot(roofModel[1],roofModel[1]),dot(roofModel[2],roofModel[2])),vec3(1e-9));
    vec3 worldN = roofModel * roofN;
    vec3 nRoof = length(worldN) > 1e-6 ? normalize(worldN) : vec3(0.,1.,0.);
    if (nRoof.y < 0.) nRoof = -nRoof;
    float slope = length(nRoof.xz);
    vRoofMeters = vWPos.xz * ${flatScale};
    if (slope > .08) {
      vec2 down = nRoof.xz / slope;
      // Unit axes along eaves and down the pitch. Equal courses on opposite faces.
      vRoofMeters = vec2(dot(vWPos.xz,vec2(-down.y,down.x)),
                         dot(vWPos.xz,down)*nRoof.y - vWPos.y*slope) * ${pitchScale};
    }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vRoofMeters;');
}
const tileM = patch(new THREE.MeshStandardMaterial({ color: 0x914c34, roughness: 0.76, shadowSide: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 }), 'tileLM', sh => { hoverable(sh); injectSurface(sh); projectRoofMeters(sh, '1.0', '1.0');
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    vec2 tUv = vRoofMeters * 0.62;
    float _tRate = max(length(dFdx(tUv)), length(dFdy(tUv)));
    #ifdef MOBILE_SHADER
    vec4 tp = sampleWallPBR(tUv, 0.0);
    tp = mix(vec4(0.515, 0.505, 0.939, 0.616), tp, 1.0 - smoothstep(0.18, 0.62, _tRate));
    #else
    vec4 tp = sampleTilePBR(tUv, 0.0);
    tp = mix(vec4(0.501, 0.500, 0.832, 0.655), tp, 1.0 - smoothstep(0.18, 0.62, _tRate));
    #endif
    float tClose = smoothstep(1.6, 7.0, uZoom);
    float _tCourseF = 1.0 - smoothstep(0.22, 0.50, _tRate * 2.4);
    float _tCourse = mix(0.24, 1.0 - smoothstep(0.0, 0.24, abs(fract(tUv.y * 2.1) - 0.5)), _tCourseF);
    float _tPan = mix(0.18, 1.0 - smoothstep(0.0, 0.18, abs(fract(tUv.x * 2.4 + 0.5 * floor(tUv.y * 2.1)) - 0.5)), _tCourseF);
    float _tMottle = 0.90 + 0.18 * vnoise(vWPos.xz * 0.28 + 3.1) * (0.72 + 0.28 * vnoise(vWPos.xz * 1.15));
    diffuseColor.rgb *= (0.76 + 0.30 * tp.b) * _tMottle * (1.0 - 0.14 * _tCourse - 0.07 * _tPan) * (1.0 - 0.28 * wetAt(vWPos.xz));
    #ifdef JAKSIM_SURFACE_REALISM
    float _srTileRel=0., _srTileR=tp.a;
    jsSurfaceRoof(tUv/.62,0.41,_tRate/.62,tp,true,diffuseColor.rgb,_srTileRel,_srTileR);
    tp.r+=_srTileRel; tp.a=_srTileR;
    #endif`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float tB = tp.r * 0.72 + tp.g * 0.28 - 0.18 * _tCourse - 0.08 * _tPan; float tk = 0.085 * (0.55 + 0.70 * tClose) * (1.0 - smoothstep(0.025, 0.13, _tRate));
      normal = bumpN(-vViewPosition, normal, clamp(vec2(dFdx(tB), dFdy(tB)), vec2(-0.24), vec2(0.24)) * tk * 11.0, faceDirection); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(0.64 + 0.24 * tp.a, 0.16, wetAt(vWPos.xz) * 0.80);`); });
const stoneLM = patch(new THREE.MeshStandardMaterial({ color: 0xcbc7be, roughness: 0.80, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 }), 'stoneLM', sh => { hoverable(sh); injectSurface(sh);
  /* plester "batu alam" Katedral, kerb & umpak Monas: 2D slab seams di bidang datar + ashlar di dinding + micro-bump & patina */
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    vec3 _sRawN = cross(dFdx(vWPos), dFdy(vWPos));
    vec3 _sFaceN = length(_sRawN) > 1e-6 ? normalize(_sRawN) : vec3(0.0, 1.0, 0.0);
    float _sHoriz = smoothstep(0.55, 0.85, abs(_sFaceN.y));
    vec2 sUv = _sHoriz > 0.5 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y);
    vec2 _sPuv = sUv * 0.42;
    float _sRate = max(length(dFdx(_sPuv)), length(dFdy(_sPuv)));
    vec4 sp = mix(vec4(0.515, 0.505, 0.939, 0.616), sampleWallPBR(_sPuv, 0.0), 1.0 - smoothstep(0.085, 0.300, _sRate));
    float sClose = smoothstep(1.2, 6.5, uZoom);
    float _sGrain = vnoise(sUv * 3.2) * 0.55 + vnoise(sUv * 8.4) * 0.45;
    float _sPatina = vnoise(vWPos.xz * 0.14 + vWPos.y * 0.25) * 0.65 + vnoise(vWPos.xz * 0.52) * 0.35;
    float sBump = sp.r * 0.42 + sp.g * 0.38 * sClose + _sGrain * 0.32;
    #ifdef JAKSIM_SURFACE_REALISM
    if(_sHoriz < .20){
      // Ashlar stone in this owner; preserve the historical colour and existing joints. No artificial paint patches.
      sBump+=.16*(sp.r-.5);
      diffuseColor.rgb*=1.-.23*clamp((1.-sp.b)*1.7,0.,1.)*(1.-_sHoriz);
    }
    #endif
    { vec2 g = _sHoriz > 0.5 ? (vWPos.xz / 1.45) : vec2((vWPos.x + vWPos.z) / 1.4 + 0.5 * floor(vWPos.y / 0.7), vWPos.y / 0.7);
      vec2 f = abs(fract(g) - 0.5); vec2 w = fwidth(g) + 1e-4;
      float ln = smoothstep(0.47 - w.y * 1.4, 0.5, f.y) + smoothstep(0.47 - w.x * 1.4, 0.5, f.x) * (_sHoriz > 0.5 ? 1.0 : 0.6);
      float gFade = 1.0 - smoothstep(0.16, 0.42, max(w.x, w.y));
      float slabVar = 0.93 + 0.11 * hash12(floor(g));
      sBump -= 0.42 * clamp(ln, 0.0, 1.0) * gFade;
      diffuseColor.rgb *= slabVar * (1.0 - 0.16 * clamp(ln, 0.0, 1.0) * gFade) * (0.88 + 0.16 * sp.b) * (0.91 + 0.14 * _sGrain) * (0.92 + 0.14 * _sPatina) * (1.0 - 0.24 * wetAt(vWPos.xz)); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float sk = 0.078 * (0.45 + 0.85 * sClose) * (1.0 - smoothstep(0.06, 0.22, max(fwidth(sUv.x), fwidth(sUv.y))));
      normal = bumpN(-vViewPosition, normal, clamp(vec2(dFdx(sBump), dFdy(sBump)), vec2(-0.24), vec2(0.24)) * sk * 12.0, faceDirection); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(0.70 + 0.20 * sp.a + 0.08 * (1.0 - _sPatina), 0.18, wetAt(vWPos.xz) * 0.76);`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * floodLight(normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWPos, diffuseColor.rgb);'); });
const roofLM = patch(new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.84, metalness: 0.08, shadowSide: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 }), 'roofLM', sh => { hoverable(sh);
  projectRoofMeters(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    vec2 rUv = vRoofMeters;
    float _rRate = max(length(dFdx(rUv)), length(dFdy(rUv)));
    #ifdef MOBILE_SHADER
    vec4 rp = sampleWallPBR(rUv, 0.0);
    rp = mix(vec4(0.515, 0.505, 0.939, 0.616), rp, 1.0 - smoothstep(0.18, 0.62, _rRate));
    #else
    vec4 rp = sampleTilePBR(rUv, 1.0);
    rp = mix(vec4(0.509, 0.501, 0.896, 0.524), rp, 1.0 - smoothstep(0.18, 0.62, _rRate));
    #endif
    float rClose = smoothstep(1.3, 6.5, uZoom);
    float _rSeam = mix(0.16, 1.0 - smoothstep(0.0, 0.16, abs(fract(rUv.x * 2.2) - 0.5)), 1.0 - smoothstep(0.22, 0.50, _rRate * 2.2));
    float _rMottle = 0.90 + 0.16 * vnoise(vWPos.xz * 0.24 + 5.7);
    diffuseColor.rgb *= (0.72 + 0.30 * rp.b) * _rMottle * (1.0 - 0.11 * _rSeam) * (1.0 - 0.26 * wetAt(vWPos.xz));`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float rB = rp.r * 0.78 + rp.g * 0.22 - 0.14 * _rSeam; float rk = 0.095 * (0.52 + 0.70 * rClose) * (1.0 - smoothstep(0.025, 0.13, _rRate));
      normal = bumpN(-vViewPosition, normal, clamp(vec2(dFdx(rB), dFdy(rB)), vec2(-0.24), vec2(0.24)) * rk * 11.0, faceDirection); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(0.74 + 0.18 * rp.a, 0.18, wetAt(vWPos.xz) * 0.78);`); });
const woodLM = patch(new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.72, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 }), 'woodLM', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    { vec4 wp = sampleWallPBR(vec2((vWPos.x + vWPos.z) * 0.7, vWPos.y * 1.8), 0.0);
      diffuseColor.rgb *= (0.86 + 0.22 * wp.b) * (1.0 - 0.24 * wetAt(vWPos.xz)); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(0.62 + 0.22 * sampleWallPBR(vec2(vWPos.x + vWPos.z, vWPos.y) * 0.7, 0.0).a, 0.20, wetAt(vWPos.xz) * 0.72);`); });
const lampLM = patch(new THREE.MeshStandardMaterial({ color: 0xfff1cf, roughness: 0.22, emissive: 0xffc66b, emissiveIntensity: 0.08 }), 'lampLM', sh => { hoverable(sh);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance += vec3(3.1, 2.05, 0.88) * (0.05 + 2.85 * uNight);`); });
const stallLM = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.02 }), 'stallLM', sh => { hoverable(sh);
  /* Vertex-colored landmark surfaces (Monas lawn beds, pelataran dark tiles, terracotta walks, reliefs):
     true 2D XZ organic turf tuft/thatch/bump on green horizontal beds + weathered stone paving/joints on hard horizontal slabs! */
  sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
    vec3 _stRawN = cross(dFdx(vWPos), dFdy(vWPos));
    vec3 _stN = length(_stRawN) > 1e-6 ? normalize(_stRawN) : vec3(0.0, 1.0, 0.0);
    float _stHoriz = smoothstep(0.42, 0.80, abs(_stN.y));
    float _stIsVeg = smoothstep(0.015, 0.065, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
    vec2 _stUv = _stHoriz > 0.5 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y);
    float _stBump = 0.5;
    float _stRough = 0.82;
    if (_stHoriz > 0.5 && _stIsVeg > 0.15) {
      vec2 _stRot = mat2(0.80, -0.60, 0.60, 0.80) * vWPos.xz;
      float _stClump = vnoise(vWPos.xz * 0.22 + 3.1) * 0.55 + vnoise(vWPos.xz * 0.58 + 7.4) * 0.45;
      float _stTuft = vnoise(vWPos.xz * 2.15) * 0.45 + vnoise(_stRot * 4.8) * 0.35 + vnoise(vWPos.xz * 9.6) * 0.20;
      float _stThatch = smoothstep(0.56, 0.84, vnoise(vWPos.xz * 0.34 + 13.7) * 0.60 + _stClump * 0.40);
      float _stSoil = smoothstep(0.66, 0.90, vnoise(_stRot * 0.82 + 2.5)) * 0.24;
      vec3 _stBase = diffuseColor.rgb * mix(0.74, 1.18, _stClump) * (0.76 + 0.44 * _stTuft);
      _stBase = mix(_stBase, vec3(0.11, 0.10, 0.045), _stThatch * 0.34);
      _stBase = mix(_stBase, vec3(0.065, 0.052, 0.032), _stSoil);
      diffuseColor.rgb = mix(diffuseColor.rgb, _stBase, _stIsVeg) * (1.0 - 0.18 * wetAt(vWPos.xz));
      _stBump = _stTuft * 0.80 + _stClump * 0.20;
      _stRough = 0.88 + 0.08 * (1.0 - _stTuft);
    } else if (_stHoriz > 0.5) {
      vec4 kp = sampleWallPBR(_stUv * 0.36, 0.0);
      vec2 _stG = vWPos.xz / 1.85;
      vec2 _stF = abs(fract(_stG) - 0.5), _stW = fwidth(_stG) + 1e-4;
      float _stLn = max(smoothstep(0.46 - _stW.x * 1.4, 0.5, _stF.x), smoothstep(0.46 - _stW.y * 1.4, 0.5, _stF.y)) * (1.0 - smoothstep(0.22, 0.52, max(_stW.x, _stW.y)));
      float _stTile = 0.91 + 0.14 * hash12(floor(_stG));
      float _stGr = vnoise(vWPos.xz * 2.8) * 0.55 + vnoise(vWPos.xz * 7.5) * 0.45;
      float _stPat = 0.90 + 0.18 * vnoise(vWPos.xz * 0.16 + 4.2);
      diffuseColor.rgb *= _stTile * _stPat * (0.86 + 0.22 * _stGr) * (0.90 + 0.14 * kp.b) * (1.0 - 0.18 * _stLn) * (1.0 - 0.24 * wetAt(vWPos.xz));
      _stBump = kp.r * 0.45 + _stGr * 0.45 - _stLn * 0.45;
      _stRough = 0.72 + 0.20 * kp.a + 0.06 * _stLn;
    } else {
      vec4 kp = sampleWallPBR(_stUv * 0.42, 0.0);
      diffuseColor.rgb *= (0.89 + 0.18 * kp.b) * (1.0 - 0.20 * wetAt(vWPos.xz));
      _stBump = kp.r * 0.6 + kp.g * 0.4;
      _stRough = 0.74 + 0.18 * kp.a;
    }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float _stK = (_stHoriz > 0.5 && _stIsVeg > 0.15 ? 0.13 : 0.08) * (1.0 - smoothstep(0.10, 0.42, max(fwidth(_stUv.x), fwidth(_stUv.y))));
      normal = bumpN(-vViewPosition, normal, clamp(vec2(dFdx(_stBump), dFdy(_stBump)), vec2(-0.28), vec2(0.28)) * _stK * 14.0, faceDirection); }`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    roughnessFactor = mix(_stRough, mix(0.20, 0.64, _stIsVeg), wetAt(vWPos.xz) * 0.72);`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    metalnessFactor *= (1.0 - _stIsVeg);`);
  sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uNight * floodLight(normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWPos, diffuseColor.rgb) * (0.7 * (1.0 - _stIsVeg * 0.55));'); });
/* kaca jendela dielektrik PBR (1 shared WebGL program via uGlassGlow uniform instead of 3 duplicate programs!) */
const glassLM = (col, glow, _key) => {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: MINIATURE_MATERIAL_PILOT ? 0.135 : 0.08, metalness: MINIATURE_MATERIAL_PILOT ? 0 : 0.10, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.0 });
  m.userData.uni = { uGlassGlow: { value: new THREE.Vector3(glow[0], glow[1], glow[2]) } };
  return patch(m, 'glassLM_shared', sh => {
    hoverable(sh);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nuniform vec3 uGlassGlow;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uNight * uGlassGlow * (0.75 + 0.25 * hash11(floor(vWPos.x * 0.7) + floor(vWPos.z * 0.7) * 17.0 + floor(vWPos.y * 0.4) * 5.0));`);
  });
};
const winIstana = glassLM(0x222c29, [1.65, 1.15, 0.58], 'winIst'), winKat = glassLM(0x1b253a, [1.45, 0.8, 1.05], 'winKat'), winIsq = glassLM(0x343634, [1.35, 1.05, 0.68], 'winIsq');
const _rangkaDepthMatShared = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'rkDepth', sh => {
  sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aRkFade;');
  sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
    float _rkF = smoothstep(aRkFade.w * 0.85, aRkFade.w * 1.48, uPpm);
    if (_rkF < 0.999) {
      transformed += aRkFade.xyz * (1.0 - _rkF);
    }`);
  sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_rkF < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
    #include <logdepthbuf_vertex>`);
});
/* Unified vertex-colored archSolidPBR material: collapses ~1,800+ separate solid landmark draw calls into 1 mesh per 640m cell (0 extra programs!) */
const _archSolidMergedBase = (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.60, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 });
  m.userData.hasArchPBR = true;
  m.userData.uni = { uRkEnable: { value: 0.0 } };
  return patch(m, 'archSolidMerged', sh => {
    injectSurface(sh);
    hoverable(sh);
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aArchM;\nvarying vec4 vArchM;\nvarying vec3 vAsWN;');
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\n${MINIATURE_BUILDING_GLSL}`);
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 _asN0 = mat3(modelMatrix) * objectNormal;
      vAsWN = dot(_asN0, _asN0) > 1e-8 ? normalize(_asN0) : vec3(0.0, 1.0, 0.0);`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvArchM = aArchM;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec4 vArchM;\nvarying vec3 vAsWN;${MATERIAL_METRIC_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec3 _asWN = dot(vAsWN, vAsWN) > 1e-8 ? normalize(vAsWN) : vec3(0.0, 1.0, 0.0);
      float _asRoof = smoothstep(0.65, 0.88, abs(_asWN.y));
      vec3 _asDx = dFdx(vWPos), _asDy = dFdy(vWPos);
      float _asFw = sqrt(max(dot(_asDx, _asDx), dot(_asDy, _asDy)));
      float _asDet = 1.0 - smoothstep(0.75, 2.40, _asFw);
      float _asMacro = 1.0 - smoothstep(1.40, 4.20, _asFw);
      vec4 _asP = vec4(0.5, 0.5, 0.84, 0.5);
      float _asDrip = 0.0, _asSplash = 0.0;
      ${MATERIAL_METRIC_PILOT ? `vec3 _asMetricN = mmSurfaceNormal(_asDx, _asDy, _asWN);
      vec2 _asWallM = mmWallMeters(vWPos, _asMetricN);
      vec2 _asUv = (_asRoof > 0.5 ? mmRoofMeters(vWPos, _asMetricN) : _asWallM) * vArchM.x;`
        : `vec2 _asUv = _asRoof > 0.5 ? vWPos.xz * vArchM.x : vec2(vWPos.x + vWPos.z, vWPos.y) * vArchM.x;`}
      float _asUvRate = max(length(dFdx(_asUv)), length(dFdy(_asUv))) * 1.75;
      if (_asDet > 0.01) {
        _asP = mix(vec4(0.515, 0.505, 0.939, 0.616), sampleWallPBR(_asUv * 1.75, 0.0), 1.0 - smoothstep(0.085, 0.300, _asUvRate));
        if (_asRoof < 0.90) {
          float _asDn = vnoise(vec2(${MATERIAL_METRIC_PILOT ? '_asWallM.x' : '(vWPos.x + vWPos.z)'} * 0.45, vWPos.y * 0.09)) * 0.62 + vnoise(vec2(${MATERIAL_METRIC_PILOT ? '_asWallM.x' : '(vWPos.x + vWPos.z)'} * 0.90, vWPos.y * 0.19)) * 0.38;
          _asDrip = smoothstep(0.42, 0.82, _asDn) * (1.0 - _asRoof) * _asDet;
          _asSplash = (1.0 - smoothstep(0.15, 2.35, max(vWPos.y, 0.0))) * (1.0 - _asRoof) * _asDet;
        }
      }
      float _asBaseY = max(vWPos.y, 0.0);
      float _asCrevice = mix(0.58, 1.0, smoothstep(0.0, 0.52, _asBaseY));
      float _asGrnd = mix(0.80, 1.0, 1.0 - exp(-_asBaseY / 5.4)) * _asCrevice;
      float _asPlinthSkirt = (1.0 - smoothstep(0.08, 0.72, _asBaseY)) * (1.0 - _asRoof) * (1.0 - uCel);
      float _asSlabAO = 1.0;
      float _asPlazaTile = 1.0;
      if (_asRoof > 0.5 && vWPos.y < 1.35 && uCel < 0.5) {
        float _asGao = sampleAO2D(mapUV(vWPos));
        float _asSlabC = 1.0 - smoothstep(0.14, 0.72, _asGao);
        _asSlabAO = mix(1.0, 0.60, _asSlabC * (1.0 - smoothstep(0.65, 1.35, vWPos.y)));
        /* Material-class aware landmark ground texturing (ZERO granite paver grids on turf, dirt/gravel, or asphalt yards!) */
        float _asLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        bool _isTurfSlab  = (diffuseColor.g > diffuseColor.r * 1.12 && diffuseColor.g > diffuseColor.b * 1.18);
        bool _isEarthSlab = (!_isTurfSlab && diffuseColor.r > diffuseColor.b * 1.16 && diffuseColor.g > diffuseColor.b * 1.04 && vArchM.y > 0.84);
        bool _isAsphSlab  = (!_isTurfSlab && !_isEarthSlab && _asLum < 0.14 && abs(diffuseColor.r - diffuseColor.b) < 0.025 && vArchM.y > 0.78);
        float _plBroad = vnoise(vWPos.xz * 0.14 + 2.1) * 0.55 + vnoise(vWPos.xz * 0.42 - 4.7) * 0.45;
        if (_isTurfSlab) {
          vec2 _tR1 = mat2(0.80, -0.60, 0.60, 0.80) * vWPos.xz;
          vec2 _tR2 = mat2(0.60, 0.80, -0.80, 0.60) * vWPos.xz;
          float _tgClump = vnoise(_tR1 * 0.20 + 3.0) * 0.55 + vnoise(_tR2 * 0.48 - 1.7) * 0.45;
          float _tgTuft  = vnoise(_tR1 * 4.4) * 0.44 + vnoise(_tR2 * 13.5) * 0.36 + vnoise(vWPos.xz * 24.0) * 0.20;
          float _tgThatch = smoothstep(0.48, 0.84, vnoise(vWPos.xz * 0.11 + 6.2) * 0.60 + _tgClump * 0.40);
          float _tgSoil = (1.0 - smoothstep(0.36, 0.78, _asGao)) * smoothstep(0.38, 0.82, _tgClump) * 0.34;
          /* Shift synthetic landmark green toward realistic chlorophyll olive + warm dry thatch + shaded root earth */
          diffuseColor.rgb *= vec3(1.06, 0.92, 0.86);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.24, 1.08, 0.74), _tgThatch * 0.34);
          diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.20, 0.18, 0.13)), _tgSoil);
          _asPlazaTile = (0.80 + 0.34 * _tgClump) * mix(1.0, 0.80 + 0.40 * _tgTuft, _asDet);
        } else if (_isEarthSlab) {
          float _egPeb = vnoise(vWPos.xz * 3.8 + 1.3) * 0.55 + vnoise(vWPos.xz * 9.5) * 0.45;
          float _egRut = smoothstep(0.38, 0.80, _plBroad);
          _asPlazaTile = (0.84 + 0.26 * _plBroad) * mix(1.0, 0.84 + 0.30 * _egPeb, _asDet) * mix(1.0, 0.78, _egRut * 0.55);
        } else if (_isAsphSlab) {
          float _agGr = vnoise(vWPos.xz * 6.8) * 0.60 + vnoise(vWPos.xz * 2.4 + 4.1) * 0.40;
          float _agWear = smoothstep(0.36, 0.80, _plBroad);
          _asPlazaTile = (0.88 + 0.20 * _plBroad) * mix(1.0, 0.88 + 0.22 * _agGr, _asDet) * mix(1.0, 0.84, _agWear * 0.50);
        } else {
          /* Fine 0.50 m Jakarta andesite/granite running-bond pavers + dirty grout + rain/foot-traffic stains + stone speckle */
          float _plSz = 0.50;
          float _plRow = floor(vWPos.z / _plSz);
          vec2 _plUv = vec2(vWPos.x / _plSz + 0.5 * mod(_plRow, 2.0), vWPos.z / _plSz);
          vec2 _plCell = fract(_plUv);
          float _plJ = min(min(_plCell.x, 1.0 - _plCell.x), min(_plCell.y, 1.0 - _plCell.y));
          float _plStain = smoothstep(0.42, 0.84, _plBroad);
          float _plGrain = 0.91 + 0.16 * vnoise(vWPos.xz * 12.5);
          float _plTileVar = 0.91 + 0.16 * hash12(floor(_plUv));
          float _plGro = 1.0 - (0.11 + 0.09 * _plStain) * (1.0 - smoothstep(0.0, 0.024 + _asFw / _plSz, _plJ)) * _asDet;
          _asPlazaTile = _plTileVar * _plGrain * mix(1.0, 0.76, _plStain * 0.65) * _plGro;
        }
      }
      float _asBev = uZoom > 0.55 ? archBevelMask(_asWN, uZoom) : 0.0;
      vec4 _asWl = (uRainOn >= 0.005 || uWet >= 0.005 || uOvercast >= 0.50) ? sampleWeatherLUT(vWPos.xz) : vec4(0.0);
      float _asWet = (uRainOn < 0.005 && uWet < 0.005 && uOvercast < 0.50) ? 0.0 : (uWeatherLUTOn > 0.5 ? _asWl.g : wetAt(vWPos.xz));
      float _asMetal = clamp((fract(vArchM.w * 0.5) * 2.0 - 0.05) / 0.90, 0.0, 1.0);
      float _asFlood = floor(vArchM.w * 0.5) * 0.01;
      #ifdef JAKSIM_SURFACE_REALISM
      _asFlood=mod(floor(vArchM.w*.5),256.)*.01;
      #endif
      float _asSl = length(_asWN.xz);
      float _asPitch = smoothstep(0.20, 0.34, _asWN.y) * (1.0 - smoothstep(0.992, 0.998, _asWN.y)) * smoothstep(0.06, 0.11, _asSl) * (1.0 - step(0.45, _asMetal));
      float _asWarmClay = step(diffuseColor.b * 1.38, diffuseColor.r) * step(diffuseColor.g * 1.18, diffuseColor.r);
      float _asFlatClay = step(0.992, _asWN.y) * step(3.5, vWPos.y) * (1.0 - step(0.45, _asMetal)) * _asWarmClay;
      float _asFlatDeck = step(0.992, _asWN.y) * step(3.5, vWPos.y) * (1.0 - step(0.45, _asMetal)) * (1.0 - _asWarmClay);
      float _asMaxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
      vec2 _asRUv = _asFlatClay > 0.5 ? vWPos.xz * 0.50 : vWPos.xz * 0.22;
      float _asRCell = _asFlatClay > 0.5 ? 0.0 : 3.0;
      if (_asPitch > 0.01) {
        vec2 _asDn2 = _asWN.xz / max(_asSl, 1e-4);
        vec2 _asEv2 = vec2(-_asDn2.y, _asDn2.x);
        vec3 _asDn3 = normalize(vec3(_asDn2.x * _asWN.y, -_asSl, _asDn2.y * _asWN.y));
        _asRUv = ${MATERIAL_METRIC_PILOT ? 'mmRoofMeters(vWPos, _asMetricN)' : 'vec2(dot(vWPos, vec3(_asEv2.x, 0.0, _asEv2.y)), dot(vWPos, _asDn3))'} * 0.50;
        _asRCell = diffuseColor.r > diffuseColor.b * 1.15 ? 0.0 : 1.0;
      }
      float _asRRate = max(length(dFdx(_asRUv)), length(dFdy(_asRUv)));
      float _asRW = max(_asPitch, max(_asFlatClay, _asFlatDeck));
      if (_asRW > 0.01 && _asMacro > 0.01) {
        vec4 _asRMean = _asRCell < 0.5 ? vec4(0.501, 0.500, 0.832, 0.655)
          : (_asRCell < 1.5 ? vec4(0.509, 0.501, 0.896, 0.524) : vec4(0.499, 0.500, 0.921, 0.721));
        vec4 _asRP = mix(_asRMean, sampleTilePBR(_asRUv * 1.25, _asRCell), 1.0 - smoothstep(0.18, 0.62, _asRRate));
        /* Analytical Nyquist-safe clay/metal roof courses + firing patina on pitched landmark roofs (eliminates flat red plastic school/church/mosque roofs!) */
        float _asTileFade = 1.0 - smoothstep(0.18, 0.62, _asRRate);
        float _asCourse = (1.0 - smoothstep(0.0, 0.24, abs(fract(_asRUv.y * 2.90) - 0.5))) * _asTileFade;
        float _asPan = (1.0 - smoothstep(0.0, 0.18, abs(fract(_asRUv.x * 3.10 + 0.5 * floor(_asRUv.y * 2.90)) - 0.5))) * _asTileFade;
        float _asMottle = 0.90 + 0.18 * vnoise(vWPos.xz * 0.24 + 2.7) * (0.70 + 0.30 * vnoise(vWPos.xz * 0.95));
        float _asTileRow = (_asPitch > 0.01 || _asFlatClay > 0.5)
          ? (_asMottle * (1.0 - 0.16 * _asCourse - 0.08 * _asPan))
          : 1.0;
        _asRP.r = clamp(_asRP.r - (0.16 * _asCourse + 0.07 * _asPan) * max(_asPitch, _asFlatClay), 0.02, 0.98);
        _asP = mix(_asP, _asRP, _asRW);
        float _asDeckMod = _asFlatDeck > 0.5 ? archFlatDeckMod(vWPos.xz, _asFw, _asDet) : 1.0;
        diffuseColor.rgb *= mix(1.0, (0.68 + 0.32 * archPbrAO(_asRP)) * _asTileRow * _asDeckMod, _asRW * _asMacro);
      }
      vec2 _asBUv = _asRoof > 0.5 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y);
      float _asVarK = (_asMetal < 0.45 ? _asMacro : 0.0) * (_asMaxC > 0.72 ? 0.68 : 1.0);
      diffuseColor.rgb = archWallToneVar(diffuseColor.rgb, _asBUv, vWPos.xz, _asVarK);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.70, 0.68, 0.64), _asPlinthSkirt * 0.38);
      diffuseColor.rgb *= mix(1.0, 0.76 + 0.24 * archPbrAO(_asP), _asDet * (1.0 - _asRW * 0.85)) * mix(_asGrnd, _asSlabAO * _asPlazaTile, _asRoof) * (1.0 - 0.10 * _asDrip - 0.14 * _asSplash) * (1.0 - vArchM.y * _asWet);
      diffuseColor.rgb *= (1.0 + (0.092 + 0.055 * _asPitch) * _asBev * (1.0 - uCel));
      if (_asPitch > 0.15 && uCel < 0.5) {
        /* Crisp silhouette separation on pitched hip/limasan roofs: subtle upward crest catchlight + ridge readability */
        float _asCrest = smoothstep(0.60, 0.94, _asWN.y);
        diffuseColor.rgb *= mix(1.0, 0.96 + 0.12 * _asCrest, _asPitch);
      }
      #ifdef JAKSIM_SURFACE_REALISM
      float _srArkRel=0.0, _srArkR=_asP.a, _srKey=jsSurfaceKey(vWPos,_asWN);
      if (_asMetal < .36 && _asRoof < .18 && vArchM.z > .54) {
        float _srKind=vArchM.z > .79 ? 0. : 3.;
        jsSurfaceWall(jsSurfaceWallUv(vWPos,_asWN),_srKey,_srKind,_asFw,
          0.,_asP,1.-uCel,diffuseColor.rgb,_srArkRel,_srArkR);
      } else if (vArchM.w>=512. && _asPitch>.5 && _asMetal<.36) {
        // Positive source part role only. A flat or warm-coloured slab is NOT proof of tile.
        jsSurfaceRoof(_asRUv*2.,_srKey,_asFw,_asP,true,diffuseColor.rgb,_srArkRel,_srArkR);
      }
      _asP.r=clamp(_asP.r+_srArkRel,.02,.98); _asP.a=_srArkR;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float _asBk = 0.028 * _asDet * smoothstep(0.95, 2.05, uZoom) * (1.0 - uCel * 0.90);
        float _asBumpAA = 1.0 - smoothstep(0.07, 0.24, _asFw);
        float _asRoofBumpAA = 1.0 - smoothstep(0.16, 0.54, _asFw);
        float _asWallBk = 0.074 * _asDet * _asBumpAA * smoothstep(0.52, 1.25, uZoom) * (1.0 - uCel * 0.88);
        float _asRBk = mix(_asWallBk, 0.118 * _asDet * _asRoofBumpAA * smoothstep(0.45, 1.20, uZoom) * (1.0 - uCel * 0.88), _asRW);
        if (_asRBk > 0.002) {
          float _asBH = _asRW > 0.05 ? _asP.r : (_asP.r * 0.56 + _asP.g * 0.44);
          vec2 _asdB = clamp(vec2(dFdx(_asBH), dFdy(_asBH)), vec2(-0.16), vec2(0.16));
          normal = bumpN(-vViewPosition, normal, _asdB * _asRBk * 7.0, faceDirection);
        } }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farAS = 1.0 - smoothstep(0.35, 1.05, uZoom);
      float _asDryR = clamp(vArchM.z + (archPbrRough(_asP) - 0.5) * 0.42 * _asDet + _asSplash * 0.14 + _asPlinthSkirt * 0.08 - _asBev * 0.09, 0.16, 0.96);
      float _asRain = uRainOn < 0.005 ? 0.0 : (uWeatherLUTOn > 0.5 ? _asWl.b * 2.0 : rainAt(vWPos.xz));
      roughnessFactor = mix(_asDryR, min(_asDryR, mix(0.28, 0.34, _asRain)), _asWet * 0.72);
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, mix(0.24, 0.36, 1.0 - _asMetal)), _farAS * 0.65);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      // Keep _asMetal encoding unchanged for existing roof/finish semantic masks.
      // Legacy authored profiles do not carry chip coverage; only strongly metallic specs retain conduction.
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      metalnessFactor = miniBareConductor * smoothstep(0.54, 0.90, _asMetal);
      #else
      metalnessFactor = _asMetal;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      if (_asPitch > 0.15 && uCel < 0.5) {
        /* Soft sky-hemisphere indirect bounce on shaded pitched roof slopes so terracotta tiles & hip ribs never crush to flat black */
        reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(uSkyHorCol, uSkyZenCol, 0.45) * (0.14 * _asPitch * (1.0 - uNight * 0.75));
      }
      { float _albL = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.04);
        float _litS = smoothstep(0.02, 0.20, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)) / _albL) * _stylSh * _sunTrans;
        if (_litS > 0.01 && uCel < 0.99) {
          vec3 _V = normalize(vViewPosition), _N = normalize(normal), _Lv = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          float _sunFace = smoothstep(0.04, 0.55, dot(_N, _Lv));
          vec3 _H = normalize(_V + _Lv);
          float _ndH = max(dot(_N, _H), 0.0);
          float _1v = 1.0 - clamp(dot(_N, _V), 0.0, 1.0), _fresAS = _1v * _1v * _1v;
          vec3 _dNx = dFdx(_N), _dNy = dFdy(_N);
          float _svAS = clamp(dot(_dNx, _dNx) + dot(_dNy, _dNy), 0.0, 0.5);
          float _vdAS = 1.0 / (1.0 + _svAS * 18.0);
          float _zAS = smoothstep(0.45, 1.35, uZoom);
          float _n2 = _ndH * _ndH, _n4 = _n2 * _n2, _ndH9 = _n4 * _n4 * _ndH;
          float _rim = _fresAS * _sunFace * _litS;
          float _asSmooth = 1.0 - smoothstep(0.08, 0.52, roughnessFactor);
          /* Dual-lobe Kaplanyan-AA HDR metallic/glossy glint (chrome, brass, ACP, crowns cross Kawase bloom uThr while matte stone stays crisp!) */
          float _asGlint = 0.0;
          if (_asSmooth > 0.02 || _asMetal > 0.25) {
            float _e0AS = mix(42.0, 148.0, _asSmooth);
            float _eAS = _e0AS / (1.0 + _e0AS * _svAS * 2.4);
            float _gAS = (_eAS + 2.0) / (_e0AS + 2.0);
            float _mGain = (0.75 + 2.85 * _asMetal) * max(_asSmooth, _asMetal * 0.55);
            _asGlint = (pow(_ndH, _eAS) * _gAS * _mGain * (0.45 + 0.55 * _zAS) + pow(_ndH, 22.0) * 0.42 * (_asSmooth + _asMetal * 0.55) * (0.58 + 0.42 * _zAS)) * _sunFace * _litS * (1.0 - uMoonK * 0.60);
          }
          float _sheenAS = _ndH9 * (0.06 + 0.08 * _fresAS) * _sunFace * _litS * (0.58 + 0.42 * _zAS) * (1.0 - uMoonK * 0.65) * _vdAS * (1.0 - _asRW * 0.82);
          vec3 _keyRimC = mix(uSunCol * 1.92, uSunCol * 1.25 + uSkyHorCol * 0.14, uMoonK);
          vec3 _spAddAS = _keyRimC * (_asGlint + _sheenAS + _rim * (0.12 + 0.22 * _asSmooth + 0.18 * _asWet) * (0.54 + 0.46 * _zAS) * _vdAS * (1.0 - _asRW * 0.82)) * (1.0 - uCel);
          #ifndef JAKSIM_MINIATURE_MATERIAL_PILOT
          reflectedLight.directSpecular += _spAddAS / (vec3(1.0) + _spAddAS * 0.12);
          #endif
        }
        if (_asRW > 0.05) reflectedLight.indirectDiffuse *= mix(0.68, 1.0, archPbrAO(_asP)); }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float _darkFlood = max(uNight, uStormDark * 0.85);
      if (_darkFlood > 0.01 && _asFlood > 0.01) totalEmissiveRadiance += _darkFlood * _asFlood * floodLight(normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWPos, diffuseColor.rgb);`);
  });
})();
const _archSolidMergedRk = (() => {
  const rm = _archSolidMergedBase.clone();
  rm.userData = Object.assign({}, _archSolidMergedBase.userData, { uni: { uRkEnable: { value: 1.0 } } });
  rm.polygonOffset = true; rm.polygonOffsetFactor = 0; rm.polygonOffsetUnits = -8.0;
  rm.onBeforeCompile = _archSolidMergedBase.onBeforeCompile;
  rm.customProgramCacheKey = _archSolidMergedBase.customProgramCacheKey;
  return rm;
})();
const _archSolidMergedDS = (() => {
  const dm = _archSolidMergedBase.clone();
  dm.side = THREE.DoubleSide;
  dm.userData = Object.assign({}, _archSolidMergedBase.userData, { uni: { uRkEnable: { value: 0.0 } } });
  dm.onBeforeCompile = _archSolidMergedBase.onBeforeCompile;
  dm.customProgramCacheKey = _archSolidMergedBase.customProgramCacheKey;
  return dm;
})();
const _archSolidMergedDSRk = (() => {
  const dm = _archSolidMergedRk.clone();
  dm.side = THREE.DoubleSide;
  dm.userData = Object.assign({}, _archSolidMergedRk.userData, { uni: { uRkEnable: { value: 1.0 } } });
  dm.onBeforeCompile = _archSolidMergedBase.onBeforeCompile;
  dm.customProgramCacheKey = _archSolidMergedBase.customProgramCacheKey;
  return dm;
})();
/* Unified vertex-colored archGlassPBR material: collapses 134 separate curtain-wall glass materials into 1 draw call per cell!
   Slope-free units=+2.0 (factor=0) keeps glass behind solid walls/mullions (-2.0/-3.5) without 1-4m zoom-out depth push-back! */
const _archGlassMergedBase = (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.10, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.0 });
  m.userData.hasArchPBR = true;
  m.userData.uni = { uRkEnable: { value: 0.0 } };
  return patch(m, 'archGlassMerged', sh => {
    hoverable(sh);
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      uniform sampler2D uBldgOccTex; uniform float uBldgOccOn;
      attribute vec4 aGlassM; attribute float aGlassFid;
      varying vec4 vGlassM; varying vec3 vArchWN; flat varying vec4 vBldgOcc;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 _agN0 = mat3(modelMatrix) * objectNormal;
      vArchWN = dot(_agN0, _agN0) > 1e-8 ? normalize(_agN0) : vec3(0.0, 1.0, 0.0);`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vGlassM = aGlassM;
      if (uBldgOccOn > 0.5 && aGlassFid >= 0.0) {
        int _gfid = clamp(int(floor(aGlassFid + 0.5)), 0, 262143);
        vBldgOcc = texelFetch(uBldgOccTex, ivec2(_gfid & 511, _gfid >> 9), 0);
      } else {
        vBldgOcc = vec4(0.0);
      }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vGlassM;\nvarying vec3 vArchWN;\nflat varying vec4 vBldgOcc;');
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\n${MINIATURE_BUILDING_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec3 _aWN = normalize(vArchWN);
      float _isRoofG = smoothstep(0.65, 0.88, abs(_aWN.y));
      vec2 _tXZ = vec2(-_aWN.z, _aWN.x); float _tLen = length(_tXZ);
      float _hCoord = dot(vWPos.xz, _tLen > 1e-4 ? _tXZ / _tLen : vec2(1.0, 0.0));
      float _flH = vGlassM.x, _bayW = vGlassM.y;
      vec2 _gUv = mix(vec2(_hCoord / _bayW, vWPos.y / _flH), vWPos.xz / 3.2, _isRoofG);
      float _fwHoriz = length(vec2(fwidth(vWPos.x), fwidth(vWPos.z)));
      float _fwVert = fwidth(vWPos.y);
      vec2 _gW = mix(vec2(_fwHoriz / _bayW, _fwVert / _flH), vec2(_fwHoriz / 3.2), _isRoofG) + 1e-4;
      vec2 _cellSzA = vec2(_bayW * 1.5, _flH);
      vec2 _rmGrid = vec2(_hCoord / _cellSzA.x, vWPos.y / _cellSzA.y);
      vec2 _rmDx = dFdx(_rmGrid), _rmDy = dFdy(_rmGrid);
      vec2 _gF = abs(fract(_gUv) - 0.5);
      float _mullFade = 1.0 - smoothstep(0.08, 0.24, max(_gW.x, _gW.y));
      float _paneFade = 1.0 - smoothstep(0.05, 0.16, max(_gW.x, _gW.y));
      float _mWx = max(0.032, _gW.x * 1.15), _mWy = max(0.048, _gW.y * 1.15);
      float _mullX = smoothstep(0.5 - _mWx, 0.5, _gF.x) * min(1.0, 0.032 / _mWx);
      float _mullY = smoothstep(0.5 - _mWy, 0.5, _gF.y) * min(1.0, 0.048 / _mWy);
      float _gFrame = mix(0.11, clamp(max(_mullX, _mullY), 0.0, 1.0), _mullFade);
      vec2 _paneId = floor(_gUv);
      float _pH1 = hash12(_paneId + 7.13), _pH2 = hash12(_paneId * 1.37 + 19.4);
      float _tiltAA = 1.0 - smoothstep(0.04, 0.14, max(_gW.x, _gW.y));
      vec2 _pTilt = vec2(_pH1 - 0.5, _pH2 - 0.5) * 0.075 * (1.0 - _gFrame) * _tiltAA;
      float _macY = vWPos.y / (_flH * 2.0), _macFwY = max(_fwVert / (_flH * 2.0), 1e-4);
      float _macSlab = (1.0 - smoothstep(max(0.0, 0.13 - _macFwY * 1.1), 0.15 + _macFwY * 1.1, abs(fract(_macY) - 0.5))) * (1.0 - smoothstep(0.11, 0.28, _macFwY)) * (1.0 - _isRoofG);
      float _macX = _hCoord / (_bayW * 3.0), _macFwX = max(_fwHoriz / (_bayW * 3.0), 1e-4);
      float _macPier = (1.0 - smoothstep(max(0.0, 0.09 - _macFwX * 1.1), 0.11 + _macFwX * 1.1, abs(fract(_macX) - 0.5))) * (1.0 - smoothstep(0.11, 0.28, _macFwX)) * (1.0 - _isRoofG);
      float _supY = vWPos.y / (_flH * 5.0), _supFwY = max(_fwVert / (_flH * 5.0), 1e-4);
      float _supBand = (1.0 - smoothstep(max(0.0, 0.11 - _supFwY * 1.1), 0.14 + _supFwY * 1.1, abs(fract(_supY) - 0.5))) * (1.0 - smoothstep(0.11, 0.30, _supFwY)) * smoothstep(0.12, 0.28, _macFwY) * (1.0 - _isRoofG);
      float _farRhythm = clamp(_macSlab * 0.65 + _macPier * 0.42 + _supBand * 0.72, 0.0, 1.0) * (1.0 - _mullFade * 0.75);
      float _agWet = wetAt(vWPos.xz);
      diffuseColor.rgb *= mix(1.0, 0.90 + 0.20 * _pH1, _paneFade) * (1.0 - 0.18 * _macSlab * (1.0 - _mullFade * 0.6) - 0.16 * _supBand);
      diffuseColor.rgb = mix(diffuseColor.rgb, srgb(vec3(0.42, 0.46, 0.50)), clamp(_gFrame * 0.72 + _farRhythm * 0.34, 0.0, 0.85));`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float _nAG = (1.0 - _gFrame) * _tiltAA;
        if (_nAG > 0.005) {
          vec3 _tU = normalize(abs(_aWN.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 1.0, 0.0), _aWN));
          vec3 _tV = normalize(cross(_aWN, _tU));
          vec3 _pNW = normalize(_aWN + _tU * _pTilt.x + _tV * _pTilt.y);
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(_pNW, 0.0)).xyz), _nAG));
        } }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farAG = 1.0 - smoothstep(0.38, 1.20, uZoom);
      float _paneR = mix(0.055, 0.11, mix(0.5, _pH2, _mullFade));
      roughnessFactor = mix(_paneR, 0.42, _gFrame);
      roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.34), _farAG * 0.72);
      roughnessFactor = mix(roughnessFactor, 0.04, _agWet * 0.72 * (1.0 - _farAG * 0.35));
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      roughnessFactor = mix(miniPilotPaneRoughness(_agWet, uPpm), 0.43, _gFrame);
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      // Default mullions on merged glazing represent coated frames, not bare polished metal.
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      metalnessFactor = 0.0;
      #else
      metalnessFactor = mix(0.10, 0.58, _gFrame);
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectSpecular ) && !defined( JAKSIM_MINIATURE_MATERIAL_PILOT )
      { float _ndvAG = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
        float _fresAG = 0.12 + 0.88 * pow(1.0 - _ndvAG, 3.0);
        float _skyVisAG = mix(0.42 + 0.58 * textureLod(uHeightTex, mapUV(vWPos), 0.0).b, 1.0, smoothstep(14.0, 56.0, vWPos.y));
        float _zoomAG = mix(0.74, 1.0, smoothstep(0.35, 1.05, uZoom));
        float _skyOccAG = mix(1.0, 0.36, clamp((uRainOn < 0.005 && uOvercast < 0.02) ? 0.0 : max(sampleWeatherLUT(vWPos.xz).a, uOvercast * 0.90), 0.0, 1.0));
        float _closeDampAG = 1.0 - 0.16 * _paneFade * _ndvAG * (1.0 - uNight);
        float _boostAG = (1.0 - _gFrame) * (0.44 + vGlassM.z * _fresAG) * _skyVisAG * _zoomAG * _skyOccAG * _closeDampAG * (1.0 - uCel * 0.72);
        radiance *= clamp(1.0 + _boostAG, 1.0, 2.20); }
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      reflectedLight.indirectSpecular += miniPilotPaneSky(1.0 - _gFrame, normalize(normal),
        isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition),
        mix(uSkyHorCol, uSkyZenCol, 0.44), mix(1.0, 0.60, uOvercast) * (1.0 - uCel * 0.8), uNight);
      #else
      { vec3 _V = normalize(vViewPosition), _N = normalize(normal), _Lv = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float _ndV = clamp(dot(_N, _V), 0.0, 1.0), _1vG = 1.0 - _ndV;
        float _fresS = _1vG * _1vG * sqrt(_1vG);
        float _albL = max(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.04);
        float _litS = smoothstep(0.015, 0.18, dot(reflectedLight.directDiffuse, vec3(0.2126, 0.7152, 0.0722)) / _albL) * _stylSh * _sunTrans;
        float _zoomS = smoothstep(0.42, 1.25, uZoom);
        if (_litS > 0.01) {
          vec3 _H = normalize(_V + _Lv);
          float _ndH = max(dot(_N, _H), 0.0);
          float _sunFace = smoothstep(0.02, 0.48, dot(_N, _Lv));
          vec3 _dNGx = dFdx(_N), _dNGy = dFdy(_N);
          float _svAG = clamp(dot(_dNGx, _dNGx) + dot(_dNGy, _dNGy), 0.0, 0.5);
          float _vdAG = 1.0 / (1.0 + _svAG * 8.0);
          float _exp0 = mix(36.0, 148.0, _zoomS), _effE = _exp0 / (1.0 + _exp0 * _svAG * 2.5), _spGain = (_effE + 2.0) / (_exp0 + 2.0);
          vec3 _glintC = mix(uSunCol * 2.45, uSunCol * 1.35 + uSkyHorCol * 0.16, uMoonK);
          float _sp = (pow(_ndH, _effE) * _spGain * (0.52 + 2.15 * _zoomS) + pow(_ndH, 20.0) * 0.52 * (0.56 + 0.44 * _zoomS)) * (1.0 - _gFrame);
          vec3 _spAG = _glintC * (_sp + _fresS * _sunFace * 0.62 * (0.56 + 0.44 * _zoomS) * _vdAG * (1.0 - _gFrame)) * _litS * (1.0 - uCel * 0.65);
          reflectedLight.directSpecular += _spAG / (vec3(1.0) + _spAG * 0.10);
        }
        float _ovAG = (uRainOn < 0.005 && uOvercast < 0.02) ? 0.0 : max(sampleWeatherLUT(vWPos.xz).a, uOvercast * 0.90);
        /* Ortho-accurate Sky-Ramp Glass: uses parallel uCamBack in Ortho (zero radial warp across city!) */
        vec3 _viewDirAG = isOrthographic ? uCamBack : normalize(cameraPosition - vWPos);
        float _skyRampAG = clamp(reflect(-_viewDirAG, _aWN).y * 0.5 + 0.35, 0.0, 1.0);
        vec3 _skyTint = mix(uSkyHorCol, uSkyZenCol, _skyRampAG) * mix(1.0, 0.36, clamp(_ovAG, 0.0, 1.0)) * (1.0 - _ovAG * 0.48);
        reflectedLight.indirectSpecular += _skyTint * _fresS * (1.0 - _gFrame) * (0.12 + 0.08 * _agWet) * (0.72 + 0.28 * _zoomS) * (1.0 - uCel * 0.8); }
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float _gNightLit = abs(vGlassM.w);
      if (_gNightLit > 0.01 && (uNight > 0.01 || uStormDark > 0.05 || _paneFade > 0.02 || _mullFade > 0.02)) {
        vec3 _gTint = vGlassM.w < 0.0 ? vec3(1.18, 0.88, 0.42) : vec3(1.05, 0.84, 0.56);
        vec3 _aWN2 = normalize(vArchWN);
        vec3 _aT = normalize(abs(_aWN2.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(-_aWN2.z, 0.0, _aWN2.x));
        vec3 _aB = vec3(0.0, 1.0, 0.0);
        vec3 _aV = isOrthographic ? uCamBack : normalize(cameraPosition - vWPos);
        vec3 _aRd = -_aV;
        vec3 _aRayT = vec3(dot(_aRd, _aT), dot(_aRd, _aB), max(dot(_aRd, -_aWN2), 0.08));
        vec2 _rmId = floor(_rmGrid);
        vec2 _rmUv = fract(_rmGrid);
        float _bSeedA = hash12(floor(vWPos.xz / 34.0) * 1.37 + 9.1) * 97.0;
        float _aKind = vWPos.y < 11.5 ? 2.0 : (vGlassM.w < 0.0 ? 1.0 : (hash12(floor(vWPos.xz / 55.0) + 3.1) > 0.62 ? 1.0 : 0.0));
        float _litA = 0.0;
        vec3 _int3D = evalInteriorV2Occ(_aRayT, _rmUv, _rmDx, _rmDy, _cellSzA, _rmId, _bSeedA, 90.0, _aKind, uHour, uNight, 1.0 - _mullFade, vBldgOcc, _litA);
        float _hhA = uHour < 12.0 ? uHour + 24.0 : uHour;
        float _mRowY = floor(vWPos.y / _flH);
        float _mColX = floor(_hCoord / (_bayW * 2.2));
        float _flHA = hash11(_mRowY * 5.23 + _bSeedA * 11.7);
        float _rmOcc = hash12(vec2(_mColX, _mRowY) + _bSeedA * 0.73);
        float _mFy = max(_fwVert / _flH, 1e-4), _mFx = max(_fwHoriz / (_bayW * 2.2), 1e-4);
        float _nyqMy = smoothstep(0.22, 0.56, _mFy), _nyqMx = smoothstep(0.22, 0.56, _mFx);
        float _spandrelM = mix(smoothstep(0.14 - _mFy, 0.28 + _mFy, fract(vWPos.y / _flH)) * (1.0 - smoothstep(0.74 - _mFy, 0.88 + _mFy, fract(vWPos.y / _flH))), 0.62, _nyqMy);
        float _bayGapM = mix(smoothstep(0.06 - _mFx, 0.16 + _mFx, fract(_hCoord / (_bayW * 2.2))) * (1.0 - smoothstep(0.84 - _mFx, 0.94 + _mFx, fract(_hCoord / (_bayW * 2.2)))), 0.78, _nyqMx);
        float _mOnA = _aKind > 1.5 ? 17.18 : (_aKind < 0.5 ? 17.68 : 17.80);
        float _mOffA = _aKind > 1.5 ? 22.4 : (_aKind < 0.5 ? 21.8 : 23.8);
        float _stGlassA = smoothstep(0.12 + hash11(_bSeedA * 4.41) * 0.34 + _flHA * 0.16, 0.34 + hash11(_bSeedA * 4.41) * 0.34 + _flHA * 0.16, uStormDark) * 0.90;
        float _mStagA = max(smoothstep(_mOnA + _flHA * 0.65, _mOnA + _flHA * 0.65 + 0.12, _hhA) * (1.0 - smoothstep(_mOffA + _flHA * 2.8, _mOffA + _flHA * 2.8 + 0.25, _hhA)), _stGlassA);
        float _mDuskA = max(max(uNight, _stGlassA), smoothstep(17.12, 17.90, _hhA) * (1.0 - smoothstep(29.70, 30.15, _hhA)));
        float _occMask = smoothstep(0.38, 0.58, _rmOcc) * (0.36 + 0.64 * smoothstep(0.24, 0.70, _flHA));
        vec3 _macTint = mix(vec3(0.80, 0.90, 1.0), _gTint, step(0.40, hash12(vec2(_mColX * 1.7, _mRowY * 2.3) + _bSeedA)));
        float _occGainA = mix(0.46, 1.68, smoothstep(0.0, 0.85, vBldgOcc.r)) * bldgOccAlive(vBldgOcc);
        float _lobbyBoostA = 1.0 + 0.42 * (1.0 - smoothstep(6.0, 12.0, vWPos.y));
        vec3 _intMac = _macTint * (0.52 + 0.72 * _rmOcc) * _occMask * _spandrelM * _bayGapM * _mStagA * _mDuskA * 1.65 * _occGainA * _lobbyBoostA;
        vec3 _intFinal = mix(_intMac, _int3D, _mullFade);
        float _ndvT = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float _darkAG = max(uNight, uStormDark);
        float _trans = mix((0.70 + 0.30 * _ndvT) * (1.0 + 0.24 * _paneFade * (0.45 + 0.55 * _ndvT)), 1.0 + 0.16 * _paneFade, max(max(uNight, uStormDark * 0.88), _litA));
        totalEmissiveRadiance += _intFinal * (1.0 - _gFrame) * (1.0 - _isRoofG) * (clamp(_gNightLit, 0.55, 1.15) * mix(1.04, 0.96, _darkAG)) * _trans;
      }`);
  });
})();
const _archGlassMergedRk = (() => {
  const rm = _archGlassMergedBase.clone();
  rm.userData = Object.assign({}, _archGlassMergedBase.userData, { uni: { uRkEnable: { value: 1.0 } } });
  rm.onBeforeCompile = _archGlassMergedBase.onBeforeCompile;
  rm.customProgramCacheKey = _archGlassMergedBase.customProgramCacheKey;
  return rm;
})();
/* Shared vertex-colored plain PBR accumulators (reuses canonical uni_h_t_1 / uni_h_f_1 programs -> collapses ~890 uni_p_* draw calls -> ~30!) */
const _plainMatteMergedBase = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.08 }), 'plainMatteM', hoverable);
const _plainMetalMergedBase = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.68 }), 'plainMetalM', hoverable);
const _clonePlainDS = (base) => {
  const dm = base.clone();
  dm.side = THREE.DoubleSide;
  dm.userData = Object.assign({}, base.userData);
  dm.onBeforeCompile = base.onBeforeCompile;
  dm.customProgramCacheKey = base.customProgramCacheKey;
  return dm;
};
const _plainMatteMergedDS = _clonePlainDS(_plainMatteMergedBase);
const _plainMetalMergedDS = _clonePlainDS(_plainMetalMergedBase);
const _plainPoMatCache = new Map();
const _getPlainPoMat = (isMetal, isDS, poFactor, poUnits) => {
  const f = Math.round((poFactor || 0) * 10) / 10;
  const u = Math.round((poUnits || 0) * 2) / 2;
  const key = `${isMetal ? 1 : 0}_${isDS ? 1 : 0}_${f}_${u}`;
  let m = _plainPoMatCache.get(key);
  if (m) return m;
  const base = isMetal
    ? (isDS ? _plainMetalMergedDS : _plainMetalMergedBase)
    : (isDS ? _plainMatteMergedDS : _plainMatteMergedBase);
  m = base.clone();
  m.polygonOffset = true;
  m.polygonOffsetFactor = f;
  m.polygonOffsetUnits = u;
  m.userData = Object.assign({}, base.userData);
  m.onBeforeCompile = base.onBeforeCompile;
  m.customProgramCacheKey = base.customProgramCacheKey;
  _plainPoMatCache.set(key, m);
  return m;
};
/* Unified vertex-colored emissive & 3D channel-letter accumulator (collapses ~900 uni_emi_* + chan3d_shared DCs -> ~25!) */
const _uniEmiMergedBase = (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.28, metalness: 0.22 });
  m.userData.uni = { uRkEnable: { value: 0.0 } };
  return patch(m, 'uniEmiMerged', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      attribute vec4 aUEmiC;
      attribute vec4 aUEmiK;
      varying vec4 vUEmiC;
      varying vec4 vUEmiK;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vUEmiC = aUEmiC;
      vUEmiK = aUEmiK;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>
      varying vec4 vUEmiC;
      varying vec4 vUEmiK;`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _uEN = vUEmiK.w > vUEmiK.z ? smoothstep(vUEmiK.z, vUEmiK.w, uNight) : uNight;
        vec3 _uEC = vUEmiC.w > 0.5 ? diffuseColor.rgb * vUEmiC.rgb : vUEmiC.rgb;
        totalEmissiveRadiance += _uEC * (vUEmiK.x + vUEmiK.y * _uEN); }`);
  });
})();
const _uniEmiMergedRk = (() => {
  const rm = _uniEmiMergedBase.clone();
  rm.userData = Object.assign({}, _uniEmiMergedBase.userData, { uni: { uRkEnable: { value: 1.0 } } });
  rm.polygonOffset = true; rm.polygonOffsetFactor = 0; rm.polygonOffsetUnits = -3.5;
  rm.onBeforeCompile = _uniEmiMergedBase.onBeforeCompile;
  rm.customProgramCacheKey = _uniEmiMergedBase.customProgramCacheKey;
  return rm;
})();
const _uniEmiMergedDS = _clonePlainDS(_uniEmiMergedBase);
const _uniEmiMergedDSRk = _clonePlainDS(_uniEmiMergedRk);
const _geoAuditOn = typeof location !== 'undefined' && /[?&]geoAudit=1\b/i.test(location.search);
if (!ctx._geoAudit) ctx._geoAudit = createGeoAuditSession({ enabled: _geoAuditOn, exclusions: ctx.CUSTOM_STERILE_RECTS || [] });
if (!ctx._surfaceOwnership) ctx._surfaceOwnership = ctx._geoAudit.surfaceIndex;
const LMK_DETAIL = [];
const faceStream = createFaceStream(ctx);
const inputs = createLandmarkInputs();
const LMK = { bins: new Map(), lat: [],
  put(mat, g, fid, auditMeta) {
    if (mat?.userData?._signMeta && ctx.signAtlas?.tryEnqueueLMK?.(mat, g, undefined, fid)) return;
    if (mat?.userData?._ensureStandaloneTex) mat.userData._ensureStandaloneTex();
    const uvMask = sampledUVMask(mat);
    g = inputs.expand(g, uvMask);
    const _pArr = g.attributes?.position?.array;
    if (!_pArr || !_pArr.length) return;
    let _mnX = Infinity, _mnY = Infinity, _mnZ = Infinity, _mxX = -Infinity, _mxY = -Infinity, _mxZ = -Infinity;
    const _pLen = _pArr.length - (_pArr.length % 3);
    for (let _i = 0; _i < _pLen; _i += 3) {
      const _px = _pArr[_i], _py = _pArr[_i + 1], _pz = _pArr[_i + 2];
      if (!Number.isFinite(_px) || !Number.isFinite(_py) || !Number.isFinite(_pz)) { g.dispose(); return; }
      if (_px < _mnX) _mnX = _px; if (_px > _mxX) _mxX = _px;
      if (_py < _mnY) _mnY = _py; if (_py > _mxY) _mxY = _py;
      if (_pz < _mnZ) _mnZ = _pz; if (_pz > _mxZ) _mxZ = _pz;
    }
    if (_pLen < _pArr.length) {
      for (let _i = _pLen; _i < _pArr.length; _i++) if (!Number.isFinite(_pArr[_i])) { g.dispose(); return; }
    }
    // The ownership pass already scanned these vertices. Face compaction
    // recomputes bounds only for parts whose triangles actually changed.
    const position = g.attributes.position;
    if (position.itemSize === 3 && !position.normalized && !position.isFloat16BufferAttribute && !g.morphAttributes.position) {
      const bounds = g.boundingBox ??= new THREE.Box3();
      bounds.min.set(_mnX, _mnY, _mnZ);
      bounds.max.set(_mxX, _mxY, _mxZ);
    } else g.computeBoundingBox();
    if (ctx?.WORLD_ANCHORS && auditMeta?.noSpatial !== true && auditMeta?.spatial !== false && !mat?.polygonOffset && !mat?.transparent) {
      const _sRole = auditMeta?.role || '';
      const _sDx = _mxX - _mnX, _sDy = _mxY - _mnY, _sDz = _mxZ - _mnZ;
      if (_sRole === 'ground' || _sRole === 'stair' || _sRole === 'stairs' || _sRole === 'landing' || _sRole === 'ramp' || _sRole === 'plaza' || _sRole === 'terrace' || _sRole === 'deck') {
        const _sKey = mat?.userData?.origKey || mat?.userData?.patchKey || mat?.name || '';
        if (_sDx >= 0.45 && _sDz >= 0.45 && _mxY >= 0.28 && _mxY <= 22.0 && _sDy <= 3.5 && _sDx <= 60.0 && _sDz <= 60.0
          && !/(Soil|Mulch|Plant|Roof|Pool|Water|Mark|Stripe|Zebra)/i.test(_sKey)) {
          const _wsSpec = {
            kind: _sRole,
            owner: auditMeta?.owner || (fid >= 0 ? `fid_${fid}` : 'landmark'),
            x0: _mnX, x1: _mxX, z0: _mnZ, z1: _mxZ,
            y: _mxY,
            solidBelow: _sRole === 'stair' || _sRole === 'stairs',
          };
          registerWalkSurface(ctx, _wsSpec);
          ensureWorldSimRegistry(ctx)?.emitWalkSurface(_wsSpec);
        }
      } else if (_sRole === 'planter' || _sRole === 'wall' || _sRole === 'fence' || _sRole === 'railing' || _sRole === 'bollard' || _sRole === 'kiosk' || _sRole === 'pillar' || _sRole === 'column') {
        const _minW = Math.min(_sDx, _sDz), _maxW = Math.max(_sDx, _sDz);
        if (_mnY < 16.0 && _mxY > 0.25 && _sDy >= 0.28 && _minW >= 0.14 && _minW <= 6.0 && _maxW <= 24.0) {
          registerWorldObstacleBox(ctx, _mnX, _mnZ, _mxX, _mxZ, _mnY, _mxY, _sRole === 'bollard' ? OBS_PROP : OBS_WALL);
          ensureWorldSimRegistry(ctx)?.emitSolidObstacle({
            kind: _sRole,
            owner: auditMeta?.owner || (fid >= 0 ? `fid_${fid}` : 'landmark'),
            x0: _mnX, x1: _mxX, z0: _mnZ, z1: _mxZ, y0: _mnY, y1: _mxY,
          });
        }
      } else if (_sRole === 'structure' && _pLen <= 288) {
        // Bound generic structure AABBs so diagonal/merged facade shells never wall off courtyards.
        const _minW = Math.min(_sDx, _sDz), _maxW = Math.max(_sDx, _sDz);
        if (_mnY < 16.0 && _mxY > 0.35 && _sDy >= 0.28 && _sDy <= 6.0 && _minW >= 0.14 && _minW <= 2.8 && _maxW <= 8.0) {
          registerWorldObstacleBox(ctx, _mnX, _mnZ, _mxX, _mxZ, _mnY, _mxY, OBS_WALL);
          ensureWorldSimRegistry(ctx)?.emitSolidObstacle({
            kind: 'structure',
            owner: auditMeta?.owner || (fid >= 0 ? `fid_${fid}` : 'landmark'),
            x0: _mnX, x1: _mxX, z0: _mnZ, z1: _mxZ, y0: _mnY, y1: _mxY,
          });
        }
      }
    }
    for (const k of Object.keys(g.attributes)) {
      if (k === 'position' || k === 'normal' || (mat.vertexColors && k === 'color')) continue;
      if (uvMask && UV_NAMES.includes(k) && (uvMask & (1 << UV_NAMES.indexOf(k)))) continue;
      g.deleteAttribute(k);
    }
    // Mixed authored/missing UVs still share one merge layout; missing UVs sample (0,0).
    for (let i = 0; uvMask && i < UV_NAMES.length; i++) if ((uvMask & (1 << i)) && !g.attributes[UV_NAMES[i]]) {
      g.setAttribute(UV_NAMES[i], new THREE.BufferAttribute(inputs.uvs(g.attributes.position.count * 2), 2));
    }
    if (mat.vertexColors && !g.attributes.color) { const n = g.attributes.position.count, c = inputs.colors(n * 3).fill(255); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); }
    if (!g.attributes.normal) g.computeVertexNormals();
    quantizeMobileGeometry(g, inputs.quantize);
    g.userData.fid = fid; if (g.attributes.aMeta) g.deleteAttribute('aMeta');
    g.userData._semRole = inferSemanticRoleRank(mat, auditMeta);
    if (SURFACE_REALISM && /^(tile-hip|tile-roof|clay-tile-roof|terracotta-roof)$/.test(auditMeta?.role || '')) g.userData._surfaceTile=true;
    if (auditMeta?.keepMacro) g.userData.keepMacro = true;
    if (ctx._geoAudit?.enabled) {
      const mKey = mat?.userData?.patchKey || mat?.name || '';
      const origKey = mat?.userData?.origKey || '';
      const key = origKey || mKey;
      const isGroundOrRoofKey = /(Roof|Pool|Lawn|Turf|Track|Plaza|Asph|Pad|Bike|Stripe|Zebra|Mark|Apron|Court|Road|Zoss|Deck)/i.test(key);
      const isSoilKey = /(Soil|Mulch)/i.test(key);
      const inferredRole = auditMeta?.role || (
        mKey === 'archGlassPBR_shared' || /glass/i.test(key) ? 'glass'
          : isSoilKey ? 'soil'
            : isGroundOrRoofKey ? 'ground'
              : mKey === 'archSolidPBR_shared' ? 'facade'
                : 'generic'
      );
      const po = mat?.polygonOffset ? [mat.polygonOffsetFactor ?? 0, mat.polygonOffsetUnits ?? 0] : null;
      const modKey = (typeof window !== 'undefined' && window.__modKey) ? window.__modKey : '';
      ctx._geoAudit.record(g, {
        fid,
        matKey: key,
        role: inferredRole,
        owner: auditMeta?.owner || modKey || (fid >= 0 ? `fid_${fid}` : 'landmark'),
        sourceFile: auditMeta?.sourceFile || modKey,
        polygonOffset: po,
        transparent: !!mat?.transparent,
        depthWrite: mat?.depthWrite !== false,
        depthTest: mat?.depthTest !== false,
        ...(auditMeta || {}),
      });
    }
    if (mat === latticeM) { LATTICE.push(g); return; } if (!this.bins.has(mat)) this.bins.set(mat, []); this.bins.get(mat).push(g); },
  putC(mat, g, fid, hex) { g = g.index ? g.toNonIndexed() : g; const col = new THREE.Color(hex), n = g.attributes.position.count, arr = inputs.colors(n * 3);
    const r8 = Math.min(255, Math.max(0, Math.round(col.r * 255))), g8 = Math.min(255, Math.max(0, Math.round(col.g * 255))), b8 = Math.min(255, Math.max(0, Math.round(col.b * 255)));
    for (let i = 0; i < n; i++) { arr[i * 3] = r8; arr[i * 3 + 1] = g8; arr[i * 3 + 2] = b8; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3, true)); this.put(mat, g, fid); },
  /* [ZERO-PISTON ANTI-FLICKER RANGKA HANDOFF (LMK_RANGKA)]:
     - Badan utama, fasad kaca lebar, atap, podium -> tetap 100% di macroCells (minZ=0).
     - Rangka/mullion/sirip/cincin/waffle/LED tipis & detail mikro dipisah ke LMK_DETAIL dengan:
       1) ZERO retraksi menembus ke belakang kaca (invariant: rangka selalu tetap di LUAR bidang kaca sampai clip-cull!).
       2) View-space bias konstan +0.036 m + polygonOffset -3.5 aktif di SEMUA skala (termasuk skala 10m-50m).
       3) Custom depth material 1:1 (nol ghost shadow pop) + roughness AA smooth saat mendekati batas Nyquist. */
  flush() {
    for (const _ of this._flushGen(false)) { /* synchronous Stage-0 flush */ }
  },
  flushAsync(yieldFn, budgetMs = 4.5) {
    return runFlush(this._flushGen(true), yieldFn, budgetMs);
  },
  *_flushGen(allowYield = false) {
    const _cloneRangkaMat = (mat) => {
      if (mat._rangkaMat) return mat._rangkaMat;
      const rm = mat.clone();
      rm.transparent = false;
      rm.depthWrite = true;
      rm.polygonOffset = true;
      rm.polygonOffsetFactor = 0;
      rm.polygonOffsetUnits = Math.min(mat.polygonOffset ? (mat.polygonOffsetUnits ?? -2.0) : -2.0, -8.0);
      if (mat.userData?._hasRkHook) {
        /* Share 100% the EXACT SAME compiled WebGL program via uRkEnable uniform (ZERO _rkNoPiston shader clones!) */
        rm.userData = Object.assign({}, mat.userData, {
          uni: Object.assign({}, mat.userData?.uni, { uRkEnable: { value: 1.0 } }),
        });
        rm.onBeforeCompile = mat.onBeforeCompile;
        rm.customProgramCacheKey = mat.customProgramCacheKey;
      } else {
        const origCompile = mat.onBeforeCompile;
        const origKey = mat.customProgramCacheKey;
        rm.userData = Object.assign({}, mat.userData);
        rm.customProgramCacheKey = () => (origKey ? origKey.call(rm) : (rm.userData?.patchKey || '')) + '_rkNoPiston';
        rm.onBeforeCompile = (sh, r) => {
          if (origCompile) origCompile.call(rm, sh, r);
          sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aRkFade;\nvarying float vRkF;');
          sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
            float _rkF = smoothstep(aRkFade.w * 0.85, aRkFade.w * 1.48, uPpm);
            vRkF = _rkF;
            if (_rkF < 0.999) transformed += aRkFade.xyz * (1.0 - _rkF);`);
          sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_rkF < 0.03) {
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            } else if (isOrthographic && uOrthoDepth.w != 0.0) {
              gl_Position.z += uOrthoDepth.w * 0.014;
            } else {
              vec4 _mvRk = mvPosition;
              _mvRk.xyz += (isPerspectiveMatrix(projectionMatrix) ? normalize(-_mvRk.xyz) : vec3(0.0, 0.0, 1.0)) * 0.014;
              vec4 _cRk = projectionMatrix * _mvRk;
              gl_Position.z = _cRk.z / _cRk.w * gl_Position.w;
            }
            #include <logdepthbuf_vertex>`);
          sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying float vRkF;');
          if (sh.fragmentShader.includes('#include <lights_physical_fragment>')) {
            sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_physical_fragment>', `roughnessFactor = mix(max(roughnessFactor, 0.74), roughnessFactor, vRkF);
              #include <lights_physical_fragment>`);
          }
        };
      }
      mat._rangkaMat = rm;
      return rm;
    };

    /* Pre-pass 0 (Build-Time Geometry Cleaner): strip hidden internal touching caps, intra-part duplicates & semantic coplanar duplicates across BOTH fid>=0 buildings AND fid<0 streetscape/corridors BEFORE merging! */
    {
      const byFid = new Map();
      let grouped = 0;
      for (const [mat, arr] of this.bins) {
        const isTrans = !!mat.transparent;
        if (isTrans) continue;
        for (let i = 0; i < arr.length; i++) {
          const g = arr[i];
          if (g.index || !g.attributes.position) continue;
          if (allowYield && (++grouped & 511) === 0) yield;
          const fid = g.userData?.fid ?? -1;
          let gKey;
          if (fid >= 0) {
            gKey = fid;
          } else {
            const bb = g.boundingBox;
            if (!bb || bb.isEmpty()) continue;
            gKey = `c_${Math.floor(((bb.min.x + bb.max.x) * 0.5) / 32)},${Math.floor(((bb.min.z + bb.max.z) * 0.5) / 32)}`;
          }
          let grp = byFid.get(gKey);
          if (!grp) { grp = []; byFid.set(gKey, grp); }
          grp.push({ geo: g, roleRank: g.userData?._semRole ?? 3 });
        }
      }
      const removed = yield* (allowYield ? faceStream.clean(byFid) : cleanFaceGroups(byFid.values(), false));
      byFid.clear();
      if (typeof window !== 'undefined') {
        const acc = window.__lmkDedupStats ||= { worker: faceStream.stats };
        for (const key of Object.keys(removed)) acc[key] = (acc[key] || 0) + removed[key];
      }
      if (removed.trisRemoved > 0) {
        for (const [mat, arr] of this.bins) {
          let wi = 0;
          for (let i = 0; i < arr.length; i++) {
            if (allowYield && i && (i & 1023) === 0) yield;
            const g = arr[i];
            if (g.attributes?.position?.count >= 3) arr[wi++] = g;
            else g.dispose();
          }
          arr.length = wi;
          if (wi === 0) this.bins.delete(mat);
        }
      }
    }

    /* Pre-pass 1: kumpulkan trunk utama per fid & statistik stack pita horizontal antar-bin (untuk deteksi cincin tertutup vs pelat atap!) */
    const fidTrunks = new Map();
    const stackStats = new Map();
    let _preCnt = 0;
    for (const [, arr] of this.bins) {
      for (const g of arr) {
        if (allowYield && ((++_preCnt & 255) === 0)) yield;
        if (!g.boundingBox) g.computeBoundingBox();
        const bb = g.boundingBox;
        const cx = (bb.min.x + bb.max.x) * 0.5, cz = (bb.min.z + bb.max.z) * 0.5;
        const dx = bb.max.x - bb.min.x, dy = bb.max.y - bb.min.y, dz = bb.max.z - bb.min.z;
        const fid = g.userData?.fid ?? (g.attributes.aMeta ? g.attributes.aMeta.getX(0) : -1);
        if (fid >= 0 && dy >= 3.2 && dx >= 2.8 && dz >= 2.8) {
          // Record built structural height separately from OSM and the
          // picking margin. Later district batches can raise an existing host.
          const owner = FT?.[fid];
          if (owner?.kind === 'b' && Number.isFinite(bb.max.y))
            owner.structureTop = Math.max(owner.structureTop || 0, bb.max.y);
          let list = fidTrunks.get(fid);
          if (!list) { list = []; fidTrunks.set(fid, list); }
          list.push({ cx, cz, minX: bb.min.x, maxX: bb.max.x, minY: bb.min.y, maxY: bb.max.y, minZ: bb.min.z, maxZ: bb.max.z });
        }
        if (dx >= 2.8 && dz >= 2.8 && bb.min.y >= 2.8) {
          const sk = Math.round(cx / 3) + ',' + Math.round(cz / 3);
          let st = stackStats.get(sk);
          if (!st) { st = { cnt: 0, maxTopY: -1e9 }; stackStats.set(sk, st); }
          if (bb.max.y > st.maxTopY) st.maxTopY = bb.max.y;
          if (dy <= 1.52) st.cnt++;
        }
      }
    }

    const _measureThin = (g, bb, dx, dy, dz, skInfo, isEmi = false, fid = -1) => {
      const pos = g.attributes.position;
      if (!pos || pos.count < 3) return null;
      const arr = pos.array, n = pos.count;
      /* 4-angle XZ rotating calipers (0°, 22.5°, 45°, 67.5°) -> ukuran penampang asli walau gedung miring 45°! */
      const cs = [1, 0.9238795, 0.7071068, 0.3826834], sn = [0, 0.3826834, 0.7071068, 0.9238795];
      let minXZ = 1e9, maxXZ = 0;
      for (let a = 0; a < 4; a++) {
        const ca = cs[a], sa = sn[a];
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (let i = 0; i < n; i++) {
          const x = arr[i * 3], z = arr[i * 3 + 2];
          const u = x * ca + z * sa, v = -x * sa + z * ca;
          if (u < u0) u0 = u; if (u > u1) u1 = u;
          if (v < v0) v0 = v; if (v > v1) v1 = v;
        }
        const su = u1 - u0, sv = v1 - v0;
        if (su < minXZ) minXZ = su;
        if (sv < minXZ) minXZ = sv;
        if (su > maxXZ) maxXZ = su;
        if (sv > maxXZ) maxXZ = sv;
      }
      /* 0) Thin HDR emissive LED strips (lbGlow/giGlow/piGlow/etc.): fade out smoothly before sub-pixel HDR strobing! */
      if (isEmi) {
        if (minXZ < 0.65 && dy < 0.95) return { w: Math.min(minXZ, dy), isRingBand: false, isMicro: false, isWaffle: false };
        return null;
      }
      /* 1) Vertical mullion / fin / pilaster / flagpole */
      if (minXZ < 0.75 && maxXZ < 1.42 && dy >= 1.25) {
        return { w: Math.max(minXZ, maxXZ * 0.58), isRingBand: false, isMicro: false, isWaffle: false };
      }
      /* 1B) Full-span architectural waffle-grid fin (SOHO, CP Residences, Grand Madison, Istiqlal): thin slab piercing tower width */
      if (minXZ < 1.18 && maxXZ >= 8.0 && dy >= 12.0) {
        return { w: minXZ, isRingBand: false, isMicro: false, isWaffle: true };
      }
      /* 2) Horizontal edge-mounted transom / spandrel / ledge / cornice strip */
      if (minXZ < 0.95 && dy < 0.95 && maxXZ >= 1.25) {
        return { w: Math.min(minXZ, dy), isRingBand: false, isMicro: false, isWaffle: false };
      }
      /* 3) Closed-ring horizontal facade band (APL 0.24m, Central Park 0.55m, Borobudur 1.05m, Mediterania 1.45m, Tomang/Cideng).
            Geometric trunk-enclosure invariant: a wide horizontal slab is ONLY a facade ring band if an actual vertical
            building trunk (`fidTrunks`) continues >= 1.5 m above it with >= 72% matching XZ footprint.
            This guarantees 100% of flat roof slabs, sunken roof decks, and podium decks stay permanently in macroCells (minZ=0)
            and NEVER vanish on zoom-out (e.g., Kantor Pos Besar w28705625)! */
      if (minXZ >= 6.0 && dy <= 1.50 && bb.min.y >= 2.8 && fid >= 0) {
        if ((skInfo && skInfo.cnt >= 3 && bb.max.y < skInfo.maxTopY - 0.35) || (dy <= 0.36 && bb.min.y >= 6.0 && skInfo && bb.max.y < skInfo.maxTopY - 0.5)) {
          const tList = fidTrunks.get(fid);
          let hasEnclosingTrunk = false;
          if (tList) {
            const scx = (bb.min.x + bb.max.x) * 0.5, scz = (bb.min.z + bb.max.z) * 0.5;
            const maxSpan = Math.max(dx, dz);
            for (let ti = 0; ti < tList.length; ti++) {
              const T = tList[ti];
              if (T.minY <= bb.min.y + 0.5 && T.maxY >= bb.max.y + 1.5
                  && (T.maxX - T.minX) >= dx * 0.72 && (T.maxZ - T.minZ) >= dz * 0.72
                  && Math.hypot(T.cx - scx, T.cz - scz) <= maxSpan * 0.25) {
                hasEnclosingTrunk = true;
                break;
              }
            }
          }
          if (hasEnclosingTrunk) return { w: dy, isRingBand: true, isMicro: false, isWaffle: false };
        }
      }
      return null;
    };

    const floats = attributePages(Float32Array), bytes = attributePages(Uint8Array);
    const _stampRkFade = (g, bb, cx, cz, dx, dy, dz, fid, info) => {
      const w = info.w, _tMul = GPU.tier ? 1 : 1.25;
      const fadePpm = (info.isMicro
        ? 0.88
        : info.isWaffle
          ? 0.52
          : (w < 0.28 ? 1.22 : w < 0.65 ? 0.78 : 0.48)) * _tMul;
      const pos = g.attributes.position, n = pos.count, arr = pos.array;
      const rk = floats(n * 4);
      const cy = (bb.min.y + bb.max.y) * 0.5;
      let outX = 0, outZ = 0;
      if (!info.isRingBand && !info.isMicro && !info.isWaffle && fid >= 0) {
        const list = fidTrunks.get(fid);
        if (list) {
          let bestD = 2.4, trunk = null;
          for (const T of list) {
            if (bb.max.y < T.minY - 1.5 || bb.min.y > T.maxY + 1.5) continue;
            const ddx = Math.max(T.minX - cx, 0, cx - T.maxX);
            const ddz = Math.max(T.minZ - cz, 0, cz - T.maxZ);
            const dd = Math.hypot(ddx, ddz);
            if (dd < bestD) { bestD = dd; trunk = T; }
          }
          if (trunk) {
            const vx = cx - trunk.cx, vz = cz - trunk.cz, vl = Math.hypot(vx, vz) || 1;
            outX = (vx / vl) * 0.08; outZ = (vz / vl) * 0.08;
          }
        }
      }
      const flatY = info.isRingBand || dy < 1.2;
      const ax = cx + outX, az = cz + outZ;
      for (let i = 0; i < n; i++) {
        const vx = arr[i * 3], vy = arr[i * 3 + 1], vz = arr[i * 3 + 2];
        let sx = 0, sy = 0, sz = 0;
        if (info.isRingBand) {
          /* ZERO inward radial crossing! Flatten strictly vertically in Y outside the glass perimeter! */
          sx = 0;
          sy = (cy - vy) * 0.94;
          sz = 0;
        } else if (info.isWaffle) {
          /* Wide waffle slabs shrink purely along Y at mid-height -> never cross glass plane! */
          sx = 0;
          sy = (cy - vy) * 0.92;
          sz = 0;
        } else if (info.isMicro) {
          sx = (cx - vx) * 0.94;
          sy = (cy - vy) * 0.94;
          sz = (cz - vz) * 0.94;
        } else {
          /* Vertical fins / edge transoms collapse around their own OUTER anchor (strictly outside glass!) */
          sx = (ax - vx) * 0.68;
          sy = flatY ? (cy - vy) * 0.88 : 0;
          sz = (az - vz) * 0.68;
        }
        rk[i * 4] = sx; rk[i * 4 + 1] = sy; rk[i * 4 + 2] = sz; rk[i * 4 + 3] = fadePpm;
      }
      g.setAttribute('aRkFade', new THREE.BufferAttribute(rk, 4));
      return fadePpm;
    };

    /* Shared cell accumulators collapsing archSolidPBR_shared, archGlassPBR_shared (134 mats), plain opaque MeshStandardMaterials (~960 uni_* calls), & simple emissives/3D channel letters (~900 calls)! */
    const mkBucketSet = () => ({ macro: new Map(), detail: new Map(), fine: new Map(), med: new Map() });
    const bSolid = mkBucketSet(), bSolidDS = mkBucketSet(), bGlass = mkBucketSet(), bPlainMatte = mkBucketSet(), bPlainMetal = mkBucketSet(), bPlainMatteDS = mkBucketSet(), bPlainMetalDS = mkBucketSet(), bUniEmi = mkBucketSet(), bUniEmiDS = mkBucketSet();
    const bPlainPoMap = new Map();
    const bChan3dCells = new Map();
    const _stampVertexColor = (g, mat) => {
      const n = g.attributes.position.count;
      const col = bytes(n * 3);
      const r = mat.color.r, gr = mat.color.g, b = mat.color.b;
      const existing = mat.vertexColors ? g.attributes.color : null;
      if (existing) {
        for (let i = 0; i < n; i++) {
          const cr = existing.getX(i) * r * 255, cg = existing.getY(i) * gr * 255, cb = existing.getZ(i) * b * 255;
          col[i * 3] = cr >= 255 ? 255 : cr <= 0 ? 0 : (cr + 0.5) | 0;
          col[i * 3 + 1] = cg >= 255 ? 255 : cg <= 0 ? 0 : (cg + 0.5) | 0;
          col[i * 3 + 2] = cb >= 255 ? 255 : cb <= 0 ? 0 : (cb + 0.5) | 0;
        }
      } else {
        const r8 = r >= 1 ? 255 : r <= 0 ? 0 : (r * 255 + 0.5) | 0;
        const g8 = gr >= 1 ? 255 : gr <= 0 ? 0 : (gr * 255 + 0.5) | 0;
        const b8 = b >= 1 ? 255 : b <= 0 ? 0 : (b * 255 + 0.5) | 0;
        for (let i = 0; i < n; i++) { col[i * 3] = r8; col[i * 3 + 1] = g8; col[i * 3 + 2] = b8; }
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
      return n;
    };
    const _stampArchSolidAttrs = (g, mat) => {
      const n = _stampVertexColor(g, mat);
      const uP = mat.userData?.uni?.uArchP?.value;
      const sc = uP ? uP.x : 0.36, wk = uP ? uP.y : 0.24, rg = uP ? uP.z : (mat.roughness ?? 0.62);
      const flk = uP ? uP.w : 0.85;
      const met = Math.max(0, Math.min(1.0, mat.metalness ?? 0.06));
      const pkW = (g.userData._surfaceTile ? 512 : 0) + (0.05 + met * 0.90) + Math.round(Math.max(0, Math.min(2.5, flk)) * 100) * 2.0;
      const am = floats(n * 4);
      for (let i = 0; i < n; i++) { am[i * 4] = sc; am[i * 4 + 1] = wk; am[i * 4 + 2] = rg; am[i * 4 + 3] = pkW; }
      g.setAttribute('aArchM', new THREE.BufferAttribute(am, 4));
    };
    const _stampArchGlassAttrs = (g, mat) => {
      const n = _stampVertexColor(g, mat);
      const uG = mat.userData?.uni?.uGlassP?.value;
      const uT = mat.userData?.uni?.uGlassTint?.value;
      const flH = uG ? uG.x : 3.6, bayW = uG ? uG.y : 2.4, envB = uG ? uG.z : 1.35;
      const nLit = uG ? uG.w : 0.95;
      const isWarm = uT && uT.x > 1.12;
      const pkW = isWarm ? -Math.abs(nLit) : Math.abs(nLit);
      const gm = floats(n * 4);
      for (let i = 0; i < n; i++) { gm[i * 4] = flH; gm[i * 4 + 1] = bayW; gm[i * 4 + 2] = envB; gm[i * 4 + 3] = pkW; }
      g.setAttribute('aGlassM', new THREE.BufferAttribute(gm, 4));
      const gf = floats(n);
      gf.fill(typeof g.userData?.fid === 'number' && g.userData.fid >= 0 ? g.userData.fid : -1);
      g.setAttribute('aGlassFid', new THREE.BufferAttribute(gf, 1));
    };
    const _stampUniEmiAttrs = (g, mat, isChan3d) => {
      const n = _stampVertexColor(g, mat);
      let cr = 1, cg = 1, cb = 1, useDiff = 0, b0 = 0, g0 = 0, e0 = 0, e1 = 0;
      const uni = mat.userData?.uni;
      if (isChan3d && uni?.uChGlowCol && uni?.uChGlow) {
        const cv = uni.uChGlowCol.value, gv = uni.uChGlow.value;
        cr = cv.x; cg = cv.y; cb = cv.z; useDiff = 0; b0 = gv.x; g0 = gv.y; e0 = 0.04; e1 = 0.62;
      } else if (uni?.uUniEmiCol && uni?.uUniEmiCfg) {
        const cv = uni.uUniEmiCol.value, kv = uni.uUniEmiCfg.value;
        cr = cv.x; cg = cv.y; cb = cv.z; useDiff = uni.uUniEmiDiff?.value || 0;
        b0 = kv.x; g0 = kv.y; e0 = kv.z; e1 = kv.w;
      } else if (mat.emissive) {
        const ei = mat.emissiveIntensity ?? 1;
        cr = mat.emissive.r * ei; cg = mat.emissive.g * ei; cb = mat.emissive.b * ei;
        useDiff = 0; b0 = 1.0; g0 = 0.0; e0 = 0.0; e1 = 0.0;
      }
      const ec = floats(n * 4);
      const ek = floats(n * 4);
      for (let i = 0; i < n; i++) {
        ec[i * 4] = cr; ec[i * 4 + 1] = cg; ec[i * 4 + 2] = cb; ec[i * 4 + 3] = useDiff;
        ek[i * 4] = b0; ek[i * 4 + 1] = g0; ek[i * 4 + 2] = e0; ek[i * 4 + 3] = e1;
      }
      g.setAttribute('aUEmiC', new THREE.BufferAttribute(ec, 4));
      g.setAttribute('aUEmiK', new THREE.BufferAttribute(ek, 4));
    };

    const batches = createLandmarkBatches(ctx, LMK_DETAIL, _rangkaDepthMatShared, _cloneRangkaMat, allowYield);
    let _binCnt = 0;
    for (const [mat, arr] of this.bins) {
      if (allowYield) yield;
      const emiSum = mat.emissive ? (mat.emissive.r + mat.emissive.g + mat.emissive.b) * (mat.emissiveIntensity ?? 1) : 0;
      const isEmissiveMat = emiSum > 0.01;
      const mKey = mat.userData?.patchKey || '';
      const origKey = mat.userData?.origKey || '';
      const hasCustomGroundPO = !!(mat.polygonOffset && (mat.polygonOffsetUnits < -2.5 || mat.polygonOffsetFactor < -0.5));
      const isExcludedMat = /(Roof|Pool|Lawn|Turf|Track|Plaza|Asph|Pad|Bike|Stripe|Zebra|Mark|Zoss|Court|Apron|Soil|Mulch|Trav|Sand|Gravel|Granite|Planter|Curb|Deck|Plinth|Step)/i.test(origKey || mKey)
        || hasCustomGroundPO || mat === tileM || mat === roofLM || mat === monasPlazaMat;
      const canRangka = !!mat.isMeshStandardMaterial && !mat.transparent && !isExcludedMat;
      const baseNoMapCore = !sampledUVMask(mat) && !mat.transparent && !mat.alphaTest && !mat.flatShading;
      const baseNoMapOk = baseNoMapCore && !isEmissiveMat;
      const baseCommonOk = baseNoMapOk && !mat.vertexColors;
      const baseOpaqueOk = baseCommonOk && mat.side === THREE.FrontSide;
      const solidPoMatch = !mat.polygonOffset || (Math.abs((mat.polygonOffsetFactor || 0) - 0) < 1e-3 && Math.abs((mat.polygonOffsetUnits || 0) - (-2.0)) < 1e-3);
      const glassPoMatch = !mat.polygonOffset || (Math.abs((mat.polygonOffsetFactor || 0) - 0) < 1e-3 && Math.abs((mat.polygonOffsetUnits || 0) - 2.0) < 1e-3);
      const canMergeSolid = mKey === 'archSolidPBR_shared' && baseOpaqueOk && solidPoMatch;
      const canMergeSolidDS = mKey === 'archSolidPBR_shared' && baseCommonOk && mat.side === THREE.DoubleSide && solidPoMatch;
      const canMergeGlass = mKey === 'archGlassPBR_shared' && baseOpaqueOk && glassPoMatch;
      const cacheKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
      const isPlainCanonical = !mKey || cacheKey === 'uni_t_1' || cacheKey === 'uni_f_1' || cacheKey === 'uni_t_0' || cacheKey === 'uni_f_0' || cacheKey === 'uni_p_t_1' || cacheKey === 'uni_p_f_1' || cacheKey === 'uni_h_t_1' || cacheKey === 'uni_h_f_1';
      const plainCommonNoTexBase = mat.isMeshStandardMaterial && baseNoMapCore && !mat.normalMap && !mat.roughnessMap && !mat.metalnessMap && !mat.emissiveMap && !mat.alphaMap && !mat.userData?.noMerge;
      const plainCommonNoTex = plainCommonNoTexBase && !mat.polygonOffset;
      const plainAttrsOk = !canMergeSolid && !canMergeSolidDS && !canMergeGlass && isPlainCanonical && plainCommonNoTexBase && !isEmissiveMat;
      const canMergePlain = plainAttrsOk && mat.side === THREE.FrontSide;
      const canMergePlainDS = plainAttrsOk && mat.side === THREE.DoubleSide;
      const isChan3d = mKey === 'chan3d_shared';
      const isUniEmiCanon = cacheKey === 'uni_emi_f_0' || cacheKey === 'uni_emi_f_1' || cacheKey === 'uni_emi_t_1' || cacheKey === 'uni_emi_t_0';
      const isStaticPlainEmi = isPlainCanonical && isEmissiveMat;
      const emiAttrsOk = !canMergeSolid && !canMergeSolidDS && !canMergeGlass && !canMergePlain && !canMergePlainDS
        && plainCommonNoTex && (isChan3d || (isUniEmiCanon && emiSum <= 0.12) || isStaticPlainEmi);
      const canMergeEmi = emiAttrsOk && mat.side === THREE.FrontSide;
      const canMergeEmiDS = emiAttrsOk && mat.side === THREE.DoubleSide;
      const isMetalPlain = (mat.metalness ?? 0) >= 0.40;
      let plainPoBucket = null;
      if ((canMergePlain || canMergePlainDS) && mat.polygonOffset) {
        const poMat = _getPlainPoMat(isMetalPlain, canMergePlainDS, mat.polygonOffsetFactor, mat.polygonOffsetUnits);
        plainPoBucket = bPlainPoMap.get(poMat);
        if (!plainPoBucket) { plainPoBucket = mkBucketSet(); bPlainPoMap.set(poMat, plainPoBucket); }
      }
      const mergeSet = canMergeSolid ? bSolid : canMergeSolidDS ? bSolidDS : canMergeGlass ? bGlass
        : plainPoBucket ? plainPoBucket
        : canMergePlain ? (isMetalPlain ? bPlainMetal : bPlainMatte)
        : canMergePlainDS ? (isMetalPlain ? bPlainMetalDS : bPlainMatteDS)
        : canMergeEmi ? bUniEmi : canMergeEmiDS ? bUniEmiDS : null;
      const macroCells = mergeSet ? mergeSet.macro : new Map();
      const detailCells = mergeSet ? mergeSet.detail : new Map();
      const fineCells = mergeSet ? mergeSet.fine : new Map();
      const medCells = mergeSet ? mergeSet.med : new Map();
      const macroCellM = (canMergeSolid || canMergeSolidDS) ? 1024 : 1680;
      for (const g of arr) {
        if (allowYield && ((++_binCnt & 127) === 0)) yield;
        if (canMergeSolid || canMergeSolidDS) _stampArchSolidAttrs(g, mat);
        else if (canMergeGlass) _stampArchGlassAttrs(g, mat);
        else if (canMergePlain || canMergePlainDS) _stampVertexColor(g, mat);
        else if (canMergeEmi || canMergeEmiDS) _stampUniEmiAttrs(g, mat, isChan3d);
        const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) * 0.5, cz = (bb.min.z + bb.max.z) * 0.5;
        const dx = bb.max.x - bb.min.x, dy = bb.max.y - bb.min.y, dz = bb.max.z - bb.min.z;
        const s0 = Math.min(dx, dy, dz), s2 = Math.max(dx, dy, dz), s1 = dx + dy + dz - s0 - s2;
        const keepMacro = !!g.userData?.keepMacro;
        // Automatically route rooftop furniture, benches, bollards, AC racks, and thin railings into overview-culled LMK_DETAIL.
        // Never promote wide flat horizontal slabs/planter caps (dx/dz >= 1.1m && dy <= 0.30m) into asymmetric rangka view-bias!
        const isFlatHorizCap = dy <= 0.30 && Math.min(dx, dz) >= 1.10;
        const isMicro = !keepMacro && !isFlatHorizCap && (
          (s2 < 2.25 && dy < 2.05 && s0 < 1.25) ||
          (s1 < 0.28 && s2 < 5.5 && dy < 3.8)
        );
        let target = (isChan3d && !keepMacro && canMergeEmi) ? bChan3dCells : macroCells;
        if (isChan3d && !keepMacro && canMergeEmi) {
          // 3D channel letters stay in a dedicated non-rangka detail cell map (`minZ: 0.62`, zero aRkFade mismatch!).
        } else if (isMicro && canRangka) {
          const fid = g.userData?.fid ?? (g.attributes.aMeta ? g.attributes.aMeta.getX(0) : -1);
          _stampRkFade(g, bb, cx, cz, dx, dy, dz, fid, { w: s1, isRingBand: false, isMicro: true, isWaffle: false });
          target = detailCells;
        } else if (isMicro && !isExcludedMat && !mergeSet) {
          target = detailCells;
        } else if (!keepMacro && canRangka) {
          const fid = g.userData?.fid ?? (g.attributes.aMeta ? g.attributes.aMeta.getX(0) : -1);
          const skInfo = stackStats.get(Math.round(cx / 3) + ',' + Math.round(cz / 3));
          const info = _measureThin(g, bb, dx, dy, dz, skInfo, isEmissiveMat, fid);
          if (info !== null) {
            /* Standalone grounded vertical poles/flagpoles/lamp-masts must NEVER be culled into fineCells (dropped on mobileLite!) */
            let isStandaloneMast = false;
            if (!isEmissiveMat && !info.isRingBand && !info.isWaffle && bb.min.y <= 1.25 && dy >= 2.6 && dx < 1.2 && dz < 1.2) {
              isStandaloneMast = true;
              if (fid >= 0) {
                const tList = fidTrunks.get(fid);
                if (tList) {
                  for (const T of tList) {
                    const ddx = Math.max(T.minX - cx, 0, cx - T.maxX);
                    const ddz = Math.max(T.minZ - cz, 0, cz - T.maxZ);
                    if (Math.hypot(ddx, ddz) < 1.35 && bb.max.y <= T.maxY + 1.2) { isStandaloneMast = false; break; }
                  }
                }
              }
            }
            if (!isStandaloneMast) {
              const fadePpm = _stampRkFade(g, bb, cx, cz, dx, dy, dz, fid, info);
              target = fadePpm >= 1.0 ? fineCells : medCells;
            }
          }
        }
        const cellM = target === macroCells ? macroCellM : DETAIL_CELL_M;
        const k = Math.floor(cx / cellM) + ',' + Math.floor(cz / cellM);
        if (!target.has(k)) target.set(k, []);
        target.get(k).push(g);
      }
      if (mergeSet) { arr.length = 0; this.bins.delete(mat); continue; }
      yield* batches.emit({ macro: macroCells, detail: detailCells, fine: fineCells, med: medCells }, mat, null, false);
      arr.length = 0;
      this.bins.delete(mat);
    }
    yield* batches.emit(bSolid, _archSolidMergedBase, _archSolidMergedRk);
    yield* batches.emit(bSolidDS, _archSolidMergedDS, _archSolidMergedDSRk);
    yield* batches.emit(bGlass, _archGlassMergedBase, _archGlassMergedRk);
    yield* batches.emit(bPlainMatte, _plainMatteMergedBase, _cloneRangkaMat(_plainMatteMergedBase));
    yield* batches.emit(bPlainMetal, _plainMetalMergedBase, _cloneRangkaMat(_plainMetalMergedBase));
    yield* batches.emit(bPlainMatteDS, _plainMatteMergedDS, _cloneRangkaMat(_plainMatteMergedDS));
    yield* batches.emit(bPlainMetalDS, _plainMetalMergedDS, _cloneRangkaMat(_plainMetalMergedDS));
    for (const [poMat, poSet] of bPlainPoMap) {
      yield* batches.emit(poSet, poMat, _cloneRangkaMat(poMat));
    }
    bPlainPoMap.clear();
    yield* batches.emit(bUniEmi, _uniEmiMergedBase, _uniEmiMergedRk);
    yield* batches.emit(bUniEmiDS, _uniEmiMergedDS, _uniEmiMergedDSRk);
    yield* batches.signs(bChan3dCells, _uniEmiMergedBase);
    window.__modKey = '';
    this.bins.clear();
  } };
const LK = (() => {
  const frame = (cx, cz, a) => { const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]]; return { cx, cz, a, u, v, ry: -a, P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv], P3: (du, dv, y) => [cx + u[0] * du + v[0] * dv, y, cz + u[1] * du + v[1] * dv] }; };
  const obbOf = ring => { const [cx, cz] = centroid(ring); let sxx = 0, szz = 0, sxz = 0; ring.forEach(([x, z]) => { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); });
    const fr = frame(cx, cz, 0.5 * Math.atan2(2 * sxz, sxx - szz));
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of ring) { const du = (x - cx) * fr.u[0] + (z - cz) * fr.u[1], dv = (x - cx) * fr.v[0] + (z - cz) * fr.v[1]; u0 = Math.min(u0, du); u1 = Math.max(u1, du); v0 = Math.min(v0, dv); v1 = Math.max(v1, dv); }
    return Object.assign(fr, { u0, u1, v0, v1, L: u1 - u0, W: v1 - v0 }); };
  const box = (fr, du, dv, y0, lu, h, lv) => { const [x, z] = fr.P(du, dv); return cachedBoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h / 2, z); };
  const cyl = (x, z, y0, h, r0, r1, seg = 12) => cachedCylinderGeometry(r1, r0, h, seg).translate(x, y0 + h / 2, z);
  const ext = (rings, y0, y1) => { const sh = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1]))); rings.slice(1).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))));
    return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0, 0); };
  /* Orientasikan semua segitiga miring (atap/lereng, |ny| > 0.05) menghadap +Y tanpa duplikasi backface 2x; hanya gandakan backface bila doubleSided = true */
  const tris = (pts, doubleSided = false) => {
    const pos = [];
    for (let i = 0; i < pts.length; i += 3) {
      let a = pts[i], b = pts[i + 1], c = pts[i + 2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-8) continue;
      if (!doubleSided && ny < -0.05 * len) { const tmp = b; b = c; c = tmp; }
      pos.push(...a, ...b, ...c);
      if (doubleSided) pos.push(...a, ...c, ...b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  };
  const quad = (a, b, c, d) => [a, b, c, a, c, d];
  const rect = (fr, u0, u1, v0, v1) => [fr.P(u0, v0), fr.P(u1, v0), fr.P(u1, v1), fr.P(u0, v1)];
  /* atap pelana sepanjang u: dua bidang miring (genteng) + dua segitiga ujung (dinding, winding keluar di u0=-U & u1=+U) */
  const gable = (fr, u0, u1, hw, ye, yr, ov = 0.6) => ({ roof: tris([...quad(fr.P3(u0 - ov, -hw - ov, ye - ov * (yr - ye) / hw), fr.P3(u1 + ov, -hw - ov, ye - ov * (yr - ye) / hw), fr.P3(u1 + ov, 0, yr + 0.05), fr.P3(u0 - ov, 0, yr + 0.05)),
      ...quad(fr.P3(u0 - ov, hw + ov, ye - ov * (yr - ye) / hw), fr.P3(u1 + ov, hw + ov, ye - ov * (yr - ye) / hw), fr.P3(u1 + ov, 0, yr + 0.05), fr.P3(u0 - ov, 0, yr + 0.05))]),
    ends: tris([fr.P3(u0, -hw, ye), fr.P3(u0, hw, ye), fr.P3(u0, 0, yr), fr.P3(u1, hw, ye), fr.P3(u1, -hw, ye), fr.P3(u1, 0, yr)]) });
  const hip = (fr, u0, u1, v0, v1, ye, yr) => { const hw = (v1 - v0) / 2, vc = (v0 + v1) / 2, r0 = Math.min(u0 + hw, (u0 + u1) / 2), r1 = Math.max(u1 - hw, (u0 + u1) / 2);
    const A = fr.P3(u0, v0, ye), B = fr.P3(u1, v0, ye), C = fr.P3(u1, v1, ye), D = fr.P3(u0, v1, ye), R0 = fr.P3(r0, vc, yr), R1 = fr.P3(r1, vc, yr);
    return tris([...quad(A, B, R1, R0), ...quad(C, D, R0, R1), D, A, R0, B, C, R1]); };
  /* per tepi ring (CCW): t = arah tepi, n = normal keluar (sama dengan GB.walls) */
  const edges = (ring, minL = 0.5) => { const o = []; for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < minL) continue;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; o.push({ a, b, l, t, n: [t[1], -t[0]], fr: frame(a[0], a[1], Math.atan2(t[1], t[0])) }); } return o; };
  const dedupe = ring => ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.3; });
  const _cleanRing = (rg) => {
    const clean = [];
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], prev = clean.length ? clean[clean.length - 1] : null;
      if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-4) clean.push(p);
    }
    if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) <= 1e-4) clean.pop();
    return clean;
  };
  /* True edge-normal miter polygon offset (d > 0 = outward, d < 0 = inward), duplicate-safe & delegated to shared `tectonic-kernel.js` */
  const offR = (rg, d) => {
    if (!rg || rg.length < 3 || Math.abs(d) < 1e-5) return rg;
    const clean = _cleanRing(rg);
    if (clean.length < 3) return rg;
    return kernelOffR(clean, d);
  };
  /* Concave-safe inward polygon inset aligned with shared `tectonic-kernel.js` (progressive backoff guarantees non-null return for all landmark callers!) */
  const safeInset = (rg, dist) => {
    if (!rg || rg.length < 3 || dist <= 0) return rg;
    const clean = _cleanRing(rg);
    if (clean.length < 3) return rg;
    let d = dist;
    for (let k = 0; k < 6; k++) {
      const cand = kernelSafeInset(clean, d);
      if (cand) return cand;
      d *= 0.55;
    }
    return kernelSafeInset(clean, Math.min(0.25, dist * 0.15)) || kernelOffR(clean, -Math.min(0.25, dist * 0.15));
  };
  const chamferRing = (rg, c = 0.6) => kernelChamferRing(rg, c);
  const dominantWallAngle = (rg) => kernelDominantWallAngle(rg);
  const safeRoofBox = (rg, opts = {}) => {
    const sb = kernelSafeRoofBox(rg, opts);
    if (!sb) return null;
    const [rcx, rcz] = centroid(rg);
    return { ...sb, fr: frame(rcx, rcz, sb.ang) };
  };
  /* Guaranteed non-coplanar hollow perimeter parapet wall for concave or convex rings (ZERO solid cap z-fighting!) */
  const hollowParapet = (rg, y0, y1, outerOff = 0.0, wallThick = 1.35) => {
    const outR = Math.abs(outerOff) > 1e-4 ? (outerOff > 0 ? offR(rg, outerOff) : safeInset(rg, -outerOff)) : rg;
    const inR = safeInset(outR, wallThick);
    return ext([outR, [...inR].reverse()], y0, y1);
  };
  /* True OBB-centered rectangular hipped roof (handles L < W automatically, centered on true OBB midpoint, ZERO overhang!) */
  const hipOBB = (o, yBase, hPeak, ov = 0.45) => {
    const u0 = o.u0 - ov, u1 = o.u1 + ov, v0 = o.v0 - ov, v1 = o.v1 + ov;
    if ((u1 - u0) >= (v1 - v0)) return hip(o, u0, u1, v0, v1, yBase, yBase + hPeak);
    const frRot = frame(o.cx, o.cz, o.a + Math.PI * 0.5);
    return hip(frRot, v0, v1, -u1, -u0, yBase, yBase + hPeak);
  };
  /* Polygon-conforming sloped Javanese Limasan / Joglo roof with true full-span ridge, 2-tier tropical crown on wide spans,
     3D raised ridge cap (nok/bubungan), 3D diagonal hip ribs (jurai), & closed eave fascia board (lisplang) — ZERO flat tabletop loaves! */
  const polyLimasan = (rg, yBase, hPeak, eaveOut = 0.40, maxInset = 6.5, steps = 5) => {
    const baseR = eaveOut > 0 ? offR(rg, eaveOut) : _cleanRing(rg);
    const n = baseR.length;
    if (n < 3) return tris([]);

    /* Probe maximum true polygon inset so wide roofs NEVER collapse into giant flat horizontal tabletops! */
    const canInset = (ring, d) => {
      const cand = kernelSafeInset(ring, d);
      return cand && cand.length === ring.length ? cand : null;
    };
    let dMax = maxInset;
    while (dMax > 0.6 && !canInset(baseR, dMax)) dMax *= 0.72;
    /* For architectural pitched roofs (maxInset >= 1.2 & hPeak >= 1.2), extend inset to true full-span ridge spine! */
    let dFull = dMax;
    if (maxInset >= 1.2 && hPeak >= 1.2) {
      let hi = Math.max(dMax, 18.0);
      while (hi > dFull + 0.4 && !canInset(baseR, hi)) hi *= 0.78;
      let lo = dFull, probeHi = Math.max(dFull * 2.6, hi * 1.35);
      for (let it = 0; it < 7; it++) {
        const mid = (lo + probeHi) * 0.5;
        if (canInset(baseR, mid)) lo = mid; else probeHi = mid;
      }
      dFull = Math.max(dMax, lo * 0.93);
    }

    const pts = [];
    const pushQuad = (a, b, c, d) => { pts.push(a, b, c, a, c, d); };
    const pushRib = (p0, p1, halfW = 0.13, lift = 0.14) => {
      const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
      const hLen = Math.hypot(dx, dz);
      if (hLen < 0.35) return;
      const px = (-dz / hLen) * halfW, pz = (dx / hLen) * halfW;
      const aL = [p0[0] + px, p0[1] - 0.02, p0[2] + pz];
      const aR = [p0[0] - px, p0[1] - 0.02, p0[2] - pz];
      const aT = [p0[0], p0[1] + lift, p0[2]];
      const bL = [p1[0] + px, p1[1] - 0.02, p1[2] + pz];
      const bR = [p1[0] - px, p1[1] - 0.02, p1[2] - pz];
      const bT = [p1[0], p1[1] + lift, p1[2]];
      pushQuad(aL, bL, bT, aT);
      pushQuad(aT, bT, bR, aR);
      pts.push(aL, aT, aR, bR, bT, bL);
    };

    const emitLoft = (layers) => {
      for (let l = 0; l < layers.length - 1; l++) {
        const [r0, y0] = layers[l], [r1, y1] = layers[l + 1];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          pushQuad([r0[i][0], y0, r0[i][1]], [r0[j][0], y0, r0[j][1]], [r1[j][0], y1, r1[j][1]], [r1[i][0], y1, r1[i][1]]);
        }
      }
      /* 3D raised diagonal hip ribs (jurai luar) along every corner spine */
      const [rBot, yBot] = layers[0], [rTop, yTop] = layers[layers.length - 1];
      if (yTop - yBot >= 0.9) {
        for (let i = 0; i < n; i++) {
          pushRib([rBot[i][0], yBot, rBot[i][1]], [rTop[i][0], yTop, rTop[i][1]], 0.13, 0.14);
        }
      }
    };

    const parts = [];
    const useTwoTier = (maxInset >= 1.8 && hPeak >= 2.2 && dFull >= 5.2 && dFull > maxInset * 1.18);
    let topR = baseR, topY = yBase + hPeak;

    if (useTwoTier) {
      /* Authentic 2-tier Javanese Limasan / institutional tropical roof: lower overhang skirt + shadow clerestory neck + steeper upper crown rising to real ridge! */
      const dMid = dFull * 0.44;
      const hLow = hPeak * 0.42;
      const lowLayers = [[baseR, yBase]];
      const lowSteps = Math.max(2, Math.floor(steps * 0.5));
      for (let s = 1; s <= lowSteps; s++) {
        const t = s / lowSteps;
        const rS = canInset(baseR, dMid * t);
        if (!rS) break;
        lowLayers.push([rS, yBase + hLow * Math.pow(t, 0.90)]);
      }
      emitLoft(lowLayers);
      const [midR, yMidActual] = lowLayers[lowLayers.length - 1];

      /* Recessed shadow clerestory neck (0.34 m tall) + overhanging upper eave skirt */
      const neckR = canInset(baseR, dMid + 0.30) || midR;
      const yNeckTop = yMidActual + 0.34;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        pushQuad([midR[i][0], yMidActual, midR[i][1]], [midR[j][0], yMidActual, midR[j][1]], [neckR[j][0], yMidActual, neckR[j][1]], [neckR[i][0], yMidActual, neckR[i][1]]);
        pushQuad([neckR[i][0], yMidActual, neckR[i][1]], [neckR[j][0], yMidActual, neckR[j][1]], [neckR[j][0], yNeckTop, neckR[j][1]], [neckR[i][0], yNeckTop, neckR[i][1]]);
      }

      /* Upper hip crown rising cleanly from overhanging upper eave (midR) to true narrow ridge spine (dFull)! */
      const upBaseR = midR;
      const hUp = hPeak * 0.78;
      const upLayers = [[upBaseR, yNeckTop]];
      const upSteps = Math.max(2, steps - lowSteps + 1);
      for (let s = 1; s <= upSteps; s++) {
        const t = s / upSteps;
        const dCur = dMid + (dFull - dMid) * t;
        const rS = canInset(baseR, dCur);
        if (!rS) break;
        upLayers.push([rS, yNeckTop + hUp * Math.pow(t, 0.86)]);
      }
      emitLoft(upLayers);
      [topR, topY] = upLayers[upLayers.length - 1];
      /* Upper eave fascia lip + closed underside soffit */
      parts.push(hollowParapet(upBaseR, yNeckTop - 0.16, yNeckTop + 0.03, 0.0, 0.42));
    } else {
      const layers = [[baseR, yBase]];
      const useInset = dFull;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const rS = canInset(baseR, useInset * t);
        if (!rS) break;
        /* Subtle authentic concave Javanese Limasan slope curve */
        const yS = yBase + hPeak * Math.pow(t, 0.88);
        layers.push([rS, yS]);
      }
      emitLoft(layers);
      [topR, topY] = layers[layers.length - 1];
    }

    /* 1) Closed eave fascia board (lisplang, 0.24 m tall) + closed underside soffit */
    if (hPeak >= 0.8) {
      parts.push(hollowParapet(baseR, yBase - 0.24, yBase + 0.02, 0.0, Math.max(0.45, eaveOut + 0.20)));
    }
    /* 2) Watertight top cap + raised 3D ridge cap (nok/bubungan, +0.22 m proud crest!) */
    const slopeGeo = tris(pts);
    parts.unshift(slopeGeo);
    parts.push(ext([topR], topY - 0.12, topY + 0.04));
    if (hPeak >= 1.1) {
      const nokR = offR(topR, 0.14);
      if (nokR && nokR.length >= 3) parts.push(ext([nokR], topY + 0.02, topY + 0.24));
    }

    const merged = mergeGeometries(parts.filter(Boolean).map(g => {
      const ng = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(ng.attributes)) if (k !== 'position' && k !== 'normal') ng.deleteAttribute(k);
      if (!ng.attributes.normal) ng.computeVertexNormals();
      return ng;
    }));
    return merged || slopeGeo;
  };
  /* Tectonic Builder 1: Positive-Negative Recessed Facade Bay Grid (reads crisp even in untextured clay!) */
  const recessedBayGrid = (lmk, fr, opts) => {
    const {
      u0, u1, y0, y1, vFace = 0, outDir = 1,
      cols = 4, floors = 4, pierW = 0.68, spandrelH = 0.92,
      recessD = 0.42, sillD = 0.14, wallMat, glassMat, sillMat = null, fid = -1,
    } = opts;
    const spanU = u1 - u0, spanY = y1 - y0;
    if (spanU <= 0.5 || spanY <= 0.5) return;
    const uMid = (u0 + u1) * 0.5;
    // Recessed glazing backing plane strictly behind pier/spandrel front plane
    if (glassMat) {
      lmk.put(glassMat, box(fr, uMid, vFace - outDir * (recessD - 0.08), y0 + 0.15, spanU - 0.25, spanY - 0.30, 0.16), fid);
    }
    const frameD = recessD + 0.16;
    const vMidFrame = vFace - outDir * (recessD * 0.5 - 0.08);
    // Vertical structural piers
    for (let c = 0; c <= cols; c++) {
      const u = u0 + (c / Math.max(1, cols)) * spanU;
      lmk.put(wallMat, box(fr, u, vMidFrame, y0, pierW, spanY, frameD), fid);
    }
    // Horizontal spandrel beams + projecting drip sills
    const vSill = vFace + outDir * (0.08 + sillD * 0.5);
    for (let f = 0; f <= floors; f++) {
      const y = y0 + (f / Math.max(1, floors)) * (spanY - spandrelH);
      lmk.put(wallMat, box(fr, uMid, vMidFrame, y, spanU + pierW * 0.5, spandrelH, frameD), fid);
      if (f > 0 && sillD > 0) {
        lmk.put(sillMat || wallMat, box(fr, uMid, vSill, y + spandrelH - 0.06, spanU + pierW * 0.5, 0.14, sillD + 0.10), fid);
      }
    }
  };

  /* Tectonic Builder 2: Mechanically Anchored Canopy (Steel Tension Tie-Rods OR Grounded Columns) */
  const tectonicCanopy = (lmk, fr, opts) => {
    const {
      uMid = 0, vWall = 0, outDir = 1, yCanopy = 5.8, width = 18.0, depth = 4.6, thick = 0.48,
      support = 'tie-rods', yAnchor = 9.4, nSupports = 4, wallEmbed = 0.40,
      fasciaMat, soffitMat, glassMat, steelMat, colMat = null, glowMat = null, fid = -1,
    } = opts;
    const vCenter = vWall + outDir * (depth * 0.5 - wallEmbed * 0.5);
    const totalD = depth + wallEmbed;
    // Wall-embedded steel transom header
    lmk.put(steelMat || fasciaMat, box(fr, uMid, vWall - outDir * (wallEmbed * 0.35), yCanopy - 0.04, width + 0.4, thick + 0.12, wallEmbed + 0.32), fid);
    // Perimeter fascia frame & dark recessed soffit
    lmk.put(fasciaMat, box(fr, uMid, vCenter, yCanopy, width, thick, totalD), fid);
    if (soffitMat) lmk.put(soffitMat, box(fr, uMid, vCenter, yCanopy - 0.06, width - 0.8, 0.10, totalD - 0.6), fid);
    if (glowMat)   lmk.put(glowMat,   box(fr, uMid, vWall + outDir * (depth - 0.8), yCanopy - 0.08, width - 1.4, 0.08, 0.22), fid);
    if (glassMat)  lmk.put(glassMat,  box(fr, uMid, vCenter + outDir * 0.15, yCanopy + thick, width - 1.2, 0.12, depth - 1.0), fid);
    // Structural support assembly
    const nS = Math.max(2, nSupports);
    for (let i = 0; i < nS; i++) {
      const u = uMid - width * 0.40 + (i / (nS - 1)) * (width * 0.80);
      if (support === 'tie-rods') {
        const pWall = fr.P3(u, vWall - outDir * 0.08, yAnchor);
        const pCan  = fr.P3(u, vWall + outDir * (depth - 0.55), yCanopy + thick * 0.6);
        // Wall gusset plate & front clevis lug
        lmk.put(steelMat || fasciaMat, box(fr, u, vWall + outDir * 0.12, yAnchor - 0.24, 0.38, 0.48, 0.42), fid);
        lmk.put(steelMat || fasciaMat, box(fr, u, vWall + outDir * (depth - 0.55), yCanopy + thick * 0.5, 0.28, 0.28, 0.34), fid);
        // Exact point-to-point diagonal tubular steel tie-rod via shared `tectonic-kernel.js`
        lmk.put(steelMat || fasciaMat, tubeBetween(pWall, pCan, 0.065, 7), fid);
      } else {
        const [px, pz] = fr.P(u, vWall + outDir * (depth - 0.75));
        lmk.put(steelMat || fasciaMat, cyl(px, pz, 0.0, 0.48, 0.52, 0.46, 10), fid);
        lmk.put(colMat || fasciaMat,   cyl(px, pz, 0.48, Math.max(0.5, yCanopy - 0.48), 0.36, 0.32, 10), fid);
      }
    }
  };

  /* Tectonic Builder 3: Profiled Non-Coplanar Roof Parapet + Overhanging Coping + Guardrail */
  const profiledParapet = (lmk, ring, yRoof, opts) => {
    const {
      parH = 1.25, wallT = 0.95, capOut = 0.24, capH = 0.22,
      deckMat, wallMat, capMat, railMat = null, railH = 0.95, fid = -1,
    } = opts;
    if (deckMat) {
      const deckR = safeInset(ring, Math.max(0.25, wallT * 0.45));
      lmk.put(deckMat, ext([deckR], yRoof - 0.25, yRoof + 0.06), fid);
    }
    if (wallMat) lmk.put(wallMat, hollowParapet(ring, yRoof - 0.35, yRoof + parH, 0.04, wallT), fid);
    if (capMat)  lmk.put(capMat,  hollowParapet(ring, yRoof + parH, yRoof + parH + capH, capOut, wallT + capOut), fid);
    if (railMat) {
      const railR = offR(ring, -wallT * 0.45);
      const yTop = yRoof + parH + capH;
      for (const e of edges(railR, 2.5)) {
        lmk.put(railMat, box(e.fr, e.l * 0.5, 0, yTop + railH - 0.08, e.l + 0.08, 0.07, 0.07), fid);
        const nP = Math.max(2, Math.floor(e.l / 4.5));
        for (let k = 0; k <= nP; k++) {
          lmk.put(railMat, box(e.fr, (k / nP) * e.l, 0, yTop, 0.07, railH, 0.07), fid);
        }
      }
    }
  };

  /* Tectonic Builder 4: Flush-Recessed Architectural Videotron Housing (Zero Floating, Zero Mullion Overlap) */
  const tectonicVideotronHousing = (lmk, fr, opts) => {
    const {
      uMid = 0, vWall = 0, outDir = 1, y0, w, h,
      embed = 0.35, protrude = 0.52, frameT = 0.42, chassisMat, browMat = null, fid = -1,
    } = opts;
    const totalD = embed + protrude;
    const vMid = vWall + outDir * (protrude - totalD * 0.5);
    lmk.put(chassisMat, box(fr, uMid, vMid, y0 - frameT * 0.5, w + frameT * 2, h + frameT, totalD), fid);
    if (browMat) {
      lmk.put(browMat, box(fr, uMid, vMid + outDir * 0.12, y0 + h + frameT * 0.5, w + frameT * 2 + 0.24, 0.24, totalD + 0.28), fid);
      lmk.put(browMat, box(fr, uMid, vMid + outDir * 0.12, y0 - frameT * 0.5 - 0.22, w + frameT * 2 + 0.24, 0.22, totalD + 0.28), fid);
    }
    const [cx, cz] = fr.P(uMid, vWall);
    // transit-decor.js panel(): nx = tz, nz = -tx. For outward normal (ox, oz) = (fr.v[0]*outDir, fr.v[1]*outDir):
    // tz = ox, tx = -oz!
    const ox = fr.v[0] * outDir, oz = fr.v[1] * outDir;
    return { cx, cz, tx: -oz, tz: ox, w, h, y0, off: protrude + 0.04, noFrame: true };
  };

  /* Tectonic Builder 5: True Curved-Corner Architectural LED Housing (e.g. City Vision "The Curved") */
  const curvedCornerHousing = (lmk, cx, cz, y0, radius, arcStart, arcSpan, h, opts = {}) => {
    const { radialDepth = 1.4, segs = 12, chassisMat, browMat = null, fid = -1 } = opts;
    const rIn = Math.max(0.5, radius - radialDepth);
    const sh = new THREE.Shape();
    sh.absarc(0, 0, radius, -arcStart, -(arcStart + arcSpan), arcSpan > 0);
    sh.absarc(0, 0, rIn, -(arcStart + arcSpan), -arcStart, arcSpan < 0);
    sh.closePath();
    const gBody = new THREE.ExtrudeGeometry(sh, { depth: h + 0.48, bevelEnabled: false, curveSegments: segs }).rotateX(-Math.PI / 2).translate(cx, y0 - 0.24, cz);
    lmk.put(chassisMat, gBody, fid);
    if (browMat) {
      const shB = new THREE.Shape();
      shB.absarc(0, 0, radius + 0.26, -arcStart, -(arcStart + arcSpan), arcSpan > 0);
      shB.absarc(0, 0, Math.max(0.4, rIn - 0.1), -(arcStart + arcSpan), -arcStart, arcSpan < 0);
      shB.closePath();
      lmk.put(browMat, new THREE.ExtrudeGeometry(shB, { depth: 0.26, bevelEnabled: false, curveSegments: segs }).rotateX(-Math.PI / 2).translate(cx, y0 + h + 0.24, cz), fid);
      lmk.put(browMat, new THREE.ExtrudeGeometry(shB, { depth: 0.24, bevelEnabled: false, curveSegments: segs }).rotateX(-Math.PI / 2).translate(cx, y0 - 0.48, cz), fid);
    }
    return { cx, cz, y0, h, curved: true, radius: radius + 0.06, arcStart, arcSpan, segs };
  };

  return {
    frame, obbOf, box, cyl, ext, tris, quad, rect, gable, hip, edges, dedupe,
    offR, safeInset, chamferRing, dominantWallAngle, safeRoofBox,
    hollowParapet, hipOBB, polyLimasan,
    recessedBayGrid, tectonicCanopy, profiledParapet, tectonicVideotronHousing, curvedCornerHousing,
  };
})();
/* ---------- TOOLKIT ORNAMEN ARSITEKTUR PROSEDURAL (ORN): kolom berkanelur Doria/Ionia/Korintia, pediment berdentil & akroteria,
   Garuda Pancasila ekstrusi, jendela krepyak berdaun kayu, busur ogive & tracery Neo-Gotik, jendela mawar 12 jari, bulan-bintang, kuda perunggu ---------- */
const ORN = (() => {
  const V2 = (a, b) => new THREE.Vector2(a, b), V3 = (a, b, c) => new THREE.Vector3(a, b, c);
  const urn = (x, z, y0, s, fid, mat = marble) => {
    const prof = [V2(0, 0), V2(0.32, 0), V2(0.32, 0.12), V2(0.18, 0.2), V2(0.14, 0.38), V2(0.34, 0.62), V2(0.32, 0.85), V2(0.22, 0.96), V2(0.28, 1.04), V2(0.12, 1.18), V2(0.02, 1.32)].map(p => p.multiplyScalar(s));
    LMK.put(mat, new THREE.LatheGeometry(prof, 12).translate(x, y0, z), fid);
  };
  /* kolom klasik berkanelur (fluted): umpak persegi, basis Attic (torus-scotia-torus), batang beralur entasis, kapital Doria/Ionia/Korintia */
  const col = (x, z, y0, H, r, style = 'corinthian', fid, mat = marble, ry = 0) => {
    const pH = Math.min(0.45, H * 0.055), bH = Math.min(0.45, H * 0.055), cH = Math.min(style === 'corinthian' ? 1.15 : 0.72, H * 0.13);
    const sH = Math.max(0.5, H - pH - bH - cH), rTop = r * 0.84;
    LMK.put(mat, new THREE.BoxGeometry(r * 2.55, pH, r * 2.55).rotateY(ry).translate(x, y0 + pH / 2, z), fid);
    const baseP = [V2(r * 1.24, 0), V2(r * 1.24, bH * 0.28), V2(r * 1.06, bH * 0.45), V2(r * 1.15, bH * 0.72), V2(r * 1.03, bH * 0.88), V2(r, bH)];
    LMK.put(mat, new THREE.LatheGeometry(baseP, 14).translate(x, y0 + pH, z), fid);
    /* batang berkanelur (8 alur vertikal + kurva entasis halus) */
    const sh = new THREE.CylinderGeometry(rTop, r, sH, 16, 4);
    const pa = sh.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i), rad = Math.hypot(px, pz);
      if (rad < 0.01) continue;
      const t = (py + sH / 2) / sH, ent = 1 + 0.045 * Math.sin(t * Math.PI), ang = Math.atan2(pz, px);
      const flute = (t > 0.04 && t < 0.96) ? (1 - 0.065 * Math.pow(0.5 + 0.5 * Math.cos(ang * 8), 1.8)) : 1;
      pa.setX(i, px * ent * flute); pa.setZ(i, pz * ent * flute);
    }
    sh.computeVertexNormals(); LMK.put(mat, sh.translate(x, y0 + pH + bH + sH / 2, z), fid);
    const cy = y0 + pH + bH + sH;
    if (style === 'doric') {
      const capP = [V2(rTop, 0), V2(rTop * 1.08, cH * 0.18), V2(rTop * 1.02, cH * 0.3), V2(r * 1.28, cH * 0.72), V2(r * 1.28, cH * 0.78)];
      LMK.put(mat, new THREE.LatheGeometry(capP, 14).translate(x, cy, z), fid);
      LMK.put(mat, new THREE.BoxGeometry(r * 2.6, cH * 0.28, r * 2.6).rotateY(ry).translate(x, cy + cH * 0.86, z), fid);
    } else if (style === 'ionic') {
      LMK.put(mat, new THREE.LatheGeometry([V2(rTop, 0), V2(rTop * 1.15, cH * 0.45), V2(r * 1.1, cH * 0.7)], 12).translate(x, cy, z), fid);
      for (const sd of [-1, 1]) {
        const vx = Math.cos(ry) * sd * r * 1.05, vz = -Math.sin(ry) * sd * r * 1.05;
        LMK.put(mat, new THREE.CylinderGeometry(r * 0.36, r * 0.36, r * 1.75, 10).rotateX(Math.PI / 2).rotateY(ry).translate(x + vx, cy + cH * 0.56, z + vz), fid);
      }
      LMK.put(mat, new THREE.BoxGeometry(r * 2.65, cH * 0.24, r * 2.35).rotateY(ry).translate(x, cy + cH * 0.88, z), fid);
    } else {
      /* Korintia: lonceng daun akantus dua tingkat + 4 gulungan volute sudut + abakus profil */
      const bell = [V2(rTop, 0), V2(rTop * 1.12, cH * 0.14), V2(r * 1.06, cH * 0.38), V2(r * 1.18, cH * 0.58), V2(r * 1.38, cH * 0.8), V2(r * 1.28, cH * 0.85)];
      LMK.put(mat, new THREE.LatheGeometry(bell, 14).translate(x, cy, z), fid);
      for (let k = 0; k < 8; k++) {
        const a = ry + k * Math.PI / 4, R1 = r * (k % 2 ? 1.14 : 1.06), lh = cH * (k % 2 ? 0.58 : 0.4);
        LMK.put(mat, new THREE.BoxGeometry(r * 0.34, lh, r * 0.18).rotateX(0.22).rotateY(a).translate(x + Math.sin(a) * R1 * 0.92, cy + lh * 0.55, z + Math.cos(a) * R1 * 0.92), fid);
      }
      for (let k = 0; k < 4; k++) {
        const a = ry + Math.PI / 4 + k * Math.PI / 2, rv = r * 1.25;
        LMK.put(mat, new THREE.TorusGeometry(r * 0.2, r * 0.08, 6, 10).rotateY(a).translate(x + Math.cos(a) * rv, cy + cH * 0.74, z + Math.sin(a) * rv), fid);
      }
      LMK.put(mat, new THREE.BoxGeometry(r * 2.85, cH * 0.22, r * 2.85).rotateY(ry).translate(x, cy + cH * 0.9, z), fid);
    }
  };
  /* Garuda Pancasila relief emas (Istana Merdeka): sayap terbentang berbulu, perisai dada, ekor kipas, kepala & pita Bhinneka */
  const garuda = (fr, uPos, vc, yMid, S, fid) => {
    const putG = (sh, depth, offU = 0, offV = 0, offY = 0) => {
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -depth / 2);
      g.rotateY(Math.PI / 2 + fr.ry);
      const [x, z] = fr.P(uPos + offU, vc + offV);
      LMK.put(goldM, g.translate(x, yMid + offY, z), fid);
    };
    /* sayap kanan & kiri berlapis bulu */
    for (const sd of [-1, 1]) {
      const w = new THREE.Shape(); w.moveTo(0, -0.15 * S); w.lineTo(sd * 0.35 * S, 0.25 * S); w.lineTo(sd * 1.15 * S, 0.62 * S);
      w.lineTo(sd * 1.65 * S, 0.52 * S); w.lineTo(sd * 1.52 * S, 0.34 * S); w.lineTo(sd * 1.68 * S, 0.22 * S);
      w.lineTo(sd * 1.44 * S, 0.05 * S); w.lineTo(sd * 1.54 * S, -0.1 * S); w.lineTo(sd * 1.18 * S, -0.26 * S);
      w.lineTo(sd * 0.72 * S, -0.34 * S); w.lineTo(sd * 0.25 * S, -0.32 * S); w.closePath();
      putG(w, 0.14 * S, 0.04, 0, 0);
    }
    /* ekor kipas & pita Bhinneka */
    const tail = new THREE.Shape(); tail.moveTo(-0.22 * S, -0.35 * S); tail.lineTo(0.22 * S, -0.35 * S);
    tail.lineTo(0.45 * S, -0.82 * S); tail.lineTo(0.18 * S, -0.92 * S); tail.lineTo(0, -0.86 * S);
    tail.lineTo(-0.18 * S, -0.92 * S); tail.lineTo(-0.45 * S, -0.82 * S); tail.closePath();
    putG(tail, 0.12 * S, 0.03, 0, 0);
    const rib = new THREE.Shape(); rib.moveTo(-0.95 * S, -0.64 * S); rib.quadraticCurveTo(0, -0.95 * S, 0.95 * S, -0.64 * S);
    rib.lineTo(0.85 * S, -0.52 * S); rib.quadraticCurveTo(0, -0.8 * S, -0.85 * S, -0.52 * S); rib.closePath();
    putG(rib, 0.14 * S, 0.09, 0, 0);
    /* perisai Pancasila & kepala garuda */
    const shd = new THREE.Shape(); shd.moveTo(-0.34 * S, 0.28 * S); shd.lineTo(0.34 * S, 0.28 * S);
    shd.lineTo(0.32 * S, -0.12 * S); shd.quadraticCurveTo(0, -0.48 * S, 0, -0.52 * S); shd.quadraticCurveTo(0, -0.48 * S, -0.32 * S, -0.12 * S); shd.closePath();
    putG(shd, 0.18 * S, 0.12, 0, 0.02 * S);
    const hd = new THREE.Shape(); hd.moveTo(-0.18 * S, 0.26 * S); hd.lineTo(0.18 * S, 0.26 * S); hd.lineTo(0.22 * S, 0.58 * S);
    hd.lineTo(0.38 * S, 0.64 * S); hd.lineTo(0.16 * S, 0.78 * S); hd.lineTo(-0.16 * S, 0.74 * S); hd.lineTo(-0.22 * S, 0.52 * S); hd.closePath();
    putG(hd, 0.18 * S, 0.1, 0, 0);
  };
  /* pediment klasik penuh: arkitraf, frieze, deret dentil, kornis bertingkat, tympanum cekung, list miring, atap pelana, 3 akroteria, Garuda/medali */
  const pediment = (fr, uBack, uFront, vc, y0, W, fid, opts = {}) => {
    const D = Math.abs(uFront - uBack), uMid = (uBack + uFront) / 2, sgn = Math.sign(uFront - uBack) || 1;
    const mat = opts.mat || marble, rMat = opts.roofMat || roofLM, hw = W / 2;
    const entH = opts.entH || 1.45, corH = 0.36, pH = opts.pH || W * 0.145;
    LMK.put(mat, LK.box(fr, uMid, vc, y0, D + 0.35, entH * 0.42, W + 0.25), fid); // arkitraf
    LMK.put(mat, LK.box(fr, uMid, vc, y0 + entH * 0.42, D + 0.2, entH * 0.58, W + 0.1), fid); // frieze sedikit masuk
    const nDent = Math.max(8, Math.floor(W / 0.55));
    for (let i = 0; i < nDent; i++) { const dv = vc - hw + (i + 0.5) * (W / nDent);
      LMK.put(mat, LK.box(fr, uFront + sgn * 0.24, dv, y0 + entH - 0.18, 0.24, 0.22, 0.22), fid); } // dentil klasik
    LMK.put(mat, LK.box(fr, uMid + sgn * 0.14, vc, y0 + entH, D + 0.95, corH, W + 1.05), fid); // kornis menjorok
    const pY = y0 + entH + corH, hwR = hw + 0.52;
    /* atap pelana di belakang pediment */
    LMK.put(rMat, LK.tris([
      ...LK.quad(fr.P3(uBack - sgn * 0.4, vc - hwR, pY), fr.P3(uFront + sgn * 0.55, vc - hwR, pY), fr.P3(uFront + sgn * 0.55, vc, pY + pH), fr.P3(uBack - sgn * 0.4, vc, pY + pH)),
      ...LK.quad(fr.P3(uBack - sgn * 0.4, vc + hwR, pY), fr.P3(uFront + sgn * 0.55, vc + hwR, pY), fr.P3(uFront + sgn * 0.55, vc, pY + pH), fr.P3(uBack - sgn * 0.4, vc, pY + pH))
    ]), fid);
    /* tympanum cekung (masuk 0.28 m dari list miring agar menghasilkan bayangan segitiga tajam; winding keluar +sgn*U) */
    { const tyA = fr.P3(uFront - sgn * 0.08, vc - hw + 0.25, pY), tyB = fr.P3(uFront - sgn * 0.08, vc + hw - 0.25, pY), tyC = fr.P3(uFront - sgn * 0.08, vc, pY + pH - 0.35);
      LMK.put(mat, LK.tris(sgn > 0 ? [tyB, tyA, tyC] : [tyA, tyB, tyC]), fid); }
    /* bingkai kornis miring (raking cornice) dua sisi */
    const slopeL = Math.hypot(hwR, pH), slopeA = Math.atan2(pH, hwR);
    for (const sd of [-1, 1]) {
      const midV = vc + sd * hwR * 0.5, midY = pY + pH * 0.5;
      const [rx, rz] = fr.P(uFront + sgn * 0.28, midV);
      const rb = new THREE.BoxGeometry(0.62, 0.36, slopeL + 0.35).rotateX(sd * slopeA).rotateY(fr.ry).translate(rx, midY, rz);
      LMK.put(mat, rb, fid);
    }
    /* 3 akroteria (puncak + 2 sudut teritis) */
    urn(...fr.P(uFront + sgn * 0.2, vc), pY + pH, 0.85, fid, mat);
    for (const sd of [-1, 1]) urn(...fr.P(uFront + sgn * 0.2, vc + sd * (hwR - 0.2)), pY + 0.1, 0.6, fid, mat);
    if (opts.garuda) garuda(fr, uFront + sgn * 0.05, vc, pY + pH * 0.42, Math.min(1.5, pH * 0.42), fid);
    else if (opts.medallion) {
      const [mx, mz] = fr.P(uFront + sgn * 0.04, vc), mr = Math.min(0.9, pH * 0.27);
      LMK.put(goldM, new THREE.TorusGeometry(mr, mr * 0.16, 8, 20).rotateY(Math.PI / 2 + fr.ry).translate(mx, pY + pH * 0.44, mz), fid);
      LMK.put(mat, new THREE.CylinderGeometry(mr * 0.78, mr * 0.78, 0.16, 16).rotateZ(Math.PI / 2).rotateY(fr.ry).translate(mx, pY + pH * 0.44, mz), fid);
    }
  };
  /* langkan batu klasik (balustrade): rel bawah, baluster bubut per 0.85 m, rel atas, pilar sudut ber-urn */
  const balustrade = (fr, u0, u1, dv, y0, H, fid, mat = marble, urns = true) => {
    const L = Math.abs(u1 - u0), um = (u0 + u1) / 2; if (L < 1.2) return;
    LMK.put(mat, LK.box(fr, um, dv, y0, L, 0.18, 0.34), fid);
    LMK.put(mat, LK.box(fr, um, dv, y0 + H - 0.16, L + 0.12, 0.16, 0.38), fid);
    const nb = Math.max(2, Math.floor(L / 1.25)), bH = H - 0.34;
    const bProf = [V2(0.085, 0), V2(0.105, bH * 0.48), V2(0.085, bH)];
    const bGeo = new THREE.LatheGeometry(bProf, 5);
    for (let i = 1; i < nb; i++) { const [bx, bz] = fr.P(u0 + (u1 - u0) * i / nb, dv); LMK.put(mat, bGeo.clone().translate(bx, y0 + 0.18, bz), fid); }
    for (const u of [u0, u1]) {
      LMK.put(mat, LK.box(fr, u, dv, y0, 0.48, H + 0.08, 0.48), fid);
      if (urns) urn(...fr.P(u, dv), y0 + H + 0.08, 0.42, fid, mat);
    }
  };
  /* jendela Indies Empire dengan daun krepyak (jalusi) kayu terbuka, bovenlicht, konsol, & kornis kepala jendela (offset fisik bersih >= 4 cm dari dinding!) */
  const krepyakWin = (ef, s, dv, y0, w, h, fid, matWin = winIstana, matTrim = marble) => {
    const dvG = dv - 0.04;
    LMK.put(matWin, LK.box(ef, s, dvG, y0, w, h, 0.12), fid);
    LMK.put(matTrim, LK.box(ef, s, dvG - 0.10, y0 - 0.16, w + 0.42, 0.18, 0.34), fid); // ambang bawah
    for (const sd of [-1, 1]) {
      LMK.put(matTrim, LK.box(ef, s + sd * (w / 2 + 0.1), dvG - 0.06, y0, 0.2, h + 0.18, 0.22), fid); // kusen samping
      LMK.put(matTrim, LK.box(ef, s + sd * (w / 2 + 0.04), dvG - 0.12, y0 - 0.42, 0.18, 0.28, 0.26), fid); // konsol bawah
      /* daun jendela krepyak kayu terbuka miring di kiri & kanan */
      const [sx, sz] = ef.P(s + sd * (w / 2 + 0.24), dvG - 0.14);
      LMK.put(woodLM, new THREE.BoxGeometry(w * 0.34, h - 0.08, 0.08).rotateY(ef.ry + sd * 0.24).translate(sx, y0 + h / 2, sz), fid);
    }
    /* kornis kepala jendela (pedimented hood) + bovenlicht berjeruji */
    LMK.put(matTrim, LK.box(ef, s, dvG - 0.14, y0 + h + 0.08, w + 0.72, 0.26, 0.38), fid);
    LMK.put(matWin, LK.box(ef, s, dvG, y0 + h + 0.65, w * 0.82, 1.35, 0.10), fid);
    LMK.put(matTrim, LK.box(ef, s, dvG - 0.07, y0 + h + 0.65, 0.1, 1.35, 0.16), fid); // mullion bovenlicht
    LMK.put(matTrim, LK.box(ef, s, dvG - 0.09, y0 + h + 1.98, w * 0.96, 0.16, 0.22), fid);
  };
  /* jendela busur lancet Neo-Gotik sejati (kurva ogive berpotongan + archivolt batu + mullion & Y-tracery) */
  const gothicArch = (fr, du, dv, y0, w, h, fid, opts = {}) => {
    const matW = opts.wall || stoneLM, matG = opts.glass || winKat, depth = opts.depth || 0.28, ah = w * 0.78, hw = w / 2;
    const mkOgive = (ww, hh, aa) => {
      const sh = new THREE.Shape(), r = ww / 2;
      sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, hh);
      sh.quadraticCurveTo(r * 0.85, hh + aa * 0.68, 0, hh + aa);
      sh.quadraticCurveTo(-r * 0.85, hh + aa * 0.68, -r, hh); sh.closePath(); return sh;
    };
    const [x, z] = fr.P(du, dv), rot = (opts.axis === 'u' ? Math.PI / 2 : 0) + fr.ry;
    const gWin = new THREE.ExtrudeGeometry(mkOgive(w, h, ah), { depth: 0.12, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.06).rotateY(rot).translate(x, y0, z);
    LMK.put(matG, gWin, fid);
    /* bingkai archivolt batu berlubang mengikuti bentuk busur runcing */
    const outer = mkOgive(w + 0.56, h + 0.05, ah + 0.34), hole = new THREE.Path(mkOgive(w - 0.04, h, ah - 0.02).getPoints(16));
    outer.holes.push(hole);
    const gArch = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2).rotateY(rot).translate(x, y0, z);
    LMK.put(matW, gArch, fid);
    /* sill bawah + mullion tengah & Y-tracery >= 5 cm di depan kaca */
    LMK.put(matW, new THREE.BoxGeometry(w + 0.82, 0.3, depth + 0.18).rotateY(rot).translate(x, y0 - 0.15, z), fid);
    LMK.put(matW, new THREE.BoxGeometry(0.11, h + ah * 0.45, 0.24).rotateY(rot).translate(x, y0 + (h + ah * 0.45) / 2, z), fid);
    for (const sd of [-1, 1]) LMK.put(matW, new THREE.BoxGeometry(0.09, ah * 0.72, 0.24).rotateZ(sd * 0.42).rotateY(rot).translate(x, y0 + h + ah * 0.35, z), fid);
  };
  /* jendela mawar Neo-Gotik (Rosa Mistica): kaca patri + bingkai torus ganda + hub + 12 jari radial + 12 trefoil keliling */
  const roseWindow = (fr, du, dv, yMid, R, fid, axis = 'u') => {
    const [x, z] = fr.P(du, dv), rot = (axis === 'u' ? Math.PI / 2 : 0) + fr.ry;
    LMK.put(winKat, new THREE.CylinderGeometry(R, R, 0.14, 28).rotateX(Math.PI / 2).rotateY(rot).translate(x, yMid, z), fid);
    LMK.put(stoneLM, new THREE.TorusGeometry(R + 0.16, 0.26, 8, 28).rotateY(rot).translate(x, yMid, z), fid);
    LMK.put(stoneLM, new THREE.TorusGeometry(R * 0.86, 0.1, 6, 28).rotateY(rot).translate(x, yMid, z), fid);
    LMK.put(stoneLM, new THREE.TorusGeometry(R * 0.24, 0.1, 6, 16).rotateY(rot).translate(x, yMid, z), fid);
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      const sp = new THREE.BoxGeometry(0.1, R * 0.76, 0.22).translate(0, R * 0.54, 0).rotateZ(a).rotateY(rot).translate(x, yMid, z);
      LMK.put(stoneLM, sp, fid);
      const cp = new THREE.TorusGeometry(R * 0.11, 0.055, 5, 10).translate(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 0).rotateY(rot).translate(x, yMid, z);
      LMK.put(stoneLM, cp, fid);
    }
  };
  /* bintang 5 sudut & bulan sabit meruncing (mastaka Masjid Istiqlal) */
  const star5 = (R, r, depth) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, rad = i % 2 === 0 ? R : r; i === 0 ? sh.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) : sh.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  };
  const crescent = (R, depth) => {
    const sh = new THREE.Shape(), N = 22;
    for (let i = 0; i <= N; i++) { const a = -Math.PI * 0.35 + (i / N) * Math.PI * 1.7; const x = Math.cos(a) * R, y = Math.sin(a) * R; i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y); }
    for (let i = N; i >= 0; i--) { const a = -Math.PI * 0.35 + (i / N) * Math.PI * 1.7; const r2 = R * 0.76, x = Math.cos(a) * r2 + R * 0.26, y = Math.sin(a) * r2 + R * 0.1; sh.lineTo(x, y); }
    sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 2 }).translate(0, 0, -depth / 2);
  };
  /* kuda perunggu dinamis sedang berlari/menerjang (Patung Arjuna Wijaya / Patung Kuda) */
  const horse = (S = 1, phase = 0) => {
    const parts = [], c3 = pts => new THREE.CatmullRomCurve3(pts.map(([a, b, c]) => V3(a * S, b * S, c * S)));
    /* badan + dada berotot (Lathe berputar horizontal menghadap -X) */
    const body = new THREE.LatheGeometry([V2(0.01, -0.95), V2(0.32, -0.82), V2(0.42, -0.45), V2(0.38, 0.05), V2(0.44, 0.48), V2(0.34, 0.85), V2(0.01, 0.96)].map(p => p.multiplyScalar(S)), 10).rotateZ(Math.PI / 2).scale(1, 1.05, 0.74).translate(0, 1.38 * S, 0);
    parts.push(body);
    /* leher melengkung + kepala + moncong + telinga */
    parts.push(new THREE.TubeGeometry(c3([[-0.72, 1.52, 0], [-1.05, 1.92, 0], [-1.25, 2.28, 0]]), 7, 0.21 * S, 8));
    parts.push(new THREE.TubeGeometry(c3([[-1.22, 2.26, 0], [-1.52, 2.1, 0], [-1.68, 1.92, 0]]), 6, 0.14 * S, 8));
    for (const sd of [-1, 1]) parts.push(new THREE.ConeGeometry(0.055 * S, 0.2 * S, 5).rotateZ(0.25).translate(-1.26 * S, 2.46 * S, sd * 0.09 * S));
    /* surai & ekor berkibar */
    parts.push(new THREE.TubeGeometry(c3([[-0.6, 1.72, 0], [-0.92, 2.12, 0], [-1.18, 2.42, 0]]), 6, 0.07 * S, 6));
    parts.push(new THREE.TubeGeometry(c3([[0.85, 1.5, 0], [1.22, 1.32, Math.sin(phase) * 0.12], [1.45, 0.85, Math.sin(phase) * 0.18]]), 7, 0.09 * S, 6));
    /* 4 kaki berlari/menerjang (depan terangkat) */
    const lift = 0.25 * Math.sin(phase);
    parts.push(new THREE.TubeGeometry(c3([[-0.65, 1.2, -0.22], [-0.95, 0.9 + lift, -0.24], [-1.28, 0.55 + lift, -0.24]]), 6, 0.08 * S, 6));
    parts.push(new THREE.TubeGeometry(c3([[-0.65, 1.2, 0.22], [-0.88, 0.72 - lift * 0.5, 0.24], [-0.72, 0.18, 0.24]]), 6, 0.08 * S, 6));
    parts.push(new THREE.TubeGeometry(c3([[0.68, 1.22, -0.22], [0.82, 0.65, -0.24], [0.95, 0.05, -0.24]]), 6, 0.095 * S, 6));
    parts.push(new THREE.TubeGeometry(c3([[0.68, 1.22, 0.22], [0.58, 0.62, 0.24], [0.42, 0.05, 0.24]]), 6, 0.095 * S, 6));
    return mergeGeometries(parts.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.computeVertexNormals(); return g; }));
  };
  /* dormer ventilasi atap kolonial (Masjid Cut Meutia & Kantor Pos Besar) */
  const dormer = (fr, du, dv, y0, dirV, fid) => {
    const w = 1.6, h = 1.4, d = 1.8;
    LMK.put(marble, LK.box(fr, du, dv, y0, w, h, d), fid);
    LMK.put(woodLM, LK.box(fr, du, dv + dirV * (d / 2 + 0.03), y0 + 0.18, w * 0.68, h * 0.66, 0.08), fid);
    const ft = LK.frame(...fr.P(du, dv), fr.a + Math.PI / 2);
    const g = LK.gable(ft, -d * 0.6, d * 0.6, w * 0.62, y0 + h, y0 + h + 0.85, 0.15);
    LMK.put(tileM, g.roof, fid); LMK.put(marble, g.ends, fid);
  };
  return { urn, col, garuda, pediment, balustrade, krepyakWin, gothicArch, roseWindow, star5, crescent, horse, dormer };
})();
/* ---------- geometri landmark heritage (GPIB Immanuel, Masjid Sunda Kelapa, Cut Meutia, Kantor Pos, Istana Negara, Museum Nasional, GKJ, Joang 45) ---------- */
{
  const { frame, obbOf, box, cyl, tris, quad } = LK;
  let _li = 0;
  for (const r of REC.b) { if (!r.lm) continue; if ((++_li & 3) === 0) { loaderSet('Membangun landmark Jakarta…', 0.46 + Math.min(0.03, _li * 0.001)); await tick0(); } const fid = BID.get(r.id), rings = orient(r.r.map(pts2)), ring = rings[0], L = r.lm;
    if (r.id === IMMANUEL_HOST && L.kind === 'own') {
      // Reuse the filtered world-space PBR roof program, not a second mesh for ribs.
      const churchRoof=(hex,rough)=>{
        const mat=roofLM.clone(); mat.color.setHex(hex); mat.roughness=rough; mat.metalness=.03;
        mat.polygonOffset=false; mat.userData={...roofLM.userData};
        mat.onBeforeCompile=roofLM.onBeforeCompile; mat.customProgramCacheKey=roofLM.customProgramCacheKey;
        return mat;
      };
      // Real wood shingles: matte, uneven in tone, not the high-frequency emboss
      // used on tiled service roofs. Let tiny courses disappear below a pixel.
      const shingle=patch(new THREE.MeshStandardMaterial({color:0x433a39,roughness:.91,metalness:.015}), 'immanuelShingle', sh=>{
        hoverable(sh);
        sh.fragmentShader=rep(sh.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
          float course = vWPos.y * 3.0;
          float readable = 1.0 - smoothstep(0.10, 0.28, fwidth(course));
          diffuseColor.rgb *= 0.97 + 0.065*vnoise(vWPos.xz*.26) + .018*readable*cos(6.2831853*course);
          diffuseColor.rgb *= 1.0 - .16*wetAt(vWPos.xz);`);
      });
      buildImmanuel({ctx, fid, LK, ORN, put:(mat,g)=>LMK.put(mat,g,fid),
        m:{wall:marble,stone:stoneLM,roof:churchRoof(0x938879,.79),shingle,trims:stoneLM,window:winIstana,frame:woodLM}});
    }
    else if (L.kind === 'perahu') {
      /* Masjid Agung Sunda Kelapa (Gustaf Abbas, 1971): atap perahu beton cekung berusuk struktural, sirip penyangga beton miring tirus, layar kayu/kuningan & tangga serambi */
      const o = obbOf(ring), uv = ring.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
      const u0 = Math.min(...uv.map(p => p[0])), u1 = Math.max(...uv.map(p => p[0])), v0 = Math.min(...uv.map(p => p[1])), v1 = Math.max(...uv.map(p => p[1]));
      const ov = 2.4, uA = u0 - ov, uB = u1 + ov, vA = v0 - ov, vB = v1 + ov, Lh = (uB - uA) / 2, Wh = (vB - vA) / 2, cu = (uA + uB) / 2, cv = (vA + vB) / 2, NU = 26, NV = 12;
      const Y = (s, t) => r.h + 1.1 + 4.8 * Math.pow(Math.abs(s), 2.5) + 1.15 * t * t;
      const Q = (i, j) => { const s = i / NU * 2 - 1, t = j / NV * 2 - 1; return o.P3(cu + s * Lh, cv + t * Wh, Y(s, t)); };
      const pos = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = Q(i, j), b = Q(i + 1, j), c = Q(i + 1, j + 1), d = Q(i, j + 1); pos.push(a, b, c, a, c, d); }
      const edge = []; for (let i = 0; i < NU; i++) edge.push([i, 0, i + 1, 0], [i + 1, NV, i, NV]); for (let j = 0; j < NV; j++) edge.push([0, j + 1, 0, j], [NU, j, NU, j + 1]);
      for (const [i0, j0, i1, j1] of edge) { const a = Q(i0, j0), b = Q(i1, j1), a2 = [a[0], a[1] - 0.95, a[2]], b2 = [b[0], b[1] - 0.95, b[2]]; pos.push(a, b, b2, a, b2, a2); }
      LMK.put(marble, tris(pos), fid);
      /* rusuk lunas & balok melengkung beton di atas & bawah atap perahu */
      for (let j = 2; j <= NV - 2; j += 4) { const pts = []; for (let i = 0; i <= NU; i += 2) { const q = Q(i, j); pts.push(new THREE.Vector3(q[0], q[1] + 0.14, q[2])); }
        LMK.put(stoneLM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.18, 6), fid); }
      /* sirip penyangga beton miring tirus (menggantikan silinder polos) + layar kayu-kuningan tropis */
      const NC = Math.max(5, Math.round((u1 - u0) / 6.2));
      for (let k = 0; k <= NC; k++) {
        const du = u0 + (u1 - u0) * k / NC, s = (du - cu) / Lh;
        for (const sd of [-1, 1]) {
          const dvIn = (sd < 0 ? v0 : v1), hTop = Y(s, sd * 0.88) - 0.7;
          const finSh = new THREE.Shape(); finSh.moveTo(0, 0); finSh.lineTo(sd * 1.15, 0); finSh.lineTo(sd * 2.1, hTop); finSh.lineTo(sd * 0.25, hTop); finSh.closePath();
          const gFin = new THREE.ExtrudeGeometry(finSh, { depth: 0.44, bevelEnabled: false }).translate(0, 0, -0.22).rotateY(Math.PI / 2 + o.ry);
          const [fx, fz] = o.P(du, dvIn);
          LMK.put(marble, gFin.translate(fx, 0, fz), fid);
          if (k < NC) {
            const duM = du + (u1 - u0) / NC / 2;
            LMK.put(woodLM, box(o, duM, dvIn + sd * 0.12, 1.2, (u1 - u0) / NC - 0.6, r.h - 1.5, 0.14), fid);
            LMK.put(goldM, box(o, duM, dvIn + sd * 0.22, r.h - 0.55, (u1 - u0) / NC - 0.5, 0.22, 0.12), fid);
          }
        }
      }
      FT[fid].top = r.h + 10;
    }
    else if (L.kind === 'hiproof') {
      /* Masjid Cut Meutia & Kantor Pos Besar: atap perisai genteng kolonial tinggi + bubungan/jurai terakota + makela puncak + dormer ventilasi berjalusi + konsol teritis */
      const o = obbOf(ring), uv = ring.map(([x, z]) => [(x - o.cx) * o.u[0] + (z - o.cz) * o.u[1], (x - o.cx) * o.v[0] + (z - o.cz) * o.v[1]]);
      const u0 = Math.min(...uv.map(p => p[0])), u1 = Math.max(...uv.map(p => p[0])), v0 = Math.min(...uv.map(p => p[1])), v1 = Math.max(...uv.map(p => p[1]));
      const ov = 1.05, uA = u0 - ov, uB = u1 + ov, vA = v0 - ov, vB = v1 + ov, W = vB - vA, rise = Math.min(L.rise || 6, W * 0.78), inset = Math.min(W / 2, (uB - uA) / 2 - 0.6), y = r.h, yt = r.h + rise, vc = (vA + vB) / 2;
      const a = o.P3(uA, vA, y), b = o.P3(uB, vA, y), c = o.P3(uB, vB, y), d = o.P3(uA, vB, y), e = o.P3(uA + inset, vc, yt), f = o.P3(uB - inset, vc, yt);
      LMK.put(tileM, tris([a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e]), fid);
      /* lisplang & konsol kayu di bawah teritis */
      LMK.put(marble, tris([a, b, [b[0], y - 0.42, b[2]], a, [b[0], y - 0.42, b[2]], [a[0], y - 0.42, a[2]], b, c, [c[0], y - 0.42, c[2]], b, [c[0], y - 0.42, c[2]], [b[0], y - 0.42, b[2]], c, d, [d[0], y - 0.42, d[2]], c, [d[0], y - 0.42, d[2]], [c[0], y - 0.42, c[2]], d, a, [a[0], y - 0.42, a[2]], d, [a[0], y - 0.42, a[2]], [d[0], y - 0.42, d[2]]]), fid);
      const nCor = Math.max(6, Math.floor((uB - uA) / 2.2));
      for (let i = 1; i < nCor; i++) { const du = uA + (uB - uA) * i / nCor; for (const [dv, sv] of [[vA + 0.45, -1], [vB - 0.45, 1]]) LMK.put(woodLM, box(o, du, dv, y - 0.72, 0.22, 0.42, 0.7), fid); }
      /* nok bubungan + 4 jurai genteng + 2 makela (finial puncak kolonial) */
      const mkTube = (p1, p2, rad) => LMK.put(stoneLM, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...p1), new THREE.Vector3(...p2)), 2, rad, 6), fid);
      mkTube(e, f, 0.24); mkTube(a, e, 0.16); mkTube(d, e, 0.16); mkTube(b, f, 0.16); mkTube(c, f, 0.16);
      for (const tip of [e, f]) {
        LMK.put(spireM, cyl(tip[0], tip[2], yt, 2.1, 0.14, 0.04, 8), fid);
        LMK.put(goldM, new THREE.SphereGeometry(0.24, 10, 8).translate(tip[0], yt + 1.25, tip[2]), fid);
      }
      /* dormer ventilasi atap kolonial di kedua sisi lereng */
      const rLen = (uB - inset) - (uA + inset);
      if (rLen > 5 && rise > 3.2) {
        const nD = Math.min(4, Math.max(2, Math.floor(rLen / 8)));
        for (let i = 0; i < nD; i++) { const du = (uA + inset) + rLen * (i + 0.5) / nD;
          for (const sd of [-1, 1]) ORN.dormer(o, du, vc + sd * W * 0.28, y + rise * 0.36, sd, fid); }
      }
      FT[fid].top = yt + 2.8;
    }
    else if (L.kind === 'portico') {
      /* Istana Negara (14 kolom), Museum Nasional (Doria), Gedung Kesenian Jakarta (Ionia), Gedung Joang 45 (Korintia):
         tangga batu bertingkat + pipi tangga, kolom berkanelur klasik, pediment penuh berdentil + medali + akroteria, balustrade & jendela krepyak */
      let best = -1, bs = -1e9;
      if (L.face === 'auto') { let bd = 1e9; const RP = []; for (const rd of REC.r) if (rd.p) for (let i = 0; i + 1 < rd.p.length; i += 2) { const x = rd.p[i] * Qd, z = rd.p[i + 1] * Qd; if (Math.abs(x - ring[0][0]) < 160 && Math.abs(z - ring[0][1]) < 160) RP.push([x, z]); }
        for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, mx = (a[0] + b[0]) / 2 + nx * 14, mz = (a[1] + b[1]) / 2 + nz * 14;
          let dm = 1e9; for (const [x, z] of RP) dm = Math.min(dm, Math.hypot(x - mx, z - mz)); dm -= Math.sqrt(l) * 0.8; if (dm < bd) { bd = dm; L.face = [nx, nz]; } } if (L.face === 'auto') L.face = [0, 1]; }
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 6) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, sc = (nx * L.face[0] + nz * L.face[1]) * Math.sqrt(l); if (sc > bs) { bs = sc; best = i; } }
      if (best < 0) continue;
      const a = ring[best], b = ring[(best + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]];
      const W = Math.min(l * 0.58, 36), Dp = 6.0, midWall = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      /* pf: +u = normal keluar fasad (n), +v = sepanjang fasad (-t atau t) */
      const pf = frame(midWall[0], midWall[1], Math.atan2(n[1], n[0]));
      const NC = L.cols || Math.max(6, Math.round(W / 3.2 / 2) * 2), colH = Math.min(r.h * 0.72, 10.2), base = 1.35;
      const style = /Museum Nasional/.test(r.n) ? 'doric' : /Kesenian/.test(r.n) ? 'ionic' : 'corinthian';
      /* teras podium + 5 anak tangga lebar + pipi tangga batu ber-urn */
      LMK.put(stoneLM, box(pf, Dp / 2, 0, 0, Dp + 0.6, base, W + 1.8), fid);
      for (let k = 0; k < 5; k++) LMK.put(stoneLM, box(pf, Dp + 0.3 + k * 0.52, 0, 0, 0.54, base - k * (base / 5), W - 2.6), fid);
      for (const sd of [-1, 1]) {
        LMK.put(stoneLM, box(pf, Dp + 1.5, sd * (W / 2 - 1.0), 0, 2.8, base + 0.2, 0.65), fid);
        ORN.urn(...pf.P(Dp + 2.6, sd * (W / 2 - 1.0)), base + 0.2, 0.55, fid, marble);
      }
      /* barisan kolom klasik berkanelur */
      for (let k = 0; k < NC; k++) { const f = NC === 1 ? 0 : k / (NC - 1) - 0.5, dv = f * (W - 1.6), [qx, qz] = pf.P(Dp - 0.7, dv);
        ORN.col(qx, qz, base, colH, Math.min(0.44, W / (NC * 4.5)), style, fid, marble, pf.ry); }
      /* pediment penuh: entablatur berdentil + tympanum cekung + medali klasik + 3 akroteria */
      ORN.pediment(pf, 0, Dp, 0, base + colH, W, fid, { entH: 1.3, pH: Math.min(4.2, W * 0.14), medallion: true, roofMat: /Museum|Kesenian/.test(r.n) ? tileM : roofLM });
      /* balustrade atap serambi kiri/kanan + pintu/jendela krepyak di dinding belakang serambi */
      const wf = frame(midWall[0], midWall[1], Math.atan2(t[1], t[0]));
      const nw = Math.max(3, Math.min(7, Math.floor((W - 2) / 3.8)));
      for (let i = 0; i < nw; i++) { const s = -W / 2 + 1.5 + (W - 3) * (i + 0.5) / nw; ORN.krepyakWin(wf, s, -0.06, base + 0.8, 1.45, Math.min(4.6, colH * 0.52), fid); }
    }
  }
}
const LMSKIP = new Set();

  const TEC = createTectonicGrammar({ ...ctx, LK, LMK });
  Object.assign(ctx, {
    LK, LMK, LMK_DETAIL, LMSKIP, ORN, TEC, katLatticeM, lampLM, latticeD, latticeM, roofLM, spireM, stallLM, stoneLM, tileM, winIsq, winIstana, winKat, woodLM
  });
}
