import test from 'node:test';
import assert from 'node:assert/strict';
import { emitBuildingDetail } from '../src/world/buildings/place-emitter.js';
import { apartmentStreetFaces, apartmentProjection, sharedCornerEnd, isResidentialGrammarHost } from '../src/world/buildings/residential-grammar-context.js';

function setup(typ,patch={},rPatch={}) {
  const w=patch.width || 18, h=typ==='rumah'?7:18;
  const ring=[[w,0],[0,0],[0,-14],[w,-14]];
  const rec={frontEdge:0,secondEdge:255,frontClearM:4.6,sideClearL:3,sideClearR:3,roadClass:2,
    isCorner:false,touchRow:false,isStandalone:true,secondClearM:3.5,frontAccess:1,frontConfidence:0.95,
    rearClearM:3,partyWallMask:0,fenceStyle:2,fidelityTier:2,...patch};
  const B={r:{id:'w1234',st:0,fl:3.4,h,_parcelFrontEdge:0,...rPatch},typ,seed:0.3,A:w*14,mh:0,ring,c:[w/2,-7],holes:[],fac:[[ring,0,h]]};
  if(patch.stepped){const upper=ring.map(([x,z])=>[1+x*(w-2)/w,-1+z*12/14]);B.fac=[[ring,0,9],[upper,9,h]];}
  const geos=[], prims=[], portals=[],walks=[];
  const bld={_curFid:801,brandSigns:[],addPrim(...p){prims.push(p);},addGeometry(bucket,geo){
    if(geo.name?.startsWith('residential-')) {
      geo.computeBoundingBox();
      geos.push({tag:geo.name,tri:(geo.index?.count??geo.attributes.position.count)/3,bounds:geo.boundingBox});
    }
  }, addSiteQuad(){},addBrandSign(){} };
  const ctx={CUSTOM_STERILE_RECTS:[], BID:new Map([['w1234',31]]),worldSimRegistry:{
    emitPortal(p){portals.push(p)},emitWalkSurface(w){walks.push(w)}}};
  const env={ctx,parcelStore:{readInto(_id,o){return Object.assign(o,rec);}},roadNear:()=>24,
    inRing:()=>true};
  return {B,ctx,bld,env,geos,portals,prims,walks};
}

function render(typ,patch,rPatch){
  const t=setup(typ,patch,rPatch);emitBuildingDetail(t.B,t.bld,t.env);
  assert.equal(t.bld._curFid,801);return t;
}

test('actual streamed house path: geometry ownership switches with street width, shared wall and corner, not time or ID',()=>{
 for(const [tag,rec] of [['b_screen',{width:8}],['b_court',{}],['c_row',{touchRow:true}],['c_corner',{isCorner:true,secondEdge:1}]]) {
   const a=render('rumah',rec), b=render('rumah',rec,{id:'r12345_o1_u1'});
   assert.deepEqual([...new Set(a.geos.map(g=>g.tag))],['residential-house:'+tag]);
   assert.deepEqual(a.geos,b.geos);
   assert.equal(a.portals.filter(v=>v.kind.startsWith('door') || v.id==='bld_w1234').length,1);
   assert.ok(a.prims.some(([unit,x,y,z])=>unit==='box' && Math.abs(x-a.B.c[0])<1e-5 && Math.abs(y-.02)<1e-5 && Math.abs(z+.045)<1e-5), 'visible doorway at published frontage center');
 }
});

test('actual streamed apartment path: real corners, stepped tiers and road hierarchy select four different assemblies while all native navigation records survive',()=>{
 for(const [tag,rec] of [['b-staggered-slab',{roadClass:3}],['b-open-gallery',{}],['c-stepped-rusun',{stepped:true}],['c-chamfer-podium',{isCorner:true,secondEdge:1}]]) {
   const a=render('apartemen',rec), legacy=render('apartemen',{...rec,fidelityTier:3});
   assert.deepEqual([...new Set(a.geos.map(g=>g.tag))],['residential-apartment:'+tag]);
   assert.deepEqual(a.portals,legacy.portals);
   assert.deepEqual(a.walks,legacy.walks);
   const compound=t=>t.ctx.CUSTOM_STERILE_RECTS.filter(q=>q.tag==='apartment_compound');
   assert.ok(compound(a).length>0);assert.deepEqual(compound(a),compound(legacy));
   assert.ok(a.portals.some(p=>p.id==='apt_w1234'));
   assert.equal(a.prims.filter(p=>p[0]==='winShop').length,1,'one entrance glazing owner');
 }
});

test('mapped identity, authored frontage, Tier D, missing evidence and unsupported topology keep existing architecture',()=>{
 const base=setup('rumah').B;
 const frame={trustedStreetFront:true,l:18,edgeIdx:0,frontClearM:4,fidelityTier:2};
 assert.equal(isResidentialGrammarHost(base,frame,'rumah','',0,{}),true);
 for(const patch of [{fidelityTier:0},{fidelityTier:1},{fidelityTier:3},{fidelityTier:-1},{fidelityTier:undefined},
   {trustedStreetFront:false},{partyWallMask:1},{isBespokeOwned:true},{isCuratedIdentity:true},{compoundRole:2}])
   assert.equal(isResidentialGrammarHost(base,{...frame,...patch},'rumah','',0,{}),false);
 for(const patch of [{siteFrontage:['house']},{mh:3},{r:{...base.r,k:'p'}},{r:{...base.r,n:'Known'}},{r:{...base.r,retail:{name:'Known'}}}])
   assert.equal(isResidentialGrammarHost({...base,...patch},frame,'rumah','',0,{}),false);
 const withSource=patch=>({...base,r:{...base.r,...patch}});
 for (const patch of [{id:'sim_zone_42',_simZoneLot:true,provenance:'simulated'}, {_simZoneLot:true}, {provenance:'simulated'},
   {id:'syn_kt_1'}, {id:'ov_edda'}, {_parcelFrontEdge:255}, {_parcelFrontEdge:2}]) {
   assert.equal(isResidentialGrammarHost(withSource(patch),frame,'rumah','',0,{}),false);
 }
 assert.equal(isResidentialGrammarHost(withSource({id:'r12345_o1_u1'}),frame,'rumah','',0,{}),true);
 assert.equal(isResidentialGrammarHost(withSource({id:'ov_edda',ovId:'uuid',prov:{source:'overture'}}),
   frame,'rumah','',0,{}),true);
 assert.equal(render('rumah',{fidelityTier:2},{id:'sim_zone_42',_simZoneLot:true,provenance:'simulated'}).geos.length,0);
 assert.equal(render('rumah',{fidelityTier:1}).geos.length,0);
 assert.equal(render('apartemen',{},{n:'Named example'}).geos.length,0);
});

test('upper facade follows the actual nested exterior, not courtyard, party wall or disconnected second frontage',()=>{
 const t=setup('apartemen',{stepped:true}), {ring,fac}=t.B;
 const frame={a:ring[0],b:ring[1],l:18,t:[-1,0],n:[0,1],edgeIdx:0,frontClearL:.4,frontClearM:6,frontClearR:6,isCorner:true,
   sec:{a:ring[1],b:ring[2],l:14,t:[0,-1],n:[-1,0],edgeIdx:1,clearM:1.1}};
 assert.deepEqual(apartmentStreetFaces(t.B,fac[1][0],frame),[0,1]);
 assert.deepEqual(apartmentStreetFaces({...t.B,holes:[[[5,-5],[6,-6],[5,-6]]]},fac[1][0],frame),[-1,-1]);
 assert.deepEqual(apartmentStreetFaces(t.B,ring,{...frame,partyWallMask:2}),[0,-1]);
 assert.equal(apartmentProjection(frame,false),0);
 assert.ok(Math.abs(apartmentProjection(frame,true)-.65)<.001);
 assert.equal(sharedCornerEnd(frame),'end');assert.equal(sharedCornerEnd(frame,true),'start');
 assert.equal(sharedCornerEnd({...frame,sec:{...frame.sec,a:[-10,2],b:[-10,18]}}),null);
});


test('measured shallow private house strip keeps the B/C shade above the unchanged approach, with no new supports',()=>{
 for (const [touchRow,tag,tris] of [[false,'b_screen',12],[true,'c_row',40]]) {
   const rec={width:6.4,frontClearM:1.6,publicStripM:.45,touchRow};
   const a=render('rumah',rec), old=render('rumah',{...rec,fidelityTier:3});
   assert.deepEqual([...new Set(a.geos.map(g=>g.tag))],['residential-house:'+tag]);
   assert.equal(a.geos.reduce((n,g)=>n+g.tri,0),tris);
   for (const {bounds} of a.geos) {
     assert.ok(bounds.max.z<=.751 && bounds.min.y>=2.39,'shallow roof remains above passable frontage');
   }
   assert.deepEqual(a.portals,old.portals); assert.deepEqual(a.walks,old.walks);
   assert.equal(render('rumah',{...rec,publicStripM:.75}).geos.length,0);
   assert.equal(render('rumah',{...rec,frontConfidence:.5}).geos.length,0);
   assert.equal(render('rumah',rec,{_roadTrimmed:true}).geos.length,0);
   const blocked=setup('rumah',rec);
   blocked.env.roadNear=()=>.1;
   emitBuildingDetail(blocked.B,blocked.bld,blocked.env);
   assert.equal(blocked.geos.length,0);
 }
});

test('measured 8–9 m apartment frontage can use the existing C Rusun detail without publishing another access',()=>{
 const rec={width:8.5};
 const a=render('apartemen',rec), old=render('apartemen',{...rec,fidelityTier:3});
 assert.deepEqual([...new Set(a.geos.map(g=>g.tag))],['residential-apartment:c-stepped-rusun']);
 assert.deepEqual(a.portals,old.portals); assert.deepEqual(a.walks,old.walks);
 assert.deepEqual(a.prims.filter(p=>p[0]==='winShop'),old.prims.filter(p=>p[0]==='winShop'));
 for (const {bounds} of a.geos) assert.ok(bounds.min.y>3.20,'narrow C detail starts above ground and does not add a lobby');
 assert.equal(render('apartemen',{...rec,width:7.99}).geos.length,0);
 assert.equal(render('apartemen',{...rec,frontConfidence:.5}).geos.length,0);
 assert.equal(render('apartemen',rec,{h:54.1}).geos.length,0);
 const blocked=setup('apartemen',rec);
 blocked.env.roadNear=()=>.1;
 emitBuildingDetail(blocked.B,blocked.bld,blocked.env);
 assert.equal(blocked.geos.length,0);
});
