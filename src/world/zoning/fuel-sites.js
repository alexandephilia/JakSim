// The mapped ring usually describes only the canopy. The renderer and the
// zoning pass must agree on the full operational footprint before streaming.
const stations = {
  pertamina: 'w762105880 w757042422 w762013752 w759648346 w498480777 w759916848 w529396756 w760258359 w761581084 w659696949 w760400332 w761787462 w760615924 w487578120 w761841671',
  shell: 'w1319706058 w1319706064 w1319706062 w1318966800 w1318966798 w1318966802 w1319706046 w1319706055 w1319706051 w1319706053',
  bp: 'w521437857',
  vivo: 'w1317971455 w1317971450',
};
export const stationBrands = new Map(Object.entries(stations).flatMap(([brand,ids]) =>
  ids.split(' ').map(id => [id,brand])));

export function forecourt({canL,canW,roadDist,hasBackBuilding,isHero,through}) {
  if (through) return {apronL:30,backReach:9.5,frontReach:11,apronW:20.5,apronV:-0.75};
  const apronL = canL + (hasBackBuilding ? 22 : 17);
  const reach = isHero ? Math.min(22,Math.max(15,roadDist*0.52)) : Math.min(16,Math.max(8.5,roadDist*0.62));
  const backReach = canW/2 + (hasBackBuilding ? 12.5 : 5.2);
  const frontReach = canW/2 + reach;
  return {apronL,backReach,frontReach,apronW:backReach+frontReach,apronV:(backReach-frontReach)/2};
}

export function tomangStation(toXZ) {
  const [cx,cz] = toXZ(106.80326,-6.17421);
  return {cx,cz,yaw:Math.atan2(-0.520,0.854)+Math.PI,canL:19.5,canW:11.2,
    nIslands:2,hasBackBuilding:true,roadDist:16.5,isHero:true};
}

export function stationPlan(id, ring, roads, centroid) {
  const [cx,cz] = centroid(ring);
  let xx=0, zz=0, xz=0;
  for (const [x,z] of ring) {
    xx+=(x-cx)**2; zz+=(z-cz)**2; xz+=(x-cx)*(z-cz);
  }
  // At Theresia, the covered one-way service aisle runs through the canopy.
  // The nearest public road is diagonal and cannot determine the pump axis.
  const aisle = id==='w759648346' && roads.find(rd=>rd.r?.id==='w759648345')?.pl?.p;
  if (aisle?.length>=2) {
    const [x,z]=aisle[0], [endX,endZ]=aisle.at(-1);
    const yaw=Math.atan2(z-endZ,x-endX);
    const laneV=(z-cz)*Math.cos(yaw)-(x-cx)*Math.sin(yaw);
    if (!(laneV>=3.7 && laneV<=4.7)) throw new Error('Theresia: service aisle changed');
    return {cx,cz,yaw,canL:13.5,canW:16.5,nIslands:2,hasBackBuilding:false,roadDist:11,
      through:{laneV,islands:[0.4,-3.9],source:'w759648345'}};
  }
  const axis = Math.atan2(2*xz,xx-zz)/2;
  const c=Math.cos(axis),s=Math.sin(axis);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for (const [x,z] of ring) {
    const u=(x-cx)*c+(z-cz)*s, v=(z-cz)*c-(x-cx)*s;
    u0=Math.min(u0,u); u1=Math.max(u1,u); v0=Math.min(v0,v); v1=Math.max(v1,v);
  }
  const length=Math.max(u1-u0,v1-v0);
  const canL=Math.max(16.5,Math.min(27,length*0.90));
  const canW=Math.max(10.5,Math.min(15,Math.min(u1-u0,v1-v0)*0.88));
  const brand=stationBrands.get(id);
  const {yaw,roadDist}=id==='w1319706062' ? {yaw:3.105,roadDist:29} : nearestAxis(roads,cx,cz,axis);
  return {cx,cz,yaw,roadDist,canL,canW,nIslands:canW>=12.8?3:2,
    hasBackBuilding:length>=18 || brand==='shell' || brand==='bp'};
}

const main = new Set(['trunk','primary','secondary','tertiary','unclassified']);
function nearestAxis(roads,cx,cz,axis) {
  let yaw=axis,roadDist=Infinity,best=Infinity;
  for (let pass=0;pass<2;pass++) {
    for (const {r,pl} of roads) {
      const p=pl?.p;
      if (!p || !r || r.y || r.underpass || r.c==='motorway' || r.c==='footway' || r.c==='busway') continue;
      if (!pass && (r.c==='service'||r.c==='living_street')) continue;
      const weight=main.has(r.c)?0.42:1;
      for (let i=1;i<p.length;i++) {
        const ax=p[i-1][0], az=p[i-1][1], dx=p[i][0]-ax,dz=p[i][1]-az;
        const l2=dx*dx+dz*dz;
        if (l2<4) continue;
        const t=Math.max(0,Math.min(1,((cx-ax)*dx+(cz-az)*dz)/l2));
        const x=ax+t*dx-cx,z=az+t*dz-cz,d2=x*x+z*z;
        if (d2*weight*weight>=best) continue;
        best=d2*weight*weight;
        roadDist=Math.sqrt(d2);
        yaw=Math.atan2(dz,dx)+(dz*x-dx*z<0?Math.PI:0);
      }
    }
    if (roadDist<75) break;
  }
  return {yaw,roadDist};
}

export function fuelSites(ctx) {
  const sites=new Map();
  if (ctx?.toXZ) sites.set('tomang:31.114.05',tomangStation(ctx.toXZ));
  for (const row of ctx?.REC?.b || []) {
    if (!stationBrands.has(row.id) || sites.has(row.id) || !row.r?.[0]) continue;
    const ring=ctx.orient([ctx.pts2(row.r[0])])[0];
    let roads=ctx.ROADS || [];
    if (row.id==='w759648346') {
      const r=ctx.REC.r.find(r=>r.id==='w759648345');
      if (r?.o===1 && r.covered==='yes') roads=[{r,pl:{p:ctx.pts2(r.p)}}];
    }
    sites.set(row.id,stationPlan(row.id,ring,roads,ctx.centroid));
  }
  return sites;
}
