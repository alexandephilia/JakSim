import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { intersection } from 'martinez-polygon-clipping';
import * as THREE from 'three';
import { TIGA_DARI_ID, PLATARAN_POND_ID, plataranRoofPlan, plataranAprons, emitTigaDari } from '../src/world/landmarks/plataran-tiga-dari.js';
import { SENAYAN_GBK_DPR_CURATION } from '../src/world/landmarks/senayan-gbk-dpr.js';

const area=r=>Math.abs(r.reduce((a,[x,z],i)=>{const b=r[(i+1)%r.length];return a+x*b[1]-z*b[0];},0))*.5;
const closed=r=>[...r,r[0]];
const net=p=>p?.reduce((z,rr)=>z+rr.reduce((a,r,i)=>a+(i?-1:1)*area(r),0),0)||0;
const frame=(x,z,a)=>({x,z,a});

function street(a,b,w){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),nx=-dz*w/2/d,nz=dx*w/2/d;
  return [[closed([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]])]];
}
for(const suffix of['','-canonical'])test('Tiga Dari stays on its traced building/road/water parcel '+(suffix||'legacy'),t=>{
  const a=JSON.parse(gunzipSync(fs.readFileSync('public/compiled/world'+suffix+'.json.gz')));
  const q=a[0].q,decode=arr=>Array.from({length:arr.length/2},(_,i)=>[q*arr[i*2],q*arr[i*2+1]]);
  const host=decode(a.find(r=>r.id===TIGA_DARI_ID).r[0]);
  const pond=decode(a.find(r=>r.id===PLATARAN_POND_ID).r[0]);
  const input={host,roads:a.filter(r=>r.k==='r'),areas:a.filter(r=>r.k==='a'),buildings:a.filter(r=>r.k==='b'),decode};
  const plan=plataranRoofPlan(host), roofs=plan.map(p=>[[closed(p.roof)]]);assert.equal(plan.length,3);
  for(let i=0;i<plan.length;i++){
    const roof=roofs[i];
    assert.ok(net(roof)>70);
    assert.ok(Math.abs(net(roof)-net(intersection(roof,[[closed(host)]])))<.6,'roof strays from footprint');
    for(let j=i+1;j<plan.length;j++)assert.ok(net(intersection(roofs[i],roofs[j]))<1e-6,'competing roof owners');
    assert.ok(net(intersection(roof,[[closed(pond)]]))<1e-6,'roof overlies pond');
  }
  const aprons=plataranAprons(input).map(p=>[p.map(closed)]);
  const expected=aprons.reduce((s,p)=>s+net(p),0);
  assert.ok(expected>35&&expected<200,'real paved threshold '+expected);
  for(const apron of aprons){
    assert.ok(net(intersection(apron,[[closed(pond)]]))<1e-6);
    for(const b of input.buildings){
      if(!b.r?.[0]?.some((n,i,p)=>!(i%2)&&n*q>-2370&&n*q< -2235&&p[i+1]*q>4228&&p[i+1]*q<4340))continue;
      assert.ok(net(intersection(apron,[[closed(decode(b.r[0]))]]))<1e-6,'apron covers '+b.id);
    }
    for(const r of input.roads) {
      if(r.y||r.underpass||!r.p?.some((n,i,p)=>!(i%2)&&n*q>-2370&&n*q< -2235&&p[i+1]*q>4228&&p[i+1]*q<4340))continue;
      const pts=decode(r.p);for(let i=1;i<pts.length;i++)if(Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])>.1)
        assert.ok(net(intersection(apron,street(pts[i-1],pts[i],r.w||2)))<.015,'landing over '+r.id);
    }
  }
  const made=[],mats=Object.fromEntries(['stone','roof','glass','wood','metal','lighting','apron'].map(k=>[k,k]));
  emitTigaDari({...input,ring:host,orient:r=>r,frame,box:(...args)=>args,ext:(...args)=>args,put:(m,g)=>made.push([m,g]),mats});
  assert.equal(made.filter(([m])=>m==='roof').length,3);
  let max=-Infinity;
  for(const [,g] of made.filter(([m])=>m==='roof')) {
    g.computeBoundingBox();max=Math.max(max,g.boundingBox.max.y);
    const p=g.attributes.position;
    const f=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3();
    for(let i=0;i<p.count;i+=3){
      f.fromBufferAttribute(p,i);u.fromBufferAttribute(p,i+1).sub(f);v.fromBufferAttribute(p,i+2).sub(f);
      assert.ok(w.crossVectors(u,v).lengthSq()>1e-9,'degenerate pitched roof facet');
    }
  }
  assert.ok(Math.abs(max-SENAYAN_GBK_DPR_CURATION[TIGA_DARI_ID].h)<.02);
  t.diagnostic(plan.length+' roofs and '+expected.toFixed(1)+'m² of hand-traced path/road/water-clipped threshold.');
});
