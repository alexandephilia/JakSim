import { difference, union } from 'polyclip-ts';
// World metres (XZ east/south). Aerial reference and uncertainties: docs/research/borobudur-property.md.
export const fromAerial = ([x,y]) => [690+x*.5,-1450+y*.5];
const poly = pts => pts.map(fromAerial);
export const BORO = {
  monument:{x:753.30,z:-1243.40,nx:-Math.cos(.89),nz:-Math.sin(.89),w:5.55},
  pool:{x:895.9,z:-1144.3,l:50,w:17,yaw:1.147},
  hall:poly([[557,283],[664,240],[692,306],[583,350]]),
  // Silhouette of the two asphalt clearings, not their surrounding vegetation, forecourt or public street.
  parking:[poly([[646,450],[677,414],[737,397],[766,461],[783,501],[770,528],[699,561],[679,530]]),
    poly([[721,584],[805,547],[840,534],[892,673],[889,695],[851,702],[746,705],[726,683]])],
  // Individual longitudinal planting strips terminate at the cross aisles. Data remain separate from the traffic graph.
  parkingRows:[[[686,444],[706,500]],[[708,428],[732,486]],[[730,420],[751,478]],[[742,627],[764,688]],[[769,611],[794,682]],[[801,595],[833,675]]].map(poly),
  courts:[{id:'w490040114',centres:[[541,566],[567,560]].map(fromAerial),yaw:-.21},
          {id:'w490035246',centres:[[508,704],[535,698]].map(fromAerial),yaw:-.21}],
  // Lesser fenced court between Musro and the covered sports hall; its sport is not legible from above.
  narrowCourt:poly([[555,638],[575,634],[583,671],[562,675]]),
  garden:[poly([[325,468],[356,453],[375,490],[419,493],[436,456],[492,431],[518,453],[505,498],[475,531],[425,543],[342,563],[326,530]]),
    poly([[493,431],[549,409],[615,395],[645,418],[631,472],[649,531],[616,567],[594,560],[586,526],[522,543],[499,523]]),
    poly([[348,612],[367,607],[389,662],[410,687],[462,685],[472,726],[417,736],[397,717],[363,689]]),
    poly([[653,607],[692,571],[720,566],[726,607],[711,648],[710,694],[659,692]])],
};
export function contains(r,x,z){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function inBox(x,z,cx,cz,a,l,w,p){const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a);return Math.abs(dx*c+dz*s)<=l/2+p&&Math.abs(-dx*s+dz*c)<=w/2+p;}
export function poolOrCourts(x,z,p=0){const q=BORO.pool;
  if(inBox(x,z,q.x,q.z,q.yaw,q.l+5,q.w+6,p))return true;
  if(inBox(x,z,...fromAerial([397,667]),q.yaw,7,7,p))return true;
  return BORO.courts.some(k=>k.centres.some(c=>inBox(x,z,...c,k.yaw,13,27.5,p)))||contains(BORO.narrowCourt,x,z);
}
export function parcelDetails(clear) {
  const bays=[],islands=[],trees=[];
  for(const [a,b] of BORO.parkingRows){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,yaw=Math.atan2(dz,dx);
    for(let t=1;t<l-1;t+=2.55){
      const x=a[0]+t*ux,z=a[1]+t*uz;
      // Sample the full divider, not just its centre. No parking marks in mapped lanes.
      for(const side of [-1,1]){
        const p0=[x-side*uz*1.1,z+side*ux*1.1],p1=[x-side*uz*5.5,z+side*ux*5.5];
        if([p0,p1,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2]].every(([X,Z])=>BORO.parking.some(r=>contains(r,X,Z))&&clear.road(X,Z)>.55&&clear.bld(X,Z)>1))
          bays.push([(p0[0]+p1[0])/2,(p0[1]+p1[1])/2,yaw]);
      }
      if(clear.road(x,z)>2.8&&clear.bld(x,z)>3&&BORO.parking.some(r=>contains(r,x,z)))islands.push([x,z,yaw]);
    }
  }
  let i=0;
  for (const r of BORO.garden) {const X=r.map(p=>p[0]),Z=r.map(p=>p[1]);for(let x=Math.min(...X)+3;x<Math.max(...X);x+=14.7)for(let z=Math.min(...Z)+3;z<Math.max(...Z);z+=15.3){
    const j=++i,tx=x+2.4*Math.sin(j*3.1),tz=z+2*Math.cos(j*1.6);
    if(contains(r,tx,tz)&&!poolOrCourts(tx,tz,4.2)&&clear.bld(tx,tz)>6.2&&clear.road(tx,tz)>5.2)
      trees.push([tx,tz,j%5===0?'palem':j%3===0?'mahoni':'angsana',.72+(j%4)*.05,.9,2]);
  }}
  // Only adjacent actual stripes enclose a bay. Derive the car pose from two real
  // dividers, and test all four corners instead of dropping cars on an arbitrary grid.
  const carBays=[];
  for(const [x,z,a] of bays){const ux=Math.cos(a),uz=Math.sin(a),nx=-uz,nz=ux;
    if(!bays.some(([X,Z])=>Math.hypot(X-x-2.55*ux,Z-z-2.55*uz)<.03))continue;
    const cx=x+1.275*ux,cz=z+1.275*uz;
    if([-.96,.96].every(u=>[-2.16,0,2.16].every(v=>{const X=cx+ux*u+nx*v,Z=cz+uz*u+nz*v;
      return clear.road(X,Z)>.55&&clear.bld(X,Z)>1&&BORO.parking.some(r=>contains(r,X,Z));})))
      carBays.push([cx,cz,Math.atan2(-nz,nx)]);
  }
  return {bays,carBays,islands,trees};
}
export function occupiedParkingBand(x,z){
  if(!BORO.parking.some(r=>contains(r,x,z)))return false;
  for(const [a,b] of BORO.parkingRows){const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    const t=((x-a[0])*dx+(z-a[1])*dz)/L,h=Math.abs((z-a[1])*dx-(x-a[0])*dz)/L;
    if(t>-.8&&t<L+.8&&h>1.05&&h<6.0)return true;}
  return false;
}
export function entranceBed(clear){
 const left=[],right=[];
 for(let i=0;i<=22;i++){const x=750.6+i*.55,mid=-1243.35-.11*(x-753);let lo=Infinity,hi=-Infinity;
   for(let j=-18;j<=18;j++){const z=mid+.18*j;if(clear.road(x,z)>.59){lo=Math.min(lo,z);hi=Math.max(hi,z);}}
   if(hi<=lo)continue;const c=(lo+hi)/2,b=(hi-lo)*.49*Math.min(1,Math.sqrt((i+.1)/3),Math.sqrt((22.1-i)/3));
   left.push([x,c-b]);right.push([x,c+b]);}
 return left.concat(right.reverse());
}


// The mapped building outline includes an arrival canopy. It is a roof outline,
// not permission to fill the actual service lanes below it with a glass podium.
export const ARRIVAL_WAYS = ['w556967373','w1298173498','w1118154435','w578336474','w768396397'];
export function arrivalFootprint(ring, roads,decode) {
  const tubes=[];
  for(const r of roads)if(ARRIVAL_WAYS.includes(r.id)){
    const line=decode(r.p), half=(r.w||3.5)/2+.64;
    for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.04)continue;
      const u=dx/l,v=dz/l,p=(x,z,side,end)=>[x-v*half*side+u*half*end,z+u*half*side+v*half*end];
      // Extending through each joint also covers the mitre interior on acute turns.
      tubes.push([[p(...a,-1,-1),p(...b,-1,1),p(...b,1,1),p(...a,1,-1)]]);
    }
  }
  const open=tubes.length?union(tubes[0],...tubes.slice(1)):null;
  return open?difference([ring],open):[[ring]];
}
