import test from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion} from 'three';
import { createAnalyticalPicker } from '../src/core/analytical-picker.js';
import { initMath } from '../src/core/math.js';
import { createSimulation } from '../src/disaster/simulation.js';
import { STEP } from '../src/disaster/meteor.js';

function city() {
  const ctx = { state: {}, SX0: -2000, SZ0: -2000, SX1: 2000, SZ1: 2000,
    getGroundY: () => 0, terrain: { raycastHeight: (x, y, z, dx, dy, dz, p) => p.set(x-y*dx/dy, 0, z-y*dz/dy) },
    renderer: { domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) } } };
  initMath(ctx);
  ctx.analyticalPicker = createAnalyticalPicker(ctx);
  const sim = createSimulation(ctx);
  sim.install('terrain', { blocked: () => false, waterAt: () => false });
  sim.install('debris', {});
  return { ctx, sim };
}

import {groundArrival,arrival,gustLag,peakPressure} from '../src/disaster/energy.js';
import {stepCitizenDisasterPhysics as step,resetCitizenDisasterPhysics as reset} from '../src/sim/pedestrian/locomotion/disaster-physics.js';
import {HEALTH_CASUALTY} from '../src/sim/citizen-ledger.js';
import {createCitizenContacts} from '../src/disaster/citizen-contact.js';
import {applyLocalCover} from '../src/sim/pedestrian/cognition/blast-reflex.js';
import {commitCitizenTrauma} from '../src/sim/pedestrian/lifecycle/trauma.js';

for(const size of ['kecil','besar','raksasa']) test(size+' ground precursor, pressure and gust cross an exposed pedestrian in order',()=>{
  const {sim}=city();
  sim.launch(size,{x:0,y:0,z:0},81);
  let e;
  for(let i=0;i<600 && !e;i++){
    sim.advanceFrame(STEP);
    e=sim.ledger.impacts.find(h=>!h.secondary);
  }
  assert.ok(e);
  const d=.95*e.reach, v=Math.hypot(e.vx,e.vz);
  const x=e.x+d*e.vz/v,z=e.z-d*e.vx/v;
  const at=t=>{sim.time=e.time+t; return sim.hazardField.sampleHazard(x,e.y,z);};
  const t=arrival(e,d), g=groundArrival(e,d);
  assert.ok(g<t);
  assert.equal(at(g-.001).groundPga,0);
  assert.ok(at(g+.001).groundPga>0);
  assert.equal(at(t-.001).overpressure,0);
  const crest=at(t+.001);
  assert.ok(crest.overpressure>=.24,String(crest.overpressure));
  assert.equal(Math.hypot(crest.windX,crest.windZ),0);
  const gust=at(t+gustLag(e,d)+.1);
  assert.ok(Math.hypot(gust.windX,gust.windZ)>0);
  sim.time=e.time+t+2*e.energy.duration;
  const reverse=sim.field(x,z,{},e.y);
  assert.equal(reverse.p,0);
  assert.ok(reverse.wx*(x-e.x)+reverse.wz*(z-e.z)<0);
  assert.equal(peakPressure(e,e.x+e.reach+1,e.z),0);
  assert.ok(peakPressure(e,e.x+d*e.vx/v,e.z+d*e.vz/v)>peakPressure(e,e.x-d*e.vx/v,e.z-d*e.vz/v));
});

const ctx={getGroundY:()=>0};
const person=()=>({active:true,id:1,citizenId:0,x:0,y:0,z:0,vx:0,vz:0});
test('a second impact reverses motion, A/B/A never double kicks, and a fallen casualty stays counted once',()=>{
  const h=person(), stats={}, ledger={healthState:[0],n:0,setCitizenHealth(i,v){this.n++;this.healthState[i]=v;}};
  function tick(blastId,blastX,overpressure=0){
    const mode=step(h,{blastId,blastX,blastZ:0,overpressure},ctx,null,STEP,0,stats);
    commitCitizenTrauma(h,mode,blastId,ledger);
  }
  tick('A',-10,.26); assert.ok(h.vx>0);
  tick('B',10,.85); assert.ok(h.vx<0);
  tick('A',-10,.26); assert.equal(stats.ballisticLaunches,2);
  for(let i=0;i<400;i++) tick();
  assert.equal(h.healthState,HEALTH_CASUALTY);
  tick('C',-50,.31); assert.ok(h.y>0);
  for(let i=0;i<400;i++) tick();
  assert.equal(h.healthState,HEALTH_CASUALTY);
  assert.equal(ledger.n,1);
});
test('flash and gust respect separate directions before pressure arrives',()=>{
  const haz={thermalX:8,thermalZ:0,thermalFlux:.9,gustX:-9,gustZ:0,windX:1,windZ:0};
  const wall={id:1,y0:0,y1:7,rings:[[[2,-1],[4,-1],[4,1],[2,1]]]};
  applyLocalCover(person(),haz,{query:()=>[wall]});
  assert.ok(haz.thermalFlux<.2); assert.equal(haz.windX,1);
});
test('swept debris hits one deck, respects material, ignores decoration and cannot repeat sustained overlap',()=>{
  const contacts=createCitizenContacts(), h=person(), high={...person(),y:4};
  const p={prev:{x:-1,y:1.6,z:0},pos:{x:0,y:1.6,z:0},scale:{x:.1,y:.1,z:.1},radius:.09,rot:new Quaternion(),material:'wood'};
  contacts.begin([h,high]); contacts.sweep({...p,visualUntil:2},.04); assert.ok(!h._fragmentDose);
  contacts.sweep(p,.04);
  const wood=h._fragmentDose; assert.ok(wood>0); assert.ok(!high._fragmentDose);
  reset(h); contacts.sweep({...p,material:'steel'},.04);
  const dose=h._fragmentDose; assert.ok(dose>wood);
  contacts.sweep({...p,prev:p.pos,pos:p.prev},.04);
  assert.equal(h._fragmentDose,dose);
  step(h,{},ctx,null,STEP);
  assert.equal(h._injuryZone,'head'); assert.equal(h._injuryMaterial,'steel');
  assert.equal(h._fragmentDose,0);
});
test('descending heavy slab produces crushing contact',()=>{
  const contacts=createCitizenContacts(), h=person(); contacts.begin([h]);
  contacts.sweep({prev:{x:0,y:2.5,z:0},pos:{x:0,y:1.5,z:0},scale:{x:2,y:.3,z:2},radius:1.43,rot:new Quaternion(),material:'concrete'},.1);
  step(h,{},ctx,null,STEP);
  assert.equal(h._injuryCause,'crush'); assert.equal(h.healthState,HEALTH_CASUALTY);
});

import {packFreqCharAsh} from '../src/sim/human-rig-bat.js';
test('wounds follow physical dose and preserve fire, ash and gait without settings',()=>{
  for(const zone of ['head','torso','legs']){
    const packed=dose=>Math.fround(packFreqCharAsh(.98,.86,.86,{_impactDose:dose,_injuryZone:zone}));
    assert.equal(packed(0),Math.fround(packFreqCharAsh(.98,.86,.86)));
    assert.ok(packed(.95)>packed(.4) && packed(.4)>packed(0));
    assert.ok(Math.abs((packed(.95)-16)%256-(packed(0)-16))<.001);
  }
});

import {createLocalCrowdNavigator, VEH_STRIDE} from '../src/sim/local-crowd-nav.js';
test('live vehicle contact uses relative normal speed and cannot hit a different deck',()=>{
  const crowd=createLocalCrowdNavigator({maxAgents:8,useWorker:false});
  const buf=new Float32Array(VEH_STRIDE);
  buf.set([1,2,.24,0,-8,0,1,0,1,.9]); crowd.setVehicles(buf,1);
  for(const y of [.24,5]){
    const h={...person(),y,_physActive:true,_physVx:6,_physVy:0,_physVz:0,_physBounces:0};
    for(let i=0;i<2;i++) step(h,{},{...ctx,localCrowdNav:crowd},null,.1);
    if(y<1){
      assert.equal(h._injuryCause,'vehicle');
      assert.ok(h._physLethal && h._physVx<0);
    } else assert.ok(!h._physLethal && h.x>1);
  }
});

test('live contact picker shields heat until the protecting storey collapses',()=>{
  const {ctx,sim}=city();
  ctx.analyticalPicker.buildingsInBox=(x0,z0,x1,z1,y,visit)=>visit({id:7,y0:0,y1:6,rings:[[[2,-1],[4,-1],[4,1],[2,1]]]});
  const h=person(), haz={thermalFlux:.9,thermalX:9,thermalZ:0};
  applyLocalCover(h,haz,sim); assert.ok(haz.thermalFlux<.2);
  sim.ledger.entities.set(7,{cutY:.5}); haz.thermalFlux=.9;
  applyLocalCover(h,haz,sim); assert.equal(haz.thermalFlux,.9);
});

import {createWitnessResponse} from '../src/sim/pedestrian/cognition/witness.js';
import {createPedestrianSpatialHash} from '../src/sim/pedestrian/spatial/spatial-hash.js';
import {evaluateCitizenDisasterReaction} from '../src/sim/pedestrian/cognition/disaster-brain.js';
import {HEALTH_INCAPACITATED} from '../src/sim/citizen-ledger.js';
import {ST_WALK_SURFACE} from '../src/sim/pedestrian/contracts/states.js';

test('incapacitated survivor cannot walk or revive from another kick, witness reports once across open sightline',()=>{
  const patient={...person(),st:ST_WALK_SURFACE,_fragmentDose:.8,_fragmentX:1,_fragmentY:0,_fragmentZ:0};
  step(patient,{},ctx,null,STEP);
  assert.equal(patient.healthState,HEALTH_INCAPACITATED);
  const pose={}; evaluateCitizenDisasterReaction(patient,{},ctx,STEP,pose);
  assert.ok(pose.isImmobilized);
  const h={...person(),id:8,st:ST_WALK_SURFACE,x:2,y:5}, grid=createPedestrianSpatialHash();
  grid.rebuild([patient,h]);
  let calls=0, wall=true;
  const sim={wallBetween:()=>wall,mobility:{reportCasualty(p,w){assert.equal(p,patient);assert.equal(w,h);calls++;}}};
  const see=createWitnessResponse(grid,{disaster:sim},{});
  see(h,{}, {},STEP,0,true); h.y=0;
  see(h,{}, {},STEP,8,true); wall=false;
  see(h,{}, {fireHeat:.9},STEP,16,true); assert.equal(calls,0);
  const out={}; see(h,out,{},STEP,24,true);
  assert.ok(out.isImmobilized); assert.equal(calls,1);
  for(let i=0;i<100;i++) see(h,{}, {},STEP,i,true);
  assert.equal(calls,1);assert.equal(h.disasterPose,'none');
  step(patient,{overpressure:.25,blastX:-8,blastZ:0,blastId:'second'},ctx,null,STEP);
  for(let i=0;i<250;i++) step(patient,{},ctx,null,STEP);
  assert.ok(patient.healthState>=HEALTH_INCAPACITATED);
  reset(patient); assert.ok(!patient._aidReported);
});
