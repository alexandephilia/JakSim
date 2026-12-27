import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {excludeInfillFromWaterAndHI,generateContextualZoneLots} from '../src/world/buildings/zone-block-fabric.js';

const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const flat=p=>p.flat();
const make=(id,ring,src=true)=>({id,_rings:[ring],_simZoneLot:src,provenance:src?'simulated':'osm'});
const mapped=(r,t='wa')=>({t,r:r.map(flat)});
test('water exclusion only intersects filled surface, not holes; both generated paths and original ownership preserve IDs',()=>{
 const coastal=make('sim_zone_11',box(19,3,23,8));
 const dryHole=make('sim_int_12',box(6,6,14,14));
 const clipsHoleEdge=make('sim_int_13',box(3,7,7,12));
 const legacy=make('sim_zone_14',box(31,2,35,6));
 const legit=make('wNamed',box(1,1,7,7),false);
 const outside=make('sim_zone_19',box(20,0,24,6));
 const R={a:[mapped([box(0,0,20,20),box(5,5,15,15)])],w:[mapped([box(30,0,40,20)])]};
 const {safeLots,exclusionStats}=excludeInfillFromWaterAndHI([coastal,dryHole,clipsHoleEdge,legacy,legit,outside],R,null,1);
 assert.deepEqual(safeLots,[dryHole,legit,outside]);
 assert.equal(exclusionStats.water,3);assert.equal(exclusionStats.interior,1);
});

test('concave mapped shoreline does not quarantine dry land merely inside its bbox',()=>{
 const edge=[[0,0],[10,0],[10,5],[5,5],[5,10],[0,10]];
 const protect={a:[mapped([edge])]};
 const frame=make('sim_zone_overlap',box(4,7,8,9));
 const dry=make('sim_zone_dry',box(6,6,9,9));
 assert.deepEqual(excludeInfillFromWaterAndHI([frame,dry],protect,null,1).safeLots,[dry]);
});

const bytes=file=>JSON.parse(gunzipSync(fs.readFileSync(new URL('../public/compiled/'+file,import.meta.url))));
for (const f of ['world.json.gz','world-canonical.json.gz']) test('real HI apron from '+f+' removes fictional perimeter buildings without removing the surrounding block',()=>{
 const world=bytes(f),Qd=world[0].q,hi=world.find(r=>r.id==='r4633700');
 const lake=world.find(r=>r.id==='w48128485');
 assert.equal(hi.k,'hi');assert.equal(lake.t,'wa');
 const lots=[
   make('near-fake-673',box(-510.6,1214,-508.6,1216)),
   make('near-fake-674',box(-511.6,1295.2,-509.6,1297.2)),
   make('near-fake-606',box(-455,1252,-447,1261)),
   make('mapped',box(-455,1252,-447,1261),false),
   make('unrelated',box(-421,1260,-412,1268)),
 ];
 const next=excludeInfillFromWaterAndHI(lots,{a:[lake]},hi,Qd);
 assert.deepEqual(next.safeLots,[lots[3],lots[4]]);
 assert.equal(next.exclusionStats.water,1);assert.equal(next.exclusionStats.hiApron,2);
});

test('production frontage generator filters its own proposals without renumbering other lots',()=>{
 const rec={r:[{id:'wRoad',w:8,p:[-100,0,100,0],c:'residential'}],b:[],w:[],a:[]};
 const opts={REC:rec,Qd:1,slab:[-350,-350,350,350],cfg:{MAX_LOTS:28,MAX_INTERIOR_LOTS:0}};
 const a=generateContextualZoneLots(opts);assert.ok(a.lots.length>1);
 const target=a.lots.find(l=>l._c[0]>-65 && l._c[0]<70);
 const [x,z]=target._c;
 const cut=mapped([box(x-2,z-2,x+2,z+2)]);
 const b=generateContextualZoneLots({...opts,REC:{...rec,a:[cut]}});
 assert.ok(b.stats.exclusion.water>0 && !b.lots.includes(target));
 assert.ok(!b.lots.some(r=>r.id===target.id));
 const stable=new Map(a.lots.map(l=>[l.id,l]));
 for(const lot of b.lots)assert.deepEqual(lot,stable.get(lot.id));
});
