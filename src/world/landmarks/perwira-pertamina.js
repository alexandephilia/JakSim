import * as THREE from 'three';
import { difference, intersection } from 'polyclip-ts';
import { pointInRing } from '../arch/tectonic-kernel.js';
import contours from './perwira-brand-contours.json' with {type:'json'};

export const HOST = 'w314516557', MAIN = 'w659012887', SOUTH = 'w1551879323';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const open=r=>dist(r[0],r.at(-1))<0.001?r.slice(0,-1):r;
export const roofOfPodium=(host,main,south)=>difference([host],...[main,south].filter(Boolean).map(r=>[r])).map(poly=>poly.map(open));
const center=r=>r.reduce((c,p)=>[c[0]+p[0]/r.length,c[1]+p[1]/r.length],[0,0]);
// The west tower's south edge is split at a cartographic vertex (both atlases).
// Do not insert an extra corner mullion or put the logo on that false short face.
export function towerFrame(ring){
  const r=ring.filter((p,i)=>{const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];return Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/dist(a,b)>.22;});
  const winding=Math.sign(r.reduce((a,p,i)=>a+p[0]*r[(i+1)%r.length][1]-p[1]*r[(i+1)%r.length][0],0));
  const c=center(r), sides=r.map((a,i)=>{
    const b=r[(i+1)%r.length],l=dist(a,b),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],t=[(b[0]-a[0])/l,(b[1]-a[1])/l];
    const n=[t[1]*winding,-t[0]*winding];
    return {m,n,l,a:Math.atan2(-n[0],n[1])}; // right / up / outward visible from the street
  });
  const west=sides.reduce((a,b)=>a.n[0]<b.n[0]?a:b), north=sides.reduce((a,b)=>a.n[1]<b.n[1]?a:b);
  return {r,c,sides,west,north};
}

// Official source silhouette, separate P counters and holes in R/A. On the
// Merdeka Timur elevation the emblem sits ABOVE the word, not alongside it.
export function perwiraLogoMeshes(x,z,y,n,stack=true,wordW=13.6){
  const out=[],fullScale=wordW/613,symScale=stack?wordW*.44/294:fullScale;
  for(const part of contours){
    const ink=part.tone==='ink', s=ink?fullScale:symScale,mid=ink?653.5:147;
    const v=ink?0:stack?1.35+77*fullScale:0;
    const h=stack?0:(ink?+.5*294*symScale+0.5:-.5*wordW-0.5);
    const paths=part.loops.map(loop=>loop.map(([u,w])=>new THREE.Vector2(h+(u-mid)*s,v+((ink?171:224)-w)*s)));
    const sh=new THREE.Shape(paths[0]);for(const p of paths.slice(1))sh.holes.push(new THREE.Path(p));
    const geo=new THREE.ExtrudeGeometry(sh,{depth:stack?.19:.12,bevelEnabled:false,curveSegments:1});
    geo.rotateY(Math.atan2(n[0],n[1])).translate(x,y,z);
    out.push([part.tone,geo]);
  }return out;
}
export function buildPertaminaHeadOffice(ctx,mat,hostRec){
  const {LMK,LK,REC,BID,LMSKIP,ext,box,cyl,pts2,orient}=ctx;
  const h=hostRec || REC.b.find(r=>r.id===HOST),a=REC.p.find(r=>r.id===MAIN),b=REC.p.find(r=>r.id===SOUTH);
  if(!h || !a || !b) return;
  const fid=BID.get(HOST);if(fid==null || fid<0)return;
  LMSKIP.add(MAIN);LMSKIP.add(SOUTH);
  const ring=r=>orient(r.r.map(pts2))[0], main=ring(a),south=ring(b),base=ring(h);
  const put=(m,g)=>LMK.put(mat[m],g,fid),slab=(m,r,y,t)=>put(m,ext([r],y,t)),B=14;
  const fr=(side)=>LK.frame(...side.m,side.a);
  const F=towerFrame(main), H=a.h;
  // One mapped compound podium; higher parts start at its top. The roof is
  // *subtracted* beneath both upper bodies rather than stacked with a second lid.
  slab('stone',base,-.12,.66);slab('glass',LK.safeInset(base,.72),.66,B-.52);
  for(let i=1;i<=3;i++){const y=.66+(B-1.65)*i/3;slab('wall',base,y-.82,y);}
  for(const s of towerFrame(base).sides){
    const f=fr(s),count=Math.max(1,Math.round(s.l/4.1));if(s.l<3)continue;
    for(let i=0;i<count;i++)put('wall',box(f,-s.l/2+(i+.5)*s.l/count,-.43,.66,.46,B-1.18,.98));
  }
  const podiumRoof=roofOfPodium(base,main,south);
  for(const poly of podiumRoof)put('deck',ext(poly,B-.6,B));
  // A darker recessed glass plane between full-height, off-white fins. Previously
  // the slit faces landed flush with the single unbroken white extrusion.
  slab('glass',LK.safeInset(F.r,.66),B,H-8.8);
  for(const s of F.sides){
    const f=fr(s), num=Math.max(2,Math.round(s.l/2.15)), pitch=s.l/num;
    for(let i=0;i<num;i++){
      const u=-s.l/2+(i+.5)*pitch;
      put('wall',box(f,u,-.30,B,pitch*.51,H-8.8-B,.96));
    }
    // Horizontal transoms in the recessed glazing; no texture on top of an opaque slab.
    for(let y=B+3.3;y<H-9.4;y+=3.22)put('mullion',box(f,0,-.64,y,s.l-1.7,.14,.18));
  }
  slab('wall',F.r,H-8.8,H-.35);
  put('wall',LK.hollowParapet(F.r,H-.37,H+.66,.02,.58));
  slab('roof',LK.safeInset(F.r,.54),H-.34,H+.02);
  const {west,north}=F, e=fr(west), faceY=H-8.15;
  put('red',box(e,0,.045,H-8.78,west.l-.12,.24,.12));
  const [lx,lz]=e.P(0,.055);
  for(const [tone,g] of perwiraLogoMeshes(lx,lz,faceY,west.n,true,Math.min(14.0,west.l*.5)))put(tone,g);
  // Aerial: light longitudinal plant enclosure, dark screen at one end and
  // isolated circular unit at the outer flank. Do not repeat plant over the whole roof.
  const longFrame=LK.frame(...F.c,north.a), L=north.l,W=west.l;
  put('wall',box(longFrame,-.015*L,.02*W,H+.025,L*.54,1.56,W*.39));
  put('wall',box(longFrame,-.015*L,.02*W,H+1.585,L*.55,.16,W*.405));
  put('roof',box(longFrame,.18*L,.015*W,H+1.745,L*.14,1.4,W*.40));
  const plant=(f,u,v,y,r)=>{const [x,z]=f.P(u,v);put('mullion',cyl(x,z,y,.76,r,r*.94,18));put('ink',cyl(x,z,y+.76,.12,r*.76,r*.76,18));};
  plant(longFrame,-.37*L,.18*W,H+.03,2.05);
  // Flat black west roof with small circular caps; pale linear ridges on
  // the opposite return. Check each complete footprint against the exposed
  // podium, including the main tower cutout, before claiming its surface.
  const onPodium=(u,v,du,dv)=>[[-du,-dv],[du,-dv],[du,dv],[-du,dv]].map(([i,j])=>longFrame.P(u+i,v+j)).every(p=>podiumRoof.some(([rim,...voids])=>pointInRing(...p,rim)&&!voids.some(r=>pointInRing(...p,r))));
  for(const [u,v] of [[45,-6],[60,-6],[60,5],[70,1]])if(onPodium(u,v,1,1)){const [x,z]=longFrame.P(u,v);put('wall',cyl(x,z,B+.01,.74,.7,.55,10));}
  for(const [u,v,l,w] of [[-49,-4,19,4.8],[-47,5,18,4.5]])if(onPodium(u,v,l/2,w/2)){
    put('wall',box(longFrame,u,v,B+.01,l,1.22,w));put('roof',box(longFrame,u,v,B+1.23,l-.6,.12,w-.6));
  }
  const S=towerFrame(south),T=b.h;
  slab('glass',LK.safeInset(south,.47),B,T-.7);
  const levels=4;
  for(let i=0;i<levels;i++){const y=B+(T-B-.65)*i/levels;slab('wall',south,y,y+.74);}
  for(const s of S.sides){const f=fr(s),n=Math.max(2,Math.round(s.l/3.35));for(let i=0;i<n;i++)put('mullion',box(f,-s.l/2+(i+.5)*s.l/n,-.31,B,.19,T-.72-B,.42));}
  put('wall',LK.hollowParapet(south,T-.7,T+.65,.015,.56));
  slab('roof',LK.safeInset(south,.52),T-.72,T+.015);
  const sf=LK.frame(...S.c,S.north.a);
  put('wall',box(sf,-4,-2,T+.015,7.1,.54,7.8));
  plant(sf,-4,-2,T+.555,2.15);
  for(const v of [-3.25,1.0,5.25]){put('mullion',box(sf,4.25,v,T+.015,7.4,1.15,3.45));for(let k=-2;k<=2;k++)put('ink',box(sf,4.25+k*1.24,v,T+1.165,.48,.10,2.8));}
  if(ctx.FT?.[fid])ctx.FT[fid].top=H+3.145;
}

// Low historic wing fronting Jalan Perwira. Not the polygonal office part
// beside the main slab. Source: ANTARA photograph 6 March 2024; muted dark
// inner courts / terracotta street-side slope from World Imagery.
export function buildPerwiraHeritage(ctx,{ring,fid},m){
  const {LK,box,ext}=ctx, put=(k,g)=>ctx.LMK.put(m[k],g,fid),F=towerFrame(ring);
  const street=F.sides.reduce((a,b)=>a.l>b.l?a:b),f=LK.frame(...street.m,street.a);
  const H=10.55;
  put('stone',ext([ring],-.12,.62));put('glass',ext([LK.safeInset(ring,.66)],.62,H-.2));
  for(const [y,t] of [[.62,1.3],[4.6,1.35],[9.52,1.03]])put('wall',ext([ring],y,y+t));
  for(const s of F.sides){
    const n=Math.max(1,Math.round(s.l/3.35)),g=LK.frame(...s.m,s.a);
    for(let i=0;i<n;i++)put('wall',box(g,-s.l/2+(i+.5)*s.l/n,-.34,1.92,Math.min(.84,s.l*.29),7.6,.82));
    if(s===street)for(const y of [4.46,9.36])put('trim',box(g,0,.12,y,s.l,.16,.46));
  }
  const mask=[f.P(-street.l,-8.6),f.P(street.l,-8.6),f.P(street.l,1.35),f.P(-street.l,1.35)];
  for(const rings of difference([ring],[mask]))put('deck',ext(rings.map(open),H-.23,H+.03));
  for(const rings of intersection([ring],[mask]))put('tile',LK.polyLimasan(open(rings[0]),H-.06,1.85,.09,3.2,2));
  // Place only the corner tower seen on the street photograph, rooted in the
  // outermost street end. Local dimensions are proportioned, not a survey.
  const sign=Math.cos(f.a)>0?-1:1,u=sign*(street.l/2-6.5),v=-5.6;
  put('wall',box(f,u,v,H-.12,6.3,4.65,5.9));
  put('trim',box(f,u,v,H+4.53,6.75,.28,6.35));
  const turret=[[u-3.46,v-3.31],[u+3.46,v-3.31],[u+3.46,v+3.31],[u-3.46,v+3.31]].map(([x,z])=>f.P(x,z));
  put('tile',LK.polyLimasan(turret,H+4.81,2.1,0,2.34,2));
  const [lx,lz]=f.P(u,v+2.97);
  // The street frame's +v points outwards on either atlas winding.
  for(const [k,g] of perwiraLogoMeshes(lx,lz,H+.54,street.n,true,3.1))put(k,g);
}
