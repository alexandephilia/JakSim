import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {junctionPins,roadPointKey,groundMotorWay,junctionArms,reconcilePrivateSeam,supportedGates} from '../src/world/junction-pins.js';
import {filletGroundRoad} from '../src/world/roads.js';

const host={id:'main',c:'primary',w:7,p:[-40,0,0,0,30,20]};
const branch={id:'access',c:'service',w:3,p:[0,0,0,-20]};
test('only a supported bidirectional private gate connects a public terminus to a private interior',()=>{
  const link=(p,r={})=>({r:{c:'service',w:3,...r},pl:{p,L:5}});
  const entry=link([[-20,0],[0,0]]);
  const yard=link([[5,-10],[5,0],[5,10]],{access:'private'});
  const gate=link([[0,0],[5,0]],{access:'private'});
  assert.deepEqual(supportedGates([entry,yard],[gate]),[gate]);
  const tertiary=link(yard.pl.p,{c:'tertiary'});
  const open=link(gate.pl.p,{w:3.5});
  assert.deepEqual(supportedGates([entry,tertiary],[open]),[]);
  assert.deepEqual(supportedGates([entry,yard],[open]),[]);
  assert.deepEqual(supportedGates([entry,tertiary],[gate]),[]);
  assert.deepEqual(supportedGates([entry,tertiary],[link(gate.pl.p,{w:3.5,motorcycle:'no'})]),[]);
  for(const changes of [{br:1},{o:1},{access:'yes'},{w:2},{motorcar:'no'},{accessConditional:{vehicle:'no'}}]){
    assert.deepEqual(supportedGates([entry,yard],[link(gate.pl.p,{...gate.r,...changes})]),[]);
  }
  assert.deepEqual(supportedGates([entry,{...yard,yfn:()=>0}],[gate]),[]);
  assert.deepEqual(supportedGates([yard],[gate]),[]);
  assert.deepEqual(supportedGates([entry,yard],[link([[0,0],[5,.1]],gate.r)]),[]);
});
test('the split private junction reconstructs canonical geometry and rejects stale or ambiguous sources',()=>{
  const load=s=>JSON.parse(gunzipSync(readFileSync(`public/compiled/world${s}.json.gz`)))
    .filter(r=>r.k==='r' && /^w(1041017508|104111268[34])(_w0)?$/.test(r.id));
  const core=load(''),canonical=load('-canonical'),before=structuredClone(core);
  const result=reconcilePrivateSeam(core,.5);
  assert.deepEqual(core,before);
  assert.equal(result.length,4);
  assert.equal(reconcilePrivateSeam(result,.5),result);
  for(const r of canonical){
    const pieces=result.filter(p=>p.id===r.id || p.id===r.id+'_w0').reverse();
    assert.ok(pieces.every(p=>p.access===r.access));
    assert.deepEqual(pieces.flatMap((p,i)=>i?p.p.slice(2):p.p),r.p);
  }
  const duplicate=[...core,core[0]];
  assert.equal(reconcilePrivateSeam(duplicate,.5),duplicate);
  core[0].p[0]++;
  assert.equal(reconcilePrivateSeam(core,.5),core);
});
test('pin only true shared motor vertices and preserve both interior directions',()=>{
  for(const extra of [{c:'steps'},{c:'path'},{br:1},{tn:1},{ly:2},{rp:1},{p:[1,0,1,-20]},
    {p:[0,-20,0,20]},{p:[0,0,-40,0]}]){
    assert.equal(junctionPins([host,{...branch,...extra}],.5).size,0);
  }
  const pins=junctionPins([host,branch],.5);
  assert.equal(pins.size,1);
  for(const mobile of [true,false]){
    const points=filletGroundRoad(host,[[-20,0],[0,0],[15,10]],mobile,pins);
    assert.deepEqual(points,[[-20,0],[0,0],[15,10]]);
    assert.deepEqual(junctionArms(points,pins),[[0,1],[2,1],[1,0],[1,2]]);
  }
});

for(const suffix of ['','-canonical'])test(`all interior motor junction pins survive smoothing in ${suffix||'core'}`,t=>{
  const rows=JSON.parse(gunzipSync(readFileSync(`public/compiled/world${suffix}.json.gz`)));
  const q=rows[0].q,roads=rows.filter(r=>r.k==='r' && groundMotorWay(r)),pins=junctionPins(roads,q);
  let tested=0,lost=0;
  for(const r of roads){
    const points=[];
    for(let i=0;i<r.p.length;i+=2)points.push([r.p[i]*q,r.p[i+1]*q]);
    const keys=points.slice(1,-1).map(roadPointKey).filter(k=>pins.has(k));
    if(!keys.length)continue;
    const base=new Set(filletGroundRoad(r,points,false).map(roadPointKey));
    tested+=keys.length;
    lost+=keys.filter(k=>!base.has(k)).length;
    for(const mobile of [false,true]){
      const result=new Set(filletGroundRoad(r,points,mobile,pins).map(roadPointKey));
      for(const key of keys)assert.ok(result.has(key),`${r.id}: ${key}`);
    }
  }
  assert.ok(tested>0);
  t.diagnostic(JSON.stringify({tested,baselineLoss:lost,pilotLoss:0}));
});
