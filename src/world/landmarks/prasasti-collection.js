// Only museum-owned detail. Every solid is registered under the lobby owner;
// no independent render loop, scene root, materials, or generated inscriptions.
import * as THREE from 'three';
import { tubeBetween } from '../arch/tectonic-kernel.js';
import { civicKit } from './civic-kit.js';
import * as P from './prasasti-plan.js';

export function emitPrasastiCollection(ctx, fid) {
  const { LMK, LK:{frame}, box, cyl, matAndesite, stoneLM }=ctx;
  const { marble, cream, white, iron, tones, gothic, text, upright, outFrame }=civicKit(ctx);
  const garden=frame(...P.ORIGIN,P.A), shell=(u,v)=>frame(...P.world(u,v),P.A);
  let tag='';
  const put=(mat,g)=>{g.userData.prasastiFeature=tag;LMK.put(mat,g,fid)};
  const block=(f,m,u,v,y,w,h,d)=>put(m,box(f,u,v,y,w,h,d));
  const post=(f,m,u,v,y,h,b,t,n=10)=>put(m,cyl(...f.P(u,v),y,h,b,t,n));
  const strut=(f,m,a,b,r,n=7)=>put(m,tubeBetween(f.P3(...a),f.P3(...b),r,n));
  const ell=(f,m,u,v,y,w,d,h,roll=0,pitch=0)=>{
    const [x,z]=f.P(u,v);
    put(m,new THREE.SphereGeometry(1,12,8).scale(w,h,d).rotateX(pitch).rotateZ(roll).rotateY(f.ry).translate(x,y,z));
  };
  const figure=(f,y,sz,pose)=>{
    // Several elliptical garment cross-sections: shoulders, waist, folded hem.
    // Surface is continuous rather than a cone torso with detached box wings.
    const isPriest=pose==='blessing', m=isPriest?iron:marble, k=sz;
    const rings=[[0,.34,.22,-.025],[.13,.38,.24,0],[.42,.28,.19,-.018],[.77,.23,.17,0],[.93,.31,.18,.01],[1.01,.26,.15,.02],[1.08,.1,.1,.025]];
    const pos=[],ids=[],n=18;
    for(const [h,w,d,c] of rings)for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n, fold=1+.095*Math.cos(i*2.65)*(1-h*.53);
      const [x,z]=f.P(k*(w*fold*Math.cos(a)),k*(d*fold*Math.sin(a)+c));
      pos.push(x,y+h*k,z);
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n,c=j*n+i,d=j*n+(i+1)%n;ids.push(a,c,b,b,c,d);}
    for(let i=1;i<n-1;i++)ids.push(0,i,i+1,6*n,6*n+i+1,6*n+i);
    const robe=new THREE.BufferGeometry();robe.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));robe.setIndex(ids);robe.computeVertexNormals();put(m,robe);
    ell(f,m,0,pose==='cloaked'?.065:0,y+1.21*k,.139*k,.133*k,.187*k,pose==='cloaked'?-.18:0,.11);
    if(pose==='cloaked')ell(f,m,-.022*k,-.051*k,y+1.20*k,.16*k,.125*k,.211*k,-.18);
    if(pose==='praying'||pose==='folded'){
      const shape=[[.16,.62],[.22,1.18],[.37,1.42],[.51,1.48],[.55,1.27],[.52,.98],[.43,.77],[.32,.58]];
      for(const side of [-1,1]){
        put(m,upright(f,shape.map(([a,b])=>[side*a*k,y+b*k]),.12*k,-.18*k));
        for(let j=0;j<3;j++)strut(f,m,[side*(.27+j*.054)*k,-.056*k,y+(.78+j*.08)*k],[side*(.38+j*.05)*k,-.056*k,y+(1.21+j*.072)*k],.021*k,5);
      }
    }
    for(const sign of [-1,1]){
      const elbow=[sign*.258*k,.128*k,y+.71*k], raised=isPriest&&sign===1;
      const hand=[sign*(isPriest&&!raised?.247:raised?.22:.06)*k,(raised?.23:.196)*k,y+(isPriest?(raised?.88:.49):pose==='praying'?.99:.73)*k];
      strut(f,m,[sign*.245*k,.022*k,y+.96*k],elbow,.089*k); strut(f,m,elbow,hand,.063*k);
      ell(f,m,hand[0],hand[1],hand[2],.061*k,.061*k,.079*k);
    }
  };
  // DKI frontal photograph: one plinth, three unequal stone shafts with
  // dark inset faces, light channel letters, two winged figures and a hooded one.
  const fs=shell(21.65,8.69);tag='sign-base';
  block(fs,tones[1],0,0,-.15,1.25,.49,3.66);
  for(const q of P.ENTRANCE_PILLARS){
    tag='sign-'+q.word;const f=shell(q.u,q.v), face=outFrame(f.cx,f.cz,garden.u[0],garden.u[1]);
    block(f,tones[1],0,0,.34,.90,q.top-.34,1.08);
    block(f,iron,.452,0,.35,.055,q.top-.43,.73);
    block(f,tones[2],0,0,q.top,.99,.085,1.16);
    block(f,tones[1],0,0,q.top+.085,1.03,.09,1.19);
    [...q.word].forEach((ch,i)=>text(white,ch,face,0,.53,q.top-.41-i*.303,.248,fid,.05));
    figure(face,q.top+.175,.89,q.pose);
  }

  // Large pale dedicatory stone at the entrance, not a lighting panel.
  // Leave the original text unread at this scale rather than inventing it.
  tag='dedication';const plaque=shell(-7.7,5.76);
  block(plaque,tones[2],0,0,.43,1.72,.23,.67);
  block(plaque,marble,0,0,.66,1.54,1.04,.19);

  for(const q of P.EXHIBITS){
    tag='collection-'+q.id;
    const f=shell(q.u,q.v), y=P.Y.lawn;
    const base=(w,d,h,mat=tones[1])=>block(f,mat,0,0,-.15,w,h+.15,d);
    const tier=(w,d,yy,h,m=marble)=>block(f,m,0,0,yy,w,h,d);
    const point=(u,v,yy,r,h,m=marble)=>post(f,m,u,v,yy,h,r,.012,4);
    if(q.id==='mourner'){
      base(1.47,2.98,.31);tier(1.35,2.78,.31,.27,tones[2]);tier(1.28,2.71,.58,.09);
      // Supine train of fabric behind the bent trunk; both arms gathered
      // at the head on the slab. Not a standing or winged woman.
      ell(f,marble,0,.43,.83,.53,.78,.19,0,.1);
      ell(f,marble,0,-.31,1.015,.34,.69,.235,0,-.24);
      ell(f,marble,-.065,-.90,.94,.183,.21,.17,-.19);
      for(const d of [-1,1]){
        strut(f,marble,[d*.24,-.44,1.07],[d*.36,-.88,.80],.10);
        strut(f,marble,[d*.36,-.88,.80],[d*.11,-1.05,.82],.075);
      }
      for(let i=-2;i<=2;i++)strut(f,marble,[i*.085,.23,.98],[i*.14,.97,.78],.047,6);
    }else if(q.id==='pastor'){
      base(1.63,1.63,.46,matAndesite);tier(1.45,1.45,.46,.17,iron);tier(1.25,1.25,.63,.26,iron);
      tier(.98,.98,.89,1.62,iron);tier(1.22,1.22,2.51,.18,iron);tier(.91,.91,2.69,.13,iron);
      for(const s of [-1,1])for(const t of [-1,1]) block(f,iron,s*.49,t*.49,.92,.098,1.55,.098);
      figure(f,2.82,1.28,'blessing');
    }else if(q.id==='staal'){
      base(1.92,1.92,.41);tier(1.68,1.68,.41,.28);tier(1.48,1.48,.69,1.29);
      tier(1.6,1.6,1.98,.13);
      post(f,marble,0,0,2.11,1.40,.737,.60,4);
      for(const s of [-1,1])for(const t of [-1,1]){
        post(f,marble,s*.54,t*.54,2.11,1.39,.133,.093,8);
        point(s*.65,t*.65,1.98,.16,1.61);
      }
      for(const t of [-1,1])for(const s of [-1,1]){
        strut(f,marble,[s*.54,t*.54,2.78],[0,t*.54,3.46],.078);
        strut(f,marble,[t*.54,s*.54,2.78],[t*.54,0,3.46],.078);
      }
      post(f,marble,0,0,3.42,1.1,.78,.088,4);
      block(f,marble,0,0,4.51,.09,.58,.09);block(f,marble,0,0,4.79,.40,.09,.095);
    }else if(q.id==='launy'){
      base(1.56,1.56,.38);tier(1.31,1.31,.38,.71);tier(1.43,1.43,1.09,.14);
      post(f,marble,0,0,1.23,3.6,.67,.29,4);post(f,marble,0,0,4.83,.38,.29,.17,4);
      post(f,marble,0,0,5.21,.33,.17,.10,8);ell(f,marble,0,0,5.62,.14,.14,.115);
    }else if(q.id==='perie'){
      post(f,tones[1],0,0,-.15,.49,1.72,1.7,8);
      post(f,marble,0,0,.34,.22,1.51,1.48,8);tier(2.02,2.02,.56,.32);
      tier(1.45,1.45,.88,1.48,gothic);tier(1.63,1.63,2.36,.20,gothic);
      for(const s of [-1,1])for(const t of [-1,1]){
        const a=s*.59,b=t*.59;
        post(f,gothic,a,b,2.56,2.08,.117,.094,8);
        point(a,b,4.64,.163,1.09,gothic);
        strut(f,gothic,[a,b,3.58],[0,b,4.72],.077);
        strut(f,gothic,[a,b,3.58],[a,0,4.72],.077);
      }
      post(f,gothic,0,0,4.6,1.35,.81,.33,4);post(f,gothic,0,0,5.95,2.31,.33,.055,8);
      post(f,gothic,0,0,8.26,.34,.088,.012,8);
    }else if(q.id==='raffles'){
      // In the south H bed; documented green ironwork. Short enough not to
      // read as a parcel fence or cut any visitor path.
      // East-side floorplate/form and colors refined against record H South 12.
      const n=8,r=2.52, poly=Array.from({length:n},(_,i)=>[Math.sin(Math.PI*i/4)*r,Math.cos(Math.PI*i/4)*r]);
      post(f,tones[1],0,0,-.15,.48,2.74,2.74,8);post(f,marble,0,0,.33,.16,2.60,2.60,8);
      tier(1.59,2.24,.49,.21);tier(1.43,2.1,.70,.14,matAndesite);
      for(let i=0;i<n;i++){
        const a=poly[i],b=poly[(i+1)%n],mid=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,h];
        post(f,marble,...a,.49,.68,.155,.137,12);post(f,marble,...a,1.17,.09,.175,.16,12);
        for(const h of [.66,1.03]) strut(f,gothic,mid(.055,h),mid(.945,h),.030);
        for(let j=0;j<3;j++) {
          const u=.078+j*.28, k=u+.14;
          strut(f,gothic,mid(u,.85),mid(k,1.03),.021,5);strut(f,gothic,mid(k,1.03),mid(u+.28,.85),.021,5);
          strut(f,gothic,mid(u,.85),mid(k,.66),.021,5);strut(f,gothic,mid(k,.66),mid(u+.28,.85),.021,5);
        }
      }
    }
  }
  // In Block H, slabs are mounted on piers, not headstones laid flat on a path.
  // Pale cap/broad frieze and dark/light panels; omit unread inventory texts.
  for(const [i,[u,v]] of P.H_PIERS.entries()){
    tag='h-pier-'+i;const f=shell(u,v);
    block(f,tones[1],0,0,-.15,1.52,.54,1.52);block(f,tones[2],0,0,.39,1.19,1.64,1.19);
    block(f,cream,0,0,2.03,1.31,.12,1.31);block(f,tones[1],0,0,2.15,1.44,.15,1.44);
    for(const s of [-1,1]){
      block(f,i%3?matAndesite:marble,0,s*.611,.58,.78,1.19,.057);
      block(f,i%3?marble:matAndesite,s*.611,0,.57,.057,1.21,.78);
    }
  }

}
