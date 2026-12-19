// GPIB Immanuel, Gambir. Drawing dimensions are image-based, not a survey.
// See docs/research/immanuel-gambir.md. Local +u points toward the west entrance.
import * as THREE from 'three';

export const IMMANUEL_HOST = 'w157567263';
export const CENTRE = [510.25, -764.35];
export const AXIS = Math.PI - Math.atan2(2, 18.75);
export const westFrame = (u,v) => [CENTRE[0]+u*Math.cos(AXIS)-v*Math.sin(AXIS), CENTRE[1]+u*Math.sin(AXIS)+v*Math.cos(AXIS)];
const TAU = Math.PI*2, RING = 16.45, HW = 9.1;
export const WEST = 20.45, EAST = 20.70, PLINTH = 1.75;
const clamp01 = x => Math.max(0,Math.min(1,x));
const frontAt = t => Math.cos(t)>0 ? WEST : EAST;
const radiusAt = t => Math.max(RING,Math.min(frontAt(t)/Math.max(1e-6,Math.abs(Math.cos(t))),HW/Math.max(1e-6,Math.abs(Math.sin(t)))));
// Insert the rectangle corners and the exact arc intersections. No roof slab
// below a second slab, no coplanar caps and no detached intersecting rib tubes.
const knots = [ ...Array.from({length:96},(_,i)=>i*TAU/96) ];
for (const [base,end] of [[0,WEST],[Math.PI,EAST]]) for(const a of [Math.atan2(HW,end),Math.asin(HW/RING)]) for(const dir of [-1,1]) knots.push((TAU+base+dir*a)%TAU);
const theta = [...new Set(knots.map(t=>Math.round(t*1e8)/1e8))].sort((a,b)=>a-b);
export const DOME = Object.freeze(Array.from({length:19},(_,i)=>{
  // Truncated cupola under the lantern collar, not a second intersecting sphere.
  const a=(i/18)*Math.acos(2.55/10.65);
  return [10.65*Math.cos(a),15.65+8.8*Math.sin(a)];
}));
export const LANTERN_BASE = DOME.at(-1)[1];
export const PLANTS = [
  [24.3,-9.0,'glodokan',.85],[24.8,9.1,'glodokan',.83],
  [27.7,-6.7,'semak_tropis',.38],[28.4,7.1,'semak_tropis',.40],
  [8.0,-20.9,'mahoni',.72],[5.0,21.1,'ketapang',.68],
  [-5.5,-21.1,'semak_tropis',.72],[-6.1,20.1,'semak_tropis',.64],
];
export function pointSegment(x,z,a,b){
  const dx=b[0]-a[0], dz=b[1]-a[1], t=clamp01(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function driveEdgeAt(u,v,roadRecords,q){
  const [x,z]=westFrame(u,v); let d=Infinity;
  for(const r of roadRecords) for(let i=2;i<r.p.length;i+=2)
    d=Math.min(d,pointSegment(x,z,[r.p[i-2]*q,r.p[i-1]*q],[r.p[i]*q,r.p[i+1]*q])-(r.w||3.5)/2);
  return d;
}
export function isImmanuelApproach(x,z,pad=0){
  const dx=x-CENTRE[0],dz=z-CENTRE[1];
  if(Math.abs(dx)>40+pad||Math.abs(dz)>29+pad)return false;
  const c=Math.cos(AXIS),s=Math.sin(AXIS),u=dx*c+dz*s,v=-dx*s+dz*c;
  if(u>19-pad&&u<38.5+pad&&Math.abs(v)<4.3+pad)return true;
  if(u< -18.5+pad&&u> -25-pad&&Math.abs(v)<3.75+pad)return true;
  return v>RING-pad&&v<26+pad&&Math.abs(u)<2.9+pad || v< -RING+pad&&v> -28-pad&&Math.abs(u)<4.3+pad;
}
export function sitePlan(roads,q) {
  const drives=roads.filter(r=>['w201183581','w201183600','w201183638','w201183605','w692744482','w1053864696'].includes(r.id));
  const loop=drives.find(r=>r.id==='w201183581');
  // Terminate the approach where each individual edge reaches the actual loop.
  // Do not bridge over the street or add a second circular drive.
  function hit(v){
    if(!loop)return null;
    for(let u=25;u<=48;u+=.12)if(driveEdgeAt(u,v,[loop],q)<=.11)return u;
    return null;
  }
  const path=[[-4.3,hit(-4.3)],[0,hit(0)],[4.3,hit(4.3)]];
  // The east public threshold and the north/south side doors meet the existing
  // ring drive with short fans. Use true edge distances per spoke. Side stairs
  // follow the round plinth, rather than floating rectangular boxes.
  const aprons=[];
  if(loop)for(const [side,angle,half] of [['north',Math.PI/2,2.30],['south',-Math.PI/2,3.7]]){
    const spokes=[];
    for(let k=0;k<=12;k++){const a=angle+(k/6-1)*Math.atan(half/RING), cs=Math.cos(a), sn=Math.sin(a);
      let d=RING+7; for(let j=RING+2.64;j<=RING+17;j+=.10){if(driveEdgeAt(j*cs,j*sn,[loop],q)<=.15){d=j;break;}}
      spokes.push([a,d]);
    }aprons.push({side,spokes});
  }
  const east=loop?[-3.6,0,3.6].map(v=>{let end=EAST+2.24;
    for(let j=end;j<=EAST+10;j+=.07){if(driveEdgeAt(-j,v,[loop],q)<=.12)break;end=j;}
    return [v,end];}):[];
  return {drives, path, east, aprons, plants:loop ? PLANTS.filter(([u,v,sp])=>driveEdgeAt(u,v,drives,q)>(sp==='mahoni'||sp==='ketapang'?2.4:1.6)):[]};
}
export function buildImmanuel({ctx,fid,put,LK,ORN,m}){
  const [cx,cz]=CENTRE, fr=LK.frame(cx,cz,AXIS), V=(r,y)=>new THREE.Vector2(r,y);
  const lathe=(mat,profile,n=96)=>put(mat,new THREE.LatheGeometry(profile.map(([r,y])=>V(r,y)),n).translate(cx,0,cz));
  const pos=(rad,y,t)=>{const [x,z]=westFrame(rad*Math.cos(t),rad*Math.sin(t));return [x,y,z];};
  // Every neighbouring band references identical seam vertices. Normals face
  // outward for verticals and up for inward-running roof bands.
  function band(mat,lo,hi,smoothDome=false){
    const vs=[];
    for(let i=0;i<theta.length;i++){
      const a=theta[i], b=theta[(i+1)%theta.length], A=pos(...lo(a),a), B=pos(...lo(b),b), C=pos(...hi(a),a), D=pos(...hi(b),b);
      vs.push(...A,...C,...B,...C,...D,...B);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));
    if(smoothDome){
      // Exact ellipsoid normals across patch boundaries: light does not jump as
      // motion crosses a latitude strip, even though the vertices are unindexed.
      const ns=[],n=new THREE.Vector3();
      for(let i=0;i<vs.length;i+=3){n.set((vs[i]-cx)/10.65**2,(vs[i+1]-15.65)/8.8**2,(vs[i+2]-cz)/10.65**2).normalize();ns.push(n.x,n.y,n.z);}
      g.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));
    }else g.computeVertexNormals();put(mat,g);
  }
  const rAt=(s,y)=>(t)=>[radiusAt(t)*s,y];
  band(m.stone,rAt(.99,0),rAt(.99,.36));band(m.stone,rAt(.99,.36),rAt(.967,1.40));
  band(m.stone,rAt(.967,1.40),rAt(1,1.53));band(m.stone,rAt(1,1.53),rAt(1,PLINTH));
  band(m.stone,rAt(1,PLINTH),()=>[12.12,PLINTH]);
  lathe(m.wall,[[12.12,PLINTH],[12.12,2.15],[11.97,2.28],[11.97,11.88]]);
  // Open verandah around the circular nave; two projecting, gabled porticoes.
  const eave=11.8, cornY=12.93;
  const pitch=(t)=>{const r=radiusAt(t),u=Math.abs(r*Math.cos(t)),v=Math.abs(r*Math.sin(t));
    return u>RING-.01 ? 2.55*clamp01(1-v/HW) : 0;};
  band(m.wall,rAt(.97,eave),rAt(.97,12.45));band(m.wall,rAt(.97,12.45),rAt(1.011,12.65));
  band(m.wall,rAt(1.011,12.65),rAt(1.011,cornY));
  // Avoid degenerate triangles where the cornice rises into the pediment:
  // a small continuous lip surrounds the entire roof; end triangles rise from it.
  band(m.wall,rAt(1.011,cornY),t=>[radiusAt(t)*1.011,cornY+.20+pitch(t)]);
  band(m.roof,t=>[radiusAt(t)*1.011,cornY+.20+pitch(t)],()=>[11.05,15.12]);
  // Lathe and radial bands use different angular grids. Join via the same
  // angular grid at all rim / dome / lantern boundaries (never cap them).
  const crown=(mat,profile,smooth=false)=>{for(let i=1;i<profile.length;i++)band(mat,()=>profile[i-1],()=>profile[i],smooth);};
  crown(m.wall,[[11.05,15.12],[11.23,15.27],[11.23,15.47],[10.74,15.55],DOME[0]]);
  crown(m.shingle,DOME,true);
  const Y=LANTERN_BASE;
  crown(m.trims,[DOME.at(-1),[2.26,Y+.27],[2.18,Y+.36],[2.18,Y+.65],[1.96,Y+.80]]);
  crown(m.window,[[1.96,Y+.80],[1.96,Y+3.08]]);
  for(let i=0;i<12;i++){const a=i*TAU/12,[x,z]=westFrame(2.01*Math.cos(a),2.01*Math.sin(a));
    put(m.frame,new THREE.BoxGeometry(.22,2.28,.24).rotateY(-a-AXIS).translate(x,Y+1.94,z));}
  crown(m.trims,[[1.96,Y+3.08],[2.23,Y+3.17],[2.23,Y+3.30],[2.09,Y+3.40]]);
  crown(m.shingle,[[2.09,Y+3.40],[1.94,Y+3.90],[1.57,Y+4.43],[1.04,Y+4.80],[.40,Y+5.05],[.19,Y+5.14]]);
  crown(m.trims,[[.19,Y+5.14],[.19,Y+5.37],[.29,Y+5.50],[.29,Y+5.64],[.12,Y+5.80],[.065,Y+6.30]]);
  const cap=[];for(let i=0;i<theta.length;i++)cap.push(pos(.065,Y+6.30,theta[i]),[cx,Y+6.44,cz],pos(.065,Y+6.30,theta[(i+1)%theta.length]));
  put(m.trims,LK.tris(cap));
  // Portico stairs step down onto the loop. Explicit narrow east landing
  // leaves the mapped service lane and its northeast branch unobstructed.
  for(const [dir,end] of [[1,WEST],[-1,EAST]]){
    const face=LK.frame(cx,cz,AXIS+(dir===1?0:Math.PI));
    for(let k=0;k<8;k++){const tread=dir>0?.52:.28,w=dir>0?9.7:7.5;
      put(m.stone,LK.box(face,end+(k+.5)*tread,0,0,tread,PLINTH*(8-k)/9,w));}
    for(let k=0;k<6;k++){const [x,z]=face.P(end-.75,-7.7+k*3.08);
      ORN.col(x,z,PLINTH,eave-PLINTH,.56,'doric',fid,m.wall,face.ry);}
    // Cross in relief on the western tympanum, not a gold medal on the front
    // or a large cross on the cupola.
    if(dir>0){const at=end*1.011+.09;put(m.frame,LK.box(face,at,0,13.32,.15,1.52,.15));
      put(m.frame,LK.box(face,at-.012,0,14.20,.20,.15,.88));}
  }
  for(const sign of [-1,1])for(const angle of [48,70,90,110,132]){
    const a=sign*angle*Math.PI/180, [x,z]=westFrame(15.64*Math.cos(a),15.64*Math.sin(a));
    ORN.col(x,z,PLINTH,eave-PLINTH,.44,'doric',fid,m.wall,AXIS);
  }
  // Four doors (+ fanlights) in the nave. No invented freestanding signs.
  for(let j=0;j<4;j++){
    const f=LK.frame(cx,cz,AXIS+j*Math.PI/2), width=j%2?2.35:3.05;
    put(m.trims,LK.box(f,12.03,0,PLINTH,.32,5.68,width+.58));
    put(m.frame,LK.box(f,12.22,0,PLINTH,.16,5.41,width));
    const sh=new THREE.Shape();sh.moveTo(-width/2,0);sh.absarc(0,0,width/2,Math.PI,0,true);sh.closePath();
    const [x,z]=f.P(12.15,0);put(m.window,new THREE.ShapeGeometry(sh,12).rotateY(Math.PI/2-f.a).translate(x,PLINTH+5.55,z));
  }
  const q=ctx.Qd||.5, s=sitePlan(ctx.REC.r,q);
  if(s.path.every(p=>p[1]!=null)){
    for(let i=1;i<s.path.length;i++){const [a,lf]=s.path[i-1],[b,rt]=s.path[i];
      const p=(u,v)=>fr.P3(u,v,.13);put(m.stone,LK.tris(LK.quad(p(WEST+4.16,a),p(lf,a),p(rt,b),p(WEST+4.16,b))));}
  }
  for(const {spokes} of s.aprons){
    const pt=(a,d,y)=>pos(d,y,a);
    for(let j=1;j<spokes.length;j++){const [a,ae]=spokes[j-1],[b,be]=spokes[j];
      for(let i=0;i<7;i++){const l=RING+i*.38,h=l+.38,y=PLINTH*(7-i)/8,below=PLINTH*(6-i)/8;
        put(m.stone,LK.tris(LK.quad(pt(a,l,y),pt(a,h,y),pt(b,h,y),pt(b,l,y))));
        put(m.stone,LK.tris(LK.quad(pt(a,h,y),pt(a,h,below),pt(b,h,below),pt(b,h,y))));}
      const start=RING+7*.38;
      if(ae>start&&be>start)put(m.stone,LK.tris(LK.quad(pt(a,start,.13),pt(a,ae,.13),pt(b,be,.13),pt(b,start,.13))));
    }
  }
  for(let i=1;i<s.east.length;i++){const [a,lf]=s.east[i-1],[b,rt]=s.east[i],start=EAST+2.24,p=(u,v)=>fr.P3(-u,v,.13);
    if(lf>start&&rt>start)put(m.stone,LK.tris(LK.quad(p(start,a),p(lf,a),p(rt,b),p(start,b))));}
  const treeQueue=ctx.state.EXTRA_TREES||=[];
  for(const [u,v,species,scale] of s.plants)treeQueue.push([...westFrame(u,v),species,scale,.65,2]);
  ctx.FT[fid].top=Y+6.44;
  ctx.state.immanuelParcel={host:IMMANUEL_HOST,approach:s.path.map(x=>x[1]),treeAnchors:s.plants.map(([u,v])=>westFrame(u,v)),domeRings:DOME.length,top:Y+6.44};
}

