import * as THREE from 'three';
import { difference, intersection } from 'polyclip-ts';
import { MAT_ROLE } from '../arch/material-roles.js';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';

// Geographic center/plan radius fitted to the circular 2024 visible eave and
// the curved common-host notch in both atlases. Heights are visual estimates.
export const JICC_PLENARY = Object.freeze({ x:-2210.5, z:3407.3, radius:40.15, eaveY:10.7, topY:20.0 });
const N = 80;
const {x:PX,z:PZ,radius:R,eaveY:E,topY:T}=JICC_PLENARY;
const close=r=>r.length && r[0][0]===r.at(-1)[0] && r[0][1]===r.at(-1)[1] ? r : [...r,r[0]];
const poly=r=>[close(r)];
const ring=(r,n=N)=>Array.from({length:n},(_,i)=>[PX+r*Math.sin(i*2*Math.PI/n),PZ+r*Math.cos(i*2*Math.PI/n)]);
const bare=m=>m.map(p=>p.map(r=>r.slice(0,-1)));
const mask=(x0,z0,x1,z1)=>poly([[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);
const roofGreen=poly([[-2346,3421],[-2183,3421],[-2162,3408],[-2134,3408],[-2118,3426],[-2118,3485],[-2133,3496],[-2346,3496]]);
const roundRim=poly(ring(R-.22));

export function jiccFrontageFrame(ring) {
  if (!ring || ring.length<3) return null;
  // The longest *south* edge of the narrow Hall A source strip is the apron
  // datum, regardless of ring rotation/winding. The strip represents more
  // than the hall interior: it includes the long Main Lobby frontage.
  const cZ=ring.reduce((s,p)=>s+p[1]/ring.length,0);
  let best=null;
  for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length]; if(a[0]>b[0])[a,b]=[b,a];
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),z=(a[1]+b[1])*.5;
    if(z<=cZ || dx<l*.92 || l<120 || best?.length>=l)continue;
    const x=(a[0]+b[0])*.5, angle=Math.atan2(dz,dx);
    best={x,z,angle,length:l, point:(u,v)=>[x+u*dx/l-v*dz/l,z+u*dz/l+v*dx/l]};
  }
  return best;
}
function segDistance(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}
export function jiccRoofPlan(outer,hallA,hallB) {
  const frame=jiccFrontageFrame(hallA),cuts=[roundRim];
  if(hallB?.length>=3)cuts.push(poly(hallB));
  if(hallA?.length>=3)cuts.push(poly(hallA));
  if(frame){
    const u=frame.length/2+.03;
    // Wide southern part of the parent trace represents the canopy apron.
    // Hall A's builder owns this open approach; the parent must not close it
    // with the old concrete wall/green roof. Retain its eastern return.
    cuts.push(poly([frame.point(-u,-.06),frame.point(u,-.06),frame.point(u,67),frame.point(-u,67)]));
  }
  const common=difference(poly(outer),...cuts);
  const nearGreen=intersection(common,roofGreen);
  const low=difference(common,roofGreen);
  return {common:bare(common),low:bare(low),green:bare(nearGreen)};
}
const put=(ctx,mat,g,fid,role,matRole)=>ctx.LMK.put(mat,g,fid,{role,matRole});

// Remove the hidden underside where the raised roof lands on the concourse.
// The old model stacked two boxes' coplanar faces and then crossed them with
// a fictive lantern. We use one roof with a geographically bounded elevation.
export function emitJiccConcourse(ctx, host, children, m) {
  const { fid, ring: finish, baseRing }=host, outer=baseRing || finish;
  const {ext}=ctx;
  const {common,low,green}=jiccRoofPlan(outer,children.hallA,children.hallB);
  const height=8.08, atDrum=(x,z)=>Math.abs(Math.hypot(x-PX,z-PZ)-(R-.22))<.045;
  const sharesHallB=(x,z)=>children.hallB?.some((a,k)=>segDistance([x,z],a,children.hallB[(k+1)%children.hallB.length])<.004);
  // Volume only owns the outer walls and the exposed underside. The cap is
  // partitioned below; remove its triangles before any roof material appears.
  for(const rings of common){
    const g=ext(rings,PLINTH_EMBED_Y,height);
    const p=g.getAttribute('position'), idx=g.getIndex(), n=idx?.count??p.count;
    const keep=[];
    for(let i=0;i<n;i+=3){
      const ids=[i,i+1,i+2].map(k=>idx?idx.getX(k):k);
      if(ids.every(k=>p.getY(k)>height-.01))continue;
      if(ids.some(k=>Math.abs(p.getY(k)-p.getY(ids[0]))>.01) &&
         (ids.every(k=>atDrum(p.getX(k),p.getZ(k))) || ids.every(k=>sharesHallB(p.getX(k),p.getZ(k)))))continue;
      keep.push(...ids);
    }
    g.setIndex(keep);g.clearGroups();
    put(ctx,m.stone,g,fid,'wall',MAT_ROLE.CONCRETE);
  }
  // Adjacent tops are disjoint in XZ. The wall runs of each raised roof
  // envelope define the real height change, with no freestanding roof boxes.
  for(const rings of low)put(ctx,m.roof,ext(rings,height-.005,height+.16),fid,'roof',MAT_ROLE.CERAMIC_TILE);
  for(const rings of green)put(ctx,m.green,ext(rings,height+.004,11.4),fid,'roof',MAT_ROLE.PAINTED_STEEL);

  // Light metal panel seams distinguish the broad green wings without
  // substituting dark generic tubes; each strip is clipped to the same roof
  // mask (not a rectangular overlay over the dome or Hall B).
  const field=green.map(rings=>rings.map(close));
  for(const xx of [-2328,-2310,-2292,-2274,-2256,-2238,-2220,-2202,-2184,-2166,-2148,-2130]){
    for(const rings of bare(intersection(field,mask(xx-.055,3410,xx+.055,3495.8))))
      put(ctx,m.rail,ext(rings,11.401,11.47),fid,'roof_seam',MAT_ROLE.BRUSHED_METAL);
  }
  emitJiccPlenary(ctx,fid,m);
}

export function emitJiccPlenary(ctx,fid,m) {
  const { ext }=ctx;
  const wash=ring(R-.22);
  // Roof silhouette is broad and shallow, with a thin dark edge. Its eave
  // projects .22 m over the enclosed drum; there is no lantern or white rib box.
  put(ctx,m.stone,ext([wash],PLINTH_EMBED_Y,2.25),fid,'drum_plinth',MAT_ROLE.CONCRETE);
  put(ctx,m.glass,ext([ring(R-.76)],2.25,9.88),fid,'drum_glazing',MAT_ROLE.ARCH_GLASS);
  put(ctx,m.rail,ext([ring(R-.16)],9.86,E-.12),fid,'eave_fascia',MAT_ROLE.BRUSHED_METAL);
  const profile=[new THREE.Vector2(R,E-.12),new THREE.Vector2(R,E)];
  for(let i=1;i<=20;i++){
    const t=i/20, a=t*Math.PI*.5;
    profile.push(new THREE.Vector2(Math.max(.012,R*Math.cos(a)),E+(T-E)*Math.sin(a)));
  }
  const g=new THREE.LatheGeometry(profile,N).translate(PX,0,PZ);
  put(ctx,m.teal,g,fid,'plenary_dome',MAT_ROLE.PAINTED_STEEL);
  const cap=new THREE.CylinderGeometry(.42,.47,.25,12).translate(PX,T+.06,PZ);
  put(ctx,m.rail,cap,fid,'ridge_cap',MAT_ROLE.BRUSHED_METAL);
}

// Portion of the private drop-off in front of the real canopy. No public
// routing edits. Stripe ends derive from the mapped south drop-off loop.
export function jiccArrivalPlan(hall,roads,decode) {
  const fr=jiccFrontageFrame(hall);
  if(!fr)return null;
  const west=-fr.length*.5+2, east=fr.length*.5-2, signU=fr.length*.125;
  const carriageways=(roads||[]).filter(r=>['w1135338351','w459946912','w459946746','w459946747'].includes(r.id) && r.p);
  const paths=carriageways.map(r=>({p:decode(r.p),r:(r.w||3.5)*.5}));
  const clear=(point,pad)=>!paths.some(({p,r})=>p.some((b,i)=>i>0&&segDistance(point,p[i-1],b)<r+pad));
  const candidateSupports=[west+4,west+44,west+84,signU-15,signU-10.5,signU+10.5,signU+15,east-18,east-4];
  const supportUs=candidateSupports.filter((u,i)=>candidateSupports.slice(0,i).every(v=>Math.abs(v-u)>2) && clear(fr.point(u,3.6),.98));
  const loop=carriageways.find(r=>r.id==='w1135338351');
  let crossing=[];
  if(loop){
    const line=decode(loop.p),n=fr.point(signU,0),far=fr.point(signU,1);
    const nx=far[0]-n[0],nz=far[1]-n[1];
    const hits=[];
    for(let j=1;j<line.length;j++) {
      const [ax,az]=line[j-1],[bx,bz]=line[j], dx=bx-ax,dz=bz-az, det=nz*dx-nx*dz;
      if(Math.abs(det)<.001)continue;
      const vx=ax-n[0],vz=az-n[1],t=(vz*dx-vx*dz)/det,s=(nx*vz-nz*vx)/det;
      if(s>=0&&s<=1&&t>=4&&t<=17)hits.push(t);
    }
    if(hits.length){
      const mid=Math.min(...hits),w=loop.w||3.5;
      for(let v=mid-w*.43;v<=mid+w*.43;v+=.48)crossing.push(v);
    }
  }
  return { fr,west,east,signU,supportUs,crossing };
}

// Earcut may bridge collinear diamond vertices with a zero-area triangle.
// This intentionally retains grid alignment while removing those triangles.
function cleanPaving(g) {
  const p=g.getAttribute('position'), idx=g.getIndex(), n=idx?.count??p.count, keep=[];
  for(let i=0;i<n;i+=3){
    const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
    const dx=p.getX(b)-p.getX(a),dy=p.getY(b)-p.getY(a),dz=p.getZ(b)-p.getZ(a);
    const ex=p.getX(c)-p.getX(a),ey=p.getY(c)-p.getY(a),ez=p.getZ(c)-p.getZ(a);
    if(Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex)>.00035)keep.push(a,b,c);
  }
  g.setIndex(keep); g.clearGroups();
  return g;
}

export function emitJiccFrontage(ctx, host, m) {
  const { fid, baseRing, ring }=host;
  const { LK:{frame}, box,cyl,ext,REC,pts2 }=ctx;
  const footprint=baseRing || ring;
  const p=jiccArrivalPlan(footprint,REC?.r,pts2);
  if(!p){
    // Future revised source shape: keep the named enclosure without projecting
    // unsupported geometry into the network.
    if(footprint.length>=3)put(ctx,m.stone,ext([footprint],PLINTH_EMBED_Y,8.02),fid,'lobby_enclosure',MAT_ROLE.CONCRETE);
    return;
  }
  const {fr,west,east,signU,supportUs,crossing}=p;
  const f=frame(fr.x,fr.z,fr.angle), width=east-west;
  const block=(mat,role,u,v,y,w,h,d,matRole=MAT_ROLE.CONCRETE)=>put(ctx,mat,box(f,u,v,y,w,h,d),fid,role,matRole);

  // The mapped strip's back half supplies a continuous low lobby spine, with
  // the real door line set into the stone returns rather than buried in them.
  const rear=poly([fr.point(west-2,-45),fr.point(east+2,-45),fr.point(east+2,-7.1),fr.point(west-2,-7.1)]);
  for(const r of bare(intersection(poly(footprint),rear)))
    put(ctx,m.stone,ext(r,PLINTH_EMBED_Y,8.02),fid,'rear_lobby',MAT_ROLE.CONCRETE);
  const apron=poly([fr.point(west,-7.45),fr.point(east,-7.45),fr.point(east,6.55),fr.point(west,6.55)]);
  // The sheltered main porch has the photographed light/dark diamond pattern.
  // Split the stone deck, so grout boundaries are side-by-side at one datum.
  const diamonds=[];
  for(const u of [-8,-4,0,4,8])for(const v of [-4.15,-.63,2.89]){
    const U=signU+u+(v===-.63?2:0), r=1.49;
    diamonds.push(poly([fr.point(U-r,v),fr.point(U,v-r),fr.point(U+r,v),fr.point(U,v+r)]));
  }
  for(const rings of bare(difference(apron,...diamonds)))
    put(ctx,m.paving,cleanPaving(ext(rings,PLINTH_EMBED_Y,.241)),fid,'entrance_apron',MAT_ROLE.CERAMIC_TILE);
  for(const d of diamonds)
    put(ctx,m.darkStone,ext([d[0].slice(0,-1)],PLINTH_EMBED_Y,.241),fid,'apron_inlay',MAT_ROLE.CERAMIC_TILE);

  block(m.glass,'public_glazing',0,-6.64,.24,width,5.04,.52,MAT_ROLE.ARCH_GLASS);
  block(m.trim,'bronze_transom',0,-6.29,3.01,width,.17,.15,MAT_ROLE.BRUSHED_METAL);
  for(let u=west+.22;u<east;u+=2.44)
    block(m.rail,'glazing_mullion',u,-6.32,.24,.082,5.08,.13,MAT_ROLE.BRUSHED_METAL);
  for(const c of [signU-4.35,signU+4.35])for(const du of [-3.1,-1.55,0,1.55,3.1])
    block(m.rail,'door_jamb',c+du,-6.20,.24,.056,2.74,.13,MAT_ROLE.BRUSHED_METAL);

  // Lighter axial lattice/beam weather cover and the deeper sign fascia.
  // Directly visible in the 2024 street-level photos; no roof-top shop or
  // event advertisements. The openings remain visibly open at the edges.
  block(m.stone,'rear_canopy',0,-4.49,5.33,width,1.14,5.18);
  block(m.stone,'canopy_beam',0,.43,7.37,width,.62,.65);
  block(m.stone,'front_canopy_fascia',0,5.37,7.33,width,.65,.55);
  for(let u=west+.26;u<east;u+=1.35)
    block(m.rail,'canopy_slat',u,2.90,7.60,.095,.12,4.49,MAT_ROLE.BRUSHED_METAL);
  block(m.stone,'lobby_fascia',signU,-1.51,5.32,25.2,.99,.65);
  for(const u of supportUs){
    const [x,z]=f.P(u,3.6);
    put(ctx,m.stone,cyl(x,z,PLINTH_EMBED_Y,7.54,.55,.51,12),fid,'column',MAT_ROLE.CONCRETE);
    put(ctx,m.rail,cyl(x,z,.23,.31,.59,.59,12),fid,'column_base',MAT_ROLE.BRUSHED_METAL);
    put(ctx,m.rail,cyl(x,z,6.35,.28,.59,.59,12),fid,'column_collar',MAT_ROLE.BRUSHED_METAL);
    block(m.stone,'canopy_tie',u,-.32,7.38,.82,.56,11.28);
    block(m.stone,'canopy_bearing',u,-5.68,5.28,.99,2.12,1.21);
  }
  const [sx,sz]=f.P(signU,-1.178);
  put3DText(ctx.LMK,m.ink,'JAKARTA CONVENTION CENTER',sx,5.61,sz,f.v[0],f.v[1],.63,.067,fid,.115,.019);
  for(const v of crossing)block(m.white,'dropoff_paint',signU,v,.345,3.05,.016,.22,MAT_ROLE.PAINTED_STEEL);
}
