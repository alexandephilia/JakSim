import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mountZonedLotAssets} from '../src/world/zoning/zoning-lot-renderer.js';
import {initEnvBenchmark} from '../src/core/env-benchmark.js';

test('dense shop batches preserve owners and transforms and reduce close-up submissions', () => {
  const lots = Array.from({length: 256}, (_,i) => {
    const cx = 40 + (i%16)*96, cz = 40 + (i>>4)*96;
    return {id:'shop_'+i,assetId:'minimarket_indomaret',zone:'C-ruko',brandSlot:1,
      lotW:18,lotD:15.5,cx,cz,yaw:0,ring:[],doorX:cx,doorZ:cz+7.65};
  });
  const ctx = {_zonedLots:lots, WORLD_ANCHORS:{parkedVehicles:[]},state:{},
    scene:new THREE.Scene(),archMats:{conc:{},win:{}},tileM:{},roofLM:{}};
  const stats = mountZonedLotAssets(ctx);
  assert.ok(stats.splitMeshes > 0);
  const owners = new Map();
  const cam = new THREE.OrthographicCamera(-45,45,45,-45,1,400);
  cam.position.set(40,200,40); cam.lookAt(40,0,40); cam.updateMatrixWorld();
  const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  let all=0, submitted=0, visible=0;
  for (const mesh of ctx._zonedLotMeshes) {
    const key=mesh.userData.unit;
    if (!owners.has(key)) owners.set(key,new Set());
    const ids=owners.get(key);
    const tris=(mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)*mesh.count/3;
    all+=tris;
    if(f.intersectsObject(mesh)){submitted+=tris;visible++;}
    for(const [i,id] of mesh.userData.instanceOwners.entries()){
      const lot=lots[Number(id.slice(5))];
      assert.ok(!ids.has(id));ids.add(id);
      assert.equal(mesh.instanceMatrix.array[i*16+12],lot.cx);
      assert.equal(mesh.instanceMatrix.array[i*16+14],lot.cz);
      if(id==='shop_0')assert.ok(f.intersectsObject(mesh));
    }
  }
  for(const ids of owners.values())assert.equal(ids.size,lots.length);
  assert.ok(submitted>0 && submitted<all*.6);
  console.log({all,submitted,visible,meshes:ctx._zonedLotMeshes.length,coarseMeshes:owners.size});
});

test('benchmark samples complete frames and preserves separate GPU pass timings',async t=>{
  const renderPass={}, CAM={cur:{},goal:{}};
  const api=initEnvBenchmark({CAM,toXZ:(x,z)=>[x,z],renderPass,AQ:{passGpuMs:{scene:7}}});
  for(const id of ['gambir_station','bundaran_hi'])assert.equal(api.setView(id).slice.id,id);
  const before=globalThis.requestAnimationFrame;
  t.after(()=>{if(before)globalThis.requestAnimationFrame=before;else delete globalThis.requestAnimationFrame;});
  let i=0;
  globalThis.requestAnimationFrame=cb=>{
    renderPass.lastTris=i===1?500:100;
    renderPass.lastCalls=i===2?8:4;
    cb([0,10,20,60][i++]);
  };
  const m=await api.measureFrames(3);
  assert.deepEqual([m.frames,m.avgMs,m.p95Ms,m.p95Triangles,m.p95DrawCalls,m.gpuPassMs.scene],[3,20,40,500,8,7]);
});
