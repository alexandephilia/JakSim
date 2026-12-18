import * as THREE from 'three';
import { pointInRing,distToRingBoundary } from '../arch/tectonic-kernel.js';

export const TC_PARKING_OPENINGS=Object.freeze([
  {id:'north-lower', tracks:[[-1254.7,1158.4],[-1254.7,1173],[-1254.7,1188]], half:4.9, clear:3.45},
  {id:'west-service', tracks:[[-1379,1232],[-1368,1232.5],[-1356,1226.0]],half:3.3,clear:4.15},
  {id:'southeast-service', tracks:[[-1071.5,1292],[-1089.5,1288],[-1104,1285.0]],half:3.50,clear:4.15},
  {id:'east-service', tracks:[[-1055,1202.5],[-1066,1202],[-1076,1201]],half:3.00,clear:4.15},
  {id:'ne-service', tracks:[[-1084.5,1158],[-1085,1164.5],[-1086,1171.0]],half:3.0,clear:4.2},
]);
// Adjacent branches of the ramp are interpreted from the visible parking
// frames. This partial ramp is a scenic ground-to-first-landing transition,
// not an invented public connection into upper private parking or Cosmo.
export const TC_N_DECK=[
  [-1286.3,1154.2,.40],[-1276.4,1157.2,1.45],[-1266.3,1160.2,2.65],
  [-1255.7,1163.1,3.65],[-1244.1,1164.4,3.65],[-1236.25,1165.02,3.65],
];
export const TC_W_RAMP=[
  [-1369,1232.6,.35],[-1364.5,1230.6,.43],[-1358.5,1227.4,1.03],
  [-1352.5,1224.1,1.74],[-1345.7,1220.4,2.51],[-1339.4,1217,3.21],[-1335.5,1214.9,3.22],
];
// Aerial crown centres. The north strip is a genuine belt, not evenly
// scattered palm trees. South follows the garden edge, not the open lawn.
export const TC_CONTEXT_TREES=[
  [-1308.1,1096.3,.80],[-1292.8,1101.2,.90],[-1280.0,1109.0,.94],[-1268.4,1113.55,.95],
  [-1259,1118.65,.90],[-1246.0,1121.45,.91],[-1235.7,1124.8,.92],[-1226.2,1126.45,.84],
  [-1216.1,1128.9,.86],[-1206.4,1129.8,.93],[-1195.8,1130.9,.86],[-1184.65,1133.4,.99],
  [-1174,1134.2,.88],[-1164.3,1135.7,.88],[-1154.3,1136.95,.83],
  [-1365.1,1327.7,.82],[-1347.6,1331.3,.88],[-1327.4,1320.7,.76],
  [-1099.7,1336.0,.76],[-1103.3,1343.9,.85],[-1110.7,1348.1,.83],[-1127.0,1346.0,.81],
  [-1141.9,1345.1,.82],[-1151.7,1343.4,.87],[-1068.5,1331.9,.9],
];
const guide = (x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
};
export function tcParkingOpening(x,z,margin=0){
  return TC_PARKING_OPENINGS.find(({tracks,half})=>tracks.slice(1).some((p,i)=>guide(x,z,tracks[i],p)<half+margin));
}
const roadDist=(ctx,x,z)=>ctx.roadIntel?.minGroundEdgeClearance(x,z,{driveOnly:true,maxDist:22})??99;
function fitStrip(r,width) {
  const l=r.slice(1).map(([x,z],i)=>{const dx=x-r[i][0],dz=z-r[i][1],s=Math.hypot(dx,dz);return [-dz/s,dx/s];});
  const side=d=>r.map(([x,z],i)=>{
    const a=l[Math.max(0,i-1)],b=l[Math.min(i,l.length-1)],m=d/(1+a[0]*b[0]+a[1]*b[1]);
    return [x+m*(a[0]+b[0]),z+m*(a[1]+b[1])];
  });
  return [...side(width/2),...side(-width/2).reverse()];
}
function kit(ctx,fid,m){
  const {LK,LMK}=ctx;
  const put=(mat,g,role)=>LMK.put(mat,g,fid,{keepMacro:true,owner:'thamrin-city-parcel',role});
  const slab=(r,a,b,mat,role)=>put(mat,LK.ext([r],a,b),role);
  const line=(a,b,w,h,y,mat,role,off=0)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    const f=LK.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx));
    put(mat,LK.box(f,0,off,y,l,h,w),role);
  };
  const profile=(r,w,depth,mat,role,off=0)=>{
    for(let i=1;i<r.length;i++){
      const a=r[i-1],b=r[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),t=Math.atan2(dz,dx);
      const g=new THREE.BoxGeometry(l+.025,depth,w);
      const p=g.attributes.position;
      for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+p.getX(j)/l*(b[2]-a[2]));
      g.computeVertexNormals();
      put(mat,g.rotateY(-t).translate((a[0]+b[0])/2-Math.sin(t)*off,(a[2]+b[2]-depth)/2,(a[1]+b[1])/2+Math.cos(t)*off),role);
    }
  };
  return {LK,put,slab,line,profile};
}
// Segmented shell, real openings. A solid inset glass volume would still
// block every mouth even if the decorative fascia looked open.
export function buildTcGroundShell(ctx,{ring,fid},m){
  const {LK,put,line,profile}=kit(ctx,fid,m);
  for(const e of LK.edges(ring,.65)){
    const n=Math.ceil(e.l/.29);
    const open=u=>{
      const p=e.fr.P(u,0);
      return tcParkingOpening(...p,.03)?.clear??0;
    };
    // Keep vertices at ring joints; fill intervals distinctly rather than
    // laying overlapping tiles/plinth strips along the metre-long perimeter.
    const segs=[];
    let lo=0,clear=open(e.l/2/n);
    for(let i=1;i<=n;i++){
      const next=i<n?open(e.l*(i+.5)/n):null;
      if(clear!==next){segs.push([lo,e.l*i/n,clear]);clear=next;lo=e.l*i/n;}
    }
    const outA=e.fr.P(e.l/2,.28),sign=pointInRing(...outA,ring)?-1:1;
    for(const [a,b,C] of segs){
      const L=b-a,U=(a+b)/2;if(L<.08)continue;
      if(C){
        put(m.stone,LK.box(e.fr,U,-sign*.05,C+.12,L,7.6-C-.12,.8),'portal-lintel');
        put(m.iron,LK.box(e.fr,U,sign*.37,C,L,.22,.13),'portal-header');
      }else{
        put(m.stone,LK.box(e.fr,U,-sign*.18,-.08,L,1.05,.53),'wall-base');
        put(m.glass,LK.box(e.fr,U,-sign*.43,.97,L,3.94,.13),'wall-infill');
        put(m.cream,LK.box(e.fr,U,-sign*.13,4.91,L,2.69,.56),'wall-header');
        const nS=Math.max(1,Math.round(L/4.3));
        for(let i=0;i<nS;i++){
          const u=a+L*(i+.5)/nS;
          put(m.cream,LK.box(e.fr,u,-sign*.07,.82,Math.min(.38,L*.3),4.31,.51),'wall-pier');
        }
        if(L>1.5)put(m.cream,LK.box(e.fr,U,sign*.17,2.73,L,.117,.13),'wall-crossbar');
      }
    }
  }
  // At the west the mapped line leads to the Cosmo Park ramp, not a
  // through route to the roof. Display only the evidenced first rise.
  profile(TC_W_RAMP,5.25,.29,m.iron,'west-parking-ramp');
  for(const s of [-1,1]){
    profile(TC_W_RAMP.slice(1),.19,.72,m.stone,'ramp-cheek',s*2.62);
    profile(TC_W_RAMP.slice(1).map(([x,z,y])=>[x,z,y+.57]),.22,.34,m.ochre,'parking-cheek-stripe',s*2.62);
  }
  for(const [x,z,y] of TC_W_RAMP.slice(2,-1)){
    const f=LK.frame(x,z,-.50);
    put(m.cream,LK.box(f,0,-3.16,y-1.02,.48,5.98,.55),'ramp-pier');
  }
}
export function buildTcNorthParking(ctx,{ring,fid},m){
  const {LK,put,line,profile,slab}=kit(ctx,fid,m);
  profile(TC_N_DECK,5.06,.29,m.paver,'upper-arrival-drive');
  for(const side of [-1,1]){
    profile(TC_N_DECK.map(([x,z,y])=>[x,z,y+.72]),.22,1.01,m.stone,'arrival-retaining-parapet',2.61*side);
    profile(TC_N_DECK.map(([x,z,y])=>[x,z,y+.75]),.25,.10,m.lightG,'retaining-coping',2.61*side);
  }
  // Photos show a plain white porte-cochère above this slab, on white
  // columns. The thing stretching to the outer road was a floating prop,
  // not the ramp or a verified footbridge.
  const F=LK.frame(-1253.35,1157.2,.148);
  put(m.cream,LK.ext([ring],7.04,7.35),'porte-cochere-roof');
  put(m.lightG,LK.hollowParapet(ring,7.32,7.63,0,.31),'porte-cochere-fascia');
  const P=(u,v)=>F.P(u,v);
  for(const [u,v] of [[-9.5,-3.65],[-4.75,-3.65],[4.75,-3.65],[9.5,-3.65],[-9.5,3.65],[9.5,3.65]]){
    const [x,z]=P(u,v);
    if(roadDist(ctx,x,z)<.62||tcParkingOpening(x,z,.38))continue;
    put(m.cream,LK.box(F,u,v,.19,.44,6.88,.47),'porte-cochere-column');
  }
  // A low traffic separator has construction stripes in the street photo;
  // it is on the split between approach lanes, not a gate across the road.
  const u0=-5.6,v0=-5.15;
  for(let i=0;i<16;i++){
    const u=u0+i*.42,[x,z]=P(u,v0);
    if(roadDist(ctx,x,z)<.32||tcParkingOpening(x,z,.10))continue;
    put(i%2?m.iron:m.ochre,LK.box(F,u,v0,.295,.416,.40,.43),'split-island');
  }
  // The sheltered pedestrian landing joins the glazed retail threshold on
  // the east shoulder; no private roof or cross-traffic link is invented.
  const link=[[-1237.4,1166.2,3.65],[-1237.0,1171.1,3.65],[-1236.6,1175.4,3.65]];
  profile(link,1.82,.22,m.lightG,'arrival-footway-on-deck',0);
}

export function buildTcNeighbor(ctx,b,m,style){
  const {LK,put,slab}=kit(ctx,b.fid,m), R=b.ring;
  const h=style.h, ins=d=>LK.safeInset(R,d);
  const pitch=style.roof==='tile'?1.88:style.roof==='shallow'?1.02:0;
  const fascia=[m.stone,m.cream,m.warm][style.tone];
  const body=ins(.18), massH=h-pitch;
  slab(body,-.09,massH,fascia,'adjacent-volume');
  if(pitch) put(style.roof==='tile'?m.clay:m.metalRoof,LK.polyLimasan(ins(.08),massH,pitch,0,Math.min(5.4,Math.sqrt(R.length)+1.1),4),'adjacent-ridge');
  else {
    const roofMat=(style.roofColor&&m[style.roofColor])||(style.tone===0?m.lightG:m.metalRoof);
    // Preserve dark roof centres and the lighter thin perimeter visible
    // in the aerial image, rather than another blank light-coloured lid.
    slab(ins(.28),h-.235,h+.018,roofMat,'adjacent-roof');
    put(m.stone,LK.hollowParapet(ins(.08),h-.25,h+.22,0,.22),'adjacent-coping');
  }
  const wanted={south:[0,1],north:[0,-1],west:[-1,0],east:[1,0]}[style.side];
  const score=e=>e.l*Math.max(0,e.n[0]*wanted[0]+e.n[1]*wanted[1]);
  const sides=LK.edges(R,2.9).sort((a,b)=>score(b)-score(a));
  const front=sides[0];
  if(!front)return;
  const levels=style.lv;
  // Wide perimeter facades use recessed bands + stone returns. Ruko party
  // walls stay blank; only their public face and back get separate apertures.
  for(const e of sides){
    const primary=e===front, opposite=e.n[0]*wanted[0]+e.n[1]*wanted[1]<-.82;
    if(style.row&&!primary&&!opposite)continue;
    const d=pointInRing(...e.fr.P(e.l/2,.24),R)?-1:1;
    const n=Math.max(1,Math.round(e.l/(style.row?2.0:3.36)));
    const floor=(massH-.30)/levels;
    for(let j=0;j<n;j++){
      const U=e.l*(j+.5)/n,W=Math.min(2.45,e.l/n*(primary?.71:.60));
      for(let y=0;y<levels;y++){
        const fY=y*floor+(y?.73:.59), winH=Math.min(floor-.97,y?1.50:2.11);
        put(m.glass,LK.box(e.fr,U,d*.046,fY,W,winH,.116),'adjacent-glazing');
        put(m.lightG,LK.box(e.fr,U,d*.112,fY-.12,W+.14,.131,.21),'adjacent-sill');
        if(primary&&(!y||style.tone===1)){
          put(fascia,LK.box(e.fr,U,d*.072,fY+winH+.064,W+.27,.16,.30),'adjacent-brow');
          if(y===1&&!style.row)put(m.stone,LK.box(e.fr,U,d*.107,fY+.24,.064,winH-.24,.12),'adjacent-mullion');
        }
      }
    }
    if(!style.row&&e.l>5.8)for(const y of [floor-.19,massH-.40]){
      put(m.stone,LK.box(e.fr,e.l/2,d*.045,y,e.l-.38,.29,.22),'adjacent-return');
    }
  }
  // Approximate entry band in its own parcel; tiny adjacent run stays
  // visually separate from next lot and preserves the service corridor.
  const inset=.095;
  put(m.lightG,LK.box(front.fr,front.l/2,-.41,.13,front.l-2*inset,.21,.84),'shop-entry-edge');
  if (style.row) put(m.metalRoof,LK.box(front.fr,front.l/2,.19,3.05,front.l-.18,.075,.63),'south-shop-eave');
}

const N_GREEN=[
  [[-1282.05,1110.2],[-1273,1112.55],[-1263,1116.8],[-1252.4,1120.4],[-1241.7,1122.35],[-1228.8,1124.9],[-1214.2,1127.45],[-1200,1128.99],[-1187,1131],[-1173.7,1132.4],[-1164.8,1133.86]],
];
const WALK_PIECES=[
  {id:'north-bank-walk',w:1.20,way:[[-1282.5,1109.85],[-1260.2,1117.4],[-1248.6,1121.55],[-1231.0,1124.75],[-1214.4,1127.32],[-1197.0,1129.7],[-1176.1,1132.25]]},
  {id:'sw-plot-walk',w:1.22,way:[[-1381.4,1307.2],[-1373.5,1307.4],[-1364.2,1307.65],[-1350.5,1308.22],[-1332.6,1308.9]]},
  {id:'sw-local-plot-walk',w:.99,way:[[-1366.25,1343.3],[-1357.6,1343.05],[-1347.8,1342.75],[-1338.65,1343.45]]},
  {id:'south-inner-walk',w:1.20,way:[[-1241.4,1297.6],[-1228.1,1299.7],[-1210.1,1302.46],[-1193.6,1305.24],[-1173.7,1308.85],[-1153.0,1312.17],[-1137.7,1315.07]]},
  {id:'canal-wrap-walk',w:1.32,way:[[-1070.1,1297],[-1073.15,1307.85],[-1075.6,1318.3],[-1077.62,1326.9],[-1082.2,1337.72]]},
];
export function buildTcSite(ctx,m){
  const {line,slab}=kit(ctx,-1,m);
  const [x0,x1,z0,z1]=[-1453,-997,1040,1410];
  const q=ctx.Qd??.5;
  const spatial=[];
  function addArea(rec,wet=false){
    for(const r of rec){
      const p=r.r?.[0];
      if(!p||wet&&r.t!=='wa')continue;
      let loX=Infinity,hiX=-Infinity,loZ=Infinity,hiZ=-Infinity;
      for(let i=0;i<p.length;i+=2){
        const x=p[i]*q,z=p[i+1]*q;
        loX=Math.min(loX,x);hiX=Math.max(hiX,x);loZ=Math.min(loZ,z);hiZ=Math.max(hiZ,z);
      }
      if(hiX>x0&&loX<x1&&hiZ>z0&&loZ<z1)spatial.push([loX,hiX,loZ,hiZ,ctx.pts2(p)]);
    }
  }
  addArea(ctx.REC.b);
  addArea(ctx.REC.a||[],true);
  const free=([x,z],ext=0)=>!spatial.some(([a,b,c,d,r])=>
    x>a-ext&&x<b+ext&&z>c-ext&&z<d+ext&&
    (pointInRing(x,z,r)||ext&&distToRingBoundary(x,z,r)<ext));
  const shrubs=[];
  // Sample full-width precinct paths, split at every real driveway and
  // source building outline. Do not add a phantom zebra or curb cut.
  function safeBands(way,w,f,clear=0.10){
    for(let i=1;i<way.length;i++){
      const a=way[i-1],b=way[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.ceil(len/.65);
      const safe=P=>[-.5,0,.5].every(s=>{
        const p=[P[0]-dz/len*w*s,P[1]+dx/len*w*s];
        return free(p)&&roadDist(ctx,...p)>clear&&!tcParkingOpening(...p,.32);
      });
      let start=null;
      const at=j=>[a[0]+dx*j/n,a[1]+dz*j/n];
      for(let j=0;j<n;j++){
        const A=at(j),B=at(j+1),C=at(j+.5);
        if(safe(A)&&safe(C)&&safe(B)){if(!start)start=A;}
        else if(start){if(Math.hypot(A[0]-start[0],A[1]-start[1])>1.1)f(start,A,w);start=null;}
      }
      if(start&&Math.hypot(b[0]-start[0],b[1]-start[1])>1.1)f(start,b,w);
    }
  }
  for(const {id,w,way} of WALK_PIECES)safeBands(way,w,(a,b,w)=>{
    slab(fitStrip([a,b],w),.08,.406,m.lightG,id);
    if(id==='canal-wrap-walk'||id==='sw-plot-walk')line(a,b,.10,.065,.39,m.iron,'edge-drain',w*.41);
  });
  for(const way of N_GREEN)safeBands(way,2.26,(a,b,w)=>{
    slab(fitStrip([a,b],w),.08,.335,m.stone,'north-green-kerb');
    slab(fitStrip([a,b],w-.20),.319,.367,m.leaf,'north-green-bed');
    const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/1.2);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      shrubs.push([a[0]+t*(b[0]-a[0]),.368,a[1]+t*(b[1]-a[1]),t*4.6,.96,.48+j%3*.12,.81,.20,.47,.13,'shrubPucuk']);
    }
  },.24);
  // Sand-coloured raised stone edges on the canal approaches in March 2026.
  // Stop at the bridge and driveway instead of fencing across either.
  const walls=[
    [[-1066.84,1296.35],[-1068.4,1305.1],[-1070.2,1314]],
    [[-1071.15,1321.4],[-1074.65,1332.85],[-1079.95,1340.10]],
  ];
  for(const way of walls)safeBands(way,.46,(a,b,w)=>{
    line(a,b,.40,.92,.26,m.stone,'canal-stone-wall');
    line(a,b,.48,.118,1.18,m.lightG,'canal-stone-coping');
  },.48);
  const arr=(ctx.state.EXTRA_TREES??=[]);
  for(const [i,[x,z,s]] of TC_CONTEXT_TREES.entries())
    if(free([x,z],.9)&&roadDist(ctx,x,z)>1.12&&!tcParkingOpening(x,z,2))
      arr.push([x,z,i%5===4?'beringin':'ketapang_tier',s,i*.713,3]);
  if(shrubs.length)ctx.streetStreamer?.enqueueShrubs?.('tc-block-north',shrubs);
}
