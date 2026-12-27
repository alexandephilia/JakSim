import {ownerKey} from '../world-review/owner.js';
import {VEH_OBB_DIM} from '../../src/sim/vehicle-spatial-physics.js';

// Validate the serialized review pack against the world that would be promoted.
// Fail on the first mismatch so a corrupt reference cannot generate thousands
// of secondary errors or display another building's evidence.
export function validateReviews(world,coverage,{audit,atlas,graph,footprints}){
  const {reviews,report}=audit;
  if(!Array.isArray(footprints) || footprints.length!==reviews.length)throw Error('Footprint count mismatch');
  const patches=new Map();
  for(const group of [atlas.surfaces,atlas.junctions]){
    for(const s of group){
      const key=ownerKey(s);
      if(patches.has(key))throw Error('Duplicate pavement key '+key);
      patches.set(key,s);
    }
  }
  const seen=new Set();
  let laneIntrusions=0,confirmed=0,additional=0,previous=0,small=0;
  for(const [i,r] of reviews.entries()){
    const row=world[r.index];
    if(!Number.isInteger(r.index)||row?.k!=='b'||row.id!==r.id||seen.has(r.index)||
        !r.expected||r.expected!==coverage.revisions[r.index]||
        JSON.stringify(row.r)!==JSON.stringify(footprints[i]))throw Error('Stale building evidence '+r.id);
    seen.add(r.index);
    if(!Number.isFinite(r.area)||r.area<0||!Number.isFinite(r.fraction)||r.fraction<0||r.fraction>1.000001)
      throw Error('Invalid intersection '+r.id);
    if(r.previous)previous++;
    if(r.area>1e-6){
      if(r.previous)confirmed++;else additional++;
      if(r.area<.5)small++;
      if(!r.owners.length)throw Error('Missing pavement owner '+r.id);
    }else if(!r.previous||r.owners.length)throw Error('Unexplained empty intersection '+r.id);
    const ways=new Set();
    for(const key of r.owners){
      const s=patches.get(key);
      if(!s?.ground||s.kind==='path')throw Error('Wrong surface '+key+' for '+r.id);
      for(const edge of s.edges??[s.edge])ways.add(graph.ways[graph.edges[edge].way].id);
    }
    if(ways.size!==r.ways.length||!r.ways.every(id=>ways.has(id)))throw Error('Wrong road evidence '+r.id);
    if(r.contacts.length)laneIntrusions++;
    for(const hit of r.contacts){
      const edge=graph.edges[hit.edge],spec=atlas.lanes[edge?.way];
      if(!r.owners.includes('e'+hit.edge)||!spec||!spec.offsets.some(d=>d===hit.center||(edge.bidirectional&&-d===hit.center))||
         !hit.modes.length||!hit.modes.every(m=>spec.types.includes(m)&&VEH_OBB_DIM[m])||
         hit.halfWidth!==Math.max(...hit.modes.map(m=>VEH_OBB_DIM[m].hw)))throw Error('Wrong lane evidence '+r.id);
    }
  }
  for(const [key,count] of Object.entries({laneIntrusions,confirmed,additional,previous,small}))
    if(report[key]!==count)throw Error('Review total mismatch '+key);
}
