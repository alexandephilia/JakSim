import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const root=process.argv.slice(2).find(arg=>arg.startsWith('http'))??'http://127.0.0.1:8387';
const modes=['car','moto','bus','truck'];
let anchors;
const graphOnly=process.argv.includes('--graph-only');
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:[`--use-angle=${process.env.JAKSIM_ANGLE??'metal'}`,'--enable-gpu','--ignore-gpu-blocklist']});
async function measure(pilot){
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180));});
  page.on('pageerror',e=>{if(errors.length<4)errors.push(e.message.slice(0,200));});
  try {
    await page.goto(`${root}/?e2e=${graphOnly?'junction-graph':'1'}&junctionPilot=${pilot}#cam=316,-730,5.5,0.785,0&t=14`,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(only=>only?window.__junctionGraph?.EDGES.length:
      window.__bootProfile?.hydratedMs && window.__dio?.EDGES?.length,graphOnly,{timeout:240000});
    if(graphOnly)assert.equal(await page.evaluate(()=>window.__junctionGraph.pilot),!!pilot);
    const stats=await page.evaluate(()=>{
      const edges=(window.__junctionGraph??window.__dio).EDGES;
      const movements=new Set(),roads=new Set();
      let broken=0,deadEnds=0;
      for(const e of edges){
        if(!Number.isFinite(e.pl.L) || !(e.pl.L>0))broken++;
        if(!e.out?.length)deadEnds++;
        const id=e.r.sourceWay??e.r.id;
        if(!id)continue;
        roads.add(id);
        for(const next of e.out??[]){
          const to=next.r.sourceWay??next.r.id;
          if(to && to!==id)movements.add(id+':'+to);
        }
      }
      return {edges:edges.length,roads:roads.size,deadEnds,broken,movements:[...movements]};
    });
    if(graphOnly && !pilot){
      anchors=await page.evaluate(types=>{
        const {EDGES,canUseEdge,plannedTurn}=window.__junctionGraph;
        const id=e=>e.r.sourceWay??e.r.id;
        const rows={};
        for(const e of EDGES)for(const n of e.out??[]){
          if(!id(e)||!id(n)||id(e)===id(n))continue;
          const mask=types.reduce((bits,type,i)=>canUseEdge(type,e) && canUseEdge(type,n,null,e) &&
            plannedTurn(null,type,e,n,null,null,plannedTurn.initial(null,e))?bits|(1<<i):bits,0);
          if(mask)(rows[id(e)+':'+id(n)]??=[]).push([e.rev,n.rev,e.pl.p.at(-1),n.pl.p[0],mask]);
        }
        return rows;
      },modes);
    }
    if(graphOnly && pilot){
      for(const pair of stats.movements)delete anchors[pair];
      const report=await page.evaluate(({anchors,modes})=>{
        const {EDGES,canUseEdge,plannedTurn,hour,day}=window.__junctionGraph;
        const id=e=>e.r.sourceWay??e.r.id;
        const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=3;
        const results=modes.map(()=>({eligible:0,reached:0,unresolved:[]}));
        for(const [pair,rows] of Object.entries(anchors)){
          const [from,to]=pair.split(':');
          const starts=EDGES.filter(e=>id(e)===from);
          for(const [rev,targetRev,end,begin,mask] of rows)modes.forEach((type,i)=>{
            if(!(mask&(1<<i)))return;
            const result=results[i];
            result.eligible++;
            const queue=starts.filter(e=>e.rev===rev && near(e.pl.p.at(-1),end) && canUseEdge(type,e))
              .map(e=>[e,0,plannedTurn.initial(null,e)]);
            const seen=new Map();
            for(const [edge,d,token] of queue){
              const key=token*EDGES.length+edge.i;
              if((seen.get(key)??Infinity)<=d)continue;
              seen.set(key,d);
              for(const next of edge.out??[]){
                if(!canUseEdge(type,next,null,edge)||!plannedTurn(null,type,edge,next,null,null,token))continue;
                const p=edge.pl.p.at(-1),q=next.pl.p[0];
                const distance=d+Math.hypot(p[0]-q[0],p[1]-q[1]);
                if(distance>80)continue;
                if(id(next)===to && next.rev===targetRev && near(q,begin)){
                  result.reached++;
                  return;
                }
                if(distance+next.pl.L<=80)queue.push([next,distance+next.pl.L,plannedTurn.advance(token,edge,next)]);
              }
            }
            result.unresolved.push(pair);
          });
        }
        return {hour,day,pairs:Object.keys(anchors).length,results:Object.fromEntries(modes.map((m,i)=>[m,results[i]]))};
      },{anchors,modes});
      console.log(JSON.stringify(report));
    }
    console.log({...stats,pilot,graphOnly,movements:stats.movements.length,errors});
    assert.ok(stats.movements.length>0);
    assert.equal(stats.broken,0);
    assert.equal(errors.length,0);
    return new Set(stats.movements);
  } catch(e){
    console.error(errors);
    throw e;
  } finally {await page.close();}
}
try {
  const before=await measure(0),after=await measure(1);
  const lost=[...before].filter(m=>!after.has(m));
  const gained=[...after].filter(m=>!before.has(m));
  console.log({lost:lost.length,gained:gained.length,examples:lost.slice(0,6)});
  assert.equal(lost.length,0,'Review every removed directional way pair before promotion');
} finally {await browser.close();}
