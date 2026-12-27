// A crossing's anchor belongs to the road graph: do not increment a copy in the pedestrian navfield.
import { gambirTransfers } from '../../world/streetscape/gambir-station-cuts.js';
import { GAMBIR_PJ_ID, gambirPejambonLanding } from '../../world/streetscape/gambir-public-plan.js';

const movements = new WeakMap();
export function simulationCrosswalks(ctx) {
  const src = ctx.WORLD_ANCHORS?.crosswalks || [], roads = ctx.ROADS;
  if (!roads?.length) return src;
  const last = movements.get(roads);
  if (last && last.src === src && last.n === src.length) return last.list;
  const list = src.slice();
  const add = (p0, p1, mid, rd, w, kind, uncontrolled) => {
    // The fitted Pejambon pelican can already exist in the mapped anchor set.
    if (list.some(c => c.mid && Math.hypot(c.mid[0]-mid[0], c.mid[1]-mid[1]) < 1 &&
        c.p0 && c.p1 && [[c.p0,c.p1],[c.p1,c.p0]].some(([a,b]) => Math.hypot(a[0]-p0[0], a[1]-p0[1])<1 && Math.hypot(b[0]-p1[0],b[1]-p1[1])<1))) return;
    list.push({kind,p0,p1,mid,w,y:0.25,activePeds:0,uncontrolled,
      ...(uncontrolled ? {trafficHits:[{id:rd.r.id,point:mid}]} : {})});
  };
  for (const rd of roads) {
    if (!rd?.r || !rd.pl || rd.r.y || rd.r.underpass) continue;
    if (rd.r.c === 'service' && rd.r.w <= 4) for (const xf of gambirTransfers(rd)) {
      const [x,z,tx,tz]=rd.pl.at(xf.at), sign=Math.sign((xf.end[1]-z)*tx-(xf.end[0]-x)*tz)||1;
      const across=(rd.r.w*0.5+1.4)*sign;
      add([x-tz*across,z+tx*across],xf.end,[x,z],rd,3.4,'gambir_transfer',true);
    }
    if (rd.r.id === GAMBIR_PJ_ID && (ctx.gambirPejambon || ctx.roadIntel)) {
      const pj=ctx.gambirPejambon || gambirPejambonLanding(rd,ctx.roadIntel);
      if (pj) add(pj.start,pj.end,[(pj.start[0]+pj.end[0])/2,(pj.start[1]+pj.end[1])/2],rd,3.8,'gambir_pejambon',false);
    }
  }
  movements.set(roads,{src,n:src.length,list});
  return list;
}

// Only previous *occupied* anchors are touched at frame rollover.
// Co-resident contributions from other systems are not erased.
export function createCrosswalkOccupancy(nav) {
  const seen = new Map();
  return {
    begin() {
      for (const [a,n] of seen) a.activePeds=Math.max(0,(a.activePeds||0)-n);
      seen.clear();
    },
    occupy(x,z,y) {
      const a=nav.crosswalkAtFoot?.(x,z,y)?.raw;
      if (!a) return;
      seen.set(a,(seen.get(a)||0)+1);
      a.activePeds=(a.activePeds||0)+1;
    },
  };
}

// Nearest legal hold station; admit vehicles already committed past the stripe,
// but never rewind a vehicle whose bumper has just reached its hold station.
function heldLimit(list,offset,exit,s,front,out) {
  if (!list) return;
  for (let i=0;i<list.length;i++) {
    const b=list[i];
    if (!(b.xw?.activePeds>0) || (exit && b.s>=9)) continue;
    const center=offset+b.s, half=Math.max(1.2,Math.min(2.6,(b.xw.w||3.2)*0.5));
    if (s+front>center-half+0.35) continue;
    const stop=Math.max(s,center-half-0.9-front);
    if (stop<out.stop) {out.stop=stop;out.exit=exit;}
  }
}
export function occupiedCrossingLimit(edge,next,s,front,out) {
  out.stop=Infinity; out.exit=false;
  heldLimit(edge.xws,0,false,s,front,out);
  if (next?.xws && edge.pl.L-s<26) heldLimit(next.xws,edge.pl.L,true,s,front,out);
  return out;
}

export const projectCrossingOnRoad = (pl, x, z) => {
      let bestD = 1e9, bestS = 0;
      const pts = pl.p;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
        const d = Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z);
        if (d < bestD) { bestD = d; bestS = pl.c[i] + u * Math.sqrt(l2); }
      }
      return [bestD, bestS];
    };

// Metadata may cover only imported patches. Preserve other surveyed point coordinates,
// without inventing IDs, pedestrian heads, directions or traffic controllers for them.
export function mappedSignalNodes(dx,q) {
  const nodes=[], located=new Set();
  for(const m of dx.sigMeta?.d||[]){
    if(!Number.isFinite(m.qx)||!Number.isFinite(m.qz)) continue;
    const key=m.qx+','+m.qz;
    if(located.has(key)) continue;
    located.add(key);
    nodes.push({id:m.id,x:m.qx*q,z:m.qz*q,dir:m.dir||null,crossing:!!m.cross});
  }
  const raw=dx.sig?.d||[];
  for(let i=0;i+1<raw.length;i+=2){
    const x=raw[i],z=raw[i+1],key=x+','+z;
    if(!Number.isFinite(x)||!Number.isFinite(z)||located.has(key)) continue;
    located.add(key);
    nodes.push({id:'osm_sig_'+(i>>1),x:x*q,z:z*q,dir:null,crossing:false});
  }
  return nodes;
}
