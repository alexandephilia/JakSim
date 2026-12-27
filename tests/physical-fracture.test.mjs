import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createResourceRegistry} from '../src/core/resource-registry.js';
import {createCollapses} from '../src/disaster/collapse-view.js';
import {createDebris} from '../src/disaster/debris.js';
import {fracturePlate} from '../src/disaster/slab-fracture.js';
import {plateSection,pieceProperties} from '../src/disaster/physical-piece.js';

test('plate centroid and inertia conserve the unbroken floor across origins and winding',()=>{
  for(const origin of [0,15000,-6000]){
    const tri=[[origin,0],[origin+6,0],[origin,3]];
    for(const points of [tri,tri.slice().reverse()]){
      const s=plateSection(points);
      assert.equal(s.x,origin+2);
      assert.equal(s.z,1);
      const p=pieceProperties({material:'concrete',section:s,sy:.2});
      assert.equal(p.massKg,4320);
      assert.equal(p.inertia.y,10800);
      assert.equal(p.inertia.xz,2160);
    }
  }
});
import {createContactMarks} from '../src/sim/pedestrian/rendering/contact-marks.js';
import {pointInRing} from '../src/world/arch/tectonic-kernel.js';
const square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
test('Voronoi cells conserve floor area, concavities and courtyards',()=>{
  for(const [rings,area] of [[[square(10),square(2)],384],[[[[0,0],[6,0],[6,2],[2,2],[2,6],[0,6]]],20]]){
    const cells=fracturePlate(rings,123);
    assert.deepEqual(cells,fracturePlate(rings,123));
    assert.notDeepEqual(cells,fracturePlate(rings,345));
    assert.ok(Math.abs(cells.reduce((n,c)=>n+c.area,0)-area)<1e-5);
    if(rings.length>1)for(const c of cells)assert.ok(!pointInRing(0,0,c.p));
  }
});
test('supported facade sections release in sequence, spawn convex Rapier shards and clear on reset',async t=>{
  const ctx={scene:new Scene(),resources:createResourceRegistry(),getGroundY:()=>0,CFG:{}};
  const sim={time:0,ledger:{impacts:[],debris:[],entities:new Map()}};
  const d=sim.debris=await createDebris(ctx,sim);
  const spawn=d.spawn;
  let released=0;
  d.spawn=p=>{
    const ok=spawn(p);
    if(ok && p.hull)released+=p.massKg;
    return ok;
  };
  const falls=createCollapses(ctx,sim);
  t.after(()=>{falls.reset();d.dispose();});
  const entity={id:'a',y0:0,y1:36,rings:[square(6)]};
  const r={id:'a',entity,state:4,cutY:0,seed:99,graph:{masks:[0,31,4,31],failedAt:0},material:'concrete',facing:'concrete',pressure:.8,pitch:3.4,dx:1,dz:0,arch:{}};
  falls.release(r,36,{x:-16,z:0,seed:3});
  sim.ledger.entities.set('a',r);
  const [lower,upper]=falls.bodies;
  assert.equal(lower.top,upper.cut);
  assert.equal(upper.top,36);
  for(const b of [lower,upper]){
    const levels=new Set(b.plate.cells.map(c=>c.h+b.cut));
    assert.equal(levels.size,1);
    const floor=[...levels][0]/r.pitch;
    assert.ok(Math.abs(floor-Math.round(floor))<1e-6);
  }
  const tick=()=>{sim.time+=1/60; falls.step(1/60); d.step(1/60); falls.render(); d.render(1);};
  tick();
  assert.ok(lower.t>0 && upper.t===0);
  let hulls=0;
  for(let i=0;i<90;i++)tick();
  const {world,R}=d.getPhysicsWorld();
  world.forEachCollider(c=>{if(c.shapeType()===R.ShapeType.ConvexPolyhedron)hulls++;});
  assert.ok(hulls>0);
  assert.ok(released>0);
  assert.ok(Math.abs(lower.initialMassKg+upper.initialMassKg-lower.massKg-upper.massKg-released)<1e-6);
  const batch=ctx.scene.getObjectByName('fractured-floor-plates');
  assert.ok(batch.instanceCount>1);
  for(let i=0;i<600;i++)tick();
  assert.equal(falls.bodies.length,0);
  falls.reset();d.reset();
  assert.equal(batch.parent,null);
});
test('contact marks require an injury, follow slope, dry and recycle',()=>{
  const ctx={scene:new Scene(),getGroundY:x=>x*.1,CFG:{mobileLite:true}};
  const marks=createContactMarks(ctx);
  const h={x:0,y:0,z:0,_impactDose:.8,_contactVx:9};
  marks.stamp(h,0);
  assert.equal(ctx.scene.children.length,0);
  h._injuryZone='legs';
  for(let i=0;i<100;i++)marks.stamp(h,0);
  const mesh=ctx.scene.children[0];
  assert.equal(mesh.count,80);
  assert.ok(mesh.instanceMatrix.array[1]>0);
  const red=mesh.instanceColor.array[0];
  marks.age(70);
  assert.ok(mesh.instanceColor.array[0]<red);
  marks.reset(); assert.equal(mesh.count,0);
  marks.dispose(); assert.equal(mesh.parent,null);
});

import {fractureGeometry} from '../src/disaster/fracture-geometry.js';
test('the settled surface of a large collapsed block depends on which end was struck',()=>{
  const entity={y0:0,y1:13,rings:[[[-42,-12],[42,-12],[42,12],[-42,12]]]};
  const record={entity,state:4,material:'concrete',seed:43,cutY:0,dx:1,dz:0,floors:4,pitch:3.25,contactZ:0};
  const deck=contactX=>fractureGeometry({...record,contactX},()=>0,2).positions;
  const left=deck(-42),right=deck(42);
  assert.deepEqual(left,deck(-42));
  assert.equal(left.length,right.length);
  let tilted=0;
  for(let i=0;i<left.length;i+=3){
    if(left[i]<-24 && left[i+1]<right[i+1])tilted++;
    if(left[i]>24 && left[i+1]>right[i+1])tilted++;
  }
  assert.ok(tilted>50);
});
