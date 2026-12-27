import test from 'node:test';
import assert from 'node:assert/strict';
import {matchConflicts} from '../scripts/e2e/junction-conflicts.mjs';

test('continuous lane checks use local incoming and outgoing tangents without inventing a turn',()=>{
  const probe={from:'a',to:'a',type:'moto',x:0,z:0,incoming:[1,0],outgoing:[0,1]};
  const pl={p:[[-8,0],[0,0],[0,8]],c:[0,8,16],L:16,
    at:s=>s<8?[s-8,0,1,0]:[0,s-8,0,1]};
  const graph={EDGES:[{r:{id:'a'},i:1,pl,out:[]}],canUseEdge:()=>true};
  const check=()=>matchConflicts([probe],graph).counts.moto;
  assert.equal(check().interior,1);
  probe.x=1;
  assert.equal(check().unmatched,1);
  probe.x=0;
  probe.outgoing=[0,-1];
  assert.equal(check().unmatched,1);
});

test('runtime conflict matching requires both local tangents, deck, access and a unique directed transition',()=>{
  const probe={from:'a',to:'b',type:'car',x:0,z:0,incoming:[1,0],outgoing:[0,1]};
  const edge=(id,i,p)=>({r:{id},i,pl:{L:10,at:()=>p},out:[]});
  const a=edge('a',1,[0,0,1,0]),b=edge('b',2,[0,0,0,1]);
  a.out=[b];
  const graph={EDGES:[a,b],canUseEdge:(_,e)=>!e.closed,
    plannedTurn:Object.assign((_,type,e,n)=>!n.banned,{initial:()=>0})};
  const check=()=>matchConflicts([probe],graph).details[0].status;
  assert.equal(check(),'eligible');
  b.banned=true;
  assert.equal(check(),'restricted');
  b.banned=false;
  a.closed=true;
  assert.equal(check(),'restricted');
  a.closed=false;
  b.r.br=1;
  assert.equal(check(),'unmatched');
  b.r.br=0;
  a.out.push(edge('b',3,[0,0,0,-1]),edge('b',4,[1,0,0,1]));
  assert.equal(check(),'eligible');
  a.out.push(edge('b',5,[0,0,0,1]));
  assert.equal(check(),'ambiguous');
  probe.incoming=[-1,0];
  assert.equal(check(),'unmatched');
});
