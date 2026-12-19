import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {intersection} from 'polyclip-ts';
import {ringSignedArea,safeInset} from '../src/world/arch/tectonic-kernel.js';
import {HOST,MAIN,SOUTH,towerFrame,roofOfPodium,buildPertaminaHeadOffice,buildPerwiraHeritage,perwiraLogoMeshes} from '../src/world/landmarks/perwira-pertamina.js';
import {BANTENG_CURATION} from '../src/world/landmarks/banteng-plan.js';
import outlines from '../src/world/landmarks/perwira-brand-contours.json' with {type:'json'};
const A=poly=>poly.reduce((n,[outer,...holes])=>n+Math.abs(ringSignedArea(outer))-holes.reduce((z,r)=>z+Math.abs(ringSignedArea(r)),0),0);
const fixture=(rows,q)=>{
  const points=flat=>flat.flatMap((v,i)=>i%2?[]:[[v*q,flat[i+1]*q]]);
  const frame=(x,z,a)=>({a,ry:-a,P:(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]});
  const ext=(rings,y,h)=>{const p=r=>r.map(([x,z])=>new THREE.Vector2(x,-z)),s=new THREE.Shape(p(rings[0]));s.holes=rings.slice(1).map(r=>new THREE.Path(p(r)));return new THREE.ExtrudeGeometry(s,{depth:h-y,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0);};
  const LK={frame,safeInset:(r,d)=>safeInset(r,d)||r,hollowParapet:(r,l,h,o,t)=>ext([r,safeInset(r,t)],l,h),polyLimasan:(r,y,h)=>ext([r],y,y+h)};
  const geo=[], ids=new Set(), put=(m,g,id)=>{geo.push([m,g]);ids.add(id)};
  const box=(f,u,v,y,l,h,d)=>{const[x,z]=f.P(u,v);return new THREE.BoxGeometry(l,h,d).rotateY(f.ry).translate(x,y+h/2,z);};
  const cyl=(x,z,y,h,r,s,n)=>new THREE.CylinderGeometry(s,r,h,n).translate(x,y+h/2,z);
  const ctx={BID:new Map([[HOST,11]]),FT:{11:{}},REC:{b:rows.filter(r=>r.k==='b'),p:rows.filter(r=>r.k==='p')},LMSKIP:new Set(),LK,LMK:{put},ext,box,cyl,pts2:points,orient:r=>r};
  return {ctx,geo,ids,points};
};
test('the crown wordmark has the actual three emblem islands, nine letters and four through-holes',()=>{
 assert.equal(outlines.filter(p=>p.tone!=='ink').length,3);assert.equal(outlines.filter(p=>p.tone==='ink').length,9);
 assert.equal(outlines.reduce((sum,p)=>sum+p.loops.length-1,0),4);
 const n=[-.884,.467],L=Math.hypot(...n);n[0]/=L;n[1]/=L;
 let min=Infinity,max=-Infinity,Y=-Infinity;
 for(const [,g]of perwiraLogoMeshes(0,0,77-8.15,n,true,14)){
  const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const d=p.getX(i)*n[0]+p.getZ(i)*n[1];min=Math.min(min,d);max=Math.max(max,d);Y=Math.max(Y,p.getY(i));}g.dispose();
 }
 assert.ok(Math.abs(min)<1e-5&&Math.abs(max-.19)<1e-5);assert.ok(Y<77-.1,'brand stays on its crown, not in the sky');
});
for(const atlas of ['world','world-canonical']){
 const all=JSON.parse(gunzipSync(fs.readFileSync('public/compiled/'+atlas+'.json.gz'))),q=all[0].q;
 const rows=all.filter(r=>[HOST,MAIN,SOUTH,'w328302014'].includes(r.id));
 test(atlas+': one owner, single podium roof, west sign on true 28 m end, nothing emitted with NaN coordinates',()=>{
  const {ctx,points,geo,ids}=fixture(rows,q),ring=id=>points(rows.find(r=>r.id===id).r[0]),main=ring(MAIN),south=ring(SOUTH),host=ring(HOST),roof=roofOfPodium(host,main,south);
  assert.equal(BANTENG_CURATION[HOST].own,true);assert.equal(BANTENG_CURATION[HOST].t,'office');
  const F=towerFrame(main);assert.equal(F.sides.length,4);assert.ok(F.west.l>28&&F.west.l<30&&F.north.l>60&&F.west.n[0]<-.85);
  assert.ok(Math.abs(A(roof)+A([[main]])+A([[south]])-A([[host]]))<0.01);
  for(const upper of [main,south])assert.ok(A(intersection(roof,[upper]))<1e-5,'no roof faces under the taller part');
  const mat=new Proxy({},{get:(_,k)=>k});buildPertaminaHeadOffice(ctx,mat);
  assert.deepEqual([...ids],[11]);assert.deepEqual([...ctx.LMSKIP].sort(),[MAIN,SOUTH].sort());assert.ok(ctx.FT[11].top>77);
  buildPerwiraHeritage(ctx,{ring:ring('w328302014'),fid:18},mat);assert.deepEqual([...ids],[11,18]);assert.ok(geo.length>150 && geo.length<650);
  for(const [k,g]of geo){assert.equal(typeof k,'string');assert.ok(g.getAttribute('position').count>0);for(const x of g.getAttribute('position').array)assert.ok(Number.isFinite(x));g.dispose();}
 });
}
