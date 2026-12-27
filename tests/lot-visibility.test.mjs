import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createLotVisibility} from '../src/world/zoning/lot-visibility.js';
import {sceneCost} from '../src/core/scene-cost.js';

function shops() {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(6,10,8),new THREE.MeshBasicMaterial(),2);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-120,0,0));
  mesh.setMatrixAt(1,new THREE.Matrix4().makeTranslation(120,0,0));
  mesh.computeBoundingSphere();
  return mesh;
}
function cameraAt(x) {
  const camera=new THREE.OrthographicCamera(-20,20,20,-20,1,500);
  camera.position.set(x,50,80);
  camera.lookAt(x,0,0);
  camera.updateMatrixWorld();
  return camera;
}
test('an empty street inside the batch sphere submits no shops, but edge shops stay visible',()=>{
  const mesh=shops(), cull=createLotVisibility([mesh]);
  cull.begin(cameraAt(0));
  assert.equal(mesh.visible,false);
  assert.equal(cull.skipped,1);
  cull.end();
  assert.ok(mesh.visible);
  for (const x of [-142,-100,100,142]){
    cull.begin(cameraAt(x));
    assert.ok(mesh.visible);
    cull.end();
  }
  mesh.visible=false;
  cull.begin(cameraAt(0)); cull.end();
  assert.equal(mesh.visible,false);
});
test('never exclude an intersecting instance across rotation, perspective, zoom and reversed depth',()=>{
  const mesh=shops(), cull=createLotVisibility([mesh]);
  const vp=new THREE.Matrix4(), f=new THREE.Frustum(), matrix=new THREE.Matrix4(), sphere=new THREE.Sphere();
  let checked=0;
  for(const reverse of [false,true]) for(const cam of [cameraAt(0),new THREE.PerspectiveCamera(36,1.6,1,1500)]){
    cam._reversedDepth=reverse;
    for(let j=0;j<120;j++){
      const x=(j%20-10)*15;
      cam.zoom=.8+(j%5)*.3;
      cam.position.set(x+Math.sin(j)*60,45,Math.cos(j)*60);
      cam.lookAt(x,0,0);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
      f.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,reverse);
      cull.begin(cam);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        if(f.intersectsSphere(sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix))){
          assert.equal(mesh.visible,true); checked++;
        }
      }
      cull.end();
    }
  }
  assert.ok(checked>30);
});
test('sun shadow refresh, changed transforms, geometry replacement and hidden objects fail open',()=>{
  const mesh=shops(), cull=createLotVisibility([mesh]), cam=cameraAt(0);
  mesh.castShadow=true;
  cull.begin(cam,{enabled:true,needsUpdate:true});
  assert.ok(mesh.visible);cull.end();
  const geo=mesh.geometry;
  mesh.geometry=new THREE.BoxGeometry(40,40,40);
  cull.begin(cam);assert.ok(mesh.visible);cull.end();
  mesh.geometry=geo;
  mesh.matrixWorld.makeTranslation(120,0,0);
  cull.begin(cam);assert.ok(mesh.visible);cull.end();
  mesh.matrixWorld.identity();
  mesh.setMatrixAt(1,new THREE.Matrix4()); mesh.instanceMatrix.needsUpdate=true;
  cull.begin(cam);assert.ok(mesh.visible);cull.end();
});
test('benchmark uses draw ranges, groups and instance counts without mutating render lists',()=>{
  const object=shops(), geometry=object.geometry, material=object.material;
  object.userData.unit='shops';
  geometry.setDrawRange(6,18);
  const item={object,geometry,material,group:{start:0,count:12}};
  const renderer={renderLists:{get:()=>({opaque:[item],transparent:[{...item,group:null}]})}};
  assert.deepEqual(sceneCost(renderer,{}),[{key:'shops',entries:2,triangles:16}]);
  assert.equal(geometry.drawRange.count,18);
  assert.deepEqual(sceneCost({},{}),[]);
});
