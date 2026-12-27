// Car origins match the rail mesh sill. Coupler slack is measured from the
// original chord so a consist on a curve starts with no artificial tension.
export function derailConsist(train, count, sample, pressure) {
  const w=train._wreck, cars=w.cars=[], e=w.event;
  const out=new Float64Array(4);
  for(let i=0;i<count;i++){
    if(!sample(train,i,out)) continue;
    const [x,y,z,yaw]=out;
    const ux=Math.cos(yaw),uz=-Math.sin(yaw);
    const length=train.carPitch || 20;
    const massKg=train.isKAI && i===0 ? 84000 : train.isLRT ? 30000 : 41000;
    const p=e.quake ? w.power : pressure(e,x,z);
    const side=(x-e.x)*uz-(z-e.z)*ux>=0 ? 1 : -1;
    const kick=side*Math.min(22,Math.max(0,p)*12*41000/massKg);
    const prev=cars[i-1];
    cars[i]={pulled:true,physical:true,x,y,z,yaw,roll:0,pitch:0,massKg,power:p,
      vx:(train.v||0)*ux+kick*uz,vz:(train.v||0)*uz-kick*ux,vy:Math.abs(kick)*.18,
      rollRate:-kick*.32,pitchRate:0,half:train.isLRT?6:6.8,
      trackX:x,trackZ:z,deck:y,ux,uz,length,
      coupler:prev ? {rest:Math.hypot(x-prev.x,y-prev.y,z-prev.z),broken:false} : null};
  }
}

function couple(a,b,dt){
  const link=b.coupler;
  if(!link || link.broken) return;
  if(!a || a.absorbed || b.absorbed || a.capturedBy!=null || b.capturedBy!=null){
    link.broken=true; return;
  }
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const d=Math.hypot(dx,dy,dz);
  if(d<1e-6) return;
  const stretch=d-link.rest;
  const rate=((b.vx-a.vx)*dx+(b.vy-a.vy)*dy+(b.vz-a.vz)*dz)/d;
  const force=1.8e6*Math.sign(stretch)*Math.max(0,Math.abs(stretch)-.06)+1.6e5*rate;
  if(force>1.35e6 || Math.abs(stretch)>.95){link.broken=true;return;}
  const impulse=Math.max(-1.35e6,force)*dt/d;
  const l=impulse/a.massKg,r=impulse/b.massKg;
  a.vx+=dx*l; a.vy+=dy*l; a.vz+=dz*l;
  b.vx-=dx*r; b.vy-=dy*r; b.vz-=dz*r;
}

export function stepConsist(cars,dt,ground,missing,tick){
  for(let i=1;i<cars.length;i++){
    const b=cars[i],a=cars[i-1];
    if(b?.physical && b.coupler && !b.coupler.broken) couple(a,b,dt);
  }
  for(const k of cars){
    if(!k?.physical || k.absorbed || k.capturedBy!=null || k._touchTick===tick) continue;
    k.x+=k.vx*dt; k.y+=k.vy*dt; k.z+=k.vz*dt;
    k.vy-=9.81*dt;
    k.pitch+=k.pitchRate*dt;
    k.roll+=k.rollRate*dt;
    const cross=Math.abs((k.x-k.trackX)*k.uz-(k.z-k.trackZ)*k.ux);
    let contacts=0;
    for(const sign of [-1,1]){
      const arm=sign*k.half;
      const x=k.x+k.ux*arm,z=k.z+k.uz*arm;
      const onDeck=cross<2 && k.y>k.deck-1 && !missing(x,k.deck-.4,z);
      const floor=ground(x,z)+.22;
      const base=onDeck ? Math.max(floor,k.deck) : floor;
      const clearance=1.45*Math.abs(Math.sin(k.roll))+1.6*(1-Math.cos(k.roll));
      const depth=base+clearance-k.y-arm*Math.sin(k.pitch);
      if(depth<0) continue;
      contacts++;
      const invI=12/(k.length*k.length);
      const approach=k.vy+k.pitchRate*arm;
      const impulse=Math.max(0,Math.min(15,depth*16)-approach)/(1+arm*arm*invI);
      k.vy+=impulse;
      k.pitchRate+=arm*impulse*invI;
    }
    if(contacts){
      const drag=Math.max(0,1-4.4*dt/Math.max(.001,Math.hypot(k.vx,k.vz)));
      k.vx*=drag; k.vz*=drag;
      k.pitchRate*=Math.exp(-3*dt);
      k.rollRate=(k.rollRate-4*Math.sin(4*k.roll)*dt)*Math.exp(-2*dt);
    }
    k._settled=contacts===2 && Math.hypot(k.vx,k.vy,k.vz,k.pitchRate,k.rollRate)<.05;
  }
}
