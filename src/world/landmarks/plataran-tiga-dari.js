import { LANDING_OUTLINES } from './plataran-tiga-dari-plan.js';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { diff, intersection } from 'martinez-polygon-clipping';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';

export const TIGA_DARI_ID='w754513774';
export const PLATARAN_POND_ID='w754513755';
const ROOF_LOCATIONS=Object.freeze([
  // Independently fitted roof silhouettes from the dated orthophoto. One
  // smaller entry lobe, a long oblique hall, and a transverse east hall.
  [-2304.01,4307.11,7.45,5.82,1.36,4.60,3.20],
  [-2287.09,4292.37,12.35,8.15,-.82,5.35,4.85],
  [-2278.78,4273.80,11.18,8.12,.18,5.00,4.40],
]);
const N=48, T=2*Math.PI;
const closed=r=>[...r,r[0]];
const xy=(x,z,a,u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const area=r=>r.reduce((a,[x,z],i)=>{const [xx,zz]=r[(i+1)%r.length];return a+x*zz-z*xx;},0)*.5;

function rayLimit(ring, x,z,dx,dz) {
  let tBest=Infinity;
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],ux=bx-ax,uz=bz-az;
    const d=dx*uz-dz*ux;if(Math.abs(d)<1e-8)continue;
    const t=((ax-x)*uz-(az-z)*ux)/d,u=((ax-x)*dz-(az-z)*dx)/d;
    if(t>0 && u>=0 && u<=1)tBest=Math.min(tBest,t);
  }
  return tBest;
}

export function plataranRoofPlan(ring) {
  return ROOF_LOCATIONS.map(([x,z,major,minor,a,eave,rise])=>{
    const roof=[],walls=[];
    for(let i=0;i<N;i++) {
      const a0=T*i/N,dx=Math.cos(a0),dz=Math.sin(a0);
      // A rounded rectangle transitions to the curved wall, not a circular
      // half sphere. The head profile belongs to the roof, not radial bars.
      const cr=Math.cos(a0-a),sr=Math.sin(a0-a),p=2.45;
      const wanted=1/Math.pow((Math.abs(cr)/major)**p+(Math.abs(sr)/minor)**p,1/p);
      let rr=Math.min(wanted,rayLimit(ring,x,z,dx,dz)-.44);
      for(const [X,Z] of ROOF_LOCATIONS) {
        const d=Math.hypot(X-x,Z-z);
        if(d<.05)continue;
        const v=(dx*(X-x)+dz*(Z-z))/d;
        if(v>0)rr=Math.min(rr,(d*.5-.19)/v);
      }
      if(!Number.isFinite(rr)||rr<1.8)return null;
      roof.push([x+rr*dx,z+rr*dz]);
      walls.push([x+(rr-.61)*dx,z+(rr-.61)*dz]);
    }
    return {x,z,a,eave,rise,roof,walls};
  }).filter(Boolean);
}

const pathClass=/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|busway|service|footway|pedestrian|path|steps|cycleway)(?:_link)?$/;
export function plataranAprons({host,roads,areas,buildings,decode}) {
  let result=LANDING_OUTLINES.map(r=>[closed(r)]);
  // Reject unrelated records in quantized space, before allocating point
  // arrays. Bounds cover both aprons plus the widest local carriageway.
  const q=decode([2,0])[0][0]*.5;
  const xmin=-2370/q,xmax=-2235/q,zmin=4228/q,zmax=4340/q;
  function near(flat) {
    let W=Infinity,E=-Infinity,N=Infinity,S=-Infinity;
    for(let i=0;i<flat.length;i+=2){
      const x=flat[i],z=flat[i+1];
      if(x<W)W=x;if(x>E)E=x;if(z<N)N=z;if(z>S)S=z;
    }
    return W<xmax&&E>xmin&&N<zmax&&S>zmin;
  }
  const cut=r=>{ if(result.length&&r.length>=3)result=diff(result,[[closed(r)]])||[]; };
  cut(host);
  for(const a of areas)
    if(a.t==='wa' && a.r?.[0] && near(a.r[0]))cut(decode(a.r[0]));
  for(const a of buildings)
    if(a.id!==TIGA_DARI_ID && a.r?.[0] && near(a.r[0]))cut(decode(a.r[0]));
  for(const road of roads) {
    if(!road.p||road.y||road.underpass||!pathClass.test(road.c||'')||!near(road.p))continue;
    const pts=decode(road.p);
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[X,Z]=pts[i],nx=X-x,nz=Z-z,l=Math.hypot(nx,nz);
      if(l<.02||Math.min(x,X)>-2235||Math.max(x,X)<-2370||Math.min(z,Z)>4340||Math.max(z,Z)<4228)continue;
      const a=Math.atan2(nz,nx),h=(road.w||3.5)*.5+(road.c==='service'?.67:.19);
      cut([xy(x,z,a,-h,-h),xy(x,z,a,l+h,-h),xy(x,z,a,l+h,h),xy(x,z,a,-h,h)]);
    }
  }
  return result.map(p=>p.map(r=>r.slice(0,-1))).filter(p=>p[0].length>=3&&Math.abs(area(p[0]))>.55);
}

function shellMesh({x,z,eave,rise,roof}) {
  // Closed underside, rounded low eaves and continuous vault. No intersecting
  // box ribs. A narrow closure at the crown avoids degenerate apex triangles.
  const vertices=[],uv=[];
  const profile=[[.98,-.14],[1,0],[.97,.16],[.89,.39],[.75,.65],[.52,.86],[.28,.96],[.12,.99]];
  const r=(i,[s,h])=>[x+(roof[i][0]-x)*s,eave+rise*h,z+(roof[i][1]-z)*s];
  const tri=(a,b,c)=>{ for(const q of[a,b,c]) {vertices.push(...q);uv.push(q[0]*.32,q[2]*.32);} };
  const n=roof.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    tri([x,eave-rise*.14,z],r(i,profile[0]),r(j,profile[0]));
    for(let k=1;k<profile.length;k++){
      const a=r(i,profile[k-1]),b=r(j,profile[k-1]),c=r(i,profile[k]),d=r(j,profile[k]);
      tri(a,c,b);tri(b,c,d);
    }
    tri(r(i,profile.at(-1)),[x,eave+rise,z],r(j,profile.at(-1)));
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function emitTigaDari({ring,roads,areas,buildings,decode,orient,frame,box,ext,put,mats}) {
  const {stone,roof,glass,wood,metal,lighting,apron}=mats;
  const plan=plataranRoofPlan(ring);
  if(plan.length!==3)return;
  // Stone plinth follows the concave OSM host, not an invented 50x28 deck.
  put(stone,ext(orient([ring]),PLINTH_EMBED_Y,.55));
  for(const p of plataranAprons({host:ring,roads,areas,buildings,decode}))
    put(apron,ext(orient(p),.02,.251));
  // Lower southwest flat-roofed connection from the separately mapped
  // Pidari/Langit buildings. Its end follows the oblique original hall plan.
  const clip=[[-2343,4298],[-2313.8,4298],[-2313.8,4322],[-2343,4322]];
  const wing=intersection([[closed(ring)]],[[closed(clip)]])||[];
  for(const polygon of wing){
    const footprint=orient(polygon.map(r=>r.slice(0,-1)));
    put(stone,ext(footprint,.55,3.32));
    put(metal,ext(footprint,3.32,3.65));
  }
  for(const spec of plan){
    const {x,z,eave,walls}=spec;
    put(glass,ext(orient([walls]),.55,eave-.18));
    put(metal,ext(orient([walls]),eave-.39,eave-.14));
    for(let i=0;i<walls.length;i+=2){
      const [X,Z]=walls[i],theta=Math.atan2(Z-z,X-x);
      // Mullions project from the recessed plane without cutting the roof.
      put(wood,box(frame(X,Z,theta),.05,0,.55,.23,eave-.80,.145));
    }
    // Dark lower eave undersides conceal the warm aperture, not oversized
    // amber windows. Roof is one mesh per lobe and closes at the underside.
    const [a,b]=walls.slice(23,25),len=dist(a,b);
    if(len>.2)put(lighting,box(frame((a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.atan2(b[1]-a[1],b[0]-a[0])),0,0,eave-.53,len*.82,.075,.09));
    put(roof,shellMesh(spec));
  }
}
