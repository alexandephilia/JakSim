import test from 'node:test';
import assert from 'node:assert/strict';
import {structureMass} from '../src/disaster/fracture-support.js';
import {angularImpulseScale} from '../src/disaster/collapse-view.js';
import {railImpulse,createRailDamage} from '../src/disaster/rail-damage.js';

test('courtyard removes load; mass and projected facade change angular response',()=>{
  const entity={x0:0,x1:20,z0:0,z1:10,y0:0,y1:20,rings:[
    [[0,0],[20,0],[20,10],[0,10]],[[5,2],[15,2],[15,7],[5,7]],
  ]};
  const massKg=structureMass(entity,'concrete',5);
  assert.equal(massKg,150*820*5);
  const r={entity,dx:0,dz:1,massKg};
  const k=angularImpulseScale(r,20,10);
  assert.ok(k<angularImpulseScale({...r,massKg:structureMass(entity,'timber',5)},20,10));
  assert.ok(k>angularImpulseScale({...r,dx:1,dz:0},20,10));
});
test('rail failure discriminates broadside, span length and deck mass',()=>{
  const span={x:0,z:0,ax:-2,bx:2,az:0,bz:0,pierSpacing:24,massPerM:9600};
  const side={x:0,z:10};
  assert.ok(railImpulse(span,side,.9)>.85);
  assert.ok(railImpulse(span,{x:10,z:0},.9)<.85);
  assert.ok(railImpulse({...span,pierSpacing:12},side,.9)<.85);
  assert.ok(railImpulse({...span,massPerM:12000},side,.9)<.85);
});
test('girder debris travels away from the source and carries a stable bay owner',()=>{
  for(const sign of [-1,1]){
    const debris=[];
    const ctx={RAILPL:[{viaduct:true,y:10,r:{id:'track'},pl:{L:24,at:s=>[s-12,0]}}]};
    const rd=createRailDamage(ctx,{pressure:()=>1.3,debris:{spawn:p=>debris.push(p)}});
    rd.impact({x:0,z:sign*12,crater:20});rd.step();
    assert.ok(debris.length>0 && debris.every(p=>p.vz*sign<0 && p.entityId.endsWith(':bay:0')));
  }
});
