// Bundaran Hotel Indonesia: the whole raised island, not the water polygon alone.
// Decode the active atlas record once. Ignore the inner ring: it is the fountain.
const rings = new WeakMap();
function island(ctx) {
  const raw = ctx?.state?.HIREC?.r?.[0];
  if (!raw || raw.length < 6) return null;
  const q = ctx.Qd ?? ctx.META?.q ?? .5;
  let g = rings.get(raw);
  if (g?.q === q) return g;
  const p = Float64Array.from(raw, n => n*q);
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);z0=Math.min(z0,p[i+1]);z1=Math.max(z1,p[i+1]);}
  g={p,x0,z0,x1,z1,q};rings.set(raw,g);return g;
}
const eps=1e-8;
function outside(g,x,z,rx,rz) {
  return !g || x+rx<g.x0-eps || x-rx>g.x1+eps || z+rz<g.z0-eps || z-rz>g.z1+eps;
}
/** Point or circular footprint. Boundary contact counts. */
export function intersectsHIIslandDisc(ctx,x,z,radius=0) {
  const g=island(ctx); if(outside(g,x,z,radius,radius))return false;
  const p=g.p,r2=(radius+eps)**2;let inside=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const a=p[j],b=p[j+1],c=p[i],d=p[i+1],dx=c-a,dz=d-b;
    if((b>z)!==(d>z) && x<a+(z-b)*dx/dz)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if((a+dx*t-x)**2+(b+dz*t-z)**2<=r2)return true;
  }
  return inside;
}
/** Intersect the exact outer ring with a vehicle body (half extents, Three +X-nose yaw). */
export function intersectsHIIsland(ctx,x,z,halfLength=0,halfWidth=halfLength,yaw=0) {
  if(!halfLength && !halfWidth)return intersectsHIIslandDisc(ctx,x,z);
  const g=island(ctx);
  // Cheap reject first; most parked anchors are outside the HI district.
  if(outside(g,x,z,halfLength+halfWidth,halfLength+halfWidth))return false;
  const co=Math.cos(yaw),si=Math.sin(yaw),p=g.p;
  let ax=(p[p.length-2]-x)*co-(p[p.length-1]-z)*si,az=(p[p.length-2]-x)*si+(p[p.length-1]-z)*co;
  let inside=false;
  for(let i=0;i<p.length;i+=2) {
    const dx=p[i]-x,dz=p[i+1]-z,bx=dx*co-dz*si,bz=dx*si+dz*co;
    if((az>0)!==(bz>0) && ax-az*(bx-ax)/(bz-az)>0)inside=!inside;
    // Separating axes: box X, box Z, and normal of the island-edge segment.
    if(Math.min(ax,bx)<=halfLength+eps && Math.max(ax,bx)>=-halfLength-eps &&
       Math.min(az,bz)<=halfWidth+eps && Math.max(az,bz)>=-halfWidth-eps &&
       Math.abs(ax*bz-az*bx)<=halfLength*Math.abs(bz-az)+halfWidth*Math.abs(bx-ax)+eps)return true;
    ax=bx;az=bz;
  }
  return inside;
}
