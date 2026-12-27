// Test ground bodies against mapped water, playing and playground polygons, not their AABBs.
// A single index is shared by nav, placement, streamed scenery and parked-vehicle registration.
import { inGambirAdmin } from './gambir-admin-scope.js';
const cell=96, cache=new WeakMap(), eps=1e-8;
export const GROUND_WATER=1, GROUND_PITCH=2, GROUND_PLAYGROUND=4;
export const GROUND_EXCLUSION=GROUND_WATER|GROUND_PITCH|GROUND_PLAYGROUND;
const key=(x,z)=>x+','+z;
function build(records,q) {
  const bins=new Map();
  for(const a of records) {
    const c=a.placementContext;
    const mask=a.t==='wa'||c?.kind==='water'?GROUND_WATER:
      a.t==='pi'||c?.kind==='pitch'?GROUND_PITCH:
      a.t==='pl'||c?.kind==='playground'?GROUND_PLAYGROUND:0;
    if(!mask || c?.offGround || c?.covered || !a.r?.[0])continue;
    const rings=a.r.map(r=>Float64Array.from(r,v=>v*q));
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<rings[0].length;i+=2){const x=rings[0][i],z=rings[0][i+1];x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}
    const area={id:a.id,mask,rings,x0,x1,z0,z1};
    for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)for(let z=Math.floor(z0/cell);z<=Math.floor(z1/cell);z++){const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(area);}
  }
  return bins;
}
function footprintRelation(area,x,z,l,w,co,si) {
  let inside=false;
  // If no edge crosses the body, containment of its center is sufficient. Holes use even-odd parity.
  for(const ring of area.rings) {
    let dx=ring.at(-2)-x,dz=ring.at(-1)-z;
    let ax=co*dx-si*dz,az=si*dx+co*dz;
    for(let i=0;i<ring.length;i+=2){
      dx=ring[i]-x;dz=ring[i+1]-z;
      const bx=co*dx-si*dz,bz=si*dx+co*dz;
      if((az>0)!==(bz>0) && ax-az*(bx-ax)/(bz-az)>0)inside=!inside;
      if(Math.min(ax,bx)<=l+eps && Math.max(ax,bx)>=-l-eps && Math.min(az,bz)<=w+eps && Math.max(az,bz)>=-w-eps &&
         Math.abs(ax*bz-az*bx)<=l*Math.abs(bz-az)+w*Math.abs(bx-ax)+eps)return 2;
      ax=bx;az=bz;
    }
  }
  return inside ? 1 : 0;
}
export function groundPlacementConflict(ctx,x,z,y=0,l=0,w=0,yaw=0,mask=GROUND_EXCLUSION) {
  const areas=ctx?.REC?.a,q=ctx?.Qd??.5;
  if(!areas?.length || !Number.isFinite(x+z+y+l+w+yaw) || y>=1.5 || y<-.75)return false;
  // Only an actual deck at this object's base level takes priority over water.
  // Nearby/above-ground bridge projections are never blanket exceptions.
  if(y>=.75 && (mask&GROUND_WATER)){
    const at=ctx.groundPlacementDeckAt ?? globalThis.window?.__elevDeckAt;
    const deck=at?.(x,z,0);
    if(deck && Math.abs(y-deck.deckY)<=.12)mask&=~GROUND_WATER;
  }
  let index=cache.get(areas); if(!index || index.q!==q){index={q,bins:build(areas,q)};cache.set(areas,index);}
  const co=Math.cos(yaw),si=Math.sin(yaw),u=Math.abs(l*co)+Math.abs(w*si),v=Math.abs(l*si)+Math.abs(w*co);
  for(let ix=Math.floor((x-u)/cell);ix<=Math.floor((x+u)/cell);ix++)for(let iz=Math.floor((z-v)/cell);iz<=Math.floor((z+v)/cell);iz++){
    const list=index.bins.get(key(ix,iz)); if(!list)continue;
    for(const a of list){if(!(a.mask&mask) || x+u<a.x0 || x-u>a.x1 || z+v<a.z0 || z-v>a.z1)continue;
      if(footprintRelation(a,x,z,l,w,co,si))return true;
    }
  }
  return false;
}
export function gambirGroundConflict(ctx,x,z,y=0,l=0,w=0,yaw=0) {
  return inGambirAdmin(x,z) && groundPlacementConflict(ctx,x,z,y,l,w,yaw,GROUND_WATER|GROUND_PITCH);
}
// Geometry admitted to a mapped lot must fit entirely inside its outer ring and outside its holes.
// This governs synthesized ground stalls only; it never deletes the mapped OSM lot or an authored parking deck.
const lots=new WeakMap();
export function admitsSurfaceLotBody(lot,q,x,z,l,w,yaw){
  const c=lot.placementContext;
  if(c?.kind!=='surface_parking'||c.offGround||c.covered||!lot.r?.[0])return false;
  let area=lots.get(lot);
  if(!area||area.q!==q){area={q,rings:lot.r.map(r=>Float64Array.from(r,v=>q*v))};lots.set(lot,area);}
  return footprintRelation(area,x,z,l,w,Math.cos(yaw),Math.sin(yaw))===1;
}
export function admitsGambirLotBody(lot,q,x,z,l,w,yaw){
  return !inGambirAdmin(x,z) || admitsSurfaceLotBody(lot,q,x,z,l,w,yaw);
}
// Only synthetic atlas canopy samples are dropped. A surveyed tree (src 0) or surveyed row (1) is not an inferred root.
export function syntheticCanopyConflicts(ctx,x,z,y=0){
  return groundPlacementConflict(ctx,x,z,y,.18,.18,0,GROUND_PITCH | (inGambirAdmin(x,z)?GROUND_WATER:0));
}
export function admitGambirTreeData(ctx,data){
  const q=ctx.Qd??.5;
  let out=null;
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]===2 && syntheticCanopyConflicts(ctx,data[i]*q,data[i+1]*q)){out??=data.slice(0,i);continue;}
    if(out)out.push(data[i],data[i+1],data[i+2],data[i+3]);
  }
  return out||data;
}
