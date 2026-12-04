import * as THREE from 'three';

/**
 * Generates a tileable 3D value-noise texture (32^3 RGBA8, 4 independent octaves).
 * Replaces hundreds of expensive sin()-based _vn3() SFU evaluations per pixel inside
 * CloudOverlayPass with a single hardware-trilinear WebGL2 Data3DTexture lookup.
 */
function hash3Tile(ix, iy, iz, period, seed) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  const z = ((iz % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1597334677) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileNoise3(u, v, w, period, seed) {
  const px = u * period;
  const py = v * period;
  const pz = w * period;
  const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
  let fx = px - ix, fy = py - iy, fz = pz - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);

  const n000 = hash3Tile(ix, iy, iz, period, seed);
  const n100 = hash3Tile(ix + 1, iy, iz, period, seed);
  const n010 = hash3Tile(ix, iy + 1, iz, period, seed);
  const n110 = hash3Tile(ix + 1, iy + 1, iz, period, seed);
  const n001 = hash3Tile(ix, iy, iz + 1, period, seed);
  const n101 = hash3Tile(ix + 1, iy, iz + 1, period, seed);
  const n011 = hash3Tile(ix, iy + 1, iz + 1, period, seed);
  const n111 = hash3Tile(ix + 1, iy + 1, iz + 1, period, seed);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;
  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;
  return nxy0 + (nxy1 - nxy0) * fz;
}

export function createCloudNoise3D(size = 32) {
  const data = new Uint8Array(size * size * size * 4);
  let ptr = 0;
  for (let z = 0; z < size; z++) {
    const w = z / size;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // 4 seamless tileable 3D noise channels packed in RGBA:
        // R = smooth period-4 (8 texels/cell), G/B/A = 3 independent period-8 channels (4 texels/cell)
        const r = tileNoise3(u, v, w, 4, 11);
        const g = tileNoise3(u, v, w, 8, 29);
        const b = tileNoise3(u, v, w, 8, 47);
        const a = tileNoise3(u, v, w, 8, 71);
        data[ptr++] = Math.min(255, Math.max(0, Math.round(r * 255)));
        data[ptr++] = Math.min(255, Math.max(0, Math.round(g * 255)));
        data[ptr++] = Math.min(255, Math.max(0, Math.round(b * 255)));
        data[ptr++] = Math.min(255, Math.max(0, Math.round(a * 255)));
      }
    }
  }
  const tex = new THREE.Data3DTexture(data, size, size, size);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.wrapR = THREE.RepeatWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * GPU-bakes a seamless tileable 64^3 RGBA8 3D cloud noise texture into a WebGL3DRenderTarget
 * (<0.5ms GPU, 0ms CPU boot, 1 MB VRAM).
 *   R, G, B = 3 decorrelated C2-quintic periodic value-noise channels (period 8 -> 8 texels/cell)
 *   A       = pre-combined dual-octave fine billow (period 8 weight 0.44 + period 16 weight 0.11, normalized / 0.55)
 * Returns the WebGL3DRenderTarget (access .texture) or null if WebGL2 3D RT is unavailable.
 */
export function bakeCloudNoise3D(renderer, size = 64) {
  if (!renderer?.capabilities?.isWebGL2 || typeof THREE.WebGL3DRenderTarget !== 'function') return null;
  let rt3d = null;
  try {
    rt3d = new THREE.WebGL3DRenderTarget(size, size, size, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      wrapR: THREE.RepeatWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    rt3d.texture.wrapS = THREE.RepeatWrapping;
    rt3d.texture.wrapT = THREE.RepeatWrapping;
    rt3d.texture.wrapR = THREE.RepeatWrapping;
    rt3d.texture.minFilter = THREE.LinearFilter;
    rt3d.texture.magFilter = THREE.LinearFilter;
    rt3d.texture.generateMipmaps = false;

    const bakeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: { uZ: { value: 0.5 / size } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform float uZ;
        varying vec2 vUv;
        float _h3t(vec3 i, float per, float sd){
          vec3 q = mod(floor(i), per);
          vec3 p3 = fract((q + vec3(sd * 1.37, sd * 2.13, sd * 0.79)) * 0.1031);
          p3 += dot(p3, p3.zyx + 31.32);
          return fract((p3.x + p3.y) * p3.z);
        }
        float _vnTile(vec3 uvw, float per, float sd){
          vec3 x = uvw * per;
          vec3 i = floor(x), f = fract(x);
          f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
          return mix(
            mix(mix(_h3t(i, per, sd), _h3t(i + vec3(1.0, 0.0, 0.0), per, sd), f.x),
                mix(_h3t(i + vec3(0.0, 1.0, 0.0), per, sd), _h3t(i + vec3(1.0, 1.0, 0.0), per, sd), f.x), f.y),
            mix(mix(_h3t(i + vec3(0.0, 0.0, 1.0), per, sd), _h3t(i + vec3(1.0, 0.0, 1.0), per, sd), f.x),
                mix(_h3t(i + vec3(0.0, 1.0, 1.0), per, sd), _h3t(i + vec3(1.0, 1.0, 1.0), per, sd), f.x), f.y),
            f.z
          );
        }
        void main(){
          vec3 uvw = vec3(vUv, uZ);
          float r = _vnTile(uvw, 8.0, 11.0);
          float g = _vnTile(uvw, 8.0, 29.0);
          float b = _vnTile(uvw, 8.0, 47.0);
          float b1 = abs(2.0 * _vnTile(uvw, 8.0, 71.0) - 1.0);
          float b2 = abs(2.0 * _vnTile(uvw, 16.0, 97.0) - 1.0);
          float a = clamp((0.44 * b1 + 0.11 * b2) / 0.55, 0.0, 1.0);
          gl_FragColor = vec4(r, g, b, a);
        }`
    });

    const bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bakeGeo = new THREE.PlaneGeometry(2, 2);
    const bakeScene = new THREE.Scene();
    bakeScene.add(new THREE.Mesh(bakeGeo, bakeMat));

    const prevRT = renderer.getRenderTarget();
    const prevFace = renderer.getActiveCubeFace();
    const prevMip = renderer.getActiveMipmapLevel();
    const prevAC = renderer.autoClear;
    renderer.autoClear = false;
    for (let z = 0; z < size; z++) {
      bakeMat.uniforms.uZ.value = (z + 0.5) / size;
      renderer.setRenderTarget(rt3d, z);
      renderer.render(bakeScene, bakeCam);
    }
    renderer.setRenderTarget(prevRT, prevFace, prevMip);
    renderer.autoClear = prevAC;
    bakeGeo.dispose();
    bakeMat.dispose();
    return rt3d;
  } catch (err) {
    if (rt3d) rt3d.dispose();
    console.warn('bakeCloudNoise3D fallback to analytic _vn3:', err);
    return null;
  }
}
