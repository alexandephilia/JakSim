import test from 'node:test';
import assert from 'node:assert/strict';
import {createImpactJoints,writeImpactPose} from '../src/sim/pedestrian/locomotion/impact-joints.js';
import {stepCitizenDisasterPhysics,resetCitizenDisasterPhysics} from '../src/sim/pedestrian/locomotion/disaster-physics.js';
import {SURF_SOLID} from '../src/sim/pedestrian/contracts/states.js';
import {HEALTH_CASUALTY} from '../src/sim/citizen-ledger.js';

const actor=()=>({active:true,x:0,y:1,z:0,_physActive:true,_physVx:0,_physVy:0,_physVz:0,_physBounces:0});
const camera={x:0,z:0};
test('a fallen tree stops a throw at street level but leaves the platform above clear',()=>{
  const ctx={disaster:{rubbleBlocked:(x,y)=>x>.3 && x<1 && y<2}};
  for(const y of [1,10]){
    const h={...actor(),y,_physVx:14};
    stepCitizenDisasterPhysics(h,{},ctx,null,.1);
    assert.equal(h._physVx<0,y===1);
    assert.equal(!!h._physLethal,y===1);
  }
});
test('oblique contact dissipates normal energy and retains tangential motion',()=>{
  const nav={sample(x,z,y,o){o.surf=x>.05?SURF_SOLID:0;o.walkable=false;}};
  for(let vz=-18;vz<=18;vz+=2){
    const h={...actor(),_physVx:3,_physVz:vz};
    stepCitizenDisasterPhysics(h,{},camera,nav,.1);
    assert.ok(h._physVx<0 && h.x<=.05);
    assert.ok(Math.abs(h._physVz)>=.6*Math.abs(vz) && h._physVz*vz>=0);
    assert.ok(!h._physLethal);
  }
});
test('landing injury follows vertical impact even without high blast pressure',()=>{
  for(const height of [1,16]){
    const h={...actor(),y:height};
    for(let i=0;i<300 && h._physActive;i++) stepCitizenDisasterPhysics(h,{},camera,null,1/60);
    assert.equal(h._physActive,false);
    assert.equal(h.healthState===HEALTH_CASUALTY,height===16);
    resetCitizenDisasterPhysics(h);
    assert.equal(h._impactDose,0);
  }
});
test('bounded joint pool, reset, interpolation and slot reuse',()=>{
  const pool=createImpactJoints(1), a=actor(), b=actor();
  a._kickX=10;
  pool.step(a,camera,.05); pool.step(b,camera,.05);
  assert.ok(a._impactRig && !b._impactRig);
  const pose=new Float32Array(4),body=new Float32Array(4);
  writeImpactPose(a._impactRig,.5,pose,body,0);
  assert.ok(pose[0]<-4);
  assert.ok(Math.abs(8+pose[0]-(a._impactRig.prev[0]+a._impactRig.q[0])*.5)<1e-5);
  a._physActive=false; pool.begin(); pool.step(b,camera,.05);
  assert.ok(!a._impactRig && b._impactRig);
  assert.ok(b._impactRig.v.every(v=>Math.abs(v)<1e-5));
  pool.reset(); assert.equal(b._impactRig,null);
  b.x=121;pool.step(b,camera,.05);assert.equal(b._impactRig,null);
});
test('hinges stay finite and constrained through alternating impacts',()=>{
  const pool=createImpactJoints(),h=actor();
  for(let i=0;i<1000;i++){
    h._kickZ=(i%2?1:-1)*32;h.tumblePitch=i*.17;
    pool.step(h,camera,.1);
    const q=h._impactRig.q;
    assert.ok(q.every(v=>Number.isFinite(v)&&Math.abs(v)<3));
    assert.ok(q[1]>=0&&q[3]>=0&&q[5]<=0&&q[7]<=0);
    assert.notEqual(q[0],q[2]);
  }
});
