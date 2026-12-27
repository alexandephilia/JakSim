import {ownerKey} from '../world-review/owner.js';
import {canVehicleUseRoad} from '../../src/sim/vehicle-ledger.js';
import {VEH_OBB_DIM,computePhysicalLaneCount} from '../../src/sim/vehicle-spatial-physics.js';
import {intersection,union,difference} from 'polyclip-ts';
import {roadAccessFor} from '../../src/sim/spatial/road-access-policy.js';
import {isStreetLevel} from './curation.mjs';

const walk=new Set(['footway','pedestrian','steps','path','cycleway']);
const key=(x,z)=>x*1048576+z;
export function surfaceArea(polys){
  let result=0;
  for(const poly of polys)for(let k=0;k<poly.length;k++){
    const p=poly[k];
    let area=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++)area+=p[j][0]*p[i][1]-p[j][1]*p[i][0];
    result+=(k?-1:1)*Math.abs(area)*.5;
  }
  return result;
}
function bounds(p){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const [x,z] of p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  return {x0,x1,z0,z1};
}
function cells(b,fn){
  for(let x=Math.floor(b.x0/32);x<=Math.floor(b.x1/32);x++)
    for(let z=Math.floor(b.z0/32);z<=Math.floor(b.z1/32);z++)fn(key(x,z));
}
const det=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function hull(points){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const half=pts=>{
    const out=[];
    for(const p of pts){
      while(out.length>1 && det(out.at(-2),out.at(-1),p)<=0)out.pop();
      out.push(p);
    }
    out.pop();return out;
  };
  return half(points).concat(half(points.reverse()));
}

// Partition each arm at its approach line. Curves and junctions own the
// region between approach lines. Never join two coincident decks.
export function compileCorridors(graph){
  const {ways,edges,nodes}=graph;
  const surfaces=[],junctions=[],arms=new Map();
  const access=ways.map(w=>({
    car:roadAccessFor(w,'car'),moto:roadAccessFor(w,'moto'),bus:roadAccessFor(w,'bus'),
    foot:roadAccessFor(w,'foot'),emergency:roadAccessFor(w,'emergency')
  }));
  for(let i=0;i<edges.length;i++){
    const e=edges[i],w=ways[e.way],a=nodes[e.a],b=nodes[e.b];
    if(w.c==='construction')continue;
    const length=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
    const path=walk.has(w.c);
    const width=Number(w.w)>0?Number(w.w):path?1.8:5;
    const half=width/2;
    const ground=isStreetLevel(w);
    const kind=path?'path':w.c==='busway'?'busway':'road';
    function end(n,sign){
      const node=nodes[n],trim=node.incident.length>=2?Math.min(half,length*.43):0;
      const x=node.x+sign*dx*trim,z=node.z+sign*dz*trim;
      const left=[x+dz*half,z-dx*half],right=[x-dz*half,z+dx*half];
      if(trim){
        const k=n+':'+kind+':'+ground;
        if(!arms.has(k))arms.set(k,{n,kind,ground,points:[],edges:[]});
        const arm=arms.get(k);
        arm.points.push(left,right);arm.edges.push(i);
      }
      return [left,right];
    }
    const start=end(e.a,1),finish=end(e.b,-1);
    const p=[start[0],finish[0],finish[1],start[1]];
    surfaces.push({edge:i,kind,ground,width,p});
  }
  for(const arm of arms.values()){
    const {n,kind,ground,points,edges:ids}=arm;
    // A walkway ending at a carriageway must not shorten the carriageway.
    const node=nodes[n];
    if(ids.length===1 || hull(points.slice()).length<3){
      const mx=(points[0][0]+points[1][0])/2,mz=(points[0][1]+points[1][1])/2;
      for(const [x,z] of points.slice())points.push([node.x+x-mx,node.z+z-mz]);
    }
    const p=hull(points);
    if(p.length>=3)junctions.push({node:n,kind,ground,edges:ids,p});
  }
  const lanes=ways.map(w=>{
    const width=w.w>0?w.w:5,one=!!w.o,bus=w.c==='busway',toll=/^motorway/.test(w.c);
    const path=walk.has(w.c)||w.c==='construction';
    const alley=w.c==='living_street'||w.c==='service'||(w.c==='residential'&&width<5.2);
    const spec=computePhysicalLaneCount(w.c,width,one,w.ln,alley,width<3.4);
    const shared=!one && width<5.1;
    const offsets=[];
    const types=path?[]:['moto','car','bus','truck','emergency'].filter(t=>
      canVehicleUseRoad(t,width,bus,toll) && roadAccessFor(w,t)!=='closed');
    if(types.length){
      const n=shared?1:Math.min(spec.lanesPerDir,Math.max(1,Math.floor(width/((one?1:2)*(bus?3.05:2.55)))));
      for(let k=0;k<n;k++)offsets.push(shared?0:one?width*(.5-(k+.5)/n):width*.5*(1-(k+.5)/n));
    }
    // Offset is relative to direction of travel (left-hand traffic).
    return {types,offsets,shared,foot:!toll && !bus && w.c!=='construction' && roadAccessFor(w,'foot')!=='closed'};
  });
  return {surfaces,junctions,access,lanes};
}

// On a straight approach the swept body is a strip. Project each
// connected intersection separately so a courtyard between two wings
// cannot invent a lane obstruction. Junction turning arcs need separate QA.
function laneContacts(graph,atlas,s,cut,hits){
  const edge=graph.edges[s.edge], lanes=atlas.lanes[edge.way];
  const a=graph.nodes[edge.a], b=graph.nodes[edge.b];
  const length=Math.hypot(b.x-a.x,b.z-a.z);
  const nx=(b.z-a.z)/length,nz=(a.x-b.x)/length;
  const spans=cut.map(([ring])=>{
    let lo=Infinity,hi=-Infinity;
    for(const [x,z] of ring){
      const d=(x-a.x)*nx+(z-a.z)*nz;
      lo=Math.min(lo,d);hi=Math.max(hi,d);
    }
    return [lo,hi];
  });
  for(const direction of edge.bidirectional && !lanes.shared?[1,-1]:[1]){
    for(const offset of lanes.offsets){
      const center=offset*direction;
      let gap=Infinity;
      for(const [lo,hi] of spans)gap=Math.min(gap,Math.max(0,lo-center,center-hi));
      const modes=lanes.types.filter(t=>VEH_OBB_DIM[t]?.hw>gap+1e-6);
      if(modes.length)hits.push({edge:s.edge,center,modes,halfWidth:Math.max(...modes.map(t=>VEH_OBB_DIM[t].hw))});
    }
  }
}

// Exact polygon area in metres, preserving courtyards, closed endpoint
// caps and overlapping junction arms. Never sum the same asphalt twice.
export function corridorAudit(world,inventory,graph,atlas){
  const q=world[0].q,grid=new Map(),reviews=[],errors=[];
  for(const group of [atlas.surfaces,atlas.junctions])for(const s of group){
    if(!s.ground || s.kind==='path')continue;
    const b=bounds(s.p),entry={s,b};
    cells(b,k=>{
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(entry);
    });
  }
  let checked=0,previous=0,confirmed=0,small=0,additional=0;
  for(const item of inventory){
    if(item.k!=='b')continue;
    const r=world[item.index];
    if(r.mh>0 || r.rf===2 || r.pid || !r.r?.[0]?.length)continue;
    const old=item.reason?.startsWith('road_');
    if(old)previous++;
    checked++;
    const poly=r.r.map(f=>Array.from({length:f.length/2},(_,i)=>[q*f[i*2],q*f[i*2+1]]));
    const box=bounds(poly[0]),near=new Set();
    cells(box,k=>{
      const hits=grid.get(k);
      if(hits)for(const entry of hits){
        const b=entry.b;
        if(b.x0<box.x1 && b.x1>box.x0 && b.z0<box.z1 && b.z1>box.z0)near.add(entry.s);
      }
    });
    const clips=[],ways=new Set(),owners=[],contacts=[];
    try{
      for(const s of near){
        // Separating axis rejection for long diagonal road rectangles.
        if(s.p.some((a,i)=>poly[0].every(p=>det(a,s.p[(i+1)%s.p.length],p)<=0)))continue;
        const cut=intersection(poly,[s.p]);
        if(surfaceArea(cut)<1e-6)continue;
        clips.push(cut);
        owners.push(ownerKey(s));
        if(s.edge!=null)laneContacts(graph,atlas,s,cut,contacts);
        for(const i of s.edges??[s.edge])ways.add(graph.ways[graph.edges[i].way].id);
      }
      const area=clips.length?surfaceArea(clips.length===1?clips[0]:union(...clips)):0;
      if(area<=1e-6 && !old)continue;
      const total=surfaceArea([poly]);
      const fraction=total>0?area/total:0;
      if(old && area>1e-6)confirmed++;
      if(!old)additional++;
      if(area>1e-6 && area<.5)small++;
      reviews.push({index:item.index,id:item.id,expected:item.expected,status:item.status,
        // st is an architectural style code, never a height or station flag.
        name:r.n,buildingType:r.t,
        verticalReview:/^(train_station|station|transportation|bridge|roof|canopy)$/.test(r.t),previous:!!old,ways:[...ways],owners,contacts,area,fraction,
        review:area<=1e-6?'sample-only':area<.5?'edge-touch':fraction>=.25?'deep':'partial'});
    }catch(err){errors.push({id:item.id,index:item.index,reason:err.message});}
  }
  return {report:{checked,previous,confirmed,additional,small,laneIntrusions:reviews.filter(r=>r.contacts.length).length,errors:errors.length},reviews,errors};
}

// Assign one physical pavement owner per point. The routing graph still
// retains every permitted movement, including coincident bus corridors.
// Only clip within a common deck. Ramp gradients need their own 3-D pass.
export function partitionPavement(graph,atlas){
  const grid=new Map(),errors=[];
  const report={checked:0,clipped:0,shared:0,ramps:0,retried:0,errors};
  function separated(a,b){
    for(let i=0;i<a.length;i++){
      const u=a[i],v=a[(i+1)%a.length];
      if(b.every(p=>det(u,v,p)<=1e-8))return true;
    }
    return false;
  }
  function put(s){
    const e=graph.edges[s.edge??s.edges[0]];
    const deck=graph.nodes[s.node??e.a].deck;
    const road=graph.ways[e.way];
    if(road.rp || graph.nodes[e.a].deck!==graph.nodes[e.b].deck){report.ramps++;return;}
    const b=bounds(s.p),near=new Set(),entry={s,b,deck};
    cells(b,k=>{
      let list=grid.get(k);
      if(!list)grid.set(k,list=[]);
      for(const v of list){
        if(v.deck!==deck || v.b.x0>=b.x1 || v.b.z0>=b.z1 || v.b.x1<=b.x0 || v.b.z1<=b.z0)continue;
        near.add(v.s);
      }
      list.push(entry);
    });
    report.checked++;
    const cuts=[];
    for(const other of near){
      if(!separated(s.p,other.p) && !separated(other.p,s.p))cuts.push([other.p]);
    }
    if(!cuts.length)return;
    try{
      try{
        s.pavement=difference([s.p],...cuts);
      }catch{
        // Nearly coincident corners can fail in a multi-polygon sweep.
        // Retry locally using integer millimetres and one clip at a time.
        report.retried++;
        const origin=s.p[0];
        const local=ring=>ring.map(p=>p.map((v,i)=>Math.round((v-origin[i])*1000)));
        let parts=[[local(s.p)]];
        for(const [ring] of cuts)if(parts.length)parts=difference(parts,[local(ring)]);
        s.pavement=parts.map(poly=>poly.map(ring=>ring.map(p=>p.map((v,i)=>origin[i]+v/1000))));
      }
      report.clipped++;
      if(!s.pavement.length)report.shared++;
    }catch(err){
      errors.push({edge:s.edge,node:s.node,message:err.message});
    }
  }
  for(const kind of ['busway','road','path']){
    for(const group of [atlas.junctions,atlas.surfaces])for(const s of group)if(s.kind===kind)put(s);
  }
  return report;
}
