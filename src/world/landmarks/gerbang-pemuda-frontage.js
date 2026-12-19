// Gerbang Pemuda, TVRI opposite the Indonesia Arena / Panahan frontage.
// Local compact-atlas XZ metres; SI widths. No rendering or city-wide overrides.
const LOTS = new Set(['w1389275293','w1389275294','w1389275295','w1389275297']);
export const isTvriArrivalLot = id => LOTS.has(id);
const NORTH = new Set(['w121870617','w751463432','w751462759']);
export function gerbangMappedOuterSide(id,x) {
  if (x < -3087 || x > -2804) return 0;
  if (id === 'w18057922') return 1; // increasing z = GBK; decreasing z = median
  return NORTH.has(id) ? -1 : 0; // TVRI side of divided street
}
const HOSTS = new Set(['w1389275312','w1389275313','w1390073982','w496025667','w228377017','w228377018']);
const d2 = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const at = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
function ptSeg(p,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
  return d2(p,at(a,b,t));
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segGap(a,b,c,d) {
  if (cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0) return 0;
  return Math.min(ptSeg(a,c,d),ptSeg(b,c,d),ptSeg(c,a,b),ptSeg(d,a,b));
}
function hitsRing(a,b,r,pad) {
  let inside=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
    const c=r[j],d=r[i];
    if(segGap(a,b,c,d)<=pad)return true;
    if((c[1]>a[1])!==(d[1]>a[1])&&a[0]<(d[0]-c[0])*(a[1]-c[1])/(d[1]-c[1])+c[0])inside=!inside;
  }
  return inside;
}
const local = (x,z) => x>=-3110 && x<=-2854 && z>=3262 && z<=3380;
export function buildTvriFrontage(rec,pts2) {
  const segments=[],lots=[],posts=[],panels=[],trees=[],bays=[];
  // The compact quantizer is atlas-defined. Check bounding boxes before
  // decoding whole ways so new or split access ways are also respected.
  const [[qx,qz]]=pts2([1,1]);
  let walk=null;
  for(const rd of rec.r || []) {
    const p=rd.p;
    if(!p || p.length<4)continue;
    const bb=rd._bb;
    if(bb){if(bb[0]>-2854||bb[2]<-3110||bb[1]>3380||bb[3]<3262)continue;}
    else {
      let nearby=false;
      for(let i=2;i<p.length;i+=2){
        const x0=p[i-2]*qx,z0=p[i-1]*qz,x1=p[i]*qx,z1=p[i+1]*qz;
        if(Math.max(x0,x1)>=-3110 && Math.min(x0,x1)<=-2854 && Math.max(z0,z1)>=3262 && Math.min(z0,z1)<=3380){nearby=true;break;}
      }
      if(!nearby)continue;
    }
    const pts=pts2(p);
    if(rd.id==='w1408594491')walk=pts;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i];
      if(Math.max(a[0],b[0])>=-3110 && Math.min(a[0],b[0])<=-2854 && Math.max(a[1],b[1])>=3262 && Math.min(a[1],b[1])<=3380)
        segments.push({a,b,hw:(rd.w||3.5)*.5});
    }
  }
  for(const area of rec.a||[])if(LOTS.has(area.id) && area.t==='pa' && area.r?.[0])lots.push({id:area.id,r:pts2(area.r[0])});
  const obs=[];
  for(const building of rec.b||[]) {
    const key=building.id;
    if(!HOSTS.has(key))continue;
    if(building.r?.[0])obs.push(pts2(building.r[0]));
  }
  const clear = (a,b,pad) => !segments.some(s=>segGap(a,b,s.a,s.b)<s.hw+pad) && !obs.some(r=>hitsRing(a,b,r,pad));
  const clearParcel=(a,b,pad)=>clear(a,b,pad)&&!lots.some(l=>hitsRing(a,b,l.r,pad));
  // Real rows are narrow, not field-sized lots. Use midpoints of the two short
  // end edges; never align a vehicle to the world grid. Capsule exceeds a
  // typical car body by >=0.3 m in every direction, including both bumpers.
  for(const {id,r} of lots){
    if(r.length!==4)continue;
    const ends=r.map((v,i)=>({len:d2(v,r[(i+1)%4]),m:at(v,r[(i+1)%4],.5)})).sort((a,b)=>a.len-b.len);
    const [a,b]=[ends[0].m,ends[1].m],len=d2(a,b),count=Math.floor(len/8);
    const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let i=0;i<count;i++){
      const t=(i+.5)/count, c=at(a,b,t), start=at(a,b,t-1.62/len),end=at(a,b,t+1.62/len);
      if(!local(...c)||!clear(start,end,1.22))continue;
      if(r.some((p,j)=>segGap(start,end,p,r[(j+1)%4])<1.22))continue;
      bays.push({id,x:c[0],z:c[1],yaw,occupied:i%4!==2});
    }
  }
  if(!walk)return {panels,posts,trees,bays};
  let nextTree=-Infinity;
  for(let i=1;i<walk.length;i++){
    let a=walk[i-1],b=walk[i]; if(b[0]<a[0])[a,b]=[b,a];
    const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz);
    if(dx<1||b[0]<-3083||a[0]>-2911)continue;
    const lo=Math.max(0,(-3083-a[0])/dx),hi=Math.min(1,(-2911-a[0])/dx), n=Math.ceil((hi-lo)*L/3.3);
    const nX=dz/L, nZ=-dx/L;
    const point=(t,off)=>[a[0]+t*dx+nX*off,a[1]+t*dz+nZ*off];
    for(let j=0;j<n;j++){
      const t0=lo+(hi-lo)*j/n,t1=lo+(hi-lo)*(j+1)/n;
      const s=point(t0,2.25),e=point(t1,2.25);
      if(!clearParcel(s,e,.52))continue;
      panels.push({a:s,b:e});
      for(const p of [s,e])if(!posts.some(q=>d2(q,p)<.7))posts.push(p);
      const tree=point((t0+t1)*.5,4.65);
      if(tree[0]>=nextTree && clearParcel(tree,tree,1.43)){ trees.push(tree);nextTree=tree[0]+12; }
    }
  }
  return {panels,posts,trees,bays};
}
