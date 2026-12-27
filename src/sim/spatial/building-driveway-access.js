import {groundMotorWay} from '../../world/junction-pins.js';

// Only pair a building with a short, substantially straight mapped motor driveway
// that terminates on its actual facade. A porch or tagged pedestrian gate is not a drive.
const tile=(ix,iz)=>(ix+65536)*131072+iz+65536;
const d2seg=(p,a,b)=>{
  const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));
  return (p[0]-a[0]-x*t)**2+(p[1]-a[1]-z*t)**2;
};
export function physicalBuildingDrives(roads,buildings) {
  const byTile=new Map(), candidates=[];
  for (const rd of roads||[]) {
    const r=rd?.r, p=rd?.pl?.p;
    if (!r?.id || r.c!=='service' || r.service!=='driveway' || r.y || r.ly || r.underpass || !p || p.length<2 || rd.pl.L<4 || rd.pl.L>32) continue;
    if(!groundMotorWay(r))continue;
    const first=p[0],last=p[p.length-1];
    if (p.some(a=>d2seg(a,first,last)>0.45**2)) continue; // Hermite exit is not a curved driveway route
    for(const [door,mouth] of [[first,last],[last,first]]) {
      const a={r,door,mouth,doorFirst:door===first,owner:null,ambiguous:false,approach:false};candidates.push(a);
      const k=tile(Math.floor(door[0]/32),Math.floor(door[1]/32));if (!byTile.has(k)) byTile.set(k,[]);byTile.get(k).push(a);
    }
  }
  if (!candidates.length) return [];
  for (const b of buildings||[]) {
    const r=b?.r||b, ring=b?.ring||b?.p;
    if (!r?.id || !Array.isArray(ring)||ring.length<3|| !Array.isArray(ring[0])) continue;
    // Cull the whole footprint before testing edges; >99% have no driveway endpoint in their tile.
    let xmin=Infinity,zmin=Infinity,xmax=-Infinity,zmax=-Infinity;
    for(let i=0;i<ring.length;i++){const a=ring[i];
      if(a[0]<xmin) xmin=a[0];if(a[0]>xmax) xmax=a[0];if(a[1]<zmin) zmin=a[1];if(a[1]>zmax) zmax=a[1];}
    for(let ix=Math.floor((xmin-.65)/32);ix<=Math.floor((xmax+.65)/32);ix++) for(let iz=Math.floor((zmin-.65)/32);iz<=Math.floor((zmax+.65)/32);iz++){
      const list=byTile.get(tile(ix,iz));if(!list) continue;
      for(const c of list){
        const [x,z]=c.door;
        if(x<xmin-.65||x>xmax+.65||z<zmin-.65||z>zmax+.65) continue;
        for(let i=0;i<ring.length;i++){
          const a=ring[i],end=ring[(i+1)%ring.length]; if(d2seg(c.door,a,end)>.65**2) continue;
          const dx=end[0]-a[0],dz=end[1]-a[1],vx=c.mouth[0]-x,vz=c.mouth[1]-z;
          const approach=Math.abs(dx*vz-dz*vx)>.48*Math.hypot(dx,dz)*Math.hypot(vx,vz);
          if(c.owner&&c.owner!==r) c.ambiguous=true;
          else {c.owner=r;c.host=b;c.approach ||= approach;}
        }
      }
    }
  }
  const result=[];
  for(let i=0;i<candidates.length;i++){
    const c=candidates[i],opposite=candidates[i^1];
    if(c.owner&&c.approach&&!c.ambiguous&&!opposite.owner){
      result.push({r:c.r,door:c.door,mouth:c.mouth,doorFirst:c.doorFirst,owner:c.host});
    }
  }
  return result;
}
