import { CustomBlending, IndirectStorageBufferAttribute, Mesh, NodeMaterial, OneFactor, PlaneGeometry, Vector4 } from 'three/webgpu';
import { Fn, If, atomicAdd, atomicStore, cameraProjectionMatrix, cameraViewMatrix, instanceIndex,
  instancedArray, positionLocal, storage, uniform, varying, vec2, vec3, vec4, wgslFn } from 'three/tsl';
import { STEP } from '../disaster/meteor.js';
import { SPARK } from '../disaster/vfx-view.js';
import { setMoteView, streak } from './webgpu-motes.js';

// Native additive spark pass for a WebGPU target. Exposes `nodes` so the city
// render graph can fuse clear + advance into one frame-wide compute encoder.
const shade = wgslFn(`
fn sparkColor(q: vec2f, fade: vec2f) -> vec4f {
  let radial = max(0.0, 1.0 - dot(q, q));
  let a = radial * radial * fade.x * fade.y;
  return vec4f(vec3f(6.2, 1.6 * fade.x, 0.18) * a, 0.0);
}`);

export function createNativeSparks(renderer, capacity) {
  const births = instancedArray(capacity * 3, 'vec4').toReadOnly();
  const packed = instancedArray(capacity * 2, 'vec4');
  const visible = storage(packed.value, 'vec4', capacity * 2).toReadOnly();
  const geometry = new PlaneGeometry(2, 2);
  const args = new IndirectStorageBufferAttribute(new Uint32Array([6, 0, 0, 0, 0]), 1);
  geometry.setIndirect(args);
  const command = storage(args, 'uint', 5).toAtomic();
  const right = uniform(new Vector4()), up = uniform(new Vector4());
  const clear = Fn(() => { atomicStore(command.element(1), 0); })().compute(1);
  const advance = Fn(() => {
    const i = instanceIndex.mul(3);
    const v = births.element(i), origin = births.element(i.add(1)), fx = births.element(i.add(2));
    const elapsed = right.w.sub(origin.y).mul(STEP);
    const age = elapsed.add(fx.x);
    If(age.lessThan(fx.y).and(elapsed.greaterThanEqual(0)), () => {
      const s = streak(v, origin, right, up, STEP).toVar();
      const xz = origin.zw.add(v.xz.mul(elapsed));
      const j = atomicAdd(command.element(1), 1).toVar().mul(2);
      packed.element(j).assign(vec4(xz.x, s.x, xz.y, fx.z));
      packed.element(j.add(1)).assign(vec4(s.yzw, age.div(fx.y).oneMinus()));
    });
  })().compute(capacity);
  const batch = [clear, advance];
  const material = new NodeMaterial();
  material.transparent = true;
  material.depthWrite = false;
  material.blending = CustomBlending;
  material.blendSrc = material.blendDst = OneFactor;
  const j = instanceIndex.mul(2), p = visible.element(j), shape = visible.element(j.add(1));
  const side = vec2(shape.y, shape.x.negate());
  const offset = side.mul(positionLocal.x).add(shape.xy.mul(positionLocal.y.add(positionLocal.y.sub(1).mul(shape.z))));
  const eye = cameraViewMatrix.mul(vec4(p.xyz, 1)).xyz.add(vec3(offset, 0));
  material.vertexNode = cameraProjectionMatrix.mul(vec4(eye, 1));
  material.fragmentNode = shade(varying(positionLocal.xy), varying(vec2(shape.w, p.w)));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 60;

  const seeds = new Float64Array(capacity).fill(-1);
  const activeSlots = capacity <= 65535 ? new Uint16Array(capacity) : new Uint32Array(capacity);
  const seenStamp = new Uint32Array(capacity);
  let activeLen = 0, stamp = 1;
  const upload = { start: 0, count: 0 };
  let updates = 0;

  function write(p, tick, slot) {
    const a = births.value.array, j = slot * 12;
    a[j] = p.vx; a[j + 1] = p.vy; a[j + 2] = p.vz; a[j + 3] = p.radius;
    a[j + 4] = p.y; a[j + 5] = tick; a[j + 6] = p.x; a[j + 7] = p.z;
    a[j + 8] = p.age; a[j + 9] = p.life; a[j + 10] = p.intensity;
  }

  // O(active) slot tracker: empty steady frames do zero iterations while still
  // retiring slots immediately when reused for spray or cleared on reset.
  function sync(motes, tick) {
    const len = motes ? motes.length : 0;
    if (len === 0 && activeLen === 0) return 0;
    stamp = (stamp + 1) >>> 0;
    if (stamp === 0) {
      seenStamp.fill(0);
      stamp = 1;
    }
    let first = capacity, last = -1, count = 0;
    for (let i = 0; i < len; i++) {
      const p = motes[i];
      if (p.kind !== SPARK) continue;
      const slot = p.slot;
      if (slot < 0 || slot >= capacity) continue;
      count++;
      seenStamp[slot] = stamp;
      if (seeds[slot] === p.seed) continue;
      if (seeds[slot] < 0) activeSlots[activeLen++] = slot;
      seeds[slot] = p.seed;
      write(p, tick, slot);
      if (slot < first) first = slot;
      if (slot > last) last = slot;
    }
    for (let i = activeLen - 1; i >= 0; i--) {
      const slot = activeSlots[i];
      if (seenStamp[slot] === stamp) continue;
      seeds[slot] = -1;
      births.value.array[slot * 12 + 9] = 0;
      if (slot < first) first = slot;
      if (slot > last) last = slot;
      activeSlots[i] = activeSlots[--activeLen];
    }
    if (last >= first) {
      if (births.value.updateRanges.length) {
        first = Math.min(first, upload.start / 12);
        last = Math.max(last, (upload.start + upload.count) / 12 - 1);
      } else {
        births.value.updateRanges.push(upload);
      }
      upload.start = first * 12;
      upload.count = (last - first + 1) * 12;
      births.value.needsUpdate = true;
      updates++;
    }
    return count;
  }

  // Snapshot one burst. Subsequent frames need only the camera and fixed tick.
  function seed(sparks, tick) {
    if (sparks.length > capacity) throw new RangeError('Spark capacity exceeded');
    const a = births.value.array;
    a.fill(0);
    seeds.fill(-1);
    activeLen = 0;
    for (let i = 0; i < sparks.length; i++) {
      const p = sparks[i];
      if (p.kind !== SPARK) throw new TypeError('Indirect pass accepts additive sparks only');
      write(p, tick, i);
      seeds[i] = p.seed ?? i;
      activeSlots[activeLen++] = i;
    }
    births.value.clearUpdateRanges();
    births.value.needsUpdate = true;
  }

  function setView(tick, camera, ppm) {
    setMoteView(right, up, camera, tick, ppm);
  }

  function update(tick, camera, ppm) {
    setView(tick, camera, ppm);
    renderer.compute(batch);
  }

  function draw(tick, camera, ppm) {
    update(tick, camera, ppm);
    renderer.render(mesh, camera);
  }

  function dispose() {
    clear.dispose();
    advance.dispose();
    geometry.dispose();
    material.dispose();
  }

  return {
    seed,
    draw,
    mesh,
    sync,
    setView,
    update,
    nodes: batch,
    dispose,
    get updates() { return updates; },
  };
}
