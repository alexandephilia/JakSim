import {bindTurn} from './turn-paths.mjs';
import {createHash} from 'node:crypto';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(k => [k,canonical(value[k])]));
}

export function revision(row,q) {
  return createHash('sha256').update(JSON.stringify([q,canonical(row)])).digest('hex');
}

export function isStreetLevel(r) {
  return !(r.br || r.tu || r.tn || r.tunnel || r.psg || r.covered || r.underpass ||
    r.rp || Number(r.ly ?? r.layer ?? 0) || r.y);
}

export function streetIncidence(roads,q,drivable) {
  const adjacent=new Map(),positions=new Map();
  for(const r of roads) {
    if(!isStreetLevel(r) || !drivable(r)) continue;
    let prev;
    for(let i=0;i<r.p.length;i+=2) {
      const x=r.p[i]*q,z=r.p[i+1]*q,key=`${x},${z}`;
      if(!adjacent.has(key)) {
        adjacent.set(key,new Set());
        positions.set(key,[x,z]);
      }
      if(prev && prev!==key) {
        adjacent.get(prev).add(key);
        adjacent.get(key).add(prev);
      }
      prev=key;
    }
  }
  const degrees=new Map();
  for(const [key,set] of adjacent) degrees.set(key,set.size);
  return {degrees,positions};
}

function checkRoad(r) {
  if (!Array.isArray(r.p) || r.p.length<4 || r.p.length%2 || !r.p.every(Number.isFinite))
    throw Error(`Invalid road ${r.id}`);
  for(let i=2;i<r.p.length;i+=2)
    if(r.p[i]===r.p[i-2] && r.p[i+1]===r.p[i-1]) throw Error(`Zero length segment ${r.id}`);
}

// Decisions apply to the fused, tagged snapshot before any parcel indices exist.
export function curate(rows,book,variant,reject=()=>{},protectedIds=new Set(),sourceRevisions=new Map()) {
  const q=rows[0]?.q;
  if(!(Number.isFinite(q) && q>0) || book.version!==1 || !Array.isArray(book[variant]))
    throw Error('Invalid curation version, variant or scale');
  const changes=new Map(), seen=new Map(), excluded=[], applied=[];
  for(const d of book[variant]) {
    if(!d?.id || !['r','b','a'].includes(d.k) || !d.reason?.trim() ||
       !/^[0-9a-f]{64}$/.test(d.expected) || !['exclude','reshape','sourcePart'].includes(d.action) ||
       (d.action!=='exclude' && d.k!=='r') ||
       (d.action==='sourcePart' && (!d.source || !d.requires))) throw Error('Invalid curation decision');
    if(changes.has(d.expected)) throw Error(`Duplicate decision ${d.id}`);
    changes.set(d.expected,d);
  }
  const output=[];
  for(const row of rows) {
    if(!['r','b','a'].includes(row.k)) {output.push(row);continue;}
    const hash=revision(row,q);
    if(row.k==='r' && seen.has(hash)) {
      excluded.push([row,'exact-road-copy',{hash}]);
      continue;
    }
    seen.set(hash,row);
    const d=changes.get(hash);
    let next=row;
    if(d) {
      if(d.id!==row.id || d.k!==row.k || applied.includes(d)) throw Error(`Ambiguous decision ${d.id}`);
      if(protectedIds.has(row.id) || row.own || row.lm || row.mon || row.siteRole || row.pid) throw Error(`Protected owner ${row.id}`);
      applied.push(d);
      if(d.action==='exclude') {excluded.push([row,'reviewed-exclusion',d]);continue;}
      next=d.action==='sourcePart'?{...row,sourceWay:d.source}:{...row,p:d.p};
    }
    if(next.k==='r') checkRoad(next);
    sourceRevisions.set(next,hash);
    output.push(next);
  }
  if(applied.length!==changes.size) throw Error('Stale or missing curation target');
  for(const d of applied) {
    if(!d.requires) continue;
    const parent=seen.get(d.requires);
    if(!parent || changes.has(d.requires)) throw Error(`Stale supporting evidence ${d.id}`);
    if(d.action==='sourcePart') {
      const child=seen.get(d.expected);
      const joins=(a,b)=>a.at(-2)===b[0] && a.at(-1)===b[1];
      if(parent.id!==d.source || parent.k!=='r' || parent.o!==child.o || parent.c!==child.c ||
        !(joins(parent.p,child.p) || joins(child.p,parent.p))) throw Error(`Disconnected source part ${d.id}`);
    }
  }
  for(const args of excluded) reject(...args);
  return output;
}

// Coordinates are quantized. Shared vertices are candidates for movement;
// projected crossings and nearby endpoints never create links on their own.
export function topology(rows) {
  const q=rows[0].q, nodes=[], edges=[], ways=[], at=new Map(), byWay=new Map();
  const levels=new Map(), segments=new Map(), overlaps=[];
  for(const r of rows) {
    if(r.k!=='r') continue;
    checkRoad(r);
    const way=ways.length;
    const {p,...tags}=r;
    ways.push({...tags,revision:revision(r,q)});
    let prev;
    const underground=r.tn || r.tunnel || r.underpass || r.tu;
    const level=[underground?'tunnel':r.br?'bridge':'surface',r.ly??r.layer??0,r.y??0].join(':');
    const ramp=Array.isArray(r.rp)?r.rp:r.rp?[1,1]:[0,0];
    for(let i=0;i<p.length;i+=2) {
      const x=p[i]*q,z=p[i+1]*q, pos=`${x},${z}`;
      const groundEnd=(!i && ramp[0]) || (i===p.length-2 && ramp[1]);
      const deck=groundEnd?'surface:0:0':level;
      const key=`${pos}:${deck}`;
      if(!at.has(key)) {
        at.set(key,nodes.length);
        if(!levels.has(pos)) levels.set(pos,[]);
        levels.get(pos).push(nodes.length);
        nodes.push({x,z,deck,incident:[]});
      }
      const n=at.get(key);
      for(const id of r.sourceWay?[r.id,r.sourceWay]:[r.id]) {
        if(!byWay.has(id)) byWay.set(id,new Set());
        byWay.get(id).add(n);
      }
      if(i) {
        const a=r.o===-1?n:prev,b=r.o===-1?prev:n;
        const id=edges.length, pair=a<b?`${a}:${b}`:`${b}:${a}`;
        if(segments.has(pair)) overlaps.push([segments.get(pair),id]);
        else segments.set(pair,id);
        nodes[a].incident.push(id);
        nodes[b].incident.push(id);
        edges.push({a,b,way,bidirectional:!r.o});
      }
      prev=n;
    }
  }
  const turns=(rows.find(r=>r.k==='turnRest')?.d??[]).map(rule=>bindTurn(rule,byWay,nodes,edges,ways,q));
  return {nodes,edges,ways,turns,overlaps,separated:[...levels.values()].filter(v=>v.length>1)};
}
