import test from 'node:test';
import assert from 'node:assert/strict';
import {turnSchedule,turnActive,routeRestrictions} from '../src/sim/spatial/turn-schedule.js';
import {topology} from '../scripts/world-compiler/curation.mjs';
import {corridorAudit,compileCorridors,partitionPavement,surfaceArea} from '../scripts/world-compiler/corridors.mjs';
const head={q:1};
const way=(id,p,other={})=>({k:'r',c:'primary',w:4,id,p,...other});
const chain={id:'r9',from:'w1',via:'w2',to:'w4',kind:'no_u_turn',unresolved:true,viaMembers:['w2','w3'],sourceRules:{restriction:'no_u_turn'}};
const timed={from:'w1',to:'w2',via:'n24',viaXZ:[10,0],kind:null,unresolved:true,viaMembers:['n24'],
  sourceRules:{'restriction:conditional':'no_right_turn @ (Mo-Fr 06:00-10:00;16:00-21:00;PH off)'}};
const ways=[way('w1',[0,0,10,0]),way('w2',[10,0,10,5,10,10]),way('w3',[10,10,5,10]),way('w4',[5,10,0,10])];

test('directed multi-way rules use every member and respect an intermediate reversal',()=>{
  const rules={k:'turnRest',d:[chain,timed]};
  const g=topology([head,...ways,rules]);
  assert.equal(g.turns[0].viaEdges.length,3);
  assert.equal(g.turns[1].node,1);
  assert.equal(g.turns[1].kind,'no_right_turn');
  assert.ok(g.turns.every(t=>!t.unresolved));
  const bad=topology([head,...ways.slice(0,2),{...ways[2],o:-1},ways[3],rules]);
  assert.equal(bad.turns[0].reviewReason,'wrong-direction');
  assert.ok(chain.unresolved);
});

test('only actual committed history restricts the final movement',()=>{
  const policy=routeRestrictions([chain]);
  const [a,b,c,d]=ways.map(r=>({r})),v={type:'car',e:a};
  for(const next of [b,{r:b.r},c]){
    assert.ok(policy.allows(v,next,8,0));
    policy.commit(v,next);v.e=next;
  }
  assert.equal(policy.allows(v,d,8,0),false);
  assert.equal(policy.allows({e:c,type:'car'},d,8,0),true);
  assert.equal(policy.allows(v,a,8,0),true);
});

test('timed turns respect Friday, Sunday, holidays, minute boundaries and local junctions',()=>{
  const policy=routeRestrictions([timed]),v={type:'car',e:{r:ways[0],pl:{L:10,at:()=>[10,0]}}};
  const ok=(hour,day,ph)=>policy.allows(v,{r:ways[1]},hour,day,ph);
  assert.equal(ok(6,4),false);assert.ok(ok(10,4));assert.ok(ok(8,6));assert.ok(ok(8,3,true));
  assert.equal(ok(16.5,3),false);
  v.e.pl.at=()=>[19,0];assert.ok(ok(8,3));
  const s=turnSchedule('no_left_turn @ (Mo-Fr 19:00-23:00; Sa-Su,PH 16:00-23:00)');
  assert.ok(turnActive(s,17,5));assert.ok(turnActive(s,17,1,true));assert.ok(!turnActive(s,17,1));
  assert.equal(turnSchedule('no_right_turn @ (sunrise-sunset)'),null);
});

test('exact road area accounts for unsampled crossings, courtyards and decks',()=>{
  const world=[head,way('w1',[-10,0,10,0]),way('w2',[0,-10,0,0,0,10],{br:1,ly:1}),
    {k:'b',id:'b',r:[[-8,-5,8,-5,8,5,-8,5],[-2,-3,2,-3,2,3,-2,3]]}];
  const g=topology(world),atlas=compileCorridors(g);
  const audit=corridorAudit(world,[{k:'b',id:'b',index:3}],g,atlas);
  assert.equal(audit.reviews[0].area,48);
  assert.deepEqual(audit.reviews[0].ways,['w1']);
  assert.equal(audit.report.additional,1);
  assert.equal(audit.errors.length,0);
});

test('crossroads own a separate junction and overlapping roads are counted once',()=>{
  const world=[head,way('w1',[-8,0,0,0,8,0]),way('w2',[0,-8,0,0,0,8]),way('w3',[0,0,8,0]),
    {k:'b',id:'b',r:[[-8,-8,8,-8,8,8,-8,8]]}];
  const g=topology(world),a=compileCorridors(g);
  assert.equal(surfaceArea([[a.junctions[0].p]]),16);
  assert.equal(corridorAudit(world,[{k:'b',id:'b',index:4}],g,a).reviews[0].area,112);
});

test('each physical patch has one owner even across a duplicate and a projected crossing',()=>{
  const g=topology([head,way('w1',[-8,0,8,0]),way('w2',[0,-8,0,8]),way('w3',[0,-8,0,8]),
    way('w4',[-8,0,8,0],{br:1,ly:1})]);
  const atlas=compileCorridors(g),report=partitionPavement(g,atlas);
  assert.deepEqual(report.errors,[]);
  assert.equal(report.shared,1);
  assert.equal(g.nodes.length,6);
  assert.equal([...atlas.surfaces,...atlas.junctions].reduce((n,v)=>n+surfaceArea(v.pavement??[[v.p]]),0),112+64);
});
test('one metre alley remains walkable, private drive keeps access and busway rejects cars',()=>{
  const g=topology([head,way('w1',[0,0,20,0],{w:1,c:'living_street'}),
    way('w2',[0,0,0,10],{access:'private',w:4}),way('w3',[0,10,20,10],{c:'busway',o:1})]);
  const a=compileCorridors(g);
  assert.deepEqual(a.lanes[0].types,[]);assert.ok(a.lanes[0].foot);
  assert.equal(a.access[1].car,'private');assert.equal(a.lanes[1].shared,true);
  assert.ok(a.lanes[2].types.includes('bus'));assert.ok(!a.lanes[2].types.includes('car'));
});

import {clearParallelOverlappingLanes} from '../src/sim/vehicle-spatial-physics.js';
test('outer lane stays on the carriageway side of a parallel busway across survey drift',()=>{
  class Line {
    constructor(p){this.p=p;this.L=40;this.c=[0,20,40];}
  }
  const lane=(a,b,c)=>new Line([[a,0],[b,20],[c,40]]);
  const bus={i:0,bus:true,_roadIdx:1,a:0,b:1,yA:0,yB:0,lanes:[lane(0,0,0)]};
  const road={i:1,_roadIdx:2,a:2,b:3,yA:0,yB:0,r:{w:12},
    lanes:[lane(8,8,8),lane(.5,-.5,.5)],laneOffs:[4,-4]};
  clearParallelOverlappingLanes([bus,road],Line);
  assert.ok(road.lanes[1].p.every(([x])=>x>0));
  const deck={...road,yA:9,yB:9,lanes:[lane(8,8,8),lane(.5,-.5,.5)]};
  clearParallelOverlappingLanes([bus,deck],Line);
  assert.equal(deck.lanes[1].p[1][0],-.5);
});

test('approach audit distinguishes lane clearance, disjoint wings, shared lanes and a bridge',()=>{
  const world=[head,way('w1',[-10,0,10,0]),way('w2',[-10,0,10,0],{br:1,ly:1,y:6}),
    {k:'b',id:'kerb',r:[[-8,1.8,-6,1.8,-6,3,-8,3]]},
    {k:'b',id:'car',r:[[-5,.7,-2,.7,-2,3,-5,3]]},
    {k:'b',id:'gate',r:[[0,-3,8,-3,8,3,0,3,0,1.7,6,1.7,6,-1.7,0,-1.7]]}];
  const g=topology(world),atlas=compileCorridors(g);
  const inventory=world.slice(3).map((r,i)=>({id:r.id,index:i+3,k:'b'}));
  const result=corridorAudit(world,inventory,g,atlas);
  const [kerb,car,gate]=result.reviews;
  assert.deepEqual(kerb.contacts,[]);
  assert.equal(car.contacts.length,1);
  assert.ok(car.contacts[0].modes.includes('car'));
  assert.ok(!car.contacts[0].modes.includes('moto'));
  assert.equal(gate.contacts.length,1);
  world[1].p=[-10,0,5,0];
  const short=topology(world);
  const wings=corridorAudit(world,inventory,short,compileCorridors(short));
  assert.deepEqual(wings.reviews[2].contacts,[]);
  assert.equal(wings.report.laneIntrusions,1);
});

test('a sidewalk and vehicle patch at one vertex retain separate review identities',()=>{
  const world=[head,way('w1',[-10,0,0,0,10,0]),way('w2',[0,0,0,20],{c:'footway'}),
    {k:'b',id:'site',r:[[-1,-1,1,-1,1,1,-1,1]]}];
  const g=topology(world),atlas=compileCorridors(g);
  const result=corridorAudit(world,[{index:3,k:'b',id:'site'}],g,atlas);
  assert.equal(atlas.junctions.length,2);
  assert.deepEqual(result.reviews[0].owners,['n1/road/ground']);
});

test('architectural style cannot grant a road crossing a vertical exception',()=>{
  const world=[head,way('w1',[-10,0,10,0]),...['retail','train_station','roof'].map((t,i)=>({
    k:'b',id:'b'+i,t,st:i===0?7:0,n:'building'+i,r:[[0,0,1,0,1,1,0,1]]}))];
  const g=topology(world);
  const audit=corridorAudit(world,world.slice(2).map((r,i)=>({...r,index:i+2})),g,compileCorridors(g));
  assert.deepEqual(audit.reviews.map(r=>r.verticalReview),[false,true,true]);
  assert.equal(audit.report.laneIntrusions,3);
  assert.equal(audit.reviews[1].name,'building1');
});

import {validateReviews} from '../scripts/world-compiler/validate-reviews.mjs';
test('a stale footprint, lane width, owner or underreported contact blocks publication',()=>{
  const world=[head,way('w1',[-10,0,10,0]),{k:'b',id:'b',r:[[0,0,1,0,1,1,0,1]]}];
  const graph=topology(world),atlas=compileCorridors(graph),coverage={revisions:[null,null,'rev']};
  const audit=corridorAudit(world,[{k:'b',id:'b',index:2,expected:'rev'}],graph,atlas);
  const pack={audit,atlas,graph,footprints:[world[2].r]};
  validateReviews(world,coverage,pack);
  for(const edit of [
    p=>p.footprints[0][0][0]++,
    p=>p.audit.reviews[0].contacts[0].halfWidth++,
    p=>p.audit.reviews[0].owners[0]='e8',
    p=>p.audit.report.laneIntrusions=0,
  ]){
    const changed=structuredClone(pack);
    edit(changed);
    assert.throws(()=>validateReviews(world,coverage,changed));
  }
});
