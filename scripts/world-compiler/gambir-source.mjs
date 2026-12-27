const STATION_WAYS=Object.freeze(['w1161060085','w974985618','w1161060086']);
const STATION_FIELDS=Object.freeze(['psg','covered','foot','motor_vehicle']);

function assertGambirBase(raw,pack,baseHash){
  if (pack.schema!==1 || raw[0].gambirNorth || raw[0].gambirStationSource || baseHash!==pack.baseSha256 ||
      JSON.stringify(raw[0].slab)!==JSON.stringify(pack.previousSlab) || !(pack.north<raw[0].slab[1]))
    throw Error('Gambir source/base mismatch: regenerate this variant from its dated OSM input');
}

// Keep the archived district augmentation reproducible, but never apply it
// when compiling the active old-slab atlas.
export function applyGambirSource(raw, pack, baseHash) {
  assertGambirBase(raw,pack,baseHash);
  const rows=new Map(), single=new Map();
  for (const r of raw) if (r.id) rows.set(r.k+':'+r.id,r); else single.set(r.k,r);
  for (const [key,fields] of Object.entries(pack.changes)) {
    const row=rows.get(key); if (!row) throw Error('Gambir change target missing: '+key);
    Object.assign(row,fields);
  }
  for (const r of pack.adds) {
    const key=r.k+':'+r.id;
    if (!r.id || rows.has(key)) throw Error('Gambir duplicate or missing source id: '+key);
    rows.set(key,r);raw.push(r);
  }
  for (const append of Object.values(pack.singletons)) {
    const old=single.get(append.k);
    if (!old) { raw.push(append);continue; }
    for (const [key,values] of Object.entries(append)) {
      if(key==='k')continue;
      if(!Array.isArray(values)) throw Error('Bad Gambir singleton '+append.k+'.'+key);
      (old[key] ||= []).push(...values);
    }
  }
  raw[0].slab=[raw[0].slab[0],pack.north,...raw[0].slab.slice(2)];
  raw[0].gambirNorth={source:pack.source,pbfSHA256:pack.sourceSha256,oldSlab:pack.previousSlab,north:pack.north,
    additions:pack.adds.length,changedExisting:Object.keys(pack.changes).length,heldSeams:pack.holds.length};
  return raw;
}

// The three connected Stasiun Gambir access ways already sit well inside the
// original city. Keep this verified correction without adding any north/seam
// geometry, land use, crossings, transit stops or boundaries from the pack.
export function applyGambirStationSource(raw,pack,baseHash){
  assertGambirBase(raw,pack,baseHash);
  const [x0,z0,x1,z1]=raw[0].slab,q=raw[0].q;
  const live=new Map(raw.filter(r=>r.k==='r' && STATION_WAYS.includes(r.id)).map(r=>[r.id,r]));
  const selected=STATION_WAYS.map(id=>{
    const row=live.get(id), source=pack.changes['r:'+id] || pack.adds.find(r=>r.k==='r' && r.id===id);
    if(!source || (!row && source.id!==id))throw Error('Missing verified Gambir station access way '+id);
    const tags=Object.fromEntries(STATION_FIELDS.filter(k=>source[k]!=null).map(k=>[k,source[k]]));
    const line=row?.p || source.p;
    if(!Array.isArray(line) || line.length<4 || line.length%2 || line.some((v,i)=>
      !Number.isFinite(v) || (i%2 ? v*q<z0 || v*q>z1 : v*q<x0 || v*q>x1)))
      throw Error('Gambir station way exceeds original slab: '+id);
    if(tags.foot!=='yes' || tags.motor_vehicle!=='customers' ||
        (id===STATION_WAYS[1] && (tags.psg!==1 || tags.covered!=='yes')))
      throw Error('Unverified Gambir station mode: '+id);
    return {row,source,tags,line};
  });
  for(let i=0;i<selected.length-1;i++){
    const a=selected[i].line,b=selected[i+1].line;
    if(a.at(-2)!==b[0] || a.at(-1)!==b[1])throw Error('Gambir station approaches are disconnected');
  }
  for(const {row,source,tags} of selected) {
    if(row)Object.assign(row,tags);
    else raw.push({...source,...tags});
  }
  raw[0].gambirStationSource={pbfSHA256:pack.sourceSha256,ways:STATION_WAYS};
  return raw;
}
