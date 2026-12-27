// Aircraft are already persistent entries in the atmosphere's flight arrays.
// Store only failed flights, keyed by the same object until city reset.
export function createAircraftResponse(ctx, sim) {
  const pulse = {};
  function expose(a, index, rotor) {
    const {x,z} = a, y = a.yCur ?? a.y;
    if (!Number.isFinite(x+y+z) || sim.ledger.aircraft.has(a)) return;
    sim.field(x,z,pulse,y);
    if (!(pulse.p >= (rotor ? .18 : .26))) return;
    const id = `${rotor ? 'heli' : 'jet'}:${index}`;
    const seed = ((pulse.source?.seed || 0) ^ (rotor ? 0x700 : 0x900) ^ index) >>> 0;
    const vx = rotor ? -(z-a.cz)*a.rx*a.w/a.rz : Math.cos(a.ang)*a.v;
    const vz = rotor ? (x-a.cx)*a.rz*a.w/a.rx : Math.sin(a.ang)*a.v;
    const yaw = Math.atan2(-vz,vx);
    const loss = {id,x,y,z,time:sim.time,source:pulse.source?.id,pressure:pulse.p,fragments:0};
    sim.ledger.aircraft.set(a,loss);
    const size = rotor ? .46 : 1;
    for(let i=0;i<5;i++){
      const wing=i>=3, lateral=wing ? (i===3 ? -1 : 1)*7*size : 0;
      const along=wing ? 0 : (i-1)*8*size;
      const ox=along*Math.cos(yaw)+lateral*Math.sin(yaw);
      const oz=lateral*Math.cos(yaw)-along*Math.sin(yaw);
      if(sim.debris?.spawn?.({
        x:x+ox,y,z:z+oz,angle:yaw,entityId:id,seed:seed+i,
        sx:(wing?3:7)*size,sy:(wing ? .45 : 2.8)*size,sz:(wing?10:3)*size,
        vx:vx+ox*.7+18*pulse.x,vy:-3+i*1.5,vz:vz+oz*.7+18*pulse.z,
        material:'metal',color:wing?0x939da1:0xd7d8d2,
      })) loss.fragments++;
    }
    sim.effects?.billow?.(x,y,z,12*size,pulse.x,pulse.z,pulse.p);
  }
  return function stepAircraft() {
    const jets=ctx.AIR_JETS, helis=ctx.AIR_HELIS;
    if(jets) for(let i=0;i<jets.length;i++) expose(jets[i],i,false);
    if(helis) for(let i=0;i<helis.length;i++) expose(helis[i],i,true);
  };
}
