import test from 'node:test';
import assert from 'node:assert/strict';
import {firePlume,fireDomain,feedFireDomain,fireSources,advectFlame} from '../src/disaster/fire-plume.js';

function burn(extra={}){
  const p={age:2,life:90,radius:4,seed:.25,wx:1,wz:0,rain:0,x:3,y:6,z:8,intensity:1,...extra};
  firePlume(p,'concrete');
  return p;
}
test('fire follows a falling facade through rotation, sideways slip and capture',()=>{
  const p=burn(),body={px:4,pz:0,dx:1,dz:0,theta:Math.PI/2,shift:3,cut:8,drop:2,floor:0};
  const anchor={body,x:1,y:18,z:2};
  assert.ok(advectFlame(p,anchor));
  assert.equal(p.x,17);
  assert.ok(Math.abs(p.y-9)<1e-7);
  assert.equal(p.z,2);
  body.capturedBy=0;
  assert.equal(advectFlame(p,anchor),false);
});
test('wind flattens flames; fuel, rain and burn age change lift and soot',()=>{
  const hot=burn(),oil=burn({fuelKind:'vehicle'}),wet=burn({rain:1,intensity:.35});
  assert.ok(oil.lift<hot.lift && oil.soot>hot.soot);
  assert.ok(wet.capH<hot.capH && wet.lift<hot.lift);
  assert.ok(burn({wx:9}).flameHeight<hot.flameHeight);
  assert.ok(burn({age:87}).heat<hot.heat);
});
test('one domain admits the strongest local fires, updates moving fuel, then cools without fresh injection',()=>{
  const a=burn(),b=burn({radius:2}),c=burn({radius:6}),d=burn({x:400});
  const f=fireDomain(a,0);
  feedFireDomain(f,[a,b,c,d],2,1);
  assert.deepEqual(f.sources,[c,a]);
  assert.ok(!b.frida && !d.frida);
  const out=[{},{}],grid={nx:96,ny:32};
  assert.equal(fireSources(f,out,grid),2);
  const y=out[0].y;
  c.y+=4;c.z-=2;
  fireSources(f,out,grid);
  assert.equal(out[0].y,y+4);
  assert.equal(out[0].z,-2);
  feedFireDomain(f,[],2,2);
  assert.equal(fireSources(f,out,grid),0);
  assert.equal(f.stopAt,7);
});
