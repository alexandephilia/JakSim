import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Quaternion,Vector3} from 'three';
import {createResourceRegistry} from '../src/core/resource-registry.js';
import {createAnalyticalPicker} from '../src/core/analytical-picker.js';
import {createStructures} from '../src/disaster/structures.js';
import {createSimulation} from '../src/disaster/simulation.js';
import {createDebris} from '../src/disaster/debris.js';
import {storeyFrame,failedBond,splitGlazing} from '../src/disaster/storey-frame.js';
import {pointInRing} from '../src/world/arch/tectonic-kernel.js';
const ring=[[5,-4],[17,-4],[17,4],[5,4]];
const r={id:'shop',seed:13,state:4,entity:{rings:[ring],y0:0,y1:16},pitch:3.2,floors:5,
  arch:{kind:'block'},massKg:320000,material:'concrete',dx:1,dz:0,pressure:.85};
const hit={x:5,z:2,tx:0,tz:1};
const wave={id:1,seed:13,x:0,y:0,z:0,vx:55,vz:0,speed:250,reach:105,crater:20,time:0,strength:1,fid:-1};
test('a five-storey shop uses the original footprint, exact mass budget and impact side',()=>{
  const plan=storeyFrame(r,hit,wave,16,35);
  assert.equal(plan.parts.length,35);
  assert.equal(plan.bonds.length,23);
  assert.equal(plan.bonds.filter(b=>b.foot).length,8);
  for(const b of plan.bonds.filter(b=>b.foot)){
    assert.equal(plan.parts[b.a].level,plan.parts[b.b].level+1);
  }
  assert.ok(Math.abs(plan.parts.reduce((sum,p)=>sum+p.massKg,0)-r.massKg)<1e-6);
  assert.equal(plan.parts.filter(p=>p.role==='deck').length,10);
  assert.ok(plan.parts.every(p=>pointInRing(p.x,p.z,ring)));
  assert.ok(plan.parts.filter(p=>p.role==='glass').every(p=>p.x<5.1));
  const opposite=storeyFrame({...r,dx:-1},{...hit,x:17},wave,16,35);
  assert.ok(opposite.parts.filter(p=>p.role==='glass').every(p=>p.x>16.9));
  for(const e of [{implode:true},{forceClear:true}])assert.equal(storeyFrame(r,hit,e,16,35),undefined);
  assert.equal(storeyFrame(r,hit,wave,16,34),undefined);
  assert.equal(storeyFrame({...r,entity:{...r.entity,rings:[ring,ring]}},hit,wave,16,35),undefined);
  assert.ok(storeyFrame(r,hit,{thermalFailure:true},16,35).parts.every(p=>p.vx===0));
});
test('loss of one perimeter load path shortens the life of its neighbour',()=>{
  const body={linvel:()=>({x:0,y:0,z:0}),angvel:()=>({x:0,y:0,z:0})};
  function ticks(remaining){
    const link={a:{body},b:{body},joint:{isValid:()=>true},drive:.4,fatigue:0,bond:{share:{remaining,load:1},capacity:1}};
    for(let i=1;i<240;i++) if(failedBond(link,1/60))return i;
    assert.fail('no failure');
  }
  assert.ok(ticks(1)<ticks(2));
});
test('wave arrival replaces a whole shop with articulated rigid floors, impacts, permanent rubble and no duplicate heap',async t=>{
  const FT=[{kind:'b',rec:{id:'shop',h:16,fl:3.2,typ:'ruko',_rings:[ring]}}];
  const ctx={resources:createResourceRegistry(),scene:new Scene(),inRing:pointInRing,CFG:{},getGroundY:()=>0,
    analyticalPicker:createAnalyticalPicker({FT})};
  const sim=createSimulation(ctx);
  const d=await createDebris(ctx,sim);
  sim.install('debris',d);
  const structures=createStructures(ctx,sim);
  sim.install('structures',structures);
  t.after(()=>sim.dispose());
  structures.impact(wave);
  const tick=()=>{sim.time+=1/60;structures.step(1/60);d.step(1/60);d.render(1);};
  sim.time=sim.arrival(wave,5)-.001;structures.step(1/60);assert.equal(d.stats().rigid,0);
  tick();
  const rec=sim.ledger.entities.get('shop');
  assert.ok(rec?.frame,JSON.stringify([rec?.state,rec?.arch,d.stats()]));
  assert.equal(d.stats().rigid,35);
  assert.equal(structures.stats().surfaces,0);
  assert.equal(structures.stats().falling,0);
  assert.equal(structures.stats().pendingFailures,0);
  assert.ok(d.stats().joints>0);
  const fire={x:6,y:15.9,z:1,entityId:'shop'};
  assert.ok(d.followFire(fire));
  const deck=fire.deckSeed,roof=fire.y;
  let partial=false,tilted=false;
  for(let i=0;i<1200;i++){
    tick();
    if(rec.frame.broken>0 && rec.frame.broken<23)partial=true;
    if(i===35)d.getPhysicsWorld().world.forEachRigidBody(b=>{
      const q=b.rotation();
      if(b.isDynamic() && Math.hypot(q.x,q.z)>.05)tilted=true;
    });
    if(d.stats().active===0)break;
  }
  assert.ok(tilted && partial);
  assert.ok(d.followFire(fire));
  assert.equal(fire.deckSeed,deck);
  assert.ok(fire.y<roof*.7);
  assert.equal(rec.frame.broken,23);
  assert.ok(rec.frame.impacts>0);
  assert.equal(d.stats().joints,0);
  const pieces=sim.ledger.debris.filter(p=>p.entityId==='shop');
  assert.ok(rec.frame.shattered>0);
  assert.equal(pieces.filter(p=>p.role==='shard').length,rec.frame.shards);
  assert.equal(pieces.length,35-rec.frame.shattered+rec.frame.shards);
  assert.ok(Math.max(...pieces.map(p=>p.y+p.sy*.5))<rec.entity.y1*.7);
  assert.equal(new Set(pieces.filter(p=>p.role==='deck').map(p=>p.level)).size,5);
  assert.ok(Math.abs(pieces.reduce((sum,p)=>sum+p.massKg,0)-rec.massKg)<1e-4);
  sim.reset();
  assert.equal(d.followFire(fire),false);
  assert.equal(sim.ledger.debris.length,0);
  assert.equal(d.stats().active,0);
});

test('glazing fractures at the loaded storey, and earlier roof loss cannot be emitted twice',()=>{
  const glazed={...r,facing:'glass'};
  const plan=storeyFrame(glazed,hit,{...wave,y:8},16,42);
  const panes=plan.parts.filter(p=>p.role==='glass');
  assert.ok(panes.length>5);
  assert.equal(panes.filter(p=>p.level===2).length,2);
  assert.equal(panes.filter(p=>p.level===0).length,1);
  const remnant=storeyFrame(glazed,hit,wave,9.6,42);
  assert.equal(remnant.floors,3);
  assert.ok(remnant.parts.every(p=>p.y+p.sy*.5<=9.601));
  assert.ok(Math.abs(remnant.mass-r.massKg*.6)<.001);
});

test('frame admission is atomic and a rift can remove the moving assembly including its joints',async t=>{
  const ctx={resources:createResourceRegistry(),scene:new Scene(),CFG:{},getGroundY:()=>0};
  const sim={time:0,ledger:{debris:[],entities:new Map(),impacts:[]}};
  const d=await createDebris(ctx,sim);
  t.after(()=>d.dispose());
  const rec={...r};
  assert.equal(d.releaseFrame(rec,hit,wave,16,34),false);
  assert.equal(d.stats().active,0);
  assert.equal(d.releaseFrame(rec,hit,wave,16,35),true);
  assert.equal(d.releaseFrame(rec,hit,wave,16,35),false);
  assert.equal(d.stats().joints,23);
  d.step(1/60);
  d.onRiftPinchOff({id:0,x:11,z:0,clearR:40});
  assert.equal(d.stats().active,0);
  assert.equal(d.stats().joints,0);
  assert.equal(d.getPhysicsWorld().world.impulseJoints.len(),0);
});

test('secondary glazing failure conserves mass, centroid and linear momentum on a rotated pane',()=>{
  const p={scale:new Vector3(8,2,.024),massKg:246,seed:63,pos:new Vector3(25,17,-8),
    rot:new Quaternion().setFromAxisAngle(new Vector3(1,2,-1).normalize(),1.1)};
  const velocity=new Vector3(-2,-5,7);
  const fragments=splitGlazing(p,velocity,new Vector3(.6,-.3,.78),5);
  const sum=new Vector3(),momentum=new Vector3();
  let mass=0;
  for(const f of fragments){
    mass+=f.massKg;
    sum.addScaledVector(f,f.massKg);
    momentum.addScaledVector(new Vector3(f.vx,f.vy,f.vz),f.massKg);
  }
  assert.ok(Math.abs(mass-p.massKg)<1e-8);
  assert.ok(sum.divideScalar(mass).distanceTo(p.pos)<1e-8);
  assert.ok(momentum.divideScalar(mass).distanceTo(velocity)<1e-8);
});
