import { pieceMass } from './physical-piece.js';
import { vehicleMass } from './vehicle-wreck.js';

// Reuse the crowd's live vehicle index. Probe the path at short intervals
// so an airborne fragment cannot skip a narrow motorcycle between ticks.
export function createFragmentVehicleContact(ctx,sim){
  const hit={};
  return function strike(p,dt){
    const index=ctx.localCrowdNav, refs=ctx.vehicleSnapshot?.refs;
    if(!refs?.length || !index?.measureVehicleClearance || !sim.mobility?.hitByDebris ||
       p.visualUntil!=null || p.sheet || !(dt>0)) return;
    const a=p.prev, b=p.pos;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const length=Math.hypot(dx,dy,dz);
    if(length<2*dt) return;
    const mass=pieceMass(p);
    if(mass<.4) return;
    const steps=Math.ceil(length/.4), radius=Math.min(2.4,p.radius);
    for(let i=0;i<=steps;i++){
      const t=i/steps, y=a.y+dy*t;
      if(!(index.measureVehicleClearance(a.x+dx*t,y,a.z+dz*t,radius,hit,3.3+radius)<0)) continue;
      const v=refs[hit.index];
      if(!v || v._wreck || y+radius<hit.y) continue;
      const height=hit.hl>4?3.2:1.55;
      if(y-radius>hit.y+height) continue;
      const normal=Math.max(0,(hit.vx-dx/dt)*hit.nx+(hit.vz-dz/dt)*hit.nz);
      const closing=Math.max(normal, y>hit.y ? -dy/dt : 0);
      const load=vehicleMass(v.type,hit.hl);
      const power=Math.min(1.25,mass/(mass+load)*closing*closing/100);
      if(power>.02) sim.mobility.hitByDebris(v,hit,power,p);
      return;
    }
  };
}
