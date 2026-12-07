import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { downsampleBakeEntry } from '../src/core/compiled-loader.js';
import { attachCpuDropOnUpload, quantizeMobileGeometry } from '../src/world/tile-stream-manager.js';

test('downsampleBakeEntry box-averages R8 & RGBA8 textures and cuts memory by stride^2', () => {
  const r8 = {
    w: 4,
    h: 4,
    data: new Uint8Array([
      10, 20, 100, 100,
      30, 40, 200, 200,
      0, 0, 255, 255,
      0, 0, 255, 255,
    ]),
  };
  const dR8 = downsampleBakeEntry(r8, 2, 'r8');
  assert.equal(dR8.w, 2);
  assert.equal(dR8.h, 2);
  assert.equal(dR8.data.byteLength, 4);
  assert.deepEqual([...dR8.data], [25, 150, 0, 255]);

  const rgba = { w: 4, h: 4, data: new Uint8Array(4 * 4 * 4) };
  for (let i = 0; i < rgba.data.length; i += 4) {
    rgba.data[i] = 80;
    rgba.data[i + 1] = 160;
    rgba.data[i + 2] = 240;
    rgba.data[i + 3] = 255;
  }
  const dRgba = downsampleBakeEntry(rgba, 2, 'rgba8');
  assert.equal(dRgba.w, 2);
  assert.equal(dRgba.h, 2);
  assert.equal(dRgba.data.byteLength, 16);
  assert.deepEqual([...dRgba.data.slice(0, 4)], [80, 160, 240, 255]);

  // stride=1 must be a zero-copy passthrough
  assert.equal(downsampleBakeEntry(r8, 1, 'r8'), r8);
});

test('downsampleBakeEntry preserves monotonic max(R,G,A) / min(B) on RGBA16F height maps', () => {
  const f16 = (v) => THREE.DataUtils.toHalfFloat(v);
  const src = new Uint16Array(4 * 4 * 4);
  // Fill 4x4 with baseline: R=5m, G=2m, B=1.0 (unblocked), A=0.1
  for (let i = 0; i < 16; i++) {
    src[i * 4 + 0] = f16(5.0);
    src[i * 4 + 1] = f16(2.0);
    src[i * 4 + 2] = f16(1.0);
    src[i * 4 + 3] = f16(0.1);
  }
  // Place one tall spire (R=132m), one road bump (G=6.5m), one blocked cell (B=0.0), one peak (A=0.9) in top-left 2x2
  src[0] = f16(132.0);
  src[4 + 1] = f16(6.5);
  src[16 + 2] = f16(0.0);
  src[20 + 3] = f16(0.9);
  // Inject a negative half-float in bottom-right block to verify non-negative clamp
  src[15 * 4 + 0] = f16(-4.0);

  const out = downsampleBakeEntry({ w: 4, h: 4, data: src }, 2, 'rgba16f');
  assert.equal(out.w, 2);
  assert.equal(out.h, 2);
  assert.equal(out.data[0], f16(132.0));
  assert.equal(out.data[1], f16(6.5));
  assert.equal(out.data[2], f16(0.0));
  assert.equal(out.data[3], f16(0.9));
  assert.equal(out.data[3 * 4 + 0], f16(5.0)); // max(5, 5, 5, clamped(0)) = 5
});

test('quantizeMobileGeometry compacts normals & LDR colors by 75%, preserves HDR colors, and drops dead aMeta', () => {
  const g = new THREE.BoxGeometry(2, 3, 4).toNonIndexed();
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const meta = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    col[i * 3] = 0.25; col[i * 3 + 1] = 0.5; col[i * 3 + 2] = 1.0;
    meta[i * 4] = 42;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));

  const beforeBytes = g.attributes.normal.array.byteLength + g.attributes.color.array.byteLength + g.attributes.aMeta.array.byteLength;
  quantizeMobileGeometry(g, { dropMeta: true });

  assert.ok(g.attributes.normal.array instanceof Int8Array);
  assert.equal(g.attributes.normal.normalized, true);
  assert.ok(g.attributes.color.array instanceof Uint8Array);
  assert.equal(g.attributes.color.normalized, true);
  assert.equal(g.attributes.aMeta, undefined);
  assert.ok(Math.abs(g.attributes.color.array[0] / 255 - 0.25) < 0.01);
  assert.equal(g.attributes.color.array[2], 255);
  const afterBytes = g.attributes.normal.array.byteLength + g.attributes.color.array.byteLength;
  assert.ok(afterBytes < beforeBytes * 0.2, `expected >80% reduction, got ${afterBytes} vs ${beforeBytes}`);

  // HDR vertex color (> 1.01) must remain Float32Array untouched
  const gHdr = new THREE.BufferGeometry();
  gHdr.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  gHdr.setAttribute('color', new THREE.BufferAttribute(new Float32Array([2.5, 1.0, 0.2, 1, 1, 1, 0, 0, 0]), 3));
  quantizeMobileGeometry(gHdr, { dropMeta: false });
  assert.ok(gHdr.attributes.color.array instanceof Float32Array);
});

test('attachCpuDropOnUpload binds onUpload drops and respects keepForPicking', () => {
  const g = new THREE.BoxGeometry(1, 1, 1);
  attachCpuDropOnUpload(g, false);
  assert.equal(g.attributes.position._cpuDropBound, true);
  assert.equal(g.attributes.normal._cpuDropBound, true);
  g.attributes.position.onUploadCallback();
  assert.equal(g.attributes.position.array, null);

  const gPick = new THREE.BoxGeometry(1, 1, 1);
  attachCpuDropOnUpload(gPick, true);
  assert.equal(gPick.attributes.position._cpuDropBound, undefined);
  assert.equal(gPick.attributes.normal._cpuDropBound, true);
});
