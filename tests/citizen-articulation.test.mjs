import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createResourceRegistry} from '../src/core/resource-registry.js';
import {createDebris} from '../src/disaster/debris.js';
import {createImpactJoints} from '../src/sim/pedestrian/locomotion/impact-joints.js';

test('near impact rigs share the live Rapier world, collide, disengage motors, release and reset',async t=>{
  const sim={time:0,ledger:{debris:[],impacts:[]}};
  const ctx={disaster:sim,scene:new Scene(),getGroundY:()=>0,resources:createResourceRegistry(),CFG:{mobileLite:true}};
  const d=sim.debris=await createDebris(ctx,sim);
  t.after(d.dispose);
  const {world}=d.getPhysicsWorld(),rigs=createImpactJoints(),cam={x:0,z:0};
  const h={id:3,x:3,z:0,y:1,yaw:0,active:true,_physActive:true};
  const tick=()=>{rigs.begin();rigs.step(h,cam,1/60,null,ctx);sim.time+=1/60;d.step(1/60);};
  tick();
  const bodies=[];
  world.forEachRigidBody(b=>bodies.push(b));
  assert.equal(bodies.length,15);
  assert.equal(bodies.filter(b=>b.isDynamic()).length,15);
  assert.ok(bodies.every(b=>b.numColliders()===1));
  assert.equal(world.impulseJoints.len(),14);
  assert.equal(d.stats().articulatedCitizens,1);
  const original=h._impactRig.q.slice();
  const pelvis=bodies.find(b=>Math.abs(b.mass()-10)<.001);
  pelvis.applyImpulse({x:20,y:0,z:0},true);
  tick();
  assert.ok(pelvis.translation().x>h.x);
  for(let i=0;i<90;i++){
    h.tumblePitch=i*.026; h._physLethal=i>45;
    tick();
    assert.ok(h._impactRig.q.every(Number.isFinite));
    assert.ok(bodies.every(b=>Number.isFinite(b.translation().x)&&Math.abs(b.translation().x-h.x)<2));
  }
  assert.notDeepEqual(h._impactRig.q,original);
  cam.x=64;tick();
  assert.equal(world.bodies.len(),0);
  assert.equal(world.impulseJoints.len(),0);
  cam.x=0;tick();
  h._absorbedByVoid=true;rigs.begin();
  assert.equal(world.bodies.len(),0);
  h._absorbedByVoid=false;tick();
  d.reset();rigs.reset();
  assert.equal(d.stats().articulatedCitizens,0);
  assert.equal(d.getPhysicsWorld().world.bodies.len(),0);
});
