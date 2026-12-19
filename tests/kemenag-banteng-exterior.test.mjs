import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import {createTectonicGrammar} from '../src/world/landmarks/tectonic-grammar.js';
import {KEMENAG_CASTINGS} from '../src/world/landmarks/kemenag-emblem-trace.js';
import {putKemenagEndScreen,putKemenagRoofCores,putKemenagFrontageMonument} from '../src/world/landmarks/kemenag-banteng.js';
const frame=(x,z,a)=>({a,ry:-a,u:[Math.cos(a),Math.sin(a)],v:[-Math.sin(a),Math.cos(a)],P(u,v){return [x+u*this.u[0]+v*this.v[0],z+u*this.u[1]+v*this.v[1]];}});
const box=(f,u,v,y,w,h,d)=>{const [x,z]=f.P(u,v);return new THREE.BoxGeometry(w,h,d).rotateY(f.ry).translate(x,y+h/2,z);};
const inside=(x,z,r)=>r.reduce((v,a,i)=>{const b=r[(i+1)%r.length];return v^Number((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]);},0)===1;
const setup=()=>{const parts=[];const ctx={LK:{frame,box},LMK:{put:(m,g,f)=>parts.push({m,g,f})},inRing:inside};return {ctx,parts};};
const file=n=>new URL('../'+n,import.meta.url);
for(const atlas of ['expanded','canonical']){
 const a=JSON.parse(zlib.gunzipSync(fs.readFileSync(file('public/data/jakpus-'+atlas+'.json.gz')))),q=a[0].q;
 const host=a.find(r=>r.id==='w28705058'),hall=a.find(r=>r.id==='w122152292');
 const ring=host.r[0].filter((_,i)=>i%2===0).map((_,i)=>host.r[0].slice(2*i,2*i+2).map(x=>x*q));
 test(atlas+': pale roof housings are supported by the actual host and both end screens face outward',()=>{
   assert.equal(host.lv,8);assert.equal(hall.lv,5);
   const {ctx,parts}=setup();const tec=createTectonicGrammar(ctx);
   putKemenagRoofCores(ctx,ring,77,{wall:'wall',cap:'cap'},26.435);
   assert.equal(parts.filter(p=>p.m==='cap').length,3);
   for(const {g} of parts){let p=g.attributes.position;for(let k=0;k<p.count;k++)assert.ok(inside(p.getX(k),p.getZ(k),ring));}
   for(const [dx,dz] of [[.46,.89],[-.46,-.89]]){
    const e=tec.pickEdge(tec.chamferRing(ring,.65),dx,dz,37);
    assert.ok(e.nx*dx+e.nz*dz>.98);
    putKemenagEndScreen(ctx,e,77,{trim:'trim',ochre:'ochre',pattern:'pattern'},26.4);
    const p=parts.at(-1).g.attributes.position,dist=new Set;
    for(let i=0;i<p.count;i++)dist.add(Math.round(((p.getX(i)-e.mx)*e.nx+(p.getZ(i)-e.mz)*e.nz)*100));
    assert.deepEqual([...dist].sort((a,b)=>a-b),[74,77,78].filter(x=>dist.has(x)));
    assert.ok(dist.has(74)&&(dist.has(78)||dist.has(77)));
   }
 });
}
test('official relief has contour counters, a cast wall and two readable extruded name lines, on the street-monument face',()=>{
 assert.ok(KEMENAG_CASTINGS.some(group=>group.length>1));
 const {ctx,parts}=setup(), n=[.8,.6],x=240,z=-360;
 putKemenagFrontageMonument(ctx,{x,z,nx:n[0],nz:n[1]},42,{stone:'stone',metal:'metal',face:'face',letters:'letters',relief:'relief'});
 assert.ok(parts.filter(p=>p.m==='letters').length>=29);
 for(const part of parts){
   let p=part.g.attributes.position;assert.equal(part.f,42);
   for(let i=0;i<p.count;i++)assert.ok([p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite));
 }
 const g=parts.find(p=>p.m==='relief').g,p=g.attributes.position;
 assert.ok(p.count>1500&&p.count<16000);
 let lo=Infinity,hi=-Infinity;const keyset=new Set;
 for(let i=0;i<p.count;i+=3){
   const v=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(p,i+k));
   for(const a of v){const d=(a.x-x)*n[0]+(a.z-z)*n[1];lo=Math.min(lo,d);hi=Math.max(hi,d);}
   const ids=v.map(a=>a.toArray().map(k=>k.toFixed(5)).join(',')).sort().join('|');
   assert.ok(!keyset.has(ids),'duplicate cast surface');keyset.add(ids);
   const area=new THREE.Vector3().subVectors(v[1],v[0]).cross(new THREE.Vector3().subVectors(v[2],v[0])).length();
   assert.ok(area>1e-11,'zero-area cast triangle');
 }
 assert.ok(lo>.427&&hi<.450&&hi-lo>.020);
});
test('only the flat roof owns the ceremonial hall skyline; no rooftop wordmark or duplicate canopy badge',()=>{
 const s=fs.readFileSync(file('src/world/landmarks/pejambon-rspad-kkp.js'),'utf8'),a=s.indexOf("addDet('w28705058'"),b=s.indexOf("addDet('w122152292'",a);
 assert.ok(!s.slice(a,b).includes('put3DTextOnRing'));assert.ok(s.slice(a,b).includes("'KEMENTERIAN AGAMA'"));
 assert.ok(!/SphereGeometry|connectSkirt|cyl\(ocx/.test(s.slice(b,s.indexOf('/* 11)',b))));
});

// Portal has a real topological recess; the canopy terminates at set-back door leaves.
test('entrance shell core does not fill the photographed threshold/canopy opening',async()=>{
 const {putKemenagEntryPlinth}=await import('../src/world/landmarks/kemenag-banteng.js');
 const ring=[[-12,-5],[12,-5],[12,5],[-12,5]],{ctx,parts}=setup();
 ctx.LK.ext=(rings,lo,hi)=>({rings,lo,hi});
 const edge=createTectonicGrammar(ctx).pickEdge(ring,0,1,10);
 const m={stone:'stone',glass:'glass',floor:'floor',soffit:'soffit',trim:'trim'};
 const {ringWithPorch,mid,half,d}=putKemenagEntryPlinth(ctx,ring,edge,0,m);
 const spot=(u,depth)=>inside(...edge.fr.P(u,-edge.outS*depth),ringWithPorch);
 assert.equal(spot(mid,d*.55),false);assert.equal(spot(mid,d+.1),true);
 assert.equal(spot(mid-half-.5,d*.55),true);assert.equal(spot(mid+half+.5,d*.55),true);
 assert.equal(parts.filter(p=>p.m==='glass').length,4);
});

