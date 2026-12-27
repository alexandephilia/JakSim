import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildLotAssetCatalog} from '../src/world/assets/house-ruko-catalog.js';
import {createLotLOD} from '../src/world/zoning/lot-lod.js';
import {createUnifiedGroundPBRTextures} from '../src/world/hardscape-pbr-tex.js';

test('lot LOD reuses material and buffer state, respects hysteresis, and leaves replacement debris alone',()=>{
  const lod=createLotLOD();
  const entries=[];
  const catalog=buildLotAssetCatalog();
  for(const {wallGeo:source} of catalog.values()){
    if(!source)continue;
    const mesh=new THREE.InstancedMesh(source,new THREE.MeshStandardMaterial(),2);
    mesh.userData.instanceOwners=['one','two'];
    lod.register(mesh);
    entries.push({mesh,source,matrix:mesh.instanceMatrix,owners:mesh.userData.instanceOwners});
  }
  assert.ok(lod.count>90);
  assert.equal(lod.update(2,false),false);
  assert.equal(lod.update(1,false),true);
  let full=0,far=0;
  for(const {mesh,source,matrix,owners} of entries){
    const g=mesh.geometry,n=source.attributes.position.count;
    full+=n/3;far+=(g.index?.count??n)/3;
    assert.equal(g.attributes.position,source.attributes.position);
    assert.equal(mesh.instanceMatrix,matrix);
    assert.equal(mesh.userData.instanceOwners,owners);
    assert.ok(g.boundingBox.equals(source.boundingBox));
    if (g.index) {
      assert.equal(g.index.count%3,0);
      assert.ok(g.index.array.every(i=>i<n));
    }
  }
  console.log({models:lod.count,full,far});
  assert.ok(far<full*.85);
  assert.equal(lod.update(2,false),false);
  const debris=new THREE.BoxGeometry();
  entries[0].mesh.geometry=debris;
  assert.equal(lod.update(2.4,false),true);
  assert.equal(entries[0].mesh.geometry,debris);
  for(const {mesh,source} of entries.slice(1))assert.equal(mesh.geometry,source);
  assert.equal(lod.update(.4,true),false);
  assert.equal(lod.update(.4,false),true);
  assert.equal(entries[0].mesh.geometry,debris);
});

test('four baked hard layers share the two ground samplers, malformed packs use procedural fallback',()=>{
  const size=32, bytes=size*size*16;
  const soft={size,albedo:new Uint8Array(bytes).fill(3),data:new Uint8Array(bytes).fill(4)};
  const hard={albedo:new Uint8Array(bytes).fill(77),data:new Uint8Array(bytes).fill(55)};
  const make=h=>createUnifiedGroundPBRTextures(null,{}, {...soft,hard:h});
  const {albedoTex:a,dataTex:d}=make(hard);
  assert.equal(a.image.depth,8);
  assert.equal(a.colorSpace,THREE.SRGBColorSpace);
  assert.equal(d.colorSpace,THREE.NoColorSpace);
  assert.deepEqual([a.image.data[0],d.image.data[0],a.image.data[bytes],d.image.data[bytes]],[3,4,77,55]);
  assert.deepEqual(make({...hard,data:new Uint8Array(1)}).albedoTex.image.data,make(null).albedoTex.image.data);
});
