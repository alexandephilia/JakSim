import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createSimulation } from '../src/disaster/simulation.js';
import { createMobility } from '../src/disaster/mobility.js';
import { createDebris } from '../src/disaster/debris.js';
import { createProps } from '../src/disaster/props.js';
import { bindCapture, captureAt } from '../src/disaster/rift-capture.js';
import { createDroppedPropPool, dropCitizenProp, stepDroppedProps } from '../src/sim/pedestrian/locomotion/prop-drop-and-escape.js';

const close={id:0,x:0,z:0,clearR:10,pressureRelease:true};
const well=(riftId,x)=>({id:`rift:${riftId}`,riftId,x,z:0,active:true,strength:1,Rx:2,Ry:2,pullRadius:50,captureR:10});
function city(t){
  const ctx={scene:new Scene(),resources:createResourceRegistry(),CFG:{mobileLite:true},
    analyticalPicker:{setSupportedHeight(){},buildingsInBox(){}},
    state:{PEDS:[]},VEH:[],TRAINS:[],RAILPL:[],EDGE_TILES:[],WORLD_ANCHORS:{parkedVehicles:[]},
    SX0:-500,SX1:500,SZ0:-500,SZ1:500,getGroundY:()=>0,trafficHazards:{forecourt:[]}};
  const sim=createSimulation(ctx);
  t.after(()=>sim.dispose());
  return {ctx,sim};
}

test('fixed anchor, inclusive edge, stable tie and irreversible binding including id zero',()=>{
  const a={...well(0,3),captureX:0},b=well(1,20),p={};
  assert.equal(captureAt([b,a],10,0),a);
  assert.equal(captureAt([a,b],10,0),a);
  assert.equal(captureAt([a],10.001,0),null);
  assert.equal(bindCapture(p,[a,b],10,0),0);
  a.active=false;
  assert.equal(bindCapture(p,[b],20,0),0);
  const wreck={},proxy={pose:{physicalOwner:wreck}};
  assert.equal(bindCapture(proxy,[b],20,0),1);
  assert.equal(wreck.capturedBy,1);
});

test('replay cuts a tangent span, preserves tunnel, clears parked and street anchors once',t=>{
  const {ctx,sim}=city(t), cuts=[];
  ctx.railCutView={cut:id=>cuts.push(id),reset(){}};
  sim.install('props',createProps(ctx,sim));
  sim.install('mobility',createMobility(ctx,sim));
  sim.onRiftPinchOff(close);
  sim.onRiftPinchOff(close);
  assert.equal(sim.clearedRifts.length,1);
  const entry={bm:{name:'lamp'},cx:0,cz:0,qBuf:[2,0,1]};
  ctx.streetStreamer={visitFurniture:(x,z,r,visit)=>visit(entry,{kind:'pole',vCnt:3},0,0),reserveMotion(){}};
  const road={r:{id:'rail'},pl:{L:4,at:s=>[s-2,10]},damageSlot:5};
  ctx.RAILPL.push(road,{...road,isTunnel:true,damageSlot:6});
  const car={kind:'car',x:9,y:0,z:0,ry:0};
  ctx.WORLD_ANCHORS.parkedVehicles.push(car);
  sim.replayLateRegion();
  sim.replayLateRegion();
  assert.deepEqual(cuts,[5]);
  assert.equal(car._wreck.absorbed,true);
  assert.equal(sim.ledger.props.get('lamp:0:0:0').hidden,true);
  sim.reset();
  assert.equal(sim.clearedAt(0,0),null);
  assert.equal(car._wreck,null);
  assert.equal(sim.ledger.props.size,0);
});

test('settled personal item reawakens, stays bound outside and releases its pool slot once',()=>{
  const sim={gravityWells:[well(0,0)],clearedRifts:[]},pool=createDroppedPropPool(1);
  const drop=()=>dropCitizenProp({x:8,y:1,z:0,propType:1},null,pool);
  drop();
  const p=pool.items[0];
  Object.assign(p,{settled:true,vx:0,vy:0,vz:0});
  stepDroppedProps(pool,null,1/60,sim);
  assert.equal(p.capturedBy,0);
  assert.ok(p.vx<0 && !p.settled);
  p.x=40;
  sim.gravityWells.length=0;
  sim.clearedRifts.push({id:1,x:40,z:0,r2:100});
  stepDroppedProps(pool,null,1/60,sim);
  assert.ok(p.active);
  sim.clearedRifts.push({...close,r2:100});
  stepDroppedProps(pool,null,1/60,sim);
  assert.equal(pool.activeCount,0);
  drop();
  stepDroppedProps(pool,null,1/60,sim);
  assert.equal(pool.activeCount,1);
  assert.equal(p.capturedBy,null);
});

test('overlapping wells integrate a citizen once and the owner closes outside its radius',t=>{
  const {ctx,sim}=city(t);
  const p={x:8,y:1,z:0,id:1,active:true,st:'walk'};
  ctx.state.PEDS.push(p);
  sim.install('mobility',createMobility(ctx,sim));
  sim.gravityWells.push(well(1,17),well(0,0));
  sim.mobility.step(1/60);
  assert.equal(p.capturedBy,0);
  assert.ok(Math.abs(p.x-8-p._vx/60)<1e-8);
  p.x=17;
  sim.onRiftPinchOff({...close,x:17,id:1});
  assert.ok(!p._absorbedByVoid);
  sim.onRiftPinchOff(close);
  assert.ok(p._absorbedByVoid);
  sim.reset();
  assert.equal(p.capturedBy,null);
  assert.equal(p.y,1);
});

test('saturated analytic solver cannot rebound captured matter or accept delayed shards',async t=>{
  const {ctx,sim}=city(t);
  const d=await createDebris(ctx,sim,{lazyPhysics:true});
  sim.install('debris',d);
  const piece={x:12,y:3,z:0,sx:1,sy:1,sz:1,vx:0,vy:0,vz:0,color:123,seed:11,material:'rock'};
  const cap=d.stats().activeLimit;
  assert.ok(d.spawn(piece));
  for(let i=1;i<cap;i++) assert.ok(d.spawn({...piece,capturedBy:0,seed:i}));
  sim.onRiftPinchOff(close);
  assert.equal(d.stats().active,1);
  assert.equal(d.stats().consumed,cap-1);
  assert.equal(d.spawn({...piece,capturedBy:0}),false);
  assert.equal(sim.ledger.debris.length,0);
  sim.reset();
  assert.ok(d.spawn({...piece,capturedBy:0}));
});
