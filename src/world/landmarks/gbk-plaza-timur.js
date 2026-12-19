import * as THREE from 'three';
import { difference, intersection } from 'polyclip-ts';
import { PLAZA_TIMUR_CARRIER, plazaTimurPlan } from './gbk-plaza-timur-site.js';
import { createGbkWalkClearance } from './gbk-walk-clearance.js';
import { westPavingGeometry } from './gbk-plaza-barat.js';

// Model readings of the triangular apertures/athlete gestures, not exact artwork or
// a surveyed sport-to-pedestal index. The north and south rows deliberately differ.
const STANCES = [
  [0.14,0.53,0.37,0.98], [0.72,0.50,0.42,0.89], [0.26,0.46,0.48,0.91],
  [0.87,0.54,0.40,0.97], [0.10,0.45,0.54,0.85], [0.80,0.49,0.57,0.83],
  [0.83,0.52,0.39,0.93], [0.18,0.55,0.32,0.88], [0.78,0.52,0.45,0.93],
  [0.23,0.45,0.38,0.89], [0.71,0.48,0.49,0.86], [0.12,0.49,0.55,0.86],
];
const folds = [0,0.35,0.71,1];
const skin = 0.061;
const GL_TOPOLOGY_EPS=1e-8;
const signedArea = (ring) => ring.reduce((v,p,i)=>{
  const n=ring[(i+1)%ring.length];
  return v+p[0]*n[1]-n[0]*p[1];
},0)*0.5;

// Clip the whole silhouette, including the open aperture, into its three panels.
// Recombine the faces on the bend; only the exposed perimeter gets a thickness return.
export function timurAthleteGeometry(p){
  const h=p.height,w=2.25+0.18*h;
  const [tip,shoulder,arch,crown]=STANCES[p.i+(p.side===1?6:0)];
  const raw=[
    [0,0],[0.117,0.51],[0.17,0.72],[tip,crown],[0.625,0.8],[0.87,0.68],[1,0],
    [0.918,0],[0.73,arch-0.06],[shoulder,arch],[0.33,arch-0.025],[0.088,0],
  ];
  // A section of the gesture is cut through the plate. Hole is not a dark painted decal.
  const d=(p.i%3-1)*0.05, a=p.side*(p.i%2?1:-1);
  const hole=[[0.34+d,0.625],[0.39+d,0.65+a*.037],[0.58+d,0.706],[0.63+d,0.682],
    [0.52+d,0.632-a*.021],[0.56+d,0.555],[0.51+d,0.532],[0.465+d,0.594],[0.38+d,0.577]];
  const close=r=>r.concat([r[0]]);
  const closed=difference([close(raw)],[close(hole)]);
  const rings=closed.flatMap(poly=>poly.map((r,i)=>{
    const v=r.slice(0,-1);
    return (signedArea(v)>0)!==(i===0)?v.reverse():v;
  }));
  const aYaw=(p.side===-1?0.24:-0.29)+(p.i%2?0.13:-0.07);
  const ca=Math.cos(aYaw),sa=Math.sin(aYaw);
  function V([x,y],back=false){
    const u=(x-.5)*w;
    const bent=x<folds[1]?(folds[1]-x)*w*0.24:(x>folds[2]?(x-folds[2])*w*0.38:0);
    const v=p.side*bent+(back?-skin*.5:skin*.5);
    return [p.x+u*ca-v*sa,.32+y*h,p.z+u*sa+v*ca];
  }
  const buffer=[];
  const tri=(a,b,c,back=false)=>buffer.push(...V(a,back),...V(b,back),...V(c,back));
  for(let i=0;i<3;i++){
    const x0=folds[i],x1=folds[i+1];
    const clip=[[x0,-0.1],[x1,-0.1],[x1,1.1],[x0,1.1],[x0,-0.1]];
    for(const poly of intersection(closed,[clip])){
      const chunks=poly.map(r=>r.slice(0,-1).map(([x,y])=>new THREE.Vector2(x,y)));
      const linear=chunks.flat().map(v=>[v.x,v.y]);
      for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(chunks[0],chunks.slice(1))) {
        const a=linear[i], b=linear[j], c=linear[k], da=signedArea([a,b,c]);
        if(Math.abs(da)<GL_TOPOLOGY_EPS)continue;
        if(da>0){tri(a,b,c);tri(c,b,a,true)}else{tri(c,b,a);tri(a,b,c,true)}
      }
    }
  }
  for(const ring of rings)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length], dx=b[0]-a[0];
    const xs=[0,1,...folds.slice(1,-1).map(x=>(x-a[0])/(dx||1)).filter(t=>dx&&t>1e-6&&t<1-1e-6)].sort((l,r)=>l-r);
    for(let j=0;j<xs.length-1;j++){
      const at=t=>[a[0]+dx*t,a[1]+(b[1]-a[1])*t],s=at(xs[j]),e=at(xs[j+1]);
      buffer.push(...V(e),...V(s),...V(s,true),...V(e),...V(s,true),...V(e,true));
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(buffer,3));
  geo.computeVertexNormals();
  return geo;
}

const circle=(x,z,r)=>Array.from({length:30},(_,i)=>{
  const a=(i/30)*2*Math.PI;
  return [x+Math.cos(a)*r,z+Math.sin(a)*r];
});

export function emitPlazaTimur({ctx, fid, kits, putParkLamp, hitsPublicRoad}){
  const {REC,pts2,orient,ext,cyl,LMK}=ctx;
  const layout=plazaTimurPlan(REC?.r?.find(r=>r.id===PLAZA_TIMUR_CARRIER),pts2);
  if(!layout) return false;
  const hitsWalk=createGbkWalkClearance(REC.r,pts2,ctx.roadIntel);
  for(const {ring,phase} of layout.bands) LMK.put(kits.stone[phase],westPavingGeometry(ring, .27),fid);
  for(const p of layout.pieces){
    const {x,z,radius}=p;
    if(hitsPublicRoad(x,z,radius+.2)||hitsWalk(x,z,radius+.2))continue;
    const rim=circle(x,z,radius),inner=circle(x,z,radius-.28);
    LMK.put(kits.kerb,ext(orient([rim,inner]),.015,.39),fid);
    LMK.put(kits.soil,cyl(x,z,.014,.305,radius-.276,radius-.276,30),fid);
    LMK.put(kits.art,timurAthleteGeometry(p),fid);
  }
  // Simple, paired poles in the side band instead of centerline automatic lamps.
  // The type and spacing are approximate; no new routes / objects inferred from the lamps.
  for(const x of [-2550,-2509,-2469,-2429,-2389,-2349]) for(const side of [-1,1]){
    const z=layout.axis(x)+side*7.1;
    if(!hitsWalk(x,z,.5))putParkLamp(x,z,4.4,fid);
  }
  return true;
}
