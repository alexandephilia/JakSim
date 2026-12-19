// Public streetscape at the Medan Merdeka Selatan / Kebon Sirih rail corridor.
// Anchors and evidence (including uncertainty): docs/research/kebon-sirih-rail.md.
import { put3DText } from './text-3d.js';
import { pointInPoly } from './monas-park-plan.js';

export const RAIL_SITE_CURATION={
  w483365953:{n:'Sayap memanjang · Kebon Sirih',t:'office',h:14,st:3,own:true,note:'Massa memanjang dan bidang atap dari peta dan citra publik. Pengguna bangunan belum diketahui.'},
  w483365951:{n:'Sayap bersiku · Kebon Sirih',t:'office',h:14,st:3,own:true,note:'Jejak bangunan bersiku dari peta; sela antarsayap tetap terbuka. Detail fasad merupakan pendekatan.'},
  w483365944:{n:'Wisma Alia · Ridwan Rais',t:'office',h:27.2,st:3,own:true,note:'Gedung kantor tujuh lantai, bukan satu toko. Foto fasad SGPC; Rucika Lt.7, Dusaspun Lt.5. Tinggi meter perkiraan.'},
  w483365954:{n:'Plaza Pupuk Kaltim · Kebon Sirih 6A',t:'office',h:20.4,st:3,own:true,note:'Kantor perwakilan Pupuk Kaltim. Jejak bangunan dan dua volume atap dipertahankan; tinggi perkiraan.'},
  w483365955:{n:'Bangunan pendamping · Kebon Sirih',t:'office',h:8.2,st:3,own:true,note:'Bangunan rendah beratap terang di sebelah utara Plaza Pupuk Kaltim. Nama penyewa dan elevasi belum dipastikan.'}
};
const ROADS=new Set(['w1052907034','w1052907035','w761814919','w761814920','w1107148124','w594905116','w229362109','w762120149','w594905114','w760179005']);
const trees=[[508,-311],[508,-284],[511,-254],[517,-231],[520,-208],[546,-218],[548,-146],[558,-131],[482,-120],[453,-117],[414,-115]];
const segment=(x,z,[a,b],[c,d])=>{let X=c-a,Z=d-b,t=Math.max(0,Math.min(1,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1)));return Math.hypot(x-a-t*X,z-b-t*Z);};
const pairs=(p,q)=>Array.from({length:p.length/2},(_,i)=>[p[i*2]*q,p[i*2+1]*q]);
export function railEdgeSite(records,q) {
  let obstacles=[],roads=[],hosts=[];
  for(const r of records){
    if(r.k!=='r'&&r.k!=='l'&&r.k!=='b')continue;
    const raw=r.k==='b'?r.r?.[0]:r.p;if(!raw?.length)continue;
    let touches=false;for(let i=0;i<raw.length;i+=2)if(raw[i]*q>360&&raw[i]*q<640&&raw[i+1]*q> -580&&raw[i+1]*q<100){touches=true;break;}
    if(!touches)continue;
    const p=pairs(raw,q);
    if(r.k==='b')hosts.push(p);
    else{const rad=r.k==='l'?4:(r.w||4)/2;obstacles.push({p,rad});if(ROADS.has(r.id))roads.push({id:r.id,p,rad});}
  }
  const clearance=(x,z)=>Math.min(...obstacles.flatMap(({p,rad})=>p.slice(1).map((b,i)=>segment(x,z,p[i],b)-rad)),...hosts.map(p=>pointInPoly(x,z,p)?0:Math.min(...p.map((a,i)=>segment(x,z,a,p[(i+1)%p.length])))));
  return { trees:trees.filter(([x,z])=>clearance(x,z)>3.3), roads, clearance };
}
const mean=p=>p.reduce(([x,z],[a,b])=>[x+a/p.length,z+b/p.length],[0,0]);
function faceOf(ctx,p,i){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
  let dx=(b[1]-a[1])/l,dz=(a[0]-b[0])/l;if(pointInPoly(mx+dx*.07,mz+dz*.07,p)){dx=-dx;dz=-dz;}
  return {l,dx,dz,mx,mz,f:ctx.LK.frame(mx,mz,Math.atan2(-dx,dz))};}
const faces=(c,p)=>p.map((_,i)=>faceOf(c,p,i));
function api(ctx,b,m){
 const put=(mat,g)=>ctx.LMK.put(mat,g,b.fid),box=(mat,f,u,v,y,w,h,d)=>put(mat,ctx.LK.box(f,u,v,y,w,h,d)),slab=(mat,p,y,t)=>put(mat,ctx.LK.ext([p],y,y+t));
 const para=(mat,p,y,h)=>put(mat,ctx.LK.hollowParapet(p,y,y+h,.02,.25));
 return {put,box,slab,para,ring:b.ring,fs:faces(ctx,b.ring),m};}
function bands(ctx,b,m,h,n,dark){
 const {slab,box,para,ring,fs}=api(ctx,b,m);const inset=ctx.LK.safeInset(ring,.32),floor=(h-.56)/n;
 slab(m.stone,ring,-.15,.71);
 for(let i=0;i<n;i++){const y=.56+i*floor,t=dark?.27:.85;slab(dark?m.alu:m.white,ring,y,t);
  // Real mirrored glass alternates with much darker opaque blue spandrels, not a wall of warm office windows.
  const sp=dark?1.26:0;if(sp)slab(m.navy,inset,y+t,sp);slab(dark?m.dark:m.glass,inset,y+t+sp,floor-t-sp);}
 for(const {l,f} of fs)if(l>=5){const n=Math.max(1,Math.round(l/(dark?3.2:4.1)));for(let j=0;j<n;j++)box(dark?m.alu:m.white,f,((j+.5)/n-.5)*l,-.15,.58,dark?.095:.44,h-.60,.34);}
 slab(m.roof,ring,h,.22);para(m.alu,ring,h+.22,.49);
}
export function buildStreetAlia(ctx,b,m){
 const {box,fs,slab}=api(ctx,b,m);bands(ctx,b,m,27.2,7,true);
 const front=fs.filter(f=>f.l>15).sort((a,b)=>b.dx-a.dx)[0];
 // Directly photographed, centred high on the street-facing glass. Do not add tenant slogans or a current logo panel.
 put3DText(ctx.LMK,m.white,'RUCIKA',front.mx+front.dx*.04,23.65,front.mz+front.dz*.04,front.dx,front.dz,1.03,.13,b.fid,.13,.22,{carrierMat:m.alu});
 // The pale north and south roof fields bracket a distinct raised central strip visible in aerial.
 const [cx,cz]=mean(b.ring),fr=ctx.LK.frame(cx,cz,Math.atan2(b.ring[1][1]-b.ring[0][1],b.ring[1][0]-b.ring[0][0]));
 for(const t of [-1,1])box(m.white,fr,0,9.1*t,27.42,18.4,.42,7.6);
 box(m.trav,fr,0,0,27.42,20.6,1.26,6.1);
 // Hardscape belongs ONLY to the parcel. Walk/drive finishes terminate inside the existing service road, never trace a second road.
 // South long edge nearest w1052907034; this is the fully visible hardstand at the bottom of the aerial.
 const south=fs.filter(f=>f.l>15).sort((a,b)=>b.dz-a.dz)[0],f=south.f;
 const apron=[f.P(-south.l/2+.45,.30),f.P(south.l/2-.45,.30),f.P(south.l/2-.45,4.45),f.P(-south.l/2+.45,4.45)];
 slab(m.pave,apron,-.13,.25);
 // East pavement between wall and the mapped access; deliberately unstriped (parking orientation unknown).
 const ef=front.f,cap=front.l/2-.45;
 const drives=(ctx.REC?.r||[]).filter(r=>ROADS.has(r.id)).map(r=>({p:pairs(r.p,ctx.Qd),w:r.w||3.2}));
 function limit(u){for(let v=1;v<12;v+=.2){const [x,z]=ef.P(u,v);if(drives.some(r=>r.p.slice(1).some((b,i)=>segment(x,z,r.p[i],b)<r.w/2+.75)))return Math.max(.65,v-.20);}return 5.2;}
 const ap=[ef.P(-cap,.30),ef.P(cap,.30),...Array.from({length:12},(_,i)=>{const u=cap-cap*2*i/11;return ef.P(u,limit(u));})];
 slab(m.pave,ap,-.13,.25);
}
export function buildPublicGarage(ctx,b,m){
 const {slab,box,para,ring,fs}=api(ctx,b,m);
 // Exterior only: open bands of a parking structure, not a sealed glass office. Its white roof is uninterrupted; no inferred PV, ramps or internal parking layout.
 slab(m.stone,ring,-.15,.55);
 for(const y of [3.72,7.12,10.52]){slab(m.trav,ring,y,.42);para(m.alu,ring,y+.42,.68);}
 for(const {l,f} of fs)if(l>=6){const n=Math.max(1,Math.round(l/6.8));for(let j=0;j<n;j++)box(m.trav,f,l*((j+.5)/n-.5),-.52,.4,.52,13.54,.84);}
 slab(m.white,ring,13.9,.38);para(m.white,ring,14.28,.25);
 // No roof occupation: visible fine standing seam, integrated inside the lid.
 const axis=fs.reduce((a,b)=>a.l>b.l?a:b);const [x,z]=axis.f.P(0,-14.8);const ridge=ctx.LK.frame(x,z,axis.f.a);
 box(m.alu,ridge,0,0,14.28,axis.l*.81,.085,.14);
}
export function buildKaltim(ctx,b,m,main){
 const {box,fs}=api(ctx,b,m);const H=main?20.4:8.2;bands(ctx,b,m,H,main?5:2,false);
 // Place roofs within broad rectangles only; never span the recesses of the T-shaped front office.
 const south=fs.filter(f=>f.l>13).sort((a,b)=>b.dz-a.dz||b.l-a.l)[0];
 const w=Math.min(south.l-3,main?31:24),d=main?11.7:18.4;
 const rect=[south.f.P(-w/2,-1.9),south.f.P(w/2,-1.9),south.f.P(w/2,-d-1.9),south.f.P(-w/2,-d-1.9)];
 if(rect.every(([x,z])=>pointInPoly(x,z,b.ring)))ctx.LMK.put(m.trav,ctx.LK.polyLimasan(rect,H+.22,main?1.85:1.55,0,Math.min(w,d)*.39,3),b.fid);
}
export function buildStreetWing(ctx,b,m,long){
 const H=14,{slab,para}=api(ctx,b,m),[cx,cz]=mean(b.ring);bands(ctx,b,m,H,4,false);
 // Separate roof fields follow the host's *real outline*. The open notch on the T wing remains sky.
 const step=b.ring.map(([x,z])=>[cx+(x-cx)*.70,cz+(z-cz)*.70]);
 if(step.every(([x,z])=>pointInPoly(x,z,b.ring))){
  slab(long?m.trav:m.roof,step,H+.22,.50);
  para(m.white,step,H+.72,.32);
 }
}
export function plantPublicVerge(ctx){
 if(!ctx.state||ctx.state.kebonRailParcel)return;
 // Offline dual-atlas checks validate each anchor against roads, rail, and buildings.
 // Native GPU batches still apply runtime road/rail/crown clearance; no citywide scan on startup.
 const out=ctx.state.EXTRA_TREES||=[];
 for(let i=0;i<trees.length;i++){const [x,z]=trees[i];out.push([x,z,i%3===1?'ketapang':'mahoni',.78,.75,2]);}
 ctx.state.kebonRailParcel={trees,roads:[...ROADS]};
}
