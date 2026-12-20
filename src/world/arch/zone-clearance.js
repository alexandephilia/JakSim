import { intersection } from 'polyclip-ts';

// Includes diagonal contacts and obstacles wholly contained by a prop.
export function diskHitsRing(x,z,r,points,start=0,count=points.length,flat=false) {
  let inside=false;
  for(let i=0,j=count-1;i<count;j=i++) {
    const a=flat?points[2*(start+j)]:points[j][0], b=flat?points[2*(start+j)+1]:points[j][1];
    const c=flat?points[2*(start+i)]:points[i][0], d=flat?points[2*(start+i)+1]:points[i][1];
    const u=c-a,v=d-b;
    const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
    if ((x-a-u*t)**2+(z-b-v*t)**2<=r*r) return true;
    if ((b>z)!==(d>z) && x<a+(z-b)*u/v) inside=!inside;
  }
  return inside;
}

// Index ground-level envelopes once during road generation. Keep courtyard holes.
export function corridorGuard(buildings,decode) {
  const cells=new Map();
  function visit(x,z,X,Z,fn) {
    for(let i=Math.floor(x/40);i<=Math.floor(X/40);i++)
      for(let j=Math.floor(z/40);j<=Math.floor(Z/40);j++)
        if(fn(i*65536+j)) return true;
    return false;
  }
  for(const b of buildings) {
    if (!b.r?.[0] || b.mh>0 || b.t==='roof' || b.t==='canopy') continue;
    const rings=b.r.map(decode);
    if (rings[0].length<3) continue;
    let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
    for(const [a,c] of rings[0]) {
      x=Math.min(x,a);z=Math.min(z,c);X=Math.max(X,a);Z=Math.max(Z,c);
    }
    if (![x,z,X,Z].every(Number.isFinite)) continue;
    const entry={x,z,X,Z,rings};
    visit(x,z,X,Z,key=>{
      if(!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(entry);
    });
  }
  return (a,b,c,d,width)=>{
    const len=Math.hypot(c-a,d-b);
    if (!(len>0 && width>0) || ![a,b,c,d,width].every(Number.isFinite)) return true;
    const u=(b-d)*width/(2*len),v=(c-a)*width/(2*len);
    const x=Math.min(a,c)-Math.abs(u),X=Math.max(a,c)+Math.abs(u);
    const z=Math.min(b,d)-Math.abs(v),Z=Math.max(b,d)+Math.abs(v);
    const strip=[[[a+u,b+v],[c+u,d+v],[c-u,d-v],[a-u,b-v],[a+u,b+v]]];
    return visit(x,z,X,Z,key=>cells.get(key)?.some(e=>
      e.x<X && e.X>x && e.z<Z && e.Z>z && intersection(e.rings,strip).length>0));
  };
}

// These two legacy access traces clip the east wing and Setneg office.
// Keep every junction fixed. Only move isolated bends and the walk's free end.
export function fitPalaceAccess(road, points, blocked) {
  let from, to;
  if (road.id==='w916231051' && points.length===12 && points[8][0]===-308 && points[8][1]===-1646) {
    from=7; to=10;
  } else if (road.id==='w1223659739' && points.length===2 && points[1][0]===-649 && points[1][1]===-1714) {
    from=to=1;
  } else return points;
  const clear = path => path.every(([x,z],i)=>!i || !blocked(...path[i-1],x,z,road.w+0.2));
  if (clear(points)) return points;
  for (let dx=0.25; dx<=2; dx+=0.25) {
    const path=points.map(([x,z],i)=>[i>=from && i<=to ? x+dx : x,z]);
    if (clear(path)) return path;
  }
  return points;
}
