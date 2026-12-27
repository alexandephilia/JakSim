import fs from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {classifyOsmBuildings,scanLandmarkOwnershipAndRuntimeCost} from './audit-osm-quarantine.mjs';
import {compileCorridors,corridorAudit,partitionPavement} from './world-compiler/corridors.mjs';
import {topology} from './world-compiler/curation.mjs';

const args=process.argv.slice(2);
const variant=args.includes('--canonical')?'canonical':'core';
const suffix=variant==='core'?'':`-${variant}`;
const root='.cache/world-review/';
const file=name=>`${root}${name}${suffix}.json.gz`;
const load=name=>JSON.parse(gunzipSync(fs.readFileSync(file(name))));
const flag=args.indexOf('--inspect');
if(flag>=0 && !args[flag+1]) throw Error('Expected source ID');
execFileSync(process.execPath,['scripts/compile-parcels.mjs','--candidate','--if-stale',
  ...(suffix?['--canonical']:[])],{stdio:['ignore','ignore','inherit']});
const world=load('world'), coverage=load('coverage');
const buildings=world.filter(r=>r.k==='b'), roads=world.filter(r=>r.k==='r');
const {verifiedIds,curatedCleanupIds}=scanLandmarkOwnershipAndRuntimeCost(world);
const sem='public/compiled/sim-semantics.json';
const corroboratedIds=new Set(fs.existsSync(sem)?Object.keys(JSON.parse(fs.readFileSync(sem)).buildingsById??{}):[]);
const decisions=new Map(), counts={};
classifyOsmBuildings({buildings,roads,verifiedIds,curatedCleanupIds,corroboratedIds,
  coordScale:world[0].q,skipHeld:true,onDecision:(b,status,reason,ref)=>{
    if(decisions.has(b)) throw Error(`Repeated classification: ${b.id}`);
    decisions.set(b,{status,reason,ref});
    counts[status]=(counts[status]??0)+1;
  }});
if(decisions.size!==buildings.length || coverage.revisions.length!==world.length)
  throw Error('Incomplete curation inventory');
const graph=topology(world);
const inventory=[];
for(const [index,row] of world.entries()) {
  if(row.id==null) continue;
  const item={index,k:row.k,id:row.id,expected:coverage.revisions[index],...decisions.get(row)};
  inventory.push(item);
  if(flag>=0 && item.id===args[flag+1]) console.log(JSON.stringify({...item,q:world[0].q,row}));
}
if(flag>=0 && !inventory.some(i=>i.id===args[flag+1])) throw Error('Unknown candidate ID');
const report={variant,entities:inventory.length,buildings:buildings.length,counts,
  roads:roads.length,exactCopiesRemoved:coverage.rejected.filter(r=>r.reason==='exact-road-copy').length,
  vertices:graph.nodes.length,segments:graph.edges.length,sharedSegments:graph.overlaps.length,
  separatedCoordinates:graph.separated.length,turns:graph.turns.length,
  unresolvedTurns:graph.turns.filter(t=>t.unresolved).length};
const atlas=compileCorridors(graph);
const audit=corridorAudit(world,inventory,graph,atlas);
report.scheduled=graph.turns.filter(t=>t.schedule && !t.unresolved).length;
report.viaWayPaths=graph.turns.filter(t=>t.path && !t.unresolved).length;
report.surfaces=atlas.surfaces.length;
report.junctionPatches=atlas.junctions.length;
report.overlap=audit.report;
report.pavement=partitionPavement(graph,atlas);
report.narrowWalkOnly=atlas.lanes.filter((s,i)=>s.foot && !s.types.length && graph.ways[i].w>0 &&
  graph.ways[i].w<1.25 && !['footway','pedestrian','path','steps','cycleway'].includes(graph.ways[i].c)).length;
if(flag>=0)for(const review of audit.reviews)if(review.id===args[flag+1])console.log(JSON.stringify(review));
// Keep the review data in a single snapshot, including its own source
// geometry. Never mix live atlas indices with pending candidate indices.
const dest=file('curation'),tmp=dest+'.'+process.pid+'.tmp';
try {
  fs.writeFileSync(tmp,gzipSync(JSON.stringify({report,inventory,graph,atlas,audit,
    q:world[0].q,footprints:audit.reviews.map(i=>world[i.index].r)})));
  fs.renameSync(tmp,dest);
}finally{fs.rmSync(tmp,{force:true});}
console.log(JSON.stringify(report));
