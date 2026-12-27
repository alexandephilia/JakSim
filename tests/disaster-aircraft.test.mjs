import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from '../src/disaster/simulation.js';

function fixture(){
  const jet={x:0,y:320,z:0,ang:0,v:51};
  const heli={x:0,y:160,z:0,cx:-500,cz:0,rx:500,rz:300,w:.05};
  const ctx={state:{},AIR_JETS:[jet],AIR_HELIS:[heli],getGroundY:()=>0,
    analyticalPicker:{setSupportedHeight(){}}};
  const s=createSimulation(ctx), fragments=[];
  s.install('terrain',{});
  s.install('debris',{spawn(p){fragments.push(p);return true;}});
  return {s,jet,heli,fragments};
}
test('flight altitude delays front arrival; one breakup per aircraft until reset',()=>{
  const {s,jet,heli,fragments}=fixture();
  s.inside=()=>true;
  assert.ok(s.launch('regional',{x:0,y:0,z:0},17));
  s.advanceFrame(1/60);
  assert.equal(s.ledger.aircraft.size,0);
  s.advanceFrame(.1);
  assert.ok(s.ledger.aircraft.has(heli));
  assert.ok(!s.ledger.aircraft.has(jet));
  s.advanceFrame(1);
  assert.equal(s.ledger.aircraft.size,2);
  assert.equal(fragments.length,10);
  assert.equal(fragments.filter(p=>p.entityId==='jet:0').length,5);
  assert.ok(fragments.every(p=>Number.isFinite(p.vx+p.vz+p.y+p.angle)));
  s.reset();
  assert.equal(s.ledger.aircraft.size,0);
});
test('ground-level pull cannot tear a plane outside the vertical reach',()=>{
  const {s,jet,heli}=fixture();
  s.ledger.launches.push({});
  s.gravityWells.push({x:0,y:0,z:0,active:true,strength:1,pullRadius:120});
  s.advanceFrame(.05);
  assert.equal(s.ledger.aircraft.size,0);
  heli.yCur=55;
  s.advanceFrame(.05);
  assert.ok(s.ledger.aircraft.has(heli));
  assert.ok(!s.ledger.aircraft.has(jet));
});
