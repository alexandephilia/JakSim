import test from 'node:test';
import assert from 'node:assert/strict';
import {derailConsist,stepConsist} from '../src/disaster/rail-consist.js';

function consist(count=2){
  const train={_wreck:{event:{x:0,z:1}},v:0};
  derailConsist(train,count,(_,i,p)=>{
    p.set([0-20*i,10.4,0,0]);
    return true;
  },()=>0);
  return train._wreck.cars;
}

test('couplers transfer momentum, break under tension and never rejoin',()=>{
  const cars=consist(),[a,b]=cars;
  a.vx=4; a.y=b.y=14;
  const step=()=>stepConsist(cars,1/60,()=>0,()=>false,1);
  step();
  assert.ok(b.vx>0 && Math.abs(a.vx+b.vx-4)<1e-8);
  a.vx=20;
  step();
  assert.ok(b.coupler.broken);
  a.vx=3; b.vx=0;
  step();
  assert.equal(b.vx,0);
});

test('losing one bogie pitches the carriage, losing both drops it onto terrain',()=>{
  const cars=consist(1),[a]=cars;
  for(let i=0;i<20;i++) stepConsist(cars,1/60,()=>0,x=>x>0,i);
  assert.ok(a.pitch<0);
  for(let i=0;i<600;i++) stepConsist(cars,1/60,()=>0,()=>true,i);
  assert.ok(Math.abs(a.y-.22)<.08,`sill height ${a.y}`);
  assert.ok(Math.abs(a.pitch)<.02);
  assert.ok(a._settled);
});

test('rift owns captured car and breaks the adjacent connection even for owner zero',()=>{
  const cars=consist(),[a,b]=cars;
  a.capturedBy=0;
  a.vx=14;
  stepConsist(cars,1/60,()=>0,()=>true,1);
  assert.equal(a.x,0);
  assert.ok(b.coupler.broken);
  assert.ok(b.vy<0);
});
