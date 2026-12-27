import test from 'node:test';
import assert from 'node:assert/strict';
import {curate,revision,topology,isStreetLevel,streetIncidence} from '../scripts/world-compiler/curation.mjs';
import {classifyOsmBuildings} from '../scripts/audit-osm-quarantine.mjs';
import {createTerrainEngine,footprintDistance} from '../src/world/terrain-engine.js';

const meta={k:'meta',q:.5}, book={version:1,core:[]};
const road={k:'r',id:'w1',c:'residential',p:[0,0,10,0],w:4,o:1};
test('count unique arms at interior vertices without snapping nearby streets or bridges',()=>{
  const rows=[road,road,{...road,p:[10,-8,10,0,10,8]},
    {...road,p:[11,0,14,0]},{...road,br:1,p:[10,0,16,4]}];
  const {degrees}=streetIncidence(rows,.5,()=>true);
  assert.equal(degrees.get('5,0'),3);
  assert.equal(degrees.get('5.5,0'),1);
  assert.equal(degrees.get('0,0'),1);
});
test('a service lane within an open courtyard does not intersect the building solid',()=>{
  const b={id:'b',r:[[-20,-20,20,-20,20,20,-20,20],[-14,-10,14,-10,14,10,-14,10]]};
  const result=classifyOsmBuildings({buildings:[b],roads:[road]});
  assert.equal(result.counts.Conflicting,0);
});
test('retain source parts, reject exact copies once, preserve source geometry and tags',()=>{
  const part={...road,p:[10,0,20,0]}, input=[meta,road,{...road},part];
  const before=structuredClone(input),drops=[];
  assert.deepEqual(curate(input,book,'core',(...a)=>drops.push(a)),[meta,road,part]);
  assert.equal(drops.length,1);
  assert.deepEqual(input,before);
  assert.notEqual(revision(road,.5),revision(road,1));
  assert.equal(revision(road,.5),revision({...road},.5));
});
test('source revisions protect reviewed geometry; rollback restores original',()=>{
  const change={action:'reshape',id:'w1',k:'r',expected:revision(road,.5),reason:'junction tie',p:[0,0,12,0]};
  const apply=(row,d=change,owners)=>curate([meta,row],{version:1,core:[d]},'core',undefined,owners);
  assert.deepEqual(apply(road)[1].p,change.p);
  assert.equal(curate([meta,road],book,'core')[1],road);
  assert.throws(()=>apply({...road,w:6}),/Stale/);
  assert.throws(()=>apply(road,change,new Set(['w1'])),/Protected/);
  assert.throws(()=>apply(road,{...change,p:[0,0,0,0]}),/Zero length/);
});
test('reviewed seam parts retain original revisions and reconnect only the documented turn',()=>{
  const child={...road,id:'w1_w0',p:[10,0,11,0]};
  const other={...road,id:'w2',p:[11,0,11,10]};
  const rule={from:'w1',to:'w2',viaXZ:[5.5,0],kind:'no_left_turn'};
  const rows=[meta,road,child,other,{k:'turnRest',d:[rule]}];
  const change={action:'sourcePart',source:road.id,id:child.id,k:'r',reason:'continuous seam',
    expected:revision(child,.5),requires:revision(road,.5)};
  const decisions={version:1,core:[change]}, revisions=new Map();
  assert.equal(topology(rows).turns[0].unresolved,true);
  const accepted=curate(rows,decisions,'core',undefined,undefined,revisions);
  assert.equal(revisions.get(accepted[2]),change.expected);
  const g=topology(accepted);
  assert.equal(g.turns[0].node,g.edges[2].a);
  assert.equal(g.turns[0].kind,rule.kind);
  assert.throws(()=>curate([meta,child,other],decisions,'core'),/supporting evidence/);
});
test('keep decks apart, connect explicit ramp ends, retain directional access and ambiguous turns',()=>{
  const bridge={...road,id:'w2',br:1,ly:1,y:6.5,p:[10,0,20,0],access:'private'};
  const ramp={...bridge,id:'w3',rp:[1,0],p:[10,0,14,4,20,0]};
  const rule={from:'w1',to:'w3',viaXZ:[5,0]};
  const g=topology([meta,road,bridge,ramp,{k:'turnRest',d:[rule,{...rule,to:'w2'}]}]);
  assert.equal(g.separated.length,1);
  assert.equal(g.edges[0].b,g.edges[2].a);
  assert.notEqual(g.edges[0].b,g.edges[1].a);
  assert.equal(g.edges[1].b,g.edges[3].b);
  assert.equal(g.edges[0].bidirectional,false);
  assert.equal(g.ways[1].access,'private');
  assert.equal(g.turns[0].node,g.edges[0].b);
  assert.equal(g.turns[1].unresolved,true);
});
test('audit never classifies grade-separated paths as ground carriageway conflicts',()=>{
  const b={id:'b1',r:[[0,-3,10,-3,10,3,0,3]]};
  for(const key of ['tn','psg','br','ly','rp','underpass',null]) {
    const r=key?{...road,[key]:1}:road;
    assert.equal(isStreetLevel(r),!key);
    const trace=[];
    classifyOsmBuildings({buildings:[b],roads:[r],onDecision:(...a)=>trace.push(a)});
    assert.equal(trace.length,1);
    assert.equal(trace[0][1],key?'Inferred':'Conflicting');
  }
});
test('relief respects courtyards, slanted parcel edges and graded setbacks',()=>{
  const rings=[[0,0,200,0,200,200,0,200],[20,20,180,20,180,180,20,180]];
  assert.equal(footprintDistance(50,50,rings,.5),40);
  assert.equal(footprintDistance(10,50,rings,.5),0);
  assert.ok(Math.abs(footprintDistance(10,10,[[0,0,20,0,0,20]],.5)-Math.sqrt(50))<1e-8);
  const box=Object.assign([-5,-5,105,105],{rings,q:.5,margin:5});
  const envSdf={w:2,h:2,data:new Uint8Array(Array(4).fill([255,0,255,255]).flat())};
  const t=createTerrainEngine({slab:[0,0,100,100],envSdf,bCell:128,bGrid:new Map([['0,0',[box]]])});
  assert.equal(t.getParkRelief(15,50),0);
  assert.ok(t.getParkRelief(15.01,50)<1e-5);
  assert.ok(t.getParkRelief(50,50)>.1);
});
