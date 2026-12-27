import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { BufferAttribute } from 'three';
import { createParkingAnchors,parkVehicle,blockedHIParking,createParkedGrid } from '../src/sim/parked-cars.js';
import { ensureWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';
import { intersectsHIIsland,intersectsHIIslandDisc } from '../src/world/hi-island-keepout.js';
import { CellGeometryBuilder,preparePrimitiveTemplates } from '../src/world/buildings/place-streamer.js';
import { createExtraArchGeometries } from '../src/world/buildings/arch-primitives.js';
import { buildVehicleGeometries } from '../src/sim/traffic-models.js';
import { initMath } from '../src/core/math.js';

const island=[-494,1257],apron=[-494,1300],edge=[-494,1307.8];
for(const suffix of ['', '-canonical']) {
  const raw=JSON.parse(gunzipSync(readFileSync('public/compiled/world'+suffix+'.json.gz')));
  const rec=id=>raw.find(r=>r.id===id);
  const mk=()=>({Qd:raw[0].q,state:{HIREC:rec('r4633700')},WORLD_ANCHORS:{}});
  const parking=rec('w203858825'),lane=rec('w1075646689');
  const points=r=>Array.from({length:r.length/2},(_,i)=>[raw[0].q*r[2*i],raw[0].q*r[2*i+1]]);
  const surveyLot=points(parking.r[0]).reduce((a,p,i,v)=>a.map((n,k)=>n+p[k]/v.length),[0,0]);
  test('full island with dry apron, rotated bumper and live primary road controls '+suffix,()=>{
    const ctx=mk(),basin={...ctx,state:{HIREC:rec('w48128485')}};
    assert.equal(parking.t,'pa');assert.equal(lane.c,'primary');
    assert.equal(intersectsHIIsland(basin,...island),true);
    assert.equal(intersectsHIIsland(basin,...apron),false);
    assert.equal(intersectsHIIsland(ctx,...apron),true);
    assert.equal(intersectsHIIsland(ctx,...edge),false);
    assert.equal(intersectsHIIslandDisc(ctx,...edge,2),true);
    assert.equal(blockedHIParking(ctx,...edge,Math.PI/2),true);
    assert.equal(blockedHIParking(ctx,...edge,0),false);
    assert.equal(blockedHIParking(ctx,...surveyLot,0),false);
    for(const p of points(lane.p))assert.equal(intersectsHIIsland(ctx,...p),false);
  });
  test('session, authored raw lists, sim bays and fresh grid cannot emit on the island '+suffix,()=>{
    const ctx=mk(),a=ctx.WORLD_ANCHORS.parkedVehicles=createParkingAnchors(ctx),r=ensureWorldSimRegistry(ctx);
    for(const p of [island,apron,edge]) {
      // A handled placement must not signal the retail kits to bake a car instead.
      assert.equal(parkVehicle(ctx,...p,Math.PI/2,.14,'car'),true);
      parkVehicle(ctx,...p,Math.PI/2,.14,'car',null,{occupied:false});
      assert.equal(a.push({x:p[0],z:p[1],yaw:Math.PI/2,kind:'car'}),0);
      assert.equal(r.emitParkingBay({id:'bad',x:p[0],z:p[1],yaw:Math.PI/2,occupied:false}),null);
    }
    parkVehicle(ctx,...surveyLot,0);
    parkVehicle(ctx,...surveyLot,0); // stays deduplicated
    assert.equal(a.length,1);assert.equal(r.parkingBays.length,1);assert.equal(r.parkingBays[0].bayIdx,0);
    a.push({x:apron[0],z:apron[1],kind:'motoOjol'},{x:edge[0],z:edge[1],yaw:0,kind:'car'});
    assert.equal(a.length,2);assert.equal(a[1].z,edge[1]);assert.equal(a[0].x,surveyLot[0]);
    assert.deepEqual([...createParkedGrid()(a).values()].flat().map(v=>v.z),[surveyLot[1],edge[1]]);
  });
  test('streamed and macro merged real vehicle template not in apron or basin '+suffix,()=>{
    const ctx=mk(),geos=createExtraArchGeometries(),keys=['parkedCar','motoPark','motoSingle'];
    const pre=preparePrimitiveTemplates(Object.fromEntries(keys.map(k=>[k,geos[k]])),{},new Set(),{}, {tier:1});
    for(const b of [new CellGeometryBuilder(pre,ctx),new CellGeometryBuilder(pre,null,ctx)]) {
      for(const k of keys)for(const p of [island,apron])b.addPrim(k,p[0],0,p[1],.23,1,1,1,[1,1,1]);
      const count=()=>b.queues.reduce((n,q)=>n+q.len/11,0); assert.equal(count(),0);
      for(const k of keys)b.addPrim(k,surveyLot[0],0,surveyLot[1],.23,1,1,1,[1,1,1]);
      assert.equal(count(),3);
    }
  });
}
test('parked envelopes cover the actual native vehicle meshes and their LODs',()=>{
  const math={};initMath(math);
  const models=buildVehicleGeometries({colorize:math.colorize,fillAttr(g,n,s,v){
    const d=new Float32Array(g.attributes.position.count*s);for(let i=0;i<d.length;i+=s)d.set(v,i);
    g.setAttribute(n,new BufferAttribute(d,s));
  }});
  for(const k of ['car','hatch','suv','pickup','mpvLux','sedan','evMicro','patwal','taxi','boxvan','ambulance','mikro','motoParked','bajaj','truck','truckFire','busSingle']){
    assert.ok(models[k]);let hx=0,hz=0;
    for(const key of [k,'_'+k+'Box','_'+k+'Far']){
      const g=models[key];if(!g)continue;g.computeBoundingBox();
      hx=Math.max(hx,-g.boundingBox.min.x,g.boundingBox.max.x);hz=Math.max(hz,-g.boundingBox.min.z,g.boundingBox.max.z);
    }
    const xz=delta=>({Qd:1,state:{HIREC:{r:[[delta,-30,delta+1,-30,delta+1,30,delta,30]]}}});
    assert.ok(blockedHIParking(xz(hx),0,0,0,k),k+' bumper');
    assert.ok(blockedHIParking(xz(hz),0,0,Math.PI/2,k),k+' flank');
  }
});
