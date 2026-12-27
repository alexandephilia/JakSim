import {chromium} from 'playwright';
import assert from 'node:assert/strict';

// Run in the page so the access checks share the actual traffic graph and clock.
export function matchConflicts(probes,graph=window.__junctionGraph){
  const {EDGES,canUseEdge,plannedTurn,hour,day,pilot}=graph;
  const wanted=new Set(probes.map(p=>p.from)),starts=new Map();
  for(const edge of EDGES){
    const id=edge.r.id;
    if(!wanted.has(id))continue;
    if(!starts.has(id))starts.set(id,[]);
    starts.get(id).push(edge);
  }
  const counts={},details=[];
  for(const probe of probes){
    const {from,to,type,x,z,incoming,outgoing}=probe;
    const tally=counts[type]??={total:0,unmatched:0,ambiguous:0,restricted:0,eligible:0,interior:0};
    tally.total++;
    const matches=[];
    const ground=r=>!(r.br || r.tu || r.tn || r.tunnel || r.underpass || r.rp || r.y || r.ly || r.layer || r.covered || r.psg);
    function aligned(edge,atEnd,dir){
      if(!ground(edge.r))return false;
      const [a,b,dx,dz]=edge.pl.at(atEnd?edge.pl.L:0);
      return Math.hypot(x-a,z-b)<=.75 && dx*dir[0]+dz*dir[1]>=.94;
    }
    for(const edge of starts.get(from)??[]){
      if(from===to && ground(edge.r)){
        const {p,c,L}=edge.pl;
        // A continuous lane can pass the bend without creating a graph node.
        const passes=[];
        for(let i=1;i<p.length;i++){
          const [ax,az]=p[i-1],dx=p[i][0]-ax,dz=p[i][1]-az;
          const length2=dx*dx+dz*dz;
          if(!length2)continue;
          const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/length2));
          const d=Math.hypot(ax+t*dx-x,az+t*dz-z);
          if(d>.75)continue;
          const s=c[i-1]+t*(c[i]-c[i-1]),last=passes.at(-1);
          if(!last || s-last.s>1.5)passes.push({s,d});
          else if(d<last.d)Object.assign(last,{s,d});
        }
        for(const {s,d} of passes){
          if(s<=.75 || L-s<=.75)continue;
          const [, ,ux,uz]=edge.pl.at(Math.max(0,s-2));
          const [, ,vx,vz]=edge.pl.at(Math.min(L,s+2));
          if(ux*incoming[0]+uz*incoming[1]>=.94 && vx*outgoing[0]+vz*outgoing[1]>=.94)
            matches.push({fromEdge:edge.i,toEdge:edge.i,s,d,open:canUseEdge(type,edge)});
        }
      }
      if(!aligned(edge,true,incoming))continue;
      for(const next of edge.out??[]){
        if(next.r.id!==to || !aligned(next,false,outgoing))continue;
        const open=canUseEdge(type,edge) && canUseEdge(type,next,null,edge) &&
          plannedTurn(null,type,edge,next,null,null,plannedTurn.initial(null,edge));
        matches.push({fromEdge:edge.i,toEdge:next.i,open});
      }
    }
    const status=!matches.length?'unmatched':matches.length>1?'ambiguous':matches[0].open?'eligible':'restricted';
    tally[status]++;
    if(status==='eligible' && matches[0].s!=null)tally.interior++;
    details.push({...probe,status,matches});
  }
  return {pilot,hour,day,counts,details};
}

export async function compareRuntime(probes,root='http://127.0.0.1:8387',inspect){
  assert.ok(probes.length,'Missing candidate conflicts');
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  const reports=[];
  try{
    for(const pilot of [0,1]){
      const page=await browser.newPage({viewport:{width:960,height:540}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      try{
        await page.goto(`${root}/?e2e=junction-graph&junctionPilot=${pilot}#cam=316,-730,5.5,0.785,0&t=14`,
          {waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.__junctionGraph?.EDGES?.length>25000,null,{timeout:240000});
        const {details,...report}=await page.evaluate(matchConflicts,probes);
        assert.equal(report.pilot,!!pilot);
        assert.equal(details.length,probes.length);
        assert.deepEqual(errors,[]);
        reports.push(report);
        for(const item of details)if(inspect===item.from)console.log(JSON.stringify({pilot,...item}));
      }finally{await page.close();}
    }
    assert.equal(reports[0].hour,reports[1].hour);
    assert.equal(reports[0].day,reports[1].day);
    return reports;
  }finally{await browser.close();}
}
