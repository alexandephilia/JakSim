import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { buildVehicleGeometries } from '../src/sim/traffic-models.js';
import { updateVehicleGeometry } from '../src/sim/traffic/vehicle-lod.js';
import { buildTreeCells, createTreeVisibility } from '../src/world/vegetation/tree-visibility.js';
import { landmarkDrawGroups } from '../src/world/spatial-split.js';
import { stampDamageOwners } from '../src/disaster/damage-gpu.js';
import { lotBatches } from '../src/world/zoning/lot-batches.js';
import { createLotTileProxy } from '../src/world/zoning/lot-tile-proxy.js';

test('isometric traffic uses cheaper geometry and recovers each original model without replacing instances', () => {
  const ctx = {};
  initMath(ctx);
  const models = buildVehicleGeometries({
    colorize: ctx.colorize,
    fillAttr(g, name, size, values) {
      const data = new Float32Array(g.attributes.position.count * size);
      for (let i = 0; i < data.length; i += size) data.set(values, i);
      g.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
  });
  const tris = g => (g.index?.count ?? g.attributes.position.count) / 3;
  for (const type of ['car', 'moto', 'motoOjol', 'motoPillion', 'motoCargo', 'motoParked', 'motoSport', 'motoMaxi']) {
    const bike = type.startsWith('moto');
    const geoHi = models[type], geoLo = models['_' + type + 'Box'], geoFar = models['_' + type + 'Far'];
    const mesh = new THREE.InstancedMesh(geoHi, undefined, 3);
    mesh.userData = {geoHi, geoLo, geoFar};
    const matrices = mesh.instanceMatrix;
    updateVehicleGeometry(mesh, bike, 1.5, 1.2, false, false);
    assert.equal(mesh.geometry, bike ? geoLo : geoFar);
    assert.ok(tris(mesh.geometry) < (bike ? tris(geoHi) / 6 : tris(geoLo)), type);
    updateVehicleGeometry(mesh, bike, 1.7, bike ? 2.2 : 1.8, false, false);
    assert.equal(mesh.geometry, bike ? geoLo : geoFar);
    updateVehicleGeometry(mesh, bike, 4, 3.2, false, true);
    assert.equal(mesh.geometry, geoHi);
    updateVehicleGeometry(mesh, bike, 1.5, 1.2, true, false);
    assert.equal(mesh.geometry, bike ? geoHi : geoLo);
    assert.equal(mesh.instanceMatrix, matrices);
    assert.equal(mesh.count, 3);
  }
});

test('tree LOD culls empty space between groves without hiding casters or displaced trees', () => {
  const camera = new THREE.OrthographicCamera(-20,20,20,-20,1,300);
  camera.position.set(0,0,120);
  camera.updateMatrixWorld();
  const tile = {nearGroup:new THREE.Group(), farGroup:new THREE.Group(), wind:new Map()};
  const g = new THREE.BoxGeometry(8,12,8);
  g.computeBoundingBox();
  const mesh = new THREE.InstancedMesh(g, undefined, 2);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-180,0,0));
  mesh.setMatrixAt(1,new THREE.Matrix4().makeTranslation(180,0,0));
  mesh.computeBoundingSphere();
  tile.farGroup.add(mesh);
  const batch = {meshes:[mesh]};
  tile.wind.set(1,batch);
  tile.drawBatches = [batch];
  batch.cells = buildTreeCells(batch);
  const pass = createTreeVisibility([tile], {visible:true});
  mesh.instanceMatrix.array = null;
  pass.begin(camera);
  assert.equal(mesh.visible,false);
  pass.end();
  assert.equal(mesh.visible,true);
  pass.begin(camera,{enabled:true,needsUpdate:true});
  assert.equal(mesh.visible,true);
  pass.end();
  batch.attr = {};
  pass.begin(camera);
  assert.equal(mesh.visible,true);
  pass.end();
  batch.attr = null;
  camera.position.x = 180;
  camera.updateMatrixWorld();
  pass.begin(camera);
  assert.equal(mesh.visible,true);
  pass.end();
});

test('dense facade blocks retain original LOD key, primitive order and damage IDs', () => {
  const parts = [10,220,400,980].map((x,i) => ({
    attributes:{position:{count:9000},aArchM:{}}, userData:{fid:i+10},
    boundingBox:new THREE.Box3(new THREE.Vector3(x,0,0),new THREE.Vector3(x+8,24,6)),
  }));
  const groups = [...landmarkDrawGroups(new Map([['0,0',parts.slice()]]),true,256)];
  assert.deepEqual(groups.map(([key,b])=>[key,b.map(g=>g.userData.fid)]),[['0,0',[10,11]],['0,0',[12]],['0,0',[13]]]);
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18000*3),3));
  stampDamageOwners(merged,groups[0][1]);
  assert.equal(merged.attributes.aDamageId.getX(8999),11);
  assert.equal(merged.attributes.aDamageId.getX(9000),12);
});

test('packed district attributes preserve fade and shader role codes across disjoint tiles', () => {
  const mat = new THREE.MeshBasicMaterial();
  const lots = [10,520,30,-500].map(cx=>({cx,cz:0,lotW:8,lotD:12,h:7,zone:'C-ruko'}));
  const result = createLotTileProxy({lots,matWin:mat,matConc:mat,matTile:mat,matRoof:mat});
  assert.equal(result.tileCount,3);
  const walls = result.meshes.filter(m=>m.userData.unit==='zlot_proxy_wall');
  assert.deepEqual(walls.map(m=>m.userData.lotCount),[2,1,1]);
  for (const m of walls) {
    const {aMatRole:role,aModFade:fade} = m.geometry.attributes;
    assert.ok(role.normalized && role.array instanceof Uint8Array);
    assert.ok(fade.normalized && fade.array instanceof Uint8Array && fade.array.every(n=>n===0));
    const codes = new Set();
    for (let i=0;i<role.count;i++) codes.add(Math.round(role.getX(i)*7));
    assert.deepEqual(codes,new Set([0,1,4]));
  }
});

test('only costly facade layers get additional block splits, without duplicating any lot', () => {
  const lots = Array.from({length:1024}, (_,i)=>({cx:25+i%32*50,cz:25+(i>>5)*50}));
  const geometry = {index:{count:1774*3}};
  const regular = [...lotBatches(lots, geometry)];
  const walls = [...lotBatches(lots, geometry, 0, true)];
  assert.equal(regular.length,8);
  assert.equal(walls.length,32);
  assert.equal(walls.flat().length,lots.length);
  assert.deepEqual(new Set(walls.flat()),new Set(lots));
  assert.ok(walls.every(part=>part.length*1774 <= 96000));
});
