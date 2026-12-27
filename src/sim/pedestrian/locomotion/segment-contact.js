import { obstacleContact } from './flight-contact.js';
import { SURF_SOLID } from '../contracts/states.js';
import { PRESENTER_WORLD_SCALE } from './gait-physics.js';

// Resolve in the rotating hinge plane. A reflected angular kick is local
// to the visual skeleton; the all-distance root sweep owns injury and flight.
export function resolveSegmentContacts(s,h,ctx,nav,mass,lo,hi,measure=false){
  const yaw=h.yaw||0,pitch=s.pitch??h.tumblePitch??0,roll=s.roll??h.tumbleRoll??0;
  const c=Math.cos(yaw),sn=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll);
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  const scale=PRESENTER_WORLD_SCALE*(h._disScale??1);
  const ax=(h.scaleX||1)*scale,ay=(h.scaleY||1)*scale,az=(h.scaleZ||1)*scale;
  const radiusScale=Math.hypot(ax*sp*cr,ay*cp*cr,az*sr);
  let contacts=0;
  function link(j,x,y,z,angle,dx,dy,r){
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const rx=ca*dx-sa*dy, ry=sa*dx+ca*dy;
    // Match the instance matrix: skeletal deformation, scale, pitch, roll, yaw.
    const px=(x+rx)*ax,py=(y+ry)*ay;
    const u=cp*px-sp*py, v=sp*px+cp*py, w=v*sr+z*az*cr;
    const wx=h.x+c*u+sn*w, wy=h.y+(s.height??.9)*ay+v*cr-z*az*sr, wz=h.z-sn*u+c*w;
    let floor=ctx.getGroundY?.(wx,wz)??0;
    const rubble=ctx.disaster?.rubbleHeight?.(wx,wz);
    if(rubble<=Math.max(h.y,wy)+.45)floor=Math.max(floor,rubble);
    if(nav){
      nav.sample(wx,wz,wy,s.sample);
      if(s.sample.walkable && s.sample.y<=Math.max(h.y,wy)+.45) floor=Math.max(floor,s.sample.y);
    }
    const penetration=floor+r*radiusScale-wy;
    if(measure){
      s.lift=Math.max(s.lift,penetration/ay);
      return;
    }
    const wall=obstacleContact(ctx,wx,wy,wz,r) || (nav && s.sample.surf===SURF_SOLID) || ctx.disaster?.vehicleWrecks?.blocked?.(wx,wy,wz,r) || ctx.disaster?.rubbleBlocked?.(wx,wy,wz,r);
    if(!wall && penetration<=0) return;
    contacts++;
    const jac=cr*(cp*rx*ay-sp*ry*ax);
    const delta=wall ? s.prev[j]-s.q[j] : penetration*jac/(jac*jac+.004);
    const correction=Math.max(-.32,Math.min(.32,delta));
    s.q[j]=Math.min(hi[j],Math.max(lo[j],s.q[j]+correction));
    const old=s.v[j];
    if(old*correction<0 || wall) s.v[j]*=-.16;
    s.v[j]+=correction*4/Math.sqrt(mass[j]);
    // A stopped wrist pulls the elbow, a stopped shin loads the thigh.
    // The proximal link shares the lost angular momentum. Translation stays
    // with the all-distance swept root so camera zoom cannot change injury.
    const parent=s.parent[j];
    if(parent>=0){
      const share=s.inertia[j]/(s.inertia[parent]+s.inertia[j]);
      s.v[parent]+=share*(old-s.v[j]);
    }
  }
  const q=s.q;
  if(measure){
    link(8,0,0,0,0,0,0,.155);
    link(8,0,0,0,q[8],0,.19,.15);
  }
  link(8,0,0,0,q[8],0,.36,.16);
  const spine=q[8],sx=-Math.sin(spine),sy=Math.cos(spine);
  if(!(h._lostParts&16))link(9,.56*sx,.56*sy,0,spine+q[9],0,.14,.12);
  for(let i=0;i<4;i++){
    if(h._lostParts&(1<<i))continue;
    const arm=i<2, j=i*2, end=10+i, z=(i%2?1:-1)*(arm?.21:.095);
    let x=arm?.505*sx:0,y=arm?.505*sy:0;
    let a=arm?spine:0;
    for(let k=0;k<2;k++){
      const len=arm?(k?.25:.255):(k?.395:.42);
      link(j+k,x,y,z,a+q[j+k],0,-len*.5,arm?.065:.095);
      link(j+k,x,y,z,a+q[j+k],0,-len,arm?.06:.085);
      a+=q[j+k]; x+=Math.sin(a)*len; y-=Math.cos(a)*len;
    }
    link(end,x,y,z,a+q[end],arm?0:.115,arm?-.11:-.061,.05);
  }
  return contacts;
}
