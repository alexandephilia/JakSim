// Heights and triangle rings use the same piecewise linear profile. Local
// coordinates are in half-extents, so no vertex leaves the approved parcel.
const rings = [[1,0],[.84,.14],[.64,.5],[.28,1]];
export function gardenProfile(bed,x,z){
  const dx=x-bed.cx,dz=z-bed.cz;
  const u=Math.abs(dx*bed.cos-dz*bed.sin)*2/(bed.reliefWidth??bed.width);
  const v=Math.abs(dx*bed.sin+dz*bed.cos)*2/(bed.reliefDepth??bed.depth);
  const r=Math.max(u,v,(u+v)/(1+bed.shoulder));
  if(r>=1)return 0;
  for(let i=1;i<rings.length;i++){
    const [a,h]=rings[i-1], [b,k]=rings[i];
    if(r>=b)return bed.rise*(h+(k-h)*(a-r)/(a-b));
  }
  return bed.rise;
}

export function appendGardenSurface(bed,pos,idx){
  const t=bed.shoulder;
  const outline=[[-t,-1],[t,-1],[1,-t],[1,t],[t,1],[-t,1],[-1,t],[-1,-t]];
  let base=pos.length/3;
  for(const [r,height] of rings){
    for(const [u,v] of outline){
      const x=u*(bed.reliefWidth??bed.width)*.5*r,z=v*(bed.reliefDepth??bed.depth)*.5*r;
      pos.push(bed.cx+x*bed.cos+z*bed.sin,height*bed.rise,bed.cz-x*bed.sin+z*bed.cos);
    }
    if(r!==1)for(let j=0;j<8;j++){
      const a=base+j,b=base+(j+1)%8;
      idx.push(a-8,a,b-8,b-8,a,b);
    }
    base+=8;
  }
  for(let j=1;j<7;j++)idx.push(base-8,base-7+j,base-8+j);
}
