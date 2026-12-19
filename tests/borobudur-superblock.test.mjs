import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { BORO, contains, poolOrCourts, parcelDetails, arrivalFootprint, occupiedParkingBand, entranceBed } from '../src/world/landmarks/borobudur-site-plan.js';
import { clearance } from '../src/world/landmarks/grogol-campus-plan.js';
import { putBorobudurMonument } from '../src/world/landmarks/borobudur-monument.js';
import * as THREE from 'three';
import { BANTENG_CURATION } from '../src/world/landmarks/banteng-plan.js';
import { PEJAMBON_RSPAD_KKP_CURATION } from '../src/world/landmarks/pejambon-rspad-kkp.js';
const pts=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*.5,p[2*i+1]*.5]);
const frame=(x,z,a)=>{const u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]];return{u,v,a,P:(i,j)=>[x+i*u[0]+j*v[0],z+i*u[1]+j*v[1]]};};
for(const atlas of ['expanded','canonical'])test(atlas+': Borobudur site uses surveyed host IDs, keeps drive lanes, pool and adjacent garden buildings clear',()=>{
 const d=JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus-'+atlas+'.json.gz',import.meta.url))));const by=new Map(d.map(r=>[r.id,r]));
 for(const id of ['w121706052','w490040115','w490035247','w1162337666','w122152271','w122152167','w556967373','w634605277'])assert.ok(by.has(id),id);
 const K=clearance(d.filter(r=>r.k==='r').map(r=>({w:r.w||3,l:pts(r.p)})),d.filter(r=>r.k==='b').map(r=>pts(r.r[0])),{x:[730,1140],z:[-1400,-990]});
 const host=pts(by.get('w121706052').r[0]),solids=arrivalFootprint(host,d.filter(r=>r.k==='r'),pts);let carved=0;
 for(const id of ['w556967373','w1298173498']){const line=pts(by.get(id).p);for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];for(let t=0;t<=1;t+=.125){const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!contains(host,...p))continue;carved++;assert.ok(!solids.some(([out,...holes])=>contains(out,...p)&&!holes.some(h=>contains(h,...p))),'mapped inner drive through a solid lobby');}}}
 assert.ok(carved>6);console.log(atlas,carved,'formerly covered points on arrivedrive now open');
 const q=BORO.monument,F=frame(q.x,q.z,Math.atan2(-q.nx,q.nz));
 for(const u of [-q.w/2-.12,0,q.w/2+.12])for(const v of [-.61,0,.61])assert.ok(K.road(...F.P(u,v))>.5,'entrance monument must not touch either driveway');
 for(const k of BORO.courts)for(const c of k.centres){assert.ok(contains(pts(by.get(k.id).r[0]),...c));assert.ok(poolOrCourts(...c,2));}
 const plan=parcelDetails(K);assert.ok(plan.bays.length>20);assert.ok(plan.trees.length>=12);assert.ok(plan.islands.length>7);
 for(const [x,z,a] of plan.bays)for(const v of [-2.2,0,2.2]){const p=frame(x,z,a).P(0,v);assert.ok(K.road(...p)>.5);assert.ok(BORO.parking.some(r=>contains(r,...p)));}
 for(const [x,z] of plan.trees){assert.ok(K.road(x,z)>5.2&&K.bld(x,z)>6.2&&!poolOrCourts(x,z,4.2));}
 const bed=entranceBed(K);assert.ok(bed.length>=16);assert.ok(bed.every(p=>K.road(...p)>.5));assert.ok(plan.carBays.length>=16);
 for(const [x,z,a] of plan.carBays){assert.ok(occupiedParkingBand(x,z));for(const u of [-2.16,2.16])for(const v of [-.96,.96]){const X=x+u*Math.cos(a)+v*Math.sin(a),Z=z-u*Math.sin(a)+v*Math.cos(a);assert.ok(K.road(X,Z)>.55&&BORO.parking.some(r=>contains(r,X,Z)));}}
 console.log(atlas,plan.carBays.length,'available native parking bays;',plan.carBays.filter((p,i)=>i%3===1||i%7===0).length,'occupied initially');
 assert.ok(poolOrCourts(BORO.pool.x,BORO.pool.z));assert.equal(poolOrCourts(875,-1206),false,'retired fictitious pool does not sterilise the garden');
 console.log(atlas,plan.bays.length,'parking lines',plan.islands.length,'island segments',plan.trees.length,'native tree candidates; monument lateral corner clearance',Math.min(...[-q.w/2-.12,q.w/2+.12].flatMap(u=>[-.61,.61].map(v=>K.road(...F.P(u,v))))).toFixed(2));
});
test('the brass mandala and both physical wordmark lines resolve on one outward stone tablet, with counters and solid depth',()=>{
 const q=BORO.monument,f=frame(q.x,q.z,Math.atan2(-q.nx,q.nz)),parts=[];const ctx={LK:{frame},LMK:{put:(m,g,id)=>parts.push([m,g,id])},box:(f,u,v,y,w,h,d)=>{const [x,z]=f.P(u,v);return new THREE.BoxGeometry(w,h,d).rotateY(-f.a).translate(x,y+h/2,z);},cyl:(x,z,y,h,rt,rb,n)=>new THREE.CylinderGeometry(rt,rb,h,n).translate(x,y+h/2,z)};
 putBorobudurMonument(ctx,17,{brass:'brass',stone:'stone',trim:'trim'});const all=parts.filter(p=>p[0]==='brass');assert.ok(all.length>=45&&all.length<100);assert.ok(parts.every(p=>p[2]===17));
 let low=0,high=0;for(const [,g]of all){const pos=g.getAttribute('position');let n0=Infinity,n1=-Infinity;for(let i=0;i<pos.count;i++){const x=pos.getX(i)-q.x,z=pos.getZ(i)-q.z;const n=x*f.v[0]+z*f.v[1];n0=Math.min(n0,n);n1=Math.max(n1,n);assert.ok(Math.abs(x*f.u[0]+z*f.u[1])<q.w/2-.3);};assert.ok(n0>.40&&n1>.47&&n1-n0>.035);g.computeBoundingBox();if(g.boundingBox.min.y<1.2)low++;else high++;g.dispose();}assert.ok(low>=7&&high>=30);
});
test('adjacent named buildings retain distinct owners; no rooftop wordmark, stray garden-pad owner or duplicated court grid',()=>{
 for(const id of ['w490040115','w1162337667'])assert.ok(BANTENG_CURATION[id].own);
 for(const id of ['w490035247','w485453683','w485453684','w485453688','w1162337666','w122152271','w122152167'])assert.ok(PEJAMBON_RSPAD_KKP_CURATION[id].own);
 const src=readFileSync(new URL('../src/world/landmarks/banteng-buildings.js',import.meta.url),'utf8'),neighbor=readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js',import.meta.url),'utf8');
 assert.equal((src.match(/putBorobudurMonument\(ctx/g)||[]).length,1);assert.doesNotMatch(src,/text\(gold, 'HOTEL BOROBUDUR'|text\(gold, 'BOROBUDUR'|frame\(1062, -1174/);assert.doesNotMatch(neighbor,/const oasisPads|boroCos/);
});

// Preserve the pre-existing neighbour identity and modelling contracts, independent of the retired rectangular lot/court assumptions.
test('named community buildings and ancillary hosts retain their verified identities',()=>{
  assert.equal(BANTENG_CURATION.w490040115.n,'Klub & Spa Borobudur');
  assert.equal(BANTENG_CURATION.w1162337667.n,'Musro · Hotel Borobudur');
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w490035247.n,'Hotel Borobudur · Indoor Tennis Hall & Helipad');
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w485453683.n,'Hotel Borobudur · Gedung Pendukung Helipad');
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w485453684.n,'Hotel Borobudur · Utility & Chiller Plant');
  assert.equal(PEJAMBON_RSPAD_KKP_CURATION.w485453688.n,'Masjid At-Thahirah · Hotel Borobudur');
});
test('district producers remain deterministic; masonry, real tenants and four supports keep separate owners',()=>{
  const src=readFileSync(new URL('../src/world/landmarks/banteng-buildings.js',import.meta.url),'utf8');
  const pj=readFileSync(new URL('../src/world/landmarks/pejambon-rspad-kkp.js',import.meta.url),'utf8');
  for(const s of [src,pj])assert.doesNotMatch(s,/\bMath\.random\s*\(/);
  assert.doesNotMatch(src,/cyl\([^)]*\)\.rotate[XYZ]\(/);
  assert.match(src,/KLUB & SPA BOROBUDUR/);assert.match(src,/'MUSRO'/);
  for(const id of ['w490035247','w485453683','w485453684','w485453688'])assert.ok(pj.includes("addDet('"+id+"'"));
  assert.match(pj,/matDeck:\s*matTravertine/);
});
