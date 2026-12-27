import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {initMath} from '../src/core/math.js';
import {initLandmarkToolkit} from '../src/world/landmarks/toolkit.js';
import {pointInRing,distToRingBoundary} from '../src/world/arch/tectonic-kernel.js';
import {TWIN_COLORS,TWIN_IDS,PANIN_LAWN,PANIN_TREES,RSAB_PARKING,SLIPI_BACK_ROOFS_CURATION,buildTwinPlaza,buildSlipiCcb,buildAmarisSlipi,buildPaninLife,buildSlipiBackRoof} from '../src/world/landmarks/slipi-tomang-frontage.js';
for(const world of ['world','world-canonical'])test(world+' · named Slipi frontage matches five separate footprints and safe park aisles',async t=>{
  const d=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+world+'.json.gz',import.meta.url)))),q=d[0].q;
  const pts=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]),zone=([x,z])=>x>-3410&&x<-3250&&z>-170&&z<183;
  const roads=d.filter(r=>r.k==='r'&&!r.y&&pts(r.p).some(zone)).map(r=>({p:pts(r.p),w:r.w}));
  const buildings=d.filter(r=>r.k==='b'&&pts(r.r[0]).some(zone)).map(r=>({id:r.id,rg:pts(r.r[0])}));
  const bClear=(x,z)=>Math.min(...buildings.map(r=>(pointInRing(x,z,r.rg)?-1:1)*distToRingBoundary(x,z,r.rg)));
  function distance(x,z){return Math.min(...roads.flatMap(r=>r.p.slice(1).map(([u,v],i)=>{
    const [a,b]=r.p[i],dx=u-a,dz=v-b,l=Math.hypot(dx,dz),f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(l*l||1)));
    return Math.hypot(x-a-f*dx,z-b-f*dz)-r.w/2;
  })))}
  const ctx={REC:{b:buildings,p:[]},Qd:q,pts2:pts,patch:m=>m,roadNear:(x,z,i,r)=>distance(x,z)<r};
  initMath(ctx);await initLandmarkToolkit(ctx);ctx.edges=ctx.LK.edges;
  const palette=Object.fromEntries('socle base glass white dark red blue metal roof stone letters wall tile ash ccbBlue'.split(' ').map(k=>[k,k]));
  palette.ribbon=TWIN_COLORS;palette.colors=['lemon','navy','coral','lime'];
  const items=[];
  ctx.LMK={put(m,g,fid,meta={role:'letters'}){
    assert.ok(m);const p=g.attributes.position;assert.ok(p.array.every(Number.isFinite));g.computeBoundingBox();
    items.push({g,fid,m,role:meta.role,tri:(g.index||p).count/3,box:g.boundingBox});
  }};
  const own=(id,fid,h)=>{
    const entry=buildings.find(r=>r.id===id);assert.ok(entry,id);return {r:{h},fid,ring:ctx.orient([entry.rg])[0]};
  };
  buildTwinPlaza(ctx,own(TWIN_IDS[0],0,84),palette,false);
  buildTwinPlaza(ctx,own(TWIN_IDS[1],1,85),palette,true);
  buildSlipiCcb(ctx,own('w122159934',2,31),palette);
  buildAmarisSlipi(ctx,own('w500574525',3,42),palette);
  buildPaninLife(ctx,own('w122159891',4,35.75),palette);
  for(const [i,[id,key]] of Object.entries(SLIPI_BACK_ROOFS_CURATION).entries()){
    assert.ok(buildings.some(b=>b.id===id),id);buildSlipiBackRoof(ctx,own(id,5+i,key[0]),palette,key);
  }
  const group=name=>items.filter(i=>i.role===name);
  assert.equal(group('twin-ribbon').length,43);
  assert.equal(new Set(group('twin-ribbon').map(i=>i.m)).size,12);
  assert.equal(group('amaris-color-inlay').length,8);
  assert.equal(group('ccb-official-coin').length,2);
  assert.equal(group('panin-glazing').length,16);
  assert.equal(group('panin-sloping-cap').length,1);
  const n=group('panin-sloping-cap')[0].g.attributes.normal;
  assert.ok(Array.from({length:n.count},(_,i)=>n.getY(i)).some(y=>y>.9),'sloped cap top');
  assert.equal(group('rear-plinth').length,11);
  function edgeClear(ring){
    return ring.every(([x,z],i)=>Array.from({length:12},(_,j)=>j/12).every(u=>{
      const [a,b]=ring[(i+1)%ring.length],v=x+u*(a-x),w=z+u*(b-z);return distance(v,w)>.45&&bClear(v,w)>.2;
    }));
  }
  assert.ok(edgeClear(PANIN_LAWN));
  const bays=[];
  for(const row of RSAB_PARKING)for(let k=0;k<row.count;k++){
    const x=row.x,z=row.z+2.78*k;
    if([-2.32,2.32].every(dx=>[-1.27,1.27].every(dz=>distance(x+dx,z+dz)>.38&&bClear(x+dx,z+dz)>.46)))bays.push([x,z]);
  }
  assert.ok(bays.length>=24,JSON.stringify(bays));
  const trees=PANIN_TREES.map(([x,z])=>[distance(x,z),bClear(x,z)]);
  assert.ok(trees.filter(([d,b])=>d>=2.5&&b>=2.8).length>=4);
  const triangles=items.reduce((a,b)=>a+b.tri,0);
  assert.ok(triangles<11200,"frontage triangle budget: "+triangles);
  t.diagnostic(JSON.stringify({bays:bays.length,frontageTris:triangles,trees}));
});
