import test from 'node:test';
import assert from 'node:assert/strict';
import {appendGardenSurface,gardenProfile} from '../src/world/garden-profile.js';
import {CurbChunkBuf} from '../src/world/vegetation/volumetric-terrain-grass.js';

test('rounded garden relief and actor contact agree on every triangle, even after rotation',()=>{
  for(const yaw of [0,.52,-1.9]){
    const bed={cx:-14,cz:35,width:9,depth:15,cos:Math.cos(yaw),sin:Math.sin(yaw),rise:.31,shoulder:.46};
    const pos=[],idx=[];
    appendGardenSurface(bed,pos,idx);
    for(let i=0;i<idx.length;i+=3){
      const [a,b,c]=idx.slice(i,i+3).map(j=>pos.slice(j*3,j*3+3));
      assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0);
      const [x,y,z]=a.map((v,k)=>(v+b[k]+c[k])/3);
      assert.ok(Math.abs(gardenProfile(bed,x,z)-y)<1e-7);
    }
    assert.equal(gardenProfile(bed,bed.cx+6*bed.cos,bed.cz-6*bed.sin),0);
  }
});
test('sloped curbs have two geometric chamfers and consistent outward faces for either winding',()=>{
  for(const side of [1,-1]){
    const buf=new CurbChunkBuf();
    buf.addCurbSegment(0,0,3,0,0,side,0,.17);
    const g=buf.toGeometry(),p=g.attributes.position,n=g.attributes.normal;
    assert.equal(g.index.count,42);
    assert.ok(n.getZ(0)*side<-.99 && n.getZ(4)*side<-.6 && n.getZ(12)*side>.6);
    assert.ok(n.getY(8)>.99 && n.getX(8)<0);
    assert.ok(p.getY(8)>p.getY(4));
    for(let i=0;i<g.index.count;i+=3){
      const [a,b,c]=g.index.array.slice(i,i+3).map(j=>3*j);
      const u=[0,1,2].map(k=>p.array[b+k]-p.array[a+k]);
      const v=[0,1,2].map(k=>p.array[c+k]-p.array[a+k]);
      const dot=u.reduce((sum,_,k)=>sum+n.array[a+k]*(u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3]),0);
      assert.ok(dot>0);
    }
  }
});

import * as THREE from 'three';
import {mountVolumetricTerrainGrass} from '../src/world/vegetation/volumetric-terrain-grass.js';
test('park edges, blade chunks and city slab mount in the same scene',()=>{
  const ctx={scene:new THREE.Scene(),state:{},archMats:{conc:new THREE.MeshStandardMaterial()},
    SX0:-5000,SX1:5000,SZ0:-5000,SZ1:5000,
    GREEN:[[[[3000,3000],[3040,3000],[3040,3040],[3000,3040]]]]};
  const stats=mountVolumetricTerrainGrass(ctx);
  assert.ok(stats.curbSegs>0 && stats.grassTufts>0);
  assert.equal(ctx.scene.getObjectByName('diorama-slab-rim').geometry.index.count,48);
  ctx.updateTurfVisibility(3000,3000,8,false);
  assert.ok(stats.nearTufts>0);
  ctx.updateTurfVisibility(0,0,8,false);
  assert.equal(stats.nearTufts,0);
});

import {createTerrainEngine} from '../src/world/terrain-engine.js';
test('garden grass requires a registered orchard and stays inside its walls',()=>{
  const terrain=createTerrainEngine();
  const bed={cx:80,cz:80,width:8,depth:10,kind:'orchard',yaw:0,ring:[[76,75],[84,75],[84,85],[76,85]]};
  terrain.registerGarden(bed);
  assert.equal(terrain.permitsTurf(80,76,.56),false);
  assert.equal(terrain.permitsTurf(80,76,.56,bed),true);
  assert.equal(terrain.permitsTurf(80,75.6,.56,bed),false);
  assert.equal(terrain.permitsTurf(80,76,.56,{...bed}),false);
  bed.kind='coop';
  assert.equal(terrain.permitsTurf(80,76,.56,bed),false);
});
