import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingSection,sectionLoad,failureSeams,coupleSections} from '../src/disaster/building-joints.js';
import {storeyFrame} from '../src/disaster/storey-frame.js';
import {advanceBody} from '../src/disaster/collapse-view.js';
import {classify} from '../src/disaster/archetype.js';

const outline=[[0,0],[12,0],[12,8],[0,8]];
const entity={fid:0,y0:0,y1:72,rings:[outline]};
const record={entity,pressure:.7,graph:{masks:[31,31,0,31]},pitch:3,state:4};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);

test('off-centre atrium subtracts load and inertia independently of winding',()=>{
  const hole=[[1,2],[5,2],[5,6],[1,6]];
  for(const ring of [hole,hole.toReversed()]){
    const s=buildingSection([outline,ring]);
    close(s.area,80);close(s.x,6.6);close(s.z,4);
    close(s.xx, (96*12-16*16/12-96*16*9/80)/80);
    close(s.xz,0);
  }
});

test('actual floor boundaries respect the weak band, soft shopfront, dome and shaft roots',()=>{
  const seams=failureSeams(record,0,72,{},5);
  assert.equal(seams.length,3);
  assert.ok(seams.every(s=>s.y%3===0 && s.live===0));
  assert.equal(failureSeams({...record,arch:{soft:true}},0,12,{},2)[0].y,3);
  close(failureSeams({...record,arch:{kind:'dome'}},0,30,{},5)[0].y,15.6);
  for(const arch of [{section:.3,persist:true},{ensemble:true},{ground:true}]){
    assert.deepEqual(failureSeams({...record,arch},0,72,{},5),[]);
  }
  assert.deepEqual(failureSeams(record,0,72,{implode:true},5),[]);
  assert.deepEqual(failureSeams(record,0,72,{},1),[]);
});

test('same pressure: twice the mass halves travel, a high direct strike adds torque, fire adds no slide',()=>{
  function load(massKg,y,dx,e={}){
    const b={dx,dz:0,L:12,base:0,top:12,cut:0,pitch:3,px:6+6*dx,pz:4,cx:6,cz:4,
      massKg,omega:0,theta:0,mode:'pancake',t:0,vy:0,drop:0,maxTheta:.15,duration:3,w:12};
    sectionLoad(b,buildingSection(entity.rings),record,{fid:0,y,...e});
    advanceBody(b,1/60);
    return b;
  }
  const a=load(100000,10,1),b=load(200000,10,-1);
  close(a.shift,2*b.shift);
  assert.ok(a.shift*a.dx>0 && b.shift*b.dx<0);
  assert.ok(a.theta>load(100000,1,1).theta);
  assert.equal(load(100000,10,1,{thermalFailure:true}).shift,0);
});

test('yielding joint exchanges equal opposite momentum and stays broken after overload',()=>{
  const a={massKg:1000,inertia:5000,theta:0,omega:0,slideSpeed:12,shift:0,
    joint:{capacity:500,damage:0,broken:false}};
  const b={massKg:3000,inertia:20000,theta:0,omega:0,L:4,w:8,slideSpeed:0,shift:0};
  coupleSections(a,b,1/60);
  assert.ok(b.slideSpeed>0 && b.omega>0);
  close(a.massKg*a.slideSpeed+b.massKg*b.slideSpeed,12000);
  assert.ok(a.joint.broken);
  const v=a.slideSpeed;
  coupleSections(a,b,1/60);
  assert.equal(a.slideSpeed,v);
});

test('single-storey house, ruko and apartment frames keep their released mass under reversed hits',()=>{
  assert.equal(classify({typ:'ruko'},9,96),'frame');
  assert.equal(classify({t:'apartments'},36,500),'slab');
  for(const [kind,floors] of [['block',1],['frame',3],['slab',6]]){
    for(const dx of [-1,1]){
      const rec={typ:floors===1?'rumah':floors===3?'ruko':'apartments'};
      const r={...record,entity:{...entity,rec,y1:3*floors},arch:{kind},floors,dx,dz:0,
        material:'masonry',massKg:60000*floors};
      const hit={x:dx>0?0:12,z:4,tx:0,tz:1};
      const count=floors===1?9:7*floors;
      assert.equal(storeyFrame(r,hit,{},3*floors,count-1),undefined);
      const plan=storeyFrame(r,hit,{},3*floors,count);
      assert.equal(plan.parts.length,count);
      if(floors===1)assert.equal(plan.parts.filter(p=>p.role==='jamb').length,2);
      close(plan.parts.reduce((s,p)=>s+p.massKg,0),r.massKg);
      assert.ok(plan.parts.every(p=>p.vx*dx>0));
      assert.ok(plan.bonds.length>=3);
    }
  }
});
