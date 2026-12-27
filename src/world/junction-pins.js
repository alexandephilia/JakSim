export const roadPointKey=([x,z])=>`${x},${z}`;

// Canonical ways and their core fragments must match the reviewed geometry.
// Keep the two long halves individually addressable for downstream owners.
const seam=[
  ['w1041017508',[-2370,-1921,-2354,-1912],[-2371,-1921,-2354,-1912]],
  ['w1041017508_w0',[-2424,-1951,-2371,-1921,-2370,-1920],[-2424,-1951,-2371,-1921]],
  ['w1041112683',[-2339,-1961,-2370,-1922],[-2339,-1961,-2371,-1921]],
  ['w1041112683_w0',[-2370,-1922,-2371,-1921],null],
  ['w1041112684',[-2374,-1817,-2371,-1921],[-2374,-1817,-2371,-1921]],
];
export function reconcilePrivateSeam(roads,q){
  if(q!==.5)return roads;
  const patches=new Map(seam.map(([id,before,after])=>[id,{before,after}]));
  const matched=new Set();
  for(const r of roads){
    const patch=patches.get(r.id);
    if(!patch)continue;
    if(matched.has(r.id) || r.c!=='service' || !groundMotorWay(r) || r.o!==0 ||
      (r.id.endsWith('_w0')?r.access!=null:r.access!=='private') ||
      r.p?.length!==patch.before.length || !patch.before.every((v,i)=>r.p[i]===v))return roads;
    matched.add(r.id);
  }
  if(matched.size!==patches.size)return roads;
  const result=[];
  for(const r of roads){
    const patch=patches.get(r.id);
    if(!patch)result.push(r);
    else if(patch.after)result.push({...r,p:patch.after.slice(),access:'private',_pts:undefined});
  }
  return result;
}

export function groundMotorWay(r){
  return /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|busway|living_street|service)(?:_link)?$/.test(r.c)
    && !(r.br || r.tn || r.tunnel || r.tu || r.underpass || r.y || r.rp || r.psg || r.covered || Number(r.ly??r.layer??0));
}

// Source vertices are intentional anchors. Never join an unsplit crossing
// or count a duplicate trace twice toward the number of physical arms.
export function junctionPins(roads,q,skip=()=>false){
  const neighbors=new Map(),interior=new Set(),pins=new Set();
  for(const r of roads){
    if(!groundMotorWay(r) || !r.p || skip(r))continue;
    const p=r.p;
    let prev;
    for(let i=0;i<p.length;i+=2){
      const key=`${p[i]*q},${p[i+1]*q}`;
      if(i && i+2<p.length)interior.add(key);
      if(!neighbors.has(key))neighbors.set(key,new Set());
      if(prev && prev!==key){
        neighbors.get(prev).add(key);
        neighbors.get(key).add(prev);
      }
      prev=key;
    }
  }
  for(const key of interior)if(neighbors.get(key).size>=3)pins.add(key);
  return pins;
}

export function junctionArms(points,pins){
  const pairs=[[0,1],[points.length-1,points.length-2]];
  if(pins)for(let i=1;i<points.length-1;i++){
    if(pins.has(roadPointKey(points[i])))pairs.push([i,i-1],[i,i+1]);
  }
  return pairs;
}

// Short connectors must meet the accepted road graph at both
// ends. A second short stub or a road on another deck cannot vouch for it.
export function supportedGates(roads,short){
  const ends=new Set();
  for(const {pl} of short){
    ends.add(roadPointKey(pl.p[0]));
    ends.add(roadPointKey(pl.p.at(-1)));
  }
  const publicEnds=new Set(),privateInteriors=new Set(),tertiaryInteriors=new Set();
  for(const {r,pl,yfn} of roads){
    if(yfn || !groundMotorWay(r) || (r.c!=='service' && r.c!=='tertiary') || r.o || r.accessConditional)continue;
    for(let i=0;i<pl.p.length;i++){
      const key=roadPointKey(pl.p[i]);
      if(!ends.has(key))continue;
      if(r.c==='tertiary'){
        if(i>0 && i<pl.p.length-1 && !r.access && !r.motorcar && !r.motor_vehicle && !r.vehicle)
          tertiaryInteriors.add(key);
      }else if(i===0 || i===pl.p.length-1){
        if(!r.access && !r.motorcar && !r.motor_vehicle && !r.vehicle)publicEnds.add(key);
      }else if(r.access==='private')privateInteriors.add(key);
    }
  }
  return short.filter(({r,pl,yfn})=>{
    if(yfn || !groundMotorWay(r) || (r.access!=null && r.access!=='private') || r.c!=='service' ||
       pl.L<2.2 || pl.L>=7.5 || r.w<2.6)return false;
    const a=roadPointKey(pl.p[0]),b=roadPointKey(pl.p.at(-1));
    if(a===b || r.o || r.accessConditional || r.motorcar || r.motor_vehicle || r.vehicle)return false;
    if(r.access==null){
      // Both snapshots show this spur. Other short public links await review.
      return r.id==='w1105574802' && pl.p.length===2 && r.w===3.5 && r.ln===1 &&
        !r.motorcycle && !r.bus && !r.hgv && !r.psv &&
        a==='-4276,2822' && b==='-4273,2823.5' && tertiaryInteriors.has(a) && publicEnds.has(b);
    }
    return (publicEnds.has(a) && privateInteriors.has(b)) ||
      (publicEnds.has(b) && privateInteriors.has(a));
  });
}
