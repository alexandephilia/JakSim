import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildTvriFrontage, isTvriArrivalLot, gerbangMappedOuterSide} from '../src/world/landmarks/gerbang-pemuda-frontage.js';
const dist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);};
function minEdge(p,ways){let m=Infinity;for(const {path,w} of ways)for(let i=1;i<path.length;i++)m=Math.min(m,dist(p,path[i-1],path[i])-w*.5);return m;}
function inside(p,r){let v=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [ax,az]=r[j],[bx,bz]=r[i];if((bz>p[1])!==(az>p[1])&&p[0]<(ax-bx)*(p[1]-bz)/(az-bz)+bx)v=!v;}return v;}
for(const atlas of ['expanded','canonical'])test(atlas+' — two public walks, cycleway, venue lane and TVRI entries stay clear',()=>{
  const raw=JSON.parse(gunzipSync(read('public/data/jakpus-'+atlas+'.json.gz'))),q=raw[0].q;
  const pts2=p=>{const out=[];for(let i=0;i<p.length;i+=2)out.push([p[i]*q,p[i+1]*q]);return out;};
  const rec={r:[],b:[],a:[]};for(const d of raw)if(rec[d.k])rec[d.k].push(d);
  const f=buildTvriFrontage(rec,pts2);
  const all=rec.r.map(r=>({...r,path:pts2(r.p)})).filter(r=>r.path.some(([x,z])=>x>-3150&&x< -2800&&z>3210&&z<3400));
  for(const id of ['w1408594491','w555901312','w1475004325','w754516397','w760197543','w1281358312'])assert.ok(all.some(r=>r.id===id), id);
  assert.ok(f.panels.length>=25 && f.posts.length>=25 && f.trees.length>=2 && f.bays.length>=12);
  // The old hand-built GBK fence reached inside a service-lane footprint.
  const ang=Math.atan2(-44.5,180), oldU=12, oldV=3.1;
  const old=[-2910+oldU*Math.cos(ang)-oldV*Math.sin(ang),3364+oldU*Math.sin(ang)+oldV*Math.cos(ang)];
  assert.ok(minEdge(old,all.filter(w=>w.id==='w754516397'))<0);
  for(const {a,b} of f.panels)for(let k=0;k<=10;k++)assert.ok(minEdge([a[0]+(b[0]-a[0])*k/10,a[1]+(b[1]-a[1])*k/10],all)>.47);
  for(const p of f.posts)assert.ok(minEdge(p,all)>.47);
  for(const p of f.trees)assert.ok(minEdge(p,all)>=1.43);
  const areas=new Map(rec.a.filter(l=>isTvriArrivalLot(l.id)).map(l=>[l.id,pts2(l.r[0])]));
  assert.equal(areas.size,4);
  for(const bay of f.bays){
    const r=areas.get(bay.id),u=[Math.cos(bay.yaw),Math.sin(bay.yaw)];
    for(const a of [-2.50,0,2.50])for(const b of [-.98,0,.98]){const p=[bay.x+u[0]*a-u[1]*b,bay.z+u[1]*a+u[0]*b];assert.ok(inside(p,r));assert.ok(minEdge(p,all)>.03);}
  }
  assert.ok(f.bays.some(x=>!x.occupied));
  // Mutating the frontage access to cross a surviving panel must break that
  // span rather than leaving a geometrically intact ribbon over the road.
  const {a,b}=f.panels[8],mid=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
  const synthetic={id:'new-mapped-service',c:'service',w:4,p:[mid[0]/q,(mid[1]-6)/q,mid[0]/q,(mid[1]+6)/q]};
  const cut=buildTvriFrontage({...rec,r:[...rec.r,synthetic]},pts2);
  assert.ok(cut.panels.length<f.panels.length);
  assert.equal(gerbangMappedOuterSide('w18057922',-2900),1);
  assert.equal(gerbangMappedOuterSide('w751463432',-2990),-1);
  assert.equal(gerbangMappedOuterSide('w18057922',-2600),0);
  assert.equal(gerbangMappedOuterSide('w754516397',-2900),0);
});
