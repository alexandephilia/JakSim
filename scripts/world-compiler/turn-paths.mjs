import {turnSchedule} from '../../src/sim/spatial/turn-schedule.js';

// Bind each relation to exactly one directed path through its via members.
// A restriction on A -> B -> C must never become a blanket ban on B -> C.
export function bindTurn(rule,byWay,nodes,edges,ways,q){
  const reject=reason=>({...rule,unresolved:true,reviewReason:reason});
  const {unresolved,...base}=rule;
  const schedule=turnSchedule(rule.sourceRules?.['restriction:conditional']);
  if(!rule.kind && !schedule)Object.assign(base,reject('unsupported-rule'));
  if(unresolved && !schedule && (!rule.via?.startsWith('w') || Object.keys(rule.sourceRules??{}).some(k=>k!=='restriction')))
    return reject('missing-evidence');
  if(schedule)Object.assign(base,{kind:schedule.kind,schedule});
  const via=rule.viaMembers??[rule.via];
  const path=via[0]?.startsWith('w')?[rule.from,...via,rule.to]:[rule.from,rule.to];
  if(path.length===2 && (!rule.viaXZ || via.length!==1))return reject('missing-via');
  if(path.some(id=>!byWay.has(id)))return reject('missing-way');
  function matches(e,id){
    const w=ways[e.way];
    return w.id===id || w.sourceWay===id;
  }
  function incident(n,id,incoming){
    return nodes[n].incident.some(i=>{
      const e=edges[i];
      return matches(e,id) && (e.bidirectional || (incoming?e.b:e.a)===n);
    });
  }
  const joints=[];
  for(let k=1;k<path.length;k++){
    const a=path[k-1],b=path[k];
    const shared=[...byWay.get(a)].filter(i=>byWay.get(b).has(i) &&
      (path.length>2 || Math.hypot(nodes[i].x-rule.viaXZ[0],nodes[i].z-rule.viaXZ[1])<=q*Math.SQRT1_2+1e-6));
    const valid=shared.filter(i=>incident(i,a,true)&&incident(i,b,false));
    if(valid.length!==1)return reject(!shared.length?'no-shared-node':valid.length?'ambiguous-node':'wrong-direction');
    joints.push(valid[0]);
  }
  if(path.length===2)return {...base,node:joints[0]};
  const viaEdges=[];
  for(let k=1;k<joints.length;k++){
    const start=joints[k-1],end=joints[k];
    if(start===end)return reject('zero-length-via');
    let found=0,route;
    const visited=new Set(),chain=[];
    function walk(n){
      if(found>1 || visited.has(n))return;
      if(n===end){found++;route=chain.slice();return;}
      visited.add(n);
      for(const i of nodes[n].incident){
        const e=edges[i];
        if(!matches(e,path[k]) || (e.a!==n && !e.bidirectional))continue;
        chain.push(i);walk(e.a===n?e.b:e.a);chain.pop();
      }
      visited.delete(n);
    }
    walk(start);
    if(found!==1)return reject(found?'ambiguous-via':'disconnected-via');
    viaEdges.push(...route);
  }
  return {...base,path,joints,viaEdges};
}
