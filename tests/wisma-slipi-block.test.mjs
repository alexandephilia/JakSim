import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {initMath} from '../src/core/math.js';
import {initLandmarkToolkit} from '../src/world/landmarks/toolkit.js';
import {pointInRing,distToRingBoundary} from '../src/world/arch/tectonic-kernel.js';
import {buildWismaSlipi,buildWismaGarage,buildRbiRoof,slipiAxes,RBI_GROVE,RBI_LAWNS} from '../src/world/landmarks/wisma-slipi-block.js';
const ids=['w121243102','w698260775','w120911812','w494099379','w494099242'];
const palettes=Object.fromEntries('stone glass pearl silver dark sage'.split(' ').map(k=>[k,k]));
const near=([x,z])=>x>=-3540&&x<=-3370&&z>170&&z<590;
for(const world of ['world','world-canonical']){
  test(world+' · Slipi office, helipad, garage, bank, pharmacy, RBI drive and canopy',async t=>{
    const data=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+world+'.json.gz',import.meta.url))));
    const q=data[0].q,pts=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]);
    const b=data.filter(r=>r.k==='b'&&pts(r.r[0]).some(near));
    const roads=data.filter(r=>r.k==='r'&&!r.y&&pts(r.p).some(near)).map(r=>({id:r.id,p:pts(r.p),w:r.w}));
    const clearance=([x,z],filter=null)=>Math.min(...roads.filter(r=>!filter||filter.includes(r.id)).flatMap(r=>r.p.slice(1).map(([u,v],i)=>{
      const [a,c]=r.p[i],dx=u-a,dz=v-c,tt=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)));
      return Math.hypot(a+dx*tt-x,c+dz*tt-z)-r.w*.5;
    })));
    const ctx={REC:{b,p:[]},Qd:q,pts2:pts,patch:m=>m};
    initMath(ctx);await initLandmarkToolkit(ctx);
    const hosts=ids.map((id,fid)=>{const r=b.find(r=>r.id===id);assert.ok(r);return {fid,r:{...r,h:fid===0?58:18},ring:ctx.orient(r.r.map(pts))[0]};});
    const calls=[];
    ctx.roadNear=(x,z,i,rr)=>clearance([x,z])<rr;
    ctx.LMK={put(m,g,fid,meta={role:'letters'}){
      const pos=g.attributes.position;
      assert.ok(m&&pos.array.every(Number.isFinite));
      g.computeBoundingBox();
      calls.push({box:g.boundingBox,role:meta.role,id:fid,tri:(g.index||pos).count/3,g});
    }};
    buildWismaSlipi(ctx,hosts[0],palettes);buildWismaGarage(ctx,hosts[1],palettes);
    const group=name=>calls.filter(c=>c.role===name);
    assert.equal(group('office-glass').length,14);assert.equal(group('lobby').length,1);
    assert.equal(group('deck').length,7);assert.equal(group('plant-bank').length,4);
    assert.equal(group('H').length,3);assert.equal(group('porch-pier').length,2);
    const c=group('marked-roof')[0].box.getCenter(new THREE.Vector3()),{f}=slipiAxes(ctx,hosts[0].ring);
    assert.ok(Math.hypot(c.x-f.cx,c.z-f.cz)<.12);
    for(const item of [...group('H'),...group('marked-roof'),...group('plant-bank')]){
      const p=item.g.attributes.position;
      for(let i=0;i<p.count;i++)assert.ok(pointInRing(p.getX(i),p.getZ(i),hosts[0].ring));
    }
    for(const item of group('porch-pier')){
      const p=item.g.attributes.position;
      for(let i=0;i<p.count;i++)assert.ok(clearance([p.getX(i),p.getZ(i)])>.20,'pier in lane');
    }
    assert.ok(group('canopy')[0].box.min.y>=4.5);
    assert.ok(clearance([-3448,414.8],['w556968491'])<0,'former court crosses driveway');
    const trees=RBI_GROVE.map(v=>[clearance(v),Math.min(...b.map(r=>{const rg=pts(r.r[0]);return (pointInRing(...v,rg)?-1:1)*distToRingBoundary(...v,rg)}))]);
    assert.ok(trees.filter(([d,b])=>d>=3.5&&b>=4.5).length>=7,JSON.stringify(trees));
    for(const lawn of RBI_LAWNS)for(let i=0;i<lawn.length;i++){
      const [x,z]=lawn[i],next=lawn[(i+1)%lawn.length];
      for(let j=0;j<=10;j++){const u=x+(next[0]-x)*j/10,v=z+(next[1]-z)*j/10;
        assert.ok(clearance([u,v])>.42,'lawn crosses drive '+[u,v]);}
    }
    buildRbiRoof(ctx,hosts[2],{tile:'tile',dark:'dark'},8.2);
    assert.equal(group('rooflight').length,6);
    const coords=group('rooflight').map(r=>r.box.getCenter(new THREE.Vector3()));
    assert.ok(Math.max(...coords.map(v=>v.x))-Math.min(...coords.map(v=>v.x))<5);
    assert.ok(Math.max(...coords.map(v=>v.z))-Math.min(...coords.map(v=>v.z))>68);
    const mat=new THREE.MeshBasicMaterial(),ray=new THREE.Raycaster();
    const top=group('ridge').concat(group('rooflight')).map(o=>{const m=new THREE.Mesh(o.g,mat);m.name=o.role;return m;});
    for(const pt of coords){ray.set(new THREE.Vector3(pt.x,35,pt.z),new THREE.Vector3(0,-1,0));
      assert.equal(ray.intersectObjects(top,false)[0].object.name,'rooflight');}
    for(const hip of group('hip')){const n=hip.g.attributes.normal,p=hip.g.attributes.position;assert.ok(n.getY(0)>.75,'inverted roof');
      const {f:rf}=slipiAxes(ctx,hosts[2].ring);assert.ok((p.getX(12)-rf.cx)*n.getX(12)+(p.getZ(12)-rf.cz)*n.getZ(12)>0,'inward fascia');}
    const tri=calls.reduce((a,c)=>a+c.tri,0);assert.ok(tri<5500,tri);
    t.diagnostic(JSON.stringify({tri,emissions:calls.length,groveEnvelope:trees,canopyMin:group('canopy')[0].box.min.y}));
  });
}
