import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

import {
  createLotTileProxy,
  PROXY_TILE_M,
  PROXY_ENTER_PPM,
  PROXY_EXIT_PPM,
} from '../src/world/zoning/lot-tile-proxy.js';
import { createLotVisibility } from '../src/world/zoning/lot-visibility.js';
import { mountZonedLotAssets } from '../src/world/zoning/zoning-lot-renderer.js';

function makeMaterials() {
  const matConc = new THREE.MeshStandardMaterial({ vertexColors: true });
  const matWin = new THREE.MeshStandardMaterial({ vertexColors: true });
  const matTile = new THREE.MeshStandardMaterial({ color: 0x914c34 });
  const matRoof = new THREE.MeshStandardMaterial({ color: 0x52565c });
  return { matConc, matWin, matTile, matRoof };
}

function sampleLots(count = 160) {
  const specs = ['row_kedai', 'row_studio', 'row_house_east', 'rumah_minimalis_2lt', 'ruko_modern_3lt', 'warung_warkop_1lt'];
  const lots = [];
  for (let i = 0; i < count; i++) {
    const col = i % 16;
    const row = Math.floor(i / 16);
    const isPark = i % 37 === 0;
    lots.push({
      id: `zlot_${i}`,
      assetId: isPark ? 'taman_lingkungan' : specs[i % specs.length],
      zone: isPark ? 'Park' : (i % 3 === 0 ? 'C-ruko' : 'R-house'),
      cx: col * 24 - 160,
      cz: row * 28 - 120,
      yaw: (i % 4) * (Math.PI * 0.5),
      lotW: 8 + (i % 3) * 2,
      lotD: 12 + (i % 2) * 3,
      h: 6 + (i % 3) * 3,
      wallTint: i % 2 === 0 ? 0xe3dbd0 : 0xcfc3b0,
      baseY: 0,
      doorX: col * 24 - 160,
      doorZ: row * 28 - 114,
      outX: col * 24 - 160,
      outZ: row * 28 - 112,
    });
  }
  return lots;
}

test('lot-tile-proxy is deterministic, zero Math.random, grounded at -0.18 m, and collapses lots into <= 4 meshes/tile (wall, glass, tile, slate)', () => {
  const src = fs.readFileSync(new URL('../src/world/zoning/lot-tile-proxy.js', import.meta.url), 'utf8');
  assert.equal(/\bMath\.random\b/.test(src), false, 'lot-tile-proxy must never use Math.random()');

  const mats = makeMaterials();
  const lots = sampleLots(180);
  const detailGroup = new THREE.Group();
  const scene = new THREE.Scene();

  const a = createLotTileProxy({ lots, ...mats, detailGroup, scene });
  const b = createLotTileProxy({ lots, ...mats, detailGroup });

  assert.ok(a.tileCount >= 1 && a.tileCount <= 4, `expected compact 400m tiles, got ${a.tileCount}`);
  assert.ok(a.meshCount <= a.tileCount * 4, 'at most 4 layer meshes (wall, glass, tile, slate) per tile');
  assert.equal(a.totalTriangles, b.totalTriangles, 'deterministic triangle count across runs');
  assert.equal(a.active, false, 'starts inactive so detailed InstancedMeshes remain visible until camera updates');
  assert.equal(a.group.visible, false);
  assert.equal(detailGroup.visible, true);

  let minY = Infinity;
  let glassMeshes = 0;
  for (const m of a.meshes) {
    assert.equal(m.userData.kind, 'zoned-lot');
    assert.match(m.userData.unit, /^zlot_proxy_(wall|glass|tile|slate)$/);
    assert.equal(m.userData.noCold, true);
    assert.ok(m.geometry.boundingBox, 'boundingBox precomputed before CPU drop hook');
    assert.ok(m.geometry.boundingSphere, 'boundingSphere precomputed before CPU drop hook');
    if (m.userData.unit === 'zlot_proxy_wall' || m.userData.unit === 'zlot_proxy_glass') {
      assert.ok(m.geometry.attributes.color, `${m.userData.unit} has linear color`);
      assert.ok(m.geometry.attributes.aModFade, `${m.userData.unit} has aModFade for archC/archW`);
      assert.ok(m.geometry.attributes.aMatRole, `${m.userData.unit} has aMatRole for archC/archW`);
      if (m.userData.unit === 'zlot_proxy_wall') minY = Math.min(minY, m.geometry.boundingBox.min.y);
      else glassMeshes++;
    } else {
      assert.ok(m.geometry.attributes.uv, 'roof proxy has uv for tileLM/roofLM');
    }
  }
  assert.ok(glassMeshes >= 1, 'tile proxy must emit glass layer (archW) so zoomed-out lots glow realistically at night');
  assert.ok(Math.abs(minY - (-0.18)) < 1e-3, `plinth embed should be -0.18 m, got ${minY}`);

  a.dispose();
  b.dispose();
});

test('lot-tile-proxy enforces hysteresis and perspective opt-out, keeping detailGroup & proxyGroup mutually exclusive', () => {
  const mats = makeMaterials();
  const lots = sampleLots(48);
  const detailGroup = new THREE.Group();
  const proxy = createLotTileProxy({ lots, ...mats, detailGroup });

  // Isometric zoom (e.g. Bundaran HI zoom 1.5 -> CSS ppm ~ 1.4) enters proxy
  assert.equal(proxy.update(1.5, false), true);
  assert.equal(proxy.active, true);
  assert.equal(proxy.group.visible, true);
  assert.equal(detailGroup.visible, false);

  // Hysteresis band between ENTER (2.6) and EXIT (3.1) holds proxy steady without flicker
  const midPpm = (PROXY_ENTER_PPM + PROXY_EXIT_PPM) * 0.5;
  assert.equal(proxy.update(midPpm, false), false);
  assert.equal(proxy.active, true);

  // Perspective camera immediately restores full detailed meshes
  assert.equal(proxy.update(1.5, true), true);
  assert.equal(proxy.active, false);
  assert.equal(proxy.group.visible, false);
  assert.equal(detailGroup.visible, true);

  // Re-enter isometric proxy, then zoom in past EXIT threshold
  assert.equal(proxy.update(PROXY_ENTER_PPM - 0.1, false), true);
  assert.equal(proxy.active, true);
  assert.equal(proxy.update(PROXY_EXIT_PPM + 0.1, false), true);
  assert.equal(proxy.active, false);
  assert.equal(detailGroup.visible, true);

  proxy.dispose();
});

test('lot-visibility fast-skips in O(1) when detailGroup is hidden by tile proxy without hiding child meshes', () => {
  const detailGroup = new THREE.Group();
  const geo = new THREE.BoxGeometry(2, 2, 2);
  const mat = new THREE.MeshBasicMaterial();
  const mesh = new THREE.InstancedMesh(geo, mat, 4);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) {
    m.makeTranslation(1000 + i * 20, 0, 1000);
    mesh.setMatrixAt(i, m);
  }
  mesh.computeBoundingSphere();
  detailGroup.add(mesh);

  const vis = createLotVisibility([mesh]);
  const cam = new THREE.OrthographicCamera(-50, 50, 50, -50, 1, 500);
  cam.position.set(0, 100, 0);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld(true);

  detailGroup.visible = false;
  vis.begin(cam, { enabled: false });
  assert.equal(vis.skipped, 0, 'no per-mesh visibility mutation when detailGroup is hidden');
  assert.equal(mesh.visible, true, 'child mesh stays ready for instant detail restore');
  vis.end();
});

test('mountZonedLotAssets wires ctx.lotTileProxy alongside detailed InstancedMeshes with dramatic draw/tri reduction', () => {
  const mats = makeMaterials();
  const lots = sampleLots(192);
  const tracked = [];
  const ctx = {
    scene: new THREE.Scene(),
    state: {},
    CFG: {},
    archMats: { conc: mats.matConc, win: mats.matWin },
    tileM: mats.matTile,
    roofLM: mats.matRoof,
    _zonedLots: lots,
    resources: { createScope: () => ({ trackGeometry: g => tracked.push(g) }) },
  };

  const summary = mountZonedLotAssets(ctx);
  assert.ok(ctx.lotTileProxy, 'ctx.lotTileProxy mounted by default');
  assert.ok(summary.proxyTiles >= 1);
  assert.ok(summary.proxyMeshes <= summary.proxyTiles * 4);
  assert.ok(summary.proxyMeshes < summary.drawCalls, `proxy meshes (${summary.proxyMeshes}) should be fewer than detailed drawCalls (${summary.drawCalls})`);
  assert.ok(tracked.length > 0, 'geometries tracked in resource scope');
  assert.equal(ctx._zonedLotGroup.visible, true, 'detailed group starts visible before first camera update');
  assert.equal(ctx._zonedLotProxyGroup.visible, false, 'proxy group starts hidden before first camera update');

  ctx.lotTileProxy.update(1.5, false);
  assert.equal(ctx._zonedLotGroup.visible, false);
  assert.equal(ctx._zonedLotProxyGroup.visible, true);

  ctx.lotTileProxy.dispose();
});

test('renderer pagehide handler disposes ctx.resources before forcing WebGL context loss', () => {
  const src = fs.readFileSync(new URL('../src/engine/renderer.js', import.meta.url), 'utf8');
  const idx = src.indexOf("window.addEventListener('pagehide'");
  assert.ok(idx >= 0, 'pagehide listener exists');
  const snippet = src.slice(idx, idx + 320);
  const disposeAllPos = snippet.indexOf('ctx.resources?.disposeAll?.()');
  const rendererDisposePos = snippet.indexOf('renderer.dispose()');
  assert.ok(disposeAllPos >= 0, 'pagehide calls ctx.resources?.disposeAll?.()');
  assert.ok(disposeAllPos < rendererDisposePos, 'disposeAll runs before renderer.dispose()');
});
