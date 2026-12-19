import { CanvasTexture, FramebufferTexture, LinearSRGBColorSpace, NodeMaterial, QuadMesh, Vector4, WebGPURenderer } from 'three/webgpu';
import { Fn, instanceIndex, instancedArray, screenCoordinate, storage, uint, uniform, wgslFn } from 'three/tsl';
import { STEP } from '../disaster/meteor.js';

// Closed form of the fixed-step kick-then-drift integrator in effects.js.
// The initial snapshot can be mid-flight when the async backend comes online.
export const streak = wgslFn(`
fn streak(v: vec4f, origin: vec4f, right: vec4f, up: vec4f, dt: f32) -> vec4f {
  let age = (right.w - origin.y) * dt;
  let vy = v.y - 9.81 * age;
  let y = origin.x + age * (v.y - 4.905 * (age + dt));
  let velocity = vec3f(v.x, vy, v.z);
  let eye = vec2f(dot(right.xyz, velocity), dot(up.xyz, velocity));
  let speed = length(eye);
  var axis = vec2f(0.0, 1.0);
  if (speed > 0.001) { axis = eye / speed; }
  let width = max(v.w, 0.57 / max(0.1, up.w));
  return vec4f(y, axis * width, speed * 0.031 / width);
}`);

// WebGL2 cannot bind a GPUBuffer. Carry four f32 values across the canvas
// boundary as pairs of opaque RG bytes (no premultiplication or tone mapping).
const encode = wgslFn(`
fn encodeStreak(s: vec4f, x: u32) -> vec4f {
  let bits = bitcast<u32>(s[(x >> 1u) & 3u]) >> ((x & 1u) * 16u);
  return vec4f(f32(bits & 255u), f32((bits >> 8u) & 255u), 0.0, 255.0) / 255.0;
}`);

export async function createComputeRenderer(device, width, height, depth = false) {
  const canvas = document.createElement('canvas');
  const renderer = new WebGPURenderer({ canvas, device, alpha: false, depth });
  if (!depth) renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.onDeviceLost = () => {}; // The device owner handles loss and recovery.
  renderer.setSize(width, height, false);
  await renderer.init();
  if (!renderer.backend.isWebGPUBackend) {
    renderer.dispose();
    throw new Error('Three selected a non-compute backend');
  }
  // r180 starts its own animation driver in init(), even without a callback.
  renderer._animation.stop();
  return renderer;
}

export function setMoteView(right, up, camera, tick, ppm) {
  const m = camera.matrixWorldInverse.elements;
  right.value.set(m[0], m[4], m[8], tick);
  up.value.set(m[1], m[5], m[9], ppm);
}

export async function createMotePass(device, gl, capacity) {
  const width = 256, height = Math.ceil(capacity / 32);
  const renderer = await createComputeRenderer(device, width, height);
  const source = new CanvasTexture(renderer.domElement);
  const atlas = new FramebufferTexture(width, height);
  atlas.flipY = false;
  const input = instancedArray(capacity * 2, 'vec4').toReadOnly();
  const output = instancedArray(capacity, 'vec4');
  const result = storage(output.value, 'vec4', capacity).toReadOnly();
  const right = uniform(new Vector4()), up = uniform(new Vector4());
  const compute = Fn(() => {
    const i = instanceIndex.mul(2);
    output.element(instanceIndex).assign(streak(input.element(i), input.element(i.add(1)), right, up, STEP));
  })().compute(capacity);
  const material = new NodeMaterial();
  material.depthTest = material.depthWrite = false;
  const x = uint(screenCoordinate.x);
  const index = uint(screenCoordinate.y).mul(32).add(x.div(8));
  material.fragmentNode = encode(result.element(index), x);
  const quad = new QuadMesh(material);
  const seeds = new Float64Array(capacity).fill(-1);
  const range = { start: 0, count: 0 };

  function submit() {
    renderer.compute(compute);
    quad.render(renderer);
    gl.copyTextureToTexture(source, atlas);
  }

  function draw(motes, tick, camera, ppm) {
    const a = input.value.array;
    let lo = capacity, hi = -1;
    for (let i = 0; i < motes.length; i++) {
      const p = motes[i], slot = p.slot;
      if (seeds[slot] === p.seed) continue;
      seeds[slot] = p.seed;
      const j = slot * 8;
      a[j] = p.vx; a[j + 1] = p.vy; a[j + 2] = p.vz; a[j + 3] = p.radius;
      a[j + 4] = p.y; a[j + 5] = tick;
      lo = Math.min(lo, slot); hi = Math.max(hi, slot);
    }
    if (hi >= lo) {
      range.start = lo * 8; range.count = (hi - lo + 1) * 8;
      input.value.updateRanges.push(range);
      input.value.needsUpdate = true;
    }
    setMoteView(right, up, camera, tick, ppm);
    submit();
    return atlas;
  }

  function dispose() {
    compute.dispose();
    material.dispose();
    source.dispose();
    atlas.dispose();
    renderer.dispose();
    renderer.domElement.getContext('webgpu')?.unconfigure();
  }

  try {
    gl.initTexture(atlas);
    device.pushErrorScope('validation');
    submit();
    const error = await device.popErrorScope();
    if (error) throw new Error(error.message);
    return { draw, dispose, reset: () => seeds.fill(-1), bytes: width * height * 4 };
  } catch (error) {
    dispose();
    throw error;
  }
}
