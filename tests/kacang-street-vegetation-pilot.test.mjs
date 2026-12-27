import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { initMath } from '../src/core/math.js';
import { initLandmarkToolkit } from '../src/world/landmarks/toolkit.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { filletGroundRoad } from '../src/world/roads.js';
import { makeKacangContainerFoliage } from '../src/world/vegetation/kacang-container-guild.js';

const oldWindow=globalThis.window;
globalThis.window={location:{search:'?streetGrammar=1'}};
const {initKebonKacangIxPrecinct}=await import('../src/world/landmarks/kebon-kacang-ix-precinct.js');
if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;

test('container guilds are deterministic and stay inside their planted extent',()=>{
  const gs=['palm','ficus','roof'].map(form=>makeKacangContainerFoliage(form,79,.35,.16));
  assert.notDeepEqual(gs[0].xyz,gs[1].xyz);
  assert.deepEqual(gs[2],makeKacangContainerFoliage('roof',79,.35,.16));
  for(const g of gs){
    assert.ok(g.triangles>72 && g.triangles<450,String(g.triangles));
    assert.equal(g.xyz.length,g.color.length);
    assert.ok(g.xyz.every(Number.isFinite)&&g.color.every(v=>v>0&&v<.27));
    let h=0;
    for(let i=0;i<g.xyz.length;i+=3){
      assert.ok(Math.hypot(g.xyz[i],g.xyz[i+2])<=.351);
      assert.ok(g.xyz[i+1]>=0);
      h=Math.max(h,g.xyz[i+1]);
    }
    assert.ok(h>.2&&h<.68);
  }
});
for(const suffix of ['', '-canonical'])test('native '+(suffix||'default')+': only the existing IX planters receive pilot foliage',async()=>{
  const all=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world'+suffix+'.json.gz',import.meta.url))));
  const q=all[0].q, pts=a=>Array.from({length:a.length/2},(_,i)=>[a[2*i]*q,a[2*i+1]*q]);
  const local=r=>{const p=r.r?.[0]||r.p;return p?.some((v,i)=>i%2===0&&v*q>-1140&&v*q<-890&&p[i+1]*q>580&&p[i+1]*q<790);};
  const buildings=all.filter(r=>r.k==='b'&&local(r)),rds=all.filter(r=>r.k==='r'&&!r.y&&!r.underpass&&local(r));
  const mat=new THREE.MeshStandardMaterial(), bById=new Map(buildings.map(b=>[b.id,b])), forms=[], basin=[];
  const ctx={Qd:q,REC:{b:buildings,r:rds,w:[],a:all.filter(r=>r.k==='a')},pts2:pts,patch:m=>m,archSolidPBR:m=>m,archGlassPBR:m=>m,
    CUSTOM_STERILE_RECTS:[],state:{EXTRA_TREES:[]},scene:new THREE.Scene(),FT:{},goldM:mat,w1PO:{},
    addDet(id,fn){const b=bById.get(id);if(b)fn({fid:id,ring:ctx.orient(b.r.map(pts))[0],b});}};
  initMath(ctx);
  await initLandmarkToolkit(ctx);
  Object.assign(ctx,{box:ctx.LK.box,cyl:ctx.LK.cyl,ext:ctx.LK.ext,obbOf:ctx.LK.obbOf});
  ctx.ROADS=rds.map(r=>({r,pl:new ctx.PL(filletGroundRoad(r,pts(r.p),false)),y0:.305}));
  ctx.roadIntel=createRoadCorridorIndex(ctx.ROADS);
  ctx.LMK={put(m,g,fid,a){
    if(a?.role==='vegetation'){
      g.computeBoundingBox();
      const b=g.boundingBox;
      assert.ok(a.noSpatial);
      assert.ok(b.min.x>=-1035&&b.max.x<=-920&&b.min.z>=620&&b.max.z<=790);
      const p=g.attributes.position;
      assert.ok(p.array.every(Number.isFinite));
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        assert.ok(ctx.roadIntel.minGroundEdgeClearance(x,z,{driveOnly:true,maxDist:18})>.10);
      }
      if(m.vertexColors)forms.push([fid,p.count/3,b.min.y,b.max.y,b.min.z,b.max.z]);else basin.push([fid,b.min.y]);
    }
    g.dispose();
  }};
  initKebonKacangIxPrecinct(ctx);
  assert.ok(forms.some(p=>p[0]==='w497054826'&&p[2]>6),JSON.stringify(forms));
  assert.ok(forms.some(p=>p[0]===-1&&p[2]>.40&&p[3]<1.25&&p[4]>708&&p[5]<709),JSON.stringify(forms));
  assert.ok(forms.every(p=>p[0]==='w497054826'||(p[0]===-1&&p[4]>708)),JSON.stringify(forms));
  assert.ok(forms.reduce((n,p)=>n+p[1],0)<1300,JSON.stringify(forms));
  console.log(JSON.stringify({suffix,leafTri:forms.reduce((n,p)=>n+p[1],0),containerRows:forms.length,soilContainers:basin.length}));
  assert.deepEqual(ctx.state.EXTRA_TREES,[]);
  assert.ok(basin.length>=2&&basin.length<=4,JSON.stringify(basin));
});

