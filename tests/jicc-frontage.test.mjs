import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {JICC_PLENARY,jiccRoofPlan,jiccArrivalPlan,emitJiccConcourse,emitJiccFrontage} from '../src/world/landmarks/jicc-frontage.js';
import {auditGeometryTopology,createGeoAuditSession} from '../src/world/arch/geo-audit.js';

const points=r=>r.map(([x,z])=>new THREE.Vector2(x,-z));
function ext(rings,y0,y1){
  const sh=new THREE.Shape(points(rings[0]));
  sh.holes.push(...rings.slice(1).map(h=>new THREE.Path(points(h))));
  return new THREE.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false}).rotateX(-Math.PI*.5).translate(0,y0,0);
}
function frame(x,z,a){
  const u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]];
  return {a,v,ry:-a,P:(dx,dz)=>[x+dx*u[0]+dz*v[0],z+dx*u[1]+dz*v[1]]};
}
const box=(f,u,v,y,w,h,d)=>{const [x,z]=f.P(u,v);return new THREE.BoxGeometry(w,h,d).rotateY(f.ry).translate(x,y+h*.5,z);};
const cyl=(x,z,y,h,r0,r1,n)=>new THREE.CylinderGeometry(r1,r0,h,n).translate(x,y+h*.5,z);
const inside=(p,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
}return hit;};
const occupied=(ring,p)=>inside(p,ring[0])&&!ring.slice(1).some(h=>inside(p,h));
const dist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);};
for(const suffix of ['','-canonical'])test((suffix||'expanded')+' JICC common roof, dome, Hall A frontage and arrival geometry share one placement',t=>{
  const raw=JSON.parse(gunzipSync(read('public/compiled/world'+suffix+'.json.gz'))),q=raw[0].q;
  const look=id=>raw.find(x=>x.id===id);
  const pts2=p=>Array.from({length:p.length/2},(_,i)=>[p[i*2]*q,p[i*2+1]*q]);
  const [parent,hallA,hallB]=['w153303496','w1371873079','w1371873078'].map(id=>pts2(look(id).r[0]));
  const roads=raw.filter(r=>r.k==='r');
  const plan=jiccRoofPlan(parent,hallA,hallB);
  const area = r => Math.abs(r.reduce((s,p,i)=>s+p[0]*r[(i+1)%r.length][1]-p[1]*r[(i+1)%r.length][0],0))*.5;
  const measure=m=>m.reduce((s,[r,...h])=>s+area(r)-h.reduce((a,v)=>a+area(v),0),0);
  assert.ok(Math.abs(measure(plan.common)-measure(plan.low)-measure(plan.green))<1e-6);
  assert.ok(measure(plan.green)>11200);
  const {x,z,radius,topY,eaveY}=JICC_PLENARY;
  assert.ok(Math.hypot(x+2166,z-3352)>70);
  assert.ok(radius>39&&topY-eaveY<11);
  for(let X=-2351;X<-2105;X+=1.7)for(let Z=3281;Z<3540;Z+=1.7){
    const p=[X,Z],c=plan.common.some(r=>occupied(r,p));
    const claim=Number(plan.low.some(r=>occupied(r,p)))+Number(plan.green.some(r=>occupied(r,p)));
    assert.equal(Number(c),claim,'disjoint visible roof ownership');
    if(inside(p,hallB)||inside(p,hallA)||Math.hypot(X-x,Z-z)<radius-.4)assert.equal(c,false,'cap duplicates a special owner');
  }
  const a=jiccArrivalPlan(hallA,roads,pts2);
  assert.ok(a && a.crossing.length>=5&&a.supportUs.length>=6);
  const road=look('w1135338351'),line=pts2(road.p),width=road.w||3.5;
  const clear=p=>Math.min(...line.slice(1).map((b,i)=>dist(p,line[i],b)));
  for(const u of a.supportUs)assert.ok(clear(a.fr.point(u,3.6))>width/2+.98);
  for(const v of a.crossing)for(const [u,z] of [[a.signU-1.52,v],[a.signU+1.52,v]])assert.ok(clear(a.fr.point(u,z))<width/2);
  for(const u of [a.west,0,a.east])assert.ok(clear(a.fr.point(u,5.65))>width/2);
  // Introduce a vehicle branch into the west support row. Surviving canopy
  // posts remain clear and the new branch removes the conflicting post.
  const p=a.fr.point(a.supportUs[0],3.6);
  const altered=[...roads,{id:'w459946747',p:[p[0]/q,(p[1]-4)/q,p[0]/q,(p[1]+4)/q],w:4}];
  assert.ok(jiccArrivalPlan(hallA,altered,pts2).supportUs.length<a.supportUs.length);
  const session=createGeoAuditSession(), parts=[];
  const ctx={LK:{frame},box,cyl,ext,REC:{r:roads},pts2,LMK:{put(mat,g,fid,c={}){
    g.computeBoundingBox();parts.push({role:c.role,mat,fid,g,b:g.boundingBox.clone()});
    session.record(g,{id:'jicc_'+parts.length,fid,role:c.role||'sign'});
  }}};
  const mats=Object.fromEntries(['stone','glass','roof','paving','darkStone','rail','trim','ink','white','teal','green'].map(x=>[x,x]));
  emitJiccConcourse(ctx,{ring:parent,fid:31},{hallA,hallB},mats);
  emitJiccFrontage(ctx,{ring:hallA,fid:32},mats);
  assert.equal(parts.filter(p=>p.role==='plenary_dome').length,1);
  const dome=parts.find(p=>p.role==='plenary_dome');
  assert.equal(dome.fid,31);
  assert.ok(Math.abs(dome.b.max.y-topY)<.001);
  assert.ok(Math.abs((dome.b.min.x+dome.b.max.x)*.5-x)<.001);
  const fascia=parts.find(p=>p.role==='lobby_fascia'), sign=parts.filter(p=>p.mat==='ink');
  assert.ok(sign.length>=20 && sign.every(p=>p.fid===32 && p.b.min.x>fascia.b.min.x && p.b.max.x<fascia.b.max.x && p.b.max.y<fascia.b.max.y));
  assert.equal(parts.filter(p=>p.role==='apron_inlay').length,15);
  for(const a of parts.filter(p=>p.role==='entrance_apron'||p.role==='apron_inlay'))assert.ok(Math.abs(a.b.max.y-.241)<.001);
  const defects=auditGeometryTopology(session.parts);
  assert.equal(defects.length,0,JSON.stringify(defects.slice(0,5)));
  t.diagnostic(parts.length+' parts, '+a.crossing.length+' marked private drop-off stripes, '+a.supportUs.length+' supports');
  for(const p of parts)p.g.dispose();
});

test('the unowned legacy dome and invented fountain are not emitted in parallel',()=>{
  assert.doesNotMatch(read('src/world/landmarks/jaksel-iconic-venues.js','utf8'),/matJccDome|dx - 38, dz \+ 52/);
});
