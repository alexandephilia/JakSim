import * as THREE from 'three';
import {put3DText} from './text-3d.js';
import {KEMENAG_CASTINGS} from './kemenag-emblem-trace.js';

// All coordinates in this module are on the visible public-facing exterior.
// The relief is the shape of the official archived emblem, NOT a logo on a quad.
const shapeOf = (ring, C=THREE.Shape) => new C(ring.map(([x,y])=>new THREE.Vector2(x,y)));
const project = (shape, depth, ox, oy, oz, nx, nz) => {
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});
  return g.rotateY(Math.atan2(nx,nz)).translate(ox,oy,oz);
};
export function putKemenagFrontageMonument(ctx, {x,z,nx,nz}, fid, m) {
  const {LMK,LK}=ctx, len=Math.hypot(nx,nz); if (!(len>0)) return;
  nx/=len; nz/=len; const f=LK.frame(x,z,Math.atan2(-nx,nz));
  const box=(mat,u,v,y,w,h,d)=>LMK.put(mat,LK.box(f,u,v,y,w,h,d),fid);
  box(m.stone,0,0,-.08,7.6,.43,1.05);
  box(m.metal,0,.015,.35,7.28,1.96,.75);
  const pos=v=>[x+v*nx,z+v*nz];
  const [fx,fz]=pos(.39);
  put3DText(LMK,m.letters,'KEMENTERIAN AGAMA',fx,1.16,fz,nx,nz,.36,.062,fid,.12,.025);
  put3DText(LMK,m.letters,'REPUBLIK INDONESIA',fx,.60,fz,nx,nz,.31,.060,fid,.12,.025);
  const badgeW=.71,h=badgeW*106/112, y=1.68;
  const convert=(a)=>Array.from({length:a.length/2},(_,i)=>[(a[i*2]/112-.5)*badgeW,(1-a[i*2+1]/106)*h]);
  // Real pentagonal cast body and raised official contours (star, rice/cotton, book,
  // motto scroll); the metal face stays unlit instead of blooming into a white patch.
  const body=shapeOf(convert([56,0,112,40,90,106,21,106,0,40]));
  const [bx,bz]=pos(.382);
  LMK.put(m.face,project(body,.047,bx,y,bz,nx,nz),fid);
  const cast=KEMENAG_CASTINGS.map(([outer,...holes])=>{
    const s=shapeOf(convert(outer));s.holes=holes.map(r=>shapeOf(convert(r),THREE.Path));return s;
  });
  const [rx,rz]=pos(.428);
  const geometry=project(cast,.021,rx,y,rz,nx,nz), p=geometry.attributes.position;
  // A few raster-counter end points become collinear at float32 world precision.
  // Omit those triangles entirely instead of feeding zero normals to the GL batch.
  const ia=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let k=0;k<p.count;k+=3){
    a.fromBufferAttribute(p,k);b.fromBufferAttribute(p,k+1).sub(a);c.fromBufferAttribute(p,k+2).sub(a);
    if(b.cross(c).lengthSq()>1e-20)ia.push(k,k+1,k+2);
  }
  if(ia.length===p.count){LMK.put(m.relief,geometry,fid);return;}
  geometry.setIndex(ia);
  const clean=geometry.index?geometry.toNonIndexed():geometry;clean.clearGroups();if(clean!==geometry)geometry.dispose();
  LMK.put(m.relief,clean,fid);
}

// Photo shows a tall yellow patterned recess in the pale end cores, not four gold/green
// 8-point stars or an electronic sign. Simplify the interlace; do not invent sacred text.
export function putKemenagEndScreen(ctx,edge,fid,m,yTop) {
  const {LMK,LK}=ctx, sn=edge.outS, u=edge.l*.50, width=7.8;
  const box=(mat,du,v,y,w,h,d)=>LMK.put(mat,LK.box(edge.fr,u+du,sn*v,y,w,h,d),fid);
  box(m.trim,0,.37,1.2,width+2.0,yTop-1.05,.62);
  const bottom=7.2, top=yTop-2.1;
  box(m.ochre,0,.696,bottom,width-1.25,top-bottom,.092);
  for (const s of [-1,1])box(m.trim,s*(width*.5-.08),.79,bottom-.35,.90,top-bottom+.85,.44);
  const [x,z]=edge.fr.P(u,sn*.74);
  // Single perforated connected band with genuine cutouts. No coplanar rotated squares.
  const w=width-1.70,h=top-bottom-.42,pad=.16;
  const shape=shapeOf([[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]]);
  for(let row=0;row<10;row++)for(let col=0;col<3;col++){
    const step=w/3, hh=h/10,cx=-w/2+(col+.5)*step,cy=(row+.5)*hh;
    const a=step*.5-pad,b=hh*.5-pad;
    shape.holes.push(shapeOf([[cx-a,cy],[cx,cy+b],[cx+a,cy],[cx,cy-b]],THREE.Path));
  }
  LMK.put(m.pattern,project(shape,.035,x,bottom+.20,z,edge.nx,edge.nz),fid);
}

// Aerial-visible housings on the light segmented roof. Positions/height approximate.
// Skip the entire assembly when an atlas changes the supporting footprint, never float it.
export const BANTENG_ROOF_BOXES=[[644,-1295,10.8,7.5,2.00],[669,-1249.5,8.4,5.8,1.38],[632,-1316,4.8,3.4,1.05]];
export function putKemenagRoofCores(ctx,ring,fid,m,y){
  const {LK,LMK,inRing}=ctx;
  for(const [x,z,w,d,h] of BANTENG_ROOF_BOXES){
    const f=LK.frame(x,z,1.102),p=(u,v)=>f.P(u,v);
    if(![-1,1].every(i=>[-1,1].every(j=>inRing(...p(i*(w/2+.45),j*(d/2+.45)),ring))))continue;
    LMK.put(m.wall,LK.box(f,0,0,y,w,h,d),fid);
    LMK.put(m.cap,LK.box(f,0,0,y+h,w+.28,.13,d+.28),fid);
  }
}

// Carve the porch into the ground-storey outline itself. No glass doors pasted
// onto a solid wall and no second ground slab across the paved approach.
export function putKemenagEntryPlinth(ctx,ring,edge,fid,m) {
  const {LK,LMK}=ctx, h=2.6, mid=edge.l*.5,half=Math.min(4.25,edge.l*.21),d=1.45,s=edge.outS;
  const [u0,u1]=[mid-half,mid+half], fr=edge.fr;
  const ringWithPorch=ring.flatMap((p,i)=>i!==edge.i?[p]:[p,fr.P(u0,0),fr.P(u0,-s*d),fr.P(u1,-s*d),fr.P(u1,0)]);
  LMK.put(m.stone,LK.ext([ringWithPorch],-.15,h),fid);
  const box=(mat,u,v,y,w,hh,dd)=>LMK.put(mat,LK.box(fr,u,s*v,y,w,hh,dd),fid);
  // Join the existing canopy plinth at the edge without overlapping its upper face.
  box(m.floor,mid,-d*.5,.04,half*2,.20,d);
  box(m.soffit,mid,-d*.5,2.49,half*2,.12,d);
  const pane=(half*2-.50)/4;
  for(let k=0;k<4;k++)box(m.glass,u0+.115+(k+.5)*(half*2-.23)/4,-d+.075,.265,pane,2.13,.12);
  for(let k=0;k<=4;k++)box(m.trim,u0+.08+k*(half*2-.16)/4,-d+.16,.24,.11,2.24,.16);
  box(m.trim,mid,-d+.16,2.35,half*2,.13,.16);
  return {ringWithPorch,mid,half,d,edge};
}

