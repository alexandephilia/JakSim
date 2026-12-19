import { Color, Matrix4, Vector3, Vector4 } from 'three/webgpu';
import { Fn, If, Loop, float, smoothstep, uniform, uniformArray, vec3, vec4, wgslFn } from 'three/tsl';

const MAX_CLOUDS = 8;

const ch12 = wgslFn(`
fn ch12(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}`);

const qn2 = wgslFn(`
fn qn2(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(ch12(i), ch12(i + vec2f(1.0, 0.0)), u.x),
    mix(ch12(i + vec2f(0.0, 1.0)), ch12(i + vec2f(1.0, 1.0)), u.x),
    u.y
  );
}`, [ch12]);

const ch31 = wgslFn(`
fn ch31(pIn: vec3f) -> f32 {
  var p = fract(pIn * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}`);

const qn3 = wgslFn(`
fn qn3(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(
      mix(ch31(i), ch31(i + vec3f(1.0, 0.0, 0.0)), u.x),
      mix(ch31(i + vec3f(0.0, 1.0, 0.0)), ch31(i + vec3f(1.0, 1.0, 0.0)), u.x),
      u.y
    ),
    mix(
      mix(ch31(i + vec3f(0.0, 0.0, 1.0)), ch31(i + vec3f(1.0, 0.0, 1.0)), u.x),
      mix(ch31(i + vec3f(0.0, 1.0, 1.0)), ch31(i + vec3f(1.0, 1.0, 1.0)), u.x),
      u.y
    ),
    u.z
  );
}`, [ch31]);

const fbm3Q = wgslFn(`
fn fbm3Q(p: vec3f) -> f32 {
  let a = qn3(p);
  let b = qn3(p * 2.03 + vec3f(13.7, 5.3, 9.1));
  let c = qn3(p * 4.11 + vec3f(3.1, 17.9, 6.7));
  return a * 0.56 + b * 0.30 + c * 0.14;
}`, [qn3]);

const cirrusSilkW = wgslFn(`
fn cirrusSilkW(rpM: vec2f, sOff: vec2f, tSh: f32, aa1: f32, aa2: f32) -> vec3f {
  let pM = vec2f(rpM.x * 0.0038, rpM.y * 0.0108) + sOff;
  let w1 = vec2f(
    (qn2(pM * 0.72 + vec2f(-tSh * 0.20, 2.7)) - 0.5) * 2.25,
    (qn2(pM * 0.72 + vec2f(4.3 - tSh * 0.16, 9.1)) - 0.5) * 2.25
  );
  var q = pM + vec2f(w1.x * 0.34, w1.y * 0.64);
  if (aa1 > 0.005) {
    let w2 = (qn2(q * 1.75 + vec2f(6.1 - tSh * 0.32, 8.3)) - 0.5) * 2.25 * aa1;
    q += vec2f(-w2 * 0.10, w2 * 0.26);
  }
  let s0 = clamp(0.5 + (qn2(vec2f(q.x * 0.85 - tSh * 0.26, q.y * 1.45)) - 0.5) * 1.125, 0.0, 1.0);
  let q1 = vec2f(q.x * 0.982 - q.y * 0.191, q.x * 0.191 + q.y * 0.982);
  var s1 = s0;
  if (aa1 > 0.005) {
    s1 = clamp(0.5 + (qn2(vec2f(q1.x * 1.85 - tSh * 0.44 + 5.3, q1.y * 3.15 + s0 * 0.92)) - 0.5) * 1.125, 0.0, 1.0);
  }
  let q2 = vec2f(q.x * 0.970 + q.y * 0.242, -q.x * 0.242 + q.y * 0.970);
  var s2 = s1;
  if (aa2 > 0.005) {
    s2 = clamp(0.5 + (qn2(vec2f(q2.x * 3.65 - tSh * 0.68 + 11.7, q2.y * 6.20 + s1 * 0.85)) - 0.5) * 1.125, 0.0, 1.0);
  }
  let w0 = 0.50;
  let w1w = 0.34 * aa1;
  let w2w = 0.16 * aa2;
  let silk = (s0 * w0 + s1 * w1w + s2 * w2w) / (w0 + w1w + w2w);
  return vec3f(silk, w1.x, w1.y);
}`, [qn2]);

const evalCirrusLayerW = wgslFn(`
fn evalCirrusLayerW(
  worldXZ: vec2f,
  adv: vec2f,
  lSeed: f32,
  wDir: vec2f,
  sun2D: vec2f,
  cellSz: vec2f,
  cirParams: vec4f,
  pxW: f32,
  actCut: f32,
  uTime: f32,
  densMul: f32
) -> vec3f {
  let lenMul = cirParams.y;
  let spdMul = cirParams.z;
  let curlAmt = cirParams.w;
  let wPerp = vec2f(-wDir.y, wDir.x);
  let flowW = worldXZ - adv;
  let pFlow = vec2f(dot(flowW, wDir), dot(flowW, wPerp));
  let baseCell = floor(pFlow / cellSz);
  var wSum = 0.0;
  var rAcc = 0.0;
  var cAcc = 0.0;
  let aa1 = 1.0 - smoothstep(10.0, 28.0, pxW);
  let aa2 = 1.0 - smoothstep(4.5, 14.0, pxW);

  for (var ix: i32 = -1; ix <= 1; ix = ix + 1) {
    for (var iz: i32 = -1; iz <= 1; iz = iz + 1) {
      let cid = baseCell + vec2f(f32(ix), f32(iz));
      let hPer = ch12(cid + vec2f(43.3 + lSeed, 29.1));
      let hPh = ch12(cid + vec2f(59.9, 17.7 + lSeed));
      let period = mix(48.0, 92.0, hPer);
      let rawT = uTime / period + hPh;
      let gen = floor(rawT);
      let u = fract(rawT);
      if (u < 0.01 || u > 0.98) { continue; }
      let gSeed = cid + vec2f(gen * 13.7 + lSeed * 3.1, gen * 7.3 - lSeed * 2.3);
      let h7 = ch12(gSeed + vec2f(73.1, 41.3));
      if (h7 < actCut) { continue; }

      let h1 = ch12(gSeed + vec2f(1.7, 3.1));
      let h2 = ch12(gSeed + vec2f(7.3, 11.9));
      let cPos = (cid + 0.5 + (vec2f(h1, h2) - 0.5) * 0.32) * cellSz;
      let dp = pFlow - cPos;
      if (abs(dp.x) > cellSz.x * 1.12 || abs(dp.y) > cellSz.y * 0.96) { continue; }

      let h3 = ch12(gSeed + vec2f(19.1, 5.7));
      let h4 = ch12(gSeed + vec2f(31.7, 13.3));
      let h5 = ch12(gSeed + vec2f(53.3, 27.1));
      let h6 = ch12(gSeed + vec2f(67.9, 11.3));
      let kind = ch12(gSeed + vec2f(91.7, 23.9));
      let ang = (h3 - 0.5) * 0.24;
      let caV = cos(ang);
      let saV = sin(ang);
      let rp = vec2f(dp.x * caV - dp.y * saV, dp.x * saV + dp.y * caV);

      var lenH = mix(440.0, 840.0, h6) * lenMul;
      var widH = mix(115.0, 205.0, h4);
      if (kind >= 0.36 && kind < 0.62) {
        lenH = mix(300.0, 580.0, h6) * lenMul;
        widH = mix(105.0, 185.0, h4);
      } else if (kind >= 0.62 && kind < 0.80) {
        lenH = mix(190.0, 360.0, h6) * lenMul;
        widH = mix(95.0, 165.0, h4);
      } else if (kind >= 0.80) {
        lenH = mix(500.0, 880.0, h6) * lenMul;
        widH = mix(210.0, 330.0, h4);
      }
      let grow = mix(0.60, 1.0, smoothstep(0.01, 0.24, u));
      lenH = min(lenH * grow, cellSz.x * 0.92);
      widH = min(widH, cellSz.y * select(0.28, 0.38, kind >= 0.80));
      let uX = rp.x / max(lenH, 1.0);
      if (abs(uX) > 1.06 || abs(rp.y) > widH * 2.45) { continue; }

      let curveSign = select(-1.0, 1.0, h5 < 0.5);
      var curveM = curveSign * curlAmt * widH * 0.28 * sin(uX * 1.45 + h2 * 6.28);
      if (kind < 0.36) {
        curveM = curveSign * curlAmt * widH * (0.64 * sin(uX * 2.10 + h2 * 6.28 + u * 0.45) + 0.32 * cos(uX * 1.05 - h1 * 4.2));
      } else if (kind < 0.62) {
        let tTail = clamp((uX + 0.52) / 1.52, 0.0, 1.0);
        curveM = curveSign * curlAmt * widH * (0.82 * tTail * tTail + 0.16 * sin(tTail * 3.4 + h2 * 6.28));
      } else if (kind < 0.80) {
        curveM = curveSign * curlAmt * widH * (0.36 * sin(uX * 2.5 + h2 * 6.28));
      }
      let rpC = vec2f(rp.x, rp.y - curveM);
      let lp = vec2f(uX, rpC.y / max(widH, 1.0));
      if (abs(lp.y) > 1.55) { continue; }

      let tSh = uTime * 0.045 * spdMul + u * 0.90;
      let sOff = vec2f(h1 * 17.3 + h5 * 5.1, h2 * 23.7);
      let sRes = cirrusSilkW(rpC, sOff, tSh, aa1, aa2);
      let f0 = sRes.x;
      let w1 = sRes.yz;
      let lpW = lp + vec2f(w1.x * 0.13, w1.y * 0.34);
      let ax = abs(lpW.x);
      let tipWidth = mix(1.0, 0.46, smoothstep(0.22, 0.96, abs(uX)));
      let ay = abs(lpW.y) / max(tipWidth, 0.28);
      if (ay >= 1.15 || ax >= 1.12) { continue; }

      let guardX = 1.0 - smoothstep(0.58, 1.05, abs(uX));
      let endTaper = exp(-ax * ax * select(1.70, 1.45, kind >= 0.80)) * (1.0 - smoothstep(0.14, 1.08, ax)) * guardX;
      let sideTaper = exp(-ay * ay * select(1.85, 1.55, kind >= 0.80)) * (1.0 - smoothstep(0.10, 1.12, ay));
      let env = endTaper * sideTaper;
      if (env < 0.003) { continue; }

      var shapeF = f0;
      var iceHead = 0.0;
      if (kind < 0.36) {
        let plume = smoothstep(0.18, 0.86, f0);
        let rib = mix(0.84, 0.72 + 0.28 * (0.5 + 0.5 * sin(lpW.y * (3.0 + 1.8 * h4) + f0 * 3.4 + lpW.x * 1.2)), aa1);
        shapeF = clamp(mix(f0, plume, 0.45) * rib, 0.0, 1.0);
        iceHead = smoothstep(0.54, 0.88, shapeF) * 0.48;
      } else if (kind < 0.62) {
        let dh = (lpW - vec2f(-0.42, 0.0)) * vec2f(2.0, 1.8);
        iceHead = exp(-dot(dh, dh)) * (0.55 + 0.45 * f0);
        shapeF = clamp(f0 * 0.92 + iceHead * 0.34, 0.0, 1.0);
      } else if (kind < 0.80) {
        let puff = exp(-dot(lpW * vec2f(1.45, 1.50), lpW * vec2f(1.45, 1.50)));
        shapeF = clamp(f0 * (0.76 + 0.42 * puff), 0.0, 1.0);
        iceHead = puff * f0 * 0.52;
      } else {
        let khAA = 1.0 - smoothstep(14.0, 38.0, pxW);
        let khWave = mix(0.84, 0.72 + 0.28 * sin(rpC.x * (0.016 + 0.008 * h3) + rpC.y * 0.008 - uTime * 0.26 * spdMul + f0 * 2.5), khAA);
        shapeF = clamp(f0 * khWave * 0.94, 0.0, 1.0);
      }

      let lifeIn = smoothstep(0.01, 0.20, u);
      let lifeOut = 1.0 - smoothstep(0.74, 0.98, u);
      let lifeK = lifeIn * lifeOut;
      let erodeCut = mix(0.24, 0.56, 1.0 - lifeK);
      let fil = pow(smoothstep(erodeCut, erodeCut + 0.48, shapeF), 1.12) * lifeK;
      let densVar = mix(0.45, 1.0, (h7 - actCut) / max(1.0 - actCut, 0.01)) * select(1.0, 0.56, kind >= 0.80) * densMul;
      let wP = env * fil * densVar;
      if (wP > 0.002) {
        let fSun = cirrusSilkW(rpC + sun2D * 32.0, sOff, tSh, aa1, 0.0).x;
        let rel = clamp(0.50 + (f0 - fSun) * 2.8, 0.0, 1.0);
        wSum = min(1.0, wSum + wP * 1.28);
        rAcc += rel * wP;
        cAcc = max(cAcc, (iceHead * 0.62 + shapeF * 0.46) * wP);
      }
    }
  }
  return vec3f(
    clamp(wSum, 0.0, 1.0),
    select(0.5, clamp(rAcc / max(wSum, 0.02), 0.0, 1.0), wSum > 0.004),
    clamp(cAcc / max(wSum, 0.04), 0.0, 1.0)
  );
}`, [ch12, cirrusSilkW]);

const cumulusDensity = wgslFn(`
fn cumulusDensity(pN: vec3f, seed: f32, stormW: f32, uTime: f32) -> f32 {
  // Multi-lobe tropical cumulus SDF in normalized coordinates (y in [0, 1], xz in [-1.2, 1.2]).
  let ph = seed * 1.73;
  let b0 = length((pN - vec3f(0.0, 0.24, 0.0)) / vec3f(0.95, 0.30, 0.72));
  let b1 = length((pN - vec3f(0.42 * cos(ph), 0.28, 0.30 * sin(ph))) / vec3f(0.58, 0.32, 0.52));
  let b2 = length((pN - vec3f(-0.44 * cos(ph * 0.8), 0.26, -0.26 * sin(ph * 1.1))) / vec3f(0.60, 0.30, 0.50));
  let tH = mix(0.46, 0.72, stormW);
  let b3 = length((pN - vec3f(0.18 * sin(ph), tH, -0.10 * cos(ph))) / vec3f(0.38, 0.36 + 0.16 * stormW, 0.34));
  let b4 = length((pN - vec3f(-0.22 * cos(ph), tH - 0.08, 0.18 * sin(ph))) / vec3f(0.34, 0.30, 0.32));
  let sdf = min(min(b0, b1), min(b2, min(b3, b4))) - 0.86;
  let baseFlat = smoothstep(0.02, 0.16, pN.y);
  let topFade = 1.0 - smoothstep(0.76 + 0.18 * stormW, 1.05 + 0.20 * stormW, pN.y);
  if (sdf > 0.35) { return 0.0; }
  let n = fbm3Q(pN * 3.1 + vec3f(seed * 7.1 + uTime * 0.012, -uTime * 0.008, seed * 4.3));
  let billow = smoothstep(0.24, 0.78, n);
  let d = (-sdf) * 2.15 - (1.0 - billow) * 0.58;
  return clamp(d * baseFlat * topFade * 1.85, 0.0, 1.0);
}`, [fbm3Q]);

const marchCumulusW = wgslFn(`
fn marchCumulusW(
  ro: vec3f,
  rd: vec3f,
  tScene: f32,
  cPos: vec4f,
  cMeta: vec4f,
  sunDir: vec3f,
  lColIn: vec3f,
  ambTIn: vec3f,
  ambBIn: vec3f,
  night: f32,
  uTime: f32
) -> vec4f {
  let alphaIn = cMeta.z;
  let R = cPos.w;
  if (alphaIn <= 0.005 || R < 8.0) { return vec4f(0.0); }
  let rainW = cMeta.x;
  let stormW = cMeta.y;
  let H = R * mix(0.60, 0.90, stormW);
  let boxMin = vec3f(cPos.x - R * 1.25, cPos.y - H * 0.05, cPos.z - R * 1.05);
  let boxMax = vec3f(cPos.x + R * 1.25, cPos.y + H * 1.22, cPos.z + R * 1.05);
  let invRd = 1.0 / (rd + vec3f(select(0.0, 1e-6, abs(rd.x) < 1e-6), select(0.0, 1e-6, abs(rd.y) < 1e-6), select(0.0, 1e-6, abs(rd.z) < 1e-6)));
  let t0v = (boxMin - ro) * invRd;
  let t1v = (boxMax - ro) * invRd;
  let tSmall = min(t0v, t1v);
  let tBig = max(t0v, t1v);
  let tEnter = max(max(tSmall.x, tSmall.y), max(tSmall.z, 0.0));
  let tExit = min(min(tBig.x, tBig.y), min(tBig.z, tScene));
  if (tExit <= tEnter + 1.0) { return vec4f(0.0); }

  let steps: i32 = 28;
  let dt = (tExit - tEnter) / f32(steps);
  let fwd = max(dot(rd, sunDir), 0.0);
  let silver = pow(fwd, 5.0) * 0.62 + pow(fwd, 2.0) * 0.18;
  let heavy = clamp(rainW * 0.58 + stormW * 0.80, 0.0, 1.0);
  let lLum = dot(lColIn, vec3f(0.299, 0.587, 0.114));
  let lCol = mix(lColIn, vec3f(lLum) * vec3f(0.76, 0.79, 0.84), heavy * (1.0 - night * 0.60));
  let ambT = mix(ambTIn, vec3f(dot(ambTIn, vec3f(0.299, 0.587, 0.114))) * vec3f(0.58, 0.62, 0.68), heavy * (1.0 - night * 0.60));
  let ambB = mix(ambBIn, vec3f(dot(ambBIn, vec3f(0.299, 0.587, 0.114))) * vec3f(0.28, 0.30, 0.36), heavy * (1.0 - night * 0.60));
  let seed = cMeta.w;
  var T = 1.0;
  var acc = vec3f(0.0);
  let invScale = vec3f(1.0 / R, 1.0 / max(H, 10.0), 1.0 / R);

  for (var s: i32 = 0; s < 28; s = s + 1) {
    if (T < 0.03) { break; }
    let t = tEnter + (f32(s) + 0.5) * dt;
    let wp = ro + rd * t;
    let pN = (wp - vec3f(cPos.x, cPos.y, cPos.z)) * invScale;
    let dens = cumulusDensity(pN, seed, stormW, uTime);
    if (dens > 0.006) {
      let s0 = cumulusDensity(pN + sunDir * 0.14, seed, stormW, uTime);
      let s1 = cumulusDensity(pN + sunDir * 0.38, seed, stormW, uTime);
      let ndl = clamp((dens - s0) * 3.8 + 0.52, 0.18, 1.0);
      let diff = pow(ndl, 1.25);
      let optSun = (s0 * 0.45 + s1 * 1.05) * mix(1.05, 1.95, heavy);
      let sh = exp(-optSun);
      let multiScat = (0.42 * exp(-optSun * 0.24) + 0.18 * exp(-optSun * 0.09)) * mix(1.0, 0.42, heavy);
      let h01 = clamp(pN.y, 0.0, 1.0);
      let ao = mix(mix(0.68, 0.32, heavy), 1.0, smoothstep(0.05, 0.72, h01));
      let amb = mix(ambB, ambT, h01) * ao;
      var col = lCol * (sh * (diff * 1.15 + silver * (1.0 - heavy * 0.50)) + multiScat) + amb;
      if (night > 0.04) {
        col += vec3f(0.42, 0.24, 0.11) * (1.0 - h01 * 0.72) * night * 0.32;
      }
      let softEdge = smoothstep(0.0, 18.0, tScene - t);
      let ext = (0.032 / max(R / 180.0, 0.45)) * (1.0 + 0.38 * heavy);
      let a = (1.0 - exp(-dens * dt * ext)) * softEdge * alphaIn;
      acc += T * a * col;
      T *= 1.0 - a;
    }
  }
  return vec4f(acc, clamp(1.0 - T, 0.0, 0.96));
}`, [cumulusDensity]);

const reconstructRayW = wgslFn(`
fn reconstructRayW(uv: vec2f, z: f32, invProj: mat4x4f, camWorld: mat4x4f) -> vec3f {
  // Three r180 WebGPU viewportUV has y=0 at top, y=1 at bottom; NDC z is [0, 1].
  let ndc = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, z, 1.0);
  var v = invProj * ndc;
  v /= max(abs(v.w), 1e-6) * select(-1.0, 1.0, v.w >= 0.0);
  return (camWorld * v).xyz;
}`);

const compositeCirrusW = wgslFn(`
fn compositeCirrusW(
  ro: vec3f,
  rd: vec3f,
  tScene: f32,
  isSky: f32,
  cumAlpha: f32,
  mapXf: vec4f,
  veil: vec4f,
  cirParams: vec4f,
  lightDir: vec4f,
  cloudCol: vec3f,
  skyZen: vec3f,
  tod: vec4f,
  atmoCtrl: vec4f,
  pxScale: f32
) -> vec4f {
  let veilK = veil.x;
  let clY = atmoCtrl.y;
  let isOrtho = atmoCtrl.x;
  if (isSky > 0.5 || veilK <= 0.01 || cumAlpha >= 0.95 || abs(rd.y) <= 0.02) {
    return vec4f(0.0);
  }
  var slabFrame = 1.0;
  if (rd.y < -0.02) {
    let tG = (0.0 - ro.y) / rd.y;
    let gXZ = (ro + rd * tG).xz;
    let dEG = min(gXZ - mapXf.xy, (mapXf.xy + mapXf.zw) - gXZ);
    let eNG = (qn2(gXZ * 0.0020 + vec2f(4.7, 9.1)) - 0.5) * 140.0;
    slabFrame = smoothstep(20.0, 290.0, min(dEG.x, dEG.y) + eNG);
  }
  if (slabFrame <= 0.004) { return vec4f(0.0); }

  let sunL = normalize(lightDir.xyz + vec3f(0.0, 1e-5, 0.0));
  let night = lightDir.w;
  let uTime = tod.w;
  let wDir0 = normalize(vec2f(-0.92, 0.39));
  let wDir1 = normalize(vec2f(-0.86, 0.51));
  let sProj0 = vec2f(dot(sunL.xz, wDir0), dot(sunL.xz, vec2f(-wDir0.y, wDir0.x)));
  let sProj1 = vec2f(dot(sunL.xz, wDir1), dot(sunL.xz, vec2f(-wDir1.y, wDir1.x)));
  let adv0 = veil.yz;
  let layers = veil.w;

  var a0 = 0.0; var r0 = 0.5; var k0 = 0.0;
  var a1 = 0.0; var r1 = 0.5; var k1 = 0.0;

  let tV0 = (clY + 96.0 - ro.y) / rd.y;
  if (tV0 > 0.0) {
    let ds0 = smoothstep(tV0 - 18.0, tV0 + 55.0, tScene);
    if (ds0 > 0.004) {
      let pv0 = ro + rd * tV0;
      let pxW0 = max(select(tV0 * pxScale, pxScale, isOrtho > 0.5) / max(abs(rd.y), 0.15), 0.5);
      let pf0 = select(exp(-max(tV0 - 4800.0, 0.0) / 14000.0), 1.0, isOrtho > 0.5);
      let res0 = evalCirrusLayerW(pv0.xz, adv0, 0.0, wDir0, sProj0, vec2f(1580.0, 920.0), cirParams, pxW0, 0.40, uTime, cirParams.x);
      let m0 = ds0 * pf0;
      a0 = res0.x * m0; r0 = res0.y; k0 = res0.z;
    }
  }
  if (layers > 1.5) {
    let tV1 = (clY + 154.0 - ro.y) / rd.y;
    if (tV1 > 0.0) {
      let ds1 = smoothstep(tV1 - 18.0, tV1 + 55.0, tScene);
      if (ds1 > 0.004) {
        let pv1 = ro + rd * tV1;
        let pxW1 = max(select(tV1 * pxScale, pxScale, isOrtho > 0.5) / max(abs(rd.y), 0.15), 0.5);
        let pf1 = select(exp(-max(tV1 - 4800.0, 0.0) / 14000.0), 1.0, isOrtho > 0.5);
        let p1 = vec4f(cirParams.x, cirParams.y * 1.12, cirParams.z * 1.22, cirParams.w * 0.92);
        let res1 = evalCirrusLayerW(pv1.xz, adv0 * 1.38 + vec2f(520.0, -340.0), 19.3, wDir1, sProj1, vec2f(2150.0, 1280.0), p1, pxW1, 0.44, uTime, cirParams.x * 0.68);
        let m1 = ds1 * pf1;
        a1 = res1.x * m1 * 0.66; r1 = res1.y; k1 = res1.z;
      }
    }
  }

  let wTot = clamp(a0 + a1 * (1.0 - a0 * 0.55), 0.0, 1.0);
  if (wTot <= 0.004) { return vec4f(0.0); }

  let relMix = (r0 * a0 + r1 * a1) / max(a0 + a1, 0.001);
  let coreMix = max(k0 * smoothstep(0.0, 0.04, a0), k1 * 0.85 * smoothstep(0.0, 0.04, a1));
  let amK = tod.x; let pmK = tod.y; let twK = tod.z;
  let cosSun = dot(rd, sunL);
  let fwd2 = pow(max(cosSun, 0.0), 2.0);
  let fwd4 = pow(max(cosSun, 0.0), 4.0);
  let lowSun = (1.0 - smoothstep(0.0, 0.46, sunL.y)) * smoothstep(-0.14, 0.02, sunL.y);
  let h22 = (cosSun - 0.927) / 0.075;
  let halo22 = exp(-h22 * h22) * atmoCtrl.z * mix(1.0, 0.42, night);
  let haloTint = mix(vec3f(1.12, 0.98, 0.88), vec3f(0.72, 0.86, 1.18), night);
  var goldCol = mix(vec3f(1.26, 1.02, 0.82), vec3f(1.52, 0.80, 0.44), clamp(pmK / max(amK + pmK, 1e-3), 0.0, 1.0));
  goldCol = mix(goldCol, vec3f(1.22, 0.58, 0.74), twK * 0.60);
  let iceShadow = mix(cloudCol * 1.05, skyZen * 1.45 + vec3f(0.54, 0.60, 0.72), 0.36);
  let iceCrest = mix(cloudCol * 1.56, vec3f(1.48, 1.52, 1.58), 0.44);
  let daySilk = mix(iceShadow, iceCrest, clamp(0.36 + 0.54 * relMix + 0.24 * coreMix, 0.0, 1.0));
  var veilCol = daySilk + mix(cloudCol, vec3f(1.0, 0.98, 0.94), 0.45) * (fwd4 * 0.50 + fwd2 * 0.14) * (1.0 - night) + haloTint * halo22 * (0.44 + 0.36 * coreMix);
  veilCol = mix(veilCol, goldCol * (0.90 + 0.42 * relMix + 0.20 * coreMix), lowSun * (0.58 + 0.24 * fwd2));
  if (night > 0.04) {
    let moonSilk = vec3f(0.34, 0.48, 0.80) * (0.44 + 0.64 * relMix) + vec3f(0.70, 0.84, 1.0) * (fwd4 * 0.44 + fwd2 * 0.14) + haloTint * halo22 * 0.56;
    veilCol = mix(veilCol, moonSilk, night * 0.92);
  }
  let midClearV = clamp((1.0 - amK) * (1.0 - pmK) * (1.0 - twK) * (1.0 - night), 0.0, 1.0);
  let veilA = clamp(wTot * slabFrame * veilK * mix(mix(0.46, 0.28, midClearV), 0.26, night), 0.0, 0.48);
  let vis = 1.0 - cumAlpha * 0.90;
  return vec4f(veilCol * veilA * vis, veilA * vis);
}`, [qn2, evalCirrusLayerW]);

const evalCloudShadowOne = wgslFn(`
fn evalCloudShadowOne(xz: vec2f, cPos: vec4f, cMeta: vec4f) -> f32 {
  let R = cPos.w;
  if (R < 8.0 || cMeta.z <= 0.01) { return 0.0; }
  let d = length(xz - cPos.xz) / R;
  let mask = 1.0 - smoothstep(0.28, 1.12, d);
  let w = clamp(0.32 + cMeta.x * 0.34 + cMeta.y * 0.20, 0.0, 0.72);
  return mask * w * cMeta.z;
}`);

export function createNativeClouds() {
  const invProjU = uniform(new Matrix4());
  const camWorldU = uniform(new Matrix4());
  const mapXfU = uniform(new Vector4(-4500, -4500, 9000, 9000));
  const clPosU = uniformArray(Array.from({ length: MAX_CLOUDS }, () => new Vector4(0, 0, 0, 0)));
  const clMetaU = uniformArray(Array.from({ length: MAX_CLOUDS }, () => new Vector4(0, 0, 0, 0)));
  const veilU = uniform(new Vector4(0, 0, 0, 2)); // (veilK * diurnal, advX, advY, layers)
  const cirParamsU = uniform(new Vector4(1, 1, 1, 0.85)); // (dens, len, spd, curl)
  const lightDirU = uniform(new Vector4(0.4, 0.8, 0.4, 0)); // (sx, sy, sz, night)
  const cloudColU = uniform(new Color(1, 0.99, 0.97));
  const shadeColU = uniform(new Color(0.56, 0.62, 0.72));
  const skyZenU = uniform(new Color(0.18, 0.45, 0.84));
  const clLColU = uniform(new Vector3(1.6, 1.5, 1.35));
  const clAmbTU = uniform(new Vector3(0.42, 0.58, 0.88));
  const clAmbBU = uniform(new Vector3(0.46, 0.50, 0.56));
  const todU = uniform(new Vector4(0, 0, 0, 0)); // (amK, pmK, twK, time)
  const atmoCtrlU = uniform(new Vector4(1, 240, 0.9, 0)); // (isOrtho, clY, halo, active)
  const pxScaleU = uniform(1.0);
  const tmpSun = new Vector3();
  const used = new Uint8Array(16);

  let active = false;
  let visibleClouds = 0;

  function sync(camera, ctx, viewH = 720) {
    const uCl = ctx.U?.uCl?.value;
    if (!Array.isArray(uCl) || uCl.length < 1) {
      active = false;
      visibleClouds = 0;
      atmoCtrlU.value.w = 0;
      return;
    }
    const showCum = ctx.cloudMesh ? Boolean(ctx.cloudMesh.visible) : true;
    const showVeil = ctx.cloudVeilMesh ? Boolean(ctx.cloudVeilMesh.visible) : Boolean(ctx.cloudVeilU);
    const cu = ctx.cloudU;
    const vu = ctx.cloudVeilU;
    const U = ctx.U;
    const celOn = (U.uCel?.value ?? 0) >= 0.35;
    if (celOn || (!showCum && !showVeil)) {
      active = false;
      visibleClouds = 0;
      atmoCtrlU.value.w = 0;
      return;
    }

    active = true;
    invProjU.value.copy(camera.projectionMatrixInverse);
    camWorldU.value.copy(camera.matrixWorld);
    if (U.uMapXf?.value) mapXfU.value.copy(U.uMapXf.value);

    const clY = U.uClY?.value ?? 240;
    const night = U.uNight?.value ?? 0;
    const time = U.uTime?.value ?? 0;
    const sunSrc = cu?.uSunTrue?.value ?? U.uSunDir?.value;
    if (sunSrc) tmpSun.copy(sunSrc).normalize();
    else tmpSun.set(0.4, 0.8, 0.4).normalize();
    lightDirU.value.set(tmpSun.x, tmpSun.y, tmpSun.z, night);

    if (cu?.uCloudCol?.value) cloudColU.value.copy(cu.uCloudCol.value);
    if (cu?.uShadeCol?.value) shadeColU.value.copy(cu.uShadeCol.value);
    if (U.uSkyZenCol?.value) skyZenU.value.copy(U.uSkyZenCol.value);
    // Match volCloudMat's pre-AgX HDR exposure scale (uClLCol / uClAmbT / uClAmbB).
    const clExp = 1.08 + (0.44 - 1.08) * night;
    if (cu?.uClLCol?.value) clLColU.value.copy(cu.uClLCol.value).multiplyScalar(clExp);
    else clLColU.value.set(cloudColU.value.r, cloudColU.value.g, cloudColU.value.b).multiplyScalar(1.75 * clExp);
    if (cu?.uClAmbT?.value) clAmbTU.value.copy(cu.uClAmbT.value).multiplyScalar(clExp);
    else clAmbTU.value.set(0.38, 0.54, 0.84).multiplyScalar(clExp);
    if (cu?.uClAmbB?.value) clAmbBU.value.copy(cu.uClAmbB.value).multiplyScalar(clExp);
    else clAmbBU.value.set(shadeColU.value.r, shadeColU.value.g, shadeColU.value.b).multiplyScalar(0.86 * clExp);

    const tod = cu?.uTodPhase?.value;
    todU.value.set(tod?.x ?? 0, tod?.y ?? 0, tod?.z ?? 0, time);

    const op = showCum ? (cu?.uOpacity?.value ?? 1.0) : 0;
    const metaArr = cu?.uClMeta?.value;
    const stArr = cu?.uClState?.value;
    const posArr = clPosU.array;
    const mArr = clMetaU.array;
    const camX = ctx.CAM?.cur?.x ?? camera.position.x;
    const camZ = ctx.CAM?.cur?.z ?? camera.position.z;

    // Pick up to 8 closest active clouds without allocating.
    let out = 0;
    const n = Math.min(uCl.length, used.length);
    used.fill(0);
    for (let k = 0; k < MAX_CLOUDS; k++) {
      let best = -1, bestD2 = Infinity;
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        const c = uCl[i];
        const alpha = stArr ? (stArr[i]?.z ?? 0) : (c.w > 0 ? 1 : 0);
        if (!c || c.z < 8 || alpha * op <= 0.005) continue;
        const dx = c.x - camX, dz = c.y - camZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = i; }
      }
      if (best < 0) {
        posArr[k].set(0, 0, 0, 0);
        mArr[k].set(0, 0, 0, 0);
        continue;
      }
      used[best] = 1;
      const c = uCl[best];
      const meta = metaArr?.[best];
      const st = stArr?.[best];
      const baseY = meta?.x ?? clY;
      const seed = meta?.y ?? (best * 2.37 + 1.1);
      const rainW = st?.x ?? 0;
      const stormW = st?.y ?? 0;
      const alpha = (st ? st.z : (c.w > 0 ? 1 : 0)) * op;
      posArr[k].set(c.x, baseY, c.y, c.z);
      mArr[k].set(rainW, stormW, alpha, seed);
      out++;
    }
    visibleClouds = out;

    const veilK = showVeil ? ((vu?.uVeilK?.value ?? 0) * (vu?.uVeilDiurnal?.value ?? 1)) : 0;
    const adv = vu?.uVeilAdv?.value;
    const layers = ctx.CFG?.cirrusLayers ?? 2;
    veilU.value.set(veilK, adv?.x ?? 0, adv?.y ?? 0, layers);

    const cp1 = vu?.uCirP1?.value;
    const cp2 = vu?.uCirP2?.value;
    cirParamsU.value.set(cp1?.y ?? 1.0, cp1?.z ?? 1.0, cp1?.w ?? 1.0, cp2?.y ?? 0.85);
    const hPx = Math.max(1, viewH);
    if (camera.isOrthographicCamera) {
      pxScaleU.value = Math.abs(camera.top - camera.bottom) / (Math.max(1e-4, camera.zoom) * hPx);
    } else {
      pxScaleU.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (Math.max(1e-4, camera.zoom) * hPx);
    }
    atmoCtrlU.value.set(camera.isOrthographicCamera ? 1 : 0, clY, cp2?.z ?? 0.9, (out > 0 || veilK > 0.01) ? 1 : 0);
  }

  function compose(hdrColorNode, depthNode, uvNode) {
    return Fn(() => {
      const col = vec4(hdrColorNode).toVar();
      If(atmoCtrlU.w.greaterThan(0.5), () => {
        const d = float(depthNode).toVar();
        const isSky = d.greaterThanEqual(0.99995).select(float(1), float(0));
        const pNear = reconstructRayW(uvNode, float(0), invProjU, camWorldU);
        const pMid = reconstructRayW(uvNode, float(0.5), invProjU, camWorldU);
        const rd = pMid.sub(pNear).normalize().toVar();
        const ro = atmoCtrlU.x.greaterThan(0.5).select(pNear, vec3(camWorldU.mul(vec4(0, 0, 0, 1)).xyz)).toVar();
        const pHit = reconstructRayW(uvNode, d, invProjU, camWorldU);
        const tScene = isSky.greaterThan(0.5).select(float(1e6), pHit.sub(ro).length()).toVar();

        const cumAcc = vec3(0, 0, 0).toVar();
        const cumT = float(1).toVar();
        const sunDir = lightDirU.xyz.normalize();
        const night = lightDirU.w;
        const uTime = todU.w;
        Loop(MAX_CLOUDS, ({ i }) => {
          If(cumT.greaterThan(0.03), () => {
            const c = marchCumulusW(ro, rd, tScene, clPosU.element(i), clMetaU.element(i), sunDir, clLColU, clAmbTU, clAmbBU, night, uTime);
            cumAcc.addAssign(c.rgb.mul(cumT));
            cumT.mulAssign(float(1).sub(c.a));
          });
        });
        const cumAlpha = float(1).sub(cumT);
        col.rgb.assign(col.rgb.mul(cumT).add(cumAcc));

        const cir = compositeCirrusW(ro, rd, tScene, isSky, cumAlpha, mapXfU, veilU, cirParamsU, lightDirU, cloudColU, skyZenU, todU, atmoCtrlU, pxScaleU);
        col.rgb.assign(col.rgb.mul(float(1).sub(cir.a)).add(cir.rgb));
      });
      return col;
    })();
  }

  function createShadowTransmittance(worldPosNode) {
    return Fn(() => {
      const trans = float(1).toVar();
      If(atmoCtrlU.w.greaterThan(0.5).and(lightDirU.w.lessThan(0.85)), () => {
        const sunY = lightDirU.y.max(0.22);
        const k = atmoCtrlU.y.sub(worldPosNode.y).max(0).div(sunY);
        const projXZ = worldPosNode.xz.add(lightDirU.xz.mul(k));
        const occ = float(0).toVar();
        Loop(MAX_CLOUDS, ({ i }) => {
          occ.assign(occ.max(evalCloudShadowOne(projXZ, clPosU.element(i), clMetaU.element(i))));
        });
        const belowDeck = float(1).sub(smoothstep(atmoCtrlU.y.sub(6), atmoCtrlU.y.add(24), worldPosNode.y));
        trans.assign(float(1).sub(occ.mul(belowDeck).mul(float(1).sub(lightDirU.w.mul(0.85)))));
      });
      return trans;
    })();
  }

  return {
    sync,
    compose,
    createShadowTransmittance,
    get active() { return active; },
    get visibleClouds() { return visibleClouds; },
  };
}
