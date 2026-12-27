import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Matrix4} from 'three';
import {boundedPlates,fracturePlate} from '../src/disaster/slab-fracture.js';
import {failureSeams} from '../src/disaster/building-joints.js';
import {classify} from '../src/disaster/archetype.js';
import {impactBreakup} from '../src/sim/pedestrian/locomotion/impact-breakup.js';
import {createContactMarks} from '../src/sim/pedestrian/rendering/contact-marks.js';
import {packFreqCharAsh} from '../src/sim/human-rig-bat.js';
import {settleCitizen} from '../src/sim/pedestrian/locomotion/impact-joints.js';
import {steerPastObstacle} from '../src/sim/pedestrian/locomotion/steering-avoidance.js';
import {reviewDaylightLook,sampleDaylightLook} from '../src/atmosphere/daylight-look-v2.js';

test('terminal roof produces bounded convex solids with no area gain',()=>{
  assert.equal(classify({t:'bus_station'},12,5400),'longspan');
  const raw=fracturePlate([[[0,0],[90,0],[90,60],[0,60]]],41,6);
  const cells=boundedPlates(raw,240);
  assert.ok(cells.length>raw.length);
  assert.ok(cells.every(c=>Math.hypot(c.sx,c.sz)<24));
  assert.ok(Math.abs(cells.reduce((n,c)=>n+c.area,0)-5400)<1e-6);
});

test('landmark honours authored levels, previous damage, capacity and capture',()=>{
  const r={state:4,pitch:5,graph:{masks:[0,31]},entity:{y0:0,y1:120,rec:{sliceY:[20,70,106,106]}},
    arch:{kind:'monument',persist:true,section:.3}};
  const planes=failureSeams(r,35,120,{},5);
  assert.deepEqual(planes.map(p=>p.y),[70,106]);
  assert.ok(planes[0].capacityScale>planes[1].capacityScale);
  assert.equal(failureSeams(r,0,120,{},2).length,1);
  assert.deepEqual(failureSeams(r,0,120,{implode:true},5),[]);
});

test('steering commits to a safe shoulder and never takes the carriageway',()=>{
  const h={x:0,y:0,z:0,id:2};
  const nav={sample(x,z,y,s){Object.assign(s,{walkable:true,isRoad:z<0,y,clearanceM:2});}};
  const out={dirX:1,dirZ:0,speedScale:1};
  steerPastObstacle(h,nav,null,{walkable:false},{},out,.1);
  assert.ok(out.dirZ>0 && out.dirX>0 && out.speedScale<1);
  const saved={...out};
  steerPastObstacle(h,nav,null,{isCrosswalk:true},{},out,.1);
  assert.deepEqual(out,saved);
});

test('sleeping casualty wakes on support loss and follows accumulating rubble',()=>{
  let floor=0;
  const h={x:0,y:0,z:0,tumblePitch:1.55,_physLethal:true};
  const ctx={getGroundY:()=>floor};
  for(let i=0;i<110;i++)settleCitizen(h,1/60,ctx,null);
  assert.ok(h._fallen.asleep);
  floor=.35;settleCitizen(h,1/60,ctx,null);assert.equal(h.y,.35);
  floor=-3;settleCitizen(h,1/60,ctx,null);
  assert.ok(h._physActive && h._physLethal);
});

test('single extreme impact separates once, mask survives upload and debris settles and resets',()=>{
  const ctx={scene:new Scene(),getGroundY:()=>0};
  const marks=ctx.contactMarks=createContactMarks(ctx);
  const h={id:2,x:0,y:0,z:0,_injuryZone:'legs',_impactDose:3,_physLethal:true,_contactSpeed:29};
  impactBreakup(h,12,0,ctx,0);assert.equal(ctx.scene.children.length,0);
  impactBreakup(h,29,0,ctx,0);impactBreakup(h,29,0,ctx,0);
  marks.age(.05);
  const pieces=ctx.scene.getObjectByName('citizen-detached-parts');
  assert.equal(pieces.instanceCount,1);
  assert.equal(Math.floor((Math.fround(packFreqCharAsh(1,.4,.3,h))-16)/4096),h._lostParts);
  impactBreakup(h,42,0,ctx,.1);
  for(let i=7;i<241;i++)marks.age(i/60);
  assert.equal(h._lostParts,63);assert.equal(pieces.instanceCount,6);
  assert.ok(ctx.scene.getObjectByName('citizen-contact-marks').count>0);
  for(let i=0;i<6;i++){
    assert.equal(pieces.getGeometryIdAt(i),[2,0,1,3,4,5][i]);
    assert.ok(pieces.getMatrixAt(i,new Matrix4()).elements.every(Number.isFinite));
    assert.ok(pieces.getVisibleAt(i));
  }
  assert.ok(pieces.geometry.attributes.color.array.every(Number.isFinite));
  marks.clearDisc(0,0,200);
  assert.equal(pieces.getVisibleAt(0),false);
  marks.dispose();assert.equal(ctx.scene.children.length,0);
});

test('clear daylight v2 pilot is opt-in and falls away in rain and at night',()=>{
  assert.equal(reviewDaylightLook(''),false);
  assert.equal(reviewDaylightLook('?daylightV2=1'),true);
  for(const hour of [8,10,12,15]){
    const s=sampleDaylightLook({},hour,.8,0,0,0);
    assert.ok(s.weight===1 && s.diffuse>1 && s.diffuse<2.3 && s.direct<1);
    assert.equal(sampleDaylightLook({},hour,.8,0,.9,0).weight,0);
  }
  assert.equal(sampleDaylightLook({},20,-.7,0,0,0).weight,0);
});

import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createResourceRegistry} from '../src/core/resource-registry.js';
import {createCollapses} from '../src/disaster/collapse-view.js';
import {createDebris} from '../src/disaster/debris.js';
import {archetype} from '../src/disaster/archetype.js';
import {buildingSection} from '../src/disaster/building-joints.js';

test('compiled landmark footprints release physical solids under full support loss',async t=>{
  const records=JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));
  const q=records[0].q;
  const ctx={scene:new Scene(),resources:createResourceRegistry(),getGroundY:()=>0,CFG:{}};
  const sim={time:0,ledger:{impacts:[],debris:[],entities:new Map()}};
  const d=sim.debris=await createDebris(ctx,sim);
  const falls=createCollapses(ctx,sim);
  t.after(()=>{falls.reset();d.dispose();});
  for(const [id,expected] of Object.entries({w201183532:'longspan',w492250605:'tower',w1159084257:'monument',r9627236:'dome'})){
    const rec=records.find(r=>r.id===id && r.k==='b');
    assert.ok(rec,id);
    const raw=rec.r.map(flat=>Array.from({length:flat.length/2},(_,i)=>[flat[2*i]*q,flat[2*i+1]*q]));
    const {x,z,area}=buildingSection(raw);
    const rings=raw.map(loop=>loop.map(([a,b])=>[a-x,b-z]));
    // Isolate each site at the physics origin. Use the tower top for Monas.
    const height=rec.mon?132:rec.h;
    const entity={id,rec,rings,y0:0,y1:height,x:0,z:0,x0:-50,x1:50,z0:-50,z1:50};
    const arch=archetype(entity,height,area,{material:'concrete'});
    assert.equal(arch.kind,expected);
    const r={id,entity,state:4,arch,cutY:0,seed:873,graph:{masks:[0,4,0],failedAt:0},
      material:'concrete',facing:'concrete',pressure:.84,pitch:arch.pitch||3.5,dx:1,dz:0};
    sim.ledger.entities.set(id,r);
    falls.release(r,height,{x:-23,z:0,seed:3});
    const count=falls.bodies.length;
    assert.ok(count>1,rec.n+' sections '+count);
    let peak=0;
    for(let i=0;i<180;i++){
      sim.time+=1/60;falls.step(1/60);d.step(1/60);
      peak=Math.max(peak,d.stats().rigid);
    }
    t.diagnostic([rec.n,arch.kind,count,peak].join(' '));
    assert.ok(peak>0,rec.n+' no rigid body');
    falls.reset();d.reset();sim.ledger.entities.clear();
  }
});
