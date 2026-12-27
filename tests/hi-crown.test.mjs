import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {loadTreeGenerators} from '../scripts/tree-models.mjs';
import {ATLAS,VIEWS,crownBasis,crownQuad,patchCrown} from '../src/world/vegetation/crown-impostor.js';
import {sceneCost} from '../src/core/scene-cost.js';

test('HI atlas covers all 25 camera directions with matching orthonormal bases',()=>{
  const png=readFileSync('public/assets/vegetation/hi-crowns.png');
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[ATLAS,ATLAS*2,6]);
  for(let i=0;i<VIEWS;i++) for(let j=0;j<VIEWS;j++){
    const {eye,right,up}=crownBasis(i,j);
    assert.ok(right.cross(up).distanceTo(eye)<1e-6);
    const {x,z}=eye.divideScalar(eye.manhattanLength());
    assert.deepEqual([x+z,x-z].map(v=>Math.round((v+1)*(VIEWS-1)/2)),[i,j]);
  }
});

test('each seeded near silhouette fits its two-triangle far replacement',()=>{
  const {SPEC,genTree}=loadTreeGenerators();
  let before=0,after=0;
  for(const [sp,s] of SPEC.entries()){
    const near=genTree(s,sp*101+1,1),far=genTree(s,sp*101+1,2);
    const g=crownQuad(near.leaf,sp,s.flex||1);
    assert.equal(g.index.count,6);
    assert.ok(g.boundingSphere.radius>=near.leaf.boundingSphere.radius);
    assert.ok(g.boundingSphere.center.equals(near.leaf.boundingSphere.center));
    for(const [name,a] of Object.entries(near.leaf.attributes)){
      const b=g.getAttribute(name);
      assert.equal(b.itemSize,a.itemSize);
      assert.equal(b.count,4);
      assert.ok(b.array.every(Number.isFinite));
    }
    before+=(far.wood.index.count+far.leaf.index.count)/3;
    after+=(far.wood.index.count+g.index.count)/3;
  }
  assert.ok(after<before*.4);
  console.log({before,after});
});

test('both colour and shadow use the same crown orientation, coverage and wind position',()=>{
  for(const depth of [false,true]){
    const sh={...T.ShaderLib[depth?'depth':'standard']};
    if(!depth) sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','normal = normalize(vNormal);');
    patchCrown(sh,'vGu = position.y;','/* blast */',depth);
    assert.match(sh.vertexShader,/crownIJ/);
    assert.match(sh.vertexShader,/vGu = crownP.y;/);
    assert.match(sh.fragmentShader,/textureLod\(map,vMapUv,crownMip\)/);
    assert.equal(sh.fragmentShader.includes('crownWorld'),!depth);
    assert.doesNotMatch(sh.fragmentShader,/#include <map_fragment>/);
  }
});

test('HI benchmark counts submitted instances instead of the full resident tile',()=>{
  const object=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),100);
  object.count=7;
  object.userData.crownBaseline=24;
  const opaque=[{object,geometry:object.geometry,material:object.material}];
  const [row]=sceneCost({renderLists:{get:()=>({opaque})}},{});
  assert.equal(row.triangles,14);
  assert.equal(row.originalCrownTriangles,168);
});
