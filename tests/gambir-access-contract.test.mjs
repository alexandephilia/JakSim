import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { initMath } from '../src/core/math.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { ParcelStore } from '../src/world/buildings/parcel-loader.js';
import { insetHost } from '../src/world/buildings/host-frame.js';
import { gambirFrontageAccess } from '../src/world/arch/gambir-frontage-access.js';
import { getGambirWard } from '../src/world/gambir-admin-scope.js';
import { solveParcelFrame } from '../src/world/buildings/parcel-composer.js';
import { registerStreetParcelLink, emitInteriorGangAccessConnector } from '../src/world/arch/street-parcel-connector.js';
import { hydrateCitywideBuildingPortals } from '../src/world/arch/parcel-portals.js';
import { createBarrierCompoundGraph } from '../src/sim/spatial/barrier-compound-graph.js';
import { isGambirEastGateBarrier } from '../src/world/streetscape/gambir-gate-barrier.js';
import { gambirStationRoadAccess } from '../src/sim/spatial/gambir-station-access.js';
import { createNavWorldTiles } from '../src/sim/nav-world-tiles.js';
import { CitywideAffordanceRegistry } from '../src/sim/citywide-world-intelligence.js';

const sampleId='w501879798', roadId='w1108775456', route=['w1161060085','w974985618','w1161060086'];
const read=(stem,suffix,ext)=>gunzipSync(readFileSync(new URL('../public/compiled/'+stem+suffix+'.'+ext+'.gz',import.meta.url)));
function inputs(suffix){
  const rows=JSON.parse(read('world',suffix,'json')), pb=read('parcels',suffix,'bin');
  const store=new ParcelStore(pb.buffer.slice(pb.byteOffset,pb.byteOffset+pb.byteLength));
  const REC={b:[],r:[],w:[],a:[]};
  for(const r of rows) REC[r.k]?.push(r);
  const q=rows[0].q,pts2=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]);
  const ctx={Qd:q,REC,DX:{bar:rows.find(r=>r.k==='bar')},pts2};initMath(ctx);
  ctx.roadIntel=createRoadCorridorIndex(REC.r.filter(r=>r.p).map(r=>({...r,pts:pts2(r.p)})));
  return {ctx,store};
}
function host(ctx,r){
  const rg=ctx.orient(r.r.map(ctx.pts2))[0],c=ctx.centroid(rg),A=Math.abs(ctx.areaR(rg));
  return {r,ring:insetHost(rg,c,A,ctx.inRing),c,A,typ:'rumah',mh:r.mh||0,seed:.371};
}
function verifyBlocked(ctx,B,store) {
  const frame=solveParcelFrame(B,store,null,ctx);
  assert.equal(frame.gambirAccess,null); assert.equal(frame.trustedStreetFront,false);
  assert.equal(registerStreetParcelLink(ctx,frame),null);
  assert.equal(emitInteriorGangAccessConnector(B,frame,{},ctx).connected,false);
  const packed=hydrateCitywideBuildingPortals(ctx,[B],store); assert.equal(packed.count,0);
  const registry=new CitywideAffordanceRegistry(256,ctx); registry.ingestBuildings([B],store);
  assert.equal(registry.items.length,1,'keep real entity/occupancy record');
  assert.equal(registry.isAffordanceUsable(registry.items[0]),false);
  assert.deepEqual(registry.getAccessPoints(0),[]);
}

for(const suffix of ['','-canonical']) test('Gambir spatial access on real '+(suffix||'expanded')+' atlas',t=>{
  const {ctx,store}=inputs(suffix),{REC,DX,pts2,Qd}=ctx, bars=DX.bar.d;
  const sourceWall=bars.filter(b=>isGambirEastGateBarrier(b,pts2(b.p)));assert.equal(sourceWall.length,1);
  for(const pp of [pts2,undefined]){
    const g=createBarrierCompoundGraph({DX,Qd,pts2:pp});
    assert.equal(g.segmentCrossesBarrier(381.74,-781.46,382.60,-781.72,.1),false);
    assert.equal(g.segmentCrossesBarrier(381,-776,385,-776,.1),true,'fixed row still blocks cars');
  }
  const endpoints=pts2(sourceWall[0].p);
  assert.ok(isGambirEastGateBarrier({k:'wall'},endpoints.toReversed()));
  assert.equal(isGambirEastGateBarrier({k:'fence'},endpoints),false);
  assert.equal(isGambirEastGateBarrier({k:'wall',id:'another-wall'},endpoints),false);
  assert.equal(isGambirEastGateBarrier({k:'wall'},[[379.5,-791.5],endpoints[1]]),false);

  const roads=route.map(id=>REC.r.find(r=>r.id===id)); assert.ok(roads.every(Boolean));
  for(const r of roads){assert.equal(gambirStationRoadAccess(r,'foot'),true);
    assert.equal(gambirStationRoadAccess(r,'motor_vehicle'),false); assert.equal(gambirStationRoadAccess(r,'motor_vehicle','station_customer'),true);}
  assert.equal(roads[1].psg,1);assert.equal(roads[1].covered,'yes');
  assert.ok(roads[0].p.slice(-2).every((p,i)=>p===roads[1].p[i]));
  assert.ok(roads[1].p.slice(-2).every((p,i)=>p===roads[2].p[i]));
  const near=r=>(r.p||r.r?.[0]||[]).some((v,i,a)=>!(i%2)&&v*Qd>180&&v*Qd<430&&a[i+1]*Qd> -1030&&a[i+1]*Qd< -820);
  const nav=createNavWorldTiles({...ctx,ROADS:REC.r.filter(near).map(r=>({r,pl:new ctx.PL(pts2(r.p))})),
    REC:{b:REC.b.filter(near),w:REC.w.filter(near),a:REC.a.filter(near)},DX:{bar:{d:bars.filter(near)}}});
  for(const t of [0,.25,.5,.75,1])assert.ok(nav.sample(315-21*t,-923+4.5*t).walkable);

  const samples={},B=host(ctx,REC.b.find(r=>r.id===sampleId)),pr=store.readInto(sampleId,{});
  const proof=gambirFrontageAccess(ctx,B,pr);assert.equal(proof.roadId,roadId);
  ctx.BID=new Map([[sampleId,23]]);const packed=hydrateCitywideBuildingPortals(ctx,[B],store);
  assert.equal(packed.count,1);const portal=ctx.getBuildingEntrance(sampleId);
  const frame=solveParcelFrame(B,store,null,ctx); assert.equal(frame.edgeIdx,proof.edge);
  const link=registerStreetParcelLink(ctx,frame);assert.equal(link.roadId,roadId);
  assert.ok(Math.hypot(portal.x-link.doorX,portal.z-link.doorZ)<.001);
  assert.ok(Math.hypot(portal.outX-link.curbX,portal.outZ-link.curbZ)<.001);
  assert.equal(registerStreetParcelLink(ctx,frame),null);
  const intel=new CitywideAffordanceRegistry(256,ctx);intel.ingestBuildings([B],store);
  assert.equal(intel.getAccessPoints(0).length,1);assert.equal(intel.items[0].verifiedStreetApproach.roadId,roadId);
  const original=structuredClone(B.ring);
  const [mx,mz]=proof.door, wx=(mx+proof.curb[0])/2,wz=(mz+proof.curb[1])/2;
  const rawRect=(x,z,hw,hd)=>[[x-hw,z-hd],[x+hw,z-hd],[x+hw,z+hd],[x-hw,z+hd]].flatMap(p=>p.map(v=>v/Qd));
  const rr=rawRect(wx,wz,.8,.1);
  for(const [k,row] of [['b',{id:'thin-neighbor',r:[rr]}],['w',{id:'canal',r:[rr]}],['a',{id:'pond',t:'wa',r:[rr]}],['r',{id:'through',c:'footway',w:1,p:[wx/Qd-2,wz/Qd,wx/Qd+2,wz/Qd]}]]){
    const alt={...ctx,REC:{...REC,[k]:[...REC[k],row]}};
    verifyBlocked(alt,B,store);
  }
  for(const [k,row] of [['b',{id:'bridge',mh:5,r:[rr]}],['b',{id:'held-duplicate',siteRole:'held',r:[rr]}],['b',{id:'canopy',t:'roof',r:[rr]}],
    ['a',{id:'roof-pool',t:'wa',placementContext:{kind:'water',offGround:true},r:[rr]}],
    ['w',{id:'river-island',r:[rawRect(wx,wz,18,18),rawRect(wx,wz,12,12)]}],
    ['a',{id:'lake-island',t:'wa',r:[rawRect(wx,wz,18,18),rawRect(wx,wz,12,12)]}]]){
    const alt={...ctx,REC:{...REC,[k]:[...REC[k],row]}};
    assert.equal(gambirFrontageAccess(alt,B,pr)?.roadId,roadId,row.id);
  }
  verifyBlocked({...ctx},B,null);
  assert.deepEqual(B.ring,original);
  for(const b of REC.b){
    if(b.t==='roof'||b.siteRole==='held')continue;
    const rough=pts2(b.r[0]);const cc=ctx.centroid(rough),ward=getGambirWard(...cc);if(!ward||samples[ward])continue;
    const m=host(ctx,b),a=gambirFrontageAccess(ctx,m,store.readInto(b.id,{})); if(a)samples[ward]=[b.id,a.roadId];
    if(Object.keys(samples).length===6)break;
  }
  assert.equal(Object.keys(samples).length,6);t.diagnostic(JSON.stringify(samples));
});
