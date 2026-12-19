import { diff as difference, intersection } from 'martinez-polygon-clipping';
import { PINTU6, GATE6_APRON, gate6Point } from './gbk-pintu6-plan.js';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';

const band=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>gate6Point(...p));
const closed=r=>[...r,r[0]];
// Only ways that meet this forecourt. OSM centerlines and rights of way are unchanged.
const frontageWalks=new Set(['w403721014','w1487319435','w1487319434','w1263553284','w1263553285','w458033708','w1263553273','w453239933']);
export function gate6Paving(roads, decode) {
  let surface=[[closed(GATE6_APRON)]];
  for (const road of roads) {
    if(!frontageWalks.has(road.id) || !road.p) continue;
    const p=decode(road.p);
    const h=road.id==='w403721014'?5.15:((road.w||2)*.5+.10);
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],[X,Z]=p[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
      if(len<.01 || Math.max(x,X)<PINTU6.x-40 || Math.min(x,X)>PINTU6.x+40 || Math.max(z,Z)<PINTU6.z-42 || Math.min(z,Z)>PINTU6.z+42)continue;
      const ux=dx/len,uz=dz/len, nx=-uz*h,nz=ux*h;
      // Overlap the cutouts at interior bends, but stop at the actual end.
      // Extending the 5 m promenade shoulders beyond the stair node would
      // leave a rectangular grass hole where the entrance landing begins.
      const capA=i>1?h:0, capB=i<p.length-1?h:0;
      const mask=closed([[x-ux*capA+nx,z-uz*capA+nz],[X+ux*capB+nx,Z+uz*capB+nz],[X+ux*capB-nx,Z+uz*capB-nz],[x-ux*capA-nx,z-uz*capA-nz]]);
      surface=difference(surface,[[mask]]);
      if(!surface?.length)return [];
    }
  }
  // Two independent foundations, not a podium across the public approach.
  for(const s of [-PINTU6.halfSpan,PINTU6.halfSpan])
    surface=difference(surface,[[closed(band(-2.28,2.28,s-2.36,s+2.36))]]);
  const cells=[];
  const part=(kind,ring)=>{
    const out=intersection(surface,[[closed(ring)]]);
    for(const polygon of out||[]) {
      const rings=polygon.map(r=>r.slice(0,-1));
      if(rings[0]?.length>=3)cells.push({kind,rings});
    }
  };
  part('landing',band(-10,7.4,-35,35));
  // Pale stone courses alternate with dark pavement, side by side, not layered decals.
  for(let v=-30;v<30;v+=3.05) {
    part('fan',band(7.4,28,v,v+2.80));
    part('course',band(7.4,28,v+2.80,v+3.05));
  }
  return cells;
}

export function addGbkPintu6({roads,decode,box,frame,ext,orient,emit,stone,pale,granite,steel,landing,fan,course}) {
  const f=frame(PINTU6.x,PINTU6.z,PINTU6.yaw);
  for(const cell of gate6Paving(roads,decode))
    emit(({landing,fan,course})[cell.kind],ext(orient(cell.rings),.06,.237));
  const block=(mat,u,v,y,w,h,d)=>emit(mat,box(f,u,v,y,w,h,d));
  for(const s of [-PINTU6.halfSpan,PINTU6.halfSpan]) {
    block(stone,0,s,PLINTH_EMBED_Y,4.56,.42-PLINTH_EMBED_Y,4.72);
    block(stone,0,s,.42,4.32,1.03,4.48);
    block(granite,0,s,1.45,4.44,.16,4.57);
    // Slender recessed bays between masonry ribs, on both public elevations.
    block(stone,0,s,1.61,3.78,2.53,3.90);
    for(const face of [-1,1]) for(const dv of [-1.64,-.54,.54,1.64])
      block(granite,face*1.92,s+dv,1.61,.36,2.53,.33);
    block(granite,0,s,4.14,4.12,.25,4.30);
    block(stone,0,s,4.39,2.99,2.86,3.18);
    for(const face of [-1,1]) for(const dv of [-1.44,-.48,.48,1.44])
      block(pale,face*1.64,s+dv,4.39,.43,2.86,.42);
    for(const side of [-1,1]) for(const du of [-1.05,0,1.05])
      block(pale,du,s+side*1.78,4.39,.36,2.86,.42);
    block(pale,0,s,7.25,3.95,.30,4.10);
    // Open pyramidal lantern, not a solid pyramid. Four thin iron stays support
    // the progressively smaller slate courses; the space between them remains open.
    for(const du of [-.30,.30]) for(const dv of [-.30,.30])
      block(steel,du,s+dv,7.55,.12,2.32,.12);
    for(let j=0;j<7;j++) {
      const d=1.79-.181*j,y=7.64+j*.333,t=.13;
      const outer=band(-d,d,s-d,s+d),inner=band(-d+t,d-t,s-d+t,s+d-t);
      emit(granite,ext(orient([outer,inner]),y,y+.113));
    }
  }
}
