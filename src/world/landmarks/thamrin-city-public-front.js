import * as THREE from 'three';
import { pointInRing, distToRingBoundary } from '../arch/tectonic-kernel.js';
import { put3DText } from './text-3d.js';
import { tcParkingOpening } from './thamrin-city-parcels.js';

export const TC_SCHOOL_ID='w155106895';
export const TC_SCHOOL_TITLE='SDN KEBON KACANG 01';
export const TC_SCHOOL_MARKS=Object.freeze(['dki-jakarta','tut-wuri-handayani']);
export const TC_SCHOOL_ADDRESS='JL. M. MASHABI NO. 48 · TANAH ABANG';
const RAYA=[[-1328,1085],[-1310,1105.5],[-1282.5,1115.5],[-1249,1127.5],[-1230.5,1131],[-1176,1138.5],[-1155,1141]];
// Inner/outer survey ribbons bound continuous in-parcel hardscape; do
// not stretch the apron across the public carriageway or ground floor.
export const TC_N_PAVED_APRON=[
  [-1307.42,1130.1],[-1305.42,1117.2],[-1298.5,1124.5],[-1291,1130],
  [-1280.5,1136],[-1271.5,1141],[-1262,1143.5],[-1253,1146],[-1245,1148],
  [-1236.5,1149],[-1227,1147.5],[-1205,1147],[-1190.5,1149.7],
  [-1205.5,1160.5],[-1232.5,1166.5],[-1255,1166],[-1277,1160.5],
  [-1303.5,1145],[-1306,1141],
];
const THRESHOLD=[[-1254.7,1166.4],[-1254.7,1172.9],[-1254.7,1177.9]];
const SE_WALK=[[-1083.1,1350.3],[-1076.8,1335.6],[-1073.9,1325.8],[-1070.7,1310.7],[-1067,1294.1]];
const FALLBACK_BANDS=[{id:'se-public-bank-walk',p:SE_WALK,w:1.32}];
export const TC_SCHOOL_PUBLIC_PLANTS=[
  [-1319.7,1078.0,'angsana',.71,1.6,3],
  [-1308.1,1096.3,'ketapang_tier',.80,.45,3], // supplied by main site when already present
  [-1299.3,1095.5,'angsana',.83,1.1,3],
  [-1284.10,1082.55,'beringin',.67,1.27,3],
  [-1281.0,1090.8,'ketapang_tier',.72,1.1,3],
];
function offsets(points, d){
  const n=points.slice(1).map(([x,z],i)=>{
    const dx=x-points[i][0],dz=z-points[i][1],l=Math.hypot(dx,dz);
    return [-dz/l,dx/l];
  });
  return points.map(([x,z],i)=>{
    const a=n[Math.max(0,i-1)],b=n[Math.min(n.length-1,i)],h=d/(1+a[0]*b[0]+a[1]*b[1]);
    return [x+(a[0]+b[0])*h,z+(a[1]+b[1])*h];
  });
}
function strip(pts,w,off=0){
  return [...offsets(pts,off+w*.5),...offsets(pts,off-w*.5).reverse()];
}
function clearance(ctx,x,z){
  return ctx.roadIntel?.minGroundEdgeClearance(x,z,{driveOnly:true,maxDist:20})??99;
}
function localRings(ctx){
  const box=[-1345,-1050,1033,1365],q=ctx.Qd??.5,out=[];
  for(const a of [...ctx.REC.b,...(ctx.REC.a||[]).filter(r=>r.t==='wa')]){
    const p=a.r?.[0];
    if(!p)continue;
    for(let i=0;i<p.length;i+=2){
      if(p[i]*q>box[0]&&p[i]*q<box[1]&&p[i+1]*q>box[2]&&p[i+1]*q<box[3]){out.push(ctx.pts2(p));break;}
    }
  }
  return out;
}
function walkChain(ctx,p,w,busy,emit,clear=.075){
  const safe=(P,N)=>[-.5,0,.5].every(k=>{
    const X=P[0]+N[0]*w*k,Z=P[1]+N[1]*w*k;
    return clearance(ctx,X,Z)>clear&&!busy(X,Z)&&!tcParkingOpening(X,Z,.38);
  });
  // Accumulate contiguous strips before extruding so segment tails do not
  // stack cap faces or leave a visible sawtooth seam at the bend.
  let run=[];
  for(let i=1;i<p.length;i++){
    const A=p[i-1],B=p[i],dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz);
    const N=[-dz/L,dx/L],n=Math.ceil(L/.47),P=k=>[A[0]+k/n*dx,A[1]+k/n*dz];
    for(let j=0;j<n;j++){
      if(safe(P(j),N)&&safe(P(j+.5),N)&&safe(P(j+1),N)){
        if(!run.length)run=[P(j)];
        if(j===n-1)run.push(P(n));
        else if(!safe(P(j+1.5),N)||!safe(P(j+2),N))run.push(P(j+1));
      } else if(run.length){
        if(run.length>1)emit(run,w);
        run=[];
      }
    }
  }
  if(run.length>1)emit(run,w);
}

// The board visibly carries both insignia in the June 2026 footage.
// It is printed condensed-serif, not a fabricated standalone school badge.
function printedPlate(ctx){
  return ctx.mkCanvasPBR?.(1024,584,'sdnKebonKacang01PublicPlaque',(d)=>{
    d.fillStyle='#e4e7e0';d.fillRect(0,0,1024,584);
    d.strokeStyle='#284b70';d.lineWidth=6;d.strokeRect(18,18,988,548);d.lineWidth=2;d.strokeRect(28,28,968,528);
    d.beginPath();d.moveTo(38,202);d.lineTo(986,202);d.stroke();
    d.textAlign='center';d.textBaseline='middle';d.fillStyle='#30587c';
    d.font='600 32px Arial';d.fillText('PEMERINTAH PROVINSI DAERAH KHUSUS IBUKOTA JAKARTA',512,106,772);
    d.font='600 35px Arial';d.fillText('DINAS PENDIDIKAN DASAR',512,152);
    d.font='700 163px "Times New Roman", serif';d.fillText(TC_SCHOOL_TITLE,512,335,935);
    d.font='24px Arial';d.fillText(TC_SCHOOL_ADDRESS,512,493);
  },{roughness:.73,metalness:0});
}
export function buildTcSchoolExterior(ctx,b,m,loadMark){
  const {LK,LMK}=ctx,{fid,ring}=b;
  const put=(mat,g,role)=>LMK.put(mat,g,fid,{keepMacro:true,owner:'sdn-kebon-kacang-01-exterior',role});
  const safe=d=>LK.safeInset(ring,d);
  const base=.37,eave=7.18;
  put(m.stone,LK.ext([safe(.12)],-.08,base),'school-stone-course');
  put(m.schoolWall,LK.ext([safe(.26)],base,eave),'school-two-storey-shell');
  put(m.schoolTrim,LK.ext([safe(.08)],eave-.27,eave+.05),'school-painted-eave');
  put(m.rust,LK.polyLimasan(safe(.11),eave,2.74,0,5.9,4),'school-terracotta-hip');
  const sides=LK.edges(ring,9);
  const front=sides.filter(e=>e.n[1]>.68).sort((a,b)=>b.l-a.l)[0];
  if(!front)return;
  for(const e of sides){
    if(e.n[1]<-.7)continue; // detail only the publicly visible elevations
    const out=pointInRing(...e.fr.P(e.l/2,.22),ring)?-1:1;
    put(m.schoolTrim,LK.box(e.fr,e.l/2,out*.05,3.62,e.l-.35,.28,.46),'school-band');
    const n=Math.ceil(e.l/3.38);
    for(let j=0;j<n;j++){
      const u=e.l*(j+.5)/n;
      if(e===front&&Math.abs(u-e.l*.49)<1.65)continue;
      for(const y of [1.09,4.35]){
        put(m.schoolTrim,LK.box(e.fr,u,out*.06,y-.12,2.50,1.67,.19),'school-painted-frame');
        put(m.schoolGlass,LK.box(e.fr,u,out*.17,y,2.27,1.42,.094),'school-recess-window');
        put(m.cream,LK.box(e.fr,u,out*.225,y+1.17,2.23,.052,.062),'school-transom');
        for(const off of [-.38,.38])
          put(m.cream,LK.box(e.fr,u+off,out*.224,y,.053,1.40,.060),'school-mullion');
      }
    }
  }
  // Plaque height/support follows the photographed pipe-framed panel.
  // Mount assignment on this public elevation is inferred, not a surveyed gate.
  const q=front.fr,v=pointInRing(...q.P(front.l/2,.23),ring)?-1:1;
  const XZ=q.P(front.l*.49,v*.51),face=LK.frame(...XZ,Math.atan2(front.n[0],front.n[1])*-1);
  const plateW=3.20,plateH=1.76,y=1.15;
  const faceZ=.125;
  put(m.lightG,LK.box(face,0,0,y,plateW,plateH,.20),'school-board-backing');
  for(const s of [-1,1]){
    put(m.cream,LK.box(face,s*(plateW/2-.055),.016,.19,.10,y+plateH-.03,.21),'school-board-frame');
    put(m.cream,LK.box(face,0,.015,y+(s===1?plateH-.088:-.012),plateW,.10,.223),'school-board-frame');
  }
  const plate=printedPlate(ctx);
  if(plate)put(plate,new THREE.PlaneGeometry(plateW-.23,plateH-.16).rotateY(face.ry).translate(...face.P3(0,faceZ,y+plateH*.5)),'school-board-print');
  else {
    const [x,z]=face.P(0,faceZ);
    put3DText({put:(mat,g)=>put(mat,g,'school-board-print')},m.schoolInk,TC_SCHOOL_TITLE,
      x,y+.73,z,face.v[0],face.v[1],.156,.015,fid,.045,.001);
  }
  for(let i=0;i<TC_SCHOOL_MARKS.length;i++){
    const mat=loadMark(TC_SCHOOL_MARKS[i]);
    const geo=new THREE.PlaneGeometry(.35,.315).rotateY(face.ry).translate(...face.P3((i?1:-1)*1.25,faceZ+.018,y+1.468));
    put(mat,geo,'school-board-mark:'+TC_SCHOOL_MARKS[i]);
  }
}
export function buildTcPublicThresholds(ctx,m){
  const {LK,LMK}=ctx,ring=localRings(ctx);
  const put=(mat,g,role)=>LMK.put(mat,g,-1,{keepMacro:true,owner:'thamrin-city-public-front',role});
  const building=(x,z)=>ring.some(r=>pointInRing(x,z,r));
  // Fill dirt/grass holes between the actual paved service ribbons.
  // This supporting level stays below the road tops and below the actual
  // raised separator, without raster overlap or mint patches in lanes.
  put(m.paver,LK.ext([TC_N_PAVED_APRON],.10,.272),'north-paved-forecourt');
  // Walks stay on both sides of the actual public road. Keep the several
  // mapped driveway cuts open; no provision of campus circulation.
  for(const [side,d,w] of [['north',-4.43,1.65],['south',4.49,1.58]]){
    walkChain(ctx,offsets(RAYA,d),w,building,(p,w)=>{
      put(m.lightG,LK.ext([strip(p,w)],.104,.296),'raya-public-walk:'+side);
      put(m.stone,LK.ext([strip(p,.11,-Math.sign(d)*(w/2-.08))],.29,.336),'raya-kerb:'+side);
    });
  }
  for(const {id,p,w} of FALLBACK_BANDS)walkChain(ctx,p,w,building,(r,w)=>{
    put(m.lightG,LK.ext([strip(r,w)],.12,.324),id);
  });
  // Actual approach under the white deck, connected visually to the road
  // ribbon at its documented mouth. Do not extend traffic graph into the
  // unguided interior. Different elevations avoid coplanar road overlaps.
  put(m.paver,LK.ext([[
    [-1258.00,1168.20],[-1257.36,1173.35],[-1257.36,1185.18],
    [-1252.04,1185.18],[-1252.04,1173.35],[-1251.40,1168.20],
  ]],.10,.366),'north-undercroft-threshold');
  // The legacy atlas smoothly bends this road a fraction of a metre
  // differently. Probe the real road edge instead of leaving a hairline
  // of grass or a coplanar asphalt strip under the rollover in one pack.
  const entryY=(ctx.ROADS?.find(rd=>rd.r.id==='w1066399528')?.y0??.308)+.004;
  function lip(x){
    let a=1166.65,b=1168.13;
    if(clearance(ctx,x,a)>0||clearance(ctx,x,b)<0)return 1167.45;
    for(let i=0;i<10;i++){
      const m=(a+b)*.5;if(clearance(ctx,x,m)>-.045)b=m;else a=m;
    }
    return (a+b)*.5;
  }
  const lX=-1258.12,rX=-1251.28,lZ=lip(lX),rZ=lip(rX);
  const wedge=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(lX,entryY,lZ),new THREE.Vector3(-1258.00,.366,1168.21),new THREE.Vector3(-1251.40,.366,1168.21),
    new THREE.Vector3(lX,entryY,lZ),new THREE.Vector3(-1251.40,.366,1168.21),new THREE.Vector3(rX,entryY,rZ),
  ]);
  wedge.computeVertexNormals();
  put(m.paver,wedge,'north-threshold-rollover');
  for(const side of [-1,1]){
    put(m.stone,LK.ext([strip(THRESHOLD.slice(1),.21,side*2.76)],.23,.56),'north-threshold-kerb');
    put(m.iron,LK.ext([strip([[-1254.7,1172.72],[-1254.7,1174.72]],.09,side*2.34)],.367,.383),'north-threshold-drain');
  }
  // Shade the street-visible recess so the opening doesn't show the
  // city through the whole unmodeled interior. This is a visual baffle,
  // not a represented parking bay, access rule or native route endpoint.
  const inner=LK.frame(-1254.7,1181.5,0);
  for(const s of [-1,1])
    put(m.stone,LK.box(inner,s*2.81,0,.366,.21,2.94,7.30),'north-undercroft-reveal');
  put(m.iron,LK.box(inner,0,3.81,.366,5.45,2.94,.12),'north-undercroft-baffle');
  // Keep the lightweight physical dark-green/ochre street fence return as
  // a context feature, without mapping school access or internal routing.
  const fence=[[-1318.05,1078.81],[-1307.14,1083.84],[-1295.77,1089.0]];
  walkChain(ctx,fence,.40,building,(r,w)=>{
    for(let i=1;i<r.length;i++){
      const a=r[i-1],b=r[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
      if(L<1.5)continue;
      const f=LK.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(dz,dx));
      put(m.stone,LK.box(f,0,0,.12,L,.31,.36),'school-street-footing');
      for(const y of [.43,1.35])put(m.schoolTrim,LK.box(f,0,0,y,L,.062,.085),'school-street-rail');
      for(let s=-L*.5+.16;s<L*.5-.1;s+=.28)
        put(m.schoolTrim,LK.box(f,s,0,.45,.046,.94,.051),'school-street-picket');
      for(let s=-L*.5+.15;s<L*.5;s+=3.63)
        put(m.schoolWall,LK.box(f,s,0,.22,.31,1.28,.40),'school-street-pier');
    }
  },1.5);
  const trees=ctx.state.EXTRA_TREES??=[];
  for(const item of TC_SCHOOL_PUBLIC_PLANTS){
    const [x,z]=item;
    if(clearance(ctx,x,z)<1.60||building(x,z)||ring.some(r=>distToRingBoundary(x,z,r)<1.15)||
       trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<3.1))continue;
    trees.push(item);
  }
}
