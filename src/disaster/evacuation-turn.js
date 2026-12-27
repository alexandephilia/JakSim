// Only override a normal OD leg where at least one legal turn makes
// positive outward progress. Preserve dispatch routes and lane restrictions.
export function evacuationTurn(v, threat, legal, blocked, scratch) {
  if (!threat || threat.quake || threat.hasRadial===false || v._routeOverride || v._wreck) return null;
  const e=v.e;
  e.pl.atInto(e.pl.L,scratch);
  const x=scratch[0],z=scratch[1],dx=x-threat.x,dz=z-threat.z;
  const d=Math.hypot(dx,dz);
  if (!Number.isFinite(d)) return null;
  let best=null,score=0;
  for(const edge of e.out){
    if(edge._cut || !legal(edge)) continue;
    const length=Math.min(65,edge.pl.L);
    edge.pl.atInto(length,scratch);
    const gain=Math.hypot(scratch[0]-threat.x,scratch[1]-threat.z)-d;
    if(gain<=.1 || blocked(edge)) continue;
    const density=(edge._vehCnt||0)*5/Math.max(5,edge.pl.L*edge.lanes.length);
    const value=gain/Math.max(1,length)/(1+density);
    if(value>score){best=edge;score=value;}
  }
  return best;
}
