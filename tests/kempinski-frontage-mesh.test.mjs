import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {portePanels, isKempinskiFrontWall, frontWallPanels, isKempinskiArrivalRoad} from '../src/world/landmarks/hotel-indonesia-frontage.js';
import {HI_PORTE as P,HI_LOBBY} from '../src/world/landmarks/hotel-indonesia-plan.js';

test('porte: every roof, fascia and soffit rectangle has exactly one surface owner',()=>{
  const panels=portePanels().map(({m,p})=>{
    const b=[0,1,2].map(i=>[Math.min(...p.map(q=>q[i])),Math.max(...p.map(q=>q[i]))]);
    const axis=b.findIndex(([x,y])=>x===y);assert.notEqual(axis,-1);
    return {b,p,axis,m};
  });
  for(const [i,a] of panels.entries())for(const b of panels.slice(i+1)) {
    if(a.axis!==b.axis||a.b[a.axis][0]!==b.b[a.axis][0])continue;
    const overlap=[0,1,2].filter(k=>k!==a.axis).map(k=>Math.min(a.b[k][1],b.b[k][1])-Math.max(a.b[k][0],b.b[k][0]));
    assert.ok(overlap.some(v=>v<=1e-9),a.m+' vs '+b.m);
  }
  const lamp=panels.filter(p=>p.m==='warmLed');assert.equal(lamp.length,1);
  const [a,b,c]=lamp[0].p;
  assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0,'soffit faces down, not into the roof');
  assert.ok(Math.min(...panels.flatMap(f=>f.p.map(q=>q[0])))<=HI_LOBBY.x1-.5,'roof meets the lobby glazing');
  assert.ok(panels.every(f=>f.b[1][0]>=P.y-.25),'drop-off headroom unchanged');
});

const sd=([x,z],[u,v],[a,b])=>{const dx=a-u,dz=b-v,t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-u-t*dx,z-v-t*dz);};
for(const variant of ['world','world-canonical'])test(variant+': wall is solid, keeps both real ends, and stays clear of the footpath and drives',()=>{
  const a=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+variant+'.json.gz',import.meta.url))));
  const q=a[0].q, pp=r=>Array.from({length:r.p.length/2},(_,i)=>[r.p[2*i]*q,r.p[2*i+1]*q]);
  const matched=a.find(r=>r.k==='bar').d.filter(r=>isKempinskiFrontWall(r.k,pp(r)));
  assert.equal(matched.length,1);
  const line=pp(matched[0]), faces=frontWallPanels(line);
  assert.ok(isKempinskiFrontWall('wall',[...line].reverse()));assert.ok(!isKempinskiFrontWall('fence',line));
  assert.ok(faces.some(f=>f.kind==='coping') && faces.some(f=>f.kind==='plinth'));
  for(const [i,t] of [line[0],line.at(-1)].entries()){
    const facesAtEnd=faces.filter(f=>f.end===i); assert.equal(facesAtEnd.length,6);
    for(const {p} of facesAtEnd){
      const x=p.reduce((s,q)=>s+q[0],0)/4,z=p.reduce((s,q)=>s+q[2],0)/4;
      assert.ok(Math.hypot(x-t[0],z-t[1])<1e-6,'must not extend into an opening');
    }
  }
  const ids=['w526737276','w1263586484','w203858763','w229295072','w489759712','w1263586486'];
  const roads=a.filter(r=>r.k==='r'&&ids.includes(r.id));assert.equal(roads.length,ids.length);
  // Check the actual curb-facing *edge*, not just the centre of the wall.
  for(const {p:f,end} of faces){
    if(end!==undefined)continue;
    for(const [p,b] of [[f[0],f[3]],[f[1],f[2]]])for(let j=0;j<=64;j++){
      const pt=[p[0]+(b[0]-p[0])*j/64,p[2]+(b[2]-p[2])*j/64];
      for(const r of roads){const path=pp(r),d=Math.min(...path.slice(1).map((e,k)=>sd(pt,path[k],e)));
        assert.ok(d-r.w/2>.15,r.id+' clearance '+(d-r.w/2));}
    }
  }
});

test('hotel driveways do not admit inferred service-road stripes, static cars or reservable stalls',()=>{
  for(const id of ['w203858763','w229295072','w489759712'])assert.ok(isKempinskiArrivalRoad(id));
  for(const id of ['w203858825','w526737276','w1263586486','w12345'])assert.equal(isKempinskiArrivalRoad(id),false);
  const src=readFileSync(new URL('../src/world/streetscape/street-furniture.js',import.meta.url),'utf8');
  const match=src.indexOf('|| isKempinskiArrivalRoad(r.id)'), end=src.indexOf('window.__parkingPopAudit',match);
  const loop=src.slice(match,end);
  for(const needle of ["continue;","add('sep',","add('car',",'emptyPaStalls.push('])assert.ok(loop.includes(needle));
  assert.ok(loop.indexOf('continue;')<loop.indexOf("add('sep',"));
});

test('all parking inputs use oriented bodies: bumper-only overlap rejected, same centre parallel legal, rooftop unaffected',async()=>{
  const {parkVehicle,createParkingAnchors}=await import('../src/sim/parked-cars.js');
  const a=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/world.json.gz',import.meta.url))));
  const ctx={DX:{bar:a.find(v=>v.k==='bar')},pts2:r=>Array.from({length:r.length/2},(_,i)=>[r[i*2]*a[0].q,r[i*2+1]*a[0].q]),WORLD_ANCHORS:{}};
  ctx.WORLD_ANCHORS.parkedVehicles=createParkingAnchors(ctx);
  const b=ctx.DX.bar.d.find(b=>isKempinskiFrontWall(b.k,ctx.pts2(b.p))),p=ctx.pts2(b.p),[aa,bb]=p.slice(-2);
  const dx=bb[0]-aa[0],dz=bb[1]-aa[1],len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
  const x=(aa[0]+bb[0])/2+dz/len*2.15,z=(aa[1]+bb[1])/2-dx/len*2.15;
  for(const opts of [null,{occupied:false}])assert.ok(parkVehicle(ctx,x,z,yaw+Math.PI/2,0,'car',null,opts));
  assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length,0,'neither parked sprite nor empty slot may be registered');
  assert.ok(parkVehicle(ctx,x,z,yaw,0));assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length,1);
  assert.ok(parkVehicle(ctx,x,z,yaw+Math.PI/2,8));assert.equal(ctx.WORLD_ANCHORS.parkedVehicles.length,2);
});
