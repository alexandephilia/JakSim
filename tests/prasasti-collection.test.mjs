import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { initMath } from '../src/core/math.js';
import { initLandmarkToolkit } from '../src/world/landmarks/toolkit.js';
import { emitPrasastiCollection } from '../src/world/landmarks/prasasti-collection.js';
import { LOCAL_WALK_SURFACES as surfaces } from '../src/world/landmarks/prasasti-walk-surfaces.js';
import * as P from '../src/world/landmarks/prasasti-plan.js';

const inside=(x,z,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if(((b>z)!==(d>z))&&(x<(c-a)*(z-b)/(d-b)+a))hit=!hit;}return hit;};
const on=(x,z,ps)=>ps.some(p=>inside(x,z,p[0])&&!p.slice(1).some(h=>inside(x,z,h)));
test('single actual through-walk joins garden forks without duplicate paving or transecting stone exhibits',()=>{
 execFileSync(process.execPath,['scripts/bake-prasasti-walks.mjs','--check'],{cwd:new URL('../',import.meta.url)});
 assert.equal(surfaces.paving.length,1);
 for(const {a,b,w} of P.WALKS){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(a[1]-b[1])/l,nz=(b[0]-a[0])/l;
  for(let k=1;k<17;k++)for(const side of [-.41,0,.41]){
   const u=a[0]+(b[0]-a[0])*k/17+side*w*nx,v=a[1]+(b[1]-a[1])*k/17+side*w*nz;
   assert.ok(on(u,v,surfaces.paving)&&!on(u,v,surfaces.edging),'ambiguous paving '+[u,v]);
   assert.ok(P.exhibitGap(u,v)>.05);
   assert.ok(P.insideBy(P.POLY,...P.world(u,v),.35));
  }
 }
 for(const [x,z] of P.GRAVES)assert.ok(P.walkGap(...P.local(x,z))>=1.48);
 for(const [x,z,sp,scale] of P.TREES){
  assert.ok(P.walkGap(...P.local(x,z))>.77);assert.ok(P.crownRoom(x,z,sp,scale)>=0,sp+' clips a collection exhibit');
 }
 assert.equal(P.H_PIERS.length,13);assert.ok(P.H_PIERS.every(([u,v])=>P.walkGap(u,v)>1.05&&P.insideBy(P.POLY,...P.world(u,v),1.18)));
});
test('three stepped bright-on-dark identities are legible left to right and are outside the visitor/parking opening',()=>{
 assert.deepEqual(P.ENTRANCE_PILLARS.map(q=>q.word),['MUSEUM','TAMAN','PRASASTI']);
 const [a,b,c]=P.ENTRANCE_PILLARS;
 assert.ok(a.v>b.v&&b.v>c.v&&b.top>a.top&&a.top>c.top);
 for(const q of P.ENTRANCE_PILLARS){
  assert.ok(P.insideBy(P.PLAZA,...P.world(q.u,q.v),.7));
  assert.ok(q.v>3.4&&Math.abs(q.v-P.MOTO_BAY.v)>P.MOTO_BAY.depth*.5+.72);
 }
});
test('inventory-specific monuments and the six silhouettes are emitted once under the museum owner',async()=>{
 const g={}, pieces=[], words=[];
 const ctx={patch:m=>m,state:{},WORLD_ANCHORS:{},archSolidPBR:(m,k)=>k,archGlassPBR:(m,k)=>k,stoneLM:'stone',matAndesite:'andesite',REC:{b:[]}};
 initMath(ctx);await initLandmarkToolkit(ctx);
 Object.assign(ctx,{box:ctx.LK.box,cyl:ctx.LK.cyl,LMK:{put(m,geo,fid){
   assert.equal(fid,'w199031142');geo.computeBoundingBox();const bounds=geo.boundingBox;
   assert.ok(bounds.min.toArray().every(Number.isFinite)&&bounds.max.toArray().every(Number.isFinite));
   const k=geo.userData.prasastiFeature;
   if(k){(g[k]??=[]).push({m,min:bounds.min.toArray(),max:bounds.max.toArray()});pieces.push(k);}else if(m==='prWhite'){words.push(bounds);}
   geo.dispose();}}});
 emitPrasastiCollection(ctx,'w199031142');
 assert.equal(Object.keys(g).filter(k=>k.startsWith('collection-')).length,6);
 assert.equal(Object.keys(g).filter(k=>k.startsWith('h-pier-')).length,13);
 assert.equal(Object.keys(g).filter(k=>k.startsWith('sign-')).length,4);
 assert.ok(words.length>=19,'letters emitted from all three inscriptions');
 const high=k=>Math.max(...g['collection-'+k].map(p=>p.max[1]));
 assert.ok(high('mourner')<1.6&&high('perie')>7.5&&high('pastor')>4.3&&high('staal')>4.8&&high('raffles')<1.4);
 assert.ok(g['collection-pastor'].some(p=>p.m==='prIron'&&p.max[1]>4));
 assert.ok(!g['collection-pastor'].some(p=>p.m==='prMarble'));
 assert.ok(g['collection-raffles'].filter(p=>p.m==='prGothic').length>=32);
 for(const q of P.EXHIBITS) assert.ok(P.walkGap(q.u,q.v)>q.r+.25,q.id);
});
