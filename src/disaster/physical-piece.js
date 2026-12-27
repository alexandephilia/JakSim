import { constitutiveOf } from './multiphysics.js';

export function pieceMass(p) {
  if (p.massKg > 0 && Number.isFinite(p.massKg)) return p.massKg;
  const {x,y,z} = p.scale;
  return constitutiveOf(p.material).density * x*y*z;
}

// Integrate a uniform extruded floor polygon about its own centroid.
// Local coordinates keep second moments accurate on distant city tiles.
export function plateSection(points) {
  const [x0,z0] = points[0];
  let sum=0, mx=0, mz=0, xx=0, zz=0, xz=0;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j][0]-x0,b=points[j][1]-z0,c=points[i][0]-x0,d=points[i][1]-z0;
    const cross=a*d-b*c;
    sum+=cross;
    mx+=(a+c)*cross; mz+=(b+d)*cross;
    xx+=(a*a+a*c+c*c)*cross; zz+=(b*b+b*d+d*d)*cross;
    xz+=(2*a*b+a*d+c*b+2*c*d)*cross;
  }
  if(Math.abs(sum)<2e-6) return null;
  mx/=3*sum; mz/=3*sum;
  return {x:x0+mx,z:z0+mz,area:Math.abs(sum)*.5,
    xx:Math.max(0,xx/(6*sum)-mx*mx),zz:Math.max(0,zz/(6*sum)-mz*mz),xz:xz/(12*sum)-mx*mz};
}

export function pieceProperties(src) {
  const {sx,sy,sz,section}=src;
  const material=constitutiveOf(src.material);
  const massKg=Number.isFinite(src.massKg) && src.massKg>0 ? src.massKg :
    material.density * (section?.area ?? sx*sz) * sy;
  const xx=section?.xx ?? sx*sx/12, yy=sy*sy/12, zz=section?.zz ?? sz*sz/12;
  return {massKg,inertia:{x:massKg*(yy+zz),y:massKg*(xx+zz),z:massKg*(xx+yy),xz:-massKg*(section?.xz??0)}};
}

// Applied impulse per exposed area. Clamp only the gameplay velocity,
// preserving different responses for a thin pane and a dense masonry block.
export function releaseVelocity(p, dx, dz, pressure) {
  const {x,y,z}=p.scale;
  const face=y*(Math.abs(dx)*z+Math.abs(dz)*x);
  const speed=pressure*18000*face/p.massKg;
  return Math.max(0,Math.min(42,speed)-p.friction*1.5);
}
