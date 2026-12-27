import test from 'node:test';
import assert from 'node:assert/strict';
import {topology} from '../scripts/world-compiler/curation.mjs';
import {compileCorridors,surfaceArea} from '../scripts/world-compiler/corridors.mjs';
import {junctionIndex,armsAt,checkTurn,findTurn,pavementPieces,footprintIndex} from '../scripts/world-compiler/junction-clearance.mjs';

function buildingFixture(r,extra={}){
  const inventory=[{index:1,id:'w42',k:'b',expected:'rev',status:'Conflicting'}];
  const world=[{q:.5},{id:'w42',k:'b',r,...extra}];
  return [{inventory,q:.5,report:{buildings:1}},world,{revisions:[null,'rev']}];
}
test('footprint checks preserve courtyards and distinguish touching from entering a wall',()=>{
  const data=buildingFixture([[-40,-40,40,-40,40,40,-40,40],[-8,-8,-8,8,8,8,8,-8]],{mh:4});
  const hit=footprintIndex(...data);
  const square=x=>[[x,-1],[x+2,-1],[x+2,1],[x,1]];
  assert.equal(hit(square(2)),null);
  assert.equal(hit(square(-22)),null);
  assert.deepEqual(hit(square(-21.999)),{id:'w42',index:1,status:'Conflicting',vertical:true});
  assert.equal(hit(square(3)).id,'w42');
  data[2].revisions[1]='new';
  assert.throws(()=>footprintIndex(...data),/Stale/);
  data[0].inventory=[];
  assert.throws(()=>footprintIndex(...data),/Incomplete/);
});
test('overlapping parent and part with the same ID retain independent evidence for every fitted arc',()=>{
  const data=buildingFixture([[-24,-10,24,-10,24,24,-24,24]]);
  const [snapshot,world,coverage]=data;
  world[1].hp=1;
  world.push({...world[1],k:'p',pid:'w42',mh:7});
  coverage.revisions.push('part');
  snapshot.inventory.push({k:'p',index:2,id:'w42',expected:'part'});
  const local=fixture([[-35,0,0,0],[0,0,0,35],[0,0,35,0]].map(p=>({p})));
  local.contact=footprintIndex(...data);
  const turn=findTurn(local,local.arms[0],local.arms[1],'car');
  assert.ok(turn.fits>1);
  assert.deepEqual(turn.contacts.map(c=>[c.index,c.vertical,c.fits]),[[1,false,turn.fits],[2,true,turn.fits]]);
  snapshot.inventory.pop();
  assert.throws(()=>footprintIndex(...data),/Incomplete/);
});
test('a building inside the swept body blocks pavement approval, with a clear alternate radius preferred',()=>{
  const local=fixture([[-35,0,0,0],[0,0,0,35],[0,0,35,0]].map(p=>({p})));
  const [a,b]=local.arms;
  assert.equal(findTurn(local,a,b,'car').status,'contained');
  local.contact=footprintIndex(...buildingFixture([[-24,-10,24,-10,24,24,-24,24]]));
  const review=findTurn(local,a,b,'car');
  assert.equal(review.status,'footprintReview');
  assert.equal(review.obstacle.index,1);
  local.contact=footprintIndex(...buildingFixture([[-3,2,-2,2,-2,3,-3,3]]));
  assert.equal(checkTurn(local,a,b,0,0,'car'),'footprintReview');
  assert.equal(checkTurn(local,a,b,0,0,'car',2),'contained');
  const stats={alternate:0,refined:0};
  const turn=findTurn(local,{...a,offsets:[0]},{...b,offsets:[0]},'car',stats);
  assert.equal(turn.status,'contained');
  assert.ok(turn.factor>1);
  assert.equal(stats.alternate,1);
});

test('partitioned pavement preserves islands, holes, disconnected regions and complete clipping',()=>{
  const square=[[-4,-4],[4,-4],[4,4],[-4,4],[-4,-4]];
  const island=[[-2,0],[-1,1],[0,0],[-1,-1]];
  const pavement=[[square,island],[[[5,0],[7,0],[7,2]]]];
  const pieces=pavementPieces({pavement});
  assert.equal(surfaceArea(pieces.map(p=>[p])),surfaceArea(pavement));
  assert.deepEqual(pavementPieces({p:square,pavement:[]}),[]);
  const local=fixture([[-35,0,0,0],[0,0,0,35],[0,0,35,0]].map(p=>({p})));
  const [a,b]=local.arms;
  assert.equal(checkTurn(local,a,b,0,0,'car'),'contained');
  local.patches.splice(-1,1,...pieces);
  assert.equal(checkTurn(local,a,b,0,0,'car'),'outside');
  assert.throws(()=>junctionIndex({report:{pavement:{errors:[{}]}}}),/Incomplete/);
});

function fixture(rows,type='car'){
  const graph=topology([{q:1},...rows.map((r,id)=>({k:'r',id:`w${id}`,w:8,c:'primary',o:1,...r}))]);
  const node=graph.nodes.findIndex(n=>n.x===0 && n.z===0);
  return armsAt(junctionIndex({graph,atlas:compileCorridors(graph)}),node,type);
}
test('turns use entire envelope and reject a gap between two otherwise usable arms',()=>{
  for(const sign of [-1,1]){
    const rows=[{p:[-35,0,0,0]},{p:[0,0,0,sign*35]}];
    const local=fixture([...rows,{p:[0,0,35,0]}]);
    const [a,b]=local.arms;
    assert.equal(checkTurn(local,a,b,0,0,'car'),'contained');
    assert.equal(checkTurn({...local,patches:local.patches.slice(0,2)},a,b,0,0,'car'),'outside');
    const narrow=fixture([...rows,{p:[0,0,35,0]}].map(row=>({...row,w:3.4})));
    const bevel=fixture(rows);
    assert.equal(checkTurn(bevel,...bevel.arms,0,0,'car'),'outside');
    assert.equal(checkTurn(bevel,...bevel.arms,0,0,'car',1.25),'contained');
    assert.equal(findTurn(bevel,...bevel.arms,'car').status,'contained');
    assert.equal(checkTurn(narrow,narrow.arms[0],narrow.arms[1],0,0,'car'),'outside');
  }
});
test('short approach is unresolved for bus; collinear subdivision preserves clearance',()=>{
  const local=fixture([{p:[-10,0,0,0]},{p:[0,0,0,10]}],'bus');
  assert.equal(checkTurn(local,...local.arms,0,0,'bus'),'needsContinuation');
  const split=fixture([{p:[-35,0,-2,0,0,0]},{p:[0,0,0,3,0,35]}]);
  assert.equal(checkTurn(split,...split.arms,0,0,'car'),'contained');
});
test('a turn can start on a preceding tangent but cannot extend past a branch',()=>{
  const rows=[[-35,2,-2,0,0,0],[0,0,0,3,2,35],[0,0,35,0]].map(p=>({p}));
  const local=fixture(rows),[a,b]=local.arms;
  assert.equal(checkTurn(local,a,b,2,2,'car'),'needsContinuation');
  const result=findTurn(local,a,b,'car');
  assert.equal(result.status,'contained');
  assert.deepEqual(result.tangentEdges,[0,2]);
  const split=fixture([...rows,{p:[-2,0,-2,-12]}]);
  assert.equal(split.arms[0].available,2);
  assert.equal(split.arms[0].bends,undefined);
});
test('stairs, paths, private driveways and bridges cannot supply car junction width',()=>{
  const l=fixture([{p:[-30,0,0,0]},{p:[0,0,0,30]},{p:[0,0,30,0],access:'private'},
    {p:[0,0,0,-30],c:'steps'},{p:[0,0,8,9],c:'footway'},{p:[0,0,30,5],br:1}]);
  assert.equal(l.arms.length,2);
  assert.equal(l.arms[0].outgoing,false);
  assert.equal(l.arms[1].incoming,false);
  assert.equal(findTurn(l,l.arms[1],l.arms[0],'car').status,'direction');
  assert.equal(findTurn(l,...l.arms,'car').status,'partialPavement');
});
test('a wider legal steering radius can retain a movement without widening pavement',()=>{
  const local=fixture([[-35,0,0,0],[0,0,6,30],[0,0,35,0]].map(p=>({p,w:4})));
  const [a,b]=local.arms;
  assert.equal(checkTurn(local,a,b,0,0,'car'),'outside');
  assert.throws(()=>checkTurn(local,a,b,0,0,'car',.9),/steering/);
  assert.deepEqual(findTurn(local,a,b,'car'),{status:'contained',start:0,end:0,factor:1.25});
});
