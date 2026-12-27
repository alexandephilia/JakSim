// Public sources, uncertainty and dates in docs/research/wisma-slipi-block.md.
import { computeWallAlignedOBB, safeRoofBox } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';

// S. Parman is east of all five hosts. Positive u is east, positive v south;
// order/sign of the original OSM polygon cannot flip the street elevation.
export function slipiAxes(ctx,ring){
  const o=computeWallAlignedOBB(ring);
  let a=o.a;
  if(Math.abs(Math.sin(a))>Math.SQRT1_2)a-=Math.PI/2;
  if(Math.cos(a)<0)a+=Math.PI;
  const f=ctx.LK.frame(o.boxCx,o.boxCz,a);
  const uv=ring.map(([x,z])=>[(x-f.cx)*f.u[0]+(z-f.cz)*f.u[1],(x-f.cx)*f.v[0]+(z-f.cz)*f.v[1]]);
  return {f,W:Math.max(...uv.map(p=>p[0])),D:Math.max(...uv.map(p=>p[1]))};
}
function kit(ctx,host){
  const {f,W,D}=slipiAxes(ctx,host.ring),{box,ext}=ctx.LK;
  const put=(m,g,role)=>ctx.LMK.put(m,g,host.fid,{role,owner:'slipi-sparman'});
  const b=(m,u,v,y,w,d,h,role)=>put(m,box(f,u,v,y,w,h,d),role);
  const poly=(m,pts,y,top,role)=>put(m,ext([pts.map(([u,v])=>f.P(u,v))],y,top),role);
  return {f,W,D,put,b,poly};
}
export function buildWismaSlipi(ctx,host,m){
  const {f,W,D,b,poly,put}=kit(ctx,host),{ring,fid}=host;
  const H=host.r.h, podium=4.3, pitch=(H-2.55-podium)/14;
  // The operator photographs show bowed ribbon windows, a near-continuous
  // silver eave, and stepped end glazing; no gold full-height grid on the front.
  const outline=(inset=0)=>{
    const w=W-1.05-inset,d=D-2.65-inset;
    return [[-w,-d+2],[-w+1.5,-d],[w-4.1,-d],[w-1.7,-d+3.8],
      [w-.75,-d*.65],[w,-d*.34],[w,d*.34],[w-.75,d*.65],
      [w-1.7,d-3.8],[w-4.1,d],[-w+1.5,d],[-w,d-2]];
  };
  poly(m.stone,outline(1.5),-.15,.64,'plinth');
  poly(m.glass,outline(1.9),.64,podium,'lobby');
  for(let i=0;i<14;i++){
    const y=podium+i*pitch,band=pitch*(i===13?.38:.29);
    poly(m.silver,outline(),y,y+band,'ribbon');
    poly(m.glass,outline(.48),y+band,y+pitch,'office-glass');
    // Solid end shear walls with narrowing white steps either side of the dark V.
    for(const dir of [-1,1]){
      const width=Math.max(1.2,(W-3.4)*(1-Math.min(i,10)/12));
      for(const side of [-1,1]){
        const x=side*(W-4.6-width/2);
        b(m.pearl,x,dir*(D-2.24),y,width,1.05,pitch,'end-cheek');
      }
    }
  }
  const a=H-2.55;
  poly(m.glass,outline(.55),a,H-.85,'clerestory');
  // A high wrap-around eyebrow instead of the old square parapet.
  poly(m.pearl,outline(-.67),H-.85,H+.04,'eave');
  const roof=outline(.34).map(([u,v])=>f.P(u,v));
  put(m.silver,ctx.LK.hollowParapet(roof,H+.04,H+.67,.16,.42),'rim');
  if(safeRoofBox(ring,{margin:1.8,maxW:19,maxD:17,minW:12,minD:12})){
    b(m.sage,0,0,H+.041,Math.min(19,2*W-5),18,.06,'marked-roof');
    // Esri: E-W bars at both ends of a N-S stem, no ring or raised pad.
    for(const v of [-3.7,3.7])b(m.pearl,0,v,H+.101,8.4,1.25,.028,'H');
    b(m.pearl,0,0,H+.101,1.45,6.15,.028,'H');
    for(const end of [-1,1]){
      const v=end*(D*.62);
      b(m.stone,0,v,H+.04,13.0,9.1,.45,'plant-plinth');
      for(const u of [-3.1,1.5]){
        b(m.silver,u,v,H+.49,2.4,6.25,1.55,'plant-bank');
        b(m.dark,u,v,H+2.04,1.8,5.7,.10,'grille');
      }
    }
  }
  // The front arrival is a single driveway canopy. The white columns stand
  // outside the moving lane with a completely open bay beneath the roof.
  const front=W-1.0,outer=front+11.8;
  b(m.pearl,(front+outer)/2,0,4.55,outer-front,17.4,.45,'canopy');
  for(const v of [-6.8,6.8]){
    const [x,z]=f.P(outer-.48,v);
    if(!ctx.roadNear?.(x,z,-1,.8))put(m.pearl,ctx.LK.cyl(x,z,-.15,4.70,.36,.36,10),'porch-pier');
  }
  for(const v of [-5,0,5])b(m.dark,front-1.0,v,.48,.35,2.6,3.5,'entry');
  const [sx,sz]=f.P(W-1.05-.55+.03,D*.19);
  put3DText(ctx.LMK,m.pearl,'Wisma Slipi',sx,H-2.34,sz,f.u[0],f.u[1],.92,.18,fid,.06,.035);
}
export function buildWismaGarage(ctx,host,m){
  const {f,W,D,b,put}=kit(ctx,host),{ring}=host;
  const slab=ctx.LK.safeInset(ring,.42)||ring,H=host.r?.h||18;
  const spacing=H/6;
  for(let i=0;i<=6;i++){
    const y=i*spacing;
    put(i===6?m.sage:m.stone,ctx.LK.ext([slab],i?y-.23:-.15,i?y:.12),'deck');
    if(i>0)put(m.pearl,ctx.LK.hollowParapet(slab,y,y+.79,.16,.34),'spandrel');
  }
  for(const side of [-1,1])for(let i=-3;i<=3;i++)
    b(m.stone,side*(W-2.65),i*(D-4)/3,-.15,.65,.72,H+.15,'pier');
  for(const side of [-1,1])for(const u of [-W*.53,W*.53])
    b(m.stone,u,side*(D-2.1),-.15,.7,.72,H+.15,'pier');
  b(m.silver,-W*.64,D*.65,H,3.8,6,1.6,'service-head');
  // Deck and driveways belong to the actual parcel. No fabricated rooftop
  // stalls, wheel stops or second ramp hood in the oblique tower shadow.
}
export const RBI_GROVE=[
  [-3447,389],[-3437,394],[-3451,400],[-3433,403],[-3425,391],
  [-3430,423],[-3447,429],[-3423,430],[-3466,394],[-3466,425],
];

// Keep both shoulders strictly out of the S-bend; there is one connected
// driveway, not two fabricated sports surfaces. Extents are inset estimates.
export const RBI_LAWNS=[
  [[-3455,388],[-3419,386],[-3418,408.7],[-3454,410.6]],
  [[-3452,420.4],[-3417,418.6],[-3417,432.2],[-3451,434.9]],
];
export function buildRbiRoof(ctx,host,m,H){
  const {f,W,D,put}=kit(ctx,host);
  const w=W-.38,d=D+.05,cw=2.50,cd=d-7.45,eave=H+.14,crest=H+3.82;
  const rect=(hw,hd,v=0)=>[f.P(-hw,-hd+v),f.P(hw,-hd+v),f.P(hw,hd+v),f.P(-hw,hd+v)];
  const outer=rect(w,d),rim=rect(cw,cd);
  // The hips meet edge-to-edge, with an outward-facing fascia around the eave.
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const points=[outer[i],rim[i],rim[j],outer[j]], heights=[eave,crest,crest,eave];
    const p=(k,dy)=>[points[k][0],heights[k]+dy,points[k][1]];
    const face=(a,b,c,d)=>[a,b,c,a,c,d];
    const verts=[...face(p(0,0),p(1,0),p(2,0),p(3,0)),...face(p(3,-.16),p(2,-.16),p(1,-.16),p(0,-.16)),
      ...face(p(0,0),p(3,0),p(3,-.16),p(0,-.16))];
    put(m.tile,ctx.LK.tris(verts),'hip');
  }
  const wells=Array.from({length:6},(_,i)=>rect(1.38,1.48,(i-2.5)*cd*.34));
  // Crown plate has real openings, dark glazing is below the surrounding tile.
  put(m.tile,ctx.LK.ext([rim,...wells.map(r=>r.slice().reverse())],crest-.24,crest),'ridge');
  for(const opening of wells)put(m.dark,ctx.LK.ext([opening],crest-.36,crest-.24),'rooflight');
}
