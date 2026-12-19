import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import zlib from 'node:zlib';import * as THREE from 'three';
import {pointInPoly} from '../src/world/landmarks/monas-park-plan.js';
import {safeInset} from '../src/world/arch/tectonic-kernel.js';
import {railEdgeSite,RAIL_SITE_CURATION,buildStreetAlia,buildKaltim,buildPublicGarage,buildStreetWing,plantPublicVerge} from '../src/world/landmarks/kebon-sirih-rail.js';
const load=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/'+n+'.json.gz')));
const frame=(x,z,a)=>({a,ry:-a,P:(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]});
const m={navy:'navy',white:'white',trav:'trav',stone:'stone',glass:'glass',dark:'dark',alu:'alu',roof:'roof',pave:'pave'};
function layers(fn,b,roads=[],q=.5){const parts=[],ctx={REC:{r:roads},Qd:q,LMK:{put:(mat,g,id)=>{assert.equal(id,89);parts.push({mat,g})}},LK:{frame,safeInset,ext:(rings,y,t)=>({rings,y,t,type:'slab'}),hollowParapet:(ring,y,t)=>({ring,y,t,type:'parapet'}),box:(fr,u,v,y,w,h,d)=>({center:fr.P(u,v),y,w,h,d,type:'box'}),polyLimasan:(ring,y,h)=>({ring,y,h,type:'hip'})}};fn(ctx,b,m);return parts;}
for(const name of ['world','world-canonical']){
 const a=load(name),q=a[0].q,build=id=>{const src=a.find(r=>r.k==='b'&&r.id===id);assert.ok(src);let pts=src.r[0];return {ring:Array.from({length:pts.length/2},(_,i)=>[pts[i*2]*q,pts[i*2+1]*q]),fid:89};};
 const S=railEdgeSite(a,q);
 test(name+': crowns, road access and rail corridor remain separate',()=>{assert.equal(S.trees.length,11);assert.equal(S.roads.length,10);for(const [x,z] of S.trees)assert.ok(S.clearance(x,z)>3.3);let c={REC:{b:[],l:[],r:[]},state:{}};plantPublicVerge(c);plantPublicVerge(c);assert.equal(c.state.EXTRA_TREES.length,11);});
 test(name+': flat public parking lid replaces the false office block and rooftop PV',()=>{let b=build('w492896438'),s=layers(buildPublicGarage,b);assert.ok(!s.some(x=>x.mat==='glass'||x.mat==='dark'||x.mat==='roof'));assert.ok(s.some(x=>x.g.type==='slab'&&x.mat==='white'&&x.g.y===13.9));assert.equal(s.filter(x=>x.g.type==='parapet').length,4);for(const {g} of s.filter(o=>o.g.type==='box'))assert.ok(pointInPoly(...g.center,b.ring));});
 test(name+': Alia is seven stories with a single sign and aprons inside the mapped drive',()=>{let b=build('w483365944'),s=layers(buildStreetAlia,b,a.filter(r=>r.k==='r'),q);assert.equal(s.filter(x=>x.mat==='dark'&&x.g.type==='slab').length,7);assert.ok(s.some(x=>x.g instanceof THREE.BufferGeometry));let p=s.filter(x=>x.mat==='pave');assert.equal(p.length,2);for(let {g} of p)for(let [x,z] of g.rings[0]){assert.ok(!pointInPoly(x,z,b.ring));for(let {p,rad} of S.roads)for(let i=1;i<p.length;i++){let [a,b]=p[i-1],[c,d]=p[i],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));assert.ok(Math.hypot(x-a-t*dx,z-b-t*dz)>rad+.4);}}});
 test(name+': west-side roofs remain inside their recorded building; no invented tenants',()=>{for(const [id,fn,flag] of [['w483365954',buildKaltim,true],['w483365955',buildKaltim,false],['w483365953',buildStreetWing,true],['w483365951',buildStreetWing,false]]){assert.equal(RAIL_SITE_CURATION[id].own,true);let b=build(id),parts=layers((c,b,m)=>fn(c,b,m,flag),b);for(const {g} of parts.filter(x=>x.g.type==='hip'))for(const v of g.ring)assert.ok(pointInPoly(...v,b.ring));}});
}

