import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createGiantMeshSplitter, landmarkDrawGroups } from '../src/world/spatial-split.js';
import { createLandmarkBatches } from '../src/world/landmarks/landmark-batches.js';

const read = (p) => fs.readFileSync(p, 'utf8');

function mkSoup(centers, vertsPerPart = 3) {
  const arr = new Float32Array(centers.length * vertsPerPart * 3);
  for (let i = 0; i < centers.length; i++) {
    const [x, z] = centers[i];
    for (let v = 0; v < vertsPerPart; v += 3) {
      const o = (i * vertsPerPart + v) * 3;
      arr[o] = x; arr[o + 1] = 0; arr[o + 2] = z;
      arr[o + 3] = x + 1; arr[o + 4] = 0; arr[o + 5] = z;
      arr[o + 6] = x; arr[o + 7] = 1; arr[o + 8] = z + 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

test('1. landmarkDrawGroups recursively quadtree-splits super-dense 1024m bins into <= 260m cullable cells', () => {
  // 8 primitives distributed across a 1024x1024 bin, each 16,500 verts (total 132,000 verts):
  // Depth 0 splits into 4 quadrants; quadrant SW has 4 dense primitives (66,000 verts, span 260m >= 220m)
  // so depth 1 splits SW again into tight sub-cells while preserving every primitive exact once!
  const makePart = (x, z, nVerts = 16500) => {
    const g = mkSoup([[x, z]], nVerts);
    g.computeBoundingBox();
    return g;
  };
  const parts = [
    makePart(40, 40), makePart(300, 40), makePart(40, 300), makePart(300, 300), // SW quadrant (66k verts, 260m span)
    makePart(900, 40), makePart(920, 60),                                       // SE quadrant (33k verts)
    makePart(40, 900),                                                           // NW quadrant (16.5k verts)
    makePart(900, 900),                                                          // NE quadrant (16.5k verts)
  ];
  const groups = [...landmarkDrawGroups(new Map([['0,0', parts.slice()]]), true)];
  assert.equal(groups.length, 7, `expected recursive 2-level split (4 + 3), got ${groups.length}`);
  assert.ok(groups.every(([k]) => k === '0,0'));
  const flattened = groups.flatMap(([, g]) => g);
  assert.equal(flattened.length, parts.length);
  assert.deepEqual(new Set(flattened), new Set(parts));
  // Each sub-cell of the dense SW quadrant holds exactly 1 primitive (tight bounds!)
  const swSub = groups.filter(([, g]) => g.length === 1 && parts.slice(0, 4).includes(g[0]));
  assert.equal(swSub.length, 4);
});

test('2. createGiantMeshSplitter default thresholds split a 900m static mesh (30k verts) into cullable children', () => {
  const centers = [];
  for (let i = 0; i < 10000; i++) {
    centers.push([i % 2 === 0 ? 50 : 880, (i % 4 < 2) ? 50 : 880]);
  }
  const mesh = new THREE.Mesh(mkSoup(centers, 3), new THREE.MeshBasicMaterial());
  const scene = new THREE.Scene();
  scene.add(mesh);
  const splitter = createGiantMeshSplitter({ scene, state: {} });
  const nSplit = splitter.run();
  assert.equal(nSplit, 1, 'expected default thresholds (cell=384, minRadius=420, minVerts=24000) to split 900m mesh');
  assert.ok(mesh.children.length >= 4, `expected >= 4 cullable children, got ${mesh.children.length}`);
});

test('3. pipeline.js uses UnsignedByteType cloud/cirrus RTs, zero-cloud frustum early-out, and pan VolumetricPass reprojection', () => {
  const pip = read('src/post/pipeline.js');
  for (const rt of ['rtCloud', 'rtCloudPrev', 'rtCirrus', 'rtCirrusPrev']) {
    const re = new RegExp(`this\\.${rt}\\s*=\\s*[\\s\\S]{0,160}type:\\s*THREE\\.UnsignedByteType`);
    assert.match(pip, re, `${rt} must use THREE.UnsignedByteType (4 B/px SDR) instead of HalfFloatType`);
  }
  assert.match(pip, /const hasCumEff = hasCumOrRain && \(viewMask !== 0 \|\| hasWeatherFx\);/);
  assert.match(pip, /if \(!hasCumEff && !hasVeil && !\(contrailMesh && contrailMesh\.visible\) && !this\.renderToScreen\)/);
  assert.match(pip, /const panReproj = camMovedV && !jumped && this\.hValid && \(ctx\.AQ\?\.lvl \|\| 0\) >= 2;/);
});

test('4. toolkit.js splits all dense macro bins via landmarkDrawGroups', () => {
  for (const collapsed of [false, true]) {
    const ctx = { scene: new THREE.Scene(), PICK: [], sanitizeGeometry() {} };
    const parts = [0, 800].map(x => {
      const g = mkSoup([[x, 0]], 18000);
      g.computeBoundingBox();
      return g;
    });
    const cells = { macro: new Map([['0,0', parts]]), fine: new Map(), med: new Map(), detail: new Map() };
    const batches = createLandmarkBatches(ctx, [], null, null, true);
    Array.from(batches.emit(cells, new THREE.MeshBasicMaterial(), null, collapsed));
    assert.equal(ctx.PICK.length, 2);
    assert.deepEqual(ctx.PICK, ctx.scene.children);
    assert.ok(ctx.PICK.every(m => m.castShadow && m.geometry.boundingSphere.radius < 2));
  }
});

test('5. frame-loop.js gates clear-weather volPass, applies aqDetMul LMK_DETAIL culling, and amortizes traffic matrix rebuilds', () => {
  const fl = read('src/loop/frame-loop.js');
  assert.match(fl, /const clearCloseOrStressed = rainVol < 0\.01 && \(ENV\.stormT \|\| 0\) < 0\.05 && \(CAM\.cur\.zoom >= 2\.2 \|\| AQ\.lvl >= 2\);/);
  assert.match(fl, /!clearCloseOrStressed/);
  assert.match(fl, /const aqDetMul = AQ\.lvl >= 2 \? 1\.75 : AQ\.lvl >= 1 \? 1\.35 : 1\.0;/);
  assert.match(fl, /m\.castShadow = vis && AQ\.lvl === 0/);
  assert.match(fl, /AQ\.cpuLvl >= 2 \? \(1 \/ 15\)/);
  assert.match(fl, /AQ\.cpuLvl >= 2 && z < 1\.35/);
});

test('6. shadows-wind-aq.js speeds up severe GPU AQ shedding, sheds GTAO at AQ L1 hot GPU, and exposes fast mode', () => {
  const aq = read('src/loop/shadows-wind-aq.js');
  assert.match(aq, /const gpuSevere = gpuAvg > budgetMs \* 1\.35;/);
  assert.match(aq, /const needBad = gpuSevere \? 2 : 3;/);
  assert.match(aq, /const cooldownMs = gpuSevere \? 2500 : 6000;/);
  assert.match(aq, /!\(AQ\.lvl >= 1 && AQ\.gpuMs > 24\)/);
  assert.match(aq, /window\.__setFastMode = setFastMode;/);
  assert.match(aq, /fast=1\\b/);
});
