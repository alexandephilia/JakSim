import { trimWindow, HI_PANE_VERTEX, HI_PANE_SURFACE } from './hi-window.js';
import { injectSurface } from '../arch/surface-realism.js';
import { assetManager } from '../../core/asset-manager.js';
import { fetchCachedArrayBuffer, gunzipArrayBuffer } from '../../core/asset-cache.js';
import { createPlaceCellCache } from '../../core/place-cell-cache.js';
import { decodeSitePage } from './site-pages.js';
import { emitFlatCapTriangles } from './flat-cap-triangles.js';
import * as THREE from 'three';
import { MINIATURE_BUILDING_GLSL } from '../arch/miniature-material-pilot.js';
import { FACADE_GRAMMAR_PILOT, FACADE_GRAMMAR_GLSL } from '../arch/facade-grammar-pilot.js';
import { MATERIAL_METRIC_GLSL, MATERIAL_METRIC_PILOT } from '../arch/material-metric.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createExtraArchGeometries, EXTRA_LODC, EXTRA_ROOF_UNITS, EXTRA_MAT_KIND,
} from './arch-primitives.js';
import {
  BRAND_COLS, BRAND_ROWS, buildJakartaBrandAtlas,
} from './jakarta-retail-kits.js';
import { loadParcelAssets } from './parcel-loader.js';
import { canBindFrontage } from './site-frontage.js';
import { createSiteSurfaceMaterial } from './site-surface-mat.js';
import {
  preparePrimitiveTemplates, CellGeometryBuilder, PlaceStreamer,
} from './place-streamer.js';
import {
  emitBuildingMacro, emitBuildingDetail,
} from './place-emitter.js';
import { isInstitutionalCivic } from './civic-taxonomy.js';
import { emitAtlasSiteEnvironments } from './tpu-rth-kits.js';
import { hydrateCitywideBuildingPortals } from '../arch/parcel-portals.js';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { localBox, tubeBetween } from '../arch/tectonic-kernel.js';
import { attachCpuDropOnUpload, wrapSharedGeometry } from '../tile-stream-manager.js';
import { installCraterShader } from '../../disaster/crater-shader.js';
import { installDamageShader } from '../../disaster/damage-gpu.js';

export function initFacadeModules(ctx) {
  const hiWindows = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hiFacade') === '1';
  if (hiWindows) ctx.hiFacade = true;
  const {
    GPU, Qd, REC, T3, areaR, centroid, colorize, inRing, patch, renderer, rep, scene,
  } = ctx;
  const MODS = [...(ctx.ROAD_MARK_MESHES || [])], BEACON = { m: null };

  // Reuse preloaded parcel assets promise from main.js (zero duplicate fetch!)
  const parcelAssetsPromise = ctx.PARCEL_ASSETS_PROMISE || loadParcelAssets(import.meta.env?.BASE_URL || './');
  ctx.PARCEL_ASSETS_PROMISE = parcelAssetsPromise;
  parcelAssetsPromise.then(pa => { if (pa?.store && !ctx.PARCEL_STORE) ctx.PARCEL_STORE = pa.store; }).catch(() => {});

  initFacadeGeometry(ctx);

  /* Compact ~1 MB packed Float32Array road-distance index for lazy syn_* parcel streaming (replaces 17 MB string-keyed Map!) */
  let _fbSegs = null, _fbGrid = null;
  function makeFallbackRoadNear() {
    const RC = 48;
    const ik = (gx, gz) => ((gx + 2048) << 12) | (gz + 2048);
    if (!_fbGrid) {
      _fbGrid = new Map();
      const raw = [];
      const srcRoads = Array.isArray(REC.r) && REC.r.length ? REC.r : null;
      if (srcRoads) {
        for (let ri = 0; ri < srcRoads.length; ri++) {
          const rd = srcRoads[ri];
          if (!rd.p || rd.p.length < 4 || rd.y || rd.underpass) continue;
          const w = (rd.w || 4) * 0.5;
          for (let i = 0; i + 3 < rd.p.length; i += 2) {
            raw.push(rd.p[i] * Qd, rd.p[i + 1] * Qd, rd.p[i + 2] * Qd, rd.p[i + 3] * Qd, w);
          }
        }
      } else if (Array.isArray(ctx.EDGES)) {
        for (let ei = 0; ei < ctx.EDGES.length; ei++) {
          const e = ctx.EDGES[ei];
          if (!e || e.rd?.yfn || e.r?.y || e.r?.underpass || !e.pl?.p) continue;
          const p = e.pl.p, w = (e.r?.w || 5) * 0.5;
          for (let i = 0; i < p.length - 1; i++) {
            raw.push(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], w);
          }
        }
      }
      _fbSegs = new Float32Array(raw);
      const nSeg = (_fbSegs.length / 5) | 0;
      for (let si = 0; si < nSeg; si++) {
        const o = si * 5;
        const ax = _fbSegs[o], az = _fbSegs[o + 1], bx2 = _fbSegs[o + 2], bz = _fbSegs[o + 3], w = _fbSegs[o + 4];
        const x0 = Math.floor((Math.min(ax, bx2) - w) / RC), x1 = Math.floor((Math.max(ax, bx2) + w) / RC);
        const z0 = Math.floor((Math.min(az, bz) - w) / RC), z1 = Math.floor((Math.max(az, bz) + w) / RC);
        for (let gx = x0; gx <= x1; gx++) {
          for (let gz = z0; gz <= z1; gz++) {
            const k = ik(gx, gz);
            let arr = _fbGrid.get(k);
            if (!arr) { arr = []; _fbGrid.set(k, arr); }
            arr.push(si);
          }
        }
      }
    }
    return (x, z, m) => {
      if (!_fbGrid || !_fbSegs) return 1e9;
      let best = 1e9;
      const gx0 = Math.floor((x - m) / RC), gx1 = Math.floor((x + m) / RC);
      const gz0 = Math.floor((z - m) / RC), gz1 = Math.floor((z + m) / RC);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = _fbGrid.get(ik(gx, gz));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const o = arr[i] * 5;
            const ax = _fbSegs[o], az = _fbSegs[o + 1], bx2 = _fbSegs[o + 2], bz = _fbSegs[o + 3], w = _fbSegs[o + 4];
            const dx = bx2 - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
            const tt = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
            const d = Math.hypot(x - ax - dx * tt, z - az - dz * tt) - w;
            if (d < best) best = d;
          }
        }
      }
      return best;
    };
  }

    /* Shared Nyquist fade + aMatRole forwarding supporting BOTH InstancedMesh AND merged BufferGeometry (world anchor aOrigin)! */
  const modFadeV = sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aModFade;\nattribute float aMatRole;\n#ifndef USE_INSTANCING\nattribute vec3 aOrigin;\n#endif\nvarying vec3 vModWN;\nvarying float vMatRole;');
    if (sh.vertexShader.includes('#include <beginnormal_vertex>')) {
      sh.vertexShader = rep(sh.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 _mn0 = objectNormal;
        #ifdef USE_INSTANCING
        _mn0 = mat3(instanceMatrix) * _mn0;
        #endif
        _mn0 = mat3(modelMatrix) * _mn0;
        vModWN = dot(_mn0, _mn0) > 1e-8 ? normalize(_mn0) : vec3(0.0, 1.0, 0.0);`);
    }
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vMatRole = aMatRole;
      float _modF = 1.0;
      bool _modCulled = false;
      #ifdef USE_INSTANCING
      float _modMinZ = aModFade.x;
      #else
      float _modMinZ = aModFade.x * 2.55;
      vec3 _modOrigW = aOrigin * 0.25;
      #endif
      if (_modMinZ > 0.05) {
        float _mf = smoothstep(_modMinZ * 0.82, _modMinZ * 1.45, uPpm);
        #ifdef USE_INSTANCING
        vec2 _iXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
        _mf *= (1.0 - smoothstep(uCullR * 0.78, uCullR * 1.04, length(_iXZ - uCamXZ)));
        #else
        vec2 _iXZ = (modelMatrix * vec4(_modOrigW, 1.0)).xz;
        _mf *= (1.0 - smoothstep(uCullR * 0.76, uCullR * 1.04, length(_iXZ - uCamXZ)));
        #endif
        _modF = _mf;
        _modCulled = (_mf < 0.03);
        if (_mf < 0.999) {
          #ifdef USE_INSTANCING
          if (aModFade.y > 0.5) {
            transformed *= _mf;
          } else {
            float _zAnchor = min(transformed.z, 0.02);
            transformed.z = mix(_zAnchor, transformed.z, _mf);
            float _xyf = smoothstep(0.0, 0.45, _mf);
            transformed.x *= _xyf;
            transformed.y = mix(0.5, transformed.y, _xyf);
          }
          #else
          transformed = mix(_modOrigW, transformed, _mf);
          #endif
        }
      }`);
    sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_modCulled) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
      #include <logdepthbuf_vertex>`);
  };

  const modBiasV = (sh, m) => {
    sh.vertexShader = rep(sh.vertexShader, '#include <fog_vertex>', `if (!_modCulled) {
      if (isOrthographic && uOrthoDepth.w != 0.0) {
        gl_Position.z += uOrthoDepth.w * ${m.toFixed(3)};
      } else {
        vec4 _mvB = mvPosition;
        _mvB.xyz += (isPerspectiveMatrix(projectionMatrix) ? normalize(-_mvB.xyz) : vec3(0.0, 0.0, 1.0)) * ${m.toFixed(3)};
        vec4 _cB = projectionMatrix * _mvB; gl_Position.z = _cB.z / _cB.w * gl_Position.w;
      }
    }
    #include <fog_vertex>`);
  };

  /* Shared 8-role aMatRole PBR shader patch for merged static cell buckets (`matConc`, `matMetal`, `matProp`) and zoned lot instancing.
     Roles: 0=CONCRETE, 1=PLASTER, 2=WOOD, 3=BRUSHED_METAL, 4=PAINTED_STEEL, 5=FABRIC_RUBBER, 6=CERAMIC_TILE, 7=ARCH_GLASS.
     Uses dominant-axis wall projection (fixes 45-degree UV collapse) and opt-out `hasArchPBR = true` (zero double far-roughness!). */
  const patchArchRoleMat = (sh, biasM) => {
    injectSurface(sh);
    modFadeV(sh);
    modBiasV(sh, biasM);
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\n${MINIATURE_BUILDING_GLSL}${FACADE_GRAMMAR_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vModWN;\nvarying float vMatRole;${MATERIAL_METRIC_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec3 _wnR = dot(vModWN, vModWN) > 1e-8 ? normalize(vModWN) : vec3(0.0, 1.0, 0.0);
      float _isHoriz = smoothstep(0.65, 0.88, abs(_wnR.y));
      ${MATERIAL_METRIC_PILOT ? `vec3 _metricN = mmSurfaceNormal(dFdx(vWPos), dFdy(vWPos), _wnR);
      float _wallU = mmWallMeters(vWPos, _metricN).x;
      vec2 wuvM = _isHoriz > 0.5 ? mmRoofMeters(vWPos, _metricN) : vec2(_wallU, vWPos.y);`
        : `float _wallU = abs(_wnR.x) > abs(_wnR.z) ? vWPos.z : vWPos.x;
      vec2 wuvM = mix(vec2(_wallU, vWPos.y), vWPos.xz, _isHoriz);`}
      float _wFw = max(fwidth(wuvM.x), fwidth(wuvM.y));
      float closeM = smoothstep(1.6, 6.5, uZoom);
      float detM = smoothstep(0.55, 1.55, uPpm);
      float _wetM = (uRainOn >= 0.005 || uWet >= 0.005 || uOvercast >= 0.50) ? wetAt(vWPos.xz) : 0.0;
      bool _acp = abs(vMatRole-4.0)<0.001;
      bool _acrylic = abs(vMatRole-3.0)<0.001;
      bool _shelf = abs(vMatRole-5.0)<0.001;
      int _role = _acp ? 4 : (_acrylic || _shelf) ? 8 : int(floor(clamp(vMatRole, 0.0, 1.0) * 7.0 + 0.5));
      vec4 mp1 = vec4(0.5, 0.5, 0.85, 0.5);
      vec4 mp2 = mp1;
      vec2 _mp1Uv = wuvM * 0.24;
      vec2 _mp2Uv = wuvM * 1.35;
      float _mp1R = max(length(dFdx(_mp1Uv)), length(dFdy(_mp1Uv)));
      float _mp2R = max(length(dFdx(_mp2Uv)), length(dFdy(_mp2Uv)));
      if (detM > 0.01 && (_role == 0 || _role == 1 || _role == 4 || _role == 6)) {
        float _mCell = (_role == 4 || _role == 6) ? 2.0 : (_role == 1 ? 3.0 : 0.0);
        vec4 _mMean = _mCell > 2.5 ? vec4(0.511, 0.504, 0.916, 0.695)
          : (_mCell > 1.5 ? vec4(0.514, 0.500, 0.935, 0.256) : vec4(0.515, 0.505, 0.939, 0.616));
        mp1 = mix(_mMean, sampleWallPBR(_mp1Uv, _mCell), 1.0 - smoothstep(0.065, 0.240, _mp1R));
        if (closeM > 0.01 || _role == 1 || _role == 6) {
          mp2 = mix(_mMean, sampleWallPBR(_mp2Uv, _mCell), 1.0 - smoothstep(0.065, 0.240, _mp2R));
        }
      }
      float mBev = (uZoom > 0.55 && (_role == 0 || _role == 1)) ? archBevelMask(_wnR, uZoom) : 0.0;
      float _rBump = 0.0;
      float _rBumpK = 0.0;
      float _rRough = 0.84;
      float _rMetal = 0.02;
      float _rGlassSpec = 0.0;
      if (_role == 0) {
        /* 0 = CONCRETE: heavy Mini Dead tactile weathering, mottled blotches, rain streaks, warm grime & deep basal AO */
        float mAO = mix(0.56, 1.0, 1.0 - exp(-max(vWPos.y, 0.0) / 4.8)) * mix(1.0, mp1.b * 0.55 + mp2.b * 0.45, (0.55 + 0.45 * closeM) * detM);
        float mMottle = 0.78 + 0.36 * (vnoise(wuvM * 0.22) * 0.60 + vnoise(wuvM * 0.68) * 0.40);
        float mStreak = (1.0 - _isHoriz) * smoothstep(0.38, 0.82, vnoise(vec2(_wallU * 0.55, vWPos.y * 0.12))) * 0.28;
        float mGrime = smoothstep(0.36, 0.82, vnoise(wuvM * 0.16)) * 0.30;
        float mR = mix(mp1.a, mp2.a, 0.45 * closeM);
        /* Pull sterile white/neon trims into chalky weathered miniature model paint */
        float _mLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(_mLuma) * vec3(1.03, 0.98, 0.90), 0.16) * vec3(0.95, 0.93, 0.89);
        diffuseColor.rgb *= mMottle * mAO * (1.0 - mGrime) * (1.0 - mStreak) * (1.0 - 0.24 * _wetM) * (1.0 + 0.05 * mBev * (1.0 - uCel));
        _rBump = mp1.r * 0.65 + mp2.g * (0.35 + 0.50 * closeM);
        _rBumpK = 0.058;
        _rRough = mix(mix(0.84, 0.97, mR), 0.30, _wetM * 0.68);
        _rMetal = 0.02;
      } else if (_role == 1) {
        /* 1 = PLASTER: weathered stucco, rain streaks, earthy basal grime (zero sterile digital plastic!) */
        float pAO = mix(0.62, 1.0, 1.0 - exp(-max(vWPos.y, 0.0) / 4.8)) * mix(1.0, 0.82 + 0.18 * mp2.b, detM);
        float pMottle = 0.82 + 0.30 * (vnoise(wuvM * 0.24) * 0.60 + vnoise(wuvM * 0.75) * 0.40);
        float pGrime = smoothstep(0.42, 0.84, vnoise(wuvM * 0.18)) * 0.22;
        float _pLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(_pLuma) * vec3(1.02, 0.98, 0.91), 0.14) * vec3(0.96, 0.94, 0.90);
        diffuseColor.rgb *= pMottle * pAO * (1.0 - pGrime) * (1.0 - 0.20 * _wetM) * (1.0 + 0.04 * mBev * (1.0 - uCel));
        _rBump = mp2.g * (0.32 + 0.38 * closeM);
        _rBumpK = 0.034;
        _rRough = mix(mix(0.72, 0.88, mp2.a), 0.30, _wetM * 0.60);
        _rMetal = 0.02;
      } else if (_role == 2) {
        /* 2 = WOOD: warm anisotropic teak/cedar grain modulation + satin roughness */
        vec2 wGrainUv = ${MATERIAL_METRIC_PILOT ? 'wuvM * vec2(0.55, 4.8)' : 'mix(vec2(_wallU * 0.55, vWPos.y * 4.8), vec2(vWPos.x * 0.55, vWPos.z * 4.8), _isHoriz)'};
        float wFiber = vnoise(wGrainUv) * 0.65 + vnoise(wGrainUv * vec2(1.8, 3.6)) * 0.35;
        float wRing = 0.5 + 0.5 * sin(wGrainUv.y * 2.4 + wFiber * 5.2);
        float wMod = mix(0.84, 1.08, wFiber * 0.60 + wRing * 0.40);
        diffuseColor.rgb *= mix(1.0, wMod, (0.55 + 0.45 * closeM) * detM) * vec3(1.02, 0.99, 0.95) * (1.0 - 0.22 * _wetM);
        _rBump = wFiber * 0.55 + wRing * 0.35;
        _rBumpK = 0.032;
        _rRough = mix(mix(0.46, 0.64, wFiber), 0.22, _wetM * 0.68);
        _rMetal = 0.02;
      } else if (_role == 3) {
        /* 3 = BRUSHED_METAL: high metalness & crisp directional brushed specular */
        float bStreak = detM > 0.01 ? vnoise(vec2(wuvM.x * 2.2, wuvM.y * 14.0)) : 0.5;
        diffuseColor.rgb *= mix(1.0, 0.93 + 0.12 * bStreak, detM) * (1.0 - 0.10 * _wetM);
        _rBump = bStreak * 0.38;
        _rBumpK = 0.018;
        _rRough = mix(mix(0.20, 0.34, bStreak), 0.14, _wetM * 0.55);
        _rMetal = 0.82;
      } else if (_role == 4) {
        /* 4 = PAINTED_STEEL: semi-gloss automotive/industrial finish + subtle weathering */
        float sWeath = detM > 0.01 ? smoothstep(0.58, 0.88, vnoise(vWPos.xz * 0.35 + vWPos.y * 0.2)) * detM : 0.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 0.64, 0.52), sWeath * 0.20) * mix(1.0, 0.94 + 0.08 * mp1.b, detM) * (1.0 - 0.14 * _wetM);
        _rBump = mp1.g * (0.20 + 0.32 * closeM);
        _rBumpK = 0.024;
        _rRough = mix(mix(0.30, 0.44, mp1.a) + sWeath * 0.18, 0.18, _wetM * 0.65);
        _rMetal = 0.48;
        if (_acp && _isHoriz<.35) {
          float seam = abs(fract(_wallU/1.24)-.5)*1.24;
          float joint = (1.-smoothstep(.005,.014+_wFw,seam))*(1.-smoothstep(.02,.09,_wFw));
          float runoff = vnoise(vec2(_wallU*5.7,vWPos.y*.41));
          diffuseColor.rgb *= 1.-joint*.42-.11*runoff;
          _rRough = mix(.29+.12*runoff,.19,_wetM);
        }
      } else if (_role == 5) {
        /* 5 = FABRIC_RUBBER: matte high roughness, soft weave grain, zero plastic glare */
        float fWeave = vnoise(wuvM * 16.0) * 0.60 + vnoise(wuvM * 4.5) * 0.40;
        diffuseColor.rgb *= mix(1.0, 0.92 + 0.12 * fWeave, detM) * (1.0 - 0.24 * _wetM);
        _rBump = fWeave * 0.32;
        _rBumpK = 0.018;
        _rRough = mix(mix(0.86, 0.96, fWeave), 0.62, _wetM * 0.50);
        _rMetal = 0.0;
      } else if (_role == 6) {
        /* 6 = CERAMIC_TILE: crisp Nyquist-AA tile joint grid + glossy wet sheen */
        vec2 tGrid = wuvM / 0.32;
        vec2 tFr = fract(tGrid);
        float tFw = max(_wFw / 0.32, 1e-4);
        float tEdge = min(min(tFr.x, 1.0 - tFr.x), min(tFr.y, 1.0 - tFr.y));
        float tGrout = (1.0 - smoothstep(max(0.0, 0.042 - tFw * 0.70), 0.042 + tFw * 0.70, tEdge)) * (1.0 - smoothstep(0.11, 0.28, tFw)) * detM;
        float tVar = mix(1.0, 0.95 + 0.10 * hash12(floor(tGrid)), detM);
        diffuseColor.rgb = mix(diffuseColor.rgb * tVar, diffuseColor.rgb * 0.56, tGrout) * (1.0 - 0.14 * _wetM);
        _rBump = (1.0 - tGrout) * 0.65 + mp2.g * 0.12;
        _rBumpK = 0.030;
        _rRough = mix(mix(mix(0.26, 0.38, mp2.a), 0.84, tGrout), 0.10, _wetM * 0.80 * (1.0 - tGrout * 0.5));
        _rMetal = 0.04;
      } else if (_role == 8) {
        _rRough = _acrylic ? .26 : .52;
        _rMetal = .0;
      } else {
        /* 7 = ARCH_GLASS: deep reflective architectural glass tint + rain wetness reflection */
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.42, 0.52, 0.64), vec3(0.028, 0.048, 0.076), 0.45) * (1.0 - 0.08 * _wetM);
        _rBump = 0.0;
        _rBumpK = 0.0;
        _rRough = mix(0.08, 0.04, _wetM * 0.68);
        _rMetal = 0.12;
        _rGlassSpec = 1.0 + _wetM * 0.25;
      }
      #ifdef JAKSIM_SURFACE_REALISM
      if ((_role == 0 || _role == 1) && _isHoriz < .35) {
        jsSurfaceWall(jsSurfaceWallUv(vWPos,_wnR),jsSurfaceKey(vWPos,_wnR),
            _role==0 ? 0.0 : 3.0, _wFw, 0.,mp1,(1.-uCel),diffuseColor.rgb,_rBump,_rRough);
      }
      if (_role == 4 || _role == 7) _rMetal=0.0;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float bkM = _rBumpK * (0.35 + 0.65 * closeM) * smoothstep(1.45, 2.65, uZoom) * (1.0 - smoothstep(0.04, 0.22, _wFw));
        if (bkM > 0.002) {
          vec2 dBM = clamp(vec2(dFdx(_rBump), dFdy(_rBump)), vec2(-0.16), vec2(0.16));
          normal = bumpN(-vViewPosition, normal, dBM * bkM * 14.0, faceDirection);
        } }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farR = 1.0 - smoothstep(0.45, 1.45, uPpm);
      float _farFloor = _role == 5 ? 0.88 : (_role == 3 || _role == 4 ? 0.54 : (_role == 7 ? 0.38 : 0.82));
      roughnessFactor = mix(_rRough, max(_rRough, _farFloor), _farR * 0.72);
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      if (_role == 4) roughnessFactor = max(roughnessFactor, mix(0.44, 0.29, _wetM));
      if (_role == 7 && _rGlassSpec > 0.01) roughnessFactor = miniPilotPaneRoughness(_wetM, uPpm);
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      // Intact paint is dielectric; only the explicit bare metal role is a conductor.
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      metalnessFactor = _role == 3 ? miniBareConductor : 0.0;
      #else
      metalnessFactor = _rMetal;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectSpecular ) && !defined( JAKSIM_MINIATURE_MATERIAL_PILOT )
      if (_rGlassSpec > 0.01) {
        float _ndvR = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
        float _1vR = 1.0 - _ndvR, _frR = 0.10 + 0.90 * (_1vR * _1vR * _1vR);
        float _zR = smoothstep(0.45, 1.15, uZoom);
        radiance *= clamp(1.0 + _rGlassSpec * (0.28 + 0.82 * _frR) * (0.30 + 0.70 * _zR) * skyOccAt(vWPos.xz), 1.0, 1.82);
      }
      #endif`);
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      if (_role == 7 && _rGlassSpec > 0.01) reflectedLight.indirectSpecular += miniPilotPaneSky(1.0, normalize(normal),
        isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition),
        mix(uSkyHorCol, uSkyZenCol, 0.44), mix(1.0, 0.60, uOvercast) * (1.0 - uCel * 0.8), uNight);
      #ifdef JAKSIM_FACADE_GRAMMAR
      // A real downward-facing slab/soffit sees less sky; never shade logos as architecture.
      if (_role <= 2 || _role == 4 || _role == 6) {
        float underside = smoothstep(0.12, 0.80, -_wnR.y);
        reflectedLight.indirectDiffuse *= 1.0 - 0.22 * underside;
      }
      #endif`);
  };

  const mkArchMat = (opts, key, fn) => {
    const m = new THREE.MeshStandardMaterial(opts);
    m.userData.hasArchPBR = true; // Opt out of _uniArch (prevents wet darkening on glowing interiors, formwork on props & double far-roughness boost!)
    return patch(m, key, fn);
  };

  /* Tight physical depth hierarchy (0.010..0.024m max pull) so GTAO renders dark crevice AO at every wall-to-trim/sign joint without floating! */
  const matConc = mkArchMat({ vertexColors: true, roughness: 0.86, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2.0 }, 'archC', sh => {
    patchArchRoleMat(sh, 0.010);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (abs(vMatRole-2.0)<0.001) totalEmissiveRadiance += vec3(1.0,.64,.27)*smoothstep(.08,.68,uNight);
      if (vMatRole>2.5) {
        float light = abs(vMatRole-3.)<.001 ? 1.05 : abs(vMatRole-4.)<.001 ? .35 : .22;
        totalEmissiveRadiance += diffuseColor.rgb*light*smoothstep(.06,.62,max(uNight,uStormDark*.85));
      } else if (uNight > 0.02) {
        // Subtle warm ground-floor porch/shopfront bounce on vertical plaster/concrete walls so alleys & facades read 3D at night
        float _nSpillW = smoothstep(0.08, 0.72, uNight) * (1.0 - smoothstep(0.35, 0.75, abs(_wnR.y)));
        float _gfSpill = (1.0 - smoothstep(1.2, 4.2, vWPos.y)) * smoothstep(-0.1, 0.4, vWPos.y);
        float _pHash = hash12(floor(vWPos.xz * 0.14) * 3.17 + 5.7);
        float _porchOn = smoothstep(0.30, 0.78, _pHash);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.00, 0.74, 0.42) * (_nSpillW * _gfSpill * _porchOn * 0.11);
      }`);
  });

  const matMetal = mkArchMat({ vertexColors: true, roughness: 0.42, metalness: 0.44, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4.0 }, 'archM', sh => {
    patchArchRoleMat(sh, 0.018);
  });

  const matWin = mkArchMat({ vertexColors: true, roughness: 0.55, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3.0 }, 'archW', sh => {
    modFadeV(sh);
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      varying vec4 vPane;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vPane = vec4(-aModFade.x-1.0,aModFade.y,0.,0.);
      ${hiWindows ? HI_PANE_VERTEX : ''}
      #ifdef USE_INSTANCING
        vPane.zw = floor(instanceMatrix[3].xz*2.) + vec2(13.,31.)*aMatRole;
      #endif`);
    modBiasV(sh, 0.014);
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\n${MINIATURE_BUILDING_GLSL}${FACADE_GRAMMAR_GLSL}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vModWN;\nvarying float vMatRole;\nvarying vec4 vPane;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      vec3 _wnW = dot(vModWN, vModWN) > 1e-8 ? normalize(vModWN) : vec3(0.0, 1.0, 0.0);
      float _wallUW = abs(_wnW.x) > abs(_wnW.z) ? vWPos.z : vWPos.x;
      vec2 wId = floor(vec2(_wallUW * 0.55, vWPos.y * 0.35));
      bool roomPane = vMatRole < -1.5;
      ${hiWindows ? `bool hiPane = false;
      #ifndef USE_INSTANCING
        hiPane = vPane.x >= 0.0;
        roomPane = roomPane || hiPane;
      #endif` : ''}
      if (roomPane) wId = vPane.zw;
      float _winLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      float isG = 1.0 - smoothstep(0.026, 0.034, diffuseColor.r * 0.65 + _winLuma * 0.35);
      float _wetW = wetAt(vWPos.xz);
      vec3 _frameTint = (vMatRole < -0.5 || isG > 0.5) ? vec3(0.16, 0.18, 0.21) : diffuseColor.rgb;
      vec3 _glassBase = mix(vec3(0.028, 0.046, 0.072), vec3(0.020, 0.036, 0.058), _wetW * 0.55);
      vec2 _wBuv = vec2(_wallUW, vWPos.y) * 0.8;
      float _wBR = max(length(dFdx(_wBuv)), length(dFdy(_wBuv)));
      float _wPbrB = mix(0.939, sampleWallPBR(_wBuv, 0.0).b, 1.0 - smoothstep(0.085, 0.300, _wBR));
      vec3 _frameCol = diffuseColor.rgb * (0.92 + 0.12 * _wPbrB) * (1.0 - 0.18 * _wetW);
      // Classify explicit panes before filtering so the frame cannot undo coverage AA.
      if (vMatRole < -0.5) isG = roomPane ? 1.0 : 0.0;
      vec2 paneFootprint = fwidth(vPane.xy);
      diffuseColor.rgb = mix(_frameCol, _glassBase, isG);
      float _mFw = max(length(dFdx(vWPos)), length(dFdy(vWPos)));
      float _mAA = smoothstep(0.025, 0.14, _mFw);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(_glassBase, _frameTint * 0.90, 0.22), _mAA);
      isG = mix(isG, 0.78, _mAA);
      float roomLight = 1.0;
      if (${hiWindows ? '(vMatRole < -0.5 || hiPane)' : 'vMatRole < -0.5'} && roomPane) {
          float seed = hash12(wId + 3.2);
          float nearPane = 1.0-smoothstep(0.035,0.155,_mFw);
          vec2 q = vPane.xy;
          float drape = 1.0-smoothstep(0.05,0.09,min(q.x,1.0-q.x)-seed*0.24);
          float folds = 0.75+0.20*sin(q.x*68.0)*(1.-smoothstep(1.5,3.14,paneFootprint.x*68.));
          float blind = step(0.58,seed)*smoothstep(0.46+seed*0.28,0.49+seed*0.28,q.y);
          float slat = 0.65+0.28*sin(q.y*94.2)*(1.-smoothstep(1.5,3.14,paneFootprint.y*94.2));
          vec3 lining = mix(vec3(.23,.16,.10),vec3(.17,.23,.22),step(.38,seed));
          diffuseColor.rgb = mix(diffuseColor.rgb,lining*folds,drape*nearPane*.66);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.21,.19,.16)*slat,blind*nearPane);
          roomLight = mix(1.,(.68+.32*q.y)*(1.-.68*drape*folds)*(1.-blind*slat),nearPane);
      }
      ${hiWindows ? HI_PANE_SURFACE : ''}`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farW = 1.0 - smoothstep(0.60, 1.55, uPpm);
      float _glassR = mix(mix(0.08, 0.035, _wetW * 0.72), 0.42, _farW);
      float _frameR = mix(0.56, 0.28, _wetW * 0.65);
      roughnessFactor = mix(_frameR, _glassR, isG);
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      roughnessFactor = mix(0.43, miniPilotPaneRoughness(_wetW, uPpm), isG);
      #endif
      roughnessFactor = max(roughnessFactor, mix(.105,.32,smoothstep(.028,.35,_mFw)));`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
      metalnessFactor = 0.0;
      #else
      metalnessFactor = mix(0.06, 0.10, isG);
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectSpecular ) && !defined( JAKSIM_MINIATURE_MATERIAL_PILOT )
      { float _ndvW = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
        float _frW = 0.10 + 0.90 * pow(1.0 - _ndvW, 3.0);
        float _zW = smoothstep(0.45, 1.15, uZoom);
        float _wetReflW = 1.0 + _wetW * 0.32;
        radiance *= clamp(1.0 + isG * (0.30 + 0.85 * _frW) * _wetReflW * (0.28 + 0.72 * _zW) * skyOccAt(vWPos.xz), 1.0, 1.85); }
      #endif`);
    if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectSpecular += miniPilotPaneSky(isG, normalize(normal),
        isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition),
        mix(uSkyHorCol, uSkyZenCol, 0.44), mix(1.0, 0.60, uOvercast) * (1.0 - uCel * 0.8), uNight);
      #ifdef JAKSIM_FACADE_GRAMMAR
      float _fgFrameEdge = (1.0 - isG) * smoothstep(0.12, 0.80, -_wnW.y);
      reflectedLight.indirectDiffuse *= 1.0 - 0.20 * _fgFrameEdge;
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float _hhW = uHour < 12.0 ? uHour + 24.0 : uHour;
        float _wR1 = hash12(wId * 3.17 + 1.3), _wR2 = hash12(wId * 7.1 + 2.9), _wR3 = hash12(wId * 11.3 + 4.7);
        float _isShopGF = 1.0 - smoothstep(2.55, 3.35, vWPos.y);
        float _wOn = mix(17.55, 17.25, _isShopGF) + _wR2 * 0.95;
        float _wOff = mix(22.40, 23.20, _isShopGF) + _wR1 * 3.2;
        float _wEve = smoothstep(_wOn, _wOn + 0.08, _hhW) * (1.0 - smoothstep(_wOff, _wOff + 0.12, _hhW));
        float _wSub = step(0.64, _wR1) * smoothstep(28.35 + _wR2 * 0.5, 28.45 + _wR2 * 0.5, _hhW) * (1.0 - smoothstep(29.55, 29.85, _hhW));
        float _wDusk = max(uNight, smoothstep(17.45, 18.05, _hhW) * (1.0 - smoothstep(29.65, 30.05, _hhW)));
        // Realistic 5-temperature Jakarta night lighting (2700K amber, 3200K warm tungsten, 4500K bright shopfront LED, 6000K fluorescent TL, TV cyan glow)
        vec3 _cAmber = vec3(1.00, 0.58, 0.24);
        vec3 _cWarm  = vec3(1.00, 0.76, 0.44);
        vec3 _cShop  = vec3(1.00, 0.91, 0.76);
        vec3 _cCool  = vec3(0.76, 0.90, 1.00);
        vec3 _cTv    = vec3(0.46, 0.72, 1.00) * (0.93 + 0.07 * sin(uTime * 3.1 + _wR3 * 19.0));
        vec3 _resCol = _wR2 < 0.36 ? _cAmber : (_wR2 < 0.68 ? _cWarm : (_wR2 < 0.91 ? _cCool : _cTv));
        vec3 _shopCol = _wR2 < 0.58 ? _cShop : (_wR2 < 0.85 ? _cCool : _cWarm);
        vec3 _baseGlow = mix(_resCol, _shopCol, _isShopGF * 0.85);
        // Interior depth gradient (bright ceiling lamp above, shaded lower room/furniture below) -> kills flat sticker look!
        float _cellY = roomPane ? clamp(vPane.y, 0.0, 1.0) : fract(max(0.0, vWPos.y - 0.35) / 2.95);
        float _cellX = roomPane ? clamp(vPane.x, 0.0, 1.0) : fract(_wallUW * 0.55);
        float _vGrad = mix(0.58, 1.32, smoothstep(0.08, 0.88, _cellY));
        float _hGrad = 0.86 + 0.24 * (1.0 - abs(_cellX * 2.0 - 1.0));
        float _depthMod = mix(_vGrad * _hGrad, 1.0, _mAA * 0.72);
        // Preserve lively per-room sparkle & HDR brightness at zoom-out instead of crushing to dim 0.48 average!
        float _occThr = mix(0.32, 0.22, _isShopGF);
        float _litCell = step(_occThr, _wR1) * max(_wEve, _wSub * 0.8);
        float _farSpark = (0.36 + 0.64 * smoothstep(0.24, 0.76, _wR1)) * max(_wEve, _wSub * 0.55);
        float wLit = mix(_litCell, _farSpark, _mAA * 0.65) * _wDusk;
        if (roomPane) wLit = mix(roomLight * step(_occThr - 0.04, _wR1) * max(_wEve, _wSub * 0.8) * _wDusk, wLit, smoothstep(0.18, 0.55, _mFw));
        // HDR intensity: bright shopfronts & key rooms cross bloom threshold (0.76) for authentic miniature night halation
        float _hdrGain = mix(1.05 + 0.85 * _wR3, 1.75 + 0.75 * _wR3, _isShopGF) * mix(1.0, 1.28, _mAA);
        vec3 wGlow = mix(_baseGlow, mix(_cWarm, _cShop, _isShopGF * 0.6), _mAA * 0.35);
        totalEmissiveRadiance += min(isG * mix(vec3(0.018, 0.024, 0.036), wGlow * _hdrGain * _depthMod, clamp(wLit, 0.0, 1.0)), vec3(2.45)); }`);
  });

  const bTex = buildJakartaBrandAtlas(renderer, { mobileLite: !!ctx.CFG?.mobileLite });
  ctx.resources?.markShared?.(bTex);
  const uStep = (1 / BRAND_COLS).toFixed(8), vStep = (1 / BRAND_ROWS).toFixed(8);
  const bMat = mkArchMat({ map: bTex, roughness: 0.56, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6.0 }, 'jktBrandSign', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <common>', `#include <common>
      uniform sampler2D uBldgOccTex; uniform float uBldgOccOn;
      attribute vec2 aBrandCell; attribute float aBrandFid;
      flat varying vec4 vBrandOcc; varying vec2 vSignLocalUv;`);
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vSignLocalUv = uv;
      float _bf = smoothstep(0.58, 1.08, uPpm);
      #ifdef USE_INSTANCING
      vec2 _bXZ = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz;
      _bf *= (1.0 - smoothstep(uCullR * 0.76, uCullR * 1.04, length(_bXZ - uCamXZ)));
      #endif
      bool _modCulled = (_bf < 0.03);
      if (_modCulled) transformed = vec3(0.0);
      else transformed.xy *= _bf;
      if (uBldgOccOn > 0.5 && aBrandFid >= 0.0) {
        int _bfid = clamp(int(floor(aBrandFid + 0.5)), 0, 262143);
        vBrandOcc = texelFetch(uBldgOccTex, ivec2(_bfid & 511, _bfid >> 9), 0);
      } else {
        vBrandOcc = vec4(0.5, 0.5, 0.5, 1.0);
      }`);
    sh.vertexShader = rep(sh.vertexShader, '#include <logdepthbuf_vertex>', `if (_modCulled) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
      #include <logdepthbuf_vertex>`);
    modBiasV(sh, 0.024);
    sh.vertexShader = rep(sh.vertexShader, '#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_MAP
      // Exact safe-interior UV crop matching 512x256 cell gutter (padX=16px -> [17..495]/512, padY=8px -> [9..247]/256):
      // zero border chopping AND zero mipmap bleed from neighboring atlas slots!
      vMapUv = vec2((0.0332 + vMapUv.x * 0.9336 + aBrandCell.x) * ${uStep}, (0.0352 + vMapUv.y * 0.9297 + aBrandCell.y) * ${vStep});
      #endif`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nflat varying vec4 vBrandOcc; varying vec2 vSignLocalUv;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { /* Blend signage into weathered facade: tropical dust, top/bottom frame contact AO, rain darkening (ZERO plastic sticker!) */
        float _sW = wetAt(vWPos.xz);
        float _sGrime = 0.85 + 0.17 * vnoise(vWPos.xz * 0.42 + vWPos.y * 0.28);
        float _sRim = mix(0.76, 1.0, smoothstep(0.0, 0.14, min(vSignLocalUv.y, 1.0 - vSignLocalUv.y)));
        diffuseColor.rgb *= _sGrime * _sRim * (1.0 - 0.18 * _sW);
      }`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float _farBr = 1.0 - smoothstep(0.55, 1.45, uPpm);
      roughnessFactor = mix(mix(0.56, 0.26, wetAt(vWPos.xz) * 0.55), 0.72, _farBr * 0.65);`);
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float luma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float nGain = mix(0.88, 0.44, smoothstep(0.32, 0.78, luma));
        float _brAb = floor(clamp(vBrandOcc.a, 0.0, 1.0) * 255.0 + 0.5);
        float _brAlive = _brAb < 0.5 ? 0.0 : (_brAb >= 64.5 ? 1.0 : 0.28);
        float _brLive = _brAb < 254.5 ? _brAlive * mix(0.55, 1.28, clamp(vBrandOcc.b, 0.0, 1.0)) : 1.0;
        totalEmissiveRadiance += min(diffuseColor.rgb * mix(0.0, nGain * _brLive, smoothstep(0.06, 0.72, max(uNight, uStormDark * 0.90))), vec3(0.96)); }`);
  });

  ctx.archMats = { conc: matConc, metal: matMetal, win: matWin, brand: bMat, brandCols: BRAND_COLS, brandRows: BRAND_ROWS };

  async function buildModules(LIST = ctx.MODB) {
    const t0 = performance.now();
    const tick0 = ctx.tick0 || (() => Promise.resolve());
    const parcelAssets = await parcelAssetsPromise;
    const parcelStore = parcelAssets?.store || null;
    ctx.PARCEL_STORE = parcelStore;
    const outputs = parcelAssets?.meta?.outputs;
    const isCanonical = Boolean(outputs?.['public/compiled/parcels-canonical.bin.gz']);
    const opts = new URLSearchParams(location.search);
    const useSites = parcelStore && opts.get('cohorts') !== '0';
    // Vite serves JSON as JS modules. Only native Node imports need a JSON attribute.
    let cohort = null;
    if (useSites) {
      const nativePath = isCanonical ? './site-cohorts-canonical.json' : './site-cohorts.json';
      const pack = !import.meta.env
        ? await import(/* @vite-ignore */ nativePath, { with: { type: 'json' } })
        : isCanonical ? await import('./site-cohorts-canonical.json') : await import('./site-cohorts.json');
      cohort = pack.default;
    }
    if (useSites && (cohort.version !== 1 || !Object.values(outputs || {}).includes(cohort.key) ||
        !Object.values(outputs || {}).includes(cohort.world))) throw new Error('jakarta.auto / cohort / bind: stale JKP7 or world pack');
    const mounts = useSites ? cohort.mounts : null;
    if (opts.has('e2e')) ctx.siteFits = new Map();

    // Use unified RoadCorridorIntel (single source of truth, zero duplicate road grids!) with slim fallback
    const roadIntel = getRoadCorridorIntel(ctx);
    let _roadNearFn = null;
    const roadNear = (x, z, m = 20) => {
      if (roadIntel) {
        const d = roadIntel.minGroundEdgeClearance(x, z, { maxDist: m, driveOnly: false });
        return Number.isFinite(d) ? d : 1e9;
      }
      if (!_roadNearFn) _roadNearFn = makeFallbackRoadNear();
      return _roadNearFn(x, z, m);
    };

    /* ---- Unit geometries (normalized non-indexed vertex-colored templates, baked once into flat Float32Arrays!) ---- */
    const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); };
    const white = g => colorize(g, () => [1, 1, 1]), mg = parts => white(mergeGeometries(parts));
    const UG = {
      box: white(bx(1, 1, 1, 0, 0.5, 0.5)),
      rbox: white(bx(1, 1, 1, 0, 0.5, 0)),
      heli: mergeGeometries([
        colorize((() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 18).translate(0, 0.08, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), () => [0.22, 0.24, 0.26]),
        colorize((() => { const g = new THREE.TorusGeometry(0.41, 0.025, 5, 20).rotateX(Math.PI / 2).translate(0, 0.17, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), () => [0.95, 0.78, 0.14]),
        ...[-0.14, 0.14].map(x => colorize(bx(0.065, 0.03, 0.36, x, 0.175, 0), () => [0.95, 0.95, 0.92])),
        colorize(bx(0.215, 0.03, 0.065, 0, 0.175, 0), () => [0.95, 0.95, 0.92]),
      ]),
      frame: mg([bx(1.08, 0.09, 1.4, 0, 0.0, 0.7), bx(1.02, 0.08, 0.85, 0, 0.96, 0.42)]),
      /* Tectonic cantilevered balcony: structural floor slab + drip lip + recessed low kick-wall + side returns + open stanchion handrail! */
      balc: mergeGeometries([
        white(mergeGeometries([
          bx(1.02, 0.16, 1.22, 0, 0.08, 0.61),         // structural cantilevered floor slab
          bx(1.04, 0.05, 0.14, 0, 0.02, 1.15),         // underside rain drip edge
          bx(1.00, 0.44, 0.07, 0, 0.38, 1.16),         // solid lower kick-parapet
          bx(0.06, 0.88, 1.16, -0.49, 0.60, 0.60),     // left structural cheek return
          bx(0.06, 0.88, 1.16,  0.49, 0.60, 0.60),     // right structural cheek return
        ])),
        colorize(mergeGeometries([
          bx(1.00, 0.055, 0.06, 0, 1.02, 1.16),        // top metal handrail bar
          bx(1.00, 0.035, 0.04, 0, 0.80, 1.16),        // intermediate rail bar
          bx(0.035, 0.44, 0.04, -0.25, 0.82, 1.16),    // left stanchion
          bx(0.035, 0.44, 0.04,  0.00, 0.82, 1.16),    // mid stanchion
          bx(0.035, 0.44, 0.04,  0.25, 0.82, 1.16),    // right stanchion
        ]), () => [0.22, 0.24, 0.27]),
      ]),
      /* Tectonic AC outdoor condenser: twin L-shaped steel wall brackets + compressor housing + dark recessed fan grille + copper pipe stub! */
      ac: mergeGeometries([
        white(bx(0.80, 0.56, 0.30, 0, 0.32, 0.22)),
        colorize(mergeGeometries([
          bx(0.05, 0.44, 0.04, -0.32, 0.10, 0.02),     // left wall-anchor vertical leg
          bx(0.05, 0.44, 0.04,  0.32, 0.10, 0.02),     // right wall-anchor vertical leg
          bx(0.05, 0.05, 0.38, -0.32, 0.02, 0.19),     // left horizontal L-bracket arm
          bx(0.05, 0.05, 0.38,  0.32, 0.02, 0.19),     // right horizontal L-bracket arm
          bx(0.42, 0.42, 0.04, -0.14, 0.32, 0.37),     // recessed dark fan intake grille
          bx(0.06, 0.14, 0.10,  0.42, 0.20, 0.06),     // insulated refrigerant pipe elbow into wall
        ]), () => [0.20, 0.22, 0.25]),
      ]),
      /* Tectonic anchored awning: wall mounting ledger + sloped canopy + underside front bar + twin wall-hinge diagonal struts & side rafters strictly beneath fabric */
      awn: (() => {
        const theta = 0.30;
        const slope = localBox(1.0, 0.055, 1.02, 0, -0.51 * Math.sin(theta), 0.02 + 0.51 * Math.cos(theta), theta).toNonIndexed();
        const valance = localBox(1.0, 0.22, 0.04, 0, -0.41, 0.975).toNonIndexed();
        const fabric = white(mergeGeometries([slope, valance]));
        const frameParts = [
          localBox(1.02, 0.11, 0.06, 0, 0.01, 0.03),       // wall ledger beam embedded at wall face
          localBox(0.98, 0.032, 0.032, 0, -0.335, 0.945),  // outer underside awning bar
          localBox(0.06, 0.10, 0.04, -0.465, -0.56, 0.02), // left wall hinge plate
          localBox(0.06, 0.10, 0.04,  0.465, -0.56, 0.02), // right wall hinge plate
          tubeBetween([-0.465, -0.56, 0.02], [-0.465, -0.335, 0.945], 0.018, 6), // left diagonal support arm underneath fabric
          tubeBetween([ 0.465, -0.56, 0.02], [ 0.465, -0.335, 0.945], 0.018, 6), // right diagonal support arm underneath fabric
          tubeBetween([-0.465, -0.048, 0.03], [-0.465, -0.335, 0.945], 0.015, 6), // left underside rafter rail
          tubeBetween([ 0.465, -0.048, 0.03], [ 0.465, -0.335, 0.945], 0.015, 6), // right underside rafter rail
        ].map(g => (g.index ? g.toNonIndexed() : g));
        const steel = colorize(mergeGeometries(frameParts), () => [0.24, 0.26, 0.30]);
        return mergeGeometries([fabric, steel]);
      })(),
      col: mg([(() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 5).translate(0, 0.5, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })()]),
      roll: mg([bx(1, 1, 0.05, 0, 0.5, 0.025), bx(1.04, 0.12, 0.24, 0, 1.0, 0.12)]),
      /* Tectonic recessed window opening: projecting drip sill + top lintel + full left/right jamb returns + central mullion + recessed dark glass! */
      win: mergeGeometries([
        colorize((() => { const g = new THREE.PlaneGeometry(0.92, 0.92).translate(0, 0.5, 0.032); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), () => [0.02, 0.04, 0.08]),
        white(mergeGeometries([
          bx(1.06, 0.075, 0.14, 0, 0.965, 0.070),   // top lintel header
          bx(1.10, 0.075, 0.18, 0, 0.015, 0.090),   // projecting drip sill
          bx(0.065, 0.96, 0.13, -0.49, 0.50, 0.065),// left recessed jamb return
          bx(0.065, 0.96, 0.13,  0.49, 0.50, 0.065),// right recessed jamb return
          bx(0.040, 0.92, 0.06,  0.00, 0.50, 0.055),// central vertical sash mullion
        ])),
      ]),
      grille: mg([bx(1, 0.04, 0.03, 0, 0.96, 0.015), bx(0.035, 1, 0.03, 0, 0.5, 0.015)]),
      corn: (() => {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0); sh.lineTo(0.06, 0); sh.bezierCurveTo(0.2, 0.02, 0.12, 0.16, 0.26, 0.2); sh.lineTo(0.3, 0.2); sh.lineTo(0.3, 0.27); sh.lineTo(0, 0.27); sh.lineTo(0, 0);
        const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 1 }).rotateY(-Math.PI / 2).translate(0.5, 0, 0);
        g.deleteAttribute('uv'); return white((g.index ? g.toNonIndexed() : g));
      })(),
      blade: mg([bx(0.1, 1, 0.85, 0, 0.5, 0.55), bx(0.04, 0.05, 0.2, 0, 0.9, 0.1), bx(0.04, 0.05, 0.2, 0, 0.1, 0.1)]),
      dish: mg([new THREE.LatheGeometry([0, 0.16, 0.32, 0.45].map(r => new THREE.Vector2(r, r * r * 0.9)), 8).rotateX(-1.0).translate(0, 1.1, 0.25).toNonIndexed(), bx(0.04, 1.0, 0.04, 0, 0.5, 0), bx(0.03, 0.03, 0.45, 0, 1.0, 0.25), bx(0.3, 0.04, 0.3, 0, 0.02, 0)].map(g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.computeVertexNormals(); return g; })),
      stand: mg([...[[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].map(([x, z]) => bx(0.06, 1, 0.06, x, 0.5, z)), bx(0.9, 0.04, 0.9, 0, 0.98, 0), ...[0.35, 0.7].flatMap(y => [bx(0.9, 0.03, 0.03, 0, y, -0.42), bx(0.9, 0.03, 0.03, 0, y, 0.42), bx(0.03, 0.03, 0.9, -0.42, y, 0), bx(0.03, 0.03, 0.9, 0.42, y, 0)])]),
      pot: mergeGeometries([
        colorize((() => { const g = new THREE.CylinderGeometry(0.17, 0.12, 0.3, 6).translate(0, 0.15, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), () => [0.62, 0.32, 0.2]),
        colorize((() => { const g = new THREE.IcosahedronGeometry(0.26, 0).scale(1, 1.3, 1).translate(0, 0.55, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), () => [0.22, 0.48, 0.2]),
      ]),
      cloth: mergeGeometries([
        white(mergeGeometries([bx(0.05, 1.9, 0.05, -0.5, 0.95, 0), bx(0.05, 1.9, 0.05, 0.5, 0.95, 0), bx(1, 0.015, 0.015, 0, 1.82, 0)])),
        ...[[0.85, 0.2, 0.2], [0.2, 0.4, 0.8], [0.95, 0.9, 0.85], [0.95, 0.75, 0.2], [0.3, 0.65, 0.4], [0.8, 0.45, 0.7]].map((c, k) => colorize(bx(0.11, 0.42 + (k % 3) * 0.12, 0.012, -0.38 + k * 0.15, 1.8 - (0.42 + (k % 3) * 0.12) / 2, 0), () => c)),
      ]),
      tank: mg([(() => { const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 7).translate(0, 0.5, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })(), (() => { const g = new THREE.SphereGeometry(0.5, 7, 3, 0, 6.283, 0, 1.0).scale(1, 0.35, 1).translate(0, 0.86, 0); g.deleteAttribute('uv'); return (g.index ? g.toNonIndexed() : g); })()]),
      ...createExtraArchGeometries(),
    };

    const LODC = {
      rbox:    [0.52, 420, false, 1],
      heli:    [0,    840, false, 0],
      tank:    [0.55, 420, false, 1],
      col:     [0.55, 420, false, 1],
      box:     [0.54, 420, false, 1],
      corn:    [0.82, 420, false, 1],
      balc:    [0.72, 420, false, 1],
      awn:     [0.85, 420, false, 1],
      blade:   [0.88, 420, false, 1],
      win:     [0.82, 420, false, 1],
      roll:    [0.82, 420, false, 1],
      stand:   [1.45, 420, false, 1],
      dish:    [1.75, 420, false, 1],
      ac:      [1.35, 420, false, 1],
      frame:   [1.35, 420, false, 1],
      cloth:   [1.55, 420, false, 1],
      pot:     [1.45, 420, false, 1],
      grille:  [1.55, 420, false, 1],
      ...EXTRA_LODC(GPU),
    };
    const ROOF_UNITS = new Set(['rbox', 'heli', 'col', 'tank', 'stand', 'dish', 'pot', 'cloth', ...EXTRA_ROOF_UNITS]);
    const MAT_KIND_OF = {
      box: 'conc', rbox: 'conc', heli: 'prop', col: 'conc', balc: 'conc', corn: 'conc', frame: 'conc',
      ac: 'metal', awn: 'metal', roll: 'metal', grille: 'metal', blade: 'metal', dish: 'metal', stand: 'metal', tank: 'metal',
      win: 'win', pot: 'prop', cloth: 'prop',
      ...EXTRA_MAT_KIND,
    };

    if (hiWindows) {
      UG.winHI = trimWindow(UG.win);
      MAT_KIND_OF.winHI = 'win';
      LODC.winHI = LODC.win;
    }
    const PRE = preparePrimitiveTemplates(UG, LODC, ROOF_UNITS, MAT_KIND_OF, GPU);
    for (const u in UG) UG[u].dispose();

    const matShopWin = mkArchMat({ vertexColors: true, roughness: 0.16, metalness: 0.08, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3.0 }, 'archSW', sh => {
      modFadeV(sh);
      modBiasV(sh, 0.014);
      if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', `#include <common>\n${MINIATURE_BUILDING_GLSL}${FACADE_GRAMMAR_GLSL}`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vModWN;\nvarying float vMatRole;');
      sh.fragmentShader = rep(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        vec3 _wnSW = dot(vModWN, vModWN) > 1e-8 ? normalize(vModWN) : vec3(0.0, 1.0, 0.0);
        float _wallUSW = abs(_wnSW.x) > abs(_wnSW.z) ? vWPos.z : vWPos.x;
        float _wetSW = wetAt(vWPos.xz);
        float swMax = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float isPane = smoothstep(0.28, 0.42, swMax);
        vec3 paneCol = diffuseColor.rgb;
        float _swFw = max(fwidth(vWPos.y), fwidth(_wallUSW));
        float _swAA = 1.0 - smoothstep(0.08, 0.28, _swFw);
        float fy = fract(vWPos.y * 0.28);
        float shelfBand = mix(0.89, 0.78 + 0.22 * smoothstep(0.15, 0.65, sin(vWPos.y * 5.2 + _wallUSW * 0.8)), _swAA);
        float decalMask = (1.0 - smoothstep(max(0.0, 0.24 - _swFw * 0.28), 0.34 + _swFw * 0.28, fy)) * smoothstep(0.55, 0.80, swMax) * _swAA;
        vec3 interiorDay = paneCol * mix(0.36, 0.62, shelfBand);
        interiorDay = mix(interiorDay, paneCol * vec3(0.95, 0.86, 0.68) * 0.72, decalMask * 0.35);
        vec3 frameWet = diffuseColor.rgb * (1.0 - 0.16 * _wetSW);
        diffuseColor.rgb = mix(frameWet, interiorDay, isPane);`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float _farSW = 1.0 - smoothstep(0.60, 1.55, uPpm);
        float _swGlassR = mix(mix(0.08, 0.035, _wetSW * 0.70), 0.36, _farSW);
        float _swFrameR = mix(0.54, 0.28, _wetSW * 0.60);
        roughnessFactor = mix(_swFrameR, _swGlassR, isPane);
        #ifdef JAKSIM_MINIATURE_MATERIAL_PILOT
        roughnessFactor = mix(0.43, miniPilotPaneRoughness(_wetSW, uPpm), isPane);
        #endif`);
      if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = 0.0;`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined( RE_IndirectSpecular ) && !defined( JAKSIM_MINIATURE_MATERIAL_PILOT )
        { float _ndvSW = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
          float _frSW = 0.12 + 0.88 * pow(1.0 - _ndvSW, 3.0);
          float _wetReflSW = 1.0 + _wetSW * 0.28;
          radiance *= clamp(1.0 + isPane * (0.28 + 0.82 * _frSW) * _wetReflSW * skyOccAt(vWPos.xz), 1.0, 1.82); }
        #endif`);
      if (MINIATURE_BUILDING_GLSL) sh.fragmentShader = rep(sh.fragmentShader, '#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectSpecular += miniPilotPaneSky(isPane, normalize(normal),
          isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition),
          mix(uSkyHorCol, uSkyZenCol, 0.44), mix(1.0, 0.60, uOvercast) * (1.0 - uCel * 0.8), uNight);
        #ifdef JAKSIM_FACADE_GRAMMAR
        float _fgFrameEdge = (1.0 - isPane) * smoothstep(0.12, 0.80, -_wnSW.y);
        reflectedLight.indirectDiffuse *= 1.0 - 0.20 * _fgFrameEdge;
        #endif`);
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float _hhS = uHour < 12.0 ? uHour + 24.0 : uHour;
          float _sH = hash12(floor(vWPos.xz / 8.5) * 2.7 + 4.1);
          float _sOn = 17.12 + _sH * 0.48;
          float _sOff = mix(21.65 + _sH * 1.25, 29.85, step(0.82, _sH));
          float _sGate = smoothstep(_sOn, _sOn + 0.07, _hhS) * (1.0 - smoothstep(_sOff, _sOff + 0.10, _hhS)) * max(uNight, smoothstep(17.08, 17.85, _hhS) * (1.0 - smoothstep(29.70, 30.10, _hhS)));
          float _swLuma = dot(paneCol, vec3(0.2126, 0.7152, 0.0722));
          float _swPeak = mix(1.06, 0.76, smoothstep(0.38, 0.82, _swLuma));
          totalEmissiveRadiance += min(isPane * paneCol * mix(0.04, _swPeak, _sGate) * shelfBand, vec3(1.08)); }`);
    });

    const matProp = mkArchMat({ vertexColors: true, roughness: 0.86, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -5.0 }, 'archP', sh => {
      patchArchRoleMat(sh, 0.020);
      /* Role 7 never reaches the prop bucket as glass; here it marks sculpted sign faces (minimarket-logo-geo):
         blend naturally in daylight (0 daytime self-glow, shared rain/grime darkening) and backlight ONLY after dusk! */
      sh.fragmentShader = rep(sh.fragmentShader, 'diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.42, 0.52, 0.64), vec3(0.028, 0.048, 0.076), 0.45) * (1.0 - 0.08 * _wetM);', 'diffuseColor.rgb *= (0.86 + 0.14 * vnoise(vWPos.xz * 0.45 + vWPos.y * 0.35)) * (1.0 - 0.16 * _wetM); _rRough = mix(0.56, 0.24, _wetM * 0.55); _rMetal = 0.05; _rGlassSpec = 0.0;');
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (_role == 7) totalEmissiveRadiance += min(diffuseColor.rgb * mix(0.0, 0.85, smoothstep(0.06, 0.72, max(uNight, uStormDark * 0.90))), vec3(0.92));`);
    });

    const matSiteSurf = createSiteSurfaceMaterial(ctx, parcelAssets?.siteTrim || null);

    const mats = { conc: matConc, metal: matMetal, win: matWin, shopWin: matShopWin, prop: matProp, siteSurf: matSiteSurf };
    const brandCfg = { mat: bMat, cols: BRAND_COLS, rows: BRAND_ROWS };

    /* ========================================================================
       TIER A: PERMANENT MACRO OVERVIEW SILHOUETTES (840m super-cells, <80ms!)
       ======================================================================== */
    const MAST = [], mastOwners = [];
    const macroCells = new Map();
    const macroEnv = { ctx, areaR, centroid, inRing, MAST, parcelStore };
    const MACRO_CELL = 840;
    const _tmpMacroRec = { civicKind: 0 };
    let macroCount = 0;

    let _mt0 = performance.now();
    for (let i = 0; i < LIST.length; i++) {
      if ((i & 511) === 0 && performance.now() - _mt0 > 10) { await tick0(); _mt0 = performance.now(); }
      const B = LIST[i];
      const mount = mounts?.[B.r.id];
      if (mount && !ctx.siteBySource?.has(B.r.id) && canBindFrontage(B,mount)) {
        B.siteFrontage = mount;
        B.siteSource = B.r._ring;
      }
      const H = B.r.h;
      const prM = parcelStore ? parcelStore.readInto(B.r?.id, _tmpMacroRec) : null;
      const isCivicMacro = !!(prM && isInstitutionalCivic(prM.civicKind) && B.typ !== 'landmark');
      const isMacroCand = B.typ === 'stasiun' || B.typ === 'kanopi' || B.major || H >= 11 || isCivicMacro;
      if (!isMacroCand) continue;
      const gx = Math.floor(B.c[0] / MACRO_CELL), gz = Math.floor(B.c[1] / MACRO_CELL);
      const k = gx + ',' + gz;
      let cell = macroCells.get(k);
      if (!cell) {
        cell = { gx, gz, builder: new CellGeometryBuilder(PRE, null, ctx) };
        macroCells.set(k, cell);
      }
      emitBuildingMacro(B, cell.builder, macroEnv);
      while (mastOwners.length < MAST.length) mastOwners.push((ctx.BID.get(B.r.id) ?? -1) + 1);
      macroCount++;
    }

    // Mount the existing cemetery, school and residential site assemblies. The
    // real atlas has no source-backed input for generic RPTRA/PKL/parking sets.
    if (!ctx.CFG?.mobileLite) {
      const getMacroCellBuilder = (wx, wz) => {
        const gx = Math.floor(wx / MACRO_CELL), gz = Math.floor(wz / MACRO_CELL);
        const k = gx + ',' + gz;
        let cell = macroCells.get(k);
        if (!cell) {
          cell = { gx, gz, builder: new CellGeometryBuilder(PRE, null, ctx) };
          macroCells.set(k, cell);
        }
        return cell.builder;
      };
      ctx._openEnvStats = emitAtlasSiteEnvironments(ctx, LIST, getMacroCellBuilder);
    }

    const macroScope = ctx.resources?.createScope?.('placeMacro') || null;
    let macroMeshes = 0;
    for (const [k, cell] of macroCells) {
      const baked = cell.builder.bakeToGroup(mats, brandCfg, macroScope, {
        castShadow: true,
        receiveShadow: true,
        layer: 0,
        isMacro: true,
        cellName: `macro_${k}`,
      });
      const cx = (cell.gx + 0.5) * MACRO_CELL, cz = (cell.gz + 0.5) * MACRO_CELL;
      for (let ci = baked.group.children.length - 1; ci >= 0; ci--) {
        const m = baked.group.children[ci];
        baked.group.remove(m);
        m.userData = { minZ: 0, c: [cx, cz], cell: MACRO_CELL, unit: 'macro', cast: m.castShadow, bldgMod: LIST === ctx.MODB, castZ: 0, closeCast: false };
        scene.add(m);
        MODS.push(m);
        macroMeshes++;
      }
    }

    /* Aviation masts > 110m + red blinking beacons */
    if (MAST.length) {
      const M = new THREE.Matrix4();
      const mg2 = mergeGeometries([colorize(new THREE.CylinderGeometry(0.25, 0.45, 1, 6).translate(0, 0.5, 0).toNonIndexed(), () => [0.75, 0.76, 0.78])]);
      const mm = new THREE.InstancedMesh(mg2, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6 }), 'mast'), MAST.length);
      const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }), MAST.length);
      // The blinking beacon has its own unlit material, outside patch().
      bl.material.onBeforeCompile = sh => {
        installCraterShader(ctx, sh);
        installDamageShader(ctx, sh);
      };
      const owners = new THREE.InstancedBufferAttribute(new Float32Array(mastOwners), 1);
      owners.onUpload(function () { this.array = null; });
      mm.geometry.setAttribute('aDamageId', owners);
      bl.geometry.setAttribute('aDamageId', owners);
      MAST.forEach(([x, y, z, h], i) => {
        mm.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
        bl.setMatrixAt(i, M.makeTranslation(x, y + h + 0.3, z));
      });
      mm.castShadow = mm.receiveShadow = true; mm.computeBoundingSphere(); bl.computeBoundingSphere();
      scene.add(mm, bl);
      BEACON.m = bl;
    }

    /* ========================================================================
       TIER B: LAZY 210m LRU STREAMING 6-LAYER PLACE ENGINE (0ms far boot!)
       ======================================================================== */
    const detailEnv = { ctx, areaR, centroid, inRing, parcelStore, roadNear };
    const sitePageCache = new Map();
    const sitePageInFlight = new Map();
    const SITE_PAGE_CACHE_MAX = ctx.CFG?.mobileUltra ? 16 : (ctx.CFG?.mobileLite ? 32 : 64);
    const loadSitePageCached = useSites ? (key) => {
      if (sitePageCache.has(key)) {
        const hit = sitePageCache.get(key);
        sitePageCache.delete(key);
        sitePageCache.set(key, hit);
        return Promise.resolve(hit);
      }
      if (sitePageInFlight.has(key)) return sitePageInFlight.get(key);
      const suffix = isCanonical ? '-canonical' : '';
      const logical = 'compiled/front' + suffix + '_' + key + '.bin.gz';
      const versionTag = String(cohort.pages[key] || '');
      const p = fetchCachedArrayBuffer(assetManager.resolveUrl(logical), { versionTag, namespace: 'sitepage' })
        .then(async (res) => {
          const raw = await gunzipArrayBuffer(res.buf);
          const decoded = decodeSitePage(raw, cohort.pages[key]);
          if (sitePageCache.size >= SITE_PAGE_CACHE_MAX) {
            sitePageCache.delete(sitePageCache.keys().next().value);
          }
          sitePageCache.set(key, decoded);
          return decoded;
        })
        .finally(() => { sitePageInFlight.delete(key); });
      sitePageInFlight.set(key, p);
      return p;
    } : null;
    const parcelOut = ctx.PARCEL_ASSETS?.meta?.outputs;
    const worldRev = parcelOut?.['public/compiled/world-canonical.json.gz'] || parcelOut?.['public/compiled/world.json.gz'] || assetManager.manifest?.manifestHash || 'v1';
    const _qsFm = typeof location !== 'undefined' ? (location.search || '') : '';
    const _csModeKey = (/[?&]legacyProcedural=1/.test(_qsFm) ? 'legp1' : 'csp1')
      + '_' + (/[?&]legacyClutter=1/.test(_qsFm) ? 'legc1' : 'csc1')
      + (/[?&]zoning=1/.test(_qsFm) ? '_zon1' : '');
    const PLACE_EMITTER_REV = 'sandbox27_cleanslate_zero_roadside_clutter' + (hiWindows ? '_hiwin1' : '');
    const placeCellCache = !ctx.CFG?.mobileUltra
      ? createPlaceCellCache(`${worldRev}_${PLACE_EMITTER_REV}_${_csModeKey}_resgrammar1_keepout1_atlas-only1_${cohort?.key?.slice(0, 16) || 'base'}_${useSites ? Object.keys(cohort?.pages || {}).length : 0}${FACADE_GRAMMAR_PILOT ? '_facadegrammar1' : ''}`)
      : null;
    const streamer = new PlaceStreamer(ctx, {
      cellSize: 210,
      loadSitePage: loadSitePageCached,
      cellCache: placeCellCache,
      maxCells: ctx.CFG?.mobileUltra ? 4 : (ctx.CFG?.mobileLite ? 7 : T3(24, 42, 56)),
      pre: PRE,
      mats,
      brandCfg,
      emitBuildingDetail: (B, bld) => emitBuildingDetail(B, bld, detailEnv),
    });
    streamer.indexBuildings(LIST);
    try { hydrateCitywideBuildingPortals(ctx, LIST, parcelStore); } catch (e) { console.warn('[PORTALS] hydrate skipped:', e); }
    try { ctx.spatialAwareness?.hydrateFromWorld?.(ctx); } catch (e) { console.warn('[SPATIAL] post-portal hydrate skipped:', e); }
    ctx.resources?.createScope?.('place-stream')?.trackCleanup?.(() => {
      streamer.disposeAll();
      if (ctx.placeStreamer === streamer) ctx.placeStreamer = null;
      if (window.__placeStreamer === streamer) window.__placeStreamer = undefined;
    });
    ctx.placeStreamer = streamer;
    window.__placeStreamer = streamer;
    /* Expose tiny 1-tri placeholder meshes for lazy placeStreamer materials (`archSW`, `jktBrandSign`, `siteSurf`, `archC/M/W/P`) so Stage 0 compileAsync precompiles them in parallel -> ZERO 350ms mid-drag shader freezes when panning into retail cells! */
    ctx._placeStreamerPrecompileFactory = () => {
      const mkTri = (attrs) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 127, 0, 0, 127, 0, 0, 127, 0]), 3, true));
        for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, a);
        return g;
      };
      const archG = mkTri({
        color: new THREE.BufferAttribute(new Uint8Array(9).fill(255), 3, true),
        aOrigin: new THREE.BufferAttribute(new Int16Array(9), 3, false),
        aModFade: new THREE.BufferAttribute(new Uint8Array([0, 0, 0, 0, 0, 0]), 2, true),
        aMatRole: new THREE.BufferAttribute(new Uint8Array(3), 1, true),
      });
      const siteG = mkTri({
        uv: new THREE.BufferAttribute(new Float32Array(6), 2),
        color: new THREE.BufferAttribute(new Uint8Array(9).fill(255), 3, true),
        aTile: new THREE.BufferAttribute(new Float32Array(6), 2),
        aEdge: new THREE.BufferAttribute(new Float32Array(6), 2),
        aMatRole: new THREE.BufferAttribute(new Uint8Array(3), 1, true),
      });
      const brandG = mkTri({
        uv: new THREE.BufferAttribute(new Float32Array(6), 2),
        aBrandCell: new THREE.InstancedBufferAttribute(new Float32Array(2), 2),
      });
      const brandIm = new THREE.InstancedMesh(brandG, bMat, 1);
      brandIm.receiveShadow = true;
      const list = [
        new THREE.Mesh(archG, matConc),
        new THREE.Mesh(archG, matMetal),
        new THREE.Mesh(archG, matWin),
        new THREE.Mesh(archG, matShopWin),
        new THREE.Mesh(archG, matProp),
        new THREE.Mesh(siteG, matSiteSurf),
        brandIm,
      ];
      for (const m of list) m.receiveShadow = true;
      return { list, dispose: () => { archG.dispose(); siteG.dispose(); brandG.dispose(); } };
    };

    MODS.counts = {
      macroBuildings: macroCount,
      macroMeshes,
      streamIndexedBuildings: LIST.length,
      streamCellsTotal: streamer.cells.size,
      parcelStoreLoaded: !!parcelStore,
      buildMs: Math.round(performance.now() - t0),
    };
  }

/* pecah InstancedMesh statis se-kota menjadi per petak, supaya frustum culling bekerja. Mengembalikan daftar mesh pengganti */
function chunkInstanced(im, cell = 840, parent = scene) {
  const g = new Map(), m = new THREE.Matrix4(), p = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, m); p.setFromMatrixPosition(m);
    const k = ((Math.floor(p.x / cell) + 32768) * 65536) + (Math.floor(p.z / cell) + 32768);
    let arr = g.get(k); if (!arr) { arr = []; g.set(k, arr); }
    arr.push(i);
  }
  attachCpuDropOnUpload(im.geometry, false);
  const dropStatic = function dropInstAfterUpload() { this.array = null; };
  const out = [];
  for (const ids of g.values()) {
    const n = new THREE.InstancedMesh(wrapSharedGeometry(im.geometry), im.material, ids.length);
    for (let j = 0; j < ids.length; j++) {
      const i = ids[j];
      im.getMatrixAt(i, m); n.setMatrixAt(j, m);
      if (im.instanceColor) { im.getColorAt(i, c); n.setColorAt(j, c); }
    }
    n.castShadow = im.castShadow; n.receiveShadow = im.receiveShadow; n.renderOrder = im.renderOrder;
    n.layers.mask = im.layers.mask; n.customDepthMaterial = im.customDepthMaterial;
    n.matrixAutoUpdate = false; n.updateMatrix();
    n.computeBoundingSphere();
    if (n.instanceMatrix) { n.instanceMatrix.needsUpdate = true; n.instanceMatrix.onUpload(dropStatic); }
    if (n.instanceColor) { n.instanceColor.needsUpdate = true; n.instanceColor.onUpload(dropStatic); }
    parent.add(n);
    out.push(n);
  }
  if (im.parent) im.parent.remove(im);
  return out;
}
  Object.assign(ctx, { BEACON, MODS, buildModules, chunkInstanced });
}

// Replay and geometry validation need the same builder without creating a
// renderer, shader materials, brand atlas or parcel network requests.
export function initFacadeGeometry(ctx) {
  const { centroid, areaR, inRing } = ctx;
  /* Guard tambahan pada sanitizeGeometry agar atribut aInfo & aFloor bebas NaN tanpa mengubah src/core/math.js */
  if (typeof ctx.sanitizeGeometry === 'function' && !ctx.sanitizeGeometry._aInfoGuarded) {
    const _origSanitize = ctx.sanitizeGeometry;
    const _wrappedSanitize = (g, first = 0, end = Infinity) => {
      const out = _origSanitize(g, first, end);
      if (g && g.attributes) {
        const aInfo = g.attributes.aInfo;
        if (aInfo && aInfo.array) {
          let fixed = false;
          const arr = aInfo.array;
          for (let i = first * 4, stop = Math.min(end * 4, arr.length); i < stop; i++) { if (!Number.isFinite(arr[i])) { arr[i] = 0; fixed = true; } }
          if (fixed) aInfo.needsUpdate = true;
        }
        const aFloor = g.attributes.aFloor;
        if (aFloor && aFloor.array) {
          let fixed = false;
          const arr = aFloor.array;
          for (let i = first, stop = Math.min(end, arr.length); i < stop; i++) { if (!Number.isFinite(arr[i]) || arr[i] <= 0) { arr[i] = 3.5; fixed = true; } }
          if (fixed) aFloor.needsUpdate = true;
        }
      }
      return out;
    };
    _wrappedSanitize._aInfoGuarded = true;
    ctx.sanitizeGeometry = _wrappedSanitize;
  }

/* Zero-GC growable TypedArray geometry builder (replaces 7 boxed JS arrays -> cuts peak osmBuildings heap by >1.5 GB!) */
const _gbV1 = new THREE.Vector3(), _gbV2 = new THREE.Vector3(), _gbN = new THREE.Vector3();
const GB_ATTRIBUTES = [
  ['p','position',3], ['n','normal',3], ['uv','aUvW',2], ['t','aTan',3],
  ['i','aInfo',4], ['f','aFloor',1], ['m','aMeta',4],
];
class GB {
  // Each initialized world has its own GB class. A suspended replay still
  // owns its arrays; only the last completed replay may leave a spare.
  static acquireReplay() {
    const gb = GB.spare ?? new GB();
    GB.spare = null;
    gb._cnt = 0;
    gb.meta = [0, 0, -1, 0];
    gb._replay = true;
    return gb;
  }

  constructor(initCap = 1024) {
    // Always pack unit normals & tangents into normalized Int8Array (-75% normal/tangent VRAM & RAM on Desktop + Mobile!)
    const mPack = true;
    this._mPack = mPack;
    this._cap = initCap;
    this._cnt = 0;
    this.p = new Float32Array(initCap * 3);
    this.n = mPack ? new Int8Array(initCap * 3) : new Float32Array(initCap * 3);
    this.uv = new Float32Array(initCap * 2);
    this.t = mPack ? new Int8Array(initCap * 3) : new Float32Array(initCap * 3);
    this.i = new Float32Array(initCap * 4);
    this.f = new Float32Array(initCap);
    this.m = new Float32Array(initCap * 4);
    this.meta = [0, 0, -1, 0];
  }
  _grow(need) {
    const mul = this._mPack ? 1.5 : 2;
    let nc = Math.max(this._cap + 512, Math.ceil(this._cap * mul));
    while (nc < need) nc = Math.max(nc + 512, Math.ceil(nc * mul));
    const cpF = (old, stride) => { const a = new Float32Array(nc * stride); a.set(old); return a; };
    const cpI8 = (old, stride) => { const a = new Int8Array(nc * stride); a.set(old); return a; };
    this.p = cpF(this.p, 3);
    this.n = this._mPack ? cpI8(this.n, 3) : cpF(this.n, 3);
    this.uv = cpF(this.uv, 2);
    this.t = this._mPack ? cpI8(this.t, 3) : cpF(this.t, 3);
    this.i = cpF(this.i, 4);
    this.f = cpF(this.f, 1);
    this.m = cpF(this.m, 4);
    this._cap = nc;
  }
  v(x, y, z, n, u, w, t, info, fl) {
    const idx = this._cnt++;
    if (idx >= this._cap) this._grow(idx + 1);
    const k3 = idx * 3, k2 = idx * 2, k4 = idx * 4, m = this.meta;
    this.p[k3] = x; this.p[k3 + 1] = y; this.p[k3 + 2] = z;
    if (this._mPack) {
      const n0 = n[0], n1 = n[1], n2 = n[2], t0 = t[0], t1 = t[1], t2 = t[2];
      this.n[k3] = n0 >= 1 ? 127 : n0 <= -1 ? -127 : (n0 * 127 + (n0 >= 0 ? 0.5 : -0.5)) | 0;
      this.n[k3 + 1] = n1 >= 1 ? 127 : n1 <= -1 ? -127 : (n1 * 127 + (n1 >= 0 ? 0.5 : -0.5)) | 0;
      this.n[k3 + 2] = n2 >= 1 ? 127 : n2 <= -1 ? -127 : (n2 * 127 + (n2 >= 0 ? 0.5 : -0.5)) | 0;
      this.t[k3] = t0 >= 1 ? 127 : t0 <= -1 ? -127 : (t0 * 127 + (t0 >= 0 ? 0.5 : -0.5)) | 0;
      this.t[k3 + 1] = t1 >= 1 ? 127 : t1 <= -1 ? -127 : (t1 * 127 + (t1 >= 0 ? 0.5 : -0.5)) | 0;
      this.t[k3 + 2] = t2 >= 1 ? 127 : t2 <= -1 ? -127 : (t2 * 127 + (t2 >= 0 ? 0.5 : -0.5)) | 0;
    } else {
      this.n[k3] = n[0]; this.n[k3 + 1] = n[1]; this.n[k3 + 2] = n[2];
      this.t[k3] = t[0]; this.t[k3 + 1] = t[1]; this.t[k3 + 2] = t[2];
    }
    this.uv[k2] = u; this.uv[k2 + 1] = w;
    this.i[k4] = info[0]; this.i[k4 + 1] = info[1]; this.i[k4 + 2] = info[2]; this.i[k4 + 3] = info[3];
    this.f[idx] = fl;
    this.m[k4] = m[0]; this.m[k4 + 1] = m[1]; this.m[k4 + 2] = m[2]; this.m[k4 + 3] = m[3];
  }
  walls(ring, y0, y1, info, fl, partyMask = 0) {
    let per = (info[0] * 37) % 11;
    const nv = ring.length * 6;
    if (this._cnt + nv > this._cap) this._grow(this._cnt + nv);
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) continue;
      const tx = dx / l, tz = dz / l, n = [tz, 0, -tx], t = [tx, 0, tz];
      const ax = a[0], az = a[1], bx = b[0], bz = b[1], p1 = per + l;
      const eFl = (partyMask && k < 16 && ((partyMask >>> k) & 1)) ? (fl + 100.0) : fl;
      this.v(ax, y0, az, n, per, y0, t, info, eFl);
      this.v(ax, y1, az, n, per, y1, t, info, eFl);
      this.v(bx, y1, bz, n, p1, y1, t, info, eFl);
      this.v(ax, y0, az, n, per, y0, t, info, eFl);
      this.v(bx, y1, bz, n, p1, y1, t, info, eFl);
      this.v(bx, y0, bz, n, p1, y0, t, info, eFl);
      per = p1;
    }
  }
  /* dinding parapet miring mulus mengikuti profil jalan jembatan (anti kotak anak tangga!) */
  slopedWall(a, b, ya0, ya1, yb0, yb1, w, info, fl) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) return;
    const tx = dx / l, tz = dz / l, nx = tz, nz = -tx, hw = w * 0.5, t = [tx, 0, tz];
    const ax1 = a[0] + nx * hw, az1 = a[1] + nz * hw, bx1 = b[0] + nx * hw, bz1 = b[1] + nz * hw;
    const ax2 = a[0] - nx * hw, az2 = a[1] - nz * hw, bx2 = b[0] - nx * hw, bz2 = b[1] - nz * hw;
    const quad4 = (p0, p1, p2, p3, n) => { for (const q of [p0, p1, p2, p0, p2, p3]) this.v(q[0], q[1], q[2], n, q[3], q[4], t, info, fl); };
    quad4([ax1, ya0, az1, 0, ya0], [ax1, ya1, az1, 0, ya1], [bx1, yb1, bz1, l, yb1], [bx1, yb0, bz1, l, yb0], [nx, 0, nz]);
    quad4([bx2, yb0, bz2, 0, yb0], [bx2, yb1, bz2, 0, yb1], [ax2, ya1, az2, l, ya1], [ax2, ya0, az2, l, ya0], [-nx, 0, -nz]);
    quad4([ax1, ya1, az1, 0, 0], [ax2, ya1, az2, 0, w], [bx2, yb1, bz2, l, w], [bx1, yb1, bz1, l, 0], [0, 1, 0]);
  }
  cap(rings, y, info, fl) {
    this._flatCap(rings, y, info, fl, false);
  }
  capDown(rings, y, info, fl) {
    this._flatCap(rings, y, info, fl, true);
  }
  _flatCap(rings, y, info, fl, down) {
    const normal = [0, down ? -1 : 1, 0], tangent = [1, 0, 0];
    emitFlatCapTriangles(rings, down, (a, b, c) => {
      this.v(a[0], y, a[1], normal, a[0], a[1], tangent, info, fl);
      this.v(b[0], y, b[1], normal, b[0], b[1], tangent, info, fl);
      this.v(c[0], y, c[1], normal, c[0], c[1], tangent, info, fl);
    });
  }
  tri(P, info, fl) {
    _gbV1.subVectors(P[1], P[0]); _gbV2.subVectors(P[2], P[0]); _gbN.crossVectors(_gbV1, _gbV2);
    if (_gbN.lengthSq() < 1e-10) return;
    _gbN.normalize();
    let p0 = P[0], p1 = P[1], p2 = P[2];
    if (_gbN.y < 0) { p1 = P[2]; p2 = P[1]; _gbN.negate(); }
    const nArr = [_gbN.x, _gbN.y, _gbN.z], tU = [1, 0, 0];
    this.v(p0.x, p0.y, p0.z, nArr, p0.x, p0.z, tU, info, fl);
    this.v(p1.x, p1.y, p1.z, nArr, p1.x, p1.z, tU, info, fl);
    this.v(p2.x, p2.y, p2.z, nArr, p2.x, p2.z, tU, info, fl);
  }
  prism(rings, y0, y1, style, seed, fl, partyMask = 0) { const info = [seed, style, 0, y1]; rings.forEach((r, idx) => this.walls(r, y0, y1, info, fl, idx === 0 ? partyMask : 0)); this.cap(rings, y1, [seed, style, 1, y1], fl); }
  pyramid(ring, y, rh, seed, style, fl) { const [cx, cz] = centroid(ring), ap = new THREE.Vector3(cx, y + rh, cz), info = [seed, style, 2, y + rh];
    for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; this.tri([new THREE.Vector3(a[0], y, a[1]), new THREE.Vector3(b[0], y, b[1]), ap], info, fl); } }
  insetRoof(ring, y, rise, ov, seed, style, fl) { const off = (rg, d) => { const n = rg.length; return rg.map((p, i) => { const a = rg[(i - 1 + n) % n], b = rg[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(...m) || 1; m = [m[0] / ml, m[1] / ml];
      const k = d / Math.max(0.45, m[0] * n1[0] + m[1] * n1[1]); return [p[0] - m[0] * k, p[1] - m[1] * k]; }); };
    const A = Math.abs(areaR(ring)); let inner = null, d = Math.min(4.5, Math.sqrt(A) * 0.3);
    for (let t = 0; t < 5 && !inner; t++, d *= 0.72) { const q = off(ring, d); if (!q.every(p => inRing(p[0], p[1], ring))) continue; let okD = true;
      for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], c = q[i], e = q[(i + 1) % ring.length]; if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) { okD = false; break; } }
      if (okD && Math.abs(areaR(q)) > 0.6) inner = q; }
    if (!inner) return false; d /= 0.72;
    const outer = off(ring, -ov), yr = y + rise, ye = y - rise * ov / Math.max(0.5, d), info = [seed, style, 2, yr], V = (p, h) => new THREE.Vector3(p[0], h, p[1]);
    for (let k = 0; k < ring.length; k++) { const k2 = (k + 1) % ring.length, A0 = V(outer[k], ye), B0 = V(outer[k2], ye), A1 = V(inner[k], yr), B1 = V(inner[k2], yr);
      this.tri([A0, B0, B1], info, fl); this.tri([A0, B1, A1], info, fl); }
    this.cap([inner], yr, info, fl); return true; }
  build(dropNonPickCpu = true) {
    return this.buildSteps(Infinity, dropNonPickCpu).next().value;
  }
  // Exact-size arrays for cold storage. Each yield bounds copy/sanitize/bounds
  // work, but allocating a typed array and GB._grow are still indivisible.
  *buildSteps(batch = 8192, dropNonPickCpu = true) {
    if (batch !== Infinity && !(Number.isSafeInteger(batch) && batch > 0)) throw RangeError("Invalid build batch");
    const n = this._cnt, g = new THREE.BufferGeometry();
    for (const [key, name, stride] of GB_ATTRIBUTES) {
      const src = this[key];
      let arr = src;
      if (n !== this._cap || this._replay) {
        if (batch >= n) arr = src.slice(0, n * stride);
        else {
          arr = new src.constructor(n * stride);
          for (let i = 0; i < arr.length; i += batch * stride) {
            arr.set(src.subarray(i, Math.min(arr.length, i + batch * stride)), i);
            yield;
          }
        }
      }
      g.setAttribute(name, new THREE.BufferAttribute(arr, stride, this._mPack && (key === 'n' || key === 't')));
      if (!this._replay) this[key] = null;
    }
    if (n <= batch) {
      ctx.sanitizeGeometry(g);
      g.computeBoundingSphere();
    } else {
      // Match THREE.BufferGeometry.computeBoundingSphere exactly for GB's
      // non-morphed xyz array. Reuse the box when installing upload hooks.
      const box = g.boundingBox = new THREE.Box3(), v = new THREE.Vector3();
      const p = g.attributes.position.array;
      for (let i = 0; i < n; i += batch) {
        const end = Math.min(i + batch, n);
        ctx.sanitizeGeometry(g, i, end);
        for (let j = 3 * i; j < 3 * end; j += 3) box.expandByPoint(v.fromArray(p, j));
        yield;
      }
      const sphere = g.boundingSphere = new THREE.Sphere();
      box.getCenter(sphere.center);
      let r2 = 0;
      for (let i = 0; i < n; i += batch) {
        const end = 3 * Math.min(i + batch, n);
        for (let j = 3 * i; j < end; j += 3) r2 = Math.max(r2, sphere.center.distanceToSquared(v.fromArray(p, j)));
        yield;
      }
      sphere.radius = Math.sqrt(r2);
    }
    if (dropNonPickCpu) attachCpuDropOnUpload(g, false);
    if (this._replay && this._cap <= 262144) GB.spare = this;
    return g;
  }
}

  ctx.GB = GB;
  return GB;
}
