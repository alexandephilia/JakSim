// Source and uncertainty: docs/research/slipi-tomang-frontage.md
import * as THREE from 'three';
import {slipiAxes} from './wisma-slipi-block.js';
import {pointInRing,tubeBetween} from '../arch/tectonic-kernel.js';
import {measure3DText,put3DText,put3DTextOnRing} from './text-3d.js';

export const TWIN_IDS = ['w122159970','w122160058'];
export const TWIN_COLORS = [0xa92d62,0x72408b,0x4c5494,0x365d88,0x236f8e,0x27958f,0x3c9a61,0x8d9b31,0xd7a638,0xde8437,0xc95138,0xa93940];
export const PANIN_LAWN = [[-3355.8,3.2],[-3335.5,2.3],[-3336.5,23],[-3355.3,24.4]];
export const PANIN_TREES = [[-3357,8.5],[-3339.5,13.5],[-3345,17.3],[-3352,52.5],[-3347,57],[-3325,51]];
export const TWIN_TREES = [[-3359.7,-135],[-3357.3,-120],[-3358,-101.5],[-3355.7,-88.5]];
export const RSAB_PARKING = [
  {x:-3335.4,z:105,count:17},
  {x:-3316.6,z:105,count:17},
  {x:-3302.0,z:103,count:11},
];
function kit(ctx,b){
  const {f,W,D}=slipiAxes(ctx,b.ring),{box,ext,safeInset,hollowParapet}=ctx.LK;
  const put=(mat,g,role)=>ctx.LMK.put(mat,g,b.fid,{role,owner:'slipi-tomang-frontage'});
  const body=(mat,ring,y,t,role)=>put(mat,ext([ring],y,t),role);
  const block=(mat,u,v,y,w,d,h,role)=>put(mat,box(f,u,v,y,w,h,d),role);
  function text(mat,label,ring,y,h,nx=-1,nz=0){
    return put3DTextOnRing(ctx.LMK,ctx.edges,mat,label,ring,f.cx,f.cz,nx,nz,y,h,.14,b.fid,{embed:.055,wallOff:.045,minL:4,maxFrac:.84});
  }
  function roofPart(mat,u,v,y,w,d,h,role,ring=b.ring){
    if([[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,b])=>pointInRing(...f.P(u+a*w*.5,v+b*d*.5),ring)))block(mat,u,v,y,w,d,h,role);
  }
  return {f,W,D,put,body,block,roofPart,text,safeInset,hollowParapet};
}

// Both towers from the same photo: narrow colored ribbons with paired white
// panel bays; only the angular south hotel wing has the curved bay and crown.
export function buildTwinPlaza(ctx,b,m,south){
  const {f,W,D,put,body,block,roofPart,text,safeInset,hollowParapet}=kit(ctx,b);
  const footprint=b.ring,panel=safeInset(footprint,.17)||footprint,window=safeInset(panel,.24)||panel;
  const H=b.r.h,ground=south?6.65:6.1,n=south?22:21,storey=(H-3.4-ground)/n;
  body(m.socle,footprint,-.14,.54,'twin-socle');
  body(m.glass,window,.54,ground,'twin-entry-glass');
  body(m.white,panel,ground-.33,ground,'twin-podium-lintel');
  for(let i=0;i<n;i++){
    const y=ground+i*storey;
    body(m.ribbon[Math.min(m.ribbon.length-1,Math.floor(i*m.ribbon.length/n))],panel,y,y+.43,'twin-ribbon');
    body(m.white,panel,y+.43,y+1.57,'twin-sill');
    body(m.glass,window,y+1.57,y+storey,'twin-window');
  }
  // Solid end walls blank out the window strip only where the photo shows piers.
  for(const e of ctx.edges(panel,8)){
    const mid=[(e.a[0]+e.b[0])*.5,(e.a[1]+e.b[1])*.5];
    const ox=(mid[0]-f.cx)*e.n[0]+(mid[1]-f.cz)*e.n[1]>0?1:-1;
    for(const a of (e.l>=15?[.32,.62]:[.58]))
      put(m.white,ctx.LK.box(e.fr,e.l*a,-.19*ox,ground+.40,.44,H-ground-3.8,.8),'twin-pier');
  }
  const roof=safeInset(footprint,.6)||panel;
  body(m.socle,roof,H-3.40,H-2.75,'twin-roof-deck');
  put(m.white,hollowParapet(panel,H-2.75,H-1.70,.14,.38),'twin-parapet');
  roofPart(m.white,1.0,0,H-2.75,south?11.5:12.4,south?8.8:9.4,south?4.15:2.6,'twin-machine-room',roof);
  roofPart(m.dark,0,-4.4,H-2.74,8.5,2.0,1.05,'twin-plant',roof);
  if(south){
    // A shallow polished awning and deep lobby shadow. No phantom red penthouse or roof placards.
    block(m.socle,-W+.25,-.15,4.42,5.3,Math.min(D*1.36,16.7),.38,'twin-entry-canopy');
    block(m.white,-W-2.43,-.15,4.59,.19,Math.min(D*1.36,16.7),.31,'twin-entry-edge');
    for(const v of [-5.35,5.35]){
      const [x,z]=f.P(-W-2.0,v);
      if(!ctx.roadNear?.(x,z,-1,.74))put(m.socle,ctx.LK.cyl(x,z,-.12,4.54,.30,.30,8),'twin-pier-ground');
    }
    text(m.white,'TWIN PLAZA HOTEL',window,ground-1.38,.70);
  }
}

// CCB's small stepped black-glass bank, with recessed show-through sections
// and the real entrance logo, no enormous invented navy crown.
export function buildSlipiCcb(ctx,b,m){
  const {f,W,D,put,body,block,roofPart,text,safeInset,hollowParapet}=kit(ctx,b);
  const roof=safeInset(b.ring,.48)||b.ring,recess=safeInset(b.ring,.95)||roof;
  const height=30.3;
  body(m.base,b.ring,-.15,.55,'ccb-base');
  body(m.dark,recess,.55,3.95,'ccb-door');
  for(let i=0;i<7;i++){
    const y=3.95+i*3.55,level=i===2||i===4?recess:roof;
    body(m.glass,level,y,y+3.22,'ccb-glass');
    body(m.stone,roof,y+3.22,y+3.55,'ccb-spandrel');
    if(i!==2&&i!==4) {
      block(m.dark,-W+.32,i%2?-D*.28:D*.28,y+1.55,.45,D*.70,1.22,'ccb-charcoal-bay');
      block(m.stone,-W+.30,i%2?D*.35:-D*.35,y,.52,D*.82,.86,'ccb-stone-panel');
    }
  }
  body(m.stone,roof,28.8,height,'ccb-roof');
  put(m.dark,hollowParapet(roof,height,height+.64,.11,.32),'ccb-roof-rim');
  roofPart(m.base,2.2,-2.0,height,7.3,5.4,2.1,'ccb-roof-plant');
  roofPart(m.dark,2.2,-5.0,height+.22,6.8,.28,1.39,'ccb-roof-grille');
  block(m.stone,-W-.46,1.3,3.48,2.35,Math.min(10,D*1.28),.45,'ccb-porch');
  block(m.white,-W-1.67,1.3,3.52,.19,Math.min(10,D*1.28),1.02,'ccb-sign-frame');
  const [x,z]=f.P(-W-1.795,1.67);
  put3DText(ctx.LMK,m.dark,'CCB Indonesia',x,3.75,z,-f.u[0],-f.u[1],.48,.10,b.fid,.06,.038);
  // CCB's blue coin/C with an open rotated-square cutout and separated upper arm.
  // Outline based on bankccbi.co.id/images/ccbi-logo.jpg; 2 pieces, no opaque quad.
  const outline=[
    [[.98,.42],[.90,.19],[.75,.05],[.52,.01],[.32,.04],[.14,.15],[.03,.35],[0,.53],[.06,.72],[.19,.87],[.40,.98],[.53,.98],[.82,.70],[.71,.59],[.49,.80],[.23,.53],[.49,.27],[.70,.48],[.77,.42]],
    [[.56,.98],[.70,.95],[.81,.87],[.98,.72],[.87,.63]],
  ];
  for(const loop of outline){
    const poly=new THREE.Shape(loop.map(([u,v])=>new THREE.Vector2((u-.5)*.85,v*.85)));
    const g=new THREE.ExtrudeGeometry(poly,{depth:.09,steps:1,bevelEnabled:false,curveSegments:1});
    const [wx,wz]=f.P(-W-1.75,-1.96);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(f.v[0],0,f.v[1]),new THREE.Vector3(0,1,0),new THREE.Vector3(-f.u[0],0,-f.u[1])));
    g.translate(wx,3.64,wz);
    put(m.ccbBlue,g,'ccb-official-coin');
  }
}

// Amaris' staggered diagonal colored inserts are physical joints on the narrow
// west end. Main room elevations are off-white with dark individual AC boxes.
export function buildAmarisSlipi(ctx,b,m){
  const {f,W,D,put,body,block,roofPart,text,safeInset,hollowParapet}=kit(ctx,b);
  const H=40.2,roof=safeInset(b.ring,.39)||b.ring,inner=safeInset(b.ring,.68)||roof;
  const n=10,start=5.5,step=(H-2.3-start)/n;
  body(m.base,roof,-.15,.55,'amaris-base');
  body(m.glass,inner,.55,start,'amaris-lobby');
  body(m.white,roof,start-.45,start,'amaris-lobby-ribbon');
  for(let i=0;i<n;i++){
    const y=start+i*step;
    body(m.white,roof,y,y+1.4,'amaris-sill');
    body(m.glass,inner,y+1.4,y+step,'amaris-window');
    for(const side of [-1,1])for(const frac of [-.72,-.37,-.02,.34,.70])
      block(m.dark,W*frac,side*(D-.27),y+1.45,1.10,.42,.54,'amaris-ac-tray');
  }
  // Stair head is full depth, not an oversize neon wrap.
  block(m.white,-W+2.15,0,start,3.8,Math.max(6,2*D-1.3),H-start,'amaris-stair-volume');
  const u=-W+.20;
  for(let i=0;i<4;i++){
    const y=13+i*5.7;
    for(const [v0,v1,dy] of [[-D+.8,0,i%2===0?1.55:-1.55],[0,D-.8,i%2===0?-1.10:1.10]]){
      const a=f.P(u,v0),c=f.P(u,v1),yy=v0===0?y+(i%2===0?1.55:-1.55):y;
      put(m.colors[i],tubeBetween([a[0],yy,a[1]],[c[0],yy+dy,c[1]],.106,4),'amaris-color-inlay');
    }
  }
  body(m.base,roof,H-2.3,H-.23,'amaris-roof');
  put(m.white,hollowParapet(roof,H-.23,H+.56,.145,.39),'amaris-roof-rim');
  roofPart(m.red,4.2,-.8,H-.23,11.2,7.4,1.85,'amaris-room');
  roofPart(m.dark,-3.0,0,H-.23,5.1,3.4,.91,'amaris-utility');
  block(m.white,-W-.10,0,3.65,2.52,4.6,.37,'amaris-porch');
  text(m.letters,'amaris',roof,H-2.0,.70,-1,0);
}

// Panin's west wing steps back in plan, its taller southern edge is held
// under a characteristic sloping stone blade. One owner, no doubled box grid.
export function buildPaninLife(ctx,b,m){
  const {f,put,body,block,roofPart,safeInset,hollowParapet,text}=kit(ctx,b);
  const shell=b.ring,inner=safeInset(shell,.50)||shell;
  // Observed south rib and oblique cap, fitted to the underlying plot.
  const north=[[-3315.6,5.8],[-3294.5,4.5],[-3292.6,19.9],[-3288.2,25.8],[-3314.5,26.2]];
  const south=[[-3330.9,42.8],[-3325.9,30],[-3312.5,27.5],[-3273.9,27],[-3274.6,39.5],[-3271.8,41.3]];
  body(m.stone,shell,-.15,.62,'panin-stone-base');
  body(m.glass,inner,.62,4.25,'panin-recess');
  for(const [wing,high,n] of [[north,28.2,7],[south,34.8,9]]){
    const inside=safeInset(wing,.31)||wing,pitch=(high-4.25)/n;
    for(let i=0;i<n;i++){
      const y=4.25+i*pitch;
      body(m.stone,wing,y,y+.49,'panin-granite-sill');
      body(m.glass,inside,y+.49,y+pitch,'panin-glazing');
    }
    body(m.roof,inside,high,high+.32,'panin-terrace');
    put(m.stone,hollowParapet(wing,high+.32,high+.96,.115,.56),'panin-terrace-wall');
  }
  // Recessed seam behind the two stepped wings; glass remains continuous.
  body(m.glass,[[-3314.9,23.2],[-3299,23.1],[-3298.4,29.6],[-3313.2,30]],4.25,28.16,'panin-link');
  // On the roof the diagonal rises toward the corner
  // bearing the actual 2026 occupier wordmark, not an LED board pasted on top.
  const rib=[[-3329.8,43.0],[-3274.0,41.45],[-3275.6,39.0],[-3328.0,40.58]];
  const cap=ctx.LK.ext([rib],33.15,35.95),p=cap.attributes.position;
  for(let i=0;i<p.count;i++){const t=THREE.MathUtils.clamp((p.getX(i)+3329.8)/55.8,0,1);p.setY(i,p.getY(i)-t*8.15);}cap.computeVertexNormals();
  put(m.stone,cap,'panin-sloping-cap');
  for(const [x,z,dx,dz] of [[-3328.0,41.7,2.55,2.2],[-3275.0,40.8,2.05,1.65]]){
    put(m.stone,ctx.LK.box(ctx.LK.frame(x,z,0),0,0,.42,dx,x<-3300?35.25:27.35,dz),'panin-blade-end');
  }
  // Street-facing stone sign is attached to a compact edge blade at the high
  // corner. The red and blue letter fronts are separately extruded.
  const sx=-3331.02,sz=36.8;
  put(m.stone,ctx.LK.box(ctx.LK.frame(sx,sz,0),0,0,32.50,.48,2.55,12.2),'panin-letter-fascia');
  const left='PaninDai-ichi',right='Life',size=.86,w1=measure3DText(left,size,.075),w2=measure3DText(right,size,.075);
  put3DText(ctx.LMK,m.red,left,sx-.265,33.26,sz-w2*.5-.12,-1,0,size,.16,b.fid,.075,.05);
  put3DText(ctx.LMK,m.blue,right,sx-.265,33.26,sz+w1*.5+.12,-1,0,size,.16,b.fid,.075,.05);
  // Side podium mechanical groups are placed inside the footprint's covered roofs.
  for(const [x,z,h] of [[-3301,31,35.14],[-3288,32.7,35.14],[-3304,15.4,28.54]]){
    put(m.roof,ctx.LK.box(ctx.LK.frame(x,z,0),0,0,h,5.9,.72,3.4),'panin-plant-base');
    for(let j=0;j<2;j++)put(m.metal,ctx.LK.box(ctx.LK.frame(x+j*2.4-1.2,z,0),0,0,h+.72,1.9,.95,2.4),'panin-plant-screen');
  }
  // Pylons flank the actual southern drive, leaving turning radius unobstructed.
  for(const z of [34.1,41.9]){
    const x=-3339.6; if(ctx.roadNear?.(x,z,-1,1.0))continue;
    put(m.metal,ctx.LK.cyl(x,z,-.12,2.10,.13,.13,6),'panin-satpam-post');
  }
}

// Anonymous small roofs behind the S. Parman strip, individually classed by
// aerial silhouette. No simulated businesses replace an unknown ground floor.
export const SLIPI_BACK_ROOFS_CURATION = {
  w500574504:[6.4,'ash',0], w500574505:[3.0,'tile',1.3],
  w500574506:[6.6,'ash',0], w500574508:[5.2,'tile',1.6],
  w500574512:[5.5,'ash',0], w500574515:[6.4,'tile',0],
  w500574516:[6.2,'ash',0], w500574517:[5.1,'tile',1.35],
  w500574518:[5.5,'ash',0], w500574521:[6.6,'ash',0],
  w500574524:[5.8,'tile',0],
};
export function buildSlipiBackRoof(ctx,b,m,key){
  const {body,put,hollowParapet,safeInset}=kit(ctx,b);
  const [H,skin,hip]=key,r=b.ring,inner=safeInset(r,.26)||r;
  body(m.base,r,-.15,.43,'rear-plinth');
  body(m.wall,r,.43,H-.23,'rear-wall');
  // Source shows mainly roof/building form; omit an unobserved tenancy or entry.
  if(hip)put(m[skin],ctx.LK.polyLimasan(r,H-.23,hip,.28,2.1,4),'rear-hip');
  else {
    body(m[skin],inner,H-.23,H+.05,'rear-deck');
    put(m.wall,hollowParapet(r,H-.25,H+.58,.12,.34),'rear-parapet');
  }
}
