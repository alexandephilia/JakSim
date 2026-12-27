import {VEH_PHYSICS_SPEC} from '../../src/sim/vehicle-ledger.js';
import {VEH_OBB_DIM} from '../../src/sim/vehicle-spatial-physics.js';
import {roadAccessFor} from '../../src/sim/spatial/road-access-policy.js';

const cross=(x,z,u,v)=>x*v-z*u;
const motor=/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|busway|living_street|service)(?:_link)?$/;
const area=p=>Math.abs(p.reduce((a,[x,z],i)=>{
  const [u,v]=p[(i+1)%p.length];
  return a+cross(x,z,u,v);
},0))*.5;

// Subtract one convex pavement piece from a convex remainder. A point that
// fails the first half-plane stays outside irrespective of the other edges.
function subtract(poly,clip,out) {
  for(let j=0;j<clip.length && poly.length>=3;j++) {
    const [x,z]=clip[j],[u,v]=clip[(j+1)%clip.length];
    const side=([a,b])=>cross(u-x,v-z,a-x,b-z);
    const inside=[],outside=[];
    let last=poly.at(-1),d=side(last);
    for(const point of poly) {
      const e=side(point);
      if((e<0)!==(d<0)) {
        const t=d/(d-e);
        const hit=[last[0]+t*(point[0]-last[0]),last[1]+t*(point[1]-last[1])];
        inside.push(hit);outside.push(hit);
      }
      (e<0?outside:inside).push(point);
      last=point;d=e;
    }
    if(out && outside.length>=3 && area(outside)>1e-7) out.push(outside);
    poly=inside;
  }
  return poly;
}

function outsideArea(rect,patches) {
  let parts=[rect];
  for(const p of patches) {
    const next=[];
    for(const poly of parts) subtract(poly,p,next);
    if(!next.length) return 0;
    parts=next;
  }
  return parts.reduce((sum,p)=>sum+area(p),0);
}

// Cut the final multipolygon into convex strips between consecutive vertex
// heights. Even-odd crossings remove islands and holes from usable asphalt.
export function pavementPieces(surface) {
  if(!surface.pavement)return [surface.p];
  const pieces=[];
  for(const polygon of surface.pavement){
    const levels=new Set(),edges=[];
    for(const ring of polygon)for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      levels.add(z);
      if(z!==v)edges.push({lo:Math.min(z,v),hi:Math.max(z,v),
        at:y=>y===z?x:y===v?u:x+(u-x)*((y-z)/(v-z))});
    }
    const heights=[...levels].sort((a,b)=>a-b);
    for(let i=1;i<heights.length;i++){
      const lo=heights[i-1],hi=heights[i],mid=(lo+hi)/2;
      const spans=edges.filter(e=>e.lo<=lo && e.hi>=hi).sort((a,b)=>a.at(mid)-b.at(mid));
      if(spans.length%2)throw Error(`Open pavement at ${surface.edge??surface.node}`);
      for(let k=0;k<spans.length;k+=2){
        const a=spans[k],b=spans[k+1];
        const p=[[a.at(lo),lo],[b.at(lo),lo],[b.at(hi),hi],[a.at(hi),hi]];
        if(area(p)>1e-9)pieces.push(p);
      }
    }
  }
  return pieces;
}

function box(points){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const [x,z] of points){
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,z);bottom=Math.max(bottom,z);
  }
  return {left,right,top,bottom};
}
const overlaps=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
function cells(bounds,visit){
  for(let x=Math.floor(bounds.left/16);x<=Math.floor(bounds.right/16);x++)
    for(let z=Math.floor(bounds.top/16);z<=Math.floor(bounds.bottom/16);z++)
      visit(`${x},${z}`);
}

// Inventory revisions describe the source before parcel enrichment.
// Compare with the matching coverage pack, not a hash of enriched tags.
export function footprintIndex({inventory,q,report},world,coverage){
  if(!(q>0) || world[0].q!==q || coverage.revisions.length!==world.length)
    throw Error('Mismatched candidate geometry');
  const grid=new Map(),seen=new Set();
  let buildings=0;
  for(const {index,id,expected,k,status} of inventory){
    const r=world[index];
    if(!expected || coverage.revisions[index]!==expected || r?.id!==id || r.k!==k)
      throw Error(`Stale candidate ${id} at ${index}`);
    if(k!=='b' && k!=='p')continue;
    if(k==='b')buildings++;
    if(seen.has(index))throw Error(`Duplicate footprint index ${index}`);
    seen.add(index);
    if(!r.r?.length || r.r.some(p=>p.length<6 || p.length%2 || !p.every(Number.isFinite)))
      throw Error(`Invalid footprint ${id}`);
    const decode=p=>Array.from({length:p.length/2},(_,i)=>[q*p[i*2],q*p[i*2+1]]);
    const bounds=box(decode(r.r[0]));
    const entry={bounds,r,decode,ref:{id,index,status,vertical:!!(r.mh>0 || r.rf===2 ||
      /^(train_station|station|transportation|bridge|roof|canopy)$/.test(r.t))}};
    cells(bounds,key=>{
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(entry);
    });
  }
  if(buildings!==report.buildings || world.some((r,i)=>(r.k==='b'||r.k==='p') && !seen.has(i)))
    throw Error('Incomplete footprint inventory');
  return function contact(sweep,hits){
    const bounds=box(sweep);
    let hit=null;
    cells(bounds,key=>{
      if(hit && !hits)return;
      for(const entry of grid.get(key)??[]){
        if(!overlaps(bounds,entry.bounds) || hits?.has(entry.ref.index))continue;
        entry.pieces??=pavementPieces({pavement:[entry.r.r.map(entry.decode)]});
        for(const piece of entry.pieces){
          const intersection=subtract(sweep,piece,null);
          if(intersection.length>=3 && area(intersection)>1e-7){
            hit??=entry.ref;
            if(!hits)return;
            hits.set(entry.ref.index,entry.ref);
            break;
          }
        }
      }
    });
    return hit;
  };
}

export function junctionIndex({graph,atlas,report},contact) {
  if(report?.pavement?.errors?.length)throw Error('Incomplete pavement partition');
  const strips=new Map(),caps=new Map();
  for(const s of atlas.surfaces) if(s.ground && s.kind!=='path') strips.set(s.edge,s);
  for(const j of atlas.junctions) if(j.ground && j.kind!=='path') {
    if(!caps.has(j.node))caps.set(j.node,[]);
    caps.get(j.node).push(j);
  }
  const cache=new WeakMap();
  function append(patches,s){
    if(!s.pavement){patches.push(s.p);return;}
    if(!cache.has(s))cache.set(s,pavementPieces(s));
    for(const p of cache.get(s))patches.push(p);
  }
  return {graph,atlas,strips,caps,append,contact};
}

export function armsAt(index,node,type) {
  const {graph,atlas,strips,caps,append}=index;
  const n=graph.nodes[node],arms=[],patches=[];
  for(const id of n.incident) {
    const e=graph.edges[id],w=graph.ways[e.way],lane=atlas.lanes[e.way],s=strips.get(id);
    if(!motor.test(w.c) || !s || !lane.types.includes(type) || roadAccessFor(w,type)!=='open' ||
        w.accessConditional || (w.c==='busway' && type!=='bus'))continue;
    const a=graph.nodes[e.a===node?e.b:e.a];
    const len=Math.hypot(a.x-n.x,a.z-n.z);
    const arm={id,dx:(a.x-n.x)/len,dz:(a.z-n.z)/len,len,offsets:lane.offsets,
      incoming:e.bidirectional || e.b===node,outgoing:e.bidirectional || e.a===node};
    arms.push(arm);
    append(patches,s);
    // Follow only the same uninterrupted approach. A bend owns its own
    // tangent; extending the original straight line would cut the kerb.
    let current=e.a===node?e.b:e.a,prev=id;
    let section=arm,distance=arm.len;
    const visited=new Set([node]);
    while(distance<60 && !visited.has(current) && graph.nodes[current].incident.length===2) {
      visited.add(current);
      const next=graph.nodes[current].incident.find(i=>i!==prev);
      const edge=graph.edges[next],strip=strips.get(next);
      if(!strip || edge.way!==e.way || (!edge.bidirectional && (edge.a===current)!==(e.a===node)))break;
      const end=edge.a===current?edge.b:edge.a;
      if(visited.has(end))break;
      const origin=graph.nodes[current],target=graph.nodes[end],x=target.x-origin.x,z=target.z-origin.z;
      const length=Math.hypot(x,z);
      if(!length || (x*section.dx+z*section.dz)/length<.94)break;
      if(Math.abs(cross(section.dx,section.dz,x,z))>1e-6){
        if((arm.bends?.length??0)>=6)break;
        section={id:next,origin,dx:x/length,dz:z/length,len:length,distance};
        (arm.bends??=[]).push(section);
      }else section.len+=length;
      for(const cap of caps.get(current)??[])if(cap.edges.includes(next))append(patches,cap);
      append(patches,strip);
      distance+=length;
      current=end;prev=next;
    }
    arm.available=distance;
    for(const part of arm.bends??[])part.available=distance-part.distance;
  }
  let partial=false;
  for(const j of caps.get(node)??[]) {
    const usable=j.edges.filter(id=>arms.some(a=>a.id===id));
    if(usable.length===j.edges.length)append(patches,j);
    else if(usable.length)partial=true;
  }
  return {n,arms,patches,partial,contact:index.contact};
}

// Fit a constant-steer rear-axle arc tangent to both left-driving lane
// centrelines. A short source segment cannot prove insufficient space:
// the vehicle might occupy the next segment, so report it separately.
export function checkTurn({n,patches,contact},a,b,fromOffset,toOffset,type,factor=1,review) {
  if(!Number.isFinite(factor) || factor<1) throw Error('Radius below steering limit');
  const spec=VEH_PHYSICS_SPEC[type],body=VEH_OBB_DIM[type];
  const ux=-a.dx,uz=-a.dz,vx=b.dx,vz=b.dz;
  const det=cross(ux,uz,vx,vz),angle=Math.atan2(det,ux*vx+uz*vz);
  if(Math.abs(angle)<.035 || Math.abs(angle)>Math.PI-.035) return 'axial';
  const radius=factor*spec.wb/Math.tan(spec.maxSteer),r=radius*Math.sign(angle);
  const entry=a.origin??n,exit=b.origin??n;
  const ox=entry.x+uz*fromOffset,oz=entry.z-ux*fromOffset;
  const dx=exit.x+vz*toOffset-ox,dz=exit.z-vx*toOffset-oz;
  const setback=radius*Math.tan(Math.abs(angle)/2);
  const start=cross(dx,dz,vx,vz)/det-setback;
  const end=cross(dx,dz,ux,uz)/det+setback;
  const front=Math.max(spec.len*.5,body.front)+spec.wb*.5;
  const rear=Math.max(spec.len*.5,body.rear)-spec.wb*.5;
  const width=Math.max(spec.width*.5,body.hw);
  if(start>0 || end<0 || -start>a.len || end>b.len ||
    rear-start>(a.available??a.len) || end+front>(b.available??b.len))return 'needsContinuation';
  const cx=ox+start*ux-r*uz,cz=oz+start*uz+r*ux;
  const steps=Math.ceil(Math.abs(angle)/.06);
  // Inflate each swept interval by the maximum deviation of a corner's
  // circular path from its chord. Intermediate poses stay inside the hull.
  const pad=Math.hypot(radius+width,front)*(1-Math.cos(angle/(2*steps)));
  let prev,obstacle,hits;
  for(let i=0;i<=steps;i++) {
    const t=angle*i/steps,c=Math.cos(t),s=Math.sin(t);
    const x=ux*c-uz*s,z=uz*c+ux*s;
    const point=(l,w)=>[cx+x*l+z*(r+w),cz+z*l-x*(r+w)];
    const hw=width+pad;
    const rect=[point(-rear-pad,hw),point(front+pad,hw),point(front+pad,-hw),point(-rear-pad,-hw)];
    if(prev){
      const sweep=hull(prev.concat(rect));
      if(outsideArea(sweep,patches)>1e-5)return 'outside';
      if(contact && (hits || !obstacle)){
        if(hits)contact(sweep,hits);
        else if((obstacle=contact(sweep)) && review){
          hits=new Map();
          contact(sweep,hits);
        }
      }
    }
    prev=rect;
  }
  if(!obstacle)return 'contained';
  if(review){
    review.obstacle??=obstacle;
    review.fits=(review.fits??0)+1;
    review.contacts??=new Map();
    for(const [index,ref] of hits){
      const count=review.contacts.get(index)?.fits??0;
      review.contacts.set(index,{...ref,fits:count+1});
    }
  }
  return 'footprintReview';
}

export function findTurn(local,a,b,type,stats) {
  if(!a.incoming || !b.outgoing || a===b)return {status:'direction'};
  let outside=false;
  const review={};
  const entry=[a,...(a.bends??[])],exit=[b,...(b.bends??[])];
  const factors=[1,1.25,1.5,2];
  for(const factor of factors) {
    for(const start of a.offsets)for(const end of b.offsets) {
      for(const u of entry)for(const v of exit){
        if((u!==a || v!==b) && cross(a.dx,a.dz,b.dx,b.dz)*cross(u.dx,u.dz,v.dx,v.dz)<=0)continue;
        const status=checkTurn(local,u,v,start,end,type,factor,review);
        if(status==='axial' && u===a && v===b)return {status};
        if(status==='contained'){
          if(stats && review.obstacle){
            stats.alternate++;
            if(factors.length>4)stats.refined++;
          }
          return {status,start,end,factor,
            ...(u!==a || v!==b?{tangentEdges:[u.id,v.id]}:{})};
        }
        if(status==='outside')outside=true;
      }
    }
    // Only refine a pavement fit with a footprint conflict. Preserve the
    // original four probes and leave the steering limits unchanged.
    if(factor===2 && review.obstacle)
      for(let i=1;i<16;i++)if(i!==4 && i!==8)factors.push(1+i/16);
  }
  if(review.obstacle)return {status:'footprintReview',obstacle:review.obstacle,fits:review.fits,
    contacts:[...review.contacts.values()].sort((a,b)=>b.fits-a.fits || a.index-b.index)};
  return {status:local.partial?'partialPavement':outside?'outside':'needsContinuation'};
}

function hull(points) {
  points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const half=seq=>{
    const h=[];
    for(const p of seq) {
      while(h.length>1) {
        const a=h.at(-2),b=h.at(-1);
        if(cross(b[0]-a[0],b[1]-a[1],p[0]-a[0],p[1]-a[1])>0)break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  return half(points).concat(half(points.reverse()));
}
