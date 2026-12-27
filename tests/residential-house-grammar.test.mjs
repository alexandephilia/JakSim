import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUSE_GRAMMARS, selectHouseGrammar, emitHouseGrammar } from '../src/world/buildings/residential-house-grammar.js';
import { MAT_ROLE as R } from '../src/world/arch/material-roles.js';

function fixture(id, rotation=0) {
  const l=id==='b_court'?12:id==='c_corner'?9:6.3;
  const t=[Math.cos(rotation),Math.sin(rotation)], n=[t[1],-t[0]], origin=[-41.4,81.6];
  const P=(u,o)=>[origin[0]+t[0]*u+n[0]*o,origin[1]+t[1]*u+n[1]*o];
  const local=(x,z)=>[(x-origin[0])*t[0]+(z-origin[1])*t[1],(x-origin[0])*n[0]+(z-origin[1])*n[1]];
  const buffers=[];
  const frame={l,t,P,frontClearM:3.4,trustedStreetFront:true,
    isStandalone:id!=='c_row',touchRow:id==='c_row',isCorner:id==='c_corner',
    sec:id==='c_corner'?{a:P(l,0),b:P(l,-5)}:null,
    clearAtU:()=>3.4,maxOAt:(_,d)=>Math.min(3,d),isSpanRoadClear:()=>true};
  return {eligible:true,r:{id:'fixture',provenance:'simulated',_simZoneLot:true},frame,l,houseW:l,
    maxD:2.25,mh:0.27,H:6.42,bld:{addGeometry:(bucket,g,x,y,z,minZ,tint,role)=>buffers.push({bucket,g,x,y,z,minZ,tint,role})},buffers,local};
}

function faces(f) {
  const all=[];
  for(const {g,role} of f.buffers) {
    const pos=g.attributes.position.array,n=g.attributes.normal.array, ix=g.index.array;
    for(let i=0;i<ix.length;i+=3) {
      const indices=Array.from(ix.slice(i,i+3));
      const triangle=indices.map(j=>{const [u,o]=f.local(pos[j*3],pos[j*3+2]);return [u,pos[j*3+1]-f.mh,o]});
      const normals=indices.map(j=>[n[j*3],n[j*3+1],n[j*3+2]]);
      all.push({triangle,normals,role});
    }
  }
  return all;
}

for (const id of HOUSE_GRAMMARS) test(id+' emits bounded, correctly wound, grounded code geometry in its real street frame',()=>{
  const f=fixture(id,0.83), save=JSON.stringify(f.r);
  assert.equal(selectHouseGrammar(f),id);
  assert.equal(emitHouseGrammar(id,f),f.maxD);
  const tris=faces(f);
  assert.ok(tris.length>=36 && tris.length<=180,'triangles: '+tris.length);
  const ys=tris.flatMap(q=>q.triangle.map(v=>v[1]));
  assert.ok(Math.min(...ys) < -0.14);
  assert.ok(Math.max(...ys)<3.06);
  assert.equal(JSON.stringify(f.r),save,'must not silently rewrite the host roof, floors or identity');
  for(const {triangle,normals} of tris) {
    const [a,b,c]=triangle;
    const A=b.map((v,i)=>v-a[i]),B=c.map((v,i)=>v-a[i]);
    const N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];
    assert.ok(Math.hypot(...N)>1e-5);
    // OSM local tangent/outward is a left-handed 2D basis. Cross product transformed
    // back to world must agree with the renderer normals, not flip/vanish after rotation.
    const t=f.frame.t, n=[t[1],-t[0]], world=[-(t[0]*N[0]+n[0]*N[2]),-N[1],-(t[1]*N[0]+n[1]*N[2])];
    const magnitude=Math.hypot(...world);
    for(const normal of normals) assert.ok(normal.reduce((s,v,i)=>s+world[i]*v,0)/magnitude>0.999);
    for(const [u,y,o] of triangle) {
      assert.ok(u>=-1e-4 && u<=f.houseW+1e-4);
      assert.ok(o>=-0.036 && o<=f.maxD+1e-4);
      if(y<2.2) assert.ok(Math.abs(u-f.l/2)>=Math.max(0.6,Math.min(2.4,f.l*0.175))-1e-4);
    }
  }
  for(const q of f.buffers) assert.ok(q.minZ>0 && q.y===f.mh && q.g.index.array instanceof Uint16Array);
});

function upperSamples(f,u,o) {
  // Intersect a vertical ray with exported triangles. A 'courtyard' filled by any single
  // top slab will fail this irrespective of what the emitter labels the geometry.
  const hits=[];
  for(const {triangle:[a,b,c],normals} of faces(f)) {
    if(normals[0][1]<0.50) continue;
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if(Math.abs(d)<1e-8) continue;
    const i=((b[2]-c[2])*(u-c[0])+(c[0]-b[0])*(o-c[2]))/d;
    const j=((c[2]-a[2])*(u-c[0])+(a[0]-c[0])*(o-c[2]))/d;
    if(i>=-1e-5&&j>=-1e-5&&i+j<=1.00001) hits.push(a[1]*i+b[1]*j+c[1]*(1-i-j));
  }
  return hits.length?Math.max(...hits):null;
}

test('B narrow folds inward only on positively simulated stock; mapped roof and original shell untouched',()=>{
  for(const [r,fold] of [[{},true],[{_simZoneLot:false},false],[{rf:1},false],[{tags:{'roof:shape':'hipped'}},false]]) {
    const f=fixture('b_screen'); Object.assign(f.r,r); emitHouseGrammar('b_screen',f);
    const mid=f.houseW*.48, y=upperSamples(f,mid,1.0);
    const diff=Math.min(upperSamples(f,.5,1.0),upperSamples(f,f.houseW-.5,1.0))-y;
    assert.ok(fold?diff>0.22:Math.abs(diff)<.015);
    assert.ok(f.buffers.some(q=>q.role===R.WOOD) && f.buffers.some(q=>q.role===R.BRUSHED_METAL));
  }
});

test('B wider wings enclose actual open-to-sky space, backed by deep recessed gallery',()=>{
  const f=fixture('b_court'); emitHouseGrammar('b_court',f);
  assert.equal(upperSamples(f,6,1.4),null);
  assert.ok(upperSamples(f,6,0.4)>2.3 && upperSamples(f,2,1.4)>2.5 && upperSamples(f,10.4,1.4)>2.4);
});

test('C row and C corner have different physical roofline, not palette swaps; return aims at connected side edge',()=>{
  const row=fixture('c_row'); emitHouseGrammar('c_row',row);
  assert.ok(upperSamples(row,1.9,.6) > upperSamples(row,.4,.6)+.22);
  assert.ok(upperSamples(row,4.9,.6) > upperSamples(row,6,.6)+.12);
  assert.equal(upperSamples(row,5.2,1.9),null);
  const corner=fixture('c_corner'); emitHouseGrammar('c_corner',corner);
  assert.equal(upperSamples(corner,7.7,1.85),null);
  assert.ok(upperSamples(corner,2.4,1.85)>2.4);
  const flipped=fixture('c_corner'); flipped.frame.sec={a:flipped.frame.P(0,0),b:flipped.frame.P(0,-5)};
  emitHouseGrammar('c_corner',flipped);
  assert.equal(upperSamples(flipped,0.9,1.85),null);
  assert.ok(upperSamples(flipped,7.7,1.85)>2.4);
});

test('no unsafe projection, invented access or partial output at a too-tight, unverified or occupied site',()=>{
  for(const adjust of [f=>f.maxD=.75, f=>f.frame.trustedStreetFront=false, f=>f.frame.isSpanRoadClear=()=>false,
    f=>f.frame.maxOAt=u=>u>.12&&u<.14?.05:3, f=>f.r.lm={kind:'own'},f=>f.frame.isCuratedIdentity=true,
    f=>f.r.n='Named house',f=>f.H=2.95,f=>f.mh=.9]) {
    const f=fixture('b_screen'); adjust(f);
    assert.equal(selectHouseGrammar(f),null); assert.equal(emitHouseGrammar('b_screen',f),0);
    assert.equal(f.buffers.length,0);
  }
  const f=fixture('c_row'); f.eligible=false; assert.equal(selectHouseGrammar(f),null);
});

test('with carport the entry, its driveway and the narrower porch walk all remain open',()=>{
  for(const id of HOUSE_GRAMMARS) {
    const f=fixture(id);
    f.l=f.frame.l=id==='b_court'?15:10; f.houseW=f.l-3.7;
    assert.ok(emitHouseGrammar(id,f)>0);
    for(const {triangle} of faces(f)) for(const [u,y] of triangle){
      assert.ok(u<f.houseW);
      if(y<2.2) assert.ok(Math.abs(u-f.houseW/2)>=.66-1e-5 && Math.abs(u-f.l/2)>=f.l*.175-1e-5);
    }
  }
});

test('occupied support footprint aborts atomically; own real ground contacts but not the open-to-sky yard',()=>{
  const f=fixture('b_court'), claims=[];
  let blocked=true;
  f.frame.ledger={isFree:(a,b)=>!blocked||a>1,reserveForce:(...rect)=>claims.push(rect)};
  assert.equal(emitHouseGrammar('b_court',f),0);
  assert.equal(f.buffers.length,0); assert.deepEqual(claims,[]);
  blocked=false; assert.ok(emitHouseGrammar('b_court',f)>0);
  assert.ok(claims.length>=2);
  for(const [u,v,,o,kind] of claims){
    assert.ok(v<f.l/2-1||u>f.l/2+1); assert.ok(o<=f.maxD); assert.equal(kind,'house_porch_support');
  }
});
