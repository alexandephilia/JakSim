import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { APARTMENT_GRAMMARS as V, selectApartmentGrammar as select, emitApartmentGrammar as emit } from '../src/world/buildings/residential-apartment-grammar.js';
import { CellGeometryBuilder } from '../src/world/buildings/place-streamer.js';
import { MAT_ROLE } from '../src/world/arch/material-roles.js';

const ids=Object.values(V);
const r=Object.freeze({id:'test-apartment', h:22});
function fixture(opts={}) {
  const a=[246,-411], tx=Math.cos(.73),tz=Math.sin(.73),nx=tz,nz=-tx;
  const items=[];
  const p={r,H:22,l:28,fl:3.3,y0:0,y1:22,mh:0,ground:true,front:true,isEntry:true,cornerEnd:'start',maxProjection:1.62,
    edge:{a,tx,tz,nx,nz},bld:{addGeometry:(bucket,g,x,y,z,minZ,rgb,role,roof)=>items.push({bucket,g,x,y,z,minZ,rgb,role,roof})},...opts};
  return {p,items};
}
function tris(fi) {
  const {a,tx,tz,nx,nz}=fi.p.edge;
  const ret=[];
  for (const {g,role} of fi.items) {
    const v=g.attributes.position, n=g.attributes.normal, ix=g.index.array;
    for(let i=0;i<ix.length;i+=3){
      const w=Array.from(ix.subarray(i,i+3), k=>[v.getX(k),v.getY(k),v.getZ(k)]);
      const N=[n.getX(ix[i]),n.getY(ix[i]),n.getZ(ix[i])];
      const local=w.map(([x,y,z])=>[(x-a[0])*tx+(z-a[1])*tz,y,(x-a[0])*nx+(z-a[1])*nz]);
      ret.push({w,local,N,role});
    }
  }
  return ret;
}
test('Context, not a palette hash, chooses four different structural grammars; unknown/identified owners are untouched',()=>{
  const c={r,H:22,frontLength:25,frontClearM:3.4,roadClass:4};
  assert.equal(select(c),V.SLAB);
  assert.equal(select({...c,roadClass:2}),V.GALLERY);
  assert.equal(select({...c,stepped:true}),V.RUSUN);
  assert.equal(select({...c,corner:true}),V.CORNER);
  assert.equal(select({...c,r:{_lowPolyArchetype:'apartemen_stepped',aptArch:'rusunami'}}),V.SLAB);
  assert.equal(select({...c,frontLength:11,roadClass:1}),V.RUSUN);
  for(const v of [{frontLength:3},{H:7},{H:66},{frontClearM:.4},{roadClass:NaN},{r:{n:'Rusun X'}},{r:{_parcelIsBespoke:true}},{r:{retail:{}}}]) assert.equal(select({...c,...v}),null);
  for(const v of [{ground:true,front:false},{maxProjection:0},{maxProjection:NaN},{y1:1},{edge:{}},{bld:{}}]){
    const f=fixture(v); assert.equal(emit(V.SLAB,f.p),false); assert.equal(f.items.length,0);
  }
  const f=fixture(); assert.equal(emit('unknown',f.p),false);
});
for(const variant of ids) test(variant+': correctly wound triangles, measured projection, open 4.8×4.35m lobby, host height and silhouette',()=>{
  for(const projection of [.67,1.62]) {
    const f=fixture({maxProjection:projection}),p=f.p;
    assert.equal(emit(variant,p),true);
    for(const q of f.items){assert.equal(q.roof,0);assert.equal(q.g.name,'residential-apartment:'+variant);assert.ok(q.minZ>=.54);}
    const ts=tris(f);
    assert.ok(ts.length>=40 && ts.length<=1900,'fixture detail tris '+ts.length);
    for(const {w,local,N} of ts){
      const cg=new THREE.Vector3().subVectors(new THREE.Vector3(...w[1]),new THREE.Vector3(...w[0]))
        .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...w[2]),new THREE.Vector3(...w[0])));
      assert.ok(cg.length()>1e-7);
      assert.ok(cg.normalize().dot(new THREE.Vector3(...N))>.995,'geometry winding disagrees with stored world normal');
      for (const [u,y,d] of local) {
        assert.ok(u>=-.001 && u<=p.l+.001);
        assert.ok(d>=-.046 && d<=projection+.001,'outside measured site '+d);
        assert.ok(y>=-.151 && y<=p.H+.001,'changed host height '+y);
      }
      const xs=local.map(v=>v[0]);
      const overlapsDoor=Math.min(...xs)<p.l*.5+2.40-.002 && Math.max(...xs)>p.l*.5-2.40+.002;
      assert.ok(!overlapsDoor || Math.min(...local.map(x=>x[1]))>=4.35,'crossed authoritative lobby corridor');
    }
  }
});
test('Physical form survives flat-clay rendering: stagger, stair ravines, tapered service slabs, splayed bay normals',()=>{
  const section=id=>{const f=fixture();emit(id,f.p);return tris(f)};
  const pts=(t,filter)=>t.filter(filter).flatMap(q=>q.local);
  const topSlice=(t,y)=>pts(t,q=>q.role===MAT_ROLE.CONCRETE && q.local.every(v=>Math.abs(v[1]-y)<.005));
  const span=p=>[Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[2]))];
  const b=section(V.SLAB), y=6.6;
  const x0=span(topSlice(b,y+.05)),x1=span(topSlice(b,y+3.3+.05));
  assert.ok(Math.abs(x1[0]-x0[0])>4 && Math.abs(x1[1]-x0[1])>4,'slabs must shift in alternating directions');
  const g=section(V.GALLERY), c=section(V.RUSUN);
  const pitched=t=>t.filter(q=>q.role===MAT_ROLE.CONCRETE && Math.abs(q.N[1])>.3 && Math.abs(q.N[1])<.96);
  assert.ok(pitched(g).length>=12,'gallery must express a real raking staircase');
  assert.ok(pitched(c).length>=12,'rusun must retain service stair');
  const early=span(topSlice(c,6.6+.025)),late=span(topSlice(c,16.5+.025));
  assert.ok(early[1]-late[1]>3 && early[2]>=late[2],'service-terrace outer end must step back up the host');
  assert.ok(!g.some(q=>q.role===MAT_ROLE.CERAMIC_TILE));
  assert.ok(c.some(q=>q.role===MAT_ROLE.CERAMIC_TILE));
  const cf=fixture();emit(V.CORNER,cf.p);
  const angles=new Set(tris(cf).filter(q=>q.role===MAT_ROLE.ARCH_GLASS && Math.abs(q.N[1])<.1)
    .map(q=>Math.atan2(q.N[2],q.N[0]).toFixed(2)));
  assert.ok(angles.size>=5,'the glazing must turn through both actual splayed returns');
});
test('Uses the unmodified native 210m CellGeometryBuilder writer/packer with no private render pass, material or signage',()=>{
  for(const id of ids) {
    const bld=new CellGeometryBuilder({byName:{},list:[]}), f=fixture({bld});
    assert.ok(emit(id,f.p));
    assert.equal(bld.brandSignsCount,0); assert.equal(bld.siteQuadsCount,0);
    const mat=new THREE.MeshStandardMaterial();
    const mats=Object.fromEntries(['conc','metal','win','shopWin','prop'].map(k=>[k,mat]));
    const baked=bld.bakeToGroup(mats,null,null,{dropCpu:false});
    assert.ok(baked.drawCalls>=2 && baked.drawCalls<=3);
    assert.ok(baked.tris>0);
    let total=0;
    for(const mesh of baked.group.children) {
      assert.equal(mesh.material,mat); total+=mesh.geometry.index.count/3;
      assert.equal(mesh.geometry.getAttribute('aMatRole').count,mesh.geometry.getAttribute('position').count);
      mesh.geometry.dispose();
    }
    assert.equal(total,baked.tris);mat.dispose();
  }
});
