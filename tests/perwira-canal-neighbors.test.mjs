import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import zlib from 'node:zlib';
import {intersection} from 'martinez-polygon-clipping';
import * as THREE from 'three';
import {trimPerwiraBankHost} from '../src/world/landmarks/perwira-canal-bank.js';
import {drawPerwiraNeighbors,PERWIRA_ANNEX_CURATION,perwiraSchoolWings} from '../src/world/landmarks/perwira-canal-buildings.js';
import {pointInPoly} from '../src/world/landmarks/monas-park-plan.js';
const load=name=>JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus-'+name+'.json.gz',import.meta.url))));
const shoelace=r=>Math.abs(r.reduce((t,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return t+x*v-z*u},0)/2);
const close=r=>[...r,r[0]],overlap=(a,b)=>(intersection([close(a)],[close(b)])||[]).reduce((s,u)=>s+shoelace(u[0]),0);
function frame(x,z,angle){const u=[Math.cos(angle),Math.sin(angle)],v=[-u[1],u[0]];return{u,v,ry:-angle,P:(a,b)=>[x+a*u[0]+b*v[0],z+a*u[1]+b*v[1]]};}
for(const name of ['expanded','canonical']){
 const atlas=load(name),q=atlas[0].q,rOf=id=>atlas.find(v=>v.id===id),decode=r=>Array.from({length:r.r[0].length/2},(_,i)=>r.r[0].slice(i*2,i*2+2).map(v=>v*q));
 const water=decode(rOf('r11660747')),pitch=decode(rOf('w501941631'));
 test(name+' — excess water footprint is removed before the hosts are registered, without erasing the buildings',()=>{
  for(const id of ['w492891564','w492891566','w492891568']){
   const r=structuredClone(rOf(id)),before=decode(r);assert.ok(overlap(before,water)>2);
   assert.ok(trimPerwiraBankHost(r,q));const after=decode(r);assert.ok(overlap(after,water)<1e-5);assert.ok(shoelace(after)>.68*shoelace(before));
   assert.ok(!trimPerwiraBankHost(r,q));assert.ok(overlap(after,before)>.9999*shoelace(after));
  }
 });
 test(name+' — school roof is split by real wing and does not put a roof into the assembly court',()=>{
  const school=decode(rOf('w155110690')),wings=perwiraSchoolWings(school);
  assert.ok(wings.every(w=>w.length>=4));assert.ok(overlap(...wings)<1e-6);
  assert.ok(Math.abs(wings.reduce((s,w)=>s+shoelace(w),0)-shoelace(school))<.01);
  for(const wing of wings)assert.ok(overlap(wing,pitch)<1e-6);
 });
 test(name+' — nine single-owner bodies emit valid finite materials/faces and public school lettering',()=>{
  const result=[],hosts=[],ids=['w155110690',...Object.keys(PERWIRA_ANNEX_CURATION)],FT=ids.map(()=>({}));const m={};
  for(const n of ['cream','glass','trim','stone','clay','dark','metal','light','brown'])m[n]=new THREE.MeshBasicMaterial();
  function ext(rings,y,h){const r=rings[0],s=new THREE.Shape(r.map(v=>new THREE.Vector2(v[0],-v[1])));return new THREE.ExtrudeGeometry(s,{depth:h-y,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0);}
  const ctx={FT,addDet:(id,fn)=>{const f=ids.indexOf(id);assert.ok(f>=0&&!hosts.includes(f));hosts.push(f);const r=structuredClone(rOf(id));trimPerwiraBankHost(r,q);fn({ring:decode(r),fid:f});},
    LMK:{put:(m,g,f)=>result.push([m,g,f])},archSolidPBR:m=>m,ext,
    box:(f,u,v,y,w,h,d)=>{const [x,z]=f.P(u,v);return new THREE.BoxGeometry(w,h,d).rotateY(f.ry).translate(x,y+h/2,z)},
    edges:(r,min)=>r.map((a,i)=>{const b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1];return {a,b,l:Math.hypot(dx,dz),fr:frame(...a,Math.atan2(dz,dx))};}).filter(e=>e.l>=min)
  };
  drawPerwiraNeighbors(ctx,m);assert.equal(hosts.length,9);
  assert.ok(result.some(([ma,,fid])=>fid===0&&ma===m.dark)); // mounted courtyard lettering
  for(const [,g,f] of result){
   const pos=g.attributes.position;assert.ok([...pos.array].every(Number.isFinite));assert.ok(pos.count>1);g.computeBoundingBox();assert.ok(g.boundingBox.max.y<FT[f].top+.1);g.dispose();
  }
 });
}
