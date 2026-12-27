import { inGambirAdmin } from '../gambir-admin-scope.js';
import { gambirGroundConflict } from '../gambir-ground-admission.js';
import { segmentsIntersectOrClose, VERIFIED_STATIC_BARRIERS } from '../../sim/spatial/barrier-compound-graph.js';
import { isGambirEastGateBarrier } from '../streetscape/gambir-gate-barrier.js';
import { FRONT_ACCESS, FRONT_CONFIDENCE_MIN_STREET } from '../buildings/civic-taxonomy.js';

const sceneIndexes = new WeakMap();
const publicStreet = /^(?:residential|living_street|unclassified|primary|secondary|tertiary|service|footway|pedestrian|path|steps)$/;
const denied = new Set(['private','no','customers','permit','delivery','agricultural','forestry','destination']);
const key = (x,z) => (x+512)*1024+z;
const cell = x => Math.floor(x/32);
function inside(x,z,r) {
  let yes=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++) {
    const [ax,az]=r[j], [bx,bz]=r[i];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) yes=!yes;
  }
  return yes;
}
function sameWall(owner,p,q) {
  // The detailed shell is inset ~5.5 cm from OSM (scaled about centroid on
  // small houses). Match the projected face midpoint, not raw array indices;
  // source/atlas winding and start vertex may also differ.
  const a=owner.p0,b=owner.p1, dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);
  if(len<.8) return false;
  const vx=b[0]-a[0],vz=b[1]-a[1], ownLen=Math.hypot(vx,vz);
  if(Math.abs((dx*vx+dz*vz)/len/ownLen)<.995)return false;
  const x=(a[0]+b[0])*.5-p[0], z=(a[1]+b[1])*.5-p[1];
  const along=(x*dx+z*dz)/len;
  return along>=.30 && along<=len-.30 && Math.abs(x*dz-z*dx)/len<=.18;
}
// Keep only a broad search envelope; the exact administrative polygon determines
// eligibility. Include neighboring obstacles outside the boundary to avoid seams.
function makeIndex(ctx) {
  const bins = new Map(), roads = new Map();
  const q=ctx.Qd??0.5, pts=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]*q,p[2*i+1]*q]);
  const add=(p,closed,margin,id,road=false,holes=[])=>{
    if(!p?.length) return;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const [x,z] of p){ x0=Math.min(x0,x); z0=Math.min(z0,z); x1=Math.max(x1,x);z1=Math.max(z1,z); }
    const rec={p,closed,margin,id,road,holes};
    for(let x=cell(Math.max(-3400,x0-margin));x<=cell(Math.min(1150,x1+margin));x++)
      for(let z=cell(Math.max(-2850,z0-margin));z<=cell(Math.min(295,z1+margin));z++){
        const k=key(x,z); let arr=bins.get(k); if(!arr) bins.set(k,arr=[]); arr.push(rec);
      }
  };
  const line=(p,m,id,road=false)=>{for(let i=1;i<p.length;i++)add([p[i-1],p[i]],false,m,id,road);};
  // Quick raw bbox rejection before unpacking geometry from distant districts.
  const near=(p)=>{if(!p?.length)return false;
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(let i=0;i+1<p.length;i+=2){l=Math.min(l,p[i]);t=Math.min(t,p[i+1]);r=Math.max(r,p[i]);b=Math.max(b,p[i+1]);}
    return r*q>=-3400&&l*q<=1150&&b*q>=-2850&&t*q<=295;};
  for(const b of ctx.REC.b) if(b.t!=='roof'&&b.siteRole!=='held'&&!b._skipOverlap&&!b._quarantined&&!b._zoneQuarantined&&!(b.mh>1.8)&&near(b.r?.[0])) add(pts(b.r[0]),true,0,b.id,false,b.r.slice(1).map(pts));
  for(const w of ctx.REC.w) if(!w.tu && !(w.l<0)){
    if(near(w.r?.[0])) add(pts(w.r[0]),true,0,w.id,false,w.r.slice(1).map(pts));
    else if(near(w.p)) line(pts(w.p),Math.max(1.8,(w.w||6)/2),w.id);
  }
  for(const f of ctx.DX?.bar?.d||[]) if(near(f.p)){
    const p=pts(f.p); if(!isGambirEastGateBarrier(f,p)) line(p,0.15,f.id);
  }
  for(const s of VERIFIED_STATIC_BARRIERS) add([[s.ax,s.az],[s.bx,s.bz]],false,0.15,s.id);
  for(const f of ctx.RAILPL||[]) if(!(f.y>1.2||f.y<-.5||f.isTunnel)&&f.pl?.p) line(f.pl.p,2.2,f.id);
  for(const r of ctx.REC.r) if(!r.underpass && !(r.y>1.5) && near(r.p)){
    roads.set(r.id,r); line(pts(r.p),Math.max(.5,(r.w||3)/2),r.id,true);
  }
  return {roads, buildings:ctx.REC.b, roadRows:ctx.REC.r, roadIndex:ctx.roadIntel,
    bCount:ctx.REC.b.length,rCount:ctx.REC.r.length,wCount:ctx.REC.w.length,barCount:ctx.DX?.bar?.d?.length,
    blocked(a,b,owner,road) {
    const pad=.58, seen=new Set();
    for(let x=cell(Math.min(a[0],b[0])-pad);x<=cell(Math.max(a[0],b[0])+pad);x++)
      for(let z=cell(Math.min(a[1],b[1])-pad);z<=cell(Math.max(a[1],b[1])+pad);z++)
        for(const s of bins.get(key(x,z))||[]){
          if(seen.has(s)|| (s.road&&s.id===road)) continue; seen.add(s);
          const p=s.p, clearance=pad+s.margin;
          const solidAt=(pt)=>inside(...pt,p)&&!s.holes.some(h=>inside(...pt,h));
          if(s.closed && (solidAt(b)|| (s.id!==owner.id && solidAt(a)))) return true;
          for(const hole of s.holes)for(let i=0,j=hole.length-1;i<hole.length;j=i++){
            if(segmentsIntersectOrClose(...a,...b,...hole[j],...hole[i],clearance))return true;
          }
          for(let i=s.closed?0:1;i<p.length;i++) {
            const j=(i+p.length-1)%p.length;
            // The corridor starts at the owner's intended facade; other edges of
            // that same footprint (e.g. a U-shaped wing) are still blockers.
            if(s.id===owner.id && s.closed && sameWall(owner,p[j],p[i]))continue;
            if(segmentsIntersectOrClose(...a,...b,...p[j],...p[i],clearance)) return true;
          }
        }
    return false;
  }};
}

// undefined: other districts or a separately authored site. null: no justified
// connection. A non-null result is a conservative inferred ACCESS, not an OSM
// entrance node. No candidate is allowed to move/rotate the building footprint.
export function gambirFrontageAccess(ctx,B,rec) {
  const ring=B?.ring, c=B?.c||ring?.[0];
  if(!ctx || !ring || !c || !inGambirAdmin(...c) || B.siteFrontage || B.r?.lm || B.r?._parcelIsBespoke ||
    B.r?._accessPoints?.length || B.typ==='stasiun' || rec?.isBespokeOwned || rec?.isCuratedIdentity) return undefined;
  if(!ctx.roadIntel?.queryGroundRoad || !Array.isArray(ctx.REC?.b) || !Array.isArray(ctx.REC?.w) || !Array.isArray(ctx.REC?.r)) return null;
  if(!B.r?.id || B.mh>.5 || B.typ==='kanopi' || !(rec?.frontConfidence>=FRONT_CONFIDENCE_MIN_STREET) ||
    !(rec.frontAccess===FRONT_ACCESS.VEHICLE||rec.frontAccess===FRONT_ACCESS.PED_ONLY) ||
    !Number.isInteger(rec.frontEdge)||rec.frontEdge<0||rec.frontEdge>=ring.length) return null;
  const p0=ring[rec.frontEdge],p1=ring[(rec.frontEdge+1)%ring.length];
  const mx=(p0[0]+p1[0])/2,mz=(p0[1]+p1[1])/2,dx=p1[0]-p0[0],dz=p1[1]-p0[1],l=Math.hypot(dx,dz);
  if(l<2.1) return null;
  const hit=ctx.roadIntel.queryGroundRoad(mx,mz,{driveOnly:false,maxDist:8});
  if(!hit?.roadId || !publicStreet.test(hit.cls) || !(hit.edgeClearance>=0.25)) return null;
  // Without cadastral ownership or a mapped access through the setback, do not
  // pave across an unknown parcel just because a road is geometrically nearest.
  if(hit.edgeClearance>Math.max(1,Number(rec.publicStripM)||0)+.85) return null;
  let index=sceneIndexes.get(ctx);
  if(!index || index.buildings!==ctx.REC.b || index.roadRows!==ctx.REC.r || index.roadIndex!==ctx.roadIntel ||
     index.bCount!==ctx.REC.b.length || index.rCount!==ctx.REC.r.length || index.wCount!==ctx.REC.w.length ||
     index.barCount!==ctx.DX?.bar?.d?.length) {index=makeIndex(ctx);sceneIndexes.set(ctx,index);}
  const rr=index.roads.get(hit.roadId); if(!rr || denied.has(rr.foot) || (rr.foot!=='yes'&&denied.has(rr.access)) || rr.psg ||
    (rec.roadName && rr.n!==rec.roadName)) return null;
  const tx=hit.projX-mx,tz=hit.projZ-mz,d=Math.hypot(tx,tz);
  if(!d) return null;
  // Renderer's canonical rings face +normal (tz,-tx). Fail closed on winding
  // disagreement instead of assigning a simulation-only door across the house.
  const nx=dz/l,nz=-dx/l;
  if((nx*tx+nz*tz)/d<.83) return null;
  const a=[mx+nx*.06,mz+nz*.06], step=Math.max(.07,hit.edgeClearance-.16);
  const b=[mx+tx/d*step,mz+tz/d*step];
  if(inside(...a,ring)||index.blocked(a,b,{id:B.r.id,p0,p1},rr.id)) return null;
  const dxRoute=b[0]-a[0],dzRoute=b[1]-a[1];
  if(gambirGroundConflict(ctx,(a[0]+b[0])/2,(a[1]+b[1])/2,0,Math.hypot(dxRoute,dzRoute)/2,.58,Math.atan2(-dzRoute,dxRoute))) return null;
  const carOK=rec.frontAccess===FRONT_ACCESS.VEHICLE && !denied.has(rr.motor_vehicle) && !denied.has(rr.vehicle) && !denied.has(rr.access) && !/^(footway|pedestrian|path|steps)$/.test(rr.c);
  return {edge:rec.frontEdge,roadId:rr.id,door:[mx,mz],curb:b,clear:hit.edgeClearance,vehicle:carOK};
}
