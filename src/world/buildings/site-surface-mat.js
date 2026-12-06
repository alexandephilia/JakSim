import * as THREE from 'three';

/**
 * Layer 4 & Layer 6 Shared Jakarta Site Surface Trim-Sheet Material (`patchKey: 'siteSurf'`).
 * Renders ALL parcel forecourts, conblock paving aprons, concrete carport slabs,
 * commercial asphalt parking bays, painted stall lines, and roadside drain grates (`got`)
 * in 1 single draw call per active 420m chunk using WebGL2 textureGrad seamless 2x2 atlas tiling!
 *
 * Tile index (`aTile.x`):
 *   0 = Interlocking grey conblock paving (4m repeat)
 *   1 = Brushed concrete apron + expansion joints + cracks + oil wear (4m repeat)
 *   2 = Weathered commercial parking asphalt + patches + tire wear (5m repeat)
 *   3 = Stamped granite drop-off cobble (v in 0..0.72) OR cast-iron roadside drain grate (v in 0.78..0.98)
 *
 * `aTile.y` = mode: 0 = tiled terrain surface, 1 = painted flat marking/stripe/curb strip (uses vertex color directly with subtle grit)
 */

function makeFallbackTrim() {
  const S = 64;
  const alb = new Uint8Array(S * S * 4);
  const pbr = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const right = x >= 32, bot = y >= 32;
      const base = !right && !bot ? 142 : right && !bot ? 158 : !right && bot ? 72 : 98;
      alb[o] = base; alb[o + 1] = base; alb[o + 2] = base; alb[o + 3] = 255;
      pbr[o] = 140; pbr[o + 1] = 204; pbr[o + 2] = 6; pbr[o + 3] = 228;
    }
  }
  return { size: S, albedo: alb, pbr };
}

function makeDataTex(bytes, size, isSRGB, renderer) {
  const tex = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  tex.needsUpdate = true;
  return tex;
}

export function createSiteSurfaceMaterial(ctx, trimData = null) {
  const { patch, renderer, rep, resources } = ctx;
  const src = trimData || makeFallbackTrim();
  const albTex = makeDataTex(src.albedo, src.size, true, renderer);
  const pbrTex = makeDataTex(src.pbr, src.size, false, renderer);
  resources?.markShared?.(albTex);
  resources?.markShared?.(pbrTex);

  const uSiteAlb = { value: albTex };
  const uSitePBR = { value: pbrTex };

  const mat = patch(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -2.4,
    }),
    'siteSurf',
    sh => {
      sh.uniforms.uSiteAlb = uSiteAlb;
      sh.uniforms.uSitePBR = uSitePBR;
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <common>',
        `#include <common>
        attribute vec2 aTile;
        varying vec2 vSiteUv;
        varying vec2 vSiteTile;`
      );
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSiteUv = uv;
        vSiteTile = aTile;
        float _sf = smoothstep(0.48, 0.96, uPpm);
        #ifdef USE_INSTANCING
        vec2 _sXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
        #else
        vec2 _sXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
        #endif
        _sf *= smoothstep(uCullR * 1.02, uCullR * 0.74, length(_sXZ - uCamXZ));
        bool _siteCulled = (_sf < 0.04);`
      );
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <logdepthbuf_vertex>',
        `if (_siteCulled) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
        #include <logdepthbuf_vertex>`
      );
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <fog_vertex>',
        `if (!_siteCulled) {
          vec4 _mvS = mvPosition;
          _mvS.xyz += (isPerspectiveMatrix(projectionMatrix) ? normalize(-_mvS.xyz) : vec3(0.0, 0.0, 1.0)) * 0.016;
          vec4 _cS = projectionMatrix * _mvS;
          gl_Position.z = _cS.z / _cS.w * gl_Position.w;
        }
        #include <fog_vertex>`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <common>',
        `#include <common>
        uniform sampler2D uSiteAlb;
        uniform sampler2D uSitePBR;
        varying vec2 vSiteUv;
        varying vec2 vSiteTile;`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <color_fragment>',
        `#include <color_fragment>
        float _stIdx = floor(vSiteTile.x + 0.5);
        float _stMode = vSiteTile.y;
        float _sWet = wetAt(vWPos.xz);
        vec2 _dUdx = dFdx(vSiteUv) * 0.476;
        vec2 _dUdy = dFdy(vSiteUv) * 0.476;
        float _sBump = 0.5, _sRough = 0.82, _sMetal = 0.02, _sAO = 0.92;
        if (_stMode < 0.5) {
          /* Seamless 2x2 trim-sheet sampling via explicit derivatives (zero mipmap bleeding!) */
          float _qCol = mod(_stIdx, 2.0);
          float _qRow = floor(_stIdx * 0.5);
          vec2 _qOrg = vec2(_qCol, _qRow) * 0.5;
          vec2 _fUv = _stIdx > 2.5 && _stMode > 0.2 ? vec2(fract(vSiteUv.x), clamp(vSiteUv.y, 0.02, 0.98)) : fract(vSiteUv);
          vec2 _tUv = _qOrg + (0.012 + _fUv * 0.476);
          vec4 _al = textureGrad(uSiteAlb, _tUv, _dUdx, _dUdy);
          vec4 _pb = textureGrad(uSitePBR, _tUv, _dUdx, _dUdy);
          _sBump = _pb.r;
          _sRough = _pb.g;
          _sMetal = _pb.b;
          _sAO = _pb.a;
          /* Macro tropical dirt/wear variation + curb darkening near world weather */
          float _macroW = fbm(vWPos.xz * 0.19);
          float _wear = 0.88 + 0.20 * _macroW;
          diffuseColor.rgb = _al.rgb * diffuseColor.rgb * _wear * _sAO;
        } else {
          /* Crisp painted parking stall lines, directional arrows, yellow/black curb stripes */
          float _pNoise = vnoise(vWPos.xz * 2.8);
          float _scuff = 0.84 + 0.16 * _pNoise;
          diffuseColor.rgb *= _scuff;
          _sRough = 0.58 + 0.16 * (1.0 - _pNoise);
          _sMetal = 0.02;
        }
        /* Wet puddle response matching Jakarta rain cells */
        diffuseColor.rgb *= (1.0 - 0.30 * _sWet);`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float _sbK = 0.036 * smoothstep(0.85, 2.2, uPpm) * (1.0 - smoothstep(0.05, 0.24, fwidth(vSiteUv.x))) * (1.0 - step(0.5, _stMode));
          vec2 _dSB = clamp(vec2(dFdx(_sBump), dFdy(_sBump)), vec2(-0.14), vec2(0.14));
          normal = bumpN(-vViewPosition, normal, _dSB * _sbK * 12.0, faceDirection);
        }`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _farS = 1.0 - smoothstep(0.55, 1.55, uPpm);
        roughnessFactor = mix(_sRough, 0.18, _sWet * 0.78);
        roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.86), _farS * 0.72);`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = _sMetal;`
      );
    },
    { noRk: true }
  );

  mat.userData.updateTrim = (nextTrim) => {
    if (!nextTrim) return;
    const nAlb = makeDataTex(nextTrim.albedo, nextTrim.size, true, renderer);
    const nPbr = makeDataTex(nextTrim.pbr, nextTrim.size, false, renderer);
    resources?.markShared?.(nAlb);
    resources?.markShared?.(nPbr);
    const oldAlb = uSiteAlb.value;
    const oldPbr = uSitePBR.value;
    uSiteAlb.value = nAlb;
    uSitePBR.value = nPbr;
    if (oldAlb && oldAlb !== nAlb) oldAlb.dispose();
    if (oldPbr && oldPbr !== nPbr) oldPbr.dispose();
  };

  return mat;
}
