import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import zlib from 'node:zlib';import * as THREE from 'three';
import {IMMANUEL_HOST,CENTRE,AXIS,WEST,EAST,DOME,LANTERN_BASE,westFrame,sitePlan,isImmanuelApproach,driveEdgeAt,pointSegment,buildImmanuel} from '../src/world/landmarks/immanuel-gambir.js';
const source = p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const loadAtlas=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/jakpus-'+n+'.json.gz',import.meta.url))));
const f=(cx,cz,a)=>({a,ry:-a,P:(u,v)=>[cx+u*Math.cos(a)-v*Math.sin(a),cz+u*Math.sin(a)+v*Math.cos(a)],P3(u,v,y){const [x,z]=this.P(u,v);return [x,y,z];}});
function triangles(v){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v.flat(),3));g.computeVertexNormals();return g;}
function emit(records,q){
  const geo=[],cols=[], state={},ctx={state,FT:[{}],Qd:q,REC:{r:records}};
  let box=(f,u,v,y,w,h,d)=>{const [x,z]=f.P(u,v);return new THREE.BoxGeometry(w,h,d).rotateY(f.ry).translate(x,y+h/2,z);};
  buildImmanuel({ctx,fid:0,put:(m,g)=>geo.push([m,g]),ORN:{col:(...a)=>cols.push(a)},LK:{frame:f,box,tris:triangles,quad:(a,b,c,d)=>[a,b,c,a,c,d]},m:{wall:'wall',stone:'stone',roof:'roof',shingle:'shingle',trims:'trims',window:'window',frame:'frame'}});
  return {geo,cols,state,top:ctx.FT[0].top};
}
test('the OSM host owns its full church, not a generic tinted building with a roof ornament',()=>{
  const osm=source('src/world/buildings/osm-buildings.js'),tk=source('src/world/landmarks/toolkit.js');
  assert.match(osm,/w157567263: \{[^\n]*own: true/);assert.match(tk,/r\.id === IMMANUEL_HOST && L\.kind === 'own'/);
  assert.ok(!osm.includes("kind: 'rotunda'"));assert.ok(!tk.includes("L.kind === 'rotunda'"));
});
test('dome radius decreases, elevation increases and the lantern starts at the open last ring',()=>{
  assert.equal(DOME[0][0],10.65);assert.ok(Math.abs(DOME.at(-1)[0]-2.55)<1e-7);
  DOME.slice(1).forEach(([r,y],i)=>{assert.ok(r<DOME[i][0]&&y>DOME[i][1]);});assert.equal(DOME.at(-1)[1],LANTERN_BASE);
});
for(const name of ['expanded','canonical']){
 const atlas=loadAtlas(name),q=atlas[0].q,roads=atlas.filter(x=>x.k==='r'),host=atlas.find(x=>x.id===IMMANUEL_HOST),s=sitePlan(roads,q);
 test(name+': two axial porticoes follow the mapped building outline; front path stops at inside edge of service loop',()=>{
  assert.equal(host.t,'church');const raw=host.r[0];const pts=Array.from({length:raw.length/2},(_,i)=>[raw[2*i]*q,raw[2*i+1]*q]);
  for(const u of [WEST,-EAST]){const [x,z]=westFrame(u,0);assert.ok(Math.min(...pts.map((p,i)=>pointSegment(x,z,p,pts[(i+1)%pts.length])))<1.8);}
  for(const [v,u] of s.path){let d=driveEdgeAt(u,v,s.drives,q);assert.ok(d>=-.02&&d<=.11,d);assert.ok(u>WEST+4.16);}
  assert.equal(s.east.length,3); for(const [v,u] of s.east){assert.ok(u>EAST+2.24);assert.ok(driveEdgeAt(-u,v,s.drives,q)>=0);}
  for(const apron of s.aprons){assert.equal(apron.spokes.length,13);for(const [a,r] of apron.spokes){const d=driveEdgeAt(r*Math.cos(a),r*Math.sin(a),s.drives,q);assert.ok(d>=-.005&&d<.16,d);}}
 });
 test(name+': native-tree anchors clear the roads, approach and adjacent buildings; no ring-shaped street added',()=>{
   assert.equal(s.plants.length,8);
   for(const [u,v] of s.plants){const [x,z]=westFrame(u,v);
    assert.ok(driveEdgeAt(u,v,s.drives,q)>3.3);assert.ok(!isImmanuelApproach(x,z,.55));
    for(const id of ['w492905603','w492905623','w492905621',IMMANUEL_HOST]){const raw=atlas.find(r=>r.id===id).r[0],p=Array.from({length:raw.length/2},(_,i)=>[raw[2*i]*q,raw[2*i+1]*q]);assert.ok(Math.min(...p.map((a,i)=>pointSegment(x,z,a,p[(i+1)%p.length])))>2);}
   }
   for(const [u,v] of [[30,0],[-22,0],[0,21],[0,-20]])assert.ok(isImmanuelApproach(...westFrame(u,v)));
   assert.ok(!isImmanuelApproach(...westFrame(48,0)));assert.ok(!isImmanuelApproach(...westFrame(-42,0)));
 });
 test(name+': production roof triangles have one owner, nondegenerate areas and watertight joins from skirt to lantern',()=>{
  const {geo,state,cols,top}=emit(roads,q);assert.equal(cols.length,22);assert.equal(state.EXTRA_TREES.length,8);assert.equal(top,state.immanuelParcel.top);
  const faces=new Set,edges=new Map;let tris=0;
  for(const [m,g] of geo){const src=g.index?g.toNonIndexed():g, p=src.attributes.position;
    for(let i=0;i<p.count;i++){assert.ok([p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite));}
    if(!['shingle','roof','trims','window'].includes(m))continue;
    for(let i=0;i<p.count;i+=3){const vs=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,i+j));
      if(Math.min(...vs.map(v=>v.y))<13||Math.max(...vs.map(v=>Math.hypot(v.x-CENTRE[0],v.z-CENTRE[1])))>11.24)continue;
      assert.ok(new THREE.Vector3().subVectors(vs[1],vs[0]).cross(new THREE.Vector3().subVectors(vs[2],vs[0])).length()>1e-8);
      const ks=vs.map(v=>v.toArray().join(','));const key=[...ks].sort().join(';');assert.ok(!faces.has(key),'duplicate roof triangle');faces.add(key);tris++;
      for(let k=0;k<3;k++){const key=[ks[k],ks[(k+1)%3]].sort().join(';');edges.set(key,(edges.get(key)||0)+1);}
    }
  }
  assert.ok(tris>4000);assert.ok(Math.max(...edges.values())<=2,JSON.stringify([...edges].filter(e=>e[1]>2).slice(0,3)));
  for(const [k,v] of edges){const y=k.split(';').map(e=>+e.split(',')[1]);
    if(Math.min(...y)>15.66&&Math.max(...y)<LANTERN_BASE+5.13) assert.equal(v,2,'crack '+k);
  }
 });
}
