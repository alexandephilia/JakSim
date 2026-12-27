import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Quaternion} from 'three';
import {createResourceRegistry} from '../src/core/resource-registry.js';
import {createFractures} from '../src/disaster/fracture-view.js';
import {heapRise,rubbleRunout} from '../src/disaster/fracture-geometry.js';
import {createSimulation} from '../src/disaster/simulation.js';
import {sweepFlight} from '../src/sim/pedestrian/locomotion/flight-contact.js';
import {settleRoll} from '../src/disaster/vehicle-wreck.js';
import {createCitizenContacts} from '../src/disaster/citizen-contact.js';
import {createImpactJoints} from '../src/sim/pedestrian/locomotion/impact-joints.js';
import {stepCitizenDisasterPhysics,resetCitizenDisasterPhysics} from '../src/sim/pedestrian/locomotion/disaster-physics.js';
import {HEALTH_CASUALTY} from '../src/sim/citizen-ledger.js';

const dt=1/60;
test('heavy broken masonry piles higher and travels less under equal impulse; uphill travel costs energy',()=>{
  const record={material:'masonry',massKg:200000,pressure:.8,dx:1,dz:0,
    entity:{y0:0,y1:20,rings:[[[0,0],[12,0],[12,12],[0,12]]]}};
  const heavy={...record,massKg:400000};
  assert.ok(heapRise(heavy)>heapRise(record));
  const flat=rubbleRunout(record,()=>0);
  assert.ok(flat>rubbleRunout(heavy,()=>0));
  assert.ok(flat>rubbleRunout(record,x=>.2*x));
  assert.equal(rubbleRunout({...record,capturedBy:0},()=>0),0);
});
function land(id,pitch){
  const stains=[];
  const ctx={getGroundY:()=>0,state:{simT:0},contactMarks:{stamp:(...args)=>stains.push(args)}};
  const h={active:true,id,x:0,y:0,z:0,yaw:0,tumblePitch:pitch,tumbleRoll:.3,_spinPitch:-1,
    healthState:HEALTH_CASUALTY,_contactVx:8,_injuryZone:'torso',_impactDose:1,_physLethal:true};
  const rig=createImpactJoints(1);
  for(let i=0;i<120;i++){
    ctx.state.simT+=dt;
    rig.update(h,{x:0,z:0},dt,null,ctx,null,'none',true);
  }
  return {h,ctx,rig,stains};
}
test('fatal landings retain the direction of motion, deposit blood while sliding and sleep independently of ID',()=>{
  const {h,stains}=land(1,-.2);
  assert.ok(h.x>.3 && h.x<1 && h._fallen.asleep);
  assert.ok(stains.length>1);
  assert.ok(h._fallen.height<.45);
  assert.deepEqual(h._fallen.q,land(341,-.2).h._fallen.q);
  assert.notDeepEqual(h._fallen.q,land(1,-2.3).h._fallen.q);
  resetCitizenDisasterPhysics(h);
  assert.equal(h._fallen,null);
});
test('a shard can re-launch a sleeping casualty at floor height without restoring health',()=>{
  const {h,ctx,rig}=land(4,-1);
  const contacts=createCitizenContacts();
  const piece={prev:{x:h.x,y:2,z:-2},pos:{x:h.x,y:2,z:0},scale:{x:.2,y:.2,z:.2},radius:.18,rot:new Quaternion(),material:'concrete'};
  contacts.begin([h]);contacts.sweep(piece,.06);
  assert.ok(!h._fragmentDose);
  piece.prev.y=piece.pos.y=h._fallen.height;
  contacts.sweep(piece,.06);
  assert.ok(h._fragmentDose>0);
  const mode=stepCitizenDisasterPhysics(h,{},ctx,null,dt);
  assert.equal(mode,'ballistic');
  assert.equal(h.healthState,HEALTH_CASUALTY);
  assert.ok(h.z>0);
  rig.reset();
});
test('vehicle landing uses the contact face and residual angular kinetic energy',()=>{
  function roll(spin){
    const w={type:'car',w:1.75,h:1.5,massKg:1420,pitch:.25,roll:.42,spin};
    for(let i=0;i<200;i++)settleRoll(w,dt);
    assert.ok(Math.abs(w.spin)<.03 && Math.abs(w.pitch)<.01);
    return w.roll;
  }
  assert.equal(roll(.1),0);
  assert.equal(roll(4),Math.PI/2);
});
test('deposition builds after contact, survives compaction and cancels cleanly when captured',()=>{
  const ctx={scene:new Scene(),resources:createResourceRegistry(),getGroundY:()=>0,CFG:{}};
  const v=createFractures(ctx);
  ctx.analyticalPicker={setSupportedHeight(){}};
  const sim=ctx.disaster=createSimulation(ctx);
  sim.install('structures',{rubbleHeight:v.heightAt});
  const record={id:'a',state:4,entity:{y0:0,y1:24,rings:[[[-6,-5],[6,-5],[6,5],[-6,5]]]},floors:7,seed:13,
    material:'concrete',cutY:0,pitch:3.4,dx:1,dz:0,contactX:-6,contactZ:0};
  assert.ok(v.replace(record,true));
  assert.ok(v.replace({...record,id:'b'},true));
  const geo=ctx.scene.children[0].geometry;
  const height=()=>{
    let y=0;
    for(let i=0;i<geo.drawRange.count;i++)y=Math.max(y,geo.attributes.position.getY(i));
    return y;
  };
  const early=height();
  assert.equal(sim.blocked(1,0),false);
  v.step(.85);v.erase('a');
  const middle=height();
  v.step(5);
  assert.ok(early<middle && middle<height());
  const y=v.heightAt(1,0);
  assert.ok(y>.24 && y<=height());
  assert.ok(sim.blocked(1,0));
  assert.equal(sim.blocked(1,0,.2,y+4),false);
  assert.equal(sweepFlight({x:1,z:0,y:y+4},ctx,null,0,-8,0),y);
  v.erase('b');v.step(.1);
  assert.equal(sim.blocked(1,0),false);
  assert.equal(geo.drawRange.count,0);
  v.reset();
  sim.dispose();
});

import {wreckSurface} from '../src/disaster/vehicle-surface.js';
test('the five contact faces survive a Float32 instance upload without affecting undamaged parked cars',()=>{
  const v={front:.2,rear:.3,left:.4,right:.1,roof:.5};
  const word=-Math.fround(wreckSurface(v))-2;
  assert.deepEqual([0,1,2,3,4].map(i=>(word>>>(4*i))&15),[6,9,12,3,15]);
  assert.equal(wreckSurface(null),-1);
});
