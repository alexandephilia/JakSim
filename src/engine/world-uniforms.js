// Three r180 caches scalar uniforms, but uploads pure vec4 arrays on every material
// change. A linked program owns the values, not the material or the frame.
const worldArrays = new Set([
  'uDeckCut', 'uQkRift', 'uCraterCuts', 'uCraterShape', 'uScorch', 'uScorchMeta',
  'uScars', 'uRiftLight', 'uVoidDome', 'uVoidParam', 'uVoidWave', 'uVoidPhase', 'uHeave',
  'uDamageBlast', 'uDamageFront', 'uBlastDir', 'uTrail', 'uCableCuts', 'uRainCell', 'uMush',
]);
const seen = new WeakSet();

function cacheArray(uniform) {
  const upload = uniform.setValue;
  const last = new Float32Array(uniform.size * 4);
  let valid = false, flat;
  uniform.setValue = function (gl, value, textures) {
    let data = value;
    if (value?.[0]?.isVector4 && value.length === this.size) {
      flat ??= new Float32Array(last.length);
      for (let i = 0; i < value.length; i++) value[i].toArray(flat, i * 4);
      data = flat;
    }
    if (!(data instanceof Float32Array) || data.length !== last.length) {
      valid = false;
      return upload.call(this, gl, value, textures);
    }
    if (valid) {
      let i = 0;
      while (i < data.length && Object.is(last[i], data[i])) i++;
      if (i === data.length) return;
    }
    upload.call(this, gl, data, textures);
    last.set(data);
    valid = true;
  };
}

export function installWorldUniformCache(renderer) {
  // Shadow/depth passes bypass Material.onBeforeRender. Observe the completed
  // draw instead, when Three has selected the actual linked program.
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const result = draw.call(this, camera, scene, geometry, material, object, group);
    cacheWorldUniforms.call(material, this);
    return result;
  };
}

export function cacheWorldUniforms(renderer) {
  // Use only completed draws: getUniforms() here would force shader compilation.
  const list = renderer.properties?.get(this)?.uniformsList;
  if (!Array.isArray(list) || seen.has(list)) return;
  seen.add(list);
  for (const u of list) {
    if (u.type !== 0x8b52 || !(u.size > 1) || !worldArrays.has(u.id) || seen.has(u)) continue;
    seen.add(u);
    cacheArray(u);
  }
}
