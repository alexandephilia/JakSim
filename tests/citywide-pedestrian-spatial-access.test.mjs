import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {initMath} from '../src/core/math.js';
import {ParcelStore} from '../src/world/buildings/parcel-loader.js';
import {solveParcelFrame} from '../src/world/buildings/parcel-composer.js';
import {emitBuildingDetail} from '../src/world/buildings/place-emitter.js';
import {insetHost} from '../src/world/buildings/host-frame.js';
import {PORTAL_SOURCE, hydrateCitywideBuildingPortals} from '../src/world/arch/parcel-portals.js';
import {createSemanticCatalog} from '../src/sim/pedestrian/cognition/semantic-catalog.js';
import {CitywideAffordanceRegistry} from '../src/sim/citywide-world-intelligence.js';
import {createNavWorldTiles} from '../src/sim/nav-world-tiles.js';
import {getActiveRegionIds,setCertifiedRegionActive} from '../src/sim/pedestrian/spatial/regional-graph.js';

const read=(stem,suffix,ext)=>gunzipSync(readFileSync(new URL('../public/compiled/'+stem+suffix+'.'+ext+'.gz',import.meta.url)));
for(const suffix of ['','-canonical'])test('shared mapped and inferred entrances across packed, streamed and cognition '+(suffix||'expanded'),()=>{
  const rows=JSON.parse(read('world',suffix,'json')),q=rows[0].q;
  const pts2=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]);
  const a=read('parcels',suffix,'bin');const ps=new ParcelStore(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));
  // Wisma Tugu main, Wisma Budi automatic public main; Klinik Sakura and
  // Tanah Abang are low-confidence controls that formerly used opposite walls.
  const ids=['w121129233','w121129250','w316898744','w494140775'];
  const ctx={BID:new Map(ids.map((id,i)=>[id,i])),CUSTOM_STERILE_RECTS:[]};initMath(ctx);
  ctx.roadIntel={queryGroundRoad:()=>({projX:-2929,projZ:1835}),isOnGroundCarriageway:()=>false,checkSegmentSpanClear:()=>true};
  const B=ids.map(id=>{
    const r=rows.find(r=>r.id===id),u=ctx.orient(r.r.map(pts2))[0],c=ctx.centroid(u),A=Math.abs(ctx.areaR(u));
    const ring=insetHost(u,c,A,ctx.inRing), h=r.h||8;
    return {r:{...r,st:r.st??0,fl:r.fl??3.2},ring,c,A,seed:.371,mh:0,typ:ps.readInto(id,{}).inferredTypName,fac:[[ring,0,h]],holes:[],top:ring};
  });
  assert.equal(hydrateCitywideBuildingPortals(ctx,B,ps).count,4);
  const intel=new CitywideAffordanceRegistry(256,ctx);
  intel.ingestBuildings(B,ps);
  const detail=[];
  const emit=ctx.worldSimRegistry.emitPortal;
  ctx.worldSimRegistry.emitPortal=p=>{detail.push(p);return emit(p)};
  for(const b of B){
    const bld={addSiteQuad(){},addPrim(){},addGeometry(){},addBrandSign(){},brandSigns:[]};
    const frame=solveParcelFrame(b,ps,null,ctx);
    emitBuildingDetail(b,bld,{ctx,parcelStore:ps,areaR:ctx.areaR,inRing:ctx.inRing,roadNear:()=>24});
    const id=b.r.id, pp=ctx.getBuildingEntrance(id), dp=detail.find(p=>p.id==='bld_'+id);
    assert.ok(dp,id);
    assert.ok(Math.hypot(dp.x-pp.x,dp.z-pp.z)<.09,id);
    assert.deepEqual([dp.outX,dp.outZ,dp.widthM],[pp.outX,pp.outZ,pp.widthM],id);
    if(ids.indexOf(id)<2) {
      assert.equal(pp.source,PORTAL_SOURCE.OSM_MAPPED_MAIN);
      assert.equal(frame.vehicleAccess,false);
      assert.equal(frame.trustedStreetFront,false);
      const aff=intel.items[intel.byOsmId.get(id)];
      assert.ok(Math.hypot(aff.x-pp.x,aff.z-pp.z)<.0004);
      const raw=id===ids[0]?[394.121,3493.829]:[405.841,3401.422];
      assert.ok(Math.hypot(pp.x-raw[0],pp.z-raw[1])<.2);
    }
  }
  const prior=getActiveRegionIds();
  try {
    setCertifiedRegionActive('all',true);
    const REC={r:[],b:[],w:[],a:[]};
    for(const row of rows)REC[row.k]?.push(row);
    const ROADS=REC.r.filter(r=>r.p?.length>=4).map(r=>({r,pl:new ctx.PL(pts2(r.p)),y0:r.y||.24}));
    const DX=Object.fromEntries(rows.filter(r=>Array.isArray(r.d)).map(r=>[r.k,r]));
    const nativeNav=createNavWorldTiles({ROADS,DX,REC,Qd:q,pts2});
    const catalog=createSemanticCatalog({},nativeNav,intel);
    for(const v of catalog.venues)assert.ok(Math.hypot(v.doorX-v.aff.x,v.doorZ-v.aff.z)<3.3);
    const privateApron=REC.r.find(r=>r.id==='w1152851243');
    assert.equal(privateApron?.access,'private','Wisma Budi frontage lane retains OSM private status');
    assert.notEqual(privateApron?.foot,'yes');
    assert.ok(!catalog.venues.some(v=>v.osmId===ids[1]),'Wisma Budi has a mapped door but no proven public way across the private lane');
    assert.equal(nativeNav.isSegmentWalkable(405.91,3402.56,406.6,3413.24,false),false,
      'open service-lane sidewalk on far side cannot be borrowed across the private apron');
    assert.ok(!catalog.venues.some(v=>v.osmId===ids[0]),'Wisma Tugu door is mapped but its path is not proven');
  }finally{
    setCertifiedRegionActive('all',false);
    for(const id of prior)setCertifiedRegionActive(id,true);
  }
});

test('a simulated shophouse on a diagonal street uses its planned short front, not the longest wall',()=>{
  const r={id:'parc_test',h:8,_reconstructedParcel:true,_parcelFrame:{frontEdge:0,frontConfidence:.94,frontClearM:3}};
  const ring=[[10,10],[13,14],[5,20],[2,16]];
  const ctx={BID:new Map([[r.id,1]])};
  hydrateCitywideBuildingPortals(ctx,[{r,ring,typ:'ruko'}]);
  const door=ctx.getBuildingEntrance(r.id);
  assert.equal(door.source,PORTAL_SOURCE.SIMULATED_PARCEL_FACE);
  assert.deepEqual([door.x,door.z],[11.5,12]);
  assert.ok(door.outX>door.x && door.outZ<door.z);
});

test('addressing the local exit from a typed normal cannot snap to map origin or through blocked path',()=>{
  const v={id:0,osmId:'k',x:195,z:455,kind:'office',_accessPoints:[{x:195,z:455,outX:0,outZ:1}]};
  const nav={
    isInCertifiedRegion:()=>true, sample:()=>({walkable:true, y:.24}),
    findNearestWalkable(x,z,_r,_m,out){return Object.assign(out,{found:true,x,z:z+.1,y:.24});},
    isSegmentWalkable:()=>true, verifiedSeats:[], railPortals:[], haltePortals:[],borderPortals:[],
  };
  const a=createSemanticCatalog({},nav,{items:[v]}).venues[0];
  assert.ok(a&&Math.hypot(a.doorX-v.x,a.doorZ-v.z)<1.35);
  assert.equal(createSemanticCatalog({}, {...nav,isSegmentWalkable:()=>false},{items:[v]}).venues.length,0);
  const auth={worldSimRegistry:{portals:[{id:'auth',owner:'auth',x:195,z:455,outX:196.5,outZ:456}]}};
  const ab=createSemanticCatalog(auth,nav,{items:[]}).venues[0];
  assert.equal(ab.doorX,196.5);
});

test('active pedestrian nav masks denied footways but keeps explicit foot precedence and public control',()=>{
  const ways=[
    {id:'deny',c:'footway',access:'yes',foot:'no',w:2,x:250},
    {id:'allow',c:'footway',access:'private',foot:'yes',w:2,x:275},
    {id:'control',c:'living_street',w:4.5,x:300},
    {id:'private',c:'living_street',access:'private',w:4.5,x:325},
  ].map(r=>({r,pts:[[r.x,1000],[r.x,1030]]}));
  const nav=createNavWorldTiles({ROADS:ways,REC:{r:[],b:[],a:[],w:[]}});
  assert.equal(nav.sample(250,1015).walkable,false);
  assert.equal(nav.sample(275,1015).walkable,true);
  assert.equal(nav.sample(300,1015).walkable,true);
  assert.equal(nav.sample(325,1015).walkable,false);
});
