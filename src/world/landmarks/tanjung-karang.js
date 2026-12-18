// Dukuh Atas BNI, west bank of Sudirman. See docs/research/tanjung-karang.md.
// Metres in the atlas frame; each street frame has +v facing the street.
// In particular the Tatapuri lobby faces the CORNER, not the long elevation.
import * as THREE from 'three';
import {MAT_ROLE} from '../arch/material-roles.js';
import {registerParcelExclusion} from '../arch/parcel-ledger.js';
import {tubeBetween} from '../arch/tectonic-kernel.js';
import {parkVehicle} from '../../sim/parked-cars.js';
import {hotelSite,PAVING as Y} from './hotel-site.js';
import {measure3DText,mk3DChannelMat,put3DText} from './text-3d.js';
import signs from './skyline-signs.json' with {type:'json'};

function palette(ctx,base){
  const solid=(name,color,role)=>{
    const [roughness,metalness]={
      [MAT_ROLE.WOOD]:[.63,.03],[MAT_ROLE.CERAMIC_TILE]:[.48,.08],
      [MAT_ROLE.PAINTED_STEEL]:[.36,.43],[MAT_ROLE.CONCRETE]:[.82,.03],
    }[role];
    return ctx.archSolidPBR(new THREE.MeshStandardMaterial({color,roughness,metalness}),
      name,{scale:role===MAT_ROLE.WOOD?.32:.42,wetK:.21});
  };
  const channel=(hex,rgb)=>mk3DChannelMat(ctx.patch,ctx.rep,'tk',hex,rgb,{dayGlow:.035,nightGlow:.87});
  return {...base,
    cobalt:ctx.archGlassPBR(new THREE.MeshStandardMaterial({color:0x416497,roughness:.12,metalness:.32,...ctx.w1PO}),
      'tkMirror',{floorH:3.58,bayW:1.6,envBoost:1.64,nightLit:.66}),
    russet:solid('tkBase',0x78413a,MAT_ROLE.CERAMIC_TILE),
    greenTile:solid('tkHip',0x526454,MAT_ROLE.CERAMIC_TILE),
    teak:solid('tkWood',0x865232,MAT_ROLE.WOOD),
    charcoal:solid('tkSlate',0x444951,MAT_ROLE.PAINTED_STEEL),
    granite:solid('tkStone',0x948779,MAT_ROLE.CONCRETE),
    green:channel(0x04794e,'vec3(.024,.55,.25)'),
    yellow:channel(0xeec84b,'vec3(1.10,.81,.13)'),
    blue:channel(0x27498e,'vec3(.13,.22,.78)'),
    violet:solid('tkViolet',0x9c2e77,MAT_ROLE.PAINTED_STEEL),
    orange:solid('tkOrange',0xf47b21,MAT_ROLE.PAINTED_STEEL)};
}

function detail(ctx,b,f,m,name){
  const K=hotelSite(ctx,b.fid,f,m,name);
  const {bar,put}=K;
  // Street-furniture tests oriented exclusions using the three.js yaw, not the map bearing.
  const reserve=(u,v,w,d)=>registerParcelExclusion(ctx,...f.P(u,v),w/2,d/2,f.ry,name);
  function paved(u,v,w,d,mat=m.paving){
    reserve(u,v,w,d);
    bar(mat,u,v,-.15,w,Y+.15,d,'apron');
  }
  function text(mat,label,u,v,y,h,w=Infinity){
    const [x,z]=f.P(u,v);
    put3DText(ctx.LMK,mat,label,x,y,z,...f.v,Math.min(h,w/measure3DText(label,1,.08)),.092,b.fid,.08,.04);
  }
  function stamp(mat,role,poly,u,v,y,depth=.1){
    const shape=new THREE.Shape(poly.map(([x,y])=>new THREE.Vector2(x,y)));
    put(mat,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
      .rotateY(f.ry).translate(...f.P3(u,v,y)),role);
  }
  function coin(mat,u,v,y,r,d,role){
    put(mat,new THREE.CylinderGeometry(r,r,d,role.startsWith('oculus')?40:28).rotateX(Math.PI/2).rotateY(f.ry)
      .translate(...f.P3(u,v,y)),role);
  }
  function rail(mat,role,a,c,r=.06){
    put(mat,tubeBetween(f.P3(...a),f.P3(...c),r,7),role);
  }
  // A curb or ramp of constant section. The ends touch the level slabs
  // exactly; no horizontal plate spans the ramp mouth.
  function slope(mat,role,u,w,v0,v1,y0,y1,t){
    const g=new THREE.BoxGeometry(w,t,v1-v0),a=g.attributes.position;
    for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+(a.getZ(i)/(v1-v0)+.5)*(y1-y0));
    g.computeVertexNormals();
    put(mat,g.rotateY(f.ry).translate(...f.P3(u,(v0+v1)/2,y0-t/2)),role);
  }
  function ledge(mat,u,v,w,d,y,h,t,role='parapet'){
    const rect=k=>ctx.LK.rect(f,u-w/2+k,u+w/2-k,v-d/2+k,v+d/2-k);
    put(mat,ctx.LK.ext(ctx.orient([rect(0),rect(t)]),y,y+h),role);
  }
  function plant(u,v,y,w,d){
    bar(m.metal,u,v,y,w,.86,d,'equipment');
    for(const s of [-1,1])K.drum(m.dark,u,v+s*d*.24,y+.86,.18,Math.min(d*.21,w*.38),undefined,12,'fan');
  }
  const child=(u,v,angle)=>detail(ctx,b,ctx.LK.frame(...f.P(u,v),f.a+angle),m,name);
  return {...K,reserve,paved,text,stamp,coin,rail,slope,ledge,plant,child};
}

// Brushed aluminium strips, stepped head and oculus at the three visible
// risers; set out from the external curtain, not the centre of the ring.
function riser(k,m,u) {
  const {bar,coin}=k;
  bar(m.metal,u,.105,2.2,2.1,27.46,.71,'riser');
  for(const s of [-1,1]){
    bar(m.metal,u+s*2.11,.15,2.2,1.03,29.28,.69,'riser');
    for(let i=0;i<7;i++)bar(m.metal,u+s*3.36,-.15,7.58+i*3.55,1.47,1.29,.58,'tooth');
  }
  bar(m.metal,u,.65,29.66,3.18,2.05,.42,'oculus-panel');
  coin(m.dark,u,.96,30.68,.64,.20,'oculus-frame');
  coin(m.cobalt,u,1.115,30.68,.52,.11,'oculus');
  for(const [w,y] of [[4.45,31.71],[3.43,32.18],[2.41,32.65]])bar(m.white,u,.51,y,w,.47,.64,'stepped-head');
}

function siren({put,coin},f,m){
  // Reuse the actual vector contours of the Skyline relief. Each layer
  // has its own depth on the outside of the south end of the east crown.
  const u=-19.65,y=32.08;
  coin(m.dark,u,.28,y,1.165,.42,'badge-carrier');
  const [W,H,layers]=signs.starbucks;
  layers.forEach(([key,groups],i)=>{
    const path=arr=>{
      const pts=[];
      for(let j=0;j<arr.length;j+=2)pts.push(new THREE.Vector2((arr[j]-W/2)*2.55/W,(H/2-arr[j+1])*2.55/W));
      return pts;
    };
    const shapes=groups.map(([outer,...holes])=>{
      const s=new THREE.Shape(path(outer));
      for(const hole of holes)s.holes.push(new THREE.Path(path(hole)));
      return s;
    });
    put(m[key],new THREE.ExtrudeGeometry(shapes,{depth:.1,bevelEnabled:false})
      .rotateY(f.ry).translate(...f.P3(u,.49+i*.1,y)),'starbucks-relief');
  });
}

function tatapuriCorner(k,m){
  // Diagonal porch, stainless columns, steps flanking a stone water wall.
  const d=k.child(21.6,-.4,-Math.PI/4);
  const {bar,drum,slab,bed,text,stamp}=d;
  bar(m.russet,0,.5,Y,9.4,2.19-Y,4,'landing');
  bar(m.glass,0,-1.69,2.25,7.9,4.12,.58,'door');
  for(const u of [-3.92,-1.4,1.4,3.92])bar(m.metal,u,-1.31,2.25,.14,4.12,.23,'jamb');
  const hood=[[-4.8,-1.5],[4.8,-1.5],...Array.from({length:19},(_,i)=>[4.8*Math.cos(i*Math.PI/18),4.9+4.8*Math.sin(i*Math.PI/18)])];
  slab(m.metal,hood,6.17,6.85,'curved-canopy');
  for(const s of [-1,1]){
    for(const v of [1.94,5.05])drum(m.metal,s*4.48,v,v<2?2.25:Y,v<2?3.92:6.17-Y,.345,.345,16,'canopy-post');
    for(let i=0;i<13;i++)bar(m.stone,s*3.17,2.67+.34*i,Y,1.94,(2.25-Y)*(13-i)/13,.34,'step');
    bed(s*3.52,8.6,1.39,2.17);
  }
  bar(m.granite,0,3.75,Y,4.4,2.29,2.5,'basin');
  bar(m.blueglass,0,3.66,Y+2.29,4.02,.067,1.95,'basin-surface');
  bed(0,5.79,4.62,.78);
  // Two freestanding blades, not a billboard over the office roof.
  for(const x of [-6.42,6.42]){
    bar(m.charcoal,x,5.94,Y,2.04,1.45,.64,'sign-base');
    bar(m.white,x,5.94,Y+1.45,2.04,6.14,.49,'pylon');
  }
  const v=6.185;
  text(m.blue,'GEDUNG',6.42,v,6.63,.3,1.82);
  for(const [i,c] of [...'TATAPURI'].entries())text(m.blue,c,6.42,v,6.02-i*.465,.37);
  stamp(m.blue,'blue-wedge',[[-1.02,0],[1.02,0],[1.02,.34],[-1.02,1.27]],6.42,v,1.635);
  stamp(m.violet,'violet-stripe',[[-1.02,0],[1.02,0],[1.02,1.32],[-1.02,2.8]],-6.42,v,1.635);
  stamp(m.orange,'orange-stripe',[[-1.02,2.8],[1.02,1.32],[1.02,1.9],[-1.02,3.3]],-6.42,v,1.635);
  stamp(m.yellow,'mega-gold',[[-.78,0],[-.37,.63],[-.01,.63],[-.33,0]],-6.42,v,5.74);
  stamp(m.orange,'mega-orange',[[-.37,.63],[-.01,.63],[.33,.02],[.04,.02]],-6.42,v+.045,5.74);
  stamp(m.dark,'mega-navy',[[.13,.63],[.51,.63],[.84,0],[.48,0]],-6.42,v,5.74);
  text(m.dark,'BANK MEGA',-6.42,v,5.36,.25,1.86);
  text(m.violet,'SYARIAH',-6.42,v,5.03,.21,1.65);
  d.finish();
}

function tatapuri(ctx,b,m){
  const f=ctx.LK.frame(-555,1876.5,Math.atan2(-43,9));
  const k=detail(ctx,b,f,m,'tatapuri');
  const {bar,ledge,plant,child,drum,paved,bed,text}=k;
  // Car apron curls around both ends. Keep the lift and Pintu C clear to
  // the east; the pedestrian route arrives diagonally from Sungai Gerong.
  paved(0,4.61,43.6,9.22);
  paved(27.67,-16.56,11.74,49.88);
  paved(-28.4,-16.64,13.2,51.72);
  paved(0,-37.15,43.6,9.1,m.granite);
  bar(m.russet,-.72,-13.57,-.15,40.53,2.4,24.26,'base');
  bar(m.blueglass,-1,-13.5,2.25,40.43,4.6,24.3,'bank-hall');
  bar(m.russet,-7.85,-.45,1.83,25.2,.46,2.04,'sill');
  bar(m.glass,-7.85,-.69,2.29,24.88,4.31,1.32,'coffee-window');
  for(let i=0;i<=9;i++)bar(m.metal,-20.19+i*2.74,.055,2.36,.068,4.12,.17,'shop-joint');
  bar(m.dark,-8.36,.21,5.39,20.45,1.04,.33,'coffee-head');
  text(m.channel,'STARBUCKS',-8.36,.375,5.54,.7,8.2);
  // The highly reflective front is seven office tiers above the raised
  // banking hall. A recessed western spine carries the mechanical plant.
  bar(m.cobalt,0,-16.5,6.85,43.08,24.85,32.08,'mirror');
  for(let i=0;i<21;i++){
    const y=6.94+i*3.55/3;
    ledge(m.charcoal,0,-16.5,43.29,32.3,y,i%3===0?.135:.064,.165,'transom');
  }
  for(const s of [-1,1]){
    for(let i=1;i<24;i++){
      const u=-21.54+i*43.08/24;
      if(s>0&&Math.abs(u-7.4)<4.3)continue;
      bar(m.dark,u,-16.5+s*16.09,7.03,.044,24.48,.107,'joint');
    }
    for(let i=1;i<17;i++){
      const v=-32.54+i*32.08/17;
      if(Math.abs(v+(s<0?17.5:10.4))<4.25)continue;
      bar(m.dark,s*21.589,v,7.03,.11,24.48,.051,'joint');
    }
    for(const t of [-1,1])bar(m.charcoal,s*21.76,-16.5+t*16.24,6.8,.45,24.79,.45,'corner');
  }
  ledge(m.metal,0,-16.5,43.86,33.14,31.7,1.84,.43,'coping');
  bar(m.roof,0,-16.5,31.7,42.85,.28,32.16,'membrane');
  riser(k,m,7.4);
  riser(child(-21.99,-17.5,Math.PI/2),m,0);
  riser(child(21.99,-10.4,-Math.PI/2),m,0);
  siren(k,f,m);
  bar(m.granite,0,-27.67,31.98,39.65,.28,7.88,'service-curb');
  bar(m.stone,3.71,-28.2,32.26,10.03,2.46,5.88,'roof-core');
  bar(m.metal,3.71,-28.2,34.72,10.3,.25,6.12,'roof-core-cap');
  for(const u of [-16.61,-12.38,-8.15,-3.92,11.23,15.65])plant(u,-27.75,32.26,3.37,4.64);
  for(const u of [-17.65,9.37,17.3]){
    drum(m.charcoal,u,-30.93,32.26,1.12,.31,.41,10,'mast-foot');
    drum(m.metal,u,-30.93,33.38,5.75,.084,.14,8,'aerial');
  }
  tatapuriCorner(k,m);
  // Rear deck/ramp seen from Plaju; vehicle threshold is on Sungai Gerong.
  // No through road, nor fabricated rooftop car park.
  for(const u of [-20,-11,-2,7,16,21])for(const v of [-31.9,-26.43])for(const [y,h] of [[-.15,3.37],[3.61,2.85]])bar(m.granite,u,v,y,.56,h,.62,'garage-pier');
  for(const y of [3.22,6.46]){
    bar(m.stone,0,-29.27,y,43.6,.39,7.24,'parking-floor');
    bar(m.sand,0,-32.85,y+.39,42.16,.92,.32,'garage-edge');
  }
  const lane=child(0,-37.5,-Math.PI/2);
  lane.slope(m.granite,'parking-ramp',0,4.8,-20.5,5,Y,3.61,.25);
  for(const s of [-1,1])lane.slope(m.stone,'ramp-rail',s*2.515,.23,-20.5,5,Y+.71,4.32,1);
  bar(m.granite,11,-36.1,3.22,12,.39,6.4,'turning-deck');
  for(const v of [-41.2,-33.8]){
    bar(m.granite,31.3,v,Y,.53,1.1,.62,'gate-post');
    bar(m.orange,31.3,v,Y+1.1,.72,.46,.71,'gate-cap');
  }
  for(const u of [-17.54,-14.68,-11.82,-8.96,-6.10,-3.24]){
    bar(m.white,u-1.43,2.97,Y,.09,.046,4.8,'bay');
    parkVehicle(ctx,...f.P(u,3.02),f.ry+Math.PI/2,Y);
  }
  for(const u of [1.67,6.52,11.53])bed(u,3.35,3.46,1.51,Y,'palem');
  bed(-8.24,8.18,27.96,1.32);
  bed(10.18,8.18,8.1,1.32);
  bed(32.8,-18.9,1.42,27.6);
  for(const v of [-13.4,-21.5,-29.6])bed(28.85,v,2.12,3.32,Y,'palem');
  bed(-33.7,-18.08,1.5,30.1);
  bar(m.dark,-34.47,-36.09,Y,.29,.047,6.23,'drain');
  k.finish();
}

function asiaPro(ctx,b,m){
  const f=ctx.LK.frame(-601.25,1840.5,Math.atan2(-3,-19.5));
  const k=detail(ctx,b,f,m,'asia-pro');
  const {bar,bed,ledge,plant,text,paved,rail,slope}=k;
  paved(0,3.71,18.95,7.42);
  // The right bay of the fan-shaped court remains open to the basement.
  // The atlas has no cut into terrain here, so stop at the shadowed mouth.
  bar(m.ivory,-2.16,-11.84,-.15,13.71,5.46,21.41,'lobby');
  bar(m.dark,7,-3.2,-.15,4.12,3.65,.4,'garage-reveal');
  bar(m.ivory,7,-1.66,3.5,3.96,1.81,3.44,'lintel');
  for(const x of [4.85,9.13])bar(m.white,x,-1.22,-.09,.27,3.59,4.72,'garage-return');
  slope(m.granite,'garage-ramp',7,3.97,-3,2,.12,Y,.16);
  slope(m.stone,'garage-cheek',4.69,.29,1.14,6.31,1.25,.46,.89);
  bar(m.blueglass,0,-11.97,5.31,17.59,22.82,19.36,'office');
  for(const s of [-1,1]){
    bar(m.ivory,s*9.12,-11.58,5.31,.65,22.82,21.99,'blind-return');
    bar(m.ivory,s*5.03-.49,-.96,5.31,1.11,22.82,2.44,'shaft');
    for(let i=0;i<6;i++){
      const y=5.31+3.76*i;
      bar(m.white,s*7.09-.11,-1.04,y+.088,2.79,.22,2.50,'loggia');
      bar(m.dark,s*7.08-.22,.103,y+.308,3.08,.98,.11,'screen');
      for(let j=-1;j<2;j++)bar(m.ivory,s*7.08-.22+j*1.35,.24,y+.308,.21,1.08,.16,'baluster');
      bar(m.white,s*7.08-.22,.21,y+1.388,3.13,.15,.4,'rail');
    }
  }
  for(let i=0;i<=6;i++)bar(m.white,-.49,-.63,5.31+3.76*i,8.93,.25,2.67,'shelf');
  for(let i=0;i<8;i++)bar(m.ivory,-4.61+i*1.18,-.95,5.57,.19,22.23,2.17,'mullion');
  bar(m.stone,-.24,-11.05,28.13,19.65,.38,24.08,'cornice');
  ledge(m.ivory,-.24,-11.05,19.39,23.86,28.51,1.12,.33);
  bar(m.roof,-.24,-11.05,28.51,18.64,.07,23.11,'roof');
  // Raised U in the aerial, open towards the rear.
  for(const s of [-1,1])bar(m.sand,s*8-.24,-11.5,28.58,1.95,.68,18.5,'roof-wing');
  bar(m.sand,-.24,-3.38,28.58,14.05,.68,2.26,'roof-front');
  bar(m.stone,.5,-12.68,28.58,4.47,1.27,11.42,'shaft-cap');
  plant(-4.1,-8.49,28.58,2.94,4.33);
  plant(4.68,-16.35,28.58,2.94,4.33);
  bar(m.glass,-.89,-.65,1.06,5.88,3.64,.97,'door');
  bar(m.paving,-.89,.27,Y,6.56,1.06-Y,1.79,'landing');
  for(let i=0;i<6;i++)bar(m.stone,-.89,1.345+.36*i,Y,5.96,(1.06-Y)*(6-i)/6,.36,'stair');
  for(const s of [-1,1]){
    const u=-.89+3.07*s;
    rail(m.dark,'handrail',[u,1.19,1.96],[u,3.37,1.08]);
    for(const [v,h] of [[1.19,1.96],[3.37,1.08]])bar(m.dark,u,v,Y,.11,h-Y,.11,'post');
  }
  bar(m.ivory,-.81,2.04,4.7,12.82,.52,3.95,'canopy');
  bar(m.white,-.81,2.32,5.22,13.27,.16,4.47,'cornice');
  text(m.blue,'ASIA PRO BUILDING',-.81,4.015,4.79,.366,10.3);
  for(const u of [-8.98,9.1]){
    for(let i=0;i<6;i++)bar(m.dark,u,4.24+i*.5,Y,.14,1.94,.125,'gate');
    for(const y of [.44,1.97])bar(m.dark,u,5.49,y,.15,.091,2.55,'gate-rail');
  }
  bed(-6.75,1.28,3.94,1.64);
  bed(6.99,-.66,3.22,.71,5.618);
  bed(-6.84,6.07,2.35,1.98,Y,'ketapang_tier');
  k.finish();
}

function village(ctx,b,m){
  const f=ctx.LK.frame(-566,1940.75,Math.atan2(-23.5,5));
  const k=detail(ctx,b,f,m,'central-village');
  const {bar,paved,ledge,bed,plant,text,coin,rail,slope}=k;
  paved(0,3,23.68,6);
  paved(15.01,-6.22,6.34,24.44);
  // Clear the forecourt in front of Pintu B. Central Village is a low
  // restaurant block, not the 45 m commercial-office fallback.
  bar(m.glass,0,-9.37,-.15,22.32,4.27,16.58,'retail');
  bar(m.dark,0,-7.78,4.12,23.39,.38,19.54,'awning');
  bar(m.cobalt,0,-9.23,4.5,22.34,6.03,16.71,'shopfront');
  for(let i=0;i<=8;i++){
    bar(m.metal,(i-4)*2.84,-.67,4.51,.127,6.02,.92,'mullion');
    for(const s of [-1,1])bar(m.metal,s*11.2,-1.08-2*i,4.66,.69,5.79,.115,'return-joint');
  }
  for(let i=0;i<4;i++)bar(m.metal,0,-.67,5.33+i*1.46,22.75,.092,.51,'transom');
  bar(m.stone,0,-8.7,10.53,23.74,1.17,18.16,'apron-band');
  bar(m.cobalt,0,-8.99,11.7,23.19,2.76,17.31,'upper-glass');
  for(let i=-3;i<=3;i++)bar(m.white,3.64*i,.25,11.7,.21,2.76,1.17,'pier');
  bar(m.white,0,-8.61,14.46,23.79,1.55,18.36,'fascia');
  bar(m.roof,0,-8.65,16.01,23.12,.17,17.81,'deck');
  ledge(m.charcoal,0,-8.65,23.09,17.7,16.18,.88,.16,'terrace-rail');
  for(const u of [-6.4,-3.2,0,3.2,6.4])for(const v of [-7.99,-.67])bar(m.dark,u,v,16.18,.136,2.68,.124,'awning-post');
  for(const v of [-7.99,-.67])for(const y of [17.61,18.23])bar(m.charcoal,0,v,y,12.95,.076,.12,'screen');
  slope(m.teak,'roof-shade',0,13.69,-8.39,-.29,19.44,18.99,.18);
  bar(m.charcoal,8.84,-4.06,16.18,4.43,2.81,7.33,'covered-end');
  bar(m.metal,8.84,-4.06,18.99,4.8,.24,7.7,'end-roof');
  plant(-8.68,-13.06,16.18,3.61,5.07);
  // Raised green initials and gold name with separate circular stop.
  text(m.green,'C',-5.26,.61,13.76,2.07);
  text(m.yellow,'entral',-2.51,.61,14.7,.8,3.77);
  coin(m.yellow,-.19,.646,15,.116,.154,'interpunct');
  text(m.green,'V',1.01,.61,13.83,2.04);
  text(m.yellow,'illage',3.81,.61,14.7,.8,3.85);
  bar(m.white,8.64,.615,10.48,6.21,1.29,.47,'tenant-fascia');
  text(m.dark,'SUKIYAKI RIN',9.15,.85,10.92,.43,4.93);
  coin(m.dark,6.19,.945,11.08,.464,.19,'crest-carrier');
  // Reduced silhouette of the kirin and three open brush strokes. Keep
  // the breaks at the antlers, rear hoof and extended front hoof.
  for(const arr of [
    [[128,505],[80,420],[52,340],[63,260],[108,189],[192,114],[282,72],[378,59],[455,76],[533,130],[423,95],[331,91],[207,148],[155,203],[110,308],[112,391],[147,476]],
    [[197,540],[273,575],[371,597],[454,589],[533,537],[607,474],[592,511],[634,474],[581,546],[489,610],[419,629],[307,620],[414,644],[304,655],[199,614],[255,614],[197,591]],
    [[553,282],[557,260],[584,243],[612,243],[641,265],[657,309],[660,395],[640,461],[629,414],[609,388],[597,337],[589,340],[568,303]],
    [[177,257],[214,229],[231,198],[254,190],[279,163],[284,186],[313,172],[378,129],[367,149],[445,116],[404,152],[290,189],[301,208],[353,199],[320,232],[351,219],[318,264],[356,252],[315,305],[391,257],[478,248],[531,229],[560,195],[568,154],[596,132],[580,164],[594,193],[604,170],[602,208],[570,227],[535,235],[460,266],[482,294],[479,346],[514,342],[573,391],[615,413],[622,439],[576,426],[521,385],[491,443],[499,488],[478,529],[456,481],[498,388],[450,391],[389,368],[313,444],[226,463],[199,483],[268,523],[278,545],[243,539],[180,497],[128,610],[87,611],[172,482],[176,460],[236,413],[196,385],[204,307],[238,276],[209,286]],
  ])k.stamp(m.yellow,'rin-relief',arr.map(([x,y])=>[(x-354)*.00138,(355-y)*.00138]),6.19,1.04,11.08,.064);
  for(const u of [-8.9,-2.51,2.51,8.9])bar(m.metal,u,.96,Y,.23,4.12-Y,.23,'post');
  bar(m.glass,0,-.45,Y,4.48,3.83,1.31,'door');
  for(const u of [-2.23,0,2.23])bar(m.metal,u,.3,Y,.11,3.72,.19,'jamb');
  bed(9.72,2.45,2.56,1.27,Y,'ketapang_tier');
  bed(15.01,4.88,5.64,1.52);
  bar(m.granite,17.53,-7.16,Y,.31,.047,15.49,'drain');
  // South end: Janji Jiwa stall beside the patterned bike rack, not on
  // the steps or in the projected Pintu B stair box.
  paved(-14.85,2.71,6.02,5.42);
  bar(m.charcoal,-14.2,1.68,Y,7.47,3.29,2.48,'coffee-stall');
  bar(m.teak,-14.2,3.285,Y,6.52,1.18,.73,'counter');
  for(let i=0;i<21;i++)bar(m.sand,-17.25+i*.30,3.639,Y+.09,.057,.995,.088,'slat');
  bar(m.teak,-14.2,3.29,1.365,6.84,.125,1.02,'counter-edge');
  bar(m.ivory,-14.2,3.51,2.59,7.58,.15,1.62,'coffee-awning');
  bar(m.red,-13.12,3.04,2.81,4.08,.61,.24,'jiwa-panel');
  text(m.channel,'janji jiwa',-13.12,3.16,2.91,.39,3.77);
  for(let i=0;i<4;i++) {
    const u=-16.02+1.21*i;
    k.drum(m.dark,u,4.26,Y,.71,.079,.091,8,'stool-post');
    k.drum(m.teak,u,4.26,Y+.71,.115,.26,.26,12,'stool');
  }
  for(let i=0;i<5;i++){
    const u=-12.02+i*.96;
    rail(m.blue,'rack',[u,5.35,Y],[u,5.35,1.01],.058);
    rail(m.blue,'rack',[u,5.35,1.01],[u+.42,5.35,1.27],.058);
    rail(m.blue,'rack',[u+.42,5.35,1.27],[u+.96,5.35,1.01],.058);
  }
  rail(m.green,'rack',[-7.22,5.35,1.01],[-7.22,5.35,Y],.062);
  bed(-8.11,2.46,3.42,1.48,Y,'ketapang_tier');
  k.finish();
}

function plajuHotel(ctx,b,m){
  const f=ctx.LK.frame(-616.5,1918.25,Math.atan2(-4.5,-22));
  const k=detail(ctx,b,f,m,'sagitarius');
  const {bar,plant,bed,ledge,stamp,rail}=k;
  k.paved(0,5.81,22.08,11.62);
  bar(m.dark,0,-12.02,-.15,21.55,4.99,21.28,'foyer');
  bar(m.granite,0,-11.64,4.84,21.42,10.41,21.9,'hotel');
  // The black veil and backlit diamond lattice are on the north face only.
  bar(m.charcoal,0,-.45,4.84,21.65,10.41,.48,'metal-screen');
  stamp(m.sand,'glow-field',[[-6.13,0],[-1.36,10.19],[.02,10.19],[1.73,0]],0,-.21,4.93);
  for(let i=-3;i<=3;i++){
    const x=i*2.89;
    for(const sign of [-1,1])rail(m.yellow,'diamond',[x,0,4.92],[x+sign*1.42,0,10.01],.074);
    for(const sign of [-1,1])rail(m.yellow,'diamond',[x,0,15.19],[x+sign*1.42,0,10.01],.074);
    bar(m.metal,x,-.064,5.04,.089,9.96,.164,'lattice-back');
  }
  for(const s of [-1,1]){
    bar(m.blueglass,6.33*s,-1.145,.57,7.34,3.61,.47,'window');
    bar(m.metal,s*3.93,2.64,Y,.23,4.26-Y,.23,'post');
  }
  bar(m.glass,0,-.82,.59,4.66,3.59,1.25,'door');
  bar(m.stone,0,.94,Y,5.77,.59-Y,2.17,'landing');
  bar(m.granite,0,2.21,Y,5.77,.19,.37,'step');
  bar(m.metal,0,1.19,4.26,10.5,.33,5.13,'canopy');
  bed(-8.12,5.78,2.25,8.6,Y,'angsana');
  bed(9.23,7.56,1.72,6.48,Y,'ketapang_tier');
  bar(m.roof,0,-11.47,15.25,21.83,.21,22.58,'membrane');
  ledge(m.ivory,0,-11.47,21.83,22.58,15.46,.67,.24);
  for(const x of [-6.49,0,6.49])bar(m.stone,x,-9.18,15.46,5.92,.33,16.82,'roof-light');
  for(const x of [-6,6])plant(x,-20.12,15.46,4.06,3.11);
  k.finish();
}

function plajuHouse(ctx,b,m){
  const f=ctx.LK.frame(-612.75,1894,Math.atan2(3,15.5));
  const k=detail(ctx,b,f,m,'plaju-court');
  const {bar,bed,put}=k;
  k.paved(0,3.81,15.31,7.62);
  bar(m.white,0,-8.79,-.15,14.88,3.67,16.8,'house');
  bar(m.dark,1.95,-.205,.28,2.76,2.69,.37,'door');
  bar(m.glass,-3.12,-.28,.94,5.77,1.72,.28,'window');
  bar(m.stone,1.95,.52,Y,3.43,.14,1.54,'threshold');
  for(const s of [-1,1])bar(m.white,1.95+s*1.88,1.87,-.15,.21,3.71,.21,'post');
  bar(m.greenTile,1.95,.87,3.21,4.53,.35,2.93,'porch');
  const [a,c,d,e,l,r]=[[-7.81,-17.56],[7.81,-17.56],[7.81,.1],[-7.81,.1],[0,-12.72],[0,-4.72]].map(([x,z],i)=>f.P3(x,z,i<4?3.52:5.91));
  put(m.greenTile,ctx.LK.tris([a,c,l,c,d,l,d,r,l,d,e,r,e,a,r,a,l,r]),'tile-hip');
  bed(-3.46,6.25,7.52,1.08,Y,'angsana');
  bed(5.22,6.25,3.76,1.08);
  k.finish();
}

function betutuCorner(ctx,b,m){
  const {LK}=ctx;
  const f=LK.frame(-578.5,2014.5,Math.atan2(-13,3));
  const k=detail(ctx,b,f,m,'betutu-corner');
  const {put,bar,bed,rail}=k;
  // Chamfered blue-glass corner south of the hotel. Preserve the two cut
  // faces of w120827532 and the narrow slot beside the station stair.
  const glass=LK.safeInset(b.ring,.48);
  put(m.dark,LK.ext([LK.safeInset(b.ring,.86)],-.15,4.06),'lobby');
  for(let i=0;i<4;i++){
    const y=4.06+i*3.41;
    put(m.metal,LK.ext([b.ring],y,y+.24),'band');
    put(m.blueglass,LK.ext([glass],y+.24,y+3.41),'office');
  }
  for(const u of [-6.1,6.1]){
    bar(m.russet,u,.12,-.09,1.82,17.89,1.19,'pier');
    for(let i=0;i<4;i++)bar(m.sand,u,.715,4.28+i*3.41,1.93,.25,.22,'capital');
  }
  put(m.roof,LK.ext([b.ring],17.7,17.98),'roof');
  put(m.ivory,LK.hollowParapet(b.ring,17.98,18.64,0,.26),'parapet');
  k.paved(0,1.23,10,2.46);
  bar(m.glass,0,-.35,Y,3.66,3.21,1.17,'door');
  bar(m.metal,0,.27,3.51,9.43,.24,2.97,'awning');
  for(const u of [-4.38,4.38])bed(u,1.12,1.05,1.32);
  for(const u of [-5.14,5.14])for(const v of [-17.13,-3.72])bar(m.dark,u,v,17.98,.23,2.89,.19,'post');
  k.slope(m.charcoal,'shield',0,11.45,-17.89,-2.97,20.99,21.36,.26);
  rail(m.dark,'tie',[-5.14,-16.6,18.06],[-5.14,-4.06,20.72]);
  k.plant(0,-14.75,17.98,2.88,3.44);
  k.finish();
}

// The long stone mass and two lower rooflights are on the Sudirman side
// of the shaded walk. None is an additional passenger staircase.
function parkBuildings(ctx,b,m) {
  const {LK}=ctx,obb=LK.obbOf(b.ring);
  const f=LK.frame(obb.cx,obb.cz,obb.a),k=detail(ctx,b,f,m,'dukuh-garden');
  const {bar,ledge}=k;
  function screen(u,w,d,h){
    bar(m.granite,u,0,-.15,w,h+.15,d,'stone-base');
    for(let y=.61;y<h-.27;y+=.92)ledge(m.stone,u,0,w+.13,d+.13,y,.058,.1,'joint');
    bar(m.dark,u,0,h,w-.14,1.64,d-.14,'shadow');
    for(let i=0;i<6;i++)ledge(m.metal,u,0,w,d,h+.06+i*.27,.105,.17,'louvre');
    bar(m.charcoal,u,0,h+1.64,w+.08,.125,d+.08,'cap');
  }
  function light(u,w){
    bar(m.granite,u,0,-.15,w,1.68,5.17,'lantern');
    bar(m.white,u,0,1.53,w+.25,.24,5.36,'lip');
    k.slope(m.glass,'skylight',u,w-.07,-2.57,0,1.81,2.49,.18);
    k.slope(m.glass,'skylight',u,w-.07,0,2.57,2.49,1.81,.18);
    for(const s of [-1,1])bar(m.white,u+s*(w/2+.055),0,1.77,.18,.46,4.29,'edge');
    bar(m.metal,u,0,2.45,w,.12,.14,'crest');
  }
  if(b.r.id==='w482147019'){
    screen(0,19.7,6.53,5.28);
    for(const u of [-15.44,15.44])light(u,9.59);
    // Existing paths own the ground. Do not re-pave the whole green strip.
    // Orient against measured points, independent of OBB axis sign.
    const a=detail(ctx,b,LK.frame(-526.2,1922,Math.atan2(43,-10)),m,'dukuh-walk');
    for(const u of [-22,-15,-8,-1,6,13,20]){
      a.bed(u,1.33,5.58,1.17,.044,u===-1?'tabebuya':'ketapang_tier');
    }
    for(const u of [-18,0,18]){
      for(const x of [-.74,.74])a.bar(m.granite,u+x,.19,-.12,.21,.55,.42,'bench-foot');
      a.bar(m.teak,u,.19,.43,2.14,.15,.51,'seat');
    }
    a.finish();
  } else if(b.r.id==='w492962234')screen(0,14.65,9.28,5.59);
  else if(b.r.id==='w482147110')screen(0,12.47,4.32,3.32);
  else screen(0,14.82,4.57,3.83);
  k.finish();
  if(b.r.id!=='w482147019')return;
  const trees=ctx.state.EXTRA_TREES??=[];
  for(const [i,[x,z]] of [
    [-514,1823],[-503,1831],[-516,1835],[-503,1854],[-504,1871],[-512,1884],
    [-517,1898],[-506.5,1907],[-510.8,1924],[-514,1939],[-522,1953],[-529,1961],
    [-536,1970],[-524.5,1975],[-534,1993],[-536,2002],[-534,2010],
  ].entries())trees.push([x,z,['angsana','trembesi','ketapang_tier'][i%3],.84,.6,3,.04]);
}

export function buildTanjungKarang(ctx,base){
  const m=palette(ctx,base);
  const bind=(build,top)=>b=>{
    build(ctx,b,m);
    const info=m.info?.[b.r.id];
    if(ctx.FT?.[b.fid]&&info)Object.assign(ctx.FT[b.fid],{
      top,hTxt:'±'+info.h+' m'+(info.lv?' · '+info.lv+' lt':''),hSrc:info.note,
    });
  };
  ctx.addDet('w120827523',bind(tatapuri,39.13));
  ctx.addDet('w499209227',bind(asiaPro,29.85));
  ctx.addDet('w481713084',bind(village,19.44));
  ctx.addDet('w482147096',bind(plajuHotel,16.5));
  ctx.addDet('w123620197',bind(plajuHouse,5.91));
  ctx.addDet('w120827532',bind(betutuCorner,21.36));
  ctx.addDet('w482147019',bind(parkBuildings,7.05));
  ctx.addDet('w482147110',bind(parkBuildings,5.09));
  ctx.addDet('w492962234',bind(parkBuildings,7.36));
  ctx.addDet('w494142783',bind(parkBuildings,5.6));
}
