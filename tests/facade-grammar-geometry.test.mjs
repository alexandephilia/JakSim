import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';

const captureSource = `
  globalThis.window = {location:{search:process.argv[1]}};
  const { createHash } = await import('node:crypto');
  const { emitBuildingDetail } = await import('./src/world/buildings/place-emitter.js');
  function run(typ, options={}){
    const w=options.width || 18, h=typ==='rumah'?7:18, x=12,z=23;
    const ring=[[w+x,z],[x,z],[x,z-14],[w+x,z-14]];
    const rec={frontEdge:0,secondEdge:255,frontClearM:4.6,sideClearL:3,sideClearR:3,roadClass:2,
      isCorner:false,touchRow:false,isStandalone:true,secondClearM:3.5,frontAccess:1,frontConfidence:0.95,
      rearClearM:3,partyWallMask:0,fenceStyle:2,fidelityTier:2,...options.rec};
    const B={r:{id:'w1234',st:0,fl:3.4,h,_parcelFrontEdge:0,...options.r},typ,seed:options.seed ?? .3,A:w*14,mh:0,ring,c:[w/2+x,z-7],holes:[],fac:[[ring,0,h]]};
    const geos=[], prims=[], portals=[], walks=[];
    const bld={_curFid:801,brandSigns:[],addPrim(...p){prims.push(p);},addGeometry(bucket,geo){
      if (!geo.name?.startsWith('residential-')) return;
      geo.computeBoundingBox();
      const p=geo.attributes.position.array, bb=geo.boundingBox;
      const hash=createHash('sha256').update(Buffer.from(p.buffer,p.byteOffset,p.byteLength)).digest('hex');
      geos.push({tag:geo.name,bucket,tris:(geo.index?.count??p.length/3)/3,hash,bounds:[bb.min.toArray(),bb.max.toArray()]});
    },addSiteQuad(){},addBrandSign(){}};
    const ctx={CUSTOM_STERILE_RECTS:[],BID:new Map([['w1234',31]]),worldSimRegistry:{
      emitPortal(p){portals.push(p)},emitWalkSurface(w){walks.push(w)}}};
    const env={ctx,parcelStore:{readInto(_id,o){return Object.assign(o,rec);}},roadNear:()=>24,inRing:()=>true};
    emitBuildingDetail(B,bld,env);
    return {geos, portals, walks, prims};
  }
  const progress = {
    house:run('rumah',{width:8}),
    namedHouse:run('rumah',{width:8,r:{n:'Named House'}}),
    apt:run('apartemen',{rec:{roadClass:3}}),
    cornerApt:run('apartemen',{rec:{isCorner:true,secondEdge:1}}),
    rukos:Array.from({length:12},(_,i)=>run('ruko',{seed:i*.071+.02})),
    namedRukos:Array.from({length:12},(_,i)=>run('ruko',{seed:i*.071+.02,r:{n:'Named Ruko'}})),
  };
  console.log(JSON.stringify(progress));
`;

function capture(q){
  return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',captureSource,q],{
    encoding:'utf8',maxBuffer:8*1024*1024,
  }).trim().split('\n').at(-1));
}
const off=capture('?facadeGrammar=0'), on=capture('?facadeGrammar=1');

test('streamed house, apartment slab and apartment corner actually change vertices, not counts, portals, or walk records',()=>{
  for(const host of ['house','apt','cornerApt']){
    const a=off[host],b=on[host];
    assert.ok(a.geos.length && b.geos.length);
    assert.notDeepEqual(a.geos.map(g=>g.hash),b.geos.map(g=>g.hash),host);
    assert.deepEqual(a.geos.map(g=>[g.bucket,g.tag,g.tris]),b.geos.map(g=>[g.bucket,g.tag,g.tris]),host);
    assert.deepEqual(a.portals,b.portals,host);
    assert.deepEqual(a.walks,b.walks,host);
    assert.deepEqual(a.prims,b.prims,host);
    const zPeak=v=>Math.max(...v.geos.map(g=>g.bounds[1][2]));
    assert.equal(zPeak(a),zPeak(b),host);
  }
  const gl=a=>a.cornerApt.geos.find(g=>g.bucket==='win');
  assert.ok(gl(off).bounds[1][2]-gl(on).bounds[1][2]>=.10,'glazing is genuinely recessed between the mullions');
  assert.deepEqual(off.namedHouse,on.namedHouse,'named house must not take the geometry pilot');
});

test('measured anonymous streamed ruko mounts existing upper windows with zero triangle or route growth',()=>{
  let changed=0;
  for(const [i,a] of off.rukos.entries()){
    const b=on.rukos[i];
    assert.equal(a.prims.length,b.prims.length);
    assert.deepEqual(a.geos,b.geos);
    assert.deepEqual(a.portals,b.portals);
    assert.deepEqual(a.walks,b.walks);
    for(const [n,p] of a.prims.entries()){
      const q=b.prims[n];
      if(JSON.stringify(p)===JSON.stringify(q)) continue;
      assert.equal(q[0], 'win');
      assert.equal(q[7],1.30); // depth scale, not a newly emitted frame
      assert.equal(p[7],1);
      assert.ok(Math.abs(q[3]-23.165)<1e-6,'frame root penetrates the old wall front');
      assert.ok(Math.abs(p[3]-q[3])>=.05,'position changed, not just paint');
      const yVisible=q[3]+.032*q[7];
      assert.ok(yVisible>23.19,'pane sits in front of the opaque owning wall');
      changed++;
    }
  }
  assert.ok(changed>0);
  assert.deepEqual(off.namedRukos,on.namedRukos,'known identities stay on their own kit path');
});
