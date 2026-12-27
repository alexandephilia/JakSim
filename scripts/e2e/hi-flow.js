// Run from a hydrated development tab. No simulation state is changed.
export function observeHI(ctx, seconds=120) {
  const ring=new Set(ctx.EDGES.filter(e=>e._isRoundaboutRing &&
    Math.hypot(e.midX+496,e.midZ-1256)<85));
  if(!ring.size || !Number.isFinite(seconds) || seconds<=0)throw Error('Invalid HI review');
  const started=performance.now(),active=new Map(),seen=new Set(),departed=new Set();
  let worst=null,initial,transitions=0;
  function sample(){
    const now=performance.now();
    let moving=0;
    for(const v of ctx.VEH){
      if(!ring.has(v.e) || v.portal || v._wreck)continue;
      seen.add(v.uid);
      let entry=active.get(v.uid);
      if(entry && entry.edge!==v.e)transitions++;
      if(!entry || entry.edge!==v.e || Math.abs(v.s-entry.s)>1){
        entry={edge:v.e,s:v.s,start:now};
        active.set(v.uid,entry);
      }
      entry.last=now;
      if(v.v>.5)moving++;
      const hold=(now-entry.start)/1000;
      if(!worst || worst.hold<hold)worst={hold,id:v.uid,road:v.e.r.id,note:v.stopEvidence?.note};
    }
    for(const [id,entry] of active)if(entry.last!==now){
      active.delete(id);
      departed.add(id);
    }
    initial??=new Set(active.keys());
    return {elapsed:(now-started)/1000,initial:initial.size,seen:seen.size,
      leftSample:departed.size,initialLeft:[...initial].filter(id=>departed.has(id)).length,
      transitions,present:active.size,moving,worst};
  }
  return new Promise(resolve=>{
    function tick(){
      const result=sample();
      if(result.elapsed>=seconds)resolve(result);
      else setTimeout(tick,500);
    }
    tick();
  });
}
