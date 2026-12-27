import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {bindPlacementEvidence} from '../scripts/world-compiler/site-ownership.mjs';
import {curatedGambirPlayground} from '../src/world/gambir-playground-anchors.js';
import {inGambirAdmin} from '../src/world/gambir-admin-scope.js';
import {admitGambirTreeData,gambirGroundConflict,admitsGambirLotBody} from '../src/world/gambir-ground-admission.js';
import {solveResidentialAmenities,emitResidentialAmenities} from '../src/world/streetscape/residential-amenities.js';
import {createParkingAnchors,parkVehicle} from '../src/sim/parked-cars.js';

const rect=(x,z,w,h)=>[[x-w,z-h],[x+w,z-h],[x+w,z+h],[x-w,z+h]];
const flat=(r,q=1)=>r.flatMap(([x,z])=>[x/q,z/q]);
const square=(x,z)=>({id:'site',t:'pi',ring:rect(x,z,12,6)});
const read=p=>JSON.parse(gunzipSync(fs.readFileSync(new URL('../'+p,import.meta.url))));
const decode=(p,q)=>Array.from({length:p.length/2},(_,i)=>[p[i*2]*q,p[i*2+1]*q]);
test('source sport wins over court size in Gambir, park type alone is not a playground or gazebo',()=>{
  const pitch=square(183,-1050),mk=sport=>({...pitch,placementContext:{kind:'pitch',sport}}), get=item=>solveResidentialAmenities([item]).props.map(p=>p.unit);
  assert.deepEqual(get(mk('basketball')),['courtHoop','courtHoop']);
  for(const str of ['badminton','tennis','volleyball'])assert.deepEqual(get(mk(str)),['courtNet']);
  for(const str of ['multi','soccer',null,'tennis;basketball'])assert.deepEqual(get(mk(str)),[]);
  for(const tag of ['offGround','covered'])assert.deepEqual(get({...mk('tennis'),placementContext:{kind:'pitch',sport:'tennis',[tag]:true}}),[]);
  assert.deepEqual(get({...pitch,t:'pk'}),[]);
  const old=square(3800,7200);assert.equal(inGambirAdmin(3800,7200),false);
  assert.deepEqual(get(old),[]);
  assert.ok(!get({...old,t:'pk',ring:rect(3800,7200,25,16)}).some(u=>u==='parkGazebo'||u==='parkPlay'));
});
test('ground admission uses whole oriented footprint, polygon holes, vertical level and exact jurisdiction',()=>{
 const ctx={Qd:1,REC:{a:[{t:'wa',id:'lake',r:[flat(rect(183,-1050,8,8)),flat(rect(183,-1050,2,2))]},
 {t:'pi',id:'roof',r:[flat(rect(205,-1050,5,5))],placementContext:{kind:'pitch',offGround:true}},
 {t:'wa',id:'outside',r:[flat(rect(3800,7200,10,10))]}]}};
 assert.equal(gambirGroundConflict(ctx,183,-1050,0,1,.4),false);
 assert.equal(gambirGroundConflict(ctx,191.5,-1050,0,1,.3),true);
 assert.equal(gambirGroundConflict(ctx,191.5,-1050,0,1,.3,Math.PI/2),false);
 assert.equal(gambirGroundConflict(ctx,189,-1050,3,1,.4),false);
 assert.equal(gambirGroundConflict(ctx,205,-1050,0),false);
 assert.equal(gambirGroundConflict(ctx,3800,7200,0,2,1),false);
});
test('a mapped surface lot is not blanket permission to park across a hole or on an unverified ground level',()=>{
  const r=[flat(rect(183,-1050,12,9)),flat(rect(185,-1050,1,.5))];
  const lot={r,placementContext:{kind:'surface_parking'}};
  assert.ok(admitsGambirLotBody(lot,1,178,-1050,2.64,1.11,0));
  assert.ok(!admitsGambirLotBody(lot,1,183,-1050,2.64,1.11,0));
  assert.ok(!admitsGambirLotBody({r},1,178,-1050,2.64,1.11,0));
  assert.ok(!admitsGambirLotBody({...lot,placementContext:{kind:'surface_parking',offGround:true}},1,178,-1050,2.64,1.11,0));
  assert.ok(admitsGambirLotBody({r},1,3800,7200,2.64,1.11,0));
});
for(const suffix of ['','-canonical']){
 const w=read('public/compiled/world'+suffix+'.json.gz');
 const q=w[0].q, areas=w.filter(r=>r.k==='a'),ctx={Qd:q,REC:{a:areas}};
 test('native '+(suffix||'expanded')+' preserves Cideng OSM playground nodes exactly; stops size-only amenities',()=>{
  const trays=[], bulbs=[],pts2=r=>Array.from({length:r.length/2},(_,i)=>[r[i*2]*q,r[i*2+1]*q]);
  const a=areas.filter(r=>['w28932377','w28932356','w636804832','w655649085'].includes(r.id));assert.ok(a.length>=2);
  emitResidentialAmenities({a},pts2,r=>r,null,{},(...s)=>trays.push(s),bulbs);
  assert.equal(trays.filter(t=>t[0]==='parkPlay').length,1); // The other park belongs to the native RPTRA parcel.
  const [ox,oz]=curatedGambirPlayground('w28932377');
  assert.ok(Math.hypot(ox+1723.06285,oz+512.20088)<.001);
  assert.ok(!trays.some(t=>Math.hypot(t[1]-ox,t[3]-oz)<4));
  assert.ok(trays.some(t=>Math.hypot(t[1]+2096.53766,t[3]+783.72640)<.001));
  assert.ok(trays.every(t=>t[0]==='parkPlay'));assert.deepEqual(bulbs,[]);
 });
 test('native '+(suffix||'expanded')+' emits surveyed sport rather than a court selected by dimensions',()=>{
   const fixtures=[['w1193274363','basketball',['courtHoop','courtHoop']],['w490024508','soccer',[]]];
   if(suffix)fixtures.push(['w131572403','tennis',['courtNet']]);
   for(const [id,sport,units] of fixtures){
     const a=areas.find(r=>r.id===id);assert.equal(a?.placementContext?.sport,sport,id);
     const ring=decode(a.r[0],q);
     assert.deepEqual(solveResidentialAmenities([{...a,ring}]).props.map(p=>p.unit),units,id);
   }
 });
 test('native '+(suffix||'expanded')+' road utilities cannot occupy the mapped soccer surface',()=>{
  assert.ok(gambirGroundConflict(ctx,788.61,-498.44,.005,.36,.36));
 });
 test('archived '+(suffix||'core')+' Duri Pulo badminton coordinates still drive equipment and road-utility clearance but are not active',()=>{
  const pack=read('public/data/gambir-north-'+(suffix?'canonical':'core')+'.json.gz');
  const archived=pack.adds.find(a=>a.id==='w496807740'&&a.k==='a');
  assert.ok(archived,'real source fixture retained');
  assert.deepEqual(w[0].slab,pack.previousSlab);
  assert.ok(!areas.some(a=>a.id===archived.id),'outside legacy active atlas');
  const a=structuredClone(archived), ring=decode(a.r[0],q);
  assert.ok(ring.every(([,z])=>z<w[0].slab[1]),'entire pitch is beyond the active north edge');
  bindPlacementEvidence([a],pack.placementSources);
  assert.deepEqual(a.placementContext,{kind:'pitch',sport:'badminton'});
  assert.deepEqual(solveResidentialAmenities([{...a,ring}]).props.map(p=>p.unit),['courtNet']);
  const isolated={Qd:q,REC:{a:[a]}};
  for(const [x,z] of [[-2239.04,-2258.36],[-2223.97,-2256.59]]){
    assert.ok(gambirGroundConflict(isolated,x,z,.205,1.975,.275),'grate overlaps archived pitch');
    assert.ok(!gambirGroundConflict(ctx,x,z,.205,1.975,.275),'no hidden retired surface in active atlas');
    assert.ok(!gambirGroundConflict(isolated,x,z,2,1.975,.275),'ground surface does not block elevated equipment');
  }
 });
 test('native '+(suffix||'expanded')+' rejects synthetic Monas samples but preserves mapped neighbors',()=>{
  const d=w.find(r=>r.k==='trees').d;
  const filtered=admitGambirTreeData(ctx,d);
  const near=(a,x,z,src)=>a.some((n,i)=>i%4===0&&n*q===x&&a[i+1]*q===z&&a[i+3]===src);
  if(!suffix)for(const [x,z] of [[183,-1049],[182.5,-1057]]){assert.ok(near(d,x,z,2));assert.ok(!near(filtered,x,z,2));}
  assert.ok(near(filtered,187.5,-1055.5,0));assert.ok(near(filtered,188,-1047,0));
 });
 if(suffix)test('native canonical Cideng ground water vetoes anchors, registry calls and lazy parking, not upper levels',()=>{
  const x=-2144.283,z=-739.709;
  assert.ok(gambirGroundConflict(ctx,x,z,0,1,.37));
  const c={...ctx,WORLD_ANCHORS:{},worldSimRegistry:{emitParkingBay(){throw Error('phantom bay');}}};
  const list=c.WORLD_ANCHORS.parkedVehicles=createParkingAnchors(c);
  assert.equal(parkVehicle(c,x,z,0,.03,'moto'),true);
  list.push({x,z,y:.03,yaw:0,kind:'moto'});assert.equal(list.length,0);
  list.push({x,z,y:5,yaw:0,kind:'moto'});assert.equal(list.length,1);
 });
}
