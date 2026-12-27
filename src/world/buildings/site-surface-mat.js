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
  const W = 128, H = 64;
  const alb = new Uint8Array(W * H * 4);
  const pbr = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      const col = Math.floor(x / 32), row = Math.floor(y / 32);
      const idx = row * 4 + col;
      const rgb = idx === 0 ? [142, 142, 140] : idx === 1 ? [158, 156, 150] : idx === 2 ? [72, 73, 76] : idx === 3 ? [98, 96, 92] : idx === 4 ? [66, 102, 46] : idx === 5 ? [54, 48, 38] : idx === 6 ? [104, 102, 98] : [132, 138, 120];
      alb[o] = rgb[0]; alb[o + 1] = rgb[1]; alb[o + 2] = rgb[2]; alb[o + 3] = 255;
      pbr[o] = 140; pbr[o + 1] = idx >= 4 ? 226 : 204; pbr[o + 2] = 4; pbr[o + 3] = 228;
    }
  }
  return { w: W, h: H, size: H, albedo: alb, pbr };
}

function makeDataTex(bytes, w, h, isSRGB, renderer) {
  const tex = new THREE.DataTexture(bytes, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  tex.onUpdate = () => { if (tex.image?.data) tex.image.data = null; tex.onUpdate = null; };
  tex.needsUpdate = true;
  return tex;
}

export function createSiteSurfaceMaterial(ctx, trimData = null) {
  const { patch, renderer, rep, resources } = ctx;
  const src = trimData || makeFallbackTrim();
  const texW = src.w || src.size || 128;
  const texH = src.h || src.size || 64;
  const albTex = makeDataTex(src.albedo, texW, texH, true, renderer);
  const pbrTex = makeDataTex(src.pbr, texW, texH, false, renderer);
  resources?.markShared?.(albTex);
  resources?.markShared?.(pbrTex);

  const uSiteAlb = { value: albTex };
  const uSitePBR = { value: pbrTex };

  const baseMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -2.0,
  });
  // Opt out of _uniArch (prevents concrete formwork tie-hole injection & double far-roughness boost on site surfaces!)
  baseMat.userData.hasArchPBR = true;

  const mat = patch(
    baseMat,
    'siteSurf',
    sh => {
      sh.uniforms.uSiteAlb = uSiteAlb;
      sh.uniforms.uSitePBR = uSitePBR;
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <common>',
        `#include <common>
        attribute vec2 aTile;
        attribute vec2 aEdge;
        attribute float aMatRole;
        varying vec2 vSiteUv;
        varying vec2 vSiteTile;
        varying vec2 vEdge;
        varying float vMatRole;`
      );
      sh.vertexShader = rep(
        sh.vertexShader,
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSiteUv = uv;
        vSiteTile = aTile;
        vEdge = aEdge;
        vMatRole = aMatRole;
        float _sf = smoothstep(0.16, 0.42, uPpm);
        #ifdef USE_INSTANCING
        vec2 _sXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
        #else
        vec2 _sXZ = (modelMatrix * vec4(transformed, 1.0)).xz;
        #endif
        _sf *= (1.0 - smoothstep(uCullR * 0.74, uCullR * 1.02, length(_sXZ - uCamXZ)));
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
          if (isOrthographic && uOrthoDepth.w != 0.0) {
            gl_Position.z += uOrthoDepth.w * 0.010;
          } else {
            vec4 _mvS = mvPosition;
            _mvS.xyz += (isPerspectiveMatrix(projectionMatrix) ? normalize(-_mvS.xyz) : vec3(0.0, 0.0, 1.0)) * 0.010;
            vec4 _cS = projectionMatrix * _mvS;
            gl_Position.z = _cS.z / _cS.w * gl_Position.w;
          }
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
        varying vec2 vSiteTile;
        varying vec2 vEdge;
        varying float vMatRole;`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <color_fragment>',
        `#include <color_fragment>
        float _stIdx = floor(vSiteTile.x + 0.5);
        float _stMode = vSiteTile.y;
        float _sWet = (uRainOn >= 0.005 || uWet >= 0.005 || uOvercast >= 0.50) ? wetAt(vWPos.xz) : 0.0;
        float _sRain = uRainOn >= 0.005 ? rainAt(vWPos.xz) : 0.0;
        int _sRole = int(floor(clamp(vMatRole, 0.0, 1.0) * 7.0 + 0.5));
        vec2 _dUdx = dFdx(vSiteUv) * vec2(0.238, 0.476);
        vec2 _dUdy = dFdy(vSiteUv) * vec2(0.238, 0.476);
        float _sBump = 0.5, _sRough = 0.82, _sMetal = 0.02, _sAO = 0.92;
        float _puddleMask = _sWet > 0.005 ? smoothstep(0.46, 0.78, vnoise(vWPos.xz * 0.24 + vec2(3.1, 7.4))) * _sWet : 0.0;
        bool _isOrgTile = (_stIdx >= 3.5 && _stIdx <= 6.5);
        if (_stMode < 0.5) {
          /* Seamless 4x2 (8-tile) trim-sheet sampling via explicit derivatives (zero mipmap bleeding!) */
          float _qCol = mod(_stIdx, 4.0);
          float _qRow = floor(_stIdx * 0.25);
          vec2 _qOrg = vec2(_qCol * 0.25, _qRow * 0.50);
          vec2 _fUv = (_stIdx > 2.5 && _stIdx < 3.5 && _stMode > 0.2) ? vec2(fract(vSiteUv.x), clamp(vSiteUv.y, 0.02, 0.98)) : fract(vSiteUv);
          vec2 _tUv = _qOrg + vec2(0.006, 0.012) + _fUv * vec2(0.238, 0.476);
          vec4 _al = textureGrad(uSiteAlb, _tUv, _dUdx, _dUdy);
          vec4 _pb = textureGrad(uSitePBR, _tUv, _dUdx, _dUdy);
          _sBump = _pb.r;
          _sRough = _pb.g;
          _sMetal = _pb.b;
          _sAO = _pb.a;
          /* Deep physical building-to-apron contact shadow skirt + weathered curb edge darkening & organic humus fringe (locks volumes to ground!) */
          float _macroW = vnoise(vWPos.xz * 0.19);
          float _wear = 0.84 + 0.24 * _macroW;
          float _wallAO = mix(0.54, 1.0, smoothstep(0.0, 0.24, vEdge.y));
          float _sGao = sampleAO2D(mapUV(vWPos));
          float _sOccContact = mix(1.0, 0.64, (1.0 - smoothstep(0.14, 0.72, _sGao)) * (1.0 - uCel));
          float _edgeMin = min(min(vEdge.x, 1.0 - vEdge.x), 1.0 - vEdge.y);
          float _outerEdge = 1.0 - smoothstep(0.0, 0.11, _edgeMin);
          float _curbContactAO = mix(1.0, 0.70, _outerEdge * (1.0 - float(_isOrgTile)));
          /* Chamfered stone kerb lip highlight just inside hardscape outer edge + organic humus/pebble edge darkening on soil/grass beds */
          float _curbLip = smoothstep(0.025, 0.06, _edgeMin) * (1.0 - smoothstep(0.06, 0.12, _edgeMin)) * (1.0 - float(_isOrgTile));
          diffuseColor.rgb = _al.rgb * diffuseColor.rgb * _wear * _sAO * _wallAO * _sOccContact * _curbContactAO * (1.0 + 0.07 * _curbLip);
          if (_stIdx >= 1.5 && _stIdx < 2.5) {
            /* Match deep basalt mineral parking asphalt + crisp aggregate grit to ground.js roads */
            float _apAgg = 0.84 + 0.32 * (vnoise(vWPos.xz * 7.2) * 0.48 + vnoise(vWPos.xz * 19.0) * 0.52);
            diffuseColor.rgb *= vec3(0.76, 0.77, 0.80) * _apAgg;
          } else if (_stIdx >= 3.5 && _stIdx < 4.5) {
            /* Photorealistic tropical lawn beds matching ground.js (warm olive chlorophyll + dry thatch + micro-blade grain!) */
            float _lgBlade = 0.82 + 0.36 * (vnoise(vWPos.xz * 4.8) * 0.55 + vnoise(vWPos.xz * 14.5) * 0.45);
            float _lgThatch = smoothstep(0.46, 0.84, vnoise(vWPos.xz * 0.24 + 5.1));
            diffuseColor.rgb *= vec3(1.06, 0.88, 0.84) * _lgBlade;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.08, 0.74), _lgThatch * 0.32);
          } else if (_stIdx >= 4.5 && _stIdx < 5.5) {
            /* Damp tropical garden humus tone + fine soil grain (prevents bright orange-brown mud rectangles!) */
            diffuseColor.rgb *= vec3(0.76, 0.74, 0.70) * (0.86 + 0.28 * vnoise(vWPos.xz * 3.6));
          }
          float _eRim = 1.0 - smoothstep(0.0, 0.16, _edgeMin);
          if (_eRim > 0.01) {
            float _rimN = smoothstep(0.24, 0.78, vnoise(vWPos.xz * 0.55));
            vec3 _rimTint = _isOrgTile ? vec3(0.14, 0.13, 0.10) : vec3(0.11, 0.13, 0.07);
            diffuseColor.rgb = mix(diffuseColor.rgb, _rimTint, _eRim * _rimN * (_isOrgTile ? 0.50 : 0.42));
          }
          _sRough = clamp(_sRough + (_outerEdge * 0.10 - (1.0 - _macroW) * 0.08), 0.24, 0.96);
          /* Optional aMatRole override if caller tags wood/ceramic/fabric deck quads */
          if (_sRole == 2) { _sRough = mix(_sRough, 0.56, 0.7); }
          else if (_sRole == 6) { _sRough = mix(_sRough, 0.30, 0.75); }
          else if (_sRole == 5) { _sRough = mix(_sRough, 0.90, 0.8); }
          /* Puddles gather more on asphalt (tile 2) & concrete (tile 1), drain cleanly in conblock joints & grates */
          float _drainFactor = (_stIdx > 2.5 && _stIdx < 3.5 && _stMode > 0.2) ? 0.15
            : (_stIdx < 0.5 ? 0.55 * _sAO
            : (_stIdx >= 3.5 && _stIdx < 5.5) ? 0.12
            : (_stIdx >= 5.5 && _stIdx < 6.5) ? 0.42 : 1.0);
          _puddleMask *= _drainFactor;
          diffuseColor.rgb *= (1.0 - mix(0.24, 0.34, _puddleMask) * _sWet);
        } else {
          /* Crisp painted parking stall lines, directional arrows, yellow/black curb stripes */
          float _pNoise = vnoise(vWPos.xz * 2.8);
          float _scuff = 0.84 + 0.16 * _pNoise;
          diffuseColor.rgb *= _scuff;
          _sRough = 0.58 + 0.16 * (1.0 - _pNoise);
          _sMetal = 0.02;
          _puddleMask *= 0.35;
          /* Painted road/curb markings darken less in rain so stall lines & kerbs stay crisp */
          diffuseColor.rgb *= (1.0 - 0.16 * _sWet);
        }`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float _sbK = 0.036 * smoothstep(1.35, 2.6, uPpm) * (1.0 - smoothstep(0.05, 0.24, fwidth(vSiteUv.x))) * (1.0 - step(0.5, _stMode)) * (1.0 - _puddleMask * 0.75);
          if (_sbK > 0.002) {
            vec2 _dSB = clamp(vec2(dFdx(_sBump), dFdy(_sBump)), vec2(-0.14), vec2(0.14));
            normal = bumpN(-vViewPosition, normal, _dSB * _sbK * 12.0, faceDirection);
          }
        }`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float _farS = 1.0 - smoothstep(0.55, 1.55, uPpm);
        float _dampR = _stMode >= 0.5 ? 0.22
          : (_stIdx >= 3.5 && _stIdx < 5.5) ? 0.64
          : (_stIdx >= 5.5 && _stIdx < 6.5) ? 0.48
          : mix(0.32, 0.24, _sAO);
        float _puddleR = (_stIdx >= 3.5 && _stIdx < 5.5) ? 0.56 : mix(0.09, 0.15, _sRain);
        float _wetR = mix(_sRough, mix(_dampR, _puddleR, _puddleMask), _sWet * 0.80);
        roughnessFactor = mix(_wetR, max(_wetR, 0.84), _farS * 0.70);`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = _sMetal;`
      );
      sh.fragmentShader = rep(
        sh.fragmentShader,
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        #if defined( RE_IndirectSpecular )
        if (_puddleMask > 0.02) {
          float _ndvS = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
          float _frS = 0.08 + 0.92 * pow(1.0 - _ndvS, 3.4);
          radiance *= clamp(1.0 + _puddleMask * (0.22 + 0.65 * _frS) * skyOccAt(vWPos.xz) * (1.0 - _farS * 0.75), 1.0, 1.65);
        }
        #endif`
      );
    },
    { noRk: true }
  );

  mat.userData.updateTrim = (nextTrim) => {
    if (!nextTrim) return;
    const nW = nextTrim.w || nextTrim.size || 128;
    const nH = nextTrim.h || nextTrim.size || 64;
    const nAlb = makeDataTex(nextTrim.albedo, nW, nH, true, renderer);
    const nPbr = makeDataTex(nextTrim.pbr, nW, nH, false, renderer);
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
