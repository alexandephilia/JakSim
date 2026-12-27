import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildOwnershipIndex,describeBuilding} from './lib/ownership-index.mjs';
import {junctionIndex,armsAt,findTurn,footprintIndex} from './world-compiler/junction-clearance.mjs';

const suffix=process.argv.includes('--canonical')?'-canonical':'';
const file=`.cache/world-review/curation${suffix}.json.gz`;
const data=JSON.parse(gunzipSync(readFileSync(file)));
const pack=name=>JSON.parse(gunzipSync(readFileSync(`.cache/world-review/${name}${suffix}.json.gz`)));
const world=pack('world');
const contact=footprintIndex(data,world,pack('coverage'));
const index=junctionIndex(data,contact);
const bends=process.argv.includes('--bends');
const conflicts=process.argv.includes('--conflicts');
const runtime=process.argv.includes('--runtime');
if(runtime && suffix)throw Error('Runtime comparison requires the core candidate');
const probes=[];
const owners=process.argv.includes('--owners')?buildOwnershipIndex(process.cwd(),{acceptedRecords:world}):null;
const result={variant:data.report.variant,footprints:data.report.buildings,parts:world.filter(r=>r.k==='p').length,bends};
const source=new Map(data.inventory.map(item=>[item.index,item]));
function evidence(hit){
  const r=world[hit.index],s=source.get(hit.index);
  const parent=r.pid??r.siteParent;
  const info={...hit,kind:r.k,expected:s.expected,name:r.n,reason:s.reason,parent,siteRole:r.siteRole,
    multipart:!!r.hp,minHeight:r.mh??null,height:r.h??null};
  if(owners){
    info.ownership=[...new Set([r.id,parent].filter(Boolean))].map(id=>{
      const {own,candidates,registrations,parent:indirect}=describeBuilding(owners,id);
      const location=ref=>ref && `${ref.file}:${ref.line}`;
      return {id,rule:location(own),parentLookup:location(indirect),
        registrations:registrations.map(location),leads:candidates.map(location)};
    });
  }
  return info;
}
const flag=process.argv.indexOf('--inspect');
const inspect=flag>=0?process.argv[flag+1]:null;
if(flag>=0 && !inspect)throw Error('Expected approach way ID');
let inspected=0;
for(const type of ['car','bus','truck','moto']) {
  const counts=result[type]={junctions:0,pairs:0,contained:0,footprintReview:0,alternate:0,refined:0,widerOnly:0,outside:0,needsContinuation:0,partialPavement:0,axial:0};
  counts.multiple=counts.common=counts.partsTouched=counts.raisedOnly=counts.parentOnly=0;
  for(const [node,n] of data.graph.nodes.entries()) {
    if(bends?n.incident.length!==2:n.incident.length<3)continue;
    const local=armsAt(index,node,type);
    if(local.arms.length<(bends?2:3))continue;
    counts.junctions++;
    for(const a of local.arms)for(const b of local.arms) {
      if(a===b || !a.incoming || !b.outgoing)continue;
      const turn=findTurn(local,a,b,type,counts);
      if(turn.contacts){
        if(turn.contacts.length>1)counts.multiple++;
        if(turn.contacts.some(c=>c.fits===turn.fits))counts.common++;
        if(turn.contacts.some(c=>world[c.index].k==='p'))counts.partsTouched++;
        if(turn.contacts.every(c=>world[c.index].mh>0))counts.raisedOnly++;
        if(turn.contacts.every(c=>world[c.index].k==='b' && world[c.index].hp))counts.parentOnly++;
      }
      const from=data.graph.ways[data.graph.edges[a.id].way].id;
      if(runtime && turn.contacts){
        const to=data.graph.ways[data.graph.edges[b.id].way].id;
        probes.push({from,to,type,x:n.x,z:n.z,entry:a.id,exit:b.id,
          incoming:[-a.dx,-a.dz],outgoing:[b.dx,b.dz],
          refs:turn.contacts.filter(c=>c.fits===turn.fits).map(c=>c.id)});
      }
      if((inspect || conflicts) && (!inspect || inspect===from) && (!conflicts || turn.obstacle)) {
        inspected++;
        const to=data.graph.ways[data.graph.edges[b.id].way].id;
        console.log(JSON.stringify({type,from,to,node,x:n.x,z:n.z,entry:a.id,exit:b.id,...turn,
          contacts:turn.contacts?.map(evidence)}));
      }
      counts.pairs++;
      counts[turn.status]++;
      if(turn.factor>1)counts.widerOnly++;
    }
  }
}
if(runtime){
  const {compareRuntime}=await import('./e2e/junction-conflicts.mjs');
  result.runtime=await compareRuntime(probes,process.argv.find(s=>s.startsWith('http')),inspect);
}
if(inspect && !inspected && !conflicts)throw Error(`No eligible approaches for ${inspect}`);
console.log(JSON.stringify(result));
