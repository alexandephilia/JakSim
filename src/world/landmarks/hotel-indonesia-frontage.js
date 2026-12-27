// Site-owned visible surfaces, in metres. No coplanar overlays or render-order tricks.
import { HI_PORTE, HI_LOBBY } from './hotel-indonesia-plan.js';

export function portePanels() {
  const {x0, x1, z0, z1, y}=HI_PORTE, rear=HI_LOBBY.x1-.55, edge=x1-.12, top=y+.55, low=y-.25, high=y+.75;
  const out=[];
  const panel=(m, ...p)=>out.push({m,p});
  const horiz=(m,a,b,c,d,h,up)=>{const p=[[a,h,c],[a,h,d],[b,h,d],[b,h,c]];panel(m,...(up?p:p.reverse()));};
  const end=(m, a,b, bottom, upper,z, south)=>{const p=[[a,bottom,z],[b,bottom,z],[b,upper,z],[a,upper,z]];panel(m,...(south?p:p.reverse()));};
  const xface=(m,x,bottom,upper,east)=>{const p=[[x,bottom,z0],[x,upper,z0],[x,upper,z1],[x,bottom,z1]];panel(m,...(east?p:p.reverse()));};
  horiz('white',rear,edge,z0,z1,top,true);
  // Tessellate soffit around its existing warm panel; no hidden roof skin behind it.
  const a=x0+.6, b=x1-.6, c=z0+.6, d=z1-.6;
  horiz('white',rear,edge,z0,c,y,false); horiz('white',rear,edge,d,z1,y,false);
  horiz('white',rear,a,c,d,y,false); horiz('warmLed',a,b,c,d,y,false); horiz('white',b,edge,c,d,y,false);
  xface('white',rear,y,top,false); xface('dark',x1,low,high,true);
  xface('dark',edge,low,y,false); xface('dark',edge,top,high,false);
  horiz('dark',edge,x1,z0,z1,high,true); horiz('dark',edge,x1,z0,z1,low,false);
  for(const z of [z0,z1]) { end('white',rear,edge,y,top,z,z===z1); end('dark',edge,x1,low,high,z,z===z1); }
  return out;
}

// Packed OSM barrier rows lack way IDs. Match kind, both surveyed endpoints
// and one intermediate vertex, in either orientation; never claim another curb.
export function isKempinskiFrontWall(kind,p) {
  if(kind!=='wall'||p.length<3)return false;
  const near=(a,x,z)=>Math.hypot(a[0]-x,a[1]-z)<.76;
  const a=p[0], b=p.at(-1);
  return ((near(a,-516,1343.5)&&near(b,-569,1259.5))||(near(b,-516,1343.5)&&near(a,-569,1259.5)))&&p.some(v=>near(v,-560,1293.5));
}

// Source: Grand Indonesia's exterior photograph, /assets/source/assets/thumbs/images/about-us/cover_1440_820_facad-kempinski.jpg.webp.
// The cream wall separates the planted hotel frontage from the public walk.
// Profile dimensions are visual estimates; surveyed centerline and openings stay put.
export function frontWallPanels(points,h=1.8) {
  const out=[];
  // One closed end profile, not stacked boxes: weathering plinth, recessed plaster,
  // drip below the coping, bevel into the cap. The back mirrors the street face.
  const hw=.105, pl=.145, cp=.15;
  const sec=[[pl,-.06],[pl,.24],[hw,.28],[hw,h-.16],[cp,h-.145],[cp,h-.055],[cp-.035,h],
    [-(cp-.035),h],[-cp,h-.055],[-cp,h-.145],[-hw,h-.16],[-hw,.28],[-pl,.24],[-pl,-.06]];
  const colors=['plinth','bevel','plaster','drip','capEdge','bevel','coping','bevel','capEdge','drip','plaster','bevel','plinth'];
  const ns=points.slice(1).map(([x,z],i)=>{const dx=x-points[i][0],dz=z-points[i][1],l=Math.hypot(dx,dz);return [dz/l,-dx/l]});
  const cs=points.map(([x,z],i)=>{
    const a=ns[Math.max(i-1,0)],b=ns[Math.min(i,ns.length-1)],den=1+a[0]*b[0]+a[1]*b[1];
    return sec.map(([w,y])=>[x+w*(a[0]+b[0])/den,y,z+w*(a[1]+b[1])/den]);
  });
  for(let i=1;i<cs.length;i++){
    const a=cs[i-1],b=cs[i];
    for(let j=0;j<colors.length;j++)out.push({kind:colors[j],span:i-1,p:[a[j],a[j+1],b[j+1],b[j]]});
  }
  // End caps use the very same profile vertices (no stacked boxes/fighting joins).
  for(const [i,section] of [cs[0],cs.at(-1)].entries())for(let j=0;j<6;j++){
    const p=[section[j],section[j+1],section[12-j],section[13-j]];
    out.push({kind:colors[j],end:i,p:i?p:p.reverse()});
  }
  return out;
}

// The source private roads form a hotel drop-off loop and entrance, not three
// documented perpendicular parking aisles. Do not create stalls, their markings,
// parked-car visuals or reservable simulation slots just because they are narrow.
const arrivalRoads=new Set(['w203858763','w229295072','w489759712']);
export const isKempinskiArrivalRoad=id=>arrivalRoads.has(id);

const wallByWorld=new WeakMap();
// Meter-space oriented car capsule envelope, including the coping and clearance.
// Test the whole open polyline against the locally oriented bay, not just its centre.
// No fallback boundary is invented for worlds that do not have this mapped wall.
export function kempinskiParkingConflict(ctx,x,z,y,l,w,yaw=0) {
  if(y>2||y<-.4||x< -577||x> -508||z<1251||z>1352||!ctx)return false;
  let line=wallByWorld.get(ctx);
  if(!line){
    if(!ctx.DX?.bar?.d || !ctx.pts2)return false;
    line=[];for(const b of ctx.DX.bar.d){
      if(b.k!=='wall')continue;
      const p=ctx.pts2(b.p);
      if(isKempinskiFrontWall(b.k,p)){line=p;break;}
    }
    wallByWorld.set(ctx,line);
  }
  const co=Math.cos(yaw),si=Math.sin(yaw),L=l+.35,W=w+.35;
  const loc=([px,pz])=>[(px-x)*co-(pz-z)*si,(px-x)*si+(pz-z)*co];
  for(let j=1;j<line.length;j++){
    const a=loc(line[j-1]),b=loc(line[j]);let lo=0,hi=1;
    for(const [k,h] of [[0,L],[1,W]]){
      const d=b[k]-a[k];
      if(Math.abs(d)<1e-9){if(Math.abs(a[k])>h){lo=2;break;}continue;}
      const u=(-h-a[k])/d,v=(h-a[k])/d;
      lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
      if(lo>hi)break;
    }
    if(lo<=hi)return true;
  }
  return false;
}
