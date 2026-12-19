import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import zlib from 'node:zlib';
import {BANTENG_LOTS,bantengParcelPlan,emitBantengParcel} from '../src/world/landmarks/banteng-perwira-parcels.js';
import {pointInPoly,distToPolyline} from '../src/world/landmarks/monas-park-plan.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url));
function fixture(name){
 const all=JSON.parse(zlib.gunzipSync(read('public/data/jakpus-'+name+'.json.gz'))),q=all[0].q;
 const pts2=p=>Array.from({length:p.length/2},(_,i)=>[p[i*2]*q,p[i*2+1]*q]);
 const rec={a:all.filter(r=>r.k==='a'),r:all.filter(r=>r.k==='r'),q};
 const occ=[];
 for(const r of all.filter(r=>r.k==='b')){
  const raw=r.r[0];if(raw[0]*q<220||raw[0]*q>850||raw[1]*q< -1490||raw[1]*q> -975)continue;
  const ring=pts2(raw),xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1]);
  occ.push({id:r.id,ring,x0:Math.min(...xx),x1:Math.max(...xx),z0:Math.min(...zz),z1:Math.max(...zz)});
 }
 const lookup=Object.fromEntries(rec.a.filter(r=>BANTENG_LOTS.includes(r.id)||r.id==='w1551879313'||r.id==='r11660747').map(r=>[r.id,pts2(r.r[0])]));
 const road=rec.r.filter(r=>{const p=pts2(r.p);return p.some(([x,z])=>x>=318&&x<=748&&z>=-1400&&z<=-1080);}).map(r=>({id:r.id,c:r.c,half:r.w/2,p:pts2(r.p)}));
 return {site:bantengParcelPlan(rec,pts2,occ),occ,lookup,road};
}
const loop=p=>[...p,p[0]];
const sample=(a,b,n)=>Array.from({length:n+1},(_,i)=>a.map((v,k)=>v+(b[k]-v)*i/n));
const roadEdge=(p,roads)=>Math.min(...roads.map(r=>distToPolyline(...p,r.p)-r.half));
function collected(site){
 const meshes=[],ctx={BID:new Map([['w28705058',22]]),WORLD_ANCHORS:{},state:{},LMK:{put:(m,g,id)=>meshes.push([m,g,id])},LK:{frame:(x,z,a)=>({x,z,a,P:(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]})},box:(f,u,v,y,w,h,d)=>({f,u,v,y,w,h,d}),ext:(p,y,Y)=>({p,y,Y}),bantengLotHeights:new Map(BANTENG_LOTS.map(k=>[k,.071]))};
 emitBantengParcel(ctx,site,{white:1,lawn:2,stone:3,metal:4});return {ctx,meshes};
}
for(const name of ['expanded','canonical']){
 const {site:s,occ,lookup,road}=fixture(name),water=lookup.r11660747,host=occ.find(r=>r.id==='w314516557').ring;
 test(name+': both reported misplacements reproduce against the independent mapped footprints',()=>{
  assert.ok(pointInPoly(618,-1220,water)); assert.ok(distToPolyline(618,-1220,loop(water))>4);
  assert.ok(pointInPoly(446,-1168,host)); assert.ok(roadEdge([706,-1298],road)<-2);
 });
 test(name+': every corner and edge of every bay is wholly on the actual lot, reachable from its service aisle, off the water and outside all surrounding buildings',()=>{
  assert.deepEqual(new Set(s.bays.map(b=>b.lot)),new Set(BANTENG_LOTS));
  assert.ok(s.bays.length>=22&&s.bays.length<64);
  for(const b of s.bays){
   const r=road.find(r=>r.id===b.road);assert.equal(r.c,'service');
   const distance=distToPolyline(b.x,b.z,r.p)-r.half;
   assert.ok(distance>=2.84&&distance<3.3,'distance to source aisle '+distance);
   for(let i=0;i<4;i++)for(const p of sample(b.ring[i],b.ring[(i+1)%4],4)){
    assert.ok(pointInPoly(...p,lookup[b.lot]));assert.ok(!pointInPoly(...p,water));assert.ok(roadEdge(p,road)>.44);
    assert.ok(!occ.some(b=>pointInPoly(...p,b.ring)));
   }
  }
 });
 test(name+': public frontage turns on both sides and never blocks main sidewalks or mapped driveways',()=>{
  assert.ok(s.panels.length>=45);const directions=new Set;
  for(const {a,b} of s.panels){directions.add(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*3));
   for(const p of sample(a,b,8)){assert.ok(roadEdge(p,road)>2.14);assert.ok(!pointInPoly(...p,water));}
  }
  assert.ok(directions.size>4);
  for(const id of ['w760210436','w760210437','w1124055980']){
   const access=road.find(r=>r.id===id);assert.ok(access);for(const p of access.p){
    assert.ok(s.panels.every(({a,b})=>distToPolyline(...p,[a,b])>access.half+2.14));
   }
  }
 });
 test(name+': green forecourt stays open; native crowns, sign and western entrance island are separated from streets, cars and water',()=>{
  assert.ok(s.trees.length>=6);assert.ok(s.sign&&pointInPoly(s.sign.x,s.sign.z,lookup.w1551879313));assert.ok(s.island);
  for(const [x,z] of s.trees){assert.ok(!pointInPoly(x,z,lookup.w1551879313));assert.ok(!pointInPoly(x,z,water));assert.ok(roadEdge([x,z],road)>3.19);assert.ok(!BANTENG_LOTS.some(k=>pointInPoly(x,z,lookup[k])));}
  for(const p of sample(...s.island,20)){assert.ok(roadEdge(p,road)>2.39);assert.ok(!pointInPoly(...p,host));}
  const {ctx,meshes}=collected(s);assert.equal(ctx.state.EXTRA_TREES.length,s.trees.length);assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length,s.bays.length);
  for(const [i,v] of ctx.WORLD_ANCHORS.parkedVehicles.entries()){const b=s.bays[i];
   assert.ok(Math.abs(Math.cos(v.yaw)*b.t[0]-Math.sin(v.yaw)*b.t[1])<.0001,'car follows length, not width of stall');
   assert.equal(v.y,.071+.021);
  }
  const marks=meshes.filter(([m,b])=>m===1&&b.w===.07).map(([,b])=>b.f.P(b.u,b.v).map(v=>v.toFixed(3)).join(':'));
  assert.equal(new Set(marks).size,marks.length);
  assert.ok(marks.length<s.bays.length*2 && marks.length>s.bays.length,'one paint owner per common boundary');

 });
}
test('lot surface, native parked vehicle and street furniture have a single owner; invalid manual lots cannot reappear',()=>{
 const site=read('src/world/landmarks/pejambon-rspad-kkp.js').toString(),west=read('src/world/landmarks/monas-ring-outer-blocks.js').toString();
 assert.doesNotMatch(site,/putParkingCourt\(618,\s*-1220|for \(let gz = -1298/);
 assert.doesNotMatch(west,/translate\(446\.0, -0\.03, -1168\.0\)/);
 assert.match(read('src/world/ground.js').toString(),/isBantengLot\(r.id\)/);
 assert.match(read('src/world/streetscape/street-furniture.js').toString(),/isBantengLot\(lot.id\)/);
});

