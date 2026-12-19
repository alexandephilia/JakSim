// Local plan in JakSim metres (+z south). Surveyed polygons and public roads are
// authoritative; bay counts, pier spacing and planting are visual reconstructions.
// See docs/research/lapangan-banteng-perwira-parcels.md for imagery and uncertainty.
import { pointInPoly } from './monas-park-plan.js';
import { parkVehicle } from '../../sim/parked-cars.js';

export const BANTENG_LOTS = ['w659012888', 'w1551879314', 'w1551879315'];
export const isBantengLot = id => BANTENG_LOTS.includes(id);
const WATER='r11660747', LAWN='w1551879313';
export function frontLawnGuard(areas,pts2){
 const raw=areas.find(a=>a.id===LAWN)?.r?.[0],p=raw?pts2(raw):null,b=p?bbox(p):null;
 return (x,z)=>!!b&&x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&pointInPoly(x,z,p);
}
const nw=[328,740,-1390,-1095], local=(p)=>p[0]>=nw[0] && p[0]<=nw[1] && p[1]>=nw[2] && p[1]<=nw[3];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const pointSeg=(p,a,b)=>{const v=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));return Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t);};
const segmentDistance=(a,b,c,d)=>{
  if(orient(a,b,c)*orient(a,b,d)<0 && orient(c,d,a)*orient(c,d,b)<0)return 0;
  return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));
};
const segs=(p,closed)=>p.slice(0,closed?p.length:-1).map((a,i)=>[a,p[(i+1)%p.length]]);
const bbox=p=>p.reduce((b,[x,z])=>[Math.min(b[0],x),Math.max(b[1],x),Math.min(b[2],z),Math.max(b[3],z)],[Infinity,-Infinity,Infinity,-Infinity]);
const near=(a,b,g)=>a[1]+g>=b[0]&&a[0]-g<=b[1]&&a[3]+g>=b[2]&&a[2]-g<=b[3];
const shape=(p,closed=true,rad=0,id)=>({p,closed,rad,id,bb:bbox(p),segs:segs(p,closed)});
const distance=(s,t)=>{
  if(s.closed && t.p.some(p=>pointInPoly(...p,s.p)) || t.closed && s.p.some(p=>pointInPoly(...p,t.p)))return 0;
  let d=Infinity;
  for(const [a,b] of s.segs)for(const [c,e] of t.segs)d=Math.min(d,segmentDistance(a,b,c,e));return d;
};
const safe=(s,others,g=0)=>!others.some(t=>near(s.bb,t.bb,t.rad+g) && distance(s,t)<t.rad+g);
const inside=(s,t,margin)=>{
  if(!s.p.every(v=>pointInPoly(...v,t.p)))return false;
  for(const [a,b] of s.segs)for(const [c,d] of t.segs)if(segmentDistance(a,b,c,d)<margin)return false;
  return true;
};
const rectangle=(x,z,t,n,hw,hd)=>shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+t[0]*hw*u+n[0]*hd*v,z+t[1]*hw*u+n[1]*hd*v]));
const segment=(a,b)=>shape([a,b],false);
const dotShape=(x,z)=>segment([x,z],[x,z]);
const vector=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return l>0?[(b[0]-a[0])/l,(b[1]-a[1])/l]:[0,0];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
// Use selected axes of existing service ways; no new road through either court.
const rows=[
 [0,'w594507717',[[409,-1124,10]]],[0,'w594507720',[[384,-1136,9]]],
 [1,'w594925163',[[706,-1252,9]]],[1,'w556967361',[[696,-1238,12]]],
 [2,'w594925167',[[595,-1334,9],[630,-1353,8]]]
];
// Approximate trace of visible street-facing property boundary, not the roadway
// centreline, nor a fictitious fence round the building footprint. The west/rear
// already terminates at the riverbank/neighbor. No parallel "canal wall" added.
const STREET_EDGE=[
 [576.4,-1328.6],[640.5,-1361.7],[652,-1365.0],[662.5,-1361.3],
 [675.4,-1350.8],[698,-1304.7],[705.0,-1284.2],[710.1,-1274.0],
 [724.1,-1239.1],[725.2,-1230.5],[724.8,-1212.8],[716.9,-1181.1],
 [709.9,-1169.8],[680.5,-1137.5]
];
// Visible canopies, not a species inventory. Front lawn stays visually open.
const crowns=[[586,-1316],[600,-1337],[616,-1349],[654,-1359],[672,-1345],[687,-1320],
 [695,-1304],[700,-1292],[708,-1273],[718,-1253],[718,-1243],[720,-1230],[722,-1218],
 [714,-1186],[701,-1177],[691,-1162],[684,-1146],[646,-1151],[638,-1175],
 [624,-1256],[616,-1277],[576,-1267],[536,-1266],[562,-1273],[552,-1329]];
const islandPath=[[408.8,-1241.9],[432.6,-1195.5]];
export function bantengParcelPlan(rec,pts2,occupancy){
 const byArea=new Map(rec.a.filter(r=>isBantengLot(r.id)||r.id===WATER||r.id===LAWN).map(r=>[r.id,shape(pts2(r.r[0]),true,0,r.id)]));
 const water=byArea.get(WATER),lots=BANTENG_LOTS.map(id=>byArea.get(id));
 const empty={bays:[],panels:[],trees:[],island:null,sign:null};
 if(lots.some(r=>!r)||!water)return empty;
 const roads=[];
 for(const r of rec.r){
   if(!r.p || r.y>1 || r.underpass)continue;
   // Reject distant records before expanding projected coordinates.
   const q=rec.q??.5,raw=r.p;let i=0;
   for(;i<raw.length;i+=2)if(local([raw[i]*q,raw[i+1]*q]))break;
   if(i===raw.length)continue;
   roads.push(shape(pts2(raw),false,(r.w||3.2)/2,r.id));
 }
 const buildings=occupancy.filter(o=>o.ring&&near([o.x0,o.x1,o.z0,o.z1],nw,20)).map(o=>shape(o.ring));
 const barriers=[...roads,water,...buildings],bays=[],baysAsShapes=[];
 for(const [li,roadId,observed] of rows){
   const axis=roads.find(r=>r.id===roadId); if(!axis)continue;
   for(const [a,b] of axis.segs){
     const t=vector(a,b),len=Math.hypot(...sub(b,a));
     if(len<11)continue;
     for(const side of [-1,1]){
       const n=[-t[1]*side,t[0]*side];
       // A perpendicular bay can actually be entered from its shared service aisle.
       for(let u=4.8;u<len-3.2;u+=3.05){
         const p=[a[0]+t[0]*u,a[1]+t[1]*u],off=axis.rad+3.2,x=p[0]+n[0]*off,z=p[1]+n[1]*off;
         if(!observed.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<=r))continue;
         const s=rectangle(x,z,t,n,1.56,2.47);
         if(!inside(s,lots[li],.22)||!safe(s,barriers,.48)||!safe(rectangle(x,z,t,n,1.37,2.41),baysAsShapes,.06))continue;
         const throat=rectangle(p[0]+n[0]*(axis.rad+.47),p[1]+n[1]*(axis.rad+.47),t,n,1.13,.45);
         if(!inside(throat,lots[li],.01)||!safe(throat,buildings,.20)||!safe(throat,[water],.25))continue;
         bays.push({x,z,t,n,lot:lots[li].id,road:axis.id,ring:s.p});baysAsShapes.push(s);
       }
     }
   }
 }
 const panels=[];
 for(const [a,b] of segs(STREET_EDGE,false)){
   const length=Math.hypot(...sub(b,a)),count=Math.max(1,Math.round(length/3.55));
   for(let i=0;i<count;i++){
     const p=mix(a,b,i/count),q=mix(a,b,(i+1)/count),s=segment(p,q);
     // Footprint of post (0.37m), existing sidewalk (>=2m on main roads)
     // and the PUBLIC access mouths are reserved; no barriers across them.
     if(!safe(s,roads,2.15)||!safe(s,buildings,.85)||!safe(s,[water],.65))continue;
     panels.push({a:p,b:q});
   }
 }
 const trees=crowns.filter(([x,z])=>{const s=dotShape(x,z);
  return safe(s,roads,3.2)&&safe(s,buildings,4.5)&&safe(s,[water],2.3)&&safe(s,baysAsShapes,3.2)
   && !lots.some(l=>pointInPoly(x,z,l.p)) && !(byArea.get(LAWN)&&pointInPoly(x,z,byArea.get(LAWN).p));
 });
 const s=segment(...islandPath);
 const island=safe(s,roads,2.4)&&safe(s,buildings,2.6)&&safe(s,[water],2.6)?islandPath:null;
 // Dark plaque belongs in the green frontage, independent of the main building.
 // Resolve around occupied lawn, never place a sign across either end of the drive.
 const signCandidates=[[678.2,-1295.2],[677.5,-1299],[675.5,-1303]];
 let sign=null;
 const n=[.893,-.45],t=[.45,.893],lawn=byArea.get(LAWN);
 if(lawn)for(const [x,z] of signCandidates){
   const s=rectangle(x,z,t,n,3.85,.57);
   if(inside(s,lawn,.5)&&safe(s,barriers,1.0)&&safe(s,baysAsShapes,.5)){sign={x,z,nx:n[0],nz:n[1]};break;}
 }
 return {bays,panels,trees,island,sign};
}
export function emitBantengParcel(ctx,site,m){
 const {LMK,box}=ctx,{frame}=ctx.LK, put=(mat,g,fid=-1)=>LMK.put(mat,g,fid);
 const paint=new Set();
 for(const [i,b] of site.bays.entries()){
  const f=frame(b.x,b.z,Math.atan2(b.t[1],b.t[0])),base=ctx.bantengLotHeights?.get(b.lot)??.105;
  for(const s of [-1,1]){
   const u=s*3.05/2,p=f.P(u,0),ang=((Math.atan2(b.t[1],b.t[0])%Math.PI)+Math.PI)%Math.PI;
   const key=[p[0],p[1],ang].map(v=>v.toFixed(3)).join(':');
   if(paint.has(key))continue;paint.add(key);
   put(m.white,box(f,u,0,base+.012,.07,.015,4.80));
  }
  parkVehicle(ctx,b.x,b.z,Math.atan2(-b.n[1],b.n[0]),base+.021,'car',null,{occupied:i%4===0||i%7===1});
 }
 const fid=ctx.BID.get('w28705058')??-1,posts=new Map;
 for(const {a,b} of site.panels){
   const t=vector(a,b),length=Math.hypot(...sub(b,a)),f=frame(...a,Math.atan2(t[1],t[0]));
   // Discontinuous piers share endpoints; no pair of boxes on the same plane.
   for(const p of [a,b])posts.set(p.map(v=>v.toFixed(3)).join(':'),p);
   put(m.stone,box(f,length/2,0,-.08,length-.48,.58,.34),fid);
   for(const y of [.52,1.45])put(m.metal,box(f,length/2,0,y,length-.48,.075,.095),fid);
   for(let x=.43;x<length-.36;x+=.29)put(m.metal,box(f,x,0,.55,.042,.9,.045),fid);
 }
 for(const p of posts.values()){
   const f=frame(...p,0);put(m.white,box(f,0,0,-.10,.49,1.85,.49),fid);
   put(m.stone,box(f,0,0,1.75,.58,.11,.58),fid);
 }
 const trees=(ctx.state.EXTRA_TREES??=[]),shrubs=(globalThis.__EXTRA_SHRUBS??=[]);
 for(const [i,[x,z]] of site.trees.entries()){
  trees.push([x,z,i%3===0?'mahoni':'angsana',.78+i%3*.05,1.5,2]);
 }
 if(site.island){
   const [a,b]=site.island,t=vector(a,b),l=Math.hypot(...sub(b,a));
   const f=frame(...a,Math.atan2(t[1],t[0])),ring=[];
   for(const [u,start] of [[0,Math.PI/2],[l,-Math.PI/2]])for(let i=0;i<=8;i++){const s=start+i*Math.PI/8;ring.push(f.P(u+1.76*Math.cos(s),1.76*Math.sin(s)));}
   put(m.stone,ctx.ext([ring],-.08,.19));const inner=ring.map(([x,z])=>{const v=(x-a[0])*(-t[1])+(z-a[1])*t[0];return [x+t[1]*v*.16,z-t[0]*v*.16];});
   put(m.lawn,ctx.ext([inner],.19,.23));for(let u=3;u<l-2;u+=4.9){const [x,z]=f.P(u,0);shrubs.push([x,.23,z,u*.13,1.14,.66,1.05,.15,.37,.14,'shrub']);}
 }
}
