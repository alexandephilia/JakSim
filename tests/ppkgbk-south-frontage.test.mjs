import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';import fs from 'node:fs';
import {SENAYAN_PRECINCT_CURATION as south} from '../src/world/landmarks/senayan-precinct-detail.js';
import {SENAYAN_GBK_DPR_CURATION as west} from '../src/world/landmarks/senayan-gbk-dpr.js';
import {ppkAuditoriumRoof} from '../src/world/landmarks/ppk-auditorium-roof.js';
for(const name of ['world','world-canonical'])test(name+': GBK Directorate office and square auditorium keep different roles, footprints and roof heights',()=>{
 const a=JSON.parse(gunzipSync(fs.readFileSync('public/compiled/'+name+'.json.gz')));
 const b=a.find(b=>b.id==='w119772934'),w=a.find(b=>b.id==='w119772913');
 const ring=r=>r.r[0].reduce((p,n,i)=>i%2?p:[...p,[n*a[0].q,r.r[0][i+1]*a[0].q]],[]);
 const hall=south[b.id],tower=west[w.id];assert.ok(hall.n.includes('Auditorium'));assert.equal(hall.t,'public');assert.equal(tower.t,'government_office');assert.ok(tower.n.includes('KONI Pusat'));assert.equal(tower.h,42);assert.ok(tower.h>2*hall.h);
 const {main,cap}=ppkAuditoriumRoof(ring(b));
 main.computeBoundingBox();cap.computeBoundingBox();assert.equal(main.attributes.position.count,24);assert.equal(cap.attributes.position.count,12);
 assert.equal(main.boundingBox.max.y,cap.boundingBox.min.y);assert.ok(Math.abs(cap.boundingBox.max.y-hall.h)<.001);
 const seamSets=[main,cap].map(g=>{let s=new Set(),p=g.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-main.boundingBox.max.y)<.001)s.add(p.getX(i)+':'+p.getZ(i));return s;});
 assert.equal(seamSets[0].size,4);assert.deepEqual(seamSets[0],seamSets[1]);
 assert.ok(ring(b).reduce((s,p)=>s+p[1],0)/ring(b).length < ring(w).reduce((s,p)=>s+p[1],0)/ring(w).length);
});
